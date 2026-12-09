/* conversa.js — jeito humano de conversar do assistente (sem custo, roda no navegador).
   Cumprimenta, pergunta como a pessoa está, entende o que ela precisa (exame, consulta,
   cirurgia, parto, terapia, preço) e sempre devolve uma pergunta para continuar a conversa. */
(function (global) {
  'use strict';
  function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim(); }
  function sorteia(l) { return l[Math.floor(Math.random() * l.length)]; }

  function novo() { return { nome: '', paraQuem: '', temPlano: null, cnpj: null, necessidade: '', hosp: '', hospPend: null, ct: '', atualOp: '', atualValor: 0, tel: '', leadEnviado: false, idadeAvisada: false, perguntouValor: false, contatoOferecido: false, opFoco: '', esperando: '', perguntas: 0, recomendados: [], indicado: '', acao: '', pdfOferecido: false }; }
  var est = novo();
  function reiniciar() { est = novo(); }
  // ganchos do cotador (index.html): preencher as idades/modo/hospital e ler a cotação
  var gancho = null;
  function configurar(g) { gancho = g; }
  function bonito(n) { return String(n).replace(/^H\.? e Mat\.?\s*/i, 'Hospital e Maternidade ').replace(/^H\s+/, 'Hospital ').replace(/^Hosp\.?\s+/i, 'Hospital ').replace(/^H\.\s*/i, 'Hospital ').replace(/^CM\s+/i, 'Centro Médico ').replace(/\s+-\s+/g, ', '); }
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
    'Hapvida': { quem: 'a Hapvida', itens: ['rede própria, com hospitais e clínicas da própria operadora', 'um dos menores preços do mercado', 'na pessoa física, o dental Premium sai grátis quando contratado junto'], resumo: 'é a opção mais em conta, com rede própria' },
    'São Cristóvão Saúde': { quem: 'a São Cristóvão', itens: ['hospital próprio na Mooca', 'teleconsulta de pronto-socorro', 'aplicativo completo', 'desconto em medicamentos'], resumo: 'é forte na Zona Leste, com hospital próprio' },
    'Transmontano Saúde': { quem: 'a Transmontano', itens: ['pronto atendimento digital 24 horas, para adulto e criança', 'telemedicina agendada pelo aplicativo', 'Clube de Vantagens e desconto em farmácias', 'desconto na faculdade do grupo'], resumo: 'tem preço acessível e bons serviços digitais' },
    'MedSênior': { quem: 'a MedSênior', itens: ['enfermeiro gestor do cuidado, com acompanhamento por vídeo', 'pronto atendimento virtual 24 horas', 'coleta de exames em casa', 'seguro viagem nacional grátis', 'oficinas de bem-estar e Clube de Vantagens'], resumo: 'é especializada em quem tem mais idade' },
    'Prevent Sênior': { quem: 'a Prevent Sênior', itens: ['espaços pensados para quem tem mais idade', 'programas de prevenção, como rastreio de mama, pulmão e coração', 'coleta de exames em casa', 'teleconsulta com especialistas'], resumo: 'é especializada no público sênior' },
    'São Miguel Saúde': { quem: 'a São Miguel', itens: ['preço baixo', 'rede concentrada na Zona Leste e em Guarulhos'], resumo: 'é uma boa opção econômica para quem mora na Zona Leste' }
  };
  var APELIDO = [[/alice/, 'Alice'], [/amil/, 'Amil'], [/bradesco/, 'Bradesco Saúde'], [/sul ?america/, 'SulAmérica Saúde'], [/porto/, 'Porto Saúde'], [/hapvida|notre ?dame/, 'Hapvida'], [/sao cristovao/, 'São Cristóvão Saúde'], [/tr[ae]n?smontano/, 'Transmontano Saúde'], [/med ?senior/, 'MedSênior'], [/prevent/, 'Prevent Sênior'], [/sao miguel(?! paulista)/, 'São Miguel Saúde']];
  // benefícios das fichas do Helper (fichas.js), resumidos para a fala
  function beneficiosHelper(op, n) {
    var F = global.FICHAS && global.FICHAS[op]; if (!F || !F.beneficios || !F.beneficios.length) return null;
    var vistos = {};
    return F.beneficios.map(function (b) {
      b = b.replace(/\s*\((Disponível|disponível)[^)]*\)/g, '').split(/(?<!\d)[.;](?!\d)/)[0].replace(/\s*(,? ?conforme|,? ?sujeit|,? ?mediante|,? ?nos limites|,? ?de acordo).*$/i, '').replace(/\s*:\s*/, ': ').trim();
      return b.length > 110 ? b.slice(0, 110).replace(/\s+\S*$/, '') : b;
    }).filter(function (b) { var k = norm(b).split(' ').slice(0, 2).join(' '); if (!b || vistos[k]) return false; vistos[k] = 1; return true; }).slice(0, n || 5);
  }
  function operadoraCitada(q) { for (var i = 0; i < APELIDO.length; i++) if (APELIDO[i][0].test(q)) return APELIDO[i][1]; return null; }
  function lista(arr) { return arr.length <= 1 ? arr.join('') : arr.slice(0, -1).join(', ') + ' e ' + arr[arr.length - 1]; }
  function periodo() { var h = new Date().getHours(); return h < 12 ? 'bom dia' : h < 18 ? 'boa tarde' : 'boa noite'; }
  function quarto(p) { return /apart/i.test(p.acomodacao || p.subLabel || '') ? 'apartamento' : 'enfermaria'; }
  function nRede(p) { return p.rede ? p.rede.length : 0; }
  function curtoNome(p) { return String(p.nome).replace(/\s*\((Enfermaria|Apartamento)\)\s*/i, '').trim(); }
  function linhaPlano(p) { return curtoNome(p) + ', ' + reais(p.total) + ' por mês, ' + (nRede(p) ? 'com ' + nRede(p) + ' hospitais e unidades' : 'rede a confirmar') + ', quarto ' + quarto(p) + (p.copart && p.copart !== 'sem' && !/sem/i.test(String(p.copart)) ? ', com coparticipação' : ''); }
  function hospitaisDe(p) { return (p.rede || []).map(function (x) { return x.name; }).filter(function (n) { return /^(h\b|h\.|hosp|hospital)/i.test(n) || /hospital|maternidade|einstein|sirio|s[ií]rio|oswaldo|samaritano|nove de julho|s[aã]o luiz|s[aã]o camilo|santa catarina|alem[aã]o|leforte|vila nova star/i.test(n); }); }
  function ganha(maior, menor) { var base = {}; (menor.rede || []).forEach(function (x) { base[x.name] = 1; }); return hospitaisDe(maior).filter(function (n) { return !base[n]; }).map(bonito).map(function (n) { return n.replace(/\s*\([^()]*\)\s*$/, ''); }).filter(function (n, i, a) { return a.indexOf(n) === i; }); }

  // Escolhe até 3 opções (mais em conta, equilíbrio, mais completa) e diz qual indica e por quê.
  function opcoes(ps, contexto) {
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
      var r = i === 0 ? 'A mais em conta' : (nRede(p) === maxRede && nRede(p) > nRede(esc[0]) ? 'A de rede maior' : (i === esc.length - 1 ? 'A mais completa' : 'Outra boa opção'));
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
      return 'Super entendo' + voc() + ', plano de saúde pesa no bolso mesmo, até a gente ver o custo de um único dia de internação particular. Dá para deixar mais leve de três jeitos: um plano com coparticipação, que baixa bastante a mensalidade; um plano regional; ou, se você tiver CNPJ ou MEI, contratar pela empresa, que pode sair até 40% mais barato.' + (barato ? ' Aqui, a opção mais em conta está em ' + reais(barato.total) + ' por mês.' : '') + ' Quanto ficaria confortável pagar por mês?' + (est.esperando = 'orcamento', est.orcPend = true, '');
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
    if (/me liga (mais tarde|depois)|liga depois|agora nao posso|sem tempo|correria/.test(q))
      return 'Sem problema' + voc() + ', não quero atrapalhar sua rotina. Me deixa seu nome e WhatsApp que o Rhuann te chama no melhor horário. Qual é o seu nome?' + (est.contatoOferecido = true, est.esperando = est.nome ? 'tel' : 'nome', '');
    if (/pesquisando|so (pesquisando|olhando|cotando)|estou cotando|vou pesquisar/.test(q))
      return 'Faz todo sentido pesquisar' + voc() + ', é o melhor jeito de não errar. O que você quer comparar com mais calma: os hospitais ou a faixa de preço? Eu já te adianto as opções.';
    if (/esperar (virar )?o ano|virada do ano|ano que vem|janeiro|depois do ano novo/.test(q))
      return 'Faz sentido pensar na virada do ano' + voc() + '. Só um detalhe: as tabelas costumam ser reajustadas, e quem contrata antes garante o preço atual e já começa a contar a carência. Quer que eu deixe as opções prontas para você?';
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
    if (/^nao quero( contratar| plano)?\b|nao tenho interesse|nao me interessa/.test(q))
      return 'Sem problemas' + voc() + ', respeito total a sua decisão. Só por curiosidade, o que mais pesou: o valor, a rede de hospitais ou o momento?' + (est.esperando = 'pesou', '');
    return null;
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
    if (gancho && est.paraQuem && est.paraQuem !== 'empresa' && est.cnpj === null && !temCotacao) { est.esperando = 'cnpj'; return 'Você tem CNPJ ou MEI? Pergunto porque com CNPJ o plano costuma sair bem mais barato.'; }
    if (gancho && !temCotacao) { est.esperando = 'idades'; return est.paraQuem === 'voce' ? 'Qual a sua idade? Com isso eu já faço a cotação aqui pra você.' : 'Me fala a idade de cada pessoa que vai entrar no plano, que eu já faço a cotação aqui mesmo.'; }
    if (!temCotacao) return 'Se quiser, digita as idades lá no cotador que eu te passo os valores.';
    if (gancho && !est.hosp && !est.hospPend) { est.esperando = 'hosp'; return 'Tem algum hospital que você faz questão de ter no plano?'; }
    if (est.temPlano === null && !est.perguntouPlano) { est.perguntouPlano = true; est.esperando = 'templano'; return 'Você já tem algum plano hoje? Se tiver, dá para aproveitar a carência que você já cumpriu.'; }
    if (est.temPlano === true && !est.atualValor && est.esperando !== 'valoratual' && !est.perguntouValor) { est.perguntouValor = true; est.esperando = 'valoratual'; return 'E quanto você paga hoje no seu plano, por mês? Assim eu te digo quanto dá para economizar.'; }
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
    var limpa = q.replace(/(\d+)\s*(funcionarios|colaboradores|vidas|pessoas|reais|mil|meses|dias|km|filhos?|socios?)/g, ' ').replace(/\b(somos|sao|seriam|em)\s+\d{1,3}\b\s*:?/g, ' ').replace(/\b\d{1,3}\s*:/g, ' ');
    var nums = (limpa.match(/\b\d{1,3}\b/g) || []).map(Number).filter(function (n) { return n <= 105; });
    var mult = limpa.match(/\b(\d{1,2})\s*x\s*(\d{1,3})\b/);
    if (mult) return Array(Math.min(+mult[1], 300)).fill(+mult[2]);
    if (!nums.length) return null;
    if (est.esperando === 'idades' || /\banos?\b|idade|tenho \d|somos|tem \d/.test(q)) return nums;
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
    var com = c.todos.filter(function (p) { return p.rede && (M.redeTem(p.rede, termo) || []).length; }).sort(function (a, b) { return a.total - b.total; });
    return com;
  }
  function acharHospital(q) {
    var M = global.Motor || global.M, DB = typeof HOSPITAL_DB !== 'undefined' ? HOSPITAL_DB : global.HOSPITAL_DB; if (!M || !DB) return null;
    var termo = q.replace(/\b(o|a|os|as|do|da|dos|das|de|no|na|nos|nas|em|hospital|hospitais|sim|tem|tenha|quero|queria|que|eu|uso|prefiro|gosto|gostaria|seria|plano|planos|com|e|um|uma|perto|casa|minha|meu|estou|to|preciso|precisando|procuro|procurando|atenda|atende|atendam|atendem|qual|quais|onde|ele|ela|isso|pra|para|mim|nao|abro|mao|faco|questao|ter|bom|boa|melhor|rede|vai|vou|minhas|meus|filho|filha|esposa|marido|mae|pai|familia|sempre|la|aqui|ai|tipo|ne|so|tambem|mais|muito|perto)\b/g, ' ').replace(/\s+/g, ' ').trim();
    if (!termo || termo.length < 3 || termo.split(' ').length > 4) return null;
    var c = Object.keys(DB).map(function (k) { return DB[k]; }).filter(function (h) { return (M.redeTem([{ name: h.display }], termo) || []).length; });
    var sec = function (h) { return /^(cm|ca|centro|espaco|clinica|unidade|ambulat|lab)\b/.test(M.norm(h.display)) ? 1 : 0; };
    c.sort(function (a, b) { return sec(a) - sec(b) || b.entries.length - a.entries.length; });
    if (!c[0]) return null;
    var ops = []; c.forEach(function (h) { h.entries.forEach(function (e) { if (ops.indexOf(e.operatorLabel) === -1) ops.push(e.operatorLabel); }); });
    return { termo: termo, nome: c[0].display.replace(/\s*\([^()]*\)\s*$/, ''), ops: ops };
  }
  function falarHospital(c, h) {
    var com = comHospital(c, h.termo);
    if (!com || !com.length) return null;
    var ops = []; com.forEach(function (p) { if (ops.indexOf(p.opLabel) === -1) ops.push(p.opLabel); });
    gancho.preencher({ hosp: h.nome });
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
    var m = q.match(/(?:meu nome e|me chamo|aqui e o|aqui e a|sou o|sou a)\s+([a-z]{3,15})/);
    if (m && !/corretor|dono|cliente|mae|pai|gerente|medico|medica/.test(m[1])) est.nome = m[1].charAt(0).toUpperCase() + m[1].slice(1);
    if (/empresa|funcionari|cnpj|socio|\bmei\b|colaborador/.test(q) && !/nao (tenho|sou|tem)( um| uma)? (cnpj|mei|empresa)|sem cnpj/.test(q) && est.esperando !== 'cnpj') est.paraQuem = 'empresa';
    else if (/familia|esposa|marido|filh|mae|pai|minha mulher|meu marido|casal|nos dois|bebe/.test(q)) est.paraQuem = est.paraQuem || 'familia';
    else if (/so pra mim|so para mim|para mim|pra mim|individual|sozinh/.test(q)) est.paraQuem = est.paraQuem || 'voce';
    if (!/nao (tenho|sou|e) (um |uma )?mei|nao sou mei/.test(q) && /\bmei\b|microempreendedor/.test(q)) est.ct = 'mei';
    else if (/\bltda\b|\bme\b|\bepp\b|eireli|sociedade|\bslu\b|limitada|simples nacional/.test(q)) est.ct = 'ltda';
    if (/nao (tenho|sou|tem)( um| uma)? (cnpj|mei|empresa)|sem cnpj|nao sou mei/.test(q)) est.cnpj = false;
    else if (/\b(tenho|sou) (cnpj|mei|empresa)|\bsou mei\b|tenho um mei|tenho cnpj/.test(q)) est.cnpj = true;
    if (est.esperando === 'cnpj' && est.cnpj === null) { if (/^(sim|tenho|uhum|claro|tenho sim)\b/.test(q)) est.cnpj = true; else if (/^(nao|nem|infelizmente)\b/.test(q)) est.cnpj = false; }
    if (est.esperando === 'templano' && est.temPlano === null) { if (/^(sim|tenho|uhum)\b/.test(q)) est.temPlano = true; else if (/^(nao|nunca)\b/.test(q)) est.temPlano = false; }
    var opAtual = /(tenho|uso|sou da|sou do|estou na|estou no|meu plano e|plano atual e|pago)( a| o| um| uma| plano( da| do)?)? (amil|bradesco|sul ?america|hapvida|notre ?dame|alice|porto|unimed|prevent|sao cristovao|transmontano|sao miguel|medsenior|golden cross|care plus|omint|seguros unimed|intermedica)/.exec(q);
    if (opAtual) { est.atualOp = opAtual[4].replace(/\b\w/g, function (l) { return l.toUpperCase(); }); est.temPlano = true; }
    var valor = valorDaFala(q);
    if (valor && (est.esperando === 'valoratual' || /pago|pagando|mensalidade|por mes|custa hoje|to pagando|estou pagando/.test(q))) { est.atualValor = valor; est.temPlano = true; }
    var tel = (q.replace(/\D/g, '').match(/(?:55)?(\d{2}9?\d{8})$/) || [])[1];
    if (tel && (est.esperando === 'tel' || /whats|zap|numero|telefone|celular|meu contato/.test(q))) est.tel = tel;
    if (/nao tenho (nenhum |um )?plano|nunca tive|primeiro plano|sem plano|nao tenho nenhum/.test(q)) est.temPlano = false;
    else if (/(ja )?tenho (um |o )?plano|tenho a (amil|bradesco|sulamerica|hapvida|unimed|porto)|meu plano atual|estou no plano|sou cliente/.test(q)) est.temPlano = true;
  }

  // Respostas que não precisam da base de regras: cumprimento, sentimentos, necessidades, despedida.
  function antes(texto, temCotacao) {
    var q = norm(texto); est.perguntas++;
    var despedida = /^(nao,? )?(era so isso|so isso|e so isso|nada mais|tchau|ate mais|ate logo|pode desligar|encerra|nao obrigad|nao,? obrigad)/.test(q);
    if (despedida && gancho && est.esperando !== 'pdf') {
      if (cotacao() && !est.pdfOferecido) { est.esperando = 'pdf'; est.pdfOferecido = true; return 'Antes de você ir' + voc() + ': quer que eu gere um PDF com as opções que conversamos, para você baixar?'; }
      est.acao = 'encerrar'; return 'Agradeço a sua atenção' + voc() + ', ' + periodo() + '! Qualquer coisa, é só chamar o Rhuann no WhatsApp. Até mais!';
    }
    var antesNome = est.nome, antesPara = est.paraQuem, antesTem = est.temPlano, antesCnpj = est.cnpj, antesCt = est.ct, antesValor = est.atualValor;
    aprende(q);
    if (est.ct) est.cnpj = true;
    var aprendeu = est.nome !== antesNome || est.paraQuem !== antesPara || est.temPlano !== antesTem || est.cnpj !== antesCnpj || est.ct !== antesCt;
    var assunto = /carencia|copart|reembolso|preco|valor|quanto|hospital|rede|exame|consulta|cirurgia|terapia|parto|gravid|dentista|odonto|cancel|document|dependente|operadora|amil|bradesco|sulamerica|hapvida|porto|alice|prevent|medsenior|\?/.test(q);
    if (!q) return null;
    if (/\b(192|193|samu|infarto|avc|desmai|nao consigo respirar|falta de ar forte|sangrando muito|pensando em me matar|quero morrer|me machucar)\b/.test(q))
      return 'Isso é sério e eu quero que você fique bem. Se for uma emergência, ligue agora para o SAMU no 192 ou vá ao pronto-socorro mais perto. Se estiver pensando em se machucar, ligue 188, do CVV, a qualquer hora. Depois, com calma, eu te ajudo com o plano.';
    var curto = q.split(' ').length <= 6;
    if (est.esperando !== 'nome' && est.esperando !== 'tel') { var ob = objecao(q, temCotacao); if (ob) return ob; }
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
      if (/pdf|baix|imprim/.test(q)) { est.esperando = ''; est.acao = 'pdf'; return 'Perfeito' + voc() + '! Estou abrindo o PDF com as opções. Na janela que abrir, escolha "Salvar como PDF". Boa conversa com a família!'; }
      if (/whats|zap|mensagem|rhuann/.test(q)) { est.contatoOferecido = true; est.esperando = est.nome ? 'tel' : 'nome'; return est.nome ? 'Combinado! Qual o seu WhatsApp com DDD?' : 'Combinado! Qual é o seu nome?'; }
    }
    var poucas = q.split(' ').length <= 5;
    var sim = poucas && (/^(sim|pode|claro|isso|ok|uhum|beleza|manda|gera|baixar|pode ser|por favor|com certeza|bora|vamos|perfeito|otimo|show)\b/.test(q) || /^quero( sim)?$|pdf/.test(q));
    var nao = poucas && /^(nao|nada|so isso|era so isso|tchau|obrigad|valeu|agora nao|depois|nao precisa|dispenso)\b/.test(q);
    // valor do plano atual
    if (est.esperando === 'valoratual') {
      est.esperando = '';
      if (est.atualValor) { var ce = cotacao(); return (ce ? 'Anotado' + voc() + '.' + falarEconomia(ce) : 'Anotado' + voc() + ', você paga ' + reais(est.atualValor) + '. Quando eu cotar, te mostro quanto dá para economizar.') + ' ' + proximaPergunta(!!ce); }
      if (nao) return 'Sem problema' + voc() + '. ' + proximaPergunta(!!cotacao());
    }
    // contato pelo WhatsApp: nome e número falados na ligação
    if (est.esperando === 'contato') {
      if (sim && !nao) { est.esperando = est.nome ? 'tel' : 'nome'; return est.nome ? 'Perfeito, ' + est.nome + '! Qual o seu WhatsApp com DDD?' : 'Perfeito! Qual o seu nome?'; }
      if (nao) { est.esperando = ''; est.leadEnviado = true; return 'Tudo bem' + voc() + ', sem problema. ' + proximaPergunta(true); }
    }
    if (est.esperando === 'nome' && !est.nome) {
      var nm = texto.replace(/^(meu nome (é|e)|me chamo|sou (o|a)|é|e)\s+/i, '').trim().split(/\s+/).slice(0, 2).join(' ').replace(/[^A-Za-zÀ-ú ]/g, '');
      if (nm.length >= 2) { est.nome = nm.charAt(0).toUpperCase() + nm.slice(1); est.esperando = 'tel'; return 'Prazer, ' + est.nome + '! E qual o seu WhatsApp com DDD?'; }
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
      if (sim && !/^nao/.test(q)) { est.acao = 'pdf'; return 'Perfeito' + voc() + '! Estou abrindo o PDF com a comparação dessas opções. Na janela que abrir, escolha "Salvar como PDF". Agradeço muito a sua atenção, tenha uma ' + periodo().replace('bom dia', 'ótimo dia').replace('boa ', 'ótima ') + '! E qualquer dúvida, o Rhuann te atende no WhatsApp.'; }
      est.acao = 'encerrar'; return 'Tudo bem' + voc() + '! Agradeço a sua atenção, ' + periodo() + '! Se precisar, é só chamar o Rhuann no WhatsApp. Até mais!';
    }
    if (gancho && curto && /^(tchau|ate mais|ate logo|so isso|era so isso|nada mais|pode desligar|encerra)/.test(q)) {
      if (cotacao() && !est.pdfOferecido) { est.esperando = 'pdf'; est.pdfOferecido = true; return 'Antes de você ir' + voc() + ': quer que eu gere um PDF com as opções para você baixar?'; }
      est.acao = 'encerrar'; return 'Agradeço a sua atenção' + voc() + ', ' + periodo() + '! Qualquer coisa, estou por aqui. Até mais!';
    }
    if (/(diferenca|muda|mais caro|mais barato|vale).*(mei|ltda)|(mei|ltda).*(diferenca|muda|mais caro|mais barato|compensa)|mei paga|mei e mais/.test(q)) {
      var cm = gancho && cotacao() ? comparaMei() : '';
      return 'Boa pergunta' + voc() + '. O MEI pode contratar plano empresarial, mas algumas operadoras usam uma tabela própria para MEI, um pouco mais cara que a de LTDA, ME ou EPP, e quase todas pedem pelo menos 6 meses de CNPJ aberto.' + (cm || ' Pelas tabelas de hoje, Amil, Porto e SulAmérica cobram mais no MEI, e Alice, Hapvida, São Cristóvão e São Miguel cobram o mesmo.') + ' Mesmo assim, o MEI costuma sair mais barato que um plano de pessoa física. ' + proximaPergunta(!!(gancho && cotacao()));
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
          var hp = est.hospPend; est.hospPend = null; est.hosp = hp.nome;
          var r1 = falarHospital(c1, hp) || semHospital(c1, hp);
          return 'Pronto' + voc() + ', fiz a cotação. ' + r1 + avisoIdade() + falarEconomia(c1) + ' ' + proximaPergunta(true);
        }
        var foco = '';
        if (est.opFoco && est.opFoco !== '-') {
          var dela1 = c1.todos.filter(function (p) { return p.opLabel === est.opFoco; });
          foco = dela1.length ? ' ' + opcoes(dela1, 'Na ' + est.opFoco + ', que você pediu, separei ' + Math.min(3, dela1.length) + (dela1.length === 1 ? ' opção' : ' opções')) :
            ' A ' + est.opFoco + ' não apareceu para ' + (ids.length === 1 ? 'uma pessoa só' : 'esse grupo') + (est.ct === 'mei' ? ' no MEI' : '') + ', porque ela tem regras de número mínimo de pessoas e de tipo de empresa. O Rhuann pode ver uma alternativa com ela.';
        }
        return resumoCotacao(c1) + foco + (est.ct === 'mei' && modo === 'pme' ? comparaMei() : '') + avisoIdade() + falarEconomia(c1) + ' ' + proximaPergunta(true);
      }
      // diferença entre níveis de plano
      var opq = operadoraCitada(q) || (/(dela|dessa|desse|deles|os planos|o plano|bronze|prata|ouro|platinum|diamante|black|exclusivo)/.test(q) && est.opFoco && est.opFoco !== '-' ? est.opFoco : null);
      if (c0 && opq && /diferen|compar|versus|\bvs\b|melhor que|bronze.*prata|prata.*ouro/.test(q)) { var dn = diferencaNiveis(opq, q, c0); if (dn) return dn + ' ' + proximaPergunta(true); }
      // benefícios específicos: telemedicina, reembolso, viagem, desconto em farmácia...
      if (opq && /beneficio|telemedicina|farmacia|viagem|reembolso|app|aplicativo|o que mais|servico|desconto|vacina|check.?up|psicolog/.test(q) && !/quanto|carencia/.test(q)) {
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
      if (c0 && /quanto|valor|preco|fica|custa|sai|e a |e na |e o /.test(q)) {
        var op = null; c0.todos.forEach(function (p) { var n = norm(p.opLabel || '').split(' ')[0]; if (!op && n.length > 2 && q.indexOf(n) !== -1) op = p.opLabel; });
        var citada = operadoraCitada(q);
        if (!op && citada && est.hosp && est.hosp !== '-') { est.esperando = 'tirarfiltro'; return 'Com o ' + bonito(est.hosp) + ' na rede, a ' + citada + ' não aparece nas opções. Quer que eu tire o filtro do hospital para te passar os valores dela?'; }
        if (!op && citada) { est.esperando = 'opcoes'; return 'A ' + citada + ' não aparece nas opções para ' + (est.cnpj === false ? 'pessoa física' : 'essas idades') + ' que eu tenho aqui.' + (est.cnpj === false ? ' Ela tem planos pelo CNPJ, então se você tiver ou abrir um MEI, dá para cotar.' : '') + ' Quer que eu te fale das opções que apareceram?'; }
        if (op) { est.opFoco = op; var dela = c0.todos.filter(function (p) { return p.opLabel === op; }); return opcoes(dela, 'Na ' + op + ', separei ' + Math.min(3, dela.length) + (dela.length === 1 ? ' opção' : ' opções')) + ' Quer saber os diferenciais da ' + op + '?' + (est.esperando = 'opfoco', ''); }
      }
      // hospital citado (com ou sem cotação)
      var pistaHosp = est.esperando === 'hosp' || /hospital|maternidade|atend|rede|tem o |tem a |einstein|sirio|oswaldo|samaritano|sao luiz|sao camilo|santa catarina|nove de julho|alemao|leforte|vila nova|santa joana|pro matre|beneficencia|bp |sabara|hcor/.test(q);
      if (est.esperando === 'hosp' && /^(nao|nenhum|tanto faz|qualquer|sem preferencia|nao tenho)/.test(q)) { est.hosp = '-'; est.esperando = ''; return (c0 ? opcoes(c0.todos, 'Tranquilo' + voc() + '. Então separei as melhores opções') : 'Tranquilo' + voc() + '.') + ' ' + proximaPergunta(true); }
      if (pistaHosp) {
        var h = acharHospital(q);
        if (h) {
          est.esperando = '';
          if (!c0) { est.hospPend = h; return 'Ótimo' + voc() + ', o ' + bonito(h.nome) + ' é um excelente hospital. Ele aparece na rede da ' + lista(h.ops.slice(0, 4)) + '. Para eu te mostrar quais planos atendem ele e quanto fica, ' + (est.paraQuem ? '' : 'me diz se é para você, para a família ou para a empresa, e ') + 'me fala a idade de cada pessoa.' + (est.esperando = 'idades', ''); }
          est.hosp = h.nome;
          var rh = falarHospital(c0, h);
          return (rh || semHospital(c0, h)) + ' ' + proximaPergunta(true);
        }
      }
      if (c0 && est.esperando === 'opcoes' && sim) { est.esperando = ''; return opcoes(c0.todos) + ' ' + proximaPergunta(true); }
      if (est.esperando === 'tirarfiltro' && sim) {
        est.esperando = ''; est.hosp = '-'; gancho.preencher({ hosp: '' });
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
    if (/nao (to|estou) bem|to mal|estou mal|to doente|estou doente|com dor|sentindo dor|preocupad|ansios|to triste|estou triste|dificil/.test(q))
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
    if (aprendeu && !assunto) {
      var ack = est.nome !== antesNome && !antesNome ? 'Prazer, ' + est.nome + '! ' :
        est.cnpj === false && antesCnpj !== false ? 'Sem problema' + voc() + ', tem ótimas opções para pessoa física também. ' :
        est.ct === 'mei' && antesCt !== 'mei' ? 'Ótimo' + voc() + ', com MEI dá para fazer plano empresarial. Só um detalhe: para MEI algumas operadoras têm uma tabela própria, um pouco mais cara que a de uma LTDA, e a maioria pede pelo menos 6 meses de CNPJ aberto. Quando eu cotar, já te mostro a diferença. ' :
        est.ct === 'ltda' && antesCt !== 'ltda' ? 'Perfeito' + voc() + ', com LTDA, ME ou EPP você pega a tabela empresarial normal, que costuma ser a mais em conta. ' :
        est.cnpj === true && antesCnpj !== true ? 'Ótimo' + voc() + ', então dá para fazer pelo CNPJ, que sai mais em conta. ' :
        est.temPlano === false && antesTem !== false ? 'Entendi' + voc() + ', então vai ser o seu primeiro plano. Pode deixar que eu te explico tudo com calma. ' :
        est.temPlano === true && antesTem !== true ? 'Ótimo' + voc() + '. Quem já tem plano pode trocar aproveitando as carências que já cumpriu, a famosa portabilidade. ' :
        est.paraQuem === 'empresa' ? 'Legal' + voc() + ', plano pela empresa costuma sair bem mais em conta. ' :
        est.paraQuem === 'familia' ? 'Que bom cuidar da família' + voc() + '. ' : 'Perfeito' + voc() + '. ';
      return ack + proximaPergunta(temCotacao);
    }
    if (curto && /^(nao|nada|nenhum|nem)\b/.test(q)) return 'Tudo bem' + voc() + '! Se surgir qualquer dúvida, é só me falar. ' + (gancho && cotacao() ? '' : proximaPergunta(temCotacao));
    if (/(quanto custa|quanto fica|quanto e|preco|valor|mais barato|caro)/.test(q) && !temCotacao)
      return 'Te ajudo com os valores' + voc() + '! O preço muda conforme a idade de cada pessoa. Me fala quantas pessoas vão entrar e as idades, ou digita lá em cima no cotador, que eu te mostro as opções do mais barato ao mais completo.';
    return null;
  }

  // Deixa a resposta da base com cara de conversa: reconhece a pergunta e devolve outra.
  function depois(resposta, texto, ligacao, temCotacao) {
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
  global.Conversa = { gancho: function () { return gancho; }, acao: acao, configurar: configurar, saudacao: saudacao, antes: antes, depois: depois, silencio: silencio, reiniciar: reiniciar, estado: function () { return est; } };
})(typeof window !== 'undefined' ? window : this);
