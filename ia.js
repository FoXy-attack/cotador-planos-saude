/* ia.js — liga a página da proposta à IA, ao microfone e à voz.
   Ordem de preferência:
   1) dentro do Claude (versão de teste): usa o próprio Claude, o ditado e a voz do Claude;
   2) no site (Netlify): usa a função /.netlify/functions/assistente;
   3) sem IA: a página usa as respostas prontas (regras locais). */
(function (global) {
  'use strict';
  var cap = { sample: null, tts: null, dictation: null };
  var servidorOk = true;
  var ditado = { ligado: false, aoFinal: null, aoEstado: null, aoParcial: null };
  function ligarDitado(d) {
    if (ditado.ligado) return;
    ditado.ligado = true;
    d.onFinal(function (e) { if (ditado.aoFinal) ditado.aoFinal(e); });
    d.onState(function (e) { if (ditado.aoEstado) ditado.aoEstado(e); });
    if (d.onPartial) d.onPartial(function (e) { if (ditado.aoParcial) ditado.aoParcial(e); });
  }
  var prontos = null;

  function iniciar() {
    if (prontos) return prontos;
    if (global.claude && typeof global.claude.use === 'function') {
      prontos = Promise.all(['sample', 'tts', 'dictation'].map(function (n) {
        return global.claude.use(n).then(function (v) { cap[n] = v; }, function () { cap[n] = null; });
      }));
    } else prontos = Promise.resolve();
    return prontos;
  }

  var DICA_LIGACAO = 'MODO LIGAÇÃO: o cliente está falando com você por voz, como numa ligação. Responda em no máximo 3 frases curtas e naturais, como se estivesse falando ao telefone, sem siglas difíceis, sem listas e sem números longos; arredonde valores (ex.: "uns mil e quinhentos reais"). Se precisar, termine com uma pergunta curta para continuar a conversa.';

  function montarTexto(pergunta, historico, contexto, ligacao) {
    var conversa = (historico || []).slice(-8).map(function (m) {
      return (m.role === 'assistant' ? 'Assistente: ' : 'Cliente: ') + m.content;
    }).join('\n');
    return global.CONHECIMENTO_IA + (ligacao ? '\n\n' + DICA_LIGACAO : '') + '\n\n<proposta>\n' + contexto + '\n</proposta>\n\n' +
      (conversa ? 'Conversa até agora:\n' + conversa + '\n\n' : '') +
      'Pergunta do cliente: ' + pergunta + '\n\nEscreva só a resposta ao cliente.';
  }

  // Devolve o texto da resposta, ou null se não houver IA disponível.
  function perguntar(pergunta, historico, contexto, aoEscrever, ligacao) {
    return iniciar().then(function () {
      if (cap.sample) {
        return cap.sample(montarTexto(pergunta, historico, contexto, ligacao), {
          cache: false,
          onText: function (e) { if (aoEscrever && e && e.text && e.text !== 'Thinking...') aoEscrever(e.text); }
        }).then(function (r) { return (r && r.text || '').trim() || null; }, function (err) {
          if (err && err.code === 'not_granted') cap.sample = null;
          return null;
        });
      }
      if (!servidorOk || location.protocol === 'file:') return null;
      return fetch('/.netlify/functions/assistente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pergunta: pergunta, historico: (historico || []).slice(-8), contexto: contexto, modo: ligacao ? 'ligacao' : 'chat' })
      }).then(function (r) {
        if (r.status === 404 || r.status === 503) { servidorOk = false; return null; }
        if (!r.ok) return null;
        return r.json().then(function (j) { return (j && j.resposta) ? String(j.resposta).trim() : null; });
      }, function () { return null; });
    });
  }

  /* ---------- voz ---------- */
  var falaAtual = 0;
  function falar(texto) {
    var limpo = String(texto || '').replace(/R\$\s?/g, 'reais ').slice(0, 1900);
    var id = ++falaAtual;
    if (cap.tts) {
      return cap.tts.speak(limpo, { language: 'pt-BR' }).catch(function (err) {
        if (err && err.code === 'not_granted') { cap.tts = null; return falarNavegador(limpo, id); }
      });
    }
    return falarNavegador(limpo, id);
  }
  function pararFala() {
    falaAtual++;
    try { if (cap.tts) cap.tts.stop(); } catch (e) {}
    try { if ('speechSynthesis' in global) speechSynthesis.cancel(); } catch (e) {}
  }
  // O Chrome corta falas longas: fala frase por frase e só termina na última.
  function falarNavegador(texto, id) {
    return new Promise(function (fim) {
      if (!('speechSynthesis' in global)) return fim();
      try { speechSynthesis.cancel(); } catch (e) {}
      var frases = texto.replace(/\//g, ' por ').match(/[^.!?\n]+[.!?]*/g) || [texto];
      var voz = speechSynthesis.getVoices().filter(function (x) { return /^pt(-|_)BR/i.test(x.lang); })[0];
      var i = 0;
      (function proxima() {
        if (id !== falaAtual || i >= frases.length) return fim();
        var f = frases[i++].trim();
        if (!f) return proxima();
        var u = new SpeechSynthesisUtterance(f);
        u.lang = 'pt-BR'; if (voz) u.voice = voz; u.rate = 1.05;
        u.onend = proxima; u.onerror = proxima;
        speechSynthesis.speak(u);
      })();
    });
  }
  function temVoz() { return !!cap.tts || ('speechSynthesis' in global); }

  /* ---------- microfone ----------
     Escuta até a pessoa terminar de falar: só encerra depois de alguns segundos de silêncio,
     quando a pessoa toca em parar, ou no limite de 60 segundos. Mostra o texto enquanto ela fala.
     Usa o reconhecimento de voz do navegador; se ele não puder usar o microfone (ex.: dentro do Claude),
     usa o ditado do Claude. */
  var SRClasse = global.SpeechRecognition || global.webkitSpeechRecognition;
  var ANDROID = /Android/i.test(global.navigator ? navigator.userAgent : '');
  var webSRBloqueado = false;

  function temMicrofone() {
    return !!cap.dictation || !!SRClasse;
  }

  // op: { silencio ms, espera ms (sem nada dito), limite ms, aoParcial(texto) }
  // Devolve { promessa: Promise<{texto, erro}>, parar(): encerra e entrega o que já ouviu, cancelar(): encerra sem entregar }
  function escutar(op) {
    if (SRClasse && !webSRBloqueado) return escutarNavegador(op);
    if (cap.dictation) return escutarDitado(op);
    return { promessa: Promise.resolve({ texto: null, erro: 'sem-microfone' }), parar: function () {}, cancelar: function () {} };
  }

  function escutarNavegador(op) {
    var finais = '', parcial = '', acabou = false, parando = false, cancelado = false, falou = false;
    var tSil = null, tLim = null, rec = null, reinicios = 0, inicio = Date.now(), erro = null, fimFn;
    var promessa = new Promise(function (f) { fimFn = f; });
    function texto() { return (finais + ' ' + parcial).replace(/\s+/g, ' ').trim(); }
    function concluir() {
      if (acabou) return; acabou = true;
      clearTimeout(tSil); clearTimeout(tLim);
      try { rec && rec.abort(); } catch (e) {}
      fimFn({ texto: cancelado ? null : (texto() || null), erro: erro });
    }
    function armarSilencio() {
      clearTimeout(tSil);
      tSil = setTimeout(function () { parando = true; concluir(); }, falou ? (op.silencio || 2500) : (op.espera || 9000));
    }
    function iniciarSessao() {
      var base = finais;
      rec = new SRClasse();
      rec.lang = 'pt-BR'; rec.interimResults = true; rec.maxAlternatives = 1;
      // No Android o modo contínuo repete frases; lá cada sessão pega uma frase e reinicia.
      rec.continuous = !ANDROID;
      rec.onresult = function (ev) {
        var f = '', p = '';
        for (var i = 0; i < ev.results.length; i++) {
          var t = ev.results[i][0].transcript;
          if (ev.results[i].isFinal) f += ' ' + t; else p += ' ' + t;
        }
        finais = (base + ' ' + f).replace(/\s+/g, ' ').trim();
        parcial = p.trim();
        if (texto()) { falou = true; if (op.aoParcial) op.aoParcial(texto()); }
        armarSilencio();
      };
      rec.onerror = function (e) {
        var c = e && e.error;
        if (c === 'not-allowed' || c === 'service-not-allowed' || c === 'audio-capture') {
          erro = 'microfone';
          // permissão negada logo de cara: pode ser o navegador (ou o Claude) bloqueando; tenta o ditado
          if (!falou && Date.now() - inicio < 1500 && cap.dictation) webSRBloqueado = true;
          parando = true;
        } else if (c === 'network') { erro = 'rede'; parando = true; }
      };
      rec.onend = function () {
        if (acabou) return;
        if (parcial) { finais = texto(); parcial = ''; }
        if (parando || reinicios > 40) return concluir();
        reinicios++;
        try { iniciarSessao(); } catch (e) { concluir(); }
      };
      rec.start();
    }
    tLim = setTimeout(function () { parando = true; concluir(); }, op.limite || 60000);
    try { iniciarSessao(); armarSilencio(); } catch (e) { erro = 'microfone'; concluir(); }
    return {
      promessa: promessa,
      parar: function () { parando = true; if (parcial) { finais = texto(); parcial = ''; } concluir(); },
      cancelar: function () { cancelado = true; parando = true; concluir(); }
    };
  }

  function escutarDitado(op) {
    var d = cap.dictation, partes = [], parcial = '', acabou = false, cancelado = false, falou = false, tSil = null, tLim = null, fimFn;
    var promessa = new Promise(function (f) { fimFn = f; });
    ligarDitado(d);
    function texto() { return (partes.join(' ') + ' ' + parcial).replace(/\s+/g, ' ').trim(); }
    function concluir() {
      if (acabou) return; acabou = true;
      clearTimeout(tSil); clearTimeout(tLim);
      d.stop().catch(function () {});
      fimFn({ texto: cancelado ? null : (texto() || null), erro: null });
    }
    function armar() { clearTimeout(tSil); tSil = setTimeout(concluir, falou ? (op.silencio || 2500) : (op.espera || 9000)); }
    ditado.aoParcial = function (e) { parcial = (e && e.text) || ''; if (parcial) falou = true; if (op.aoParcial) op.aoParcial(texto()); armar(); };
    ditado.aoFinal = function (e) { if (e && e.text) { partes.push(e.text); falou = true; } parcial = ''; if (op.aoParcial) op.aoParcial(texto()); armar(); };
    ditado.aoEstado = function (e) { if (e.state === 'idle' && !acabou) concluir(); };
    tLim = setTimeout(concluir, op.limite || 60000);
    armar();
    d.start().catch(function () { fimFn({ texto: null, erro: 'microfone' }); acabou = true; });
    return { promessa: promessa, parar: concluir, cancelar: function () { cancelado = true; concluir(); } };
  }

  // Botão de microfone do chat. Chamar direto do clique.
  // aoFinal(texto), aoEstado('ouvindo'|'parado'|'erro'), aoParcial(texto enquanto fala). Devolve a função de parar (envia o que ouviu).
  function ouvir(aoFinal, aoEstado, aoParcial) {
    var s = escutar({ silencio: 3000, espera: 10000, limite: 60000, aoParcial: aoParcial });
    aoEstado('ouvindo');
    s.promessa.then(function (r) {
      if (r.erro === 'microfone' && !r.texto && webSRBloqueado && cap.dictation) {
        // o navegador bloqueou o microfone: tenta de novo pelo ditado do Claude
        return ouvir(aoFinal, aoEstado, aoParcial);
      }
      aoEstado(r.erro && !r.texto ? 'erro' : 'parado');
      if (r.texto) aoFinal(r.texto);
    });
    return s.parar;
  }

  // Modo ligação: ouve uma fala inteira e devolve o texto (ou null).
  function ouvirUmaVez(aoParcial) {
    var s = escutar({ silencio: 2200, espera: 9000, limite: 60000, aoParcial: aoParcial });
    ouvirUmaVez.parar = s.cancelar;
    ouvirUmaVez.enviar = s.parar;
    return s.promessa.then(function (r) {
      if (r.erro === 'microfone' && !r.texto && webSRBloqueado && cap.dictation) return ouvirUmaVez(aoParcial);
      return r.texto ? String(r.texto).trim() : null;
    });
  }

  global.IA = { iniciar: iniciar, perguntar: perguntar, falar: falar, temVoz: temVoz, temMicrofone: temMicrofone, ouvir: ouvir, ouvirUmaVez: ouvirUmaVez, pararFala: pararFala };
})(window);
