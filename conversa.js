/* conversa.js — jeito humano de conversar do assistente (sem custo, roda no navegador).
   Cumprimenta, pergunta como a pessoa está, entende o que ela precisa (exame, consulta,
   cirurgia, parto, terapia, preço) e sempre devolve uma pergunta para continuar a conversa. */
(function (global) {
  'use strict';
  function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim(); }
  function sorteia(l) { return l[Math.floor(Math.random() * l.length)]; }

  function novo() { return { nome: '', paraQuem: '', temPlano: null, cnpj: null, necessidade: '', hosp: '', hospPend: null, hospTermos: [], zona: '', bairro: '', perguntouRegiao: false, ct: '', atualOp: '', atualValor: 0, tel: '', leadEnviado: false, idadeAvisada: false, perguntouValor: false, contatoOferecido: false, opFoco: '', esperando: '', perguntas: 0, recomendados: [], indicado: '', acao: '', pdfOferecido: false }; }
  var est = novo();
  function reiniciar() { est = novo(); }
  // ganchos do cotador (index.html): preencher as idades/modo/hospital e ler a cotação
  var gancho = null;
  function configurar(g) { gancho = g; }
  function bonito(n) { return String(n).replace(/^H\.? e Mat\.?\s*/i, 'Hospital e Maternidade ').replace(/^H\s+/, 'Hospital ').replace(/\bSta\b/g, 'Santa').replace(/\bSto\b/g, 'Santo').replace(/^Hosp\.?\s+/i, 'Hospital ').replace(/^H\.\s*/i, 'Hospital ').replace(/^CM\s+/i, 'Centro Médico ').replace(/\s+-\s+/g, ', '); }
  function reais(v) { return 'R$ ' + Math.round(v).toLocaleString('pt-BR'); }
  function cotacao() { try { var c = gancho && gancho.ctx(); return c && c.todos && c.todos.length ? c : null; } catch (e) { return null; } }
  function voc() { return est.nome ? ', ' + est.nome.split(' ')[0] : ''; }


  // Diferenciais tirados das fichas comerciais das operadoras (Helper, nov/2026).
  var DIF = {
    'Alice': { quem: 'a Alice', itens: ['um Time de Saúde só seu, com médico de família e enfermeiro que acompanham você de perto', 'a Alice Agora, atendimento pelo aplicativo 24 horas por dia', 'consultas e exames simples sem carência', 'rede com hospitais de ponta, como Einstein e Sírio-Libanês, nos planos Exclusivo'], resumo: 'é uma operadora nova e digital, focada em cuidado de perto' },
    'Amil': { quem: 'a Amil', itens: ['telemedicina pelo aplicativo', 'o programa Primeiros Cuidados, que acompanha a gravidez e o filho até os 12 anos', 'até 60% de desconto em farmácias parceiras', 'urgência e emergência em todo o Brasil', 'clínicas próprias, as Amil Espaço Saúde'], resumo: 'é uma das maiores do país, com planos do Bronze, mais em conta, até os mais completos' },
    'Bradesco Saúde': { quem: 'a Bradesco', itens: ['reembolso para usar médicos fora da rede, conforme o plano', 'segunda opinião médica antes de cirurgias', 'Clube de Vantagens Bradesco Seguros', 'desconto em farmácias conveniadas'], resumo: 'é conhecida pela rede forte em São Paulo e pelo reembolso' },
    'SulAmérica Saúde': { quem: 'a SulAmérica', itens: ['assistência em viagem pelo Brasil', 'rede com hospitais de referência, como Einstein, Sírio-Libanês e São Luiz, conforme o plano', 'planos de abrangência nacional'], resumo: 'é uma operadora tradicional com rede ampla e planos nacionais' },
    'Porto Saúde': { quem: 'a Porto', itens: ['telemedicina e pediatra 24 horas por vídeo', 'o Seu Clínico na Hora e o Seu Pediatra na Hora, com consulta no mesmo dia em São Paulo', 'coleta de exames em casa sem taxa', 'reembolso de consulta já no Bronze, a partir de uns 95 reais', 'desconto em farmácias e 30% no Teatro Porto'], resumo: 'tem muitos serviços digitais e reembolso desde o plano de entrada' },
    'Hapvida': { quem: 'a Hapvida', itens: ['rede própria, com hospitais e clínicas da própria operadora', 'na pessoa física, o dental Premium sai grátis quando contratado junto'], resumo: 'tem rede própria e vários planos para comparar' },
    'São Cristóvão Saúde': { quem: 'a São Cristóvão', itens: ['hospital próprio na Mooca', 'teleconsulta de pronto-socorro', 'aplicativo completo', 'desconto em medicamentos'], resumo: 'é forte na Zona Leste, com hospital próprio' },
    'Transmontano Saúde': { quem: 'a Transmontano', itens: ['pronto atendimento digital 24 horas, para adulto e criança', 'telemedicina agendada pelo aplicativo', 'Clube de Vantagens e desconto em farmácias', 'desconto na faculdade do grupo'], resumo: 'tem preço acessível e bons serviços digitais' },
    'MedSênior': { quem: 'a MedSênior', itens: ['enfermeiro gestor do cuidado, com acompanhamento por vídeo', 'pronto atendimento virtual 24 horas', 'coleta de exames em casa', 'seguro viagem nacional grátis', 'oficinas de bem-estar e Clube de Vantagens'], resumo: 'é especializada em quem tem mais idade' },
    'Prevent Sênior': { quem: 'a Prevent Sênior', itens: ['espaços pensados para quem tem mais idade', 'programas de prevenção, como rastreio de mama, pulmão e coração', 'coleta de exames em casa', 'teleconsulta com especialistas'], resumo: 'é especializada no público sênior' },
    'São Miguel Saúde': { quem: 'a São Miguel', itens: ['preço baixo', 'rede concentrada na Zona Leste e em Guarulhos'], resumo: 'é uma boa opção econômica para quem mora na Zona Leste' }
  };
  var APELIDO = [[/\balice\b/, 'Alice'], [/\bamil\b/, 'Amil'], [/\bbradesco( saude)?/, 'Bradesco Saúde'], [/sul ?america( saude)?/, 'SulAmérica Saúde'], [/\bporto( seguro| saude)?\b/, 'Porto Saúde'], [/hapvida|notre ?dame( intermedica)?|intermedica/, 'Hapvida'], [/sao cristovao( saude)?/, 'São Cristóvão Saúde'], [/tr[ae]n?smontano( saude)?/, 'Transmontano Saúde'], [/med ?senior/, 'MedSênior'], [/prevent( senior)?/, 'Prevent Sênior'], [/sao miguel(?! paulista)( saude)?/, 'São Miguel Saúde']];
  // benefícios das fichas do Helper (fichas.js), resumidos para a fala
  function beneficiosHelper(op, n) {
    var F = global.FICHAS && global.FICHAS[op]; if (!F || !F.beneficios || !F.beneficios.length) return null;
    var vistos = {};
    return F.beneficios.map(function (b) {
      b = b.replace(/\s*\((Disponível|disponível)[^)]*\)/g, '').replace(/(^|\D)[.;](?!\d)[\s\S]*$/, '$1').replace(/\s*(,? ?conforme|,? ?sujeit|,? ?mediante|,? ?nos limites|,? ?de acordo).*$/i, '').replace(/\s*:\s*/, ': ').trim();
      return b.length > 110 ? b.slice(0, 110).replace(/\s+\S*$/, '') : b;
    }).filter(function (b) { var k = norm(b).split(' ').slice(0, 2).join(' '); if (!b || vistos[k]) return false; vistos[k] = 1; return true; }).slice(0, n || 5);
  }
  function copartOp(op) {
    if (typeof OPERATORS === 'undefined') return null;
    var vals = {};
    ['pf', 'pme'].forEach(function (m) { (OPERATORS[m] || []).forEach(function (o) { if (o.label === op) { if (o.copart) vals[o.copart] = 1; if (o.copartOneLife) vals[o.copartOneLife] = 1; } }); });
    var k = Object.keys(vals);
    if (!k.length) return 'Na ' + op + ', a coparticipação depende do plano escolhido. O Rhuann confirma na proposta.';
    if (k.length === 1 && k[0] === 'sem') return 'Na ' + op + ', os planos do cotador são sem coparticipação: você paga só a mensalidade.';
    if (k.length === 1 && k[0] === 'parcial') return 'Na ' + op + ', os planos do cotador têm coparticipação parcial: além da mensalidade, você paga uma parte quando usa alguns serviços, como consultas, exames simples ou terapias, geralmente com um teto. Em troca, a mensalidade é mais baixa.';
    return 'Na ' + op + ' tem os dois tipos: planos sem coparticipação e planos com coparticipação parcial, em que você paga uma parte quando usa alguns serviços e a mensalidade fica mais baixa. Na cotação eu mostro qual é qual.';
  }
  function operadoraCitada(q) { for (var i = 0; i < APELIDO.length; i++) if (APELIDO[i][0].test(q)) return APELIDO[i][1]; return null; }
  function lista(arr) { return arr.length <= 1 ? arr.join('') : arr.slice(0, -1).join(', ') + ' e ' + arr[arr.length - 1]; }
  function periodo() { var h = new Date().getHours(); return h < 12 ? 'bom dia' : h < 18 ? 'boa tarde' : 'boa noite'; }
  function quarto(p) { return /apart/i.test(p.acomodacao || p.subLabel || '') ? 'apartamento' : 'enfermaria'; }
  function nRede(p) { return p.rede ? p.rede.length : 0; }
  function curtoNome(p) { return String(p.nome).replace(/\s*\((Enfermaria|Apartamento)\)\s*/i, '').trim(); }
  function linhaPlano(p) { var nl = est.zona && est.zona !== '-' ? locaisDe(p).length : -1; return curtoNome(p) + ', ' + reais(p.total) + ' por mês, ' + (nRede(p) ? 'com ' + nRede(p) + ' hospitais e unidades' : 'rede a confirmar') + (nl > 0 ? ' (' + nl + ' na sua região)' : (nl === 0 ? ' (nenhum na sua região)' : '')) + ', quarto ' + quarto(p) + (p.copart && p.copart !== 'sem' && !/sem/i.test(String(p.copart)) ? ', com coparticipação' : ''); }
  function hospitaisDe(p) { return (p.rede || []).map(function (x) { return x.name; }).filter(function (n) { return /^(h\b|h\.|hosp|hospital)/i.test(n) || /hospital|maternidade|einstein|sirio|s[ií]rio|oswaldo|samaritano|nove de julho|s[aã]o luiz|s[aã]o camilo|santa catarina|alem[aã]o|leforte|vila nova star/i.test(n); }); }
  function ganha(maior, menor) { var base = {}; (menor.rede || []).forEach(function (x) { base[x.name] = 1; }); return hospitaisDe(maior).filter(function (n) { return !base[n]; }).map(bonito).map(function (n) { return n.replace(/\s*\([^()]*\)\s*$/, ''); }).filter(function (n, i, a) { return a.indexOf(n) === i; }); }

  // Escolhe até 3 opções (mais em conta, equilíbrio, mais completa) e diz qual indica e por quê.
  function opcoes(ps, contexto) {
    if (!ps || !ps.length) return 'Não encontrei planos com esses critérios entre os que cotei; o Rhuann vê uma alternativa com você.';
    ps = ps.slice().sort(function (a, b) { return a.total - b.total; });
    var barato = ps[0], completo = ps.slice().sort(function (a, b) { return nRede(b) - nRede(a) || a.total - b.total; })[0];
    var meio = null;
    if (ps.length > 2) { var resto = ps.filter(function (p) { return p !== barato && p !== completo; }); resto.sort(function (a, b) { return (nRede(b) / b.total) - (nRede(a) / a.total); }); meio = resto.filter(function (p) { return p.opLabel !== barato.opLabel; })[0] || resto[0]; }
    var esc = [barato]; if (meio) esc.push(meio); if (completo !== barato && esc.indexOf(completo) === -1) esc.push(completo);
    est.recomendados = esc.map(function (p) { return p.key; });
    esc.sort(function (a, b) { return a.total - b.total; });
    var maxRede = Math.max.apply(null, esc.map(nRede));
    var t = (contexto || 'Separei ' + (esc.length === 1 ? 'a melhor opção' : esc.length + ' opções') + ' pra você') + ': ';
    t += esc.map(function (p, i) {
      var primeiraMaior = esc.filter(function (x) { return nRede(x) === maxRede; })[0];
      var r = i === 0 ? 'A mais em conta' : (p === primeiraMaior && nRede(p) > nRede(esc[0]) ? 'A de rede maior' : (i === esc.length - 1 ? 'A mais completa' : 'Outra boa opção'));
      return r + ' é ' + linhaPlano(p);
    }).join('. ') + '.';
    if (esc.length > 1 && esc.every(function (p) { return nRede(p) === nRede(esc[0]); })) t += ' A rede de hospitais é a mesma nessas opções; o que muda é o tipo de plano e alguns benefícios, que o Rhuann detalha na proposta.';
    var ind;
    if (esc.length === 1) ind = barato;
    else if (completo !== barato && completo.total <= barato.total * 1.3) ind = completo;
    else if (meio && nRede(meio) >= nRede(barato) * 1.5 && meio.total <= barato.total * 1.4) ind = meio;
    else ind = barato;
    est.indicado = ind.key;
    var porque;
    if (ind === barato && esc.length > 1) porque = 'porque já atende o que você precisa e é a de menor custo' + (completo !== barato ? '. Se você quiser mais hospitais à disposição, a ' + curtoNome(completo) + ' tem ' + nRede(completo) + ', mas sai ' + reais(completo.total - barato.total) + ' a mais por mês' : '');
    else if (ind === completo) porque = 'porque por uma diferença pequena, ' + reais(completo.total - barato.total) + ' a mais por mês, você leva uma rede bem maior, com ' + nRede(completo) + ' hospitais e unidades';
    else if (ind === meio) porque = 'porque tem bem mais hospitais que a mais barata sem pesar tanto no bolso';
    else porque = 'porque é a que atende';
    if (esc.length > 1) {
      var g = ganha(completo, barato).slice(0, 3);
      t += ' Eu indicaria a ' + curtoNome(ind) + ', ' + porque + '.' + (g.length && ind !== completo ? ' Na mais completa entram, por exemplo, ' + lista(g) + '.' : '');
    }
    return t;
  }


  // Objeções do cliente (base: Xavier, assistente de vendas da Help). Regra de ouro: validar primeiro
  // e terminar com uma pergunta. Adaptado para falar direto com o cliente.
  function objecao(q, temCot) {
    var c = gancho ? cotacao() : null;
    var barato = c ? c.todos.slice().sort(function (a, b) { return a.total - b.total; })[0] : null;
    if (/(ta|esta|achei|muito|bem|meio) caro|caro demais|ficou caro|nao cabe no (bolso|orcamento)|salgado|puxado/.test(q))
      return 'Super entendo' + voc() + ', plano de saúde pesa no bolso mesmo, até a gente ver o custo de um único dia de internação particular. Dá para deixar mais leve de três jeitos: um plano com coparticipação, em que a mensalidade é menor e você paga uma parte quando usa; um plano regional; ou, se você tiver CNPJ ou MEI, contratar pela empresa, que usa uma tabela diferente da de pessoa física.' + (barato ? ' Aqui, a opção mais em conta está em ' + reais(barato.total) + ' por mês.' : '') + ' Quanto ficaria confortável pagar por mês?' + (est.esperando = 'orcamento', est.orcPend = true, '');
    if (/nao tenho dinheiro|sem dinheiro|desempregad|orcamento apertado|nao posso pagar|apertado/.test(q))
      return 'Entendo' + voc() + ', orçamento apertado é realidade e a gente respeita. Só lembra que, se aparecer uma urgência, o custo particular é muito alto. Dá para olhar uma opção básica, regional ou com coparticipação, que caiba no que você pode pagar hoje. Quanto daria para investir por mês?' + (est.esperando = 'orcamento', est.orcPend = true, '');
    if (/nao confio|corretor (e|eh) golpe|golpe|e confiavel|e seguro contratar|tenho medo/.test(q))
      return 'Super entendo o receio' + voc() + '. O Rhuann é corretor há 3 anos, com CNPJ, e o contrato é feito direto com a operadora, regulada pela ANS. O corretor não cobra nada a mais: o preço é o mesmo da tabela da operadora. Quer que ele te ligue rapidinho para explicar como funciona?' + (est.esperando = 'contato', est.contatoOferecido = true, '');
    if (/ja tenho (um )?corretor|tenho corretor/.test(q))
      return 'Que bom ter alguém de confiança' + voc() + '! Mesmo assim, vale comparar sem compromisso para ver se a sua condição ainda é a melhor. Quer que eu te mostre as opções para você comparar com calma?' + (est.esperando = 'opcoes', '');
    if (/ja fechei|ja contratei|fechei com outr/.test(q))
      return 'Parabéns pela contratação' + voc() + '! O mais importante é você e sua família estarem protegidos. Fico à disposição se quiser comparar no próximo reajuste. Até mais!' + (est.acao = 'encerrar', '');
    if (/(ja tenho|tenho) (um )?plano.*(satisfeit|gosto|bom)|estou satisfeit|nao quero trocar/.test(q))
      return 'Que ótimo' + voc() + ', ter plano hoje em dia é essencial! Que tal um comparativo rápido com o seu plano atual, só para ter certeza de que você não está pagando a mais pela mesma cobertura? Quanto você paga hoje por mês?' + (est.esperando = 'valoratual', est.temPlano = true, '');
    if (/vou pensar|preciso pensar|mais tempo|depois eu vejo|vou analisar/.test(q))
      return 'Claro' + voc() + ', decisão importante pede calma. Me conta: o que mais pesou até aqui, o valor ou os hospitais? Assim eu já te deixo a melhor opção separada.' + (est.esperando = 'pesou', '');
    if (/(ver|falar|conversar|decidir) com (meu|minha) (marido|esposa|mulher|socio|familia)|vou ver com/.test(q))
      return 'Perfeito' + voc() + ', decisão em família tem que ser conversada mesmo. Posso gerar um PDF com as melhores opções para vocês olharem juntos, ou o Rhuann te manda tudo no WhatsApp. Qual prefere?' + (est.esperando = 'pdfouzap', '');
    if (/manda (no|pelo|por) (whats|zap)|me (manda|envia) (por|no) (whats|zap|email|e-mail)|manda por e-?mail/.test(q))
      return 'Mando sim' + voc() + '! Para o Rhuann te mandar certinho, qual é o seu nome?' + (est.contatoOferecido = true, est.esperando = est.nome ? 'tel' : 'nome', '');
    if (/me liga (mais tarde|depois)|liga depois|agora nao posso|sem tempo|nao tenho tempo|correria/.test(q))
      return 'Sem problema' + voc() + ', não quero atrapalhar sua rotina. Me deixa seu nome e WhatsApp que o Rhuann te chama no melhor horário. Qual é o seu nome?' + (est.contatoOferecido = true, est.esperando = est.nome ? 'tel' : 'nome', '');
    if (/pesquisando|so (pesquisando|olhando|cotando)|estou cotando|vou pesquisar/.test(q))
      return 'Faz todo sentido pesquisar' + voc() + ', é o melhor jeito de não errar. O que você quer comparar com mais calma: os hospitais ou a faixa de preço? Eu já te adianto as opções.';
    if (/esperar (virar )?o ano|virada do ano|ano que vem|janeiro|depois do ano novo/.test(q) && !/rio de janeiro/.test(q))
      return 'Faz sentido pensar na virada do ano' + voc() + '. Só um detalhe: as tabelas costumam ser reajustadas, e a carência só começa a contar depois que o plano de saúde é contratado. Quer que eu deixe as opções prontas para você?';
    if (/nao uso (muito )?medico|quase nao uso|nunca fico doente|raramente/.test(q))
      return 'Melhor ainda' + voc() + '! Quem usa pouco não precisa pagar mensalidade cheia: com coparticipação a mensalidade cai bastante e você só paga um valor pequeno quando usar. E o plano fica para o dia em que você precisar de verdade. Quer ver as opções com coparticipação?';
    if (/nao quero (mandar|enviar) document|documento agora/.test(q))
      return 'Super entendo a cautela com seus dados' + voc() + '. Para ver os valores, eu só preciso das idades. Documento só entra no final, se você gostar e quiser contratar.';
    if (/fidelidade|multa|prazo minimo|contrato de 12|amarrad/.test(q))
      return 'Te entendo' + voc() + ', ninguém gosta de ficar preso. No plano para pessoa física você pode cancelar quando quiser, sem multa. No empresarial, o contrato tem 12 meses de vigência mínima, e depois é só avisar com 60 dias. O Rhuann te mostra as opções com menos travas.';
    if (/(doenca|condicao) pre.?existente|ja tenho (uma )?doenca|sou diabetic|tenho pressao alta|hipertens|cancer|tratamento/.test(q) && !/carencia de/.test(q))
      return 'Totalmente compreensível a preocupação' + voc() + ', e isso é muito comum. Você declara a condição na contratação e o plano aceita. Para essa doença pode haver uma cobertura parcial de até 24 meses só em cirurgias e procedimentos complexos ligados a ela; consultas, exames e urgência seguem normais. Em empresas maiores, isso pode nem existir. Quer que eu cote para você?';
    if (/minha empresa (e|eh) pequena|so tenho eu|empresa pequena|poucos funcionarios/.test(q))
      return 'Melhor ainda' + voc() + ', empresa pequena tem tabelas boas já a partir de 2 pessoas, e algumas operadoras aceitam até 1. Quantas pessoas entrariam e qual a idade de cada uma?' + (est.paraQuem = 'empresa', est.esperando = 'idades', '');
    if (/^nao quero( contratar| plano| mais)?\b(?! (dizer|falar|informar|responder|passar))|nao tenho interesse|nao me interessa/.test(q))
      return 'Sem problemas' + voc() + ', respeito total a sua decisão. Só por curiosidade, o que mais pesou: o valor, a rede de hospitais ou o momento?' + (est.esperando = 'pesou', '');
    return null;
  }


  // região: "moro em Itaquera", "zona leste", "perto da Paulista"
  function foraDeSP() { var e = global.document && global.document.getElementById('cidade'); return !!e && e.value === 'out'; }
  function avisoForaSP() { return 'Hoje o meu foco é São Paulo, então não mostro valores de outros estados' + voc() + '. Chama o Rhuann no ' + ZAP_TXT + ' que ele vê com você o que dá para fazer na sua região.'; }
  function detectaZona(q) {
    var A = global.Assistente; if (!A || !A.ZONA_DE) return null;
    q = q.replace(/\b(plano|planos|seguro|seguros|convenio|de|minha|sua|nossa) saude\b/g, ' '); var m = q.match(/\bzona (leste|norte|sul|oeste)\b/); if (m) return { zona: 'Zona ' + m[1].charAt(0).toUpperCase() + m[1].slice(1), bairro: '' };
    if (/\bcentro\b|paulista/.test(q)) return { zona: 'Centro', bairro: /paulista/.test(q) ? 'bela vista' : '' };
    var ks = Object.keys(A.ZONA_DE).filter(function (b) { return b.length > 3 && b !== 'centro'; }).sort(function (a, b) { return b.length - a.length; });
    for (var i = 0; i < ks.length; i++) if ((' ' + q + ' ').indexOf(' ' + ks[i] + ' ') !== -1) return { zona: A.ZONA_DE[ks[i]], bairro: ks[i] };
    return null;
  }
  function locaisDe(p) {
    var A = global.Assistente; if (!A || !est.zona || !p.rede) return [];
    return p.rede.filter(function (h) { return /(^|,)\s*(H|PS|PSA|PA|M)\b/.test(h.siglas || 'H') && A.zonaDe(h.name) === est.zona; });
  }
  function falarRegiao(c) {
    var A = global.Assistente; var lugar = est.bairro ? est.bairro.replace(/\b\w/g, function (l) { return l.toUpperCase(); }) : est.zona;
    var M = global.Motor, base = est.hospTermos && est.hospTermos.length ? c.todos.filter(function (p) { return p.rede && est.hospTermos.every(function (t) { return (M.redeTem(p.rede, t) || []).length; }); }) : c.todos;
    if (!base.length) base = c.todos;
    var com = base.map(function (p) { return { p: p, n: locaisDe(p).length }; }).filter(function (x) { return x.n > 0; });
    if (!com.length) return 'Para ' + lugar + ', nenhuma das opções cotadas tem hospital ou pronto-socorro na região. O Rhuann vê com você uma alternativa perto de casa.';
    com.sort(function (a, b) { return b.n - a.n || a.p.total - b.p.total; });
    var melhor = com[0], barato = com.slice().sort(function (a, b) { return a.p.total - b.p.total; })[0];
    var nomes = locaisDe(melhor.p).sort(function (a, b) { return (/(^|,)\s*H\b/.test(b.siglas || '') ? 1 : 0) - (/(^|,)\s*H\b/.test(a.siglas || '') ? 1 : 0); }).map(function (h) { return bonito(h.name).replace(/\s*\([^()]*\)\s*$/, ''); }).filter(function (n, i, a) { return a.indexOf(n) === i; }).slice(0, 3);
    est.recomendados = [barato.p.key, melhor.p.key].filter(function (k, i, a) { return a.indexOf(k) === i; });
    var t = 'Para quem mora ' + (est.bairro ? 'em ' : 'na ') + lugar + ', ' + com.length + ' das opções' + (base !== c.todos ? ' com o hospital que você pediu' : '') + ' têm hospital ou pronto-socorro na região. A com mais opções perto de você é ' + curtoNome(melhor.p) + ', com ' + melhor.n + ' ' + (est.zona === 'Centro' ? 'no' : 'na') + ' ' + est.zona + (nomes.length ? ', como ' + lista(nomes) : '') + ', por ' + reais(melhor.p.total) + ' por mês.';
    if (barato.p !== melhor.p) t += ' A mais em conta que ainda atende na região é ' + curtoNome(barato.p) + ', por ' + reais(barato.p.total) + ', com ' + barato.n + ' por perto.';
    return t;
  }

  // corrige erros de digitação nas palavras que importam ("carncia", "qanto", "atnde", "Prevnt")
  var VOCAB = ['cancelei', 'cancelou', 'cancelaram', 'manda', 'mande', 'manda', 'radioterapia', 'ambulancia', 'reclamar', 'homoafetivo', 'funcionario', 'registrado', 'adesao', 'rhuann', 'janeiro', 'campinas', 'melhor', 'mandar', 'contratar', 'colocar', 'socio', 'ilimitada', 'inativo', 'whatsapp', 'catarata', 'miopia', 'hernia', 'vesicula', 'autismo', 'acupuntura', 'pilates', 'bariatrica', 'protese', 'quimioterapia', 'hemodialise', 'transplante', 'vacina', 'oculos', 'preexistente', 'sinistralidade', 'carteirinha', 'aposentei', 'demitido', 'obstetra', 'nutricionista', 'fonoaudiologo', 'carencia', 'quanto', 'atende', 'aceita', 'cancela', 'cancelar', 'cancelo', 'coparticipacao', 'reembolso', 'dependente', 'hospital', 'prevent', 'transmontano', 'trasmontano', 'notredame', 'intermedica', 'sulamerica', 'bradesco', 'hapvida', 'medsenior', 'catarina', 'marcelina', 'einstein', 'samaritano', 'oswaldo', 'leforte', 'sabara', 'cristovao', 'beneficencia', 'portuguesa', 'libanes', 'internacao', 'cirurgia', 'consulta', 'consultas', 'ressonancia', 'tomografia', 'fisioterapia', 'terapia', 'parto', 'cesarea', 'urgencia', 'emergencia', 'exames', 'documentos', 'reajuste', 'plano', 'planos', 'convenio', 'empresa', 'gravida', 'grávida', 'endoscopia', 'mamografia', 'ultrassom', 'psicologo', 'portabilidade', 'operadora', 'telemedicina', 'beneficios', 'vantagens', 'nacional', 'regional', 'abrangencia', 'apartamento', 'enfermaria', 'tempo', 'bandeirantes', 'ipiranga', 'interlagos', 'aumenta', 'esperar', 'viagem', 'atraso', 'compensa', 'escuta', 'gostei', 'guaianases', 'sangue', 'miguel', 'camilo', 'paula', 'hospitalar', 'ambulatorial', 'virginia', 'isabel', 'paulistano', 'joana', 'matre', 'hospitais'];
  var PROTEGE = /^(porto|perto|pronto|santo|santa|posso|preco|junto|certo|tanto|ponto|quarto|parte|parece|pessoa|pessoas|exame|plena|placa|quanta|quantos|quantas|atender|atendem|atendeu|aceitam|aceitar|cancelam|hospitais|tempos|plano|seguro|saude|senior|miguel|alice|santos|campos|carta|cartao|tenho|temos|consulto|conta|contar|dentista|empresas|planta|carece|cancer|cuidado|todos|meses|anos|dias|valor|valores|barato|caro|caros|bairro|bairros|cidade|zona|onde|quando|quero|queria|gente|filho|filha|filhos|esposa|marido|mulher|mae|pai|idade|idades|pagar|pago|paga)$/;
  function dist(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 9;
    var d = []; for (var i = 0; i <= a.length; i++) { d[i] = [i]; } for (var j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  function corrigeDigitacao(q) {
    return q.split(' ').map(function (w0) {
      var mm = w0.match(/^(.*?)([?!.,;:]*)$/), w = mm[1], pont = mm[2];
      return corrigePalavra(w) + pont;
    }).join(' ');
  }
  function corrigePalavra(w) {
    return [w].map(function (w) {
      if (w.length < 5 || VOCAB.indexOf(w) !== -1 || PROTEGE.test(w)) return w;
      var melhor = w, nota = w.length >= 8 ? 2 : 1;
      for (var i = 0; i < VOCAB.length; i++) { var dd = dist(w, VOCAB[i]); if (dd <= nota && dd > 0) { melhor = VOCAB[i]; nota = dd - 1; if (nota < 0) break; } }
      return melhor;
    })[0];
  }
  // tira cumprimentos e muletas do começo quando vem mais coisa depois ("oi, documentos da Amil")
  function limpa(texto) {
    var t = String(texto || '').trim(), antes;
    do {
      antes = t;
      t = t.replace(/^(escuta|mo[cç][oa]|[oô]|ei|oi|ol[aá]|opa|e a[ií]|bom dia|boa tarde|boa noite|tipo|ent[aã]o|olha|[eé]|bom(?! dia| tarde)|ah|hum|uma pergunta:?|me tira uma d[uú]vida:?|queria saber( se)?|gostaria de saber( se)?|deixa eu te perguntar|pergunta)[,!.:]?\s+(?=\S.+)/i, '');
    } while (t !== antes);
    return t;
  }
  // ===== respostas de conhecimento (coberturas, regras e dúvidas comuns) — vêm antes das objeções =====
  var ZAP_TXT = 'WhatsApp (11) 98609-4177';
  var AVISO_COB = ' A cobertura final depende do contrato e da análise da operadora, e o Rhuann confirma com você.';
  var EH_PERG = /\?|^(o que|oque|qual|quais|como|quando|onde|quanto|quantos|quantas|posso|pode|podem|tem |tenho que|existe|da pra|consigo|preciso|e se|se eu|voces|voce|vcs|a operadora|o plano|meu|minha|cobre|e coberto|isso|quem)\b/;
  var COB = [
    [/acupuntura/, 'Acupuntura está no Rol da ANS: o plano cobre quando é feita por médico (acupunturista) da rede, com pedido médico.'],
    [/pilates|\brpg\b|hidroginastica|academia|personal/, 'Pilates, RPG e atividades físicas não estão no Rol da ANS, então o plano não é obrigado a cobrir. Fisioterapia com pedido médico, sim, e sem limite de sessões.'],
    [/autis|\btea\b|\baba\b|terapia ocupacional/, 'Sim. Desde 2022 a ANS acabou com o limite de sessões de psicólogo, fonoaudiólogo, terapia ocupacional e fisioterapia, e o tratamento do autismo (TEA) é coberto com o método indicado pelo médico, como ABA. Precisa de pedido médico e de profissionais da rede.'],
    [/fono/, 'Fonoaudiólogo é coberto com pedido médico e, desde 2022, sem limite de sessões por ano.'],
    [/nutricionista|nutricao/, 'Consulta com nutricionista é coberta com pedido médico. O número de sessões por ano segue as diretrizes da ANS (DUT) para cada condição, como diabetes, obesidade ou gestação.'],
    [/fisioterap/, 'Fisioterapia é coberta com pedido médico e, desde 2022, sem limite de sessões por ano. Em planos com coparticipação você paga uma parte de cada sessão.'],
    [/cirurgia plastica|plastica|estetic|lipo|botox|harmonizacao|silicone/, 'Cirurgia só por estética o plano não cobre. A reparadora, sim: por exemplo, reconstrução da mama depois de câncer, correção após acidente e retirada de excesso de pele depois da bariátrica, quando cumpre os critérios da ANS.'],
    [/miopia|refrativa|lasik|grau (do|da|de) (olho|vista)/, 'Cobre a cirurgia refrativa (miopia, hipermetropia, astigmatismo) quando o caso está dentro das regras da ANS (DUT): maior de 18 anos, grau estável há pelo menos 1 ano e grau dentro da faixa prevista, a partir de cerca de 5 graus de miopia. Abaixo disso, não é obrigatório.'],
    [/catarata/, 'Sim, a cirurgia de catarata é coberta, inclusive a lente intraocular, com pedido do oftalmologista. Como é procedimento cirúrgico, a carência é de até 180 dias.'],
    [/quimio|radioterap|tratamento (de|do|para) cancer|oncolog|cancer em casa|remedio (de|para|pra) cancer|medicamento (de|para|pra) cancer/, 'Sim. O tratamento do câncer é coberto: quimioterapia (inclusive a oral, tomada em casa, que a lei obriga o plano a fornecer), radioterapia, cirurgias e exames. Se a doença já existia antes de contratar, pode haver cobertura parcial temporária para cirurgias e procedimentos complexos ligados a ela, por até 24 meses.'],
    [/psicolog|psicoterapia|(^| )terapia\b/, 'Psicólogo é coberto, e desde 2022 não há mais limite de sessões por ano: basta o pedido do médico e um profissional da rede. Psiquiatra também é coberto, como qualquer consulta médica.'],
    [/hemodialise|dialise/, 'Sim, hemodiálise e diálise peritoneal são cobertas, com pedido médico. Se a doença renal já existia antes de contratar, pode haver cobertura parcial temporária por até 24 meses para procedimentos de alta complexidade ligados a ela.'],
    [/transplante/, 'O Rol da ANS garante transplante de rim, de córnea e de medula óssea, com as despesas do doador vivo e o acompanhamento depois. Para outros órgãos, como fígado, vale confirmar com a operadora, porque depende da atualização do Rol e do caso. O órgão de doador falecido segue a fila única do Sistema Nacional de Transplantes.'],
    [/home ?care|internacao domiciliar|atendimento (em|no) (casa|domicilio)/, 'Home care não é obrigatório pelo Rol da ANS. Alguns planos oferecem quando substitui uma internação, e nesses casos a Justiça costuma garantir. Atendimento domiciliar comum, como enfermagem em casa, não é coberto.'],
    [/cannabis|canabidiol|\bcbd\b/, 'Medicamentos à base de cannabis são de uso em casa, e o plano não é obrigado a fornecer remédio para tomar em casa, com exceção da quimioterapia oral. Há decisões na Justiça em casos específicos, mas não é cobertura garantida.'],
    [/remedio|medicamento|farmacia|alto custo|imunobiolog/, 'Na internação, todos os remédios são cobertos. Para tomar em casa, o plano só é obrigado a fornecer a quimioterapia oral e alguns medicamentos específicos do Rol; remédio de farmácia não é coberto. Algumas operadoras dão desconto em farmácias parceiras.'],
    [/fertiliza|in vitro|\bfiv\b|inseminacao|reproducao assistida/, 'Fertilização in vitro e inseminação artificial não são obrigatórias por lei, então os planos não cobrem. O planejamento familiar é coberto: consultas, exames, DIU, laqueadura e vasectomia.'],
    [/genetic|\bdna\b|exoma/, 'Alguns exames genéticos são cobertos, mas só nos casos previstos nas diretrizes da ANS (DUT), com pedido médico e critérios bem definidos.'],
    [/check.?up|exames de rotina|exame preventivo/, 'Não existe um "pacote check-up", mas consultas e exames preventivos são cobertos com pedido médico: exames de sangue, preventivo, mamografia, ultrassom e outros. Basta passar pelo clínico e ele pede os exames.'],
    [/ergometric|holter|mapa|ecocardiograma|eletrocardiograma/, 'Sim, exames do coração como eletrocardiograma, teste ergométrico, holter, MAPA e ecocardiograma são cobertos com pedido médico.'],
    [/robotic|robo /, 'O Rol garante a cirurgia, mas não necessariamente a técnica robótica. Em geral o plano cobre pela técnica convencional ou por vídeo, e a robótica depende do plano e do hospital, às vezes com pagamento à parte. Vale confirmar com a operadora antes.'],
    [/internacao psiquiatric|psiquiatric|dependencia (quimica|alcool)|alcoolism|droga|desintoxicacao|clinica de recuperacao/, 'Sim. Tratamento psiquiátrico e de dependência química são cobertos, incluindo internação para desintoxicação. Depois de 30 dias de internação psiquiátrica no ano, o contrato pode prever coparticipação de até 50%.'],
    [/bariatric|reducao de estomago/, 'A bariátrica é coberta para quem tem entre 18 e 65 anos e IMC de 40 ou mais, ou de 35 com doenças ligadas ao peso, como diabetes ou pressão alta, depois de tratamento clínico sem sucesso. A carência é de até 180 dias, e se a obesidade já existia pode haver cobertura parcial temporária por até 24 meses.'],
    [/protese|ortese|joelho|quadril|marcapasso|stent|parafuso/, 'Próteses e órteses ligadas ao ato cirúrgico, como prótese de joelho e de quadril, stent, marcapasso e parafusos, são cobertas junto com a cirurgia. As que não estão ligadas a uma cirurgia, como cadeira de rodas e aparelho auditivo, não são.'],
    [/hernia|vesicula|apendic|amigdal|adenoide|varizes|hemorroid|mioma|histerectomia|prostata/, 'Sim, é cirurgia do Rol da ANS e o plano cobre, com pedido médico, na rede do plano. A carência para cirurgias é de até 180 dias. Se o problema já existia antes de contratar, pode haver cobertura parcial temporária por até 24 meses.'],
    [/pedra no rim|calculo renal|litotripsia/, 'Sim. A crise de cálculo renal é atendida como urgência depois de 24 horas de contrato, e o tratamento, como litotripsia ou cirurgia, é coberto depois da carência de procedimentos, de até 180 dias.'],
    [/vacina/, 'Vacinas não estão no Rol da ANS, então o plano não é obrigado a cobrir. Algumas operadoras fazem campanha de vacina da gripe para clientes, e o SUS aplica as vacinas do calendário de graça.'],
    [/oculos|lente de contato|aparelho auditivo/, 'Óculos, lentes de contato e aparelho auditivo não são cobertos pelo plano de saúde. Consultas e exames com oftalmologista e otorrino, sim.'],
    [/exterior|fora do pais|internacional|outro pais|europa|estados unidos|eua/, 'Plano de saúde no Brasil cobre só em território nacional. Para viagem ao exterior, o certo é um seguro viagem. Alguns planos mais completos incluem seguro viagem ou reembolso internacional.'],
    [/ambulancia|remocao|uti movel/, 'A remoção de ambulância entre hospitais é coberta quando o médico indica que é necessária. Ambulância para te buscar em casa depende do contrato: alguns planos têm, outros não. Em emergência, o SAMU (192) atende todo mundo.'],
    [/doula/, 'A doula não está no Rol da ANS, então o plano não paga. Mas a lei garante um acompanhante de sua escolha no pré-parto, no parto e no pós-parto, e vários hospitais aceitam a doula além dele.'],
    [/parto humaniz|parto normal|cesarea/, 'O parto, normal ou cesárea, é coberto nos planos com obstetrícia, depois da carência de até 300 dias. O parto humanizado depende do hospital e da equipe: vários hospitais da rede têm. Se quiser uma equipe particular, isso é por fora ou por reembolso.'],
    [/acompanhante/, 'Sim. A lei garante acompanhante para a gestante no pré-parto, parto e pós-parto, e para crianças, adolescentes, idosos e pessoas com deficiência internadas. Nesses casos, as despesas dele, como acomodação e alimentação, são cobertas.'],
    [/pre.?natal/, 'Sim, o pré-natal é coberto: consultas com o obstetra e exames como ultrassons e exames de sangue, depois das carências de consultas e exames. Só o parto tem carência maior, de até 300 dias.'],
    [/uti neonatal|bercario|neonat/, 'Sim. O recém-nascido é coberto nos primeiros 30 dias pelo plano da mãe, inclusive na UTI neonatal. Se você incluir o bebê no plano em até 30 dias, ele entra sem carência.'],
  ];
  function conhecimentoExtra(q, temCot) {
    if (/^(eu )?(ja tive|tinha)( plano)?,? mas (cancelei|cancelaram|sai|parei)|cancelei (o|meu) plano/.test(q)) { est.temPlano = false; return 'Entendi' + voc() + '. Sem plano ativo, as carências começam do zero, mas algumas operadoras reduzem a carência para quem saiu do plano há pouco tempo, com a carta de permanência e os últimos boletos. Há quanto tempo você cancelou? E me fala as idades que eu já cotar.'; }
    if (/^(uma duvida:? |so uma duvida:? )tudo (bem|bom|certo|joia)\??$/.test(q)) return 'Tudo ótimo, obrigado por perguntar' + voc() + '! Qual é a sua dúvida? Pode ser sobre preço, hospitais, carência ou qualquer coisa do plano.';
    var pergCob = /\b(cobre|cobrem|cobertura|coberto|coberta|paga|pagam|inclui|incluso|tem direito|faz|fazem|limite)\b/.test(q);
    if (pergCob && !/\b(hospital|maternidade)\b/.test(q)) for (var i = 0; i < COB.length; i++) if (COB[i][0].test(q)) return COB[i][1] + AVISO_COB;
    if (/(?:o )?que (e|significa) (doenca|lesao)? ?pre.?exist|doenca pre.?exist\w* (e|o que)|(?:o )?que e \bcpt\b|\bcpt\b (e|o que)|cobertura parcial temporaria/.test(q))
      return 'Doença preexistente é a que você já sabe que tem quando contrata, como diabetes, pressão alta ou hérnia. Você informa na declaração de saúde, e a operadora pode aplicar a CPT (cobertura parcial temporária): por até 24 meses, só cirurgias, UTI e procedimentos de alta complexidade ligados a essa doença ficam de fora. Consultas, exames e o resto continuam cobertos normalmente depois das carências.';
    if (/(tenho|tem|teve|tive|com|sou) (diabet|pressao alta|hipertens|asma|cancer|hernia|depressao|ansiedade|doenca|problema (de|no|na)|cardiac|obes|renal|epileps|artrose|lupus|hiv)|preciso declarar|declaracao de saude|mentir|omitir|esconder (a|uma) doenca/.test(q)) {
      if (/mentir|omitir|esconder/.test(q)) return 'Não vale a pena omitir: esconder uma doença que você sabia que tinha é fraude, e a operadora pode pedir o cancelamento do contrato na ANS e cobrar o que gastou. Declarando, você só fica com a cobertura parcial temporária daquela doença por até 24 meses, e o resto é coberto normalmente.';
      return 'Ter uma doença não impede a contratação' + voc() + ': pelas regras da ANS a operadora não pode recusar por esse motivo, e a análise da proposta é dela. Você informa na declaração de saúde, e para essa doença pode haver a CPT: por até 24 meses, só cirurgias, UTI e procedimentos de alta complexidade ligados a ela ficam de fora. Consultas, exames e tratamento clínico são cobertos depois das carências normais.' + (/2 anos|24 meses|operar|cirurgia/.test(q) ? ' Então, se a cirurgia for por causa da doença que já existia, sim, pode ser preciso esperar até 24 meses, a não ser na urgência.' : '') + ' Em empresas com 30 vidas ou mais, em geral não há CPT nem carência, conforme a análise da operadora.';
    }
    if (/idade (maxima|limite)|limite de idade|(mae|pai|avo|sogr\w*|ela|ele|eu) (tem|tenho) (6|7|8|9)\d anos|pessoa de (6|7|8|9)\d|(6|7|8|9)\d anos.*(consegue|pode|aceita)|plano (pra|para) idos/.test(q) && !/quanto|valor|preco/.test(q))
      return 'Não existe idade máxima' + voc() + ': por lei nenhuma operadora pode recusar alguém pela idade. O que muda é o preço, porque a última faixa é a de 59 anos ou mais, e depois dela não há mais aumento por idade, só o reajuste anual. Para quem tem 44 anos ou mais, a MedSênior é feita para esse público (e a Prevent Sênior, no individual). Me fala as idades que eu cotar.';
    if (/(ja estou|estou|to|ja to|ela esta|minha (esposa|mulher|filha) (esta|ta)) gravid|gravida de \d/.test(q))
      return 'Dá para contratar' + voc() + ', mas o parto tem carência de até 300 dias, então um parto antes disso não fica coberto pelo plano novo. O pré-natal (consultas e exames) entra depois das carências menores. Durante a carência do parto, o atendimento de urgência da gestação é limitado. Se você já tem plano, a portabilidade pode aproveitar a carência cumprida. Quer que o Rhuann veja o seu caso?';
    if (/obstetra|medico particular|escolher (o|meu|a) medic|(meu|minha) medic\w* (pode|vai|atende pelo|aceita|faz pelo)/.test(q) && !/(e|eh|trabalha|atende) (do|da|no|na) (hospital )?[a-z]/.test(q))
      return 'Você escolhe qualquer médico da rede do plano' + voc() + '. Se o seu médico não atende pelo plano, dá para usar um plano com reembolso (você paga e recebe parte de volta) ou pagar só os honorários dele à parte. Me fala o nome do médico ou do hospital em que ele atende que eu te ajudo a ver.';
    if (/rol.*(taxativo|exemplificativo)|(taxativo|exemplificativo).*rol|fora do rol|nao (esta|ta) no rol/.test(q))
      return 'O Rol da ANS é a lista mínima do que todo plano tem de cobrir. Pela Lei 14.454/2022 e pela decisão do STF de 2025, algo fora do Rol também pode ter cobertura se cumprir critérios como pedido médico, comprovação científica de que funciona, registro na Anvisa e não haver alternativa no Rol. Na prática, é analisado caso a caso.';
    if (/(negou|negaram|negado|negativa|recusou|nao autoriz\w*)|reclamar (na|da|para a) ans|reclamacao (na|ans)|\bnip\b/.test(q))
      return 'Se o plano negar' + voc() + ': 1) peça a negativa por escrito, com o motivo (a operadora é obrigada a informar); 2) reclame na ouvidoria da operadora; 3) se não resolver, registre na ANS pelo site gov.br/ans ou pelo 0800 701 9656, que abre uma notificação (NIP) e a operadora tem prazo para responder. Em caso urgente, dá para buscar a Justiça com pedido de liminar.';
    if (/prazo (pra|para|de) (marcar|agendar|atendimento|consulta)|quanto tempo (pra|para) (marcar|agendar|conseguir)/.test(q))
      return 'A ANS define prazos máximos: consulta básica (clínico, pediatra, ginecologista) em até 7 dias úteis; outras especialidades em até 14 dias úteis; exames simples em até 3 dias úteis; urgência e emergência, atendimento imediato. Se a operadora não cumprir, você pode reclamar na ANS.';
    if (/demiti|mandado embora|sai da empresa|perdi o emprego/.test(q))
      return 'Se você foi demitido sem justa causa e pagava parte do plano todo mês, a lei permite continuar no plano da empresa pagando o valor inteiro, por um terço do tempo em que ficou nele (mínimo de 6 meses e máximo de 2 anos). Se a empresa pagava tudo sozinha, esse direito não vale. Depois disso, pode ser possível fazer portabilidade para um plano novo sem cumprir carência de novo, se cumprir as regras da ANS.';
    if (/aposent/.test(q))
      return 'Se você se aposentou e pagava parte do plano da empresa, pode continuar nele pagando o valor inteiro: quem contribuiu por 10 anos ou mais fica pelo tempo que quiser; com menos tempo, fica 1 ano para cada ano de contribuição. Depois disso, pode ser possível fazer portabilidade para outro plano sem cumprir carência de novo, se cumprir as regras da ANS.';
    if (/(empresa|cnpj|mei) (aberta|abriu|novo|nova|recente)|abri (a|minha) (empresa|mei|cnpj)|(cnpj|mei) (com|de) (pouco|\d+ (dia|mes|meses))|tempo de cnpj|quanto tempo (de|precisa ter) (cnpj|empresa|mei)/.test(q))
      return 'Depende da operadora' + voc() + ': muitas aceitam LTDA logo depois da abertura, enquanto para MEI várias pedem 6 meses de CNPJ. O Rhuann confere quais aceitam o seu caso. Me fala as idades que eu já te mostro os valores.';
    if (/cnpj (esta |ta |e )?(inativ|baixad|inapt|suspens)|empresa (inativ|parada|fechad)/.test(q))
      return 'Para fazer o plano empresarial, o CNPJ precisa estar ativo e regular na Receita. Se ele estiver inativo, inapto ou baixado, o primeiro passo é regularizar. Enquanto isso, dá para olhar um plano individual ou familiar.';
    if (/funcionario registrado|(precisa|preciso) (ter|de) funcionario|(so|somente|apenas) (os|com) socios|socio (pode|entra)|colocar (o |meu |um )?socio|vinculo|prestador|\bpj\b (pode|entra)|estagiario/.test(q))
      return 'Não precisa ter funcionário registrado' + voc() + '. Podem entrar os sócios (pelo contrato social), funcionários CLT e, em várias operadoras, prestadores de serviço com contrato e estagiários. No MEI, o próprio titular já pode. Cada pessoa precisa comprovar o vínculo com a empresa.';
    if (/quantas (pessoas|vidas)|(minimo|numero) de (pessoas|vidas)|(a partir de|quantos) (quantas|funcionarios)/.test(q))
      return 'Dá para fazer plano empresarial a partir de 1 vida' + voc() + ': Alice, Hapvida e São Miguel aceitam 1 pessoa; a Amil a partir de 2; Bradesco, Porto e SulAmérica a partir de 3. Com 30 vidas ou mais, em geral não há carência nem CPT.';
    if (/(plano|planos) (por|de) adesao|(?:o )?que e adesao|coletivo por adesao/.test(q))
      return 'Plano por adesão é o contratado por meio de uma entidade, como sindicato, conselho de classe ou associação, com uma administradora de benefícios no meio. O reajuste dele não tem teto da ANS, como no empresarial. O cotador mostra planos empresariais (PME e MEI) e individuais; se você tiver uma entidade de classe, o Rhuann avalia se compensa.';
    if (/enfermaria (ou|e|x) (quarto|apartamento)|(quarto|apartamento)( individual| privativo| sozinho)? (ou|e|x) enfermaria|diferenca (entre|de|do)? ?(quarto|apartamento|enfermaria)|(?:o )?que e (enfermaria|apartamento)/.test(q))
      return 'A diferença é só na internação' + voc() + ': na enfermaria você divide o quarto com outros pacientes (normalmente 2 ou 3); no apartamento o quarto é só seu, com banheiro e lugar para o acompanhante. Consultas, exames e pronto-socorro são iguais nos dois. O apartamento custa em média 10% a 20% a mais.';
    if (/sinistralidade/.test(q))
      return 'Sinistralidade é quanto o grupo usou do plano comparado ao que pagou. Se a empresa paga 100 e usa 90, a sinistralidade é de 90%. Ela pesa no reajuste dos planos empresariais: quanto mais o grupo usa, maior tende a ser o aumento. Em empresas pequenas, a operadora junta vários contratos para calcular, o que dilui esse efeito.';
    if (/carteirinha|cartao do plano/.test(q))
      return 'A carteirinha é digital: assim que o plano começa, ela aparece no aplicativo da operadora, e você já pode usar com o CPF ou o número dela. Algumas operadoras também mandam o cartão físico pelo correio.';
    if (/assinatura|assinar|ir (ate|em) (algum lugar|la)|presencial/.test(q) && /contrat|assin|lugar|presencial|digital/.test(q))
      return 'É tudo digital' + voc() + ': o Rhuann te manda a proposta, você assina pelo celular e envia os documentos por foto. Não precisa ir a lugar nenhum.';
    if (/(quanto tempo|quando) (demora |leva )?(pra |para )?(o plano )?(comecar|ativar|ficar ativo|valer|liberar)|quando (o plano )?comeca a valer|inicio de vigencia|vigencia/.test(q))
      return 'Depois da assinatura e do envio dos documentos, a operadora analisa a proposta e o plano começa na data de início combinada, normalmente entre alguns dias e algumas semanas. As carências contam a partir desse início. O Rhuann te diz a data exata da operadora escolhida.';
    if (/(corretor|voce|voces|rhuann) cobra|(tem|paga) (algum )?custo (a mais|extra|pelo corretor)|taxa (do|de) corretor|quanto (o corretor|voce) cobra/.test(q))
      return 'Não cobra nada' + voc() + '. O preço é o mesmo da tabela da operadora, e quem paga o corretor é a própria operadora. Com o Rhuann você ainda tem ajuda na escolha, na contratação e depois, se precisar.';
    if (/(cartao de credito|no cartao|\bpix\b|boleto|debito automatico|forma de pagamento|como (eu )?pago|como e o pagamento)/.test(q))
      return 'Depende da operadora' + voc() + ': o mais comum é boleto mensal (muitos já vêm com Pix) ou débito automático. Algumas aceitam cartão de crédito, principalmente no plano individual. O Rhuann confirma as opções do plano escolhido.';
    if (/vencimento|dia (de|do) pagamento|dia que vence/.test(q))
      return 'O dia de vencimento é escolhido na contratação, entre as datas que a operadora oferece (por exemplo dia 5, 10, 15, 20 ou 25). Depois, ele se mantém todo mês.';
    if (/desconto.*(anual|a vista|ano todo)|pagar (o ano|anual|a vista)/.test(q))
      return 'Plano de saúde é pago todo mês; as operadoras em geral não dão desconto para pagar o ano adiantado. O que baixa o valor é escolher bem: plano empresarial, coparticipação ou uma rede mais regional.';
    if (/taxa de (adesao|inscricao|implantacao|matricula)/.test(q))
      return 'Na maioria das operadoras não tem taxa de adesão. A Hapvida cobra uma taxa de implantação de R$ 25 por proposta no plano empresarial. O Rhuann te avisa de qualquer valor extra antes de assinar.';
    if (/fidelidade|multa (pra|para|de|por) cancel|tempo minimo de contrato|carencia de contrato/.test(q))
      return 'No plano individual não tem fidelidade: dá para cancelar quando quiser, sem multa. No empresarial, o contrato costuma ter vigência de 12 meses, e cancelar antes pode gerar multa conforme o contrato, além de aviso prévio de 60 dias. O Rhuann te mostra essas regras na proposta.';
    if (/(voce|vc|isso) (e|eh) (um )?(robo|bot|ia|inteligencia artificial|humano|pessoa)|e (um )?robo|to falando com (robo|quem|uma pessoa)|quem (e|esta) (falando|ai)/.test(q))
      return 'Sou o assistente virtual do Rhuann Carvalho, corretor de planos de saúde. Respondo as dúvidas e faço a cotação na hora; para fechar ou falar com ele, é só chamar no ' + ZAP_TXT + '.';
    if (/falar com (uma |um )?(pessoa|humano|atendente|corretor|alguem|o rhuann|voce de verdade)|quero (um )?(humano|atendente)|atendimento humano/.test(q))
      return 'Claro! Fale direto com o Rhuann no ' + ZAP_TXT + '. É só tocar no botão verde do WhatsApp aqui na tela; ele responde assim que puder.';
    if (/quem (e|eh) (o )?rhuann|quem (e|eh) voce|quem (e|sao) voces|sobre o corretor/.test(q))
      return 'O Rhuann Carvalho é corretor de planos de saúde em São Paulo, com 3 anos de experiência e CNPJ próprio. Ele trabalha com várias operadoras, como Alice, Amil, Bradesco, Hapvida, Porto, SulAmérica e MedSênior, e cuida de tudo: da escolha à contratação. Fale com ele no ' + ZAP_TXT + '.';
    if (/(voces|voce|vcs) (sao|e) (da|do|a) (amil|bradesco|hapvida|alice|sulamerica|porto|operadora)|e (da|a propria) operadora/.test(q))
      return 'Não. O Rhuann é corretor independente: trabalha com várias operadoras e te ajuda a comparar. O contrato é feito direto com a operadora que você escolher, pelo mesmo preço da tabela.';
    if (/horario|que horas|atende (de|no|aos) (sabado|domingo|fim de semana)|ate que horas/.test(q))
      return 'Aqui no site eu respondo a qualquer hora. O Rhuann atende pelo ' + ZAP_TXT + ' e responde assim que possível; pode mandar mensagem a qualquer momento.';
    if (/rio de janeiro|\brj\b|minas|bahia|parana|curitiba|belo horizonte|outro estado|campinas|santos|sorocaba|ribeirao|interior|litoral|baixada|abc|guarulhos|osasco/.test(q) && /atend|tem plano|funciona|vale|serve|moro|cotar|cota/.test(q))
      return 'O cotador mostra as tabelas de São Paulo capital, que é onde o Rhuann tem mais foco. Para outras cidades e estados os preços e a rede mudam, então fala com ele no ' + ZAP_TXT + ' que ele faz a cotação certa para a sua região.';
    if (/(meus )?dados (ficam|estao|sao) segur|lgpd|privacidade|vao vender meus dados|o que voces fazem com (os )?meus dados/.test(q))
      return 'Seus dados ficam seguros' + voc() + '. Eles são usados só para a sua cotação e o contato do Rhuann, seguindo a LGPD, e não são vendidos nem repassados. A política de privacidade está no link no fim da página.';
    if (/(qual|quais) (e |o |os )?(melhor|melhores) plano|melhor plano|qual (voce|vc) (indica|recomenda)|me indica (um|o) plano/.test(q) && !/barat|custo/.test(q)) {
      var c0 = gancho ? cotacao() : null;
      return 'O melhor plano é o que tem os hospitais que você usa e cabe no seu bolso' + voc() + '. ' + (c0 ? 'Toque em "Me ajuda a escolher" ou me diz qual hospital você não quer perder e quanto quer pagar por mês, que eu te indico entre as opções da sua cotação.' : 'Me fala as idades e, se tiver, o hospital que você não quer perder, que eu te indico o mais certo.');
    }
    if (/(mais completo|melhor cobertura|o mais top|topo de linha|rede (mais )?(maior|ampla|completa))/.test(q) && !/hospital (do|da) /.test(q)) {
      var c1 = gancho ? cotacao() : null;
      if (c1) { var top = c1.todos.slice().sort(function (a, b) { return nRede(b) - nRede(a) || b.total - a.total; })[0]; est.recomendados = [top.key];
        return 'Entre as opções da sua cotação, a mais completa é ' + top.opLabel + ' ' + curtoNome(top) + ', com ' + nRede(top) + ' hospitais e unidades na rede, por ' + reais(top.total) + ' por mês. Planos assim costumam ter apartamento, rede com hospitais de ponta e, em alguns, reembolso. Quer que eu compare com uma opção intermediária?'; }
      return 'Os planos mais completos têm apartamento, rede com hospitais de ponta como Einstein e Sírio-Libanês e, em alguns, reembolso. Me fala as idades que eu te mostro qual é o mais completo para vocês e quanto custa.';
    }
    if (/(homo ?afetiv|mesmo sexo|minha (esposa|mulher|namorada) e eu (somos|sou) mulher|casal gay|meu marido e eu (somos )?homens)/.test(q))
      return 'Sim! O casal do mesmo sexo tem exatamente os mesmos direitos: o cônjuge ou companheiro entra como dependente, comprovando o casamento ou a união estável.';
    if (/namorad/.test(q) && /colocar|incluir|entrar|dependente|pode/.test(q))
      return 'Namorado ou namorada só entra como dependente se vocês tiverem união estável (com declaração ou escritura). Com a união comprovada, entra como cônjuge. Se não, ele ou ela pode ter um plano próprio, ou entrar pelo CNPJ se tiver vínculo com a empresa.';
    if (/whats|zap|whatsapp/.test(q) && /mand|envi|passa|me chama|chama no/.test(q))
      return 'Mando sim' + voc() + '! Para o Rhuann te mandar as opções no WhatsApp, qual é o seu nome?' + (est.contatoOferecido = true, est.esperando = est.nome ? 'tel' : 'nome', '');
    if (/^(eu )?quero contratar|vou (contratar|fechar|querer)|quero fechar|bora fechar|como (eu )?(faco|faz) (pra|para) contratar|como contrato/.test(q))
      return 'Ótimo' + voc() + '! É simples: 1) escolha o plano na lista (botão "Escolher"); 2) toque em "Receber minha proposta completa"; 3) o Rhuann te manda a proposta para assinar pelo celular e a lista de documentos. Se preferir, me passa seu nome e WhatsApp que ele te chama para fechar agora.';
    var ops2 = APELIDO.filter(function (a) { return a[0].test(q); }).map(function (a) { return a[1]; }).filter(function (x, k, arr) { return arr.indexOf(x) === k; });
    if (ops2.length >= 2 && /compar|diferen|\bou\b|melhor|\bvs\b|versus|\bx\b|escolher|qual (e|eh)/.test(q) && DIF[ops2[0]] && DIF[ops2[1]]) {
      var cc = gancho ? cotacao() : null;
      var t2 = ops2.slice(0, 3).map(function (o) { var d = DIF[o]; return d.quem.charAt(0).toUpperCase() + d.quem.slice(1) + ' ' + d.resumo + '.'; }).join(' ');
      if (cc) { var lin = ops2.slice(0, 3).map(function (o) { var m = cc.todos.filter(function (p) { return p.opLabel === o; }).sort(function (a, b) { return a.total - b.total; })[0]; return m ? o + ' a partir de ' + reais(m.total) + ' (' + curtoNome(m) + ')' : null; }).filter(Boolean); if (lin.length) t2 += ' Para as idades que você digitou: ' + lin.join('; ') + '.'; }
      return t2 + ' A escolha depende dos hospitais que você usa e do quanto quer pagar. ' + (cc ? 'Me fala o hospital que você não quer perder que eu te digo qual atende.' : 'Me fala as idades que eu comparo os preços das duas para vocês.');
    }
    return null;
  }
  function respostasGerais(q) {
    if (/^(prefiro )?nao (quero|vou) (dizer|falar|informar|passar|responder)/.test(q)) { if (est.esperando) est.esperando = ''; return 'Sem problema' + voc() + ', fica à vontade. ' + proximaPergunta(!!(gancho && cotacao())); }
    if (/reajuste/.test(q) && /empresa|pme|mei|cnpj|individual|pessoa fisica|maior|menor|diferen/.test(q))
      return 'Boa pergunta' + voc() + '. No plano individual ou familiar, o reajuste anual tem teto definido pela ANS. No empresarial, cada operadora negocia o índice, e para empresas pequenas (até 29 vidas) ela aplica o mesmo percentual a todo o grupo de contratos parecidos, o que dilui o risco. Em alguns anos ele fica acima do individual, mas a mensalidade de partida e as regras mudam por operadora, então só comparando para saber. Os dois também sobem quando a pessoa muda de faixa de idade.';
    if (/\b(bebe|recem.?nascido|nenem)\b.*(entra|incluir|inclui|coloca|plano|carencia)|(incluir|colocar) (o |meu |minha )?(bebe|recem)/.test(q))
      return 'Em regra entra' + voc() + ': o recém-nascido pode ser incluído no plano dos pais sem carência, se a inclusão for feita em até 30 dias do nascimento e o parto tiver sido coberto pelo plano. Depois desse prazo, ele entra como dependente comum, cumprindo as carências normais. As regras variam por contrato, e o Rhuann confirma com você.';
    if (/(o que e|que e|como funciona|significa).*(plano )?hospitalar|ambulatorial/.test(q))
      return 'O plano hospitalar cobre internação, cirurgias, UTI e pronto-socorro, mas não cobre consultas e exames feitos fora da internação. O ambulatorial é o contrário: consultas, exames e terapias, sem internação. O plano completo, que é o que aparece no cotador, junta os dois e é o que eu recomendo para a maioria das pessoas.';
    var pergPreco = /quanto (e|custa|fica|sai|ta|esta)|qual (o )?(valor|preco)|^(valor|preco)|\bvalor (pra|para|de)|plano (pra|para) \d+ pessoas/.test(q) && !idadesDaFala(q) && !operadoraCitada(q) && !/hospital|carencia|copart|reajuste|consulta|exame|parto|com (o|a) \w/.test(q);
    if (pergPreco && gancho && cotacao()) {
      var nP = q.match(/(\d+) pessoas/), cAt = cotacao();
      if (nP && +nP[1] !== (gancho.idades() || []).length) return 'Para ' + nP[1] + ' pessoas eu preciso da idade de cada uma' + voc() + ', porque o valor muda por faixa de idade. Me fala as idades que eu refaço a cotação na hora.';
      return resumoCotacao(cAt) + ' ' + proximaPergunta(true);
    }
    if (/quanto (e|custa|fica|sai|ta|esta)|qual (o )?(valor|preco)|^(valor|preco)|\bvalor (pra|para|de)|plano (pra|para) \d+ pessoas/.test(q) && !idadesDaFala(q) && !(gancho && cotacao()) && !operadoraCitada(q))
      return foraDeSP() ? avisoForaSP() : 'Te passo na hora' + voc() + '! O valor depende da idade de cada pessoa' + (/\bmei\b|cnpj/.test(q) ? ' e, no MEI, da tabela empresarial de cada operadora' : '') + '. Me fala as idades, por exemplo "32, 30 e 5", que eu já te mostro as opções.';
    if (/engravidar|tentando engravidar|planejando (ter )?(um )?filho|quero ter (um )?filho/.test(q))
      return 'Que bom que você está planejando' + voc() + '! O mais importante é contratar antes: o parto tem carência de até 300 dias, e o pré-natal, as consultas e os exames entram bem antes disso. Procure um plano com obstetrícia e com a maternidade que você prefere na rede. Quer que eu veja os planos com uma maternidade específica?';
    if (/tenho cnpj.*compensa|compensa.*cnpj|vale a pena (fazer )?(pelo|no|com) (cnpj|mei)/.test(q))
      return 'Pode compensar' + voc() + ': pelo CNPJ ou MEI o plano de saúde usa a tabela empresarial, diferente da de pessoa física, e há mais operadoras para escolher. Os valores variam por operadora e por idade, então só comparando para saber. O ponto de atenção é que o contrato empresarial tem vigência mínima de 12 meses. Quer que eu compare os dois para você?';
    if (/(empresa|cnpj|mei).*(1|um|uma) (funcionari|pessoa|vida)|so eu (na|de) empresa|preciso ter funcionari/.test(q))
      return 'Não precisa ter funcionário' + voc() + '. Com MEI ou CNPJ dá para contratar a partir de 1 ou 2 pessoas, conforme a operadora: a Alice aceita a partir de 1 vida, e outras pedem 2 ou 3. Os sócios e a família (cônjuge e filhos) podem entrar. Quer que eu cote para você?';
    if (/plano (negou|negar|nega|recusou)|negaram|negativa|o que fazer se (o plano )?negar/.test(q))
      return 'Se o plano negar algo' + voc() + ', peça a negativa por escrito, com o motivo: a operadora é obrigada a entregar. Depois, reclame na ouvidoria da operadora e, se não resolver, na ANS, pelo telefone 0800 701 9656 ou pelo site. Muitas negativas são revertidas assim. Se precisar, o Rhuann te orienta.';
    if (/trocar (de|o|meu) plano|mudar (de|o|meu) plano|vale a pena trocar|quero sair do meu plano/.test(q))
      return 'Dá para trocar sim' + voc() + ', e muitas vezes sem cumprir carência de novo: pela portabilidade da ANS, se você está no plano atual há pelo menos 2 anos e em dia, ou pela redução de carência que muitas operadoras dão para quem vem de outro plano. Qual plano você tem hoje e quanto paga por mês? Com isso eu comparo com os valores de tabela.' + (est.temPlano = true, est.esperando = 'valoratual', '');
    if (/vale a pena (a |ter )?copart|copart\w* (vale|compensa|e bom|e boa)|compensa copart/.test(q))
      return 'Coparticipação pode fazer sentido para quem usa pouco o plano de saúde' + voc() + ': a mensalidade é menor e você paga uma parte quando usa, geralmente com um teto por procedimento. Para quem faz muitas consultas, exames ou terapias, o plano sem coparticipação pode ser mais previsível no fim do mês. Quer que eu compare os dois para você?';
    if (/(e|eh) nacional|(e|eh) regional|outro estado|outra cidade|em viagem|viajar|abrangencia/.test(q) && operadoraCitada(q)) {
      var opA = operadoraCitada(q);
      var ABR = { 'Prevent Sênior': 'A Prevent Sênior atende só em alguns municípios de São Paulo e no Rio de Janeiro, então não é nacional.', 'São Miguel Saúde': 'A São Miguel é regional: atende na Zona Leste de São Paulo e em Guarulhos.', 'São Cristóvão Saúde': 'A São Cristóvão é regional, focada em São Paulo, principalmente na Zona Leste.', 'Transmontano Saúde': 'A Transmontano é regional, com rede em São Paulo e Grande São Paulo.', 'MedSênior': 'A MedSênior tem rede própria em algumas capitais e inclui seguro viagem nacional.' };
      return (ABR[opA] || 'Na ' + opA + ' depende do plano: há planos regionais, que atendem a região contratada, e planos nacionais, que atendem no Brasil todo (no cotador, eles têm "Nacional" no nome).') + ' Em qualquer plano, urgência e emergência fora da área seguem as regras do contrato. Quer que eu mostre os planos nacionais dela?';
    }
    if (/atras\w*|atrasar|inadimpl|boleto vencido/.test(q) && operadoraCitada(q))
      return 'Na ' + operadoraCitada(q) + ', como em todas, vale a regra da ANS: o plano só pode ser cancelado por falta de pagamento se houver pelo menos duas mensalidades em atraso, seguidas ou não, nos últimos 12 meses, e a operadora tem de avisar antes. Atraso de poucos dias gera só juros e multa no boleto.';
    if (/comprovante de (residencia|endereco)/.test(q))
      return 'Em geral pedem sim' + voc() + ': documento com foto e CPF de cada pessoa, comprovante de residência do titular e, para dependentes, certidão de casamento ou de nascimento. Pelo CNPJ ou MEI, também o cartão do CNPJ e o contrato social ou o CCMEI. Cada operadora tem a sua lista, e o Rhuann te passa a certinha.';
    if (/como (eu )?cancel|quero cancelar|cancelar (o|meu) plano/.test(q))
      return (operadoraCitada(q) ? 'Na ' + operadoraCitada(q) + ', como em qualquer operadora, o cancelamento segue a regra da ANS. ' : '') + 'Para cancelar' + voc() + ', o titular pede direto à operadora, pelo aplicativo, site ou central, e ela tem de confirmar na hora, com número de protocolo. No plano de pessoa física não há multa. No empresarial, vale o que está no contrato, geralmente 12 meses de vigência mínima e aviso de 60 dias. Se for para trocar de plano, cancele só depois que o novo estiver ativo.';
    if (/med ?senior|prevent/.test(q) && /idade|quantos anos|a partir de que|idade minima/.test(q))
      return 'A MedSênior e a Prevent Sênior são voltadas para quem tem mais idade' + voc() + '. Nas tabelas da MedSênior que tenho, a entrada é a partir de 49 anos; na Prevent, cada pessoa contrata individualmente e o Rhuann confirma a idade mínima do plano. Quer que eu cote para alguma idade?';
    if (/^(preciso de ajuda|me ajuda|socorro|ajuda)$/.test(q))
      return 'Claro, estou aqui para te ajudar' + voc() + '! Me conta: você quer cotar um plano, tirar uma dúvida sobre carência ou cobertura, ou ver se um hospital atende?';
    if (/quanto tempo (tenho que|preciso|vou) esperar|posso usar (o plano )?(no mesmo dia|logo|na hora|imediatamente)|quando (eu )?posso usar/.test(q))
      return 'Depende do que você vai usar' + voc() + '. Urgência e emergência valem em 24 horas. Consultas e exames simples costumam liberar entre 15 e 30 dias, alguns planos até antes. Exames complexos, internações e cirurgias, em até 180 dias, e parto em até 300 dias. Se você já tem plano, dá para aproveitar a carência cumprida. Quer saber de alguma operadora específica?';
    return null;
  }

  // carência de um procedimento numa operadora: "carência da Amil para ressonância"
  var PROC = [
    [/pronto.?socorro|urgencia|emergencia/, /urg[eê]ncia|emerg[eê]ncia/i, 'urgência e emergência'],
    [/parto|cesarea|obstetr/, /parto|obstetr/i, 'parto'],
    [/resson|tomograf|exames? (complex|especia)|endoscop|mamograf/, /resson|tomograf|exames? (complexos|especiais)/i, 'exames complexos, como ressonância e tomografia'],
    [/exame de sangue|exames? (simples|basico|de rotina)|raio.?x|ultrass/, /exames? (simples|b[aá]sicos)/i, 'exames simples'],
    [/cirurgia|operacao|interna/, /cirurg|interna/i, 'internações e cirurgias'],
    [/terapia|fisio|psicolog|fono/, /terapia/i, 'terapias'],
    [/consulta/, /consulta/i, 'consultas']
  ];
  function carenciaProc(op, q) {
    var proc = null; for (var i = 0; i < PROC.length; i++) if (PROC[i][0].test(q)) { proc = PROC[i].slice(); break; }
    if (!proc) return null;
    var esp = q.match(/resson|tomograf|ultrass|endoscop|mamograf|fisio|psicolog|fono/);
    if (esp) proc[1] = new RegExp(esp[0], 'i');
    var R = global.RegrasOps && global.RegrasOps.REGRAS && global.RegrasOps.REGRAS[op];
    var txt = R && R.carencia ? String(R.carencia) : '';
    // 1) trecho das regras da operadora que fala desse procedimento, com prazo
    var base = (txt.replace(/\.\s+/g, '.\u0001').split('\u0001')[0] || '').replace(/^[^:]*:\s*/, '');
    // "consultas e exames simples 15 dias, exames especiais 90 dias, tomografia, ressonância e cirurgias 180 dias"
    var pend = [], achado = null;
    base.replace(/\.$/, '').split(/,\s*|;\s*/).forEach(function (pc) {
      var m = pc.match(/^(.*?)\s*(\d+ (?:dias?|horas?)|sem car[eê]ncia)\s*$/i);
      if (m) { pend.push(m[1]); var itens = pend.join(' e ').split(/\s+e\s+/); if (!achado && itens.some(function (it) { return proc[1].test(it); })) achado = m[2]; pend = []; }
      else pend.push(pc);
    });
    // 2) tabela da ficha do Helper (se não for a regra especial de empresa grande)
    if (!achado && global.FICHAS && global.FICHAS[op] && global.FICHAS[op].secoes['Carências']) {
      var linhas = global.FICHAS[op].secoes['Carências'].split('\n').filter(function (l) { return / \| /.test(l) && !/^Cobertura/.test(l); });
      var todasSem = linhas.length && linhas.every(function (l) { return /sem car/i.test(l); });
      if (!todasSem) for (var j = 0; j < linhas.length; j++) if (proc[1].test(linhas[j])) { var c2 = linhas[j].split(' | '); achado = c2[0].toLowerCase() + ': ' + c2[1]; break; }
    }
    if (!achado) {
      var geral = txt ? txt.replace(/\.\s+/g, '.\u0001').split('\u0001').slice(0, 2).join(' ') : '';
      return 'Na ' + op + ', a carência para ' + proc[2] + ' segue os prazos máximos da ANS: 24 horas para urgência, até 180 dias para os demais procedimentos e até 300 dias para parto.' + (geral && !/^Quem/.test(geral) ? ' ' + geral : '') + ' Quem vem de outro plano costuma ter redução. O Rhuann confirma o prazo exato do plano que você escolher.';
    }
    achado = achado.replace(/^[^:]*:\s*/, '').trim();
    return 'Na ' + op + ', sem plano anterior, a carência para ' + proc[2] + ' é ' + (/sem car/i.test(achado) ? 'zero: não tem carência' : 'de ' + achado) + '. Quem vem de outro plano costuma ter esse prazo reduzido ou zerado. ' + (cotacao() ? 'Quer que eu compare os planos dela?' : 'Quer que eu cote para você?');
  }

  function saudacao(temCotacao) {
    reiniciar();
    var h = new Date().getHours();
    var oi = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
    return oi + '! Aqui é o assistente virtual do Rhuann, corretor de planos de saúde. Tudo bem com você? ' +
      (temCotacao ? 'Vi que você já fez uma cotação. Me conta: o que você está precisando hoje?' :
        (est.esperando = 'opfoco', 'Você já tem algum plano ou operadora em mente, como Amil, Bradesco, SulAmérica ou Alice? Ou quer que eu te ajude a escolher o melhor para você?'));
  }

  // Pergunta que mantém a conversa andando, conforme o que já sabemos da pessoa.
  function proximaPergunta(temCotacao) {
    temCotacao = temCotacao || !!cotacao();
    if (!est.paraQuem && !temCotacao) { est.esperando = 'paraquem'; return sorteia(['E o plano seria só para você, para a família ou para a sua empresa?', 'Me diz uma coisa: é para você, para a família ou para a empresa?']); }
    if (gancho && est.paraQuem && est.paraQuem !== 'empresa' && est.cnpj === null && !temCotacao) { est.esperando = 'cnpj'; return 'Você tem CNPJ ou MEI? Pergunto porque com CNPJ o plano de saúde usa outra tabela, a empresarial.'; }
    if (gancho && !temCotacao) { est.esperando = 'idades'; return est.paraQuem === 'voce' ? 'Qual a sua idade? Com isso eu já faço a cotação aqui pra você.' : 'Me fala a idade de cada pessoa que vai entrar no plano, que eu já faço a cotação aqui mesmo.'; }
    if (!temCotacao) return 'Se quiser, digita as idades lá no cotador que eu te passo os valores.';
    if (gancho && !est.zona && !est.perguntouRegiao) { est.perguntouRegiao = true; est.esperando = 'regiao'; return 'Em que bairro ou região de São Paulo você mora? Assim eu vejo os hospitais perto de você.'; }
    if (gancho && !est.hosp && !est.hospPend) { est.esperando = 'hosp'; return 'Tem algum hospital que você faz questão de ter no plano?'; }
    if (est.temPlano === null && !est.perguntouPlano) { est.perguntouPlano = true; est.esperando = 'templano'; return 'Você já tem algum plano hoje? Se tiver, dá para aproveitar a carência que você já cumpriu.'; }
    if (est.temPlano === true && !est.atualValor && est.esperando !== 'valoratual' && !est.perguntouValor) { est.perguntouValor = true; est.esperando = 'valoratual'; return 'E quanto você paga hoje no seu plano de saúde, por mês? Assim eu comparo com os valores de tabela.'; }
    if (!est.opFoco) { est.esperando = 'opfoco'; return sorteia(['Alguma dessas operadoras te chamou mais atenção? Posso te contar os diferenciais dela.', 'Quer que eu te explique os diferenciais de alguma dessas operadoras?']); }
    if (gancho && gancho.lead && !est.leadEnviado && !est.contatoOferecido) { est.contatoOferecido = true; est.esperando = 'contato'; return 'Quer que o Rhuann te chame no WhatsApp para te mandar a proposta e tirar qualquer dúvida? É sem compromisso.'; }
    est.esperando = 'pdf'; est.pdfOferecido = true;
    return 'Ficou alguma dúvida? Se não, quer que eu gere um PDF com essas opções para você baixar e comparar com calma?';
  }
  // Ages spoken in a sentence: "eu tenho 34, minha esposa 32 e meu filho 5"
  function idadesDaFala(q) {
    if (/\b(192|188|193)\b/.test(q)) return null;
    if (est.esperando !== 'idades' && /colocar|incluir|inclui|dependente|agregad|aceita|pode entrar|consigo por|limite de idade|idade maxima|ate que idade|carencia|reajuste/.test(q)) return null;
    q = q.replace(/\b(familia|casal|grupo|time|equipe|empresa|turma) (de|com) \d{1,3}\b/g, ' ');
    q = q.replace(/\b(esperar|espera|aguardar|faz|ha|depois de|apos|por|durante|a cada|em) (uns |mais de |menos de )?\d{1,2} anos? (de (?!idade)|pra|para|que|no|na|sem|com)/g, ' ').replace(/\b(esperar|aguardar|daqui a|em|por|durante|faz|ha) (uns |mais de |menos de )?\d{1,2} anos?\b(?! e )/g, ' ').replace(/\d{1,2} anos? de (plano|cnpj|empresa|contrato|contribuicao|casad\w*|uniao)/g, ' ');
    q = q.replace(/\b(bebe|nenem|recem.?nascid\w*|filh\w*|crianca|neta?o?)( \w+){0,3} (\d{1,2}) (meses|mes)\b/g, function (m) { return m.replace(/\d{1,2} (meses|mes)/, '0 anos'); }).replace(/\b([2-9]|1\d) (pessoas|adultos) (de|com) (\d{1,3})( anos)?\b/g, function (m, n, x, y, ida) { return Array(+n).fill(ida).join(' e ') + ' anos'; });
    var limpa = q.replace(/(\d+)\s*(funcionarios|colaboradores|vidas|pessoas|reais|mil|meses|dias|km|filhos?|socios?)/g, ' ').replace(/\b(somos|sao|seriam|em)\s+\d{1,3}\b\s*:?/g, ' ').replace(/\b\d{1,3}\s*:/g, ' ');
    var nums = (limpa.match(/\b\d{1,3}\b/g) || []).map(Number).filter(function (n) { return n <= 105; });
    var mult = limpa.match(/\b(\d{1,2})\s*x\s*(\d{1,3})\b/);
    if (mult) return Array(Math.min(+mult[1], 300)).fill(+mult[2]);
    if (!nums.length) return null;
    if (est.esperando === 'idades' || /\banos?\b|idade|tenho \d|somos|tem \d|\beu (com )?\d{1,3}\b|\b(filh\w*|esposa|marido|mulher|mae|pai|bebe|sogr\w*|irma\w*|avo|conjuge) (tem |de |com )?\d{1,3}\b/.test(q)) return nums;
    if (['valoratual', 'orcamento', 'tel'].indexOf(est.esperando) === -1 && /^\d{1,3}(\s*(,|e)\s*\d{1,3})*$/.test(q.trim())) return nums;
    return null;
  }
  // MEI x LTDA: compara o mais barato de cada operadora nas duas tabelas
  function comparaMei() {
    var M = global.Motor, c = cotacao(); if (!M || !c || !c.planos || !c.planos[0]) return '';
    try {
      var counts = M.countsFromAges(gancho.idades ? gancho.idades() : []);
      if (!counts || !counts.some(function (n) { return n; })) return '';
      var r = {}; ['ltda', 'mei'].forEach(function (ct) { M.cotar({ mode: 'pme', companyType: ct, counts: counts }).grupos.forEach(function (g) { var m = g.planos.slice().sort(function (a, b) { return a.total - b.total; })[0]; (r[g.op.label] = r[g.op.label] || {})[ct] = m.total; }); });
      var mais = [], so = [], igual = [];
      Object.keys(r).forEach(function (op) { var x = r[op]; if (x.ltda && !x.mei) so.push(op); else if (x.ltda && x.mei && x.mei - x.ltda > 5) mais.push(op + ' (uns ' + reais(x.mei - x.ltda) + ' a mais por mês)'); else if (x.ltda && x.mei) igual.push(op); });
      var t = '';
      if (mais.length) t += ' No MEI, ' + lista(mais) + ' cobram mais que numa LTDA.';
      if (igual.length) t += ' ' + lista(igual.slice(0, 4)) + ' cobram o mesmo valor para MEI e LTDA.';
      if (so.length) t += ' ' + lista(so) + ' não aparece' + (so.length > 1 ? 'm' : '') + ' para MEI com esse número de pessoas.';
      return t;
    } catch (e) { return ''; }
  }
  function valorDaFala(q) {
    var m = q.match(/(?:r\$\s*)?(\d{1,3}(?:\.\d{3})+|\d{3,5})(?:,(\d{2}))?\s*(reais|conto|r\$)?/);
    var mil = q.match(/(\d{1,2})\s*mil(?:\s*e\s*(\d{1,3}))?/);
    if (mil) return +mil[1] * 1000 + (mil[2] ? +mil[2] : 0);
    if (m) { var v = +m[1].replace(/\./g, ''); if (v >= 80 && v <= 60000) return v; }
    return 0;
  }
  // avisos de idade: reajuste por faixa até os 59 anos
  function avisoIdade() {
    if (est.idadeAvisada || !gancho || !gancho.idades) return '';
    var ids = gancho.idades() || [];
    var perto = ids.filter(function (i) { return i >= 54 && i <= 58; }), mais = ids.filter(function (i) { return i >= 59; });
    if (!perto.length && !mais.length) return '';
    est.idadeAvisada = true;
    if (perto.length) return ' Um aviso importante: quem tem ' + lista(perto.map(String)) + ' anos ainda vai ter o último aumento por idade aos 59. Depois dos 59, a ANS não deixa o plano subir por idade, só o reajuste anual.';
    return ' Uma boa notícia: quem tem 59 anos ou mais já está na última faixa de idade, então não terá mais aumento por idade, só o reajuste anual.';
  }
  // economia em relação ao plano atual
  function falarEconomia(c) {
    if (!est.atualValor || !c) return '';
    var ps = c.todos.slice().sort(function (a, b) { return a.total - b.total; });
    var barato = ps[0], cr = est.recomendados && est.recomendados.length ? c.todos.filter(function (p) { return p.key === est.indicado; })[0] : null;
    var alvo = cr || barato, eco = est.atualValor - alvo.total;
    if (eco > 30) return ' Comparando com o que você paga hoje, ' + reais(est.atualValor) + ', a ' + curtoNome(alvo) + ' sai ' + reais(alvo.total) + ': uma economia de ' + reais(eco) + ' por mês, uns ' + reais(eco * 12) + ' por ano. E como você já tem plano, dá para aproveitar a carência que já cumpriu, pela portabilidade ou pela redução de carência da operadora.';
    if (eco > -30) return ' O valor fica bem parecido com o que você paga hoje, ' + reais(est.atualValor) + '. Aí a troca vale se a rede ou o atendimento forem melhores para você.';
    return ' Hoje você paga ' + reais(est.atualValor) + ', menos do que as opções que apareceram para essas idades. Se o seu plano atende bem, pode valer manter; o Rhuann analisa com você.';
  }
  function resumoCotacao(c) {
    var ps = c.todos.slice().sort(function (a, b) { return a.total - b.total; });
    var barato = ps[0], maior = c.todos.filter(function (p) { return p.rede; }).sort(function (a, b) { return b.rede.length - a.rede.length; })[0];
    var n = c.todos.length, ops = [];
    ps.forEach(function (p) { if (p.opLabel && ops.indexOf(p.opLabel) === -1) ops.push(p.opLabel); });
    var t = 'Pronto' + voc() + ', fiz a cotação aqui na tela: são ' + n + ' opções em ' + ops.length + ' operadoras. A mais em conta é ' + barato.nome + ', por ' + reais(barato.total) + ' por mês no total.';
    if (maior && maior !== barato) t += ' Se você quer a rede maior, a ' + maior.nome + ' tem ' + maior.rede.length + ' hospitais e unidades, por ' + reais(maior.total) + '.';
    return t;
  }
  function comHospital(c, termo) {
    var M = global.Motor || global.M; if (!M || !termo) return null;
    var res = M.norm(termo).split(' ').filter(function (w) { return w.length > 1; }).map(function (w) { return new RegExp('(^|[^a-z0-9])' + w + '($|[^a-z0-9])'); });
    var com = c.todos.filter(function (p) { return p.rede && p.rede.some(function (h) { var n = M.norm(h.name); return res.every(function (r) { return r.test(n); }); }); }).sort(function (a, b) { return a.total - b.total; });
    return com;
  }
  // corrige o que o reconhecimento de voz costuma ouvir errado nos nomes de hospital
  function corrigeFala(q) {
    return q.replace(/\bbenefic\w*( a| da| de| e)? portugu\w*( (em|e) portugu\w*)?/g, 'beneficencia portuguesa')
      .replace(/\bsirio[- ]?liban\w*|serio liban\w*|siria liban\w*/g, 'sirio libanes').replace(/\bsirio\b(?! libanes)/g, 'sirio libanes')
      .replace(/\bosvaldo cruz|oswald cruz/g, 'oswaldo cruz').replace(/\b(alberto|albert) a?einstein|ainstein|aisten|einstain/g, 'einstein')
      .replace(/\bsao luis\b/g, 'sao luiz').replace(/\bhospital (do )?coracao\b/g, 'hcor');
  }
  // vários hospitais na mesma frase: "o Einstein e o Sírio"
  function acharHospitais(q) {
    var CONHECIDOS = ['beneficencia portuguesa', 'sirio libanes', 'einstein', 'oswaldo cruz', 'samaritano', 'sao luiz', 'sao camilo', 'santa catarina', 'nove de julho', 'hcor', 'leforte', 'vila nova star', 'santa joana', 'pro matre', 'sabara', 'santa paula', 'santa marcelina', 'sancta maggiore', 'sao cristovao', 'bp mirante'];
    var partes = q.split(/,|;| e | ou | tambem | mais o | mais a | alem d[oa] /), achados = [], nomes = {};
    partes.forEach(function (pt) { pt = pt.trim(); if (/beneficencia portuguesa/.test(pt)) pt = 'bp'; var h = acharHospital(pt); if (h && !nomes[h.nome]) { nomes[h.nome] = 1; achados.push(h); } });
    CONHECIDOS.forEach(function (k) {
      if (q.indexOf(k) === -1) return;
      var marca = k === 'beneficencia portuguesa' ? 'bp' : k;
      if (achados.some(function (a) { return norm(a.nome).indexOf(marca.split(' ').slice(-1)[0]) !== -1; })) return;
      var h = acharHospital(marca); if (h && !nomes[h.nome]) { nomes[h.nome] = 1; achados.push(h); }
    });
    // hospital de outra cidade só entra se a pessoa falou a cidade
    var CID = /santo andre|sao caetano|sao bernardo|guarulhos|osasco|santos|campinas|barueri|diadema|maua|jundiai|sorocaba/;
    achados = achados.filter(function (h) { var m = norm(h.nome).match(CID); return !m || q.indexOf(m[0]) !== -1; });
    // tira o que for parte de outro já achado (ex.: "Sírio" e "Sírio Libanês")
    achados = achados.filter(function (h, i) { return !achados.some(function (o, j) { return j !== i && o.nome !== h.nome && norm(o.nome).indexOf(norm(h.nome)) !== -1; }); });
    if (!achados.length) { var h1 = acharHospital(q); if (h1) achados.push(h1); }
    if (!achados.length) {
      var STOPW = /^(qual|quais|plano|planos|tem|tenha|que|com|para|pra|pro|na|no|nas|nos|da|do|de|o|a|e|um|uma|atende|aceita|cobre|convenio|hospital|quero|preciso|meu|minha|medico|isso|esse|essa|perto|moro|tipo|entao|olha|escuta|queria|saber|sim|nao)$/;
      var ws = q.split(' ').filter(function (w) { return w && !STOPW.test(w); });
      for (var n = 3; n >= 1 && !achados.length; n--) for (var i2 = 0; i2 + n <= ws.length && !achados.length; i2++) {
        var g = ws.slice(i2, i2 + n).join(' '); if (n === 1 && (g.length < 5 || /^(santa|santo|sao|hospital|clinica|centro|medico|unidade|saude|plano|vista|bela|vila|jardim|paulista|zona|norte|leste|oeste|crianca|infantil|mulher|coracao|olhos|exame|exames|filho|filha|cobre|pronto|socorro|brasil|nacional)$/.test(g))) continue;
        var h2 = acharHospital(g); if (h2) achados.push(h2);
      }
    }
    return achados;
  }
  function falarVarios(c, hs) {
    var M = global.Motor;
    var com = c.todos.filter(function (p) { return p.rede && hs.every(function (h) { return (M.redeTem(p.rede, h.termo) || []).length; }); });
    var nomes = lista(hs.map(function (h) { return bonito(h.nome); }));
    if (com.length) { est.hosp = hs.map(function (h) { return h.nome; }).join(' + '); est.hospTermos = hs.map(function (h) { return h.termo; }); return 'Boa notícia' + voc() + ': ' + com.length + (com.length === 1 ? ' plano tem' : ' planos têm') + ' ' + nomes + ' juntos na rede. ' + opcoes(com, 'Com todos eles, separei ' + Math.min(3, com.length) + (com.length === 1 ? ' opção' : ' opções')); }
    var partes = hs.map(function (h) { var r = comHospital(c, h.termo) || []; return r.length ? 'o ' + bonito(h.nome) + ' está em ' + r.length + ' planos, o mais em conta é ' + curtoNome(r[0]) + ' por ' + reais(r[0].total) : 'o ' + bonito(h.nome) + ' não aparece nas opções cotadas'; });
    est.hosp = '-';
    return 'Nenhum plano cotado tem ' + nomes + ' ao mesmo tempo. Separando: ' + partes.join('; ') + '. Qual deles é mais importante para você?' + (est.esperando = 'hosp', '');
  }
  function acharHospital(q) {
    var M = global.Motor || global.M, DB = typeof HOSPITAL_DB !== 'undefined' ? HOSPITAL_DB : global.HOSPITAL_DB; if (!M || !DB) return null;
    var termo = q.replace(/\b(o|a|os|as|do|da|dos|das|de|no|na|nos|nas|em|hospital|hospitais|sim|tem|tenha|quero|queria|que|eu|uso|prefiro|gosto|gostaria|seria|plano|planos|com|e|um|uma|perto|casa|minha|meu|estou|to|preciso|precisando|procuro|procurando|atenda|atende|atendam|atendem|qual|quais|onde|ele|ela|isso|pra|para|mim|nao|abro|mao|faco|questao|ter|bom|boa|melhor|rede|vai|vou|minhas|meus|filho|filha|esposa|marido|mae|pai|familia|sempre|la|aqui|ai|tipo|ne|so|tambem|mais|muito|perto|pro|pra|barato|barata|caro|saber|sabe|se|ai|escuta|olha|moco|moca|convenio|cobre|aceita|aceitam)\b/g, ' ').replace(/\s+/g, ' ').trim();
    if (!termo || (termo.length < 3 && termo !== 'bp') || termo.split(' ').length > 4) return null;
    var variantes = [termo, termo.replace(/\bsanta\b/g, 'sta'), termo.replace(/\bsanto\b/g, 'sto'), termo.replace(/\bsao\b/g, 's')].filter(function (v, i, a) { return a.indexOf(v) === i; });
    var c = [], todosC = [];
    for (var vi = 0; vi < variantes.length; vi++) {
      termo = variantes[vi];
      var todosDb = Object.keys(DB).map(function (k) { return DB[k]; });
      c = todosDb.filter(function (h) { return (M.redeTem([{ name: h.display.replace(/\s*\([^()]*\)\s*/g, ' ') }], termo) || []).length; });
      if (!c.length) c = todosDb.filter(function (h) { return (M.redeTem([{ name: h.display }], termo) || []).length; });
      if (c.length) { var inicios = termo.split(' ').filter(function (w) { return w.length > 1; }).map(function (w) { return new RegExp('(^|[^a-z0-9])' + w); }); c = c.filter(function (h) { var n = M.norm(h.display); return inicios.every(function (r) { return r.test(n); }); }); }
      if (c.length && !/ /.test(termo) && termo.length >= 4) { var reW = new RegExp('\\b' + termo + '\\b'); var cw = c.filter(function (h) { return reW.test(M.norm(h.display)); }); c = cw; }
      c.forEach(function (h) { if (todosC.indexOf(h) === -1) { h._t = termo; todosC.push(h); } });
    }
    c = todosC;
    var sec = function (h) { var n = M.norm(h.display); return (/^(cm|ca|centro|espaco|clinica|unidade|ambulat|lab)\b/.test(n) ? 1 : 0) + (/santo andre|sao caetano|sao bernardo|guarulhos|osasco|santos|campinas|barueri|diadema|maua|jundiai|sorocaba/.test(n) ? 2 : 0); };
    var exato = function (h) { var n = M.norm(h.display); return (h._t || termo).split(' ').every(function (w) { return new RegExp('(^|[^a-z0-9])' + w + '($|[^a-z0-9])').test(n); }) ? 0 : 1; };
    c.sort(function (a, b) { return exato(a) - exato(b) || sec(a) - sec(b) || b.entries.length - a.entries.length; });
    if (!c[0]) return null;
    if (sec(c[0]) % 2 === 1 && !/\b(cm|centro medico|clinica|unidade|ambulatorio|espaco|lab)\b/.test(q)) return null;
    var ops = []; c.forEach(function (h) { h.entries.forEach(function (e) { if (ops.indexOf(e.operatorLabel) === -1) ops.push(e.operatorLabel); }); });
    termo = c[0]._t || termo;
    return { termo: termo, nome: c[0].display.replace(/\s*\([^()]*\)\s*$/, ''), ops: ops };
  }
  function falarHospital(c, h) {
    var com = comHospital(c, h.termo);
    if (!com || !com.length) return null;
    var ops = []; com.forEach(function (p) { if (ops.indexOf(p.opLabel) === -1) ops.push(p.opLabel); });
    gancho.preencher({ hosp: h.nome }); est.hospTermos = [h.termo];
    return 'Boa notícia' + voc() + ': o ' + bonito(h.nome) + ' está em ' + com.length + (com.length === 1 ? ' plano' : ' planos') + ', da ' + lista(ops.slice(0, 4)) + '. Já filtrei a lista na tela. ' + opcoes(com, 'Com ele, separei ' + Math.min(3, com.length) + (com.length === 1 ? ' opção' : ' opções') + ' pra você');
  }
  function semHospital(c, h) {
    var extra = h.ops && h.ops.length ? ' Ele aparece na rede da ' + lista(h.ops.slice(0, 3)) + (est.cnpj === false ? ', mas pelo plano empresarial. Se você tiver ou abrir um MEI, dá para ter ele.' : ', em planos mais completos.') : '';
    return 'Olhei aqui e, para essas idades, nenhuma das opções cotadas tem o ' + bonito(h.nome) + ' na rede.' + extra + ' ' + opcoes(c.todos, 'Sem ele, as melhores opções que apareceram são estas');
  }
  // diferenciais da operadora + níveis de plano dela na cotação
  function falarOperadora(op, c) {
    var d = DIF[op]; est.opFoco = op;
    var bh = beneficiosHelper(op, 5);
    var t = d ? (sorteia(['Boa escolha' + voc() + '! ', 'Ótimo' + voc() + ', te conto. ', 'Claro! ']) + d.quem.charAt(0).toUpperCase() + d.quem.slice(1) + ' ' + d.resumo + '. Os diferenciais são: ' + (bh && bh.length >= 3 ? bh.join('; ') : lista(d.itens.slice(0, 4))) + '.') : 'Sobre a ' + op + ', o Rhuann te passa os detalhes.';
    var dela = c ? c.todos.filter(function (p) { return p.opLabel === op; }).sort(function (a, b) { return a.total - b.total; }) : [];
    if (dela.length) {
      est.recomendados = dela.slice(0, 1).concat(dela.length > 1 ? [dela[dela.length - 1]] : []).map(function (p) { return p.key; });
      var mostra = dela.length <= 4 ? dela : [dela[0], dela[Math.floor(dela.length / 3)], dela[Math.floor(2 * dela.length / 3)], dela[dela.length - 1]];
      t += ' Para vocês, ' + (dela.length === 1 ? 'ela tem esta opção: ' : 'ela tem ' + dela.length + ' opções. Por exemplo: ') + mostra.map(linhaPlano).join('; ') + '.';
      if (dela.length > 1) { var g = ganha(dela[dela.length - 1], dela[0]).slice(0, 3); if (g.length) t += ' Do plano mais simples para o mais completo, entram hospitais como ' + lista(g) + '.'; }
    } else if (c) t += ' Ela não apareceu na cotação para essas idades e tipo de plano.';
    return t;
  }
  function diferencaNiveis(op, q, c) {
    var dela = c.todos.filter(function (p) { return p.opLabel === op; }).sort(function (a, b) { return a.total - b.total; });
    if (dela.length < 2) return null;
    var niveis = ['bronze', 'prata', 'ouro', 'platinum', 'platina', 'diamante', 'black', 'infinite', 'essencial', 'smart', 'exclusivo', 'equilibrio', 'mais', 'max', 'nacional', 'direto', 'classico', 'executivo', 'top', 'prime', 'ideal', 'plus'];
    var M = global.Motor;
    var citados = niveis.filter(function (n) { return new RegExp('\\b' + n + '\\b').test(q); });
    var a = dela[0], b = dela[dela.length - 1];
    if (citados.length >= 2) {
      var pa = dela.filter(function (p) { return M.norm(p.subLabel).indexOf(citados[0]) !== -1; })[0], pb = dela.filter(function (p) { return M.norm(p.subLabel).indexOf(citados[1]) !== -1; })[0];
      if (pa && pb) { a = pa.total <= pb.total ? pa : pb; b = a === pa ? pb : pa; }
    }
    est.recomendados = [a.key, b.key];
    var g = ganha(b, a).slice(0, 4);
    var igual = nRede(a) === nRede(b) && quarto(a) === quarto(b);
    if (igual) return 'O ' + curtoNome(a) + ' sai por ' + reais(a.total) + ' e o ' + curtoNome(b) + ' por ' + reais(b.total) + ', ' + reais(b.total - a.total) + ' a mais por mês. Os dois têm a mesma rede, com ' + nRede(a) + ' hospitais e unidades, e quarto ' + quarto(a) + '. A diferença fica nos benefícios extras do plano, como reembolso e abrangência, e o Rhuann te mostra isso certinho na proposta. A cobertura de procedimentos é a mesma, a do Rol da ANS.';
    return 'A diferença entre o ' + curtoNome(a) + ' e o ' + curtoNome(b) + ' está principalmente na rede e no quarto. O ' + curtoNome(a) + ' sai por ' + reais(a.total) + ', com ' + nRede(a) + ' hospitais e unidades, quarto ' + quarto(a) + '. O ' + curtoNome(b) + ' sai por ' + reais(b.total) + ', com ' + nRede(b) + ', quarto ' + quarto(b) + '. São ' + reais(b.total - a.total) + ' a mais por mês' + (g.length ? ', e você ganha hospitais como ' + lista(g) : '') + '. A cobertura de procedimentos é a mesma, a do Rol da ANS.';
  }
  function aprende(q) {
    var m = q.match(/(?:meu nome e|me chamo|aqui e o|aqui e a|sou o|sou a|(?:pode )?me chama(?:r)? de)\s+([a-z]{3,15})/);
    if (m && !/corretor|dono|cliente|mae|pai|gerente|medico|medica/.test(m[1])) est.nome = m[1].charAt(0).toUpperCase() + m[1].slice(1);
    if (/empresa|funcionari|cnpj|socio|\bmei\b|colaborador/.test(q) && !/nao (tenho|sou|tem)( um| uma)? (cnpj|mei|empresa)|sem cnpj/.test(q) && est.esperando !== 'cnpj') est.paraQuem = 'empresa';
    else if (/familia|esposa|marido|filh|mae|pai|minha mulher|meu marido|casal|nos dois|bebe/.test(q)) est.paraQuem = est.paraQuem || 'familia';
    else if (/so pra mim|so para mim|para mim|pra mim|individual|sozinh/.test(q)) est.paraQuem = est.paraQuem || 'voce';
    if (!/nao (tenho|sou|e) (um |uma )?mei|nao sou mei/.test(q) && /\bmei\b|microempreendedor/.test(q)) est.ct = 'mei';
    else if (/\bltda\b|\b(sou|e|uma|empresa|tenho) me\b|\bepp\b|eireli|sociedade limitada|\bslu\b|limitada/.test(q)) est.ct = 'ltda';
    if (/nao (tenho|sou|tem)( um| uma)? (cnpj|mei|empresa)|sem cnpj|nao sou mei/.test(q)) est.cnpj = false;
    else if (/\b(tenho|sou) (cnpj|mei|empresa)|\bsou mei\b|tenho um mei|tenho cnpj/.test(q)) est.cnpj = true;
    if (est.esperando === 'cnpj' && est.cnpj === null) { if (/^(sim|tenho|uhum|claro|tenho sim)\b/.test(q)) est.cnpj = true; else if (/^(nao|nem|infelizmente)\b/.test(q)) est.cnpj = false; }
    if (est.esperando === 'templano' && est.temPlano === null) { if (/^(sim|tenho|uhum)\b/.test(q)) est.temPlano = true; else if (/^(nao|nunca)\b/.test(q)) est.temPlano = false; }
    if (est.esperando === 'regiao' || /\bmoro\b|\bmoramos\b|perto d|regiao|bairro|\bzona\b|trabalho (no|na|em)|aqui (no|na|em)|sou d[aeo]\b|hospita\w* (em|no|na)/.test(q)) { var zz = detectaZona(q); if (zz) { est.zonaNova = !est.zona || est.zona !== zz.zona || est.bairro !== zz.bairro; est.zona = zz.zona; est.bairro = zz.bairro; } }
    var opAtual = /(tenho|uso|sou da|sou do|estou na|estou no|meu plano e|plano atual e|pago)( a| o| um| uma| plano( da| do)?)? (amil|bradesco|sul ?america|hapvida|notre ?dame|alice|porto|unimed|prevent|sao cristovao|transmontano|sao miguel|medsenior|golden cross|care plus|omint|seguros unimed|intermedica)/.exec(q);
    if (opAtual) { est.atualOp = opAtual[4].replace(/\b\w/g, function (l) { return l.toUpperCase(); }); est.temPlano = true; }
    var valor = valorDaFala(q);
    if (valor && (est.esperando === 'valoratual' || /pago|pagando|mensalidade|por mes|custa hoje|to pagando|estou pagando/.test(q))) { est.atualValor = valor; est.temPlano = true; }
    var tel = (q.replace(/\D/g, '').match(/(?:55)?(\d{2}9?\d{8})$/) || [])[1];
    if (tel && (est.esperando === 'tel' || /whats|zap|numero|telefone|celular|meu contato/.test(q) || q.replace(/[\d\s()\-+.]/g, '').length <= 3)) est.tel = tel;
    if (/nao tenho (nenhum |um )?plano|nunca tive|primeiro plano|sem plano|nao tenho nenhum/.test(q)) est.temPlano = false;
    else if (/(ja )?tenho (um |o )?plano|tenho a (amil|bradesco|sulamerica|hapvida|unimed|porto)|meu plano atual|estou no plano|sou cliente/.test(q)) est.temPlano = true;
  }

  // Respostas que não precisam da base de regras: cumprimento, sentimentos, necessidades, despedida.
  function antes(texto, temCotacao) {
    var r = antes0(texto, temCotacao); if (r) est.ultima = r; return r;
  }
  function antes0(texto, temCotacao) {
    var q = corrigeFala(corrigeDigitacao(norm(limpa(texto)))); est.perguntas++;
    if (gancho) temCotacao = !!cotacao();
    var despedida = /^(nao,? )?(era so isso|era isso|so isso|e so isso|nada mais|tchau|ate mais|ate logo|pode desligar|encerra|nao obrigad|nao,? obrigad)|^(valeu|obrigad\w*|brigad\w*),? (tchau|ate mais|era (so )?isso)/.test(q);
    if (despedida && gancho && est.esperando !== 'pdf') {
      if (cotacao() && !est.pdfOferecido) { est.esperando = 'pdf'; est.pdfOferecido = true; return 'Antes de você ir' + voc() + ': quer que eu gere um PDF com as opções que conversamos, para você baixar?'; }
      est.acao = 'encerrar'; return 'Agradeço a sua atenção' + voc() + ', ' + periodo() + '! Qualquer coisa, é só chamar o Rhuann no WhatsApp. Até mais!';
    }
    var antesNome = est.nome, antesPara = est.paraQuem, antesTem = est.temPlano, antesCnpj = est.cnpj, antesCt = est.ct, antesValor = est.atualValor;
    var antesTel = est.tel;
    aprende(q);
    if (est.nome && est.nome !== antesNome) { var wN = String(texto).split(/[^A-Za-zÀ-ÿ]+/).filter(function (w) { return norm(w) === norm(est.nome); })[0]; if (wN) est.nome = wN.charAt(0).toUpperCase() + wN.slice(1).toLowerCase(); }
    if (est.ct) est.cnpj = true;
    if (est.tel && est.tel !== antesTel && !est.leadEnviado) { if (est.nome) est.esperando = 'tel'; else { est.esperando = 'nome'; return 'Anotei seu WhatsApp' + voc() + '. E qual o seu nome, para o Rhuann saber com quem está falando?'; } }
    var aprendeu = est.nome !== antesNome || est.paraQuem !== antesPara || est.temPlano !== antesTem || est.cnpj !== antesCnpj || est.ct !== antesCt;
    var assunto = /carencia|copart|reembolso|preco|valor|quanto|hospital|rede|exame|consulta|cirurgia|terapia|parto|gravid|dentista|odonto|cancel|document|dependente|operadora|amil|bradesco|sulamerica|hapvida|porto|alice|prevent|medsenior|\?/.test(q);
    if (!q) return null;
    if (/\b(192|193|samu|infarto|avc|desmai|nao consigo respirar|falta de ar forte|sangrando muito|pensando em me matar|quero morrer|me machucar)\b/.test(q))
      return 'Isso é sério e eu quero que você fique bem. Se for uma emergência, ligue agora para o SAMU no 192 ou vá ao pronto-socorro mais perto. Se estiver pensando em se machucar, ligue 188, do CVV, a qualquer hora. Depois, com calma, eu te ajudo com o plano.';
    var curto = q.split(' ').length <= 6;
    if (est.esperando !== 'nome' && est.esperando !== 'tel') { var kbr = conhecimentoExtra(q, temCotacao); if (kbr) return kbr; }
    var opCit = operadoraCitada(q);
    // carência de um procedimento com plano escolhido: responde pela operadora desse plano
    if (!opCit && gancho && gancho.escolhidos && /carencia|quanto tempo (pra|para) (usar|fazer)|tenho que esperar/.test(q) && est.esperando !== 'nome' && est.esperando !== 'tel') {
      var cS = cotacao(), ks = gancho.escolhidos() || [];
      var opsS = cS ? cS.todos.filter(function (p) { return ks.indexOf(p.key) !== -1; }).map(function (p) { return p.opLabel; }).filter(function (x, k, a) { return a.indexOf(x) === k; }) : [];
      if (opsS.length && opsS.length <= 2) { var rs = opsS.map(function (o) { return carenciaProc(o, q); }).filter(Boolean); if (rs.length) return rs.join(' '); }
    }
    if (opCit && est.esperando !== 'nome' && est.esperando !== 'tel') {
      if (/carencia|quanto tempo|prazo|tenho que esperar|quando (posso|da pra) usar/.test(q)) { var cpe = carenciaProc(opCit, q); if (cpe) return cpe; }
      if (/copart|coparticip/.test(q) && !/vale a pena|compensa|o que e|como funciona/.test(q)) { var co = copartOp(opCit); if (co) return co; }
    }
    if (opCit && est.esperando !== 'nome' && est.esperando !== 'tel') {
      var resto = q; APELIDO.forEach(function (a) { resto = resto.replace(a[0], ' '); });
      if (!resto.replace(/\b(e|a|o|da|do|na|no|sobre|que|tal|acha|voce|me|fala|conta|essa|esse|ela|ele|operadora|plano|planos)\b|[?!.,]/g, '').trim()) return falarOperadora(opCit, gancho && cotacao());
    }
    if (/^(repete|repita|pode repetir|fala de novo|nao (ouvi|escutei)|o que voce disse)/.test(q) && est.ultima) return 'Claro: ' + est.ultima;
    if (/^(como assim|nao entendi|explica melhor|nao ficou claro)/.test(q) && est.ultima) return 'Desculpa, vou resumir: ' + est.ultima.replace(/([.!?])\s+/g, '$1\u0001').split('\u0001').slice(0, 2).join(' ') + ' Ficou alguma dúvida em um ponto específico?';
    if (/^(preciso de (uma )?ajuda|preciso de (um )?plano|quero (um |fazer (um )?)?plano|estou procurando (um )?plano|procuro (um )?plano|quero cotar|quero uma cotacao|quero saber de plano)( com (o |um |meu )?plano)?( de saude)?( (pra|para) (mim|minha familia|a familia|empresa|minha empresa))?( por favor)?$/.test(q.replace(/[?!.,]/g, '').trim()))
      return sorteia(['Claro, vou te ajudar' + voc() + '! ', 'Com prazer' + voc() + '! Vamos achar o plano certo. ']) + proximaPergunta(temCotacao);
    if (/quanto tempo (pra|para|ate) (usar|comecar|poder usar)|quando (posso|da pra|consigo) (usar|comecar)/.test(q) && !opCit)
      return 'Depende do que for usar' + voc() + ': urgência e emergência em até 24 horas, consultas e exames simples em geral entre 30 e 90 dias (algumas operadoras liberam antes), internações e procedimentos maiores em até 180 dias, e parto em até 300 dias. Se você vem de outro plano, dá para reduzir ou até zerar com a portabilidade. ' + proximaPergunta(temCotacao);
    var hNome = q.match(/hospital ([a-z]+( [a-z]+)?)/);
    if (hNome && est.esperando !== 'nome' && !/^(dela|dele|deles|desse|dessa|perto|aqui|bom|boa|que|na|no|da|do|tem|e|em|mais|melhor|particular|publico|proximo|hospitalar|dia|de|para|pra)\b/.test(hNome[1])) {
      var qh0 = q; APELIDO.forEach(function (a) { if (!new RegExp('hospital (' + a[0].source + ')').test(qh0)) qh0 = qh0.replace(a[0], ' '); });
      var nomeH = hNome[1].replace(/ (na|no|da|do|e|com|pela|pelo|tem|atende)$/, '').replace(/\b\w/g, function (l) { return l.toUpperCase(); });
      if (!acharHospitais(qh0).length && !acharHospital(hNome[0])) return 'Não encontrei o Hospital ' + nomeH + ' na rede que tenho cadastrada' + (opCit ? ' da ' + opCit : ' dos planos do cotador') + '. Pode ser que ele esteja com outro nome ou fora da rede. O Rhuann confirma no WhatsApp. Quer que eu mostre os hospitais perto de você?';
    }
    if (est.esperando !== 'nome' && est.esperando !== 'tel') { var ob = objecao(q, temCotacao) || respostasGerais(q); if (ob) { if (opCit && ob.indexOf(opCit) === -1 && /confiavel|multa|fidelidade|cancel|atras|reajuste|aumento|seguro|golpe/.test(q)) ob = 'Sobre a ' + opCit + ': ' + ob; return ob; } }
    // orçamento: "uns 500", "até mil"
    if (est.esperando === 'orcamento' || (est.orcPend && est.esperando !== 'idades' && /^(uns|umas|ate|r\$|mais ou menos|por volta de|no maximo|tipo)?\s*\d{2,5}( reais| conto| por mes)?$/.test(q))) {
      var orc = valorDaFala(q) || (q.match(/\b(\d{2,5})\b/) ? +q.match(/\b(\d{2,5})\b/)[1] : 0);
      if (orc) {
        est.esperando = ''; est.orcPend = false; var co = gancho && cotacao();
        if (!co) return 'Anotado' + voc() + ', até ' + reais(orc) + ' por mês. ' + proximaPergunta(false);
        var cabe = co.todos.filter(function (p) { return p.total <= orc; });
        if (!cabe.length) return 'Com ' + reais(orc) + ' por mês, nenhuma opção cotada cabe hoje: a mais em conta sai ' + reais(co.todos.slice().sort(function (a, b) { return a.total - b.total; })[0].total) + '. Se você tiver CNPJ ou MEI, ou aceitar coparticipação, dá para chegar mais perto. ' + proximaPergunta(true);
        return opcoes(cabe, 'Dentro de ' + reais(orc) + ' por mês, separei estas') + ' ' + proximaPergunta(true);
      }
    }
    if (est.esperando === 'pesou') {
      if (/valor|preco|caro|dinheiro|mensalidade/.test(q)) { est.esperando = 'orcamento'; est.orcPend = true; return 'Entendi' + voc() + ', então vamos achar algo que caiba no bolso. Quanto ficaria confortável pagar por mês? Com coparticipação ou pelo CNPJ dá para baixar bastante.'; }
      if (/hospital|rede|medico|atendimento/.test(q)) { est.esperando = 'hosp'; return 'Entendi' + voc() + '. Qual hospital você faz questão de ter? Eu te mostro os planos que atendem ele.'; }
      if (/momento|tempo|agora nao|depois/.test(q)) { est.esperando = ''; return 'Tudo bem' + voc() + ', sem pressa. Quando for o momento, é só voltar aqui ou chamar o Rhuann no WhatsApp. Quer que eu gere um PDF com as opções para você guardar?' + (est.esperando = 'pdf', est.pdfOferecido = true, ''); }
    }
    if (est.esperando === 'pdfouzap') {
      if (/pdf|baix|imprim/.test(q)) { est.esperando = ''; est.acao = 'pdf'; return 'Perfeito' + voc() + '! Estou gerando o PDF com as opções; ele baixa sozinho, e se não aparecer é só tocar em "Baixar PDF" na tela. Boa conversa com a família!'; }
      if (/whats|zap|mensagem|rhuann/.test(q)) { est.contatoOferecido = true; est.esperando = est.nome ? 'tel' : 'nome'; return est.nome ? 'Combinado! Qual o seu WhatsApp com DDD?' : 'Combinado! Qual é o seu nome?'; }
    }
    var poucas = q.split(' ').length <= 5;
    var sim = poucas && (/^(sim|pode|claro|isso|ok|uhum|beleza|manda|gera|baixar|pode ser|por favor|com certeza|bora|vamos|perfeito|otimo|show)\b/.test(q) || /^quero( sim)?$|pdf/.test(q));
    var nao = poucas && /^(nao|nada|so isso|era so isso|tchau|obrigad|valeu|agora nao|depois|nao precisa|dispenso)\b/.test(q);
    // valor do plano atual
    if (est.esperando === 'valoratual') {
      est.esperando = '';
      if (est.atualValor) { var ce = cotacao(); return (ce ? 'Anotado' + voc() + '.' + falarEconomia(ce) : 'Anotado' + voc() + ', você paga ' + reais(est.atualValor) + '. Quando eu cotar, comparo com os valores de tabela.') + ' ' + proximaPergunta(!!ce); }
      if (nao) return 'Sem problema' + voc() + '. ' + proximaPergunta(!!cotacao());
    }
    // contato pelo WhatsApp: nome e número falados na ligação
    if (est.esperando === 'contato') {
      if (sim && !nao) { est.esperando = est.nome ? 'tel' : 'nome'; return est.nome ? 'Perfeito, ' + est.nome + '! Qual o seu WhatsApp com DDD?' : 'Perfeito! Qual o seu nome?'; }
      if (nao) { est.esperando = ''; est.leadEnviado = true; return 'Tudo bem' + voc() + ', sem problema. ' + proximaPergunta(true); }
    }
    if (est.esperando === 'nome' && !est.nome) {
      var nm = texto.replace(/^(meu nome (é|e)|me chamo|sou (o|a)|é|e)\s+/i, '').trim().split(/\s+/).slice(0, 2).join(' ').replace(/[^A-Za-zÀ-ú ]/g, '');
      if (nm.length >= 2) { est.nome = nm.charAt(0).toUpperCase() + nm.slice(1); est.esperando = 'tel'; if (!est.tel) return 'Prazer, ' + est.nome + '! E qual o seu WhatsApp com DDD?'; }
    }
    if (est.esperando === 'tel') {
      if (est.tel) {
        est.esperando = ''; est.leadEnviado = true;
        try { gancho.lead({ nome: est.nome || 'Cliente da ligação', tel: est.tel, planos: est.recomendados, atual: est.atualOp ? est.atualOp + (est.atualValor ? ' ' + reais(est.atualValor) : '') : '' }); } catch (e) {}
        var falado = est.tel.replace(/^(\d{2})(\d+)(\d{4})$/, '$1 $2 $3');
        return 'Prontinho' + voc() + '! Anotei o número ' + falado + ' e já mandei tudo para o Rhuann; ele te chama no WhatsApp com a proposta. Seus dados são usados só para esse contato. ' + proximaPergunta(true);
      }
      if (nao) { est.esperando = ''; return 'Tudo bem' + voc() + '. ' + proximaPergunta(true); }
      return 'Não consegui entender o número. Pode falar de novo, com o DDD? Por exemplo: 11 9 8765 4321.';
    }
    // fim da conversa: PDF ou despedida
    if (est.esperando === 'pdf' && (sim || nao)) {
      est.esperando = '';
      if (sim && !/^nao/.test(q)) { est.acao = 'pdf'; return 'Perfeito' + voc() + '! Estou gerando o PDF com essas opções; ele baixa sozinho no seu aparelho, e se não aparecer é só tocar em "Baixar PDF" na tela. Agradeço muito a sua atenção, tenha ' + ({ 'bom dia': 'um ótimo dia', 'boa tarde': 'uma ótima tarde', 'boa noite': 'uma ótima noite' })[periodo()] + '! E qualquer dúvida, o Rhuann te atende no WhatsApp.'; }
      est.acao = 'encerrar'; return 'Tudo bem' + voc() + '! Agradeço a sua atenção, ' + periodo() + '! Se precisar, é só chamar o Rhuann no WhatsApp. Até mais!';
    }
    if (gancho && curto && /^(tchau|ate mais|ate logo|so isso|era so isso|nada mais|pode desligar|encerra)/.test(q)) {
      if (cotacao() && !est.pdfOferecido) { est.esperando = 'pdf'; est.pdfOferecido = true; return 'Antes de você ir' + voc() + ': quer que eu gere um PDF com as opções para você baixar?'; }
      est.acao = 'encerrar'; return 'Agradeço a sua atenção' + voc() + ', ' + periodo() + '! Qualquer coisa, estou por aqui. Até mais!';
    }
    if (/(diferenca|muda|mais caro|mais barato|vale).*(mei|ltda)|(mei|ltda).*(diferenca|muda|mais caro|mais barato|compensa)|mei paga|mei e mais/.test(q)) {
      var cm = gancho && cotacao() ? comparaMei() : '';
      return 'Boa pergunta' + voc() + '. O MEI pode contratar plano empresarial, mas algumas operadoras usam uma tabela própria para MEI, um pouco mais cara que a de LTDA, ME ou EPP, e quase todas pedem pelo menos 6 meses de CNPJ aberto.' + (cm || ' Pelas tabelas de hoje, Amil, Porto e SulAmérica cobram mais no MEI, e Alice, Hapvida, São Cristóvão e São Miguel cobram o mesmo.') + ' Mesmo assim, vale comparar com o plano de saúde de pessoa física. ' +proximaPergunta(!!(gancho && cotacao()));
    }
    if (gancho) {
      var c0 = cotacao();
      // idades faladas -> cota na hora (e já cruza com o hospital, se a pessoa citou antes)
      var ids = idadesDaFala(q);
      if (ids && ids.length) {
        var modo = est.paraQuem === 'empresa' || est.cnpj === true ? 'pme' : (est.cnpj === false ? 'pf' : null);
        gancho.preencher({ idades: ids.join(', '), modo: modo, ct: est.ct || null, hosp: '' });
        var c1 = cotacao(); est.esperando = '';
        if (!c1) return 'Anotei as idades: ' + lista(ids.map(String)) + '. Não encontrei planos com esses dados aqui; o Rhuann vê com você no WhatsApp.';
        if (est.hospPend) {
          var hp = est.hospPend; est.hospPend = null;
          if (Array.isArray(hp)) return 'Pronto' + voc() + ', fiz a cotação. ' + falarVarios(c1, hp) + avisoIdade() + falarEconomia(c1) + (est.esperando === 'hosp' ? '' : ' ' + proximaPergunta(true));
          est.hosp = hp.nome;
          var r1 = falarHospital(c1, hp) || semHospital(c1, hp);
          return 'Pronto' + voc() + ', fiz a cotação. ' + r1 + avisoIdade() + falarEconomia(c1) + ' ' + proximaPergunta(true);
        }
        var foco = '';
        if (est.opFoco && est.opFoco !== '-') {
          var dela1 = c1.todos.filter(function (p) { return p.opLabel === est.opFoco; });
          foco = dela1.length ? ' ' + opcoes(dela1, 'Na ' + est.opFoco + ', que você pediu, separei ' + Math.min(3, dela1.length) + (dela1.length === 1 ? ' opção' : ' opções')) :
            ' A ' + est.opFoco + ' não apareceu para ' + (ids.length === 1 ? 'uma pessoa só' : 'esse grupo') + (est.ct === 'mei' ? ' no MEI' : '') + ', porque ela tem regras de número mínimo de pessoas e de tipo de empresa. O Rhuann pode ver uma alternativa com ela.';
        }
        var regTxt = est.zona && est.zona !== '-' && est.zona !== 'ABC' && est.zona !== 'Grande SP' ? ' ' + falarRegiao(c1) : '';
        return resumoCotacao(c1) + foco + regTxt + (est.ct === 'mei' && modo === 'pme' ? comparaMei() : '') + avisoIdade() + falarEconomia(c1) + ' ' + proximaPergunta(true);
      }
      // diferença entre níveis de plano
      var opq = operadoraCitada(q) || (/(dela|dessa|desse|deles|os planos|o plano|bronze|prata|ouro|platinum|diamante|black|exclusivo)/.test(q) && est.opFoco && est.opFoco !== '-' ? est.opFoco : null);
      if (c0 && opq && /diferen|compar|versus|\bvs\b|melhor que|bronze.*prata|prata.*ouro/.test(q)) { var dn = diferencaNiveis(opq, q, c0); if (dn) return dn + ' ' + proximaPergunta(true); }
      if (opq && /carencia|quanto tempo|prazo/.test(q)) { var cp = carenciaProc(opq, q); if (cp) return cp; }
      // benefícios específicos: telemedicina, reembolso, viagem, desconto em farmácia...
      if (opq && /beneficio|telemedicina|farmacia|viagem|\bapp\b|aplicativo|o que mais|servico|desconto|vacina|check.?up/.test(q) && !/quanto|carencia|reembols|copart/.test(q)) {
        var bb = beneficiosHelper(opq, 8);
        if (bb && bb.length) { est.opFoco = opq; return 'Na ' + opq + ', os benefícios que vêm com o plano são: ' + bb.join('; ') + '. Alguns dependem do plano e da região, e o Rhuann confirma na proposta. ' + (c0 ? 'Quer que eu compare os planos dela?' : proximaPergunta(false)); }
      }
      // operadora: diferenciais, vantagens, "gostei da"
      if (opq && (/gostei|diferencia|vantage|beneficio|o que (a|o|ela) .*tem|por que|porque|me (fala|conta|explica)|explica|como e a|e boa|vale a pena|confiavel|interess|chamou/.test(q) || est.esperando === 'opfoco')) {
        est.esperando = '';
        return falarOperadora(opq, c0) + ' ' + (c0 ? 'Quer que eu veja se o seu hospital está nela, ou compare dois planos dela?' : proximaPergunta(false));
      }
      if (est.esperando === 'opfoco' && /ajuda|escolher|nao sei|nao tenho|tanto faz|qualquer|indica|voce escolhe/.test(q)) { est.esperando = ''; est.opFoco = '-'; return 'Claro' + voc() + ', eu te ajudo! ' + proximaPergunta(!!c0); }
      if (est.esperando === 'opfoco' && nao) { est.opFoco = '-'; return 'Tranquilo' + voc() + '. ' + proximaPergunta(true); }
      // valor de uma operadora
      if (c0 && (/quanto|valor|preco|custa|quanto fica/.test(q) || /^e (a|na|o|no) /.test(q)) && !/copart|reembols|carencia|document|cancel|dependente|cobre|cobertura/.test(q)) {
        var op = null; c0.todos.forEach(function (p) { var n = norm(p.opLabel || '').split(' ')[0]; if (!op && n.length > 2 && q.indexOf(n) !== -1) op = p.opLabel; });
        var citada = operadoraCitada(q);
        if (!op && citada && est.hosp && est.hosp !== '-') { est.esperando = 'tirarfiltro'; return 'Com o ' + bonito(est.hosp) + ' na rede, a ' + citada + ' não aparece nas opções. Quer que eu tire o filtro do hospital para te passar os valores dela?'; }
        if (!op && citada) { est.esperando = 'opcoes'; return 'A ' + citada + ' não aparece nas opções para ' + (est.cnpj === false ? 'pessoa física' : 'essas idades') + ' que eu tenho aqui.' + (est.cnpj === false ? ' Ela tem planos pelo CNPJ, então se você tiver ou abrir um MEI, dá para cotar.' : '') + ' Quer que eu te fale das opções que apareceram?'; }
        if (op) { est.opFoco = op; var dela = c0.todos.filter(function (p) { return p.opLabel === op; }); return opcoes(dela, 'Na ' + op + ', separei ' + Math.min(3, dela.length) + (dela.length === 1 ? ' opção' : ' opções')) + ' Quer saber os diferenciais da ' + op + '?' + (est.esperando = 'opfoco', ''); }
      }
      if (est.zonaNova) {
        est.zonaNova = false; if (est.esperando === 'regiao') est.esperando = '';
        if (est.zona === 'ABC' || est.zona === 'Grande SP') return 'Anotei que você é da região de ' + (est.bairro || est.zona) + '. As tabelas aqui são de São Paulo capital; para a sua cidade o valor e a rede podem mudar, e o Rhuann confirma com você. ' + proximaPergunta(!!c0);
        if (c0) return falarRegiao(c0) + ' ' + proximaPergunta(true);
        return 'Anotado' + voc() + ', ' + (est.bairro ? est.bairro.replace(/\b\w/g, function (l) { return l.toUpperCase(); }) + (est.zona === 'Centro' ? ', no ' : ', na ') + est.zona : est.zona) + '. Quando eu cotar, já te mostro os planos com hospital perto de você. ' + proximaPergunta(false);
      }
      if (est.esperando === 'regiao' && nao) { est.esperando = ''; est.zona = '-'; return 'Tranquilo' + voc() + '. ' + proximaPergunta(!!c0); }
      // hospital citado (com ou sem cotação)
      var pistaHosp = est.esperando === 'hosp' || /hospital|plano pr[oa] |\bsanta \w|\bsta \w|medico e d|maternidade|atend|aceita|convenio|cobre o |rede|tem o |tem a |^tem \w|tenha o |tenha a |plano com |com o |queria o |quero o |einstein|sirio|beneficencia|hcor|oswaldo|samaritano|sao luiz|sao camilo|santa catarina|nove de julho|alemao|leforte|vila nova|santa joana|pro matre|beneficencia|bp |sabara|hcor/.test(q);
      if (est.esperando === 'hosp' && /^(nao|nenhum|tanto faz|qualquer|sem preferencia|nao tenho)/.test(q)) { est.hosp = '-'; est.esperando = ''; return (c0 ? opcoes(c0.todos, 'Tranquilo' + voc() + '. Então separei as melhores opções') : 'Tranquilo' + voc() + '.') + ' ' + proximaPergunta(true); }
      var zq = detectaZona(q);
      if (zq && /hospita\w* (em|no|na|perto|proximo)|pronto.?(socorro|atendimento) (em|no|na|perto)|(perto|proximo) (de|da|do) /.test(q)) return null;
      if (pistaHosp) {
        var qh = q; APELIDO.forEach(function (a) { if (!new RegExp('hospital (' + a[0].source + ')').test(qh)) qh = qh.replace(a[0], ' '); });
        qh = qh.replace(/(o )?brasil todo|todo o brasil|no pais|pronto.?(socorro|atendimento)( infantil| adulto| 24 ?h(oras)?)?|\bps\b/g, ' ');
        var hs = acharHospitais(qh.replace(/\s+/g, ' ').trim());
        if (hs.length === 1 && opq) {
          var hh = hs[0]; est.esperando = '';
          if (c0) {
            var delaH = (comHospital(c0, hh.termo) || []).filter(function (p) { return p.opLabel === opq; });
            if (delaH.length) { est.hosp = hh.nome; est.hospTermos = [hh.termo]; return 'Sim' + voc() + '! Na ' + opq + ', o ' + bonito(hh.nome) + ' está em ' + delaH.length + (delaH.length === 1 ? ' plano' : ' planos') + '. ' + opcoes(delaH, 'Separei ' + Math.min(3, delaH.length) + (delaH.length === 1 ? ' opção' : ' opções')) + ' ' + proximaPergunta(true); }
            var outros = comHospital(c0, hh.termo) || [];
            return 'Não' + voc() + ': nas opções da ' + opq + ' para essas idades, o ' + bonito(hh.nome) + ' não aparece na rede.' + (outros.length ? ' ' + falarHospital(c0, hh) : (hh.ops.length ? ' Ele aparece na rede da ' + lista(hh.ops.slice(0, 4)) + '.' : '')) + ' ' + proximaPergunta(true);
          }
          var tem = hh.ops.indexOf(opq) !== -1;
          est.hospPend = hh; est.esperando = 'idades';
          return (tem ? 'Sim' + voc() + ', a ' + opq + ' tem o ' + bonito(hh.nome) + ' na rede, em alguns dos planos dela.' : 'Pelo que tenho cadastrado' + voc() + ', a ' + opq + ' não tem o ' + bonito(hh.nome) + ' na rede.' + (hh.ops.length ? ' Ele aparece na ' + lista(hh.ops.slice(0, 4)) + '.' : '')) + ' Me fala a idade de cada pessoa que eu te mostro os planos e os valores com ele.';
        }
        if (hs.length > 1) {
          est.esperando = '';
          if (!c0) { est.hospPend = hs; var opsJ = hs[0].ops.filter(function (o) { return hs.every(function (h) { return h.ops.indexOf(o) !== -1; }); }); return 'Ótimo' + voc() + ', anotei: ' + lista(hs.map(function (h) { return bonito(h.nome); })) + '.' + (opsJ.length ? ' Juntos, eles aparecem na rede da ' + lista(opsJ.slice(0, 4)) + '.' : ' Eles não aparecem juntos numa mesma operadora, então vou te mostrar as opções de cada um.') + ' Para eu te mostrar os planos e os valores, ' + (est.paraQuem ? '' : 'me diz se é para você, para a família ou para a empresa, e ') + 'me fala a idade de cada pessoa.' + (est.esperando = 'idades', ''); }
          return falarVarios(c0, hs) + ' ' + (est.esperando === 'hosp' ? '' : proximaPergunta(true));
        }
        var h = hs[0];
        if (h) {
          est.esperando = '';
          if (!c0) { est.hospPend = h; return 'Ótimo' + voc() + ', o ' + bonito(h.nome) + ' é um excelente hospital. Ele aparece na rede da ' + lista(h.ops.slice(0, 4)) + '. Para eu te mostrar quais planos atendem ele e quanto fica, ' + (est.paraQuem ? '' : 'me diz se é para você, para a família ou para a empresa, e ') + 'me fala a idade de cada pessoa.' + (est.esperando = 'idades', ''); }
          est.hosp = h.nome;
          var rh = falarHospital(c0, h);
          return (rh || semHospital(c0, h)) + ' ' + proximaPergunta(true);
        }
      }
      if (opq && operadoraCitada(q) && /plano (que tenha|com|da|do)|quero (a|o) |tem plano/.test(q) && !/carencia|copart|reembols|document|cancel|dependente|cobre|reajuste|aceita/.test(q)) { est.esperando = ''; return falarOperadora(opq, c0) + ' ' + (c0 ? 'Quer que eu compare os planos dela?' : proximaPergunta(false)); }
      if (c0 && est.esperando === 'opcoes' && sim) { est.esperando = ''; return opcoes(c0.todos) + ' ' + proximaPergunta(true); }
      if (est.esperando === 'tirarfiltro' && sim) {
        est.esperando = ''; est.hosp = '-'; est.hospTermos = []; gancho.preencher({ hosp: '' });
        return 'Pronto, tirei o filtro do hospital. ' + (cotacao() ? opcoes(cotacao().todos, 'Agora, sem o filtro, as melhores opções são estas') : '') + ' ' + proximaPergunta(true);
      }
      if (c0 && /(qual|quais).*(indica|recomenda|melhor|compensa|vale)|o que (voce )?(indica|recomenda)|qual (e )?o melhor/.test(q)) {
        var foco = est.opFoco && est.opFoco !== '-' && !/todas|geral|qualquer/.test(q) ? c0.todos.filter(function (p) { return p.opLabel === est.opFoco; }) : [];
        return (foco.length > 1 ? opcoes(foco, 'Na ' + est.opFoco + ', separei estas') : opcoes(c0.todos)) + ' ' + proximaPergunta(true);
      }
    }
    if (curto && /^(oi|ola|opa|e ai|bom dia|boa tarde|boa noite|alo|hey)\b/.test(q) && !/plano|carencia|preco|valor|quanto/.test(q))
      return sorteia(['Oi' + voc() + '! Que bom falar com você. Como você está?', 'Olá' + voc() + '! Tudo bem por aí? Me conta como posso te ajudar.']);
    if (/^(tudo (bem|bom|otimo|certo|tranquilo)|to bem|estou bem|bem e (voce|vc)|otimo|tranquilo|de boa)\b/.test(q) || /^(e )?(voce|vc) (ta|esta) bem/.test(q))
      return sorteia(['Que bom' + voc() + '! Eu tô ótimo, obrigado por perguntar. ', 'Fico feliz' + voc() + '! Por aqui tudo certo também. ']) + 'Me conta, o que você está procurando no plano de saúde?';
    if (/nao (to|estou) bem|to mal|estou mal|to doente|estou doente|com (muita )?dor|dor forte|sentindo (muita )?dor|preocupad|ansios|to triste|estou triste|dificil/.test(q))
      return 'Poxa' + voc() + ', sinto muito que você não esteja bem. Se for algo urgente, procure um pronto-socorro agora, tá? Se puder esperar, me conta o que está acontecendo que eu vejo qual plano te atende mais rápido. É uma consulta, um exame ou um tratamento?';
    if (curto && /^(obrigad|valeu|brigad|muito obrigad|agradeco|nao precisa|nao,? obrigad)/.test(q))
      return 'Imagina' + voc() + ', foi um prazer te ajudar! Se aparecer qualquer dúvida, é só me chamar. E quando quiser fechar, o Rhuann te atende pessoalmente no WhatsApp. Se cuida!';
    if (curto && /^(tchau|ate mais|ate logo|falou|encerrar|so isso|era so isso|nao obrigad|nada mais)/.test(q))
      return 'Tá certo' + voc() + '! Obrigado pela conversa. Cuide-se bem, e qualquer coisa estou por aqui. Até mais!';
    if (/(quem e voce|voce e (um )?robo|voce e real|e uma pessoa|e humano|com quem eu falo)/.test(q))
      return 'Eu sou o assistente virtual do Rhuann, uma inteligência artificial que tira dúvidas sobre planos de saúde a qualquer hora. Para fechar o contrato ou tirar algo bem específico, quem te atende é o próprio Rhuann, no WhatsApp. Como posso te ajudar agora?';
    if (/^(sim|isso|exato|uhum|pode ser|claro|quero|ok|beleza|certo)\b/.test(q) && curto)
      return 'Perfeito' + voc() + '. ' + proximaPergunta(temCotacao);
    // necessidades de saúde: acolhe, explica a carência e continua a conversa
    var preciso = /(preciso|vou|quero|tenho que|tenho uma|tenho um|marcar|fazer|meu medico pediu|o medico pediu|pedido)/.test(q);
    var temPergunta = /carencia|quanto|qual|quais|cobre|tem |pode|precisa|depois de|demora|prazo/.test(q);
    if (preciso && !temPergunta) {
      if (/gravid|gestant|parto|bebe|nenem/.test(q)) { est.necessidade = 'parto'; est.paraQuem = est.paraQuem || 'familia';
        return 'Que notícia linda' + voc() + '! Parabéns! Só um cuidado importante: o parto tem carência de até 300 dias, então quem já está grávida normalmente não consegue usar o plano novo para o parto, mas consegue para o pré-natal, as consultas e os exames depois das carências. Você já tem algum plano hoje?'; }
      if (/cirurgia|operar|operacao/.test(q)) { est.necessidade = 'cirurgia';
        return 'Entendi' + voc() + ', cirurgia pede atenção. Num plano novo, internação e cirurgia têm carência de até 180 dias, e se o problema já existe antes do plano pode haver uma espera maior para esse procedimento. Se você já tem plano, dá para trocar aproveitando as carências. Você tem plano hoje?'; }
      if (/terapia|autis|tea\b|fono|psicolog|aba\b/.test(q)) { est.necessidade = 'terapia';
        return 'Entendi' + voc() + ', e é ótimo cuidar disso. Terapias como psicologia, fono e as do autismo são cobertas pelos planos, com carência de até 180 dias e sem limite de sessões quando o médico pede. Algumas operadoras têm clínicas próprias muito boas para isso. É para você ou para alguém da família?'; }
      if (/exame|ressonancia|tomografia|ultrass|raio|sangue|check.?up/.test(q)) { est.necessidade = 'exame';
        return 'Certo' + voc() + ', vamos resolver isso. Exames simples, como de sangue e raio-x, costumam liberar em uns 15 a 30 dias no plano novo; os mais complexos, como ressonância e tomografia, em até 180 dias. Se o seu exame for urgente, o pronto-socorro atende em 24 horas. É para você ou para mais alguém?'; }
      if (/consulta|medico|especialista|cardiolog|dermato|ginecolog|pediatra|ortoped|oftalmo/.test(q)) { est.necessidade = 'consulta';
        return 'Claro' + voc() + '! Consultas costumam ser liberadas rápido, em média de 15 a 30 dias depois de contratar, e algumas operadoras liberam até antes. Você tem preferência por algum hospital ou região de São Paulo?'; }
    }
    if (est.atualValor && est.atualValor !== antesValor && est.esperando !== 'valoratual') {
      var ce2 = gancho && cotacao();
      return 'Entendi' + voc() + (est.atualOp ? ', você está na ' + est.atualOp : '') + ' pagando ' + reais(est.atualValor) + ' por mês. Vamos achar uma opção que caiba melhor no seu bolso.' + (ce2 ? falarEconomia(ce2) : '') + ' ' + proximaPergunta(!!ce2);
    }
    if (aprendeu && !assunto && !/posso (colocar|incluir|por|botar)|aceita|pode entrar|consigo (colocar|incluir)|dependente/.test(q)) {
      var ack = est.nome !== antesNome && !antesNome ? 'Prazer, ' + est.nome + '! ' :
        est.cnpj === false && antesCnpj !== false ? 'Sem problema' + voc() + ', tem ótimas opções para pessoa física também. ' :
        est.ct === 'mei' && antesCt !== 'mei' ? 'Ótimo' + voc() + ', com MEI dá para fazer plano empresarial. Só um detalhe: para MEI algumas operadoras têm uma tabela própria, um pouco mais cara que a de uma LTDA, e a maioria pede pelo menos 6 meses de CNPJ aberto. Quando eu cotar, já te mostro a diferença. ' :
        est.ct === 'ltda' && antesCt !== 'ltda' ? 'Perfeito' + voc() + ', com LTDA, ME ou EPP você entra na tabela empresarial normal. ' :
        est.cnpj === true && antesCnpj !== true ? 'Ótimo' + voc() + ', então dá para fazer pelo CNPJ, com a tabela empresarial. ' :
        est.temPlano === false && antesTem !== false ? 'Entendi' + voc() + ', então vai ser o seu primeiro plano. Pode deixar que eu te explico tudo com calma. ' :
        est.temPlano === true && antesTem !== true ? 'Ótimo' + voc() + '. Quem já tem plano pode trocar aproveitando as carências que já cumpriu, a famosa portabilidade. ' :
        est.paraQuem === 'empresa' ? 'Legal' + voc() + ', plano de saúde pela empresa usa a tabela empresarial. ' :
        est.paraQuem === 'familia' ? 'Que bom cuidar da família' + voc() + '. ' : 'Perfeito' + voc() + '. ';
      return ack + proximaPergunta(temCotacao);
    }
    if (curto && /^(nao|nada|nenhum|nem)\b/.test(q)) return 'Tudo bem' + voc() + '! Se surgir qualquer dúvida, é só me falar. ' + (gancho && cotacao() ? '' : proximaPergunta(temCotacao));
    if (/(quanto custa|quanto fica|quanto e|preco|valor|mais barato|caro)/.test(q) && foraDeSP()) return avisoForaSP();
    if (/(quanto custa|quanto fica|quanto e|preco|valor|mais barato|caro)/.test(q) && !temCotacao)
      return 'Te ajudo com os valores' + voc() + '! O preço muda conforme a idade de cada pessoa. Me fala quantas pessoas vão entrar e as idades, ou digita lá em cima no cotador, que eu te mostro as opções do mais barato ao mais completo.';
    return null;
  }

  // Deixa a resposta da base com cara de conversa: reconhece a pergunta e devolve outra.
  // última tentativa antes do "não sei": respostas curtas e ambíguas puxam a próxima pergunta
  function fallback(texto, temCotacao) {
    var q = corrigeFala(corrigeDigitacao(norm(limpa(texto))));
    if (/^(pode mandar|manda|pode enviar|envia|quero sim)\b/.test(q) && !temCotacao) return 'Mando sim' + voc() + '! Só preciso das idades de quem vai entrar no plano para montar as opções. Pode escrever assim: 34, 32 e 5.';
    if (/^(como assim|nao entendi|explica melhor|nao ficou claro)/.test(q)) return 'Desculpa a confusão' + voc() + '. Eu te ajudo a comparar planos de saúde: me fala as idades de quem vai entrar e, se quiser, um hospital que não abre mão, que eu mostro as opções e os preços.';
    if (/\d{8,}|\d{2}\)? ?9?\d{4}.?\d{4}/.test(q) || /^(meu nome|sou (o|a) |pode me chamar)/.test(q)) return 'Anotado' + voc() + '! O Rhuann já recebeu seu contato e vai te chamar no WhatsApp. Enquanto isso, posso tirar mais alguma dúvida?';
    if (!/[a-z0-9]/.test(q)) return 'Pode perguntar à vontade' + voc() + '! Por exemplo: o preço para as suas idades, se um hospital atende, carência ou coparticipação.';
    if (gancho) temCotacao = !!cotacao();
    if (/^(pode mandar|manda|pode enviar|envia|quero sim|pode ser)\b/.test(q) && temCotacao) { est.acao = 'pdf'; est.pdfOferecido = true; return 'Perfeito' + voc() + '! Estou gerando o PDF com as opções; ele baixa no seu aparelho, e se não aparecer é só tocar em "Baixar PDF" na tela.'; }
    if (q.split(' ').length <= 5 && !EH_PERG.test(q) && !/\?/.test(String(texto))) { var pp = proximaPergunta(temCotacao); if (!pp) return null; var r = sorteia(['Entendi' + voc() + '. ', 'Certo' + voc() + '. ', 'Tranquilo. ']) + pp; est.ultima = r; return r; }
    return null;
  }
  function depois(resposta, texto, ligacao, temCotacao) {
    if (resposta) est.ultima = String(resposta);
    if (!ligacao || !resposta) return resposta;
    var r = String(resposta).trim();
    if (/\?\s*$/.test(r)) return r;
    var abre = sorteia(['', '', 'Boa pergunta' + voc() + '! ', 'Claro, te explico. ', 'Entendi. ', 'Vamos lá. ']);
    return abre + r + ' ' + proximaPergunta(temCotacao);
  }
  function silencio(n) {
    return n >= 3 ? 'Você ainda está aí' + voc() + '? Fica à vontade, sem pressa. Quando quiser, é só falar. Se preferir, toque em encerrar.' : '';
  }

  function acao() { var a = est.acao; est.acao = ''; return a ? { tipo: a, planos: est.recomendados.slice(), indicado: est.indicado } : null; }
  global.Conversa = { corrige: function (t) { return corrigeFala(corrigeDigitacao(norm(limpa(t)))); }, _achar: function (q) { return acharHospitais(norm(q)); }, limpa: limpa, gancho: function () { return gancho; }, acao: acao, configurar: configurar, saudacao: saudacao, antes: antes, depois: depois, fallback: fallback, silencio: silencio, reiniciar: reiniciar, estado: function () { return est; } };
})(typeof window !== 'undefined' ? window : this);
