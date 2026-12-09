/* motor.js — regras de cotação, comparativo e textos, usados pelo painel e pela proposta.
   Depende de dados.js (BANDS, OPERATORS, SUBPLANS, SUBPLANS_BY_COMPANY, getNetworkForSelection...). */
(function (global) {
  'use strict';

  var CORRETOR = { nome: 'Rhuann Carvalho', whatsapp: '5511986094177', telefone: '(11) 98609-4177' };
  var TABELAS_REGIAO = 'São Paulo capital';
  var VIGENCIA = 'tabelas conferidas em dez/2026';
  var MAX_PLANOS = 4;

  function fmt(n) {
    return (n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- idades e faixas ---------- */
  function ageToBand(age) {
    if (age <= 18) return 0;
    if (age <= 23) return 1;
    if (age <= 28) return 2;
    if (age <= 33) return 3;
    if (age <= 38) return 4;
    if (age <= 43) return 5;
    if (age <= 48) return 6;
    if (age <= 53) return 7;
    if (age <= 58) return 8;
    return 9;
  }

  // Aceita "39, 48", "39 48", "30x3" (três pessoas de 30), "30 x 3".
  function parseAges(str) {
    var out = [];
    var erros = [];
    String(str || '').toLowerCase()
      .replace(/\banos?\b|\bidades?\b|\be\b/g, ' ')
      .replace(/(\d+)\s*[x×]\s*(\d+)/g, function (_, a, n) { return a + '*' + n; })
      .split(/[\s,;.\/\-+|]+/).forEach(function (tok) {
        if (!tok) return;
        var m = tok.match(/^(\d{1,3})(?:\*(\d{1,4}))?$/);
        if (!m) { erros.push(tok); return; }
        var age = parseInt(m[1], 10);
        var qtd = m[2] ? parseInt(m[2], 10) : 1;
        if (age > 120) { erros.push(tok); return; }
        for (var i = 0; i < qtd && out.length < 2000; i++) out.push(age);
      });
    return { idades: out, erros: erros };
  }

  function countsFromAges(ages) {
    var c = new Array(BANDS.length).fill(0);
    ages.forEach(function (a) { c[ageToBand(a)]++; });
    return c;
  }

  function sum(arr) { return arr.reduce(function (a, b) { return a + b; }, 0); }

  /* ---------- operadoras e elegibilidade ---------- */
  function opById(mode, id) {
    return OPERATORS[mode].filter(function (o) { return o.id === id; })[0] || null;
  }

  function subsFor(mode, opId, companyType) {
    if (mode === 'pme' && COMPANY_TYPE_OPERATORS.indexOf(opId) !== -1) {
      var by = SUBPLANS_BY_COMPANY[opId];
      return (by && by[companyType]) || [];
    }
    return SUBPLANS[opId] || [];
  }

  function copartFor(op, totalLives) {
    if (op.copartOneLife && totalLives <= 1) return op.copartOneLife;
    return op.copart || null;
  }

  function copartLabel(c) {
    if (c === 'sem') return 'Sem coparticipação';
    if (c === 'parcial') return 'Coparticipação parcial';
    return 'Coparticipação a confirmar';
  }

  function acomodacao(label) {
    if (/apartamento|apto/i.test(label)) return 'Apartamento';
    if (/enfermaria/i.test(label)) return 'Enfermaria';
    return 'A confirmar';
  }

  // Mesmas regras do cotador (visibleOperators), mas devolvendo o motivo de quem fica de fora.
  function elegibilidade(mode, companyType, counts) {
    var total = sum(counts);
    var temMenor = counts[0] > 0;
    var todos44 = total > 0 && counts.slice(0, 6).every(function (n) { return n === 0; });
    var res = { liberadas: [], fora: [] };
    OPERATORS[mode].forEach(function (op) {
      var motivo = null;
      var id = op.id;
      if (op.seniorOnly && !todos44) motivo = 'só quando todas as vidas têm 44 anos ou mais';
      else if (op.adultOnly && temMenor) motivo = 'não aceita menores de 18 anos';
      else if (mode === 'pme') {
        if (id === 'amil' && total < 2) motivo = 'só a partir de 2 vidas';
        else if (['bradesco', 'porto', 'sulamerica'].indexOf(id) !== -1 && total < 3) motivo = 'só a partir de 3 vidas';
        else if (id === 'bradesco' && companyType === 'mei') motivo = 'não atende MEI';
      }
      if (!motivo && !subsFor(mode, id, companyType).length) motivo = 'tabela de preço ainda não cadastrada';
      if (motivo) res.fora.push({ id: id, label: op.label, motivo: motivo });
      else res.liberadas.push(op);
    });
    return res;
  }

  /* ---------- rede ---------- */
  // No cotador, alguns planos guardam só os hospitais A MAIS que o plano anterior
  // (ex.: Alice Conforto = rede do Equilíbrio + extras). Aqui a rede é montada completa.
  function redeCumulativa(opLabel, subLabel) {
    function lista() {
      var out = [];
      for (var i = 0; i < arguments.length; i++) if (arguments[i]) out = out.concat(arguments[i]);
      return out.map(function (e) { return { name: e[0], siglas: e[1] }; });
    }
    var s = String(subLabel || '');
    if (opLabel === 'Alice' && typeof ALICE_EQUILIBRIO_HOSPITALS !== 'undefined') {
      var eq = ALICE_EQUILIBRIO_HOSPITALS, co = ALICE_CONFORTO_EXTRA_HOSPITALS, sc = ALICE_SUPER_CONFORTO_EXTRA_HOSPITALS, ex = ALICE_EXCLUSIVO_EXTRA_HOSPITALS;
      if (/^Equil/i.test(s)) return lista(eq);
      if (/^Super Conforto/i.test(s)) return lista(eq, co, sc);
      if (/^Conforto/i.test(s)) return lista(eq, co);
      if (/^Exclusivo/i.test(s)) return lista(eq, co, sc, ex);
    }
    if (opLabel === 'Hapvida' && typeof HAPVIDA_200SP_HOSPITALS !== 'undefined') {
      var sp = HAPVIDA_200SP_HOSPITALS, up = HAPVIDA_200UP_EXTRA_HOSPITALS, p6 = HAPVIDA_600_EXTRA_HOSPITALS, p7 = HAPVIDA_700_EXTRA_HOSPITALS;
      if (/^200 SP/i.test(s)) return lista(sp);
      if (/^200 UP/i.test(s)) return lista(sp, up);
      if (/^600/.test(s)) return lista(sp, up, p6);
      if (/^700/.test(s)) return lista(sp, up, p6, p7);
    }
    return null;
  }

  function rede(opLabel, subLabel) {
    var r = redeCumulativa(opLabel, subLabel) || getNetworkForSelection(opLabel, subLabel);
    if (!r) return null;
    var vistos = {};
    return r.filter(function (h) {
      var k = norm(h.name);
      if (vistos[k]) return false;
      vistos[k] = true;
      return true;
    });
  }

  function redeTem(redeLista, busca) {
    if (!redeLista) return null;
    var q = norm(busca);
    if (!q) return null;
    var palavras = q.split(' ').filter(function (w) { return w.length > 1; });
    var achados = redeLista.filter(function (h) {
      var n = norm(h.name);
      return palavras.every(function (w) { return n.indexOf(w) !== -1; });
    });
    return achados;
  }

  /* ---------- cálculo ---------- */
  function calcPlano(mode, companyType, op, sub, counts) {
    var total = 0;
    var linhas = [];
    counts.forEach(function (n, i) {
      if (n > 0) {
        total += n * sub.prices[i];
        linhas.push({ faixa: BANDS[i].label, vidas: n, unit: sub.prices[i], subtotal: n * sub.prices[i] });
      }
    });
    var vidas = sum(counts);
    var r = rede(op.label, sub.label);
    return {
      key: op.id + ':' + sub.id,
      opId: op.id,
      opLabel: op.label,
      subId: sub.id,
      subLabel: sub.label,
      nome: op.label + ' ' + sub.label,
      total: total,
      porVida: vidas ? total / vidas : 0,
      acomodacao: acomodacao(sub.label),
      copart: copartFor(op, vidas),
      rede: r,
      linhas: linhas
    };
  }

  function cotar(q) {
    var counts = q.counts;
    var eleg = elegibilidade(q.mode, q.companyType, counts);
    var grupos = eleg.liberadas.map(function (op) {
      var planos = subsFor(q.mode, op.id, q.companyType).map(function (sub) {
        return calcPlano(q.mode, q.companyType, op, sub, counts);
      });
      planos.sort(function (a, b) { return a.total - b.total; });
      return { op: op, planos: planos };
    });
    return { grupos: grupos, fora: eleg.fora };
  }

  function acharPlano(mode, companyType, key, counts) {
    var p = key.split(':');
    var op = opById(mode, p[0]);
    if (!op) return null;
    var sub = subsFor(mode, op.id, companyType).filter(function (s) { return s.id === p[1]; })[0];
    if (!sub) return null;
    return calcPlano(mode, companyType, op, sub, counts);
  }

  // Lista de todos os planos (PME e PF) para escolher o "plano atual" do cliente.
  function catalogoPlanos() {
    var lista = [];
    ['pme', 'pf'].forEach(function (mode) {
      OPERATORS[mode].forEach(function (op) {
        var subs = [];
        if (COMPANY_TYPE_OPERATORS.indexOf(op.id) !== -1) {
          var by = SUBPLANS_BY_COMPANY[op.id] || {};
          var vistos = {};
          (by.ltda || []).concat(by.mei || []).forEach(function (s) { if (!vistos[s.label]) { vistos[s.label] = 1; subs.push(s); } });
        } else subs = SUBPLANS[op.id] || [];
        subs.forEach(function (s) {
          lista.push({ value: mode + '|' + op.id + '|' + s.id, label: op.label + ' — ' + s.label + (mode === 'pf' ? ' (PF)' : ' (PME)'), opLabel: op.label, subLabel: s.label, op: op });
        });
      });
    });
    return lista;
  }

  function planoAtualInfo(atual) {
    // atual: {ref:"pme|amil|bronze_sp", valor: 1234.5, nome:"texto livre"}
    if (!atual) return null;
    var info = { nome: atual.nome || '', valor: Number(atual.valor) || 0, rede: null, acomodacao: null, copart: null };
    if (atual.ref) {
      var p = atual.ref.split('|');
      var item = catalogoPlanos().filter(function (c) { return c.value === atual.ref; })[0];
      if (item) {
        info.nome = item.opLabel + ' ' + item.subLabel;
        info.rede = rede(item.opLabel, item.subLabel);
        info.acomodacao = acomodacao(item.subLabel);
        info.copart = item.op.copart || null;
      } else if (p.length) {
        info.nome = info.nome || atual.ref;
      }
    }
    if (!info.nome && !info.valor) return null;
    return info;
  }

  /* ---------- comparativo ---------- */
  function comparar(plano, atual, hospitaisCliente) {
    var c = { economia: null, mantidos: [], ganhos: [], perdidos: [], clienteSim: [], clienteNao: [], acomodacao: null, copart: null };
    if (atual && atual.valor) c.economia = atual.valor - plano.total;
    if (atual && atual.rede && plano.rede) {
      var novo = {};
      plano.rede.forEach(function (h) { novo[norm(h.name)] = h.name; });
      var velho = {};
      atual.rede.forEach(function (h) { velho[norm(h.name)] = h.name; });
      Object.keys(velho).forEach(function (k) { (novo[k] ? c.mantidos : c.perdidos).push(velho[k]); });
      Object.keys(novo).forEach(function (k) { if (!velho[k]) c.ganhos.push(novo[k]); });
    }
    (hospitaisCliente || []).forEach(function (h) {
      if (!plano.rede) return;
      var achou = redeTem(plano.rede, h);
      if (achou && achou.length) c.clienteSim.push({ busca: h, nome: achou[0].name });
      else c.clienteNao.push(h);
    });
    if (atual && atual.acomodacao && atual.acomodacao !== plano.acomodacao) c.acomodacao = atual.acomodacao + ' → ' + plano.acomodacao;
    if (atual && atual.copart && plano.copart && atual.copart !== plano.copart) c.copart = copartLabel(atual.copart) + ' → ' + copartLabel(plano.copart);
    return c;
  }

  // Resumo "mastigado" em linguagem simples, gerado só a partir dos dados cadastrados.
  // valor de cada pessoa pela faixa de idade (cada vida tem o seu preço; não é média)
  function porFaixa(plano, sep) {
    return plano.linhas.map(function (l) {
      return l.faixa + ' anos: ' + fmt(l.unit) + (l.vidas > 1 ? ' cada (' + l.vidas + ' pessoas)' : '');
    }).join(sep || '; ');
  }
  function resumo(plano, atual, hospitaisCliente) {
    var c = comparar(plano, atual, hospitaisCliente);
    var pontos = [];
    var alertas = [];
    pontos.push('Mensalidade de ' + fmt(plano.total) + (plano.linhas.length ? ' (' + porFaixa(plano) + ')' : '') + '.');
    if (c.economia !== null) {
      if (c.economia > 0.5) pontos.push('Economia de ' + fmt(c.economia) + ' por mês em relação ao plano atual (' + fmt(c.economia * 12) + ' por ano).');
      else if (c.economia < -0.5) alertas.push('Custa ' + fmt(-c.economia) + ' a mais por mês que o plano atual.');
      else pontos.push('Mesmo valor do plano atual.');
    }
    pontos.push('Acomodação em ' + plano.acomodacao.toLowerCase() + '. ' + copartLabel(plano.copart) + '.');
    if (plano.rede) pontos.push(plano.rede.length + ' hospitais e unidades credenciados em ' + TABELAS_REGIAO + '.');
    if (c.clienteSim.length) pontos.push('Atende ' + c.clienteSim.map(function (x) { return x.nome; }).join(', ') + '.');
    if (c.clienteNao.length) alertas.push('Não encontrei na rede: ' + c.clienteNao.join(', ') + '.');
    if (c.ganhos.length && atual && atual.rede) pontos.push('Ganha ' + c.ganhos.length + ' hospitais que o plano atual não tem.');
    if (c.perdidos.length) alertas.push('Deixa de ter ' + c.perdidos.length + ' hospitais do plano atual, como ' + c.perdidos.slice(0, 3).join(', ') + '.');
    if (c.acomodacao) alertas.push('Acomodação muda: ' + c.acomodacao + '.');
    if (c.copart) alertas.push('Coparticipação muda: ' + c.copart + '.');
    if (!plano.rede) alertas.push('Rede hospitalar deste plano ainda não cadastrada: confirmar com o corretor.');
    return { pontos: pontos, alertas: alertas, comp: c };
  }

  /* ---------- link da proposta ---------- */
  function encodePayload(obj) {
    var json = JSON.stringify(obj);
    var b64 = btoa(unescape(encodeURIComponent(json)));
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodePayload(str) {
    var b64 = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    return JSON.parse(decodeURIComponent(escape(atob(b64))));
  }

  // Logo da operadora (imagem do cotador) ou, se não houver, as iniciais na cor da marca.
  function logoHtml(opId, tam, label) {
    tam = tam || 44;
    var uri = (typeof LOGO_URI !== 'undefined') && LOGO_URI[opId];
    var estilo = 'width:' + tam + 'px;height:' + tam + 'px;border-radius:' + Math.round(tam / 4) + 'px;flex:none;';
    if (uri && uri.indexOf('data:') === 0) {
      return '<img src="' + uri + '" alt="' + esc(label || '') + '" style="' + estilo + 'object-fit:contain;background:#fff;border:1px solid #E1E9F1;padding:3px">';
    }
    var b = (typeof BRAND_STYLE !== 'undefined' && BRAND_STYLE[opId]) || { initials: String(label || '?').slice(0, 2).toUpperCase(), bg: '#4A5A6E' };
    return '<span aria-hidden="true" style="' + estilo + 'display:inline-flex;align-items:center;justify-content:center;background:' + b.bg + ';color:#fff;font-weight:700;font-size:' + Math.round(tam / 2.8) + 'px">' + esc(b.initials) + '</span>';
  }

  function corMarca(opId) {
    return (typeof BRAND_STYLE !== 'undefined' && BRAND_STYLE[opId] && BRAND_STYLE[opId].bg) || '#2E9BE6';
  }

  function waLink(texto) {
    return 'https://wa.me/' + CORRETOR.whatsapp + '?text=' + encodeURIComponent(texto);
  }

  global.Motor = {
    CORRETOR: CORRETOR, TABELAS_REGIAO: TABELAS_REGIAO, VIGENCIA: VIGENCIA, MAX_PLANOS: MAX_PLANOS,
    fmt: fmt, norm: norm, esc: esc, parseAges: parseAges, countsFromAges: countsFromAges, sum: sum,
    ageToBand: ageToBand, elegibilidade: elegibilidade, cotar: cotar, acharPlano: acharPlano,
    catalogoPlanos: catalogoPlanos, planoAtualInfo: planoAtualInfo, comparar: comparar, resumo: resumo, porFaixa: porFaixa,
    copartLabel: copartLabel, rede: rede, redeTem: redeTem, encodePayload: encodePayload,
    decodePayload: decodePayload, waLink: waLink, opById: opById, logoHtml: logoHtml, corMarca: corMarca
  };
})(window);
