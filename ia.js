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

  /* ---------- microfone ---------- */
  function temMicrofone() {
    return !!cap.dictation || !!(global.SpeechRecognition || global.webkitSpeechRecognition);
  }
  // Chamar direto do clique. aoFinal(texto), aoEstado('ouvindo'|'parado'|'erro')
  function ouvir(aoFinal, aoEstado) {
    if (cap.dictation) {
      var d = cap.dictation, partesBotao = [];
      ligarDitado(d);
      ditado.aoParcial = function () {};
      ditado.aoFinal = function (e) { if (e && e.text) partesBotao.push(e.text); };
      ditado.aoEstado = function (e) {
        if (e.state === 'listening') aoEstado('ouvindo');
        else if (e.state === 'idle') { aoEstado('parado'); if (partesBotao.length) { var t = partesBotao.join(' '); partesBotao = []; aoFinal(t); } }
      };
      d.start().catch(function () { aoEstado('erro'); });
      return function () { d.stop().catch(function () {}); };
    }
    var SR = global.SpeechRecognition || global.webkitSpeechRecognition;
    if (!SR) { aoEstado('erro'); return function () {}; }
    try {
      var rec = new SR();
      rec.lang = 'pt-BR'; rec.interimResults = false; rec.maxAlternatives = 1;
      rec.onresult = function (ev) { aoFinal(ev.results[0][0].transcript); };
      rec.onerror = function () { aoEstado('erro'); };
      rec.onend = function () { aoEstado('parado'); };
      rec.start(); aoEstado('ouvindo');
      return function () { try { rec.stop(); } catch (e) {} };
    } catch (e) { aoEstado('erro'); return function () {}; }
  }

  function ouvirUmaVez() {
    return new Promise(function (fim) {
      var acabou = false;
      function terminar(t) { if (!acabou) { acabou = true; fim(t ? String(t).trim() : null); } }
      if (cap.dictation) {
        var d = cap.dictation, partes = [], tmr = null, limite = null;
        ligarDitado(d);
        function parar() { clearTimeout(tmr); clearTimeout(limite); d.stop().catch(function () {}); }
        ditado.aoParcial = function () { clearTimeout(tmr); tmr = setTimeout(parar, 1800); };
        ditado.aoFinal = function (e) { if (e && e.text) partes.push(e.text); clearTimeout(tmr); tmr = setTimeout(parar, 1200); };
        ditado.aoEstado = function (e) { if (e.state === 'idle') { clearTimeout(tmr); clearTimeout(limite); terminar(partes.join(' ')); } };
        limite = setTimeout(parar, 12000);
        d.start().catch(function () { terminar(null); });
        return;
      }
      var SR = global.SpeechRecognition || global.webkitSpeechRecognition;
      if (!SR) return terminar(null);
      try {
        var rec = new SR(), texto = '';
        rec.lang = 'pt-BR'; rec.interimResults = false; rec.continuous = false; rec.maxAlternatives = 1;
        rec.onresult = function (ev) { texto = ev.results[0][0].transcript; };
        rec.onerror = function () {};
        rec.onend = function () { terminar(texto); };
        rec.start();
        ouvirUmaVez.parar = function () { try { rec.abort(); } catch (e) {} terminar(null); };
      } catch (e) { terminar(null); }
    });
  }

  global.IA = { iniciar: iniciar, perguntar: perguntar, falar: falar, temVoz: temVoz, temMicrofone: temMicrofone, ouvir: ouvir, ouvirUmaVez: ouvirUmaVez, pararFala: pararFala };
})(window);
