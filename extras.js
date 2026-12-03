/* extras.js — ferramentas do cotador público que dão autonomia ao cliente:
   área de venda por cidade, "Me ajuda a escolher", calculadora de coparticipação,
   "Já tenho plano: vale trocar?" e lista de documentos.
   Depende de Motor (motor.js) e RegrasOps (regras.js). Ligado pelo index.html via Extras.iniciar(api). */
(function (global) {
  'use strict';
  var M = global.Motor;
  function esc(s) { return M.esc(String(s == null ? '' : s)); }
  function regra(op, tema) { var R = global.RegrasOps && global.RegrasOps.REGRAS[op]; return R && R[tema] ? R[tema] : ''; }

  /* ---------- área de venda ---------- */
  var CIDADES = [
    ['sp', 'São Paulo (capital)'],
    ['gsp', 'Grande SP (ABC, Guarulhos, Osasco e região)'],
    ['int', 'Interior ou litoral de SP'],
    ['out', 'Outro estado']
  ];
  // { fora: motivo } tira o plano da lista; { aviso: texto } mostra um alerta no plano
  function area(op, sub, cidade) {
    if (!cidade || cidade === 'sp') {
      if (op === 'São Miguel Saúde') return { aviso: 'Só para quem mora na Zona Leste de SP ou em Guarulhos' };
      return null;
    }
    if (op === 'Prevent Sênior') return { fora: 'vendido só para quem mora na capital de São Paulo' };
    if (op === 'São Miguel Saúde') return cidade === 'gsp' ? { aviso: 'Só para quem mora em Guarulhos (na Grande SP)' } : { fora: 'atende só a Zona Leste de SP e Guarulhos' };
    if (cidade === 'out') {
      if (op === 'Porto Saúde' || op === 'Transmontano Saúde' || op === 'São Cristóvão Saúde') return { fora: 'vendido só no estado de São Paulo' };
      if (op === 'Hapvida') return { aviso: 'Só se morar a até 40 km de uma filial Hapvida (confirme com o Rhuann)' };
      if (/bronze sp/i.test(sub || '')) return { fora: 'este plano atende só a região de São Paulo' };
      return { aviso: 'Preço e rede da tabela de SP; no seu estado podem mudar' };
    }
    if (cidade === 'int') {
      if (op === 'Hapvida') return { aviso: 'Só se morar a até 40 km de uma filial (Campinas, Jundiaí, Sorocaba, Santos, Americana e outras)' };
      if (op === 'São Cristóvão Saúde' || op === 'Transmontano Saúde') return { aviso: 'Rede concentrada na capital; confirme se atende sua cidade' };
    }
    return null;
  }
  function avisoCidade(cidade) {
    if (cidade === 'gsp' || cidade === 'int') return 'Os preços são das tabelas da capital. Na sua cidade, o valor e a rede podem mudar um pouco; o Rhuann confirma na proposta.';
    if (cidade === 'out') return 'Este cotador usa as tabelas de São Paulo. Para cotar no seu estado, fale com o Rhuann pelo WhatsApp; os planos abaixo são só uma referência.';
    return '';
  }

  /* ---------- documentos ---------- */
  function documentos(ops, modo) {
    var gen = modo === 'pme'
      ? ['Cartão CNPJ e contrato social (ou certificado do MEI)', 'RG e CPF de todas as pessoas', 'Comprovante de endereço', 'Vínculo de cada titular com a empresa (FGTS, e-Social ou contrato social)', 'Certidão de casamento (cônjuge) e certidão de nascimento ou RG (filhos)']
      : ['RG e CPF de todas as pessoas', 'Comprovante de endereço', 'Cartão do SUS', 'Certidão de casamento (cônjuge) e certidão de nascimento ou RG (filhos)'];
    var html = '<p style="margin:0 0 6px"><b>Separe estes documentos</b> (foto pelo celular serve):</p><ul class="lst">' + gen.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul>' +
      '<p style="margin:12px 0 6px"><b>Se você já tem plano de saúde</b> (para tentar reduzir a carência):</p><ul class="lst"><li>Carta de permanência do plano atual</li><li>Carteirinha</li><li>Os 3 últimos boletos pagos</li></ul>';
    var esp = ops.filter(function (o, i) { return ops.indexOf(o) === i && regra(o, 'documentos'); });
    if (esp.length) html += '<p style="margin:12px 0 6px"><b>O que cada operadora pede</b></p>' + esp.map(function (o) { return '<p class="doc-op"><b>' + esc(o) + ':</b> ' + esc(regra(o, 'documentos')) + '</p>'; }).join('');
    return html;
  }
  function documentosTexto(ops, modo) {
    return modo === 'pme' ? 'CNPJ e contrato social, RG/CPF de todos, comprovante de endereço, vínculo dos titulares e certidões dos dependentes'
      : 'RG/CPF de todos, comprovante de endereço, cartão do SUS e certidões dos dependentes';
  }

  /* ---------- coparticipação: valor estimado por uso ---------- */
  // limites por evento; quando a operadora não publica, usa uma média de mercado (30% com teto)
  var COPART = {
    _padrao: { consulta: 30, exame: 15, especial: 120, ps: 60, terapia: 30 },
    'Transmontano Saúde': { consulta: 27.84, exame: 41.70, especial: 156.39, ps: 72.98, terapia: 31.28 },
    'São Cristóvão Saúde': { consulta: 0, exame: 0, especial: 0, ps: 0, terapia: 35 }
  };
  function custoCopart(op, uso) {
    var t = COPART[op] || COPART._padrao;
    return uso.consulta * t.consulta + uso.exame * t.exame + uso.especial * t.especial + uso.ps * t.ps + uso.terapia * t.terapia;
  }

  /* ---------- carência na troca ---------- */
  function carenciaTroca(meses) {
    if (meses < 6) return 'Com menos de 6 meses no plano atual, quase sempre você cumpre as carências normais (urgência em 24 horas, consultas em cerca de 30 dias, internação em 180 dias e parto em 300 dias).';
    if (meses < 12) return 'Com 6 a 12 meses de plano, várias operadoras reduzem a carência. Na Porto, por exemplo, consultas ficam em 24 horas e internações em 60 dias. A redução depende de análise.';
    return 'Com 12 meses ou mais no plano atual, a maioria das operadoras reduz ou tira a carência (Porto, São Cristóvão, MedSênior e outras), mantendo em alguns casos só o parto. Precisa da carta de permanência e dos últimos boletos pagos.';
  }

  /* ---------- montagem ---------- */
  var CSS = '' +
    '.extras-bar{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 14px}' +
    '.extras-bar .btn{min-height:44px}' +
    '.aviso-cid{background:var(--warnbg);color:var(--warn);border-radius:12px;padding:10px 14px;margin:0 0 12px;font-size:14.5px}' +
    '.tag.av{background:var(--warnbg);color:var(--warn)}' +
    '.q{border:0;margin:0 0 14px;padding:0}.q legend{font-weight:700;margin-bottom:6px;padding:0}' +
    '.q .ops{display:flex;gap:8px;flex-wrap:wrap}' +
    '.q label.op-r{display:flex;align-items:center;gap:8px;border:1px solid var(--linha);border-radius:12px;padding:8px 12px;min-height:44px;cursor:pointer;background:#fff;font-size:15px}' +
    '.q label.op-r:has(input:checked){border-color:var(--esm);background:var(--menta2);font-weight:700}' +
    '.rec{border:2px solid var(--esm);border-radius:16px;padding:14px 16px;margin:8px 0 12px;background:#fff}' +
    '.rec.alt{border:1px solid var(--linha)}' +
    '.rec h4{margin:0 0 2px;font-family:var(--titulo);font-size:18px}' +
    '.rec .p{font-family:var(--titulo);font-size:22px;font-weight:800;margin:6px 0}' +
    '.lst{margin:0;padding-left:20px}.lst li{margin:3px 0}' +
    '.doc-op{font-size:14.5px;margin:6px 0}' +
    '.grade{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:8px 0 14px}' +
    '.grade label{display:flex;flex-direction:column;gap:4px;font-size:14px;font-weight:700;color:var(--txt2)}' +
    '.resul{background:var(--menta2);border-radius:14px;padding:12px 16px;margin:10px 0}' +
    '.resul.ruim{background:var(--warnbg)}' +
    '.caixa .rodape-b{display:flex;gap:10px;flex-wrap:wrap;margin-top:8px}';

  function modal(id, titulo, corpo) {
    var d = document.createElement('div');
    d.className = 'modal'; d.id = id; d.hidden = true;
    d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', id + '-t');
    d.innerHTML = '<div class="caixa larga"><h3 id="' + id + '-t">' + titulo + '</h3>' + corpo + '</div>';
    document.body.appendChild(d);
    return d;
  }
  function radios(nome, ops) {
    return '<div class="ops">' + ops.map(function (o, i) { return '<label class="op-r"><input type="radio" name="' + nome + '" value="' + o[0] + '"' + (i === 0 ? ' checked' : '') + '> ' + o[1] + '</label>'; }).join('') + '</div>';
  }
  function val(nome) { var e = document.querySelector('input[name="' + nome + '"]:checked'); return e ? e.value : ''; }
  function num(id) { var v = parseFloat(String(document.getElementById(id).value).replace(/\./g, '').replace(',', '.')); return isFinite(v) && v > 0 ? v : 0; }

  function iniciar(api) {
    var $ = function (id) { return document.getElementById(id); };
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

    // botões acima dos resultados
    var bar = document.createElement('div'); bar.className = 'extras-bar';
    bar.innerHTML = '<button class="btn" type="button" id="x-ajuda">Me ajuda a escolher</button>' +
      '<button class="btn sec" type="button" id="x-troca">Já tenho plano: vale trocar?</button>' +
      '<button class="btn sec" type="button" id="x-copart">Coparticipação compensa?</button>';
    $('resultados').parentNode.insertBefore(bar, $('resultados'));
    var aviso = document.createElement('p'); aviso.className = 'aviso-cid'; aviso.id = 'x-aviso-cid'; aviso.hidden = true;
    $('resultados').parentNode.insertBefore(aviso, $('resultados'));

    modal('m-ajuda', 'Me ajuda a escolher',
      '<p class="hint" style="margin:0 0 12px">Responda 4 perguntas e eu mostro o plano que mais combina com você entre os que aparecem na sua cotação.</p>' +
      '<div id="aj-form">' +
      '<fieldset class="q"><legend>1. O que pesa mais para você?</legend>' + radios('aj-pri', [['eq', 'Equilíbrio entre preço e hospitais'], ['preco', 'Pagar menos'], ['rede', 'Ter mais hospitais']]) + '</fieldset>' +
      '<fieldset class="q"><legend>2. Aceita coparticipação? <span class="hint" style="font-weight:400">(mensalidade menor, mas paga um valor pequeno a cada consulta ou exame)</span></legend>' + radios('aj-cop', [['tanto', 'Tanto faz'], ['sem', 'Prefiro sem'], ['com', 'Aceito para pagar menos']]) + '</fieldset>' +
      '<fieldset class="q"><legend>3. Quarto na internação</legend>' + radios('aj-aco', [['tanto', 'Tanto faz'], ['Enfermaria', 'Enfermaria (quarto dividido)'], ['Apartamento', 'Apartamento (quarto individual)']]) + '</fieldset>' +
      '<label class="f" style="margin:0 0 14px;display:flex;flex-direction:column;gap:6px;font-weight:700">4. Algum hospital que você não abre mão? (opcional)<input id="aj-hosp" list="lista-hosp" placeholder="Ex.: São Camilo Pompéia" autocomplete="off"></label>' +
      '<div class="rodape-b"><button class="btn verde" type="button" id="aj-ver" style="flex:1 1 220px">Ver minha recomendação</button><button class="btn sec" type="button" data-fechar="m-ajuda">Voltar</button></div></div>' +
      '<div id="aj-res" hidden></div>');

    modal('m-troca', 'Já tenho plano: vale trocar?',
      '<p class="hint" style="margin:0 0 8px">Conte como é o seu plano hoje e eu comparo com os planos da sua cotação.</p>' +
      '<div class="grade">' +
      '<label>Operadora de hoje<input id="tr-op" placeholder="Ex.: Unimed" maxlength="60"></label>' +
      '<label>Quanto paga por mês (R$)<input id="tr-valor" inputmode="decimal" placeholder="Ex.: 1.800"></label>' +
      '<label>Há quanto tempo tem<select id="tr-tempo"><option value="3">Menos de 6 meses</option><option value="9">De 6 a 12 meses</option><option value="18" selected>De 1 a 2 anos</option><option value="30">Mais de 2 anos</option></select></label>' +
      '</div>' +
      '<div class="rodape-b"><button class="btn verde" type="button" id="tr-ver" style="flex:1 1 220px">Comparar</button><button class="btn sec" type="button" data-fechar="m-troca">Voltar</button></div>' +
      '<div id="tr-res"></div>');

    modal('m-copart', 'Coparticipação compensa para você?',
      '<p class="hint" style="margin:0 0 8px">Quantas vezes, somando todas as pessoas do plano, vocês costumam usar por ano? Uma estimativa já ajuda.</p>' +
      '<div class="grade">' +
      '<label>Consultas<input id="cp-consulta" inputmode="numeric" value="8"></label>' +
      '<label>Exames de sangue e simples<input id="cp-exame" inputmode="numeric" value="10"></label>' +
      '<label>Exames de imagem (ressonância, tomografia)<input id="cp-especial" inputmode="numeric" value="1"></label>' +
      '<label>Idas ao pronto-socorro<input id="cp-ps" inputmode="numeric" value="2"></label>' +
      '<label>Sessões de terapia (fisio, psicólogo)<input id="cp-terapia" inputmode="numeric" value="0"></label>' +
      '</div>' +
      '<div class="rodape-b"><button class="btn verde" type="button" id="cp-ver" style="flex:1 1 220px">Calcular</button><button class="btn sec" type="button" data-fechar="m-copart">Voltar</button></div>' +
      '<div id="cp-res"></div>');

    modal('m-docs', 'Documentos para contratar', '<div id="dc-corpo"></div><div class="rodape-b"><button class="btn verde" type="button" id="dc-zap" style="flex:1 1 220px">Já separei, quero contratar</button><button class="btn sec" type="button" data-fechar="m-docs">Voltar</button></div>');

    // botão de documentos na barra dos escolhidos
    var bp = $('b-proposta');
    var bd = document.createElement('button'); bd.className = 'btn cmp'; bd.type = 'button'; bd.id = 'x-docs'; bd.textContent = 'Documentos';
    bp.parentNode.insertBefore(bd, bp);

    /* ---- candidatos: todos os planos da cotação dentro da área ---- */
    function candidatos() {
      var u = api.ultimo(); if (!u || !u.r) return [];
      var out = [];
      u.r.grupos.forEach(function (g) {
        g.planos.forEach(function (pl) {
          var a = area(g.op.label, pl.subLabel, api.estado().cidade);
          if (a && a.fora) return;
          var full = M.acharPlano(api.estado().mode, api.estado().ct, pl.key, u.counts);
          if (full) out.push(full);
        });
      });
      return out;
    }
    function nRede(p) { return p.rede ? p.rede.length : 0; }
    function atende(p, h) { var a = h && M.redeTem(p.rede, h); return !!(a && a.length); }

    function recomendar() {
      var pri = val('aj-pri'), cop = val('aj-cop'), aco = val('aj-aco'), hosp = $('aj-hosp').value.trim();
      var lista = candidatos(), notas = [];
      if (!lista.length) return '<p>Digite as idades primeiro para eu ter planos para comparar.</p>';
      if (hosp) {
        var com = lista.filter(function (p) { return atende(p, hosp); });
        if (com.length) lista = com; else notas.push('Nenhum plano da cotação tem "' + esc(hosp) + '" na rede cadastrada; mostrei os melhores sem esse hospital. Vale perguntar ao Rhuann.');
      }
      if (aco !== 'tanto') { var a1 = lista.filter(function (p) { return p.acomodacao === aco; }); if (a1.length) lista = a1; else notas.push('Não achei plano com ' + aco.toLowerCase() + '; considerei os outros.'); }
      if (cop === 'sem') { var c1 = lista.filter(function (p) { return p.copart === 'sem'; }); if (c1.length) lista = c1; else notas.push('Não achei plano sem coparticipação nessa combinação.'); }
      var minP = Math.min.apply(null, lista.map(function (p) { return p.total; })), maxP = Math.max.apply(null, lista.map(function (p) { return p.total; }));
      var minR = Math.min.apply(null, lista.map(nRede)), maxR = Math.max.apply(null, lista.map(nRede));
      var wP = pri === 'preco' ? 0.8 : pri === 'rede' ? 0.25 : 0.55;
      lista.forEach(function (p) {
        var sp = maxP > minP ? (maxP - p.total) / (maxP - minP) : 1;
        var sr = maxR > minR ? (nRede(p) - minR) / (maxR - minR) : 1;
        p._nota = wP * sp + (1 - wP) * sr + (cop === 'com' && p.copart === 'parcial' ? 0.05 : 0);
      });
      lista.sort(function (a, b) {
        if (pri === 'preco') return a.total - b.total || nRede(b) - nRede(a);
        if (pri === 'rede') return nRede(b) - nRede(a) || a.total - b.total;
        return b._nota - a._nota;
      });
      var top = lista[0], alts = [];
      var barato = lista.slice(1).sort(function (a, b) { return a.total - b.total; })[0];
      var amplo = lista.slice(1).sort(function (a, b) { return nRede(b) - nRede(a); })[0];
      if (barato && barato.total < top.total) alts.push(['Mais barato', barato]);
      if (amplo && nRede(amplo) > nRede(top) && alts.every(function (x) { return x[1] !== amplo; })) alts.push(['Mais hospitais', amplo]);
      api.estado().pref = { prioridade: { eq: 'equilíbrio', preco: 'preço', rede: 'rede' }[pri], copart: cop, acomodacao: aco, hospital: hosp, sugerido: top.nome };
      if (hosp && !$('hosp').value.trim()) { $('hosp').value = hosp; }
      function porque(p) {
        var r = [];
        if (p.total === minP) r.push('É o mais barato entre os que combinam com você.');
        if (nRede(p) === maxR && nRede(p)) r.push('Tem a maior rede: ' + nRede(p) + ' hospitais e unidades.');
        else if (nRede(p)) r.push(nRede(p) + ' hospitais e unidades na rede.');
        if (hosp && atende(p, hosp)) r.push('Atende ' + esc(hosp) + '.');
        r.push(p.acomodacao + ', ' + M.copartLabel(p.copart).toLowerCase() + '.');
        r.push('Valor de cada pessoa: ' + M.porFaixa(p) + '.');
        return '<ul class="lst">' + r.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>';
      }
      function cartao(p, rot, cls) {
        var on = api.estado().sel.indexOf(p.key) !== -1;
        return '<div class="rec ' + (cls || '') + '"><span class="selo' + (cls ? '' : ' verde') + '">' + rot + '</span><h4 style="margin-top:8px">' + esc(p.opLabel) + ' · ' + esc(p.subLabel) + '</h4>' +
          '<div class="p">' + M.fmt(p.total) + ' <span class="hint" style="font-weight:400">por mês</span></div>' + porque(p) +
          '<div class="rodape-b"><button class="btn ' + (on ? 'sec' : 'verde') + '" type="button" data-aj-add="' + esc(p.key) + '">' + (on ? 'Escolhido ✓' : 'Escolher este plano') + '</button></div></div>';
      }
      return (notas.length ? '<p class="aviso-cid">' + notas.join('<br>') + '</p>' : '') + cartao(top, 'Recomendado para você') + alts.map(function (x) { return cartao(x[1], x[0], 'alt'); }).join('') +
        '<div class="rodape-b"><button class="btn sec" type="button" id="aj-refazer">Mudar respostas</button><button class="btn sec" type="button" data-fechar="m-ajuda">Fechar</button></div>';
    }

    function compararTroca() {
      var valor = num('tr-valor'), op = $('tr-op').value.trim(), meses = +$('tr-tempo').value;
      if (!valor) return '<p class="aviso-cid">Digite quanto você paga por mês hoje.</p>';
      var est = api.estado(), u = api.ultimo();
      var escolhidos = est.sel.map(function (k) { return M.acharPlano(est.mode, est.ct, k, u.counts); }).filter(Boolean);
      var lista = escolhidos.length ? escolhidos : candidatos().sort(function (a, b) { return a.total - b.total; }).slice(0, 3);
      est.atual = { op: op, valor: valor, meses: meses };
      var tempoTxt = $('tr-tempo').selectedOptions[0].textContent.toLowerCase();
      $('l-atual').value = (op || 'Plano atual') + ', R$ ' + valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) + ', ' + tempoTxt;
      var linhas = lista.map(function (p) {
        var d = valor - p.total;
        return '<tr><td><b>' + esc(p.opLabel) + '</b><br>' + esc(p.subLabel) + '</td><td>' + M.fmt(p.total) + '</td><td class="' + (d > 0 ? 'melhor' : '') + '">' +
          (d > 0.5 ? 'Economiza ' + M.fmt(d) + ' por mês (' + M.fmt(d * 12) + ' por ano)' : d < -0.5 ? 'Custa ' + M.fmt(-d) + ' a mais por mês' : 'Mesmo valor') + '</td></tr>';
      }).join('');
      return '<div class="cmp-rol"><table class="cmp-tab"><tr><th>' + (escolhidos.length ? 'Planos que você escolheu' : 'Os 3 mais baratos da sua cotação') + '</th><th>Mensalidade</th><th>Comparado ao seu plano de hoje (' + M.fmt(valor) + ')</th></tr>' + linhas + '</table></div>' +
        '<div class="resul"><b>E a carência?</b><br>' + carenciaTroca(meses) + '</div>' +
        '<p style="margin:8px 0 4px"><b>Para pedir a redução, separe:</b> carta de permanência, carteirinha e os 3 últimos boletos pagos.</p>' +
        '<p class="hint">Antes de cancelar o plano atual, espere a aprovação do novo; o Rhuann te avisa a data certa.</p>';
    }

    function calcCopart() {
      var uso = { consulta: num('cp-consulta'), exame: num('cp-exame'), especial: num('cp-especial'), ps: num('cp-ps'), terapia: num('cp-terapia') };
      var est = api.estado(), u = api.ultimo(), f = $('f-acom').value;
      var escolh = est.sel.map(function (k) { return M.acharPlano(est.mode, est.ct, k, u.counts); }).filter(Boolean);
      var lista = escolh.length >= 2 ? escolh : null, origem = 'os planos que você escolheu';
      if (!lista) {
        var cand = candidatos();
        if (f) cand = cand.filter(function (p) { return p.acomodacao === f; });
        var base = escolh[0];
        var aco = base ? base.acomodacao : f;
        if (aco) cand = cand.filter(function (p) { return p.acomodacao === aco; });
        var com = cand.filter(function (p) { return p.copart !== 'sem'; }).sort(function (a, b) { return a.total - b.total; })[0];
        var sem = cand.filter(function (p) { return p.copart === 'sem'; }).sort(function (a, b) { return a.total - b.total; })[0];
        lista = [];
        if (base) lista.push(base);
        [com, sem].forEach(function (x) { if (x && lista.indexOf(x) === -1 && !lista.some(function (y) { return y.key === x.key; })) lista.push(x); });
        origem = (base ? 'o plano que você escolheu e ' : '') + 'o mais barato com e o mais barato sem coparticipação' + (aco ? ' (' + aco.toLowerCase() + ')' : '');
      }
      if (!lista.some(function (p) { return p.copart !== 'sem'; })) return '<p class="aviso-cid">Os planos comparados não têm coparticipação, então o custo é só a mensalidade.</p>';
      var linhas = lista.map(function (p) { var c = p.copart === 'sem' ? 0 : custoCopart(p.opLabel, uso); return { p: p, cop: c, ano: p.total * 12 + c }; });
      var menor = Math.min.apply(null, linhas.map(function (l) { return l.ano; }));
      var col = function (fn) { return linhas.map(function (l) { return '<td' + fn[1](l) + '>' + fn[0](l) + '</td>'; }).join(''); };
      var nada = function () { return ''; };
      var melhor = linhas.filter(function (l) { return l.ano === menor; })[0];
      api.estado().copart = { uso: uso, resultado: 'menor custo no ano com esse uso: ' + melhor.p.nome };
      return '<p class="hint" style="margin:8px 0 0">Comparando ' + origem + '.</p><div class="cmp-rol"><table class="cmp-tab">' +
        '<tr><th></th>' + col([function (l) { return '<b>' + esc(l.p.opLabel) + '</b><br>' + esc(l.p.subLabel) + '<br><span class="hint">' + M.copartLabel(l.p.copart) + '</span>'; }, nada]) + '</tr>' +
        '<tr><th>Mensalidades no ano</th>' + col([function (l) { return M.fmt(l.p.total * 12); }, nada]) + '</tr>' +
        '<tr><th>Coparticipação estimada no ano</th>' + col([function (l) { return M.fmt(l.cop); }, nada]) + '</tr>' +
        '<tr><th>Total no ano</th>' + col([function (l) { return '<b>' + M.fmt(l.ano) + '</b>'; }, function (l) { return l.ano === menor ? ' class="melhor"' : ''; }]) + '</tr>' +
        '<tr><th>Hospitais e unidades</th>' + col([function (l) { return l.p.rede ? String(l.p.rede.length) : 'a confirmar'; }, nada]) + '</tr>' +
        '</table></div>' +
        '<div class="resul"><b>Com esse uso, o menor gasto no ano é o ' + esc(melhor.p.nome) + ': ' + M.fmt(melhor.ano) + '.</b> Compare também a rede: o mais barato nem sempre tem os hospitais que você usa.</div>' +
        '<p class="hint">Os valores por consulta e exame são estimativas (tabela da operadora quando ela publica; senão, média de mercado de cerca de 30% com teto). O valor exato está no contrato. Alguns planos cobram também um valor fixo por internação.</p>';
    }

    function abrirDocs() {
      var est = api.estado(), u = api.ultimo();
      var ps = u ? est.sel.map(function (k) { return M.acharPlano(est.mode, est.ct, k, u.counts); }).filter(Boolean) : [];
      $('dc-corpo').innerHTML = documentos(ps.map(function (p) { return p.opLabel; }), est.mode);
      api.abrirModal('m-docs'); api.evento('viu_documentos');
    }

    document.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return;
      if (t.dataset.fechar) { api.fecharModal(t.dataset.fechar); return; }
      if (t.dataset.ajAdd) {
        var est = api.estado(), k = t.dataset.ajAdd, i = est.sel.indexOf(k);
        if (i === -1 && est.sel.length < M.MAX_PLANOS) { est.sel.push(k); api.evento('escolheu_plano', { plano: k, origem: 'ajuda' }); }
        // abre a operadora do plano para o cliente ver na lista
        var pl = candidatos().filter(function (p) { return p.key === k; })[0]; if (pl) est.aberta = pl.opId;
        api.render(); $('aj-res').innerHTML = recomendar(); return;
      }
      switch (t.id) {
        case 'x-ajuda': $('aj-hosp').value = $('hosp').value; $('aj-form').hidden = false; $('aj-res').hidden = true; api.abrirModal('m-ajuda'); api.evento('abriu_ajuda_escolher'); break;
        case 'aj-ver': $('aj-res').innerHTML = recomendar(); $('aj-form').hidden = true; $('aj-res').hidden = false; api.evento('recomendacao_vista'); break;
        case 'aj-refazer': $('aj-form').hidden = false; $('aj-res').hidden = true; break;
        case 'x-troca': $('tr-res').innerHTML = ''; api.abrirModal('m-troca'); api.evento('abriu_troca'); break;
        case 'tr-ver': $('tr-res').innerHTML = compararTroca(); break;
        case 'x-copart': $('cp-res').innerHTML = ''; api.abrirModal('m-copart'); api.evento('abriu_calc_copart'); break;
        case 'cp-ver': $('cp-res').innerHTML = calcCopart(); break;
        case 'x-docs': abrirDocs(); break;
        case 'dc-zap': api.fecharModal('m-docs'); $('b-proposta').click(); break;
      }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') ['m-ajuda', 'm-troca', 'm-copart', 'm-docs'].forEach(api.fecharModal); });
  }

  global.Extras = { iniciar: iniciar, area: area, avisoCidade: avisoCidade, CIDADES: CIDADES, documentos: documentos, documentosTexto: documentosTexto, carenciaTroca: carenciaTroca };
})(typeof window !== 'undefined' ? window : globalThis);
