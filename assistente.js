/* Assistente de dúvidas compartilhado (cotador e proposta).
   Responde com a IA quando ela está ligada; sem IA, usa as respostas prontas abaixo. */
(function(global){
  'use strict';
  var M = global.Motor;
  /* ---------- hospitais por operadora e por região ---------- */
  var ZONAS = {
    'Centro': ['bela vista','b vista','centro','se','liberdade','consolacao','santa cecilia','vila buarque','higienopolis','cambuci','aclimacao','bras','caninde','republica'],
    'Zona Sul': ['brooklin paulista','brooklin','campo belo','cantinho do ceu','capao redondo','chacara santo antonio','ibirapuera','indianopolis','moema','ipiranga','jardim leonor','jardim umuarama','paraiso','shopping paulista','santo amaro','saude','vila da saude','vila clementino','vila congonhas','vila mariana','vila nova conceicao','vila parque jabaquara','jabaquara','jardim das acacias','jardim campo grande','vila firmiano pinto','vila monumento','morumbi','campo limpo','interlagos','socorro'],
    'Zona Oeste': ['butanta','cerqueira cesar','jardim america','jardim paulista','lapa','perdizes','pinheiros','sumarezinho','vila pompeia','pompeia','vila romana','agua branca','vila jaguara','vila progredior','cidade jardim','real parque','itaim bibi','vila olimpia','barra funda'],
    'Zona Norte': ['carandiru','jardim sao paulo','parada inglesa','parque novo mundo','santana','tucuruvi','vila maria alta','vila maria','agua fria','jardim jaragua','jardim jaragua, sao domingos','sao domingos','pirituba','casa verde','freguesia do o','limao'],
    'Zona Leste': ['alto da mooca','analia franco','belenzinho','ermelino matarazzo','itaquera','mooca','penha de franca','penha','quarta parada','sao mateus','sao miguel paulista','tatuape','vila alpina','vila campanela','vila formosa','vila gomes cardim','vila matilde','vila prudente','vila regente feijo','cidade nitro operaria','colonia zona leste','jardim helena','jardim belem','jardim pedro jose nunes','jardim santa terezinha','jardim santa terezinha, zona leste','vila iolanda/lajeado','vila carmosina','guaianases','itaim paulista','aricanduva'],
    'ABC': ['santo andre','sao bernardo do campo','sao bernardo','sao caetano do sul','sao caetano','diadema','maua','ribeirao pires'],
    'Grande SP': ['aruja','barueri','cabreuva','caieiras','cajamar','carapicuiba','cotia','ferraz de vasconcelos','franco da rocha','guararema','guarulhos','itapecerica da serra','itapevi','itaquaquecetuba','itupeva','jandira','osasco','suzano','taboao da serra','mogi das cruzes','santa isabel']
  };
  var ZONA_DE = {}; Object.keys(ZONAS).forEach(function(z){ ZONAS[z].forEach(function(b){ ZONA_DE[M.norm(b)] = z; }); });
  var OPS = [['Alice',/\balice\b/],['Hapvida',/hapvida|notredame|intermedica|gndi/],['SulAmérica Saúde',/sul ?america/],['MedSênior',/med ?senior/],['Amil',/\bamil\b/],['Bradesco Saúde',/bradesco/],['Porto Saúde',/\bporto\b/],['MedTour Saúde',/med ?tour/],['Transmontano Saúde',/transmontano/],['Prevent Sênior',/prevent/],['São Miguel Saúde',/sao miguel saude/],['São Cristóvão Saúde',/sao cristovao/]];
  var SIGLAS = { H:'internação', PS:'pronto-socorro', PA:'pronto-atendimento', M:'maternidade', AMB:'ambulatório', LAB:'laboratório' };

  function localDe(nome){
    var m = nome.match(/\(([^()]+)\)\s*$/), l = m ? m[1] : (nome.indexOf(' - ') !== -1 ? nome.split(' - ').pop() : '');
    return M.norm(l);
  }
  function abrev(t){ return (' ' + t + ' ').replace(/ vl /g,' vila ').replace(/ sto /g,' santo ').replace(/ sta /g,' santa ').replace(/ jd /g,' jardim ').replace(/ pq /g,' parque ').replace(/ s /g,' sao ').trim(); }
  function zonaDe(nome){
    var l = abrev(localDe(nome));
    if(l && ZONA_DE[l]) return ZONA_DE[l];
    var partes = nome.split(' - ').map(function(x){ return abrev(M.norm(x)); });
    for(var i = partes.length - 1; i > 0; i--) if(ZONA_DE[partes[i]]) return ZONA_DE[partes[i]];
    var n = ' ' + abrev(M.norm(nome)) + ' ', achou = null;
    Object.keys(ZONA_DE).forEach(function(b){ if(!achou && b.length > 4 && n.indexOf(' ' + b + ' ') !== -1) achou = ZONA_DE[b]; });
    return achou;
  }
  function siglasTxt(s){
    if(!s) return '';
    var t = String(s).split(',').map(function(x){ var k = x.replace(/[¹²³\s]/g,''); return SIGLAS[k] ? SIGLAS[k] + (/[¹²³]/.test(x) ? ' (com restrições)' : '') : ''; }).filter(Boolean);
    return t.length ? ' — ' + t.join(', ') : '';
  }

  function q0(t){ return M.norm(t); }
  function hospitaisPorRegiao(q, c){
    var op = null; OPS.forEach(function(o){ if(!op && o[1].test(q)) op = o[0]; });
    var zona = null;
    var mz = q.match(/zona (sul|norte|leste|oeste)/); if(mz) zona = 'Zona ' + mz[1].charAt(0).toUpperCase() + mz[1].slice(1);
    else if(/\bcentro\b|regiao central/.test(q)) zona = 'Centro';
    else if(/\babc\b/.test(q)) zona = 'ABC';
    else if(/grande (sp|sao paulo)/.test(q)) zona = 'Grande SP';
    var bairro = null;
    if(!zona){ Object.keys(ZONA_DE).sort(function(a,b){ return b.length - a.length; }).forEach(function(b){ if(!bairro && b.length > 3 && b !== 'centro' && b !== 'se' && (' ' + q + ' ').indexOf(' ' + b + ' ') !== -1) bairro = b; }); }
    var pedeLista = /quais|lista|onde|hospita|perto|proximo|regiao|bairro|unidade|pronto socorro|maternidade|clinica|atende/.test(q);
    if(!pedeLista || (!op && !zona && !bairro)) return null;
    // só o bairro (sem zona nem operadora): exige pedido de lista, para não atrapalhar "o hospital X atende?"
    if(bairro && !zona && !op && !/quais|lista|hospitais|perto|proximo|regiao|bairro|unidades|tem (algum )?hospital (em|no|na)/.test(q)) return null;
    if(!op && !zona && !bairro) return null;
    if(c.foco && c.planos.length){
      var onde0 = zona ? (zona === 'Centro' ? 'no Centro' : zona === 'ABC' ? 'no ABC' : zona === 'Grande SP' ? 'na Grande São Paulo' : 'na ' + zona) : bairro ? 'em ' + bairro.replace(/\b\w/g, function(l){ return l.toUpperCase(); }) : 'em São Paulo';
      return c.planos.map(function(x){
        if(!x.rede) return x.nome + ': rede ainda não cadastrada; o Rhuann confirma.';
        var l = x.rede.filter(function(h){
          if(zona) return zonaDe(h.name) === zona;
          if(bairro){ var lc = localDe(h.name); return lc ? lc.indexOf(bairro) !== -1 : M.norm(h.name).indexOf(bairro) !== -1; }
          return true;
        });
        if(!l.length) return 'O ' + x.nome + ' não tem hospital ou unidade ' + onde0 + ' na rede cadastrada.';
        return 'Rede do ' + x.nome + ' ' + onde0 + ' (' + l.length + '):\n' + l.slice(0, 15).map(function(h){ return '• ' + h.name + siglasTxt(h.siglas); }).join('\n') + (l.length > 15 ? '\n…e mais ' + (l.length - 15) + '.' : '');
      }).join('\n\n') + '\nA rede pode mudar; o Rhuann confirma antes de contratar.';
    }
    // sem operadora: usa as operadoras da cotação atual
    var opsAlvo = op ? [op] : ((c.todos || c.planos || []).map(function(p){ return p.opLabel; }).filter(function(x, i, a){ return x && a.indexOf(x) === i; }));
    var todasOps = !opsAlvo.length;
    if(todasOps) opsAlvo = OPS.map(function(o){ return o[0]; });
    var lista = [];
    Object.keys(HOSPITAL_DB).forEach(function(k){
      var h = HOSPITAL_DB[k];
      var es = h.entries.filter(function(e){ return opsAlvo.indexOf(e.operatorLabel) !== -1; });
      if(!es.length) return;
      if(zona && zonaDe(h.display) !== zona) return;
      if(bairro){ var lc = localDe(h.display); if(lc ? lc.indexOf(bairro) === -1 : M.norm(h.display).indexOf(bairro) === -1) return; }
      var chave = M.norm(h.display.replace(/\s*\([^()]*\)\s*$/, ''));
      var ja = lista.filter(function(x){ return x.chave === chave; })[0];
      if(ja) es.forEach(function(e){ ja.es.push(e); }); else lista.push({ chave:chave, nome:h.display, es:es.slice() });
    });
    var onde = zona ? 'na ' + zona.replace('Centro','região central').replace('ABC','região do ABC').replace('Grande SP','Grande São Paulo') : bairro ? 'em ' + bairro.replace(/\b\w/g, function(l){ return l.toUpperCase(); }) : '';
    if(zona === 'Centro') onde = 'no Centro'; if(zona === 'ABC') onde = 'no ABC'; if(zona === 'Grande SP') onde = 'na Grande São Paulo';
    if(!lista.length){
      return { t:'Não encontrei hospitais ' + (op ? 'da ' + op + ' ' : 'das operadoras cotadas ') + onde + ' na rede que tenho cadastrada. Posso mandar sua pergunta para o Rhuann confirmar:', zap:true };
    }
    lista.sort(function(a,b){ return a.nome.localeCompare(b.nome); });
    var MAX = 15, linhas;
    if(op){
      var planosOp = {}; Object.keys(HOSPITAL_DB).forEach(function(k){ HOSPITAL_DB[k].entries.forEach(function(e){ if(e.operatorLabel === op) planosOp[e.planLabel] = 1; }); });
      var nPlanos = Object.keys(planosOp).length, cumul = op === 'Alice' || op === 'Hapvida';
      linhas = lista.slice(0, MAX).map(function(x){
        var pl = x.es.map(function(e){ return e.planLabel; });
        var obs = cumul ? (pl.length && !/^(Equil|200 SP)/i.test(pl[0]) ? ' (a partir do plano ' + pl[0] + ')' : '') : (pl.length < nPlanos ? ' (só em alguns planos)' : '');
        return '• ' + x.nome + siglasTxt(x.es[0].siglas) + obs;
      });
    } else {
      linhas = lista.slice(0, MAX).map(function(x){
        var ops = x.es.map(function(e){ return e.operatorLabel; }).filter(function(v, i, a){ return a.indexOf(v) === i; });
        return '• ' + x.nome + ': ' + ops.join(', ');
      });
    }
    var titulo = op ? 'Hospitais e unidades da ' + op + ' ' + (onde || 'em São Paulo') : 'Hospitais e unidades ' + onde + (todasOps ? ' por operadora' : ' nas operadoras que apareceram na sua cotação');
    var fim = lista.length > MAX ? '\n…e mais ' + (lista.length - MAX) + '. Para ver todos, abra a operadora na lista de planos e toque em "Ver a rede de hospitais".' : '';
    if(op && !(c.todos || []).some(function(p){ return p.opLabel === op; }) && (c.todos || []).length) fim += '\nObs.: a ' + op + ' não aparece na sua cotação atual (pode não atender esse tipo de plano ou essas idades).';
    return titulo + ' (' + lista.length + '):\n' + linhas.join('\n') + fim + '\nA rede pode mudar; o Rhuann confirma antes de contratar.';
  }

  /* ---------- base para quem não entende nada de plano de saúde ---------- */
  // Cada item: [expressão que reconhece a pergunta (texto já sem acento, minúsculo), resposta ou função(c)].
  var FAQ = [
    [/o que (e|eh) (um )?plano de saude|como funciona (um |o )?plano|pra que serve (um |o )?plano|nunca tive plano|primeiro plano/,
     'Plano de saúde é um contrato em que você paga uma mensalidade e, em troca, usa médicos, exames, hospitais e pronto-socorros da rede da operadora sem pagar a cada uso (ou pagando só uma parte, se tiver coparticipação). Todo plano regulamentado precisa cobrir, no mínimo, a lista de procedimentos da ANS, o chamado Rol. O que muda de um plano para outro é principalmente o preço, os hospitais da rede, o tipo de quarto (enfermaria ou apartamento) e se tem coparticipação.'],
    [/o que (e|eh) (a )?ans|quem (fiscaliza|regula)|agencia nacional/,
     'A ANS (Agência Nacional de Saúde Suplementar) é o órgão do governo que regula e fiscaliza os planos de saúde. Ela define o que todo plano tem que cobrir (o Rol), os prazos máximos de carência e de atendimento, o teto de reajuste dos planos individuais e recebe reclamações pelo 0800 701 9656 ou no site gov.br/ans.'],
    [/o que (e|eh) (uma )?operadora|o que (e|eh) (um )?corretor|pra que (serve )?(o )?corretor|diferenca entre operadora e corretor|administradora/,
     'A operadora é a empresa dona do plano (Amil, Bradesco, SulAmérica, Alice etc.): é ela que paga os hospitais e os médicos. O corretor, como o Rhuann, compara as operadoras, monta a proposta, cuida da papelada e te ajuda depois da contratação. O preço é o mesmo da tabela da operadora; a comissão do corretor é paga por ela. Administradora é a empresa que cuida de planos coletivos por adesão (feitos por meio de sindicatos e associações).'],
    [/(diferenca|qual a diferenca).*(empresarial|pme|cnpj).*(individual|familiar|pf|pessoa fisica)|(individual|familiar|pessoa fisica).*(empresarial|pme|cnpj)|o que (e|eh) (plano )?(pme|empresarial)|o que (e|eh) (plano )?(pf|individual)/,
     'Plano empresarial (PME) é contratado por um CNPJ, inclusive MEI em várias operadoras, e inclui sócios, funcionários e os dependentes deles. Costuma ter mais opções e preço menor. Plano individual ou familiar (PF) é contratado no seu CPF: poucas operadoras ainda vendem, mas o reajuste anual dele tem teto definido pela ANS. Se você tem CNPJ ou MEI, normalmente vale cotar como empresa.'],
    [/\b(mei|cnpj)\b.*(pode|posso|consigo|da pra|aceita|serve)|(pode|posso|consigo|da pra).*\b(mei|cnpj)\b|sou mei|tenho mei|quanto tempo de cnpj|cnpj novo|abrir (um )?mei/,
     'Sim, várias operadoras aceitam MEI e CNPJ pequeno no plano empresarial. Cada uma tem regras próprias: algumas pedem um tempo mínimo de CNPJ aberto (é comum pedirem alguns meses), número mínimo de pessoas e comprovação de vínculo de quem entra. O cotador já mostra só as operadoras que aceitam o seu tipo de empresa; o Rhuann confere as regras de aceitação antes de fechar.'],
    [/(quantas|quantidade de|minimo de) (pessoas|vidas)|(1|uma) (pessoa|vida) so|so eu (no|na)|plano so pra mim/,
     'No plano empresarial, a maioria das operadoras pede a partir de 2 pessoas (por exemplo, você e um sócio, funcionário ou dependente), e algumas aceitam 1 vida com regras específicas. No plano individual não há mínimo. O cotador já aplica essas regras: se uma operadora não aparece, ela não aceita esse número de pessoas ou essas idades.'],
    [/o que (e|eh|significa) vida|o que (sao|e) vidas|\bvidas?\b.*significa/,
     'No plano de saúde, "vida" é cada pessoa que entra no plano: o titular e cada dependente contam como uma vida. O preço é calculado vida por vida, de acordo com a faixa de idade de cada uma.'],
    [/quem pode (entrar|ser dependente|incluir)|quem eu posso (colocar|incluir)|titular|dependente.*(quem|pode)|o que (e|eh) dependente/,
     'O titular é quem tem o vínculo com o contrato (no plano empresarial, o sócio ou funcionário). Dependentes costumam ser cônjuge ou companheiro(a) e filhos, e algumas operadoras aceitam enteados, netos ou pais com regras próprias. Cada pessoa paga conforme a faixa de idade. Para incluir alguém depois, peça ao Rhuann: quem entra até 30 dias de um casamento, nascimento ou adoção costuma ter condições melhores de carência.'],
    [/faixa (etaria|de idade)|por que (o preco|o valor|fica) (muda|mais caro|aumenta) com a idade|preco por idade|idade (aumenta|muda)/,
     'O preço do plano é definido por faixas de idade fixadas pela ANS: até 18 anos, 19 a 23, 24 a 28, 29 a 33, 34 a 38, 39 a 43, 44 a 48, 49 a 53, 54 a 58 e 59 anos ou mais. Quanto mais velho, mais cara a faixa, porque o uso costuma ser maior. Quando alguém muda de faixa no aniversário, o valor sobe; depois dos 59 anos não há mais aumento por idade, só o reajuste anual.'],
    [/(idoso|60 anos|65 anos|70 anos|terceira idade|aposentad).*(pode|consegue|aceita|plano)|plano (pra|para) (idoso|minha mae|meu pai)|recusar.*(idade|doenca)|negar.*(idade|doenca)/,
     'Pela Lei 9.656 (art. 14), ninguém pode ser impedido de contratar um plano por causa da idade ou de uma doença. Para quem tem 59 anos ou mais o preço é o da última faixa, e há operadoras focadas nesse público (como MedSênior e Prevent Sênior, conforme a cotação). Doenças que a pessoa já tem entram na declaração de saúde e podem ter cobertura parcial temporária.'],
    [/coparticipacao.*(o que|significa|como funciona|explica)|(o que|como funciona).*coparticipacao|o que (e|eh) copart|franquia/,
     'Coparticipação é quando, além da mensalidade, você paga uma parte do valor quando usa alguns serviços, como consultas, exames ou terapias. Em troca, a mensalidade costuma ser mais barata. "Sem coparticipação" significa pagar só a mensalidade. "Parcial" significa que a cobrança existe só para alguns serviços. A ANS não permite que a coparticipação impeça o atendimento, e os valores ficam na tabela do contrato, que o Rhuann te envia.'],
    [/rede credenciada|rede referenciada|o que (e|eh) (a )?rede|rede propria|hospital proprio/,
     'A rede é a lista de hospitais, laboratórios, clínicas e médicos onde você usa o plano. Rede credenciada (ou referenciada) são prestadores conveniados; rede própria são unidades da própria operadora. A rede é o que mais diferencia um plano do outro, então vale conferir se os hospitais perto de você e os que você gosta estão nela.'],
    [/siglas?|o que (e|eh|significa) (o |a )?(h|ps|pa|m|amb|lab)\b|o que (e|eh) pronto.?(socorro|atendimento)|diferenca entre (pronto.?socorro|ps) e (pronto.?atendimento|pa)/,
     'Na rede aparecem siglas: H é internação (o hospital interna e faz cirurgias), PS é pronto-socorro (urgência e emergência, 24 horas), PA é pronto-atendimento (casos mais simples, sem internação), M é maternidade, AMB é ambulatório (consultas e procedimentos sem internar) e LAB é laboratório. O símbolo ¹ indica que o atendimento ali tem alguma restrição.'],
    [/abrangencia|(e|eh|plano|atende|vale) nacional|municipal|estadual|grupo de municipios|atende em outro estado|atende no brasil todo/,
     'Abrangência é onde o plano funciona: municipal (só a cidade), grupo de municípios (algumas cidades, como a Grande São Paulo), estadual ou nacional. Pelo menos urgência e emergência fora da área seguem as regras do contrato. Se você viaja muito ou tem família em outro estado, prefira um plano de abrangência nacional; o Rhuann confirma a abrangência de cada opção.'],
    [/seguro saude|seguradora|diferenca entre plano e seguro/,
     'Seguro saúde é o produto das seguradoras (como Bradesco, SulAmérica e Porto). Na prática, segue as mesmas regras da ANS de um plano de saúde: rede, carências, Rol e reajustes. A diferença costuma ser a possibilidade de reembolso quando você usa médicos fora da rede, conforme o contrato.'],
    [/cartao de desconto|cartao (de )?saude|clinica popular/,
     'Cartão de desconto não é plano de saúde: ele só dá desconto em consultas e exames em clínicas parceiras, não é regulado pela ANS e não cobre internação, cirurgia nem pronto-socorro. Um plano de saúde garante essas coberturas pelo contrato.'],
    [/como (eu )?uso o plano|como usar|carteirinha|cartao do plano|como (eu )?marco (uma )?consulta|como agendar|precisa de guia|autorizacao|senha (para|pra) exame/,
     'Depois da contratação você recebe a carteirinha (física ou no aplicativo). Para consultar, escolhe um médico da rede e agenda direto com ele, levando a carteirinha e um documento. Exames simples normalmente só precisam do pedido médico; exames mais caros, cirurgias e internações eletivas precisam de autorização prévia da operadora, que tem prazo para responder. Em pronto-socorro da rede é só chegar com a carteirinha.'],
    [/check.?up|exames? de rotina|preventivo|exame de sangue|ultrassom|ressonancia|tomografia|mamografia/,
     'Exames de rotina e preventivos, como exames de sangue, ultrassom, mamografia, ressonância e tomografia, estão no Rol e são cobertos quando há pedido médico, depois da carência. Alguns exames muito específicos têm regras (DUT) para serem obrigatórios. Se o plano tiver coparticipação, pode haver um valor por exame.'],
    [/vacina/,
     'Em geral, vacinas não fazem parte da cobertura obrigatória dos planos de saúde; elas são oferecidas pelo SUS. Algumas operadoras dão descontos ou campanhas próprias. Confirme com o Rhuann se o plano escolhido tem algum benefício nisso.'],
    [/remedio|medicamento|farmacia/,
     'O plano cobre os remédios usados durante a internação e nos tratamentos feitos no hospital ou clínica. Remédios comprados na farmácia para uso em casa não são cobertos, com exceção dos remédios orais contra o câncer que estão no Rol e de alguns tratamentos específicos previstos pela ANS. Algumas operadoras oferecem descontos em farmácias.'],
    [/oculos|lente de contato|aparelho auditivo/,
     'Óculos, lentes de contato e aparelhos auditivos de uso pessoal não fazem parte da cobertura obrigatória. Consultas com oftalmologista e otorrino, exames e cirurgias que estão no Rol (como a de catarata) são cobertos.'],
    [/dentista|odonto|\bdentes?\b|aparelho (nos )?dentes/,
     'O plano de saúde médico não cobre dentista; o odontológico é um plano separado, mais barato, e muitas operadoras vendem junto. Fale com o Rhuann se quiser incluir.'],
    [/\buti\b|terapia intensiva|limite de (dias|internacao)|quantos dias (de |posso )?internad/,
     'Não pode haver limite de dias de internação, inclusive em UTI, nos planos com cobertura hospitalar. A internação inclui médicos, exames, remédios e alimentação durante o período, depois da carência.'],
    [/psiquiatr|depressao|ansiedade|saude mental|internacao psiquiatrica/,
     'Saúde mental é coberta: consultas com psiquiatra, sessões de psicologia sem limite de número quando previstas no Rol e internação psiquiátrica quando o médico indica. Em planos com coparticipação, pode haver valor por sessão.'],
    [/vasectomia|laqueadura|\bdiu\b|anticoncep/,
     'Vasectomia, laqueadura e implante de DIU estão no Rol da ANS e são cobertos, com algumas regras (DUT), como idade mínima e consentimento. Desde outubro de 2026, o DIU hormonal também passou a ter cobertura para endometriose.'],
    [/bariatric|cirurgia de estomago|obesidade/,
     'A cirurgia bariátrica está no Rol, mas é obrigatória só para quem cumpre os critérios da DUT, que levam em conta o IMC e doenças associadas, com indicação médica. Depois da carência de 180 dias e, se a obesidade for doença preexistente declarada, da cobertura parcial temporária de até 24 meses.'],
    [/ambulancia|remocao|resgate/,
     'A remoção entre hospitais é coberta quando o médico indica a necessidade, dentro da área do plano e conforme o contrato. Atendimento de ambulância na rua (resgate) normalmente é feito pelo SAMU ou pelo Corpo de Bombeiros; algumas operadoras têm serviço próprio.'],
    [/(ja estou|estou|to) gravida|gravida (antes|agora)|gravidez antes de (contratar|fazer)/,
     'Você pode contratar estando grávida. O parto tem carência de até 300 dias, então, se o bebê nascer antes disso, o parto normalmente não é coberto, exceto em urgência e com as regras de carência. Plano empresarial com 30 vidas ou mais, ou a portabilidade de um plano que você já tem, podem evitar essa carência. Fale com o Rhuann para ver a melhor saída no seu caso.'],
    [/fidelidade|multa|tempo minimo|preso ao contrato|posso cancelar quando/,
     'No plano individual não há fidelidade: o titular pode cancelar quando quiser. Nos planos empresariais é comum o contrato ter vigência mínima de 12 meses e multa se a empresa cancelar antes, conforme o contrato de cada operadora. O Rhuann te mostra essa regra antes de assinar.'],
    [/quando (comeca|comeca a valer|posso usar)|vigencia|quanto tempo (demora|leva) para (ativar|liberar|aprovar)|implantacao/,
     'Depois que você envia os documentos e assina, a operadora analisa a proposta e define a data de início (vigência). Isso costuma levar de alguns dias a algumas semanas. A partir da vigência você já usa o que não tem carência, como urgência e emergência depois de 24 horas, e o resto conforme os prazos de carência do contrato.'],
    [/como (funciona|e) (o )?pagamento|boleto|cartao de credito|debito automatico|vencimento|primeira mensalidade/,
     'A mensalidade é paga todo mês, geralmente por boleto ou débito; no plano empresarial a cobrança vai para a empresa. A primeira parcela costuma ser paga na contratação ou na implantação. Pagar em dia é importante: com duas mensalidades atrasadas em 12 meses o plano pode ser suspenso ou cancelado, depois de aviso da operadora.'],
    [/trocar (de plano|de operadora) depois|mudar de plano depois|upgrade|subir (de )?plano/,
     'Dá para trocar depois. Para outra operadora, a portabilidade aproveita as carências já cumpridas (em geral depois de 2 anos no plano atual). Para um plano melhor na mesma operadora, a troca é feita no aniversário do contrato e o que for novo pode ter carência. O Rhuann te orienta quando chegar a hora.'],
    [/como (eu )?escolho|como escolher|o que olhar|o que (e|eh) mais importante|dica para escolher|nao sei qual escolher|me ajuda a escolher/,
     'Para escolher, olhe nesta ordem: 1) se os hospitais e pronto-socorros perto de casa ou do trabalho estão na rede; 2) se você prefere apartamento (quarto individual) ou enfermaria; 3) se aceita coparticipação para pagar menos por mês ou prefere pagar só a mensalidade; 4) o preço que cabe no seu orçamento. Pode me perguntar "quais hospitais tem na zona sul" ou o nome do seu hospital que eu confiro.'],
    [/vale a pena (ter|fazer|pagar) (um )?plano|preciso (mesmo )?de (um )?plano|\bsus\b/,
     'O SUS atende todo mundo, mas o plano de saúde costuma dar mais rapidez para consultas, exames e cirurgias eletivas, escolha de hospital e quarto, com prazos máximos de atendimento garantidos pela ANS. Muita gente usa os dois. Se o orçamento for apertado, planos com coparticipação ou rede regional são mais baratos.']
  ];

  function nomesRede(p, filtro, max){
    return (p.rede || []).filter(filtro).slice(0, max || 12).map(function(h){ return h.name; });
  }
  function temSigla(h, s){ return new RegExp('(^|,)\\s*' + s + '(¹|²|³)?\\s*(,|$)').test(h.siglas || ''); }

  // respostas que falam só do(s) plano(s) escolhido(s)
  function sobrePlanoEscolhido(q, c){
    if(!c.foco || !c.planos.length) return null;
    var p = c.planos[0], varios = c.planos.length > 1;
    var sujeito = varios ? 'os planos que você escolheu' : 'o ' + p.nome;
    // pediu outra operadora que não está entre as escolhidas
    var outra = null;
    OPS.forEach(function(o){ if(!outra && o[1].test(q) && !c.planos.some(function(x){ return x.opLabel === o[0]; })) outra = o[0]; });
    if(outra) return 'Você escolheu ' + c.planos.map(function(x){ return x.nome; }).join(', ') + ', então estou respondendo só sobre ' + (varios ? 'esses planos' : 'ele') + '. A ' + outra + ' não está entre os escolhidos.' + (c.proposta ? ' Se quiser comparar com a ' + outra + ', peça ao Rhuann uma nova proposta pelo WhatsApp.' : ' Se quiser comparar, toque em "Escolhido ✓" para desmarcar e marque um plano da ' + outra + ' na lista.');
    if((!varios && /vale (mais )?a pena|qual (plano )?(e )?(o )?melhor|compensa|qual escolher|qual (eu )?escolho|e bom/.test(q)) || /(me fala|fale|conta|explica|resumo|detalhes?|informacoes?).*(desse|deste|do|sobre o|sobre esse|meu) plano|(esse|este|o meu) plano (e )?bom|como (e|eh) (esse|este|o meu) plano|o que (esse|este|o meu) plano (tem|oferece|cobre)/.test(q)){
      return c.planos.map(function(x){ var r = M.resumo(x, c.atual, c.hosp || []); return x.nome + ': ' + r.pontos.concat(r.alertas).join(' '); }).join('\n\n') +
        '\nTodo plano cobre, no mínimo, o Rol da ANS. Quer saber de algum hospital, da carência ou da coparticipação dele?' + (!varios && !c.proposta ? ' Se quiser comparar, marque até 4 planos na lista.' : '');
    }
    if(/maternidade|onde (vou |posso )?ter (o )?(bebe|filho|nenem)|parir/.test(q)){
      return c.planos.map(function(x){ var n = nomesRede(x, function(h){ return temSigla(h, 'M'); }, 10); return x.nome + (n.length ? ': maternidades na rede: ' + n.join('; ') + '.' : ': não encontrei maternidade marcada na rede cadastrada; confirme com o Rhuann.'); }).join('\n') +
        '\nPara ter parto coberto, o plano precisa ter obstetrícia e a carência do parto é de até 300 dias.';
    }
    if(/infantil|crianca|pediatr|filho pequeno|bebe/.test(q) && /hospital|pronto|onde|rede|atende/.test(q)){
      return c.planos.map(function(x){ var n = nomesRede(x, function(h){ return /infantil|crianc|pediatr|sabara|menino jesus|darcy vargas|cruz azul|mat/i.test(M.norm(h.name)) || temSigla(h, 'M'); }, 10); return x.nome + (n.length ? ': ' + n.join('; ') + '.' : ': não encontrei hospital infantil identificado na rede; peça a lista ao Rhuann.'); }).join('\n');
    }
    if(/pronto.?socorro|emergencia 24|\bps\b/.test(q) && /quais|onde|lista|tem/.test(q) && !/zona|bairro|perto/.test(q)){
      return c.planos.map(function(x){ var ps = (x.rede || []).filter(function(h){ return temSigla(h, 'PS'); }); return x.nome + ': ' + ps.length + ' pronto-socorros na rede, como ' + ps.slice(0, 8).map(function(h){ return h.name; }).join('; ') + '.'; }).join('\n') +
        '\nQuer os da sua região? Pergunte, por exemplo, "pronto-socorro na zona leste".';
    }
    if(/(quais|qual|lista|ver|mostra).*(hospitais|rede|hospital)|rede (dele|desse|deste|do meu|do plano)|onde (eu )?posso (usar|ser atendid)/.test(q) && !/zona|centro|abc|bairro/.test(q)){
      return c.planos.map(function(x){
        if(!x.rede) return x.nome + ': rede ainda não cadastrada; o Rhuann te manda a lista.';
        var porZ = {}; x.rede.forEach(function(h){ var z = zonaDe(h.name) || 'sem região identificada'; porZ[z] = (porZ[z] || 0) + 1; });
        var hosp = nomesRede(x, function(h){ return temSigla(h, 'H'); }, 10);
        return x.nome + ' tem ' + x.rede.length + ' hospitais e unidades: ' + Object.keys(porZ).map(function(z){ return z + ' ' + porZ[z]; }).join(', ') + '.' + (hosp.length ? ' Hospitais com internação, por exemplo: ' + hosp.join('; ') + '.' : '');
      }).join('\n') + '\nPergunte "quais hospitais na zona sul" ou o nome de um hospital para eu conferir.';
    }
    return null;
  }

  var STOP = ' o a os as um uma de do da dos das no na nos nas em e é tem ter atende atendem atendido aceita hospital hospitais clinica laboratorio lab rede plano planos esse este essa esta meu minha voces voce qual quais pelo pela para pra com sim nao por favor? ';
  function termoHospital(q){
    return q.split(' ').filter(function(w){ return w.length > 1 && STOP.indexOf(' '+w+' ') === -1; }).join(' ');
  }
  function listaNomes(arr){ if(arr.length > 8){ arr = arr.slice(0,8).concat(['mais ' + (arr.length-8) + ' opções']); } return arr.length <= 1 ? arr.join('') : arr.slice(0,-1).join(', ') + ' e ' + arr[arr.length-1]; }
  function maisBarato(planos){ return planos.slice().sort(function(a,b){ return a.total - b.total; })[0]; }
  function maiorRede(planos){ return planos.filter(function(p){ return p.rede; }).sort(function(a,b){ return b.rede.length - a.rede.length; })[0]; }

  function responder(c, pergunta){
    var planos = c.planos, hosp = c.hosp || [], atual = c.atual || null, P = { m: c.modo };
    var todos0 = c.todos || planos;
    var qn = q0(pergunta);
    var foco = sobrePlanoEscolhido(qn, c);
    if(foco) return foco;
    var porRegiao = hospitaisPorRegiao(qn, c);
    if(porRegiao) return porRegiao;
    // base para leigos primeiro: as perguntas dela são mais específicas que as respostas gerais abaixo
    for(var fi = 0; fi < FAQ.length; fi++) if(FAQ[fi][0].test(qn)) return typeof FAQ[fi][1] === 'function' ? FAQ[fi][1](c) : FAQ[fi][1];
    var q = M.norm(pergunta);
    var tem = function(re){ return re.test(q); };

    // hospital citado pelo nome (só responde se achar o hospital de verdade)
    var termo = termoHospital(q);
    if(termo && termo.split(' ').length <= 5 && !todos0.length){
      var achadoDb = null;
      Object.keys(HOSPITAL_DB).forEach(function(k){ if(!achadoDb && (M.redeTem([{ name:HOSPITAL_DB[k].display }], termo) || []).length) achadoDb = HOSPITAL_DB[k]; });
      if(achadoDb){
        var base = M.norm(achadoDb.display.replace(/\s*\([^()]*\)\s*$/, '')), opsH = [];
        Object.keys(HOSPITAL_DB).forEach(function(k){ var h = HOSPITAL_DB[k]; if(M.norm(h.display.replace(/\s*\([^()]*\)\s*$/, '')) === base) h.entries.forEach(function(e){ if(opsH.indexOf(e.operatorLabel) === -1) opsH.push(e.operatorLabel); }); });
        return 'Encontrei "' + achadoDb.display + '" na rede de: ' + listaNomes(opsH) + '. Nem todo plano dessas operadoras inclui esse hospital: digite as idades lá em cima e coloque o nome dele no campo de hospital para ver só os planos que atendem.';
      }
    }
    if(termo && termo.split(' ').length <= 5 && todos0.length){
      var achou = todos0.map(function(p){ return { p:p, h:M.redeTem(p.rede, termo) }; });
      var sim = achou.filter(function(x){ return x.h && x.h.length; });
      var semRede = achou.filter(function(x){ return !x.p.rede; });
      if(sim.length > 4){
        var porOp = {}, ordem = [];
        sim.forEach(function(x){ var o = x.p.opLabel || x.p.nome; if(!porOp[o]){ porOp[o] = 0; ordem.push(o); } porOp[o]++; });
        var semOp = [];
        achou.forEach(function(x){ var o = x.p.opLabel; if(o && x.p.rede && !porOp[o] && semOp.indexOf(o) === -1) semOp.push(o); });
        return 'Encontrei "' + sim[0].h[0].name + '" em ' + sim.length + ' planos destas operadoras: ' +
          listaNomes(ordem.map(function(o){ return o + ' (' + porOp[o] + (porOp[o] === 1 ? ' plano' : ' planos') + ')'; })) + '.' +
          (semOp.length ? '\nNão encontrei na rede de: ' + listaNomes(semOp) + '.' : '') +
          '\nAbra a operadora na lista acima para ver quais planos são.';
      }
      if(sim.length){
        return 'Encontrei "' + sim[0].h[0].name + '" na rede de: ' + listaNomes(sim.map(function(x){ return x.p.nome; })) + '.' +
          (sim.length < todos0.length && todos0.length - sim.length <= 6 ? '\nNão encontrei em: ' + listaNomes(achou.filter(function(x){ return x.p.rede && !(x.h && x.h.length); }).map(function(x){ return x.p.nome; })) + '.' : '') +
          (semRede.length ? '\nRede a confirmar: ' + listaNomes(semRede.map(function(x){ return x.p.nome; })) + '.' : '');
      }
      var existe = Object.keys(HOSPITAL_DB).map(function(k){ return { name: HOSPITAL_DB[k].display }; });
      var noCadastro = M.redeTem(existe, termo);
      if(noCadastro && noCadastro.length && c.foco){
        return 'Não encontrei "' + String(pergunta).split(/\s+/).filter(function(w){ var n = M.norm(w); return n && (' ' + termo + ' ').indexOf(' ' + n + ' ') !== -1; }).join(' ').replace(/[?!.,]/g, '') + '" na rede ' + (planos.length > 1 ? 'dos planos escolhidos' : 'do ' + planos[0].nome) + '. Se esse hospital for importante para você, ' + (c.proposta ? 'peça ao Rhuann uma opção que o atenda.' : 'desmarque o plano e digite o nome dele no campo "Hospital que você não quer perder" para ver só os planos que atendem.');
      }
      if(noCadastro && noCadastro.length){
        return '"' + noCadastro[0].name + '" não está na rede das opções cotadas. Se esse hospital for importante, peça ao Rhuann planos que o atendam.';
      }
    }

    // ---- assuntos específicos (vêm antes dos gerais) ----
    if(tem(/recem.?nascid|\bbebe\b|vai nascer|nascimento|gravida.*(filho|bebe)/)){
      return 'No plano com obstetrícia, o bebê tem cobertura nos primeiros 30 dias após o parto pelo plano do titular. Se for incluído como dependente em até 30 dias do nascimento (ou da adoção), ele entra sem carência. O parto em si tem carência máxima de 300 dias pela ANS.';
    }
    if(tem(/novidade|o que mudou|mudanca|nova regra|novo rol|atualizacao do rol|novas coberturas/)){
      return 'Principais novidades de 2026: o reajuste máximo dos planos individuais ficou em 5,11%; desde outubro o Rol passou a cobrir o DIU hormonal para endometriose e outros tratamentos; em dezembro entraram regras novas para pênfigo e cirurgia de glaucoma; e a partir de fevereiro de 2027 os planos terão de cobrir um painel genético e um remédio oral para alguns casos de câncer de pulmão. Mudanças em portabilidade, reembolso e coparticipação ainda estão em debate na ANS e não valem por enquanto.';
    }
    if(tem(/atras|nao pag|inadimpl|boleto vencido|deixar de pagar|esquec.*pagar/)){
      return 'Pela regra da ANS (RN 593), o plano só pode ser suspenso ou cancelado por falta de pagamento se houver pelo menos duas mensalidades em aberto, seguidas ou não, nos últimos 12 meses, e a operadora precisa avisar você de forma comprovada até o 50º dia de atraso. A mensalidade paga com atraso pode ter multa e juros.';
    }
    if(tem(/descredenci|sair da rede|saiu da rede|tirar(am)? o hospital|hospital (sair|saiu)|mudar a rede|trocar o hospital/)){
      return 'Se a operadora tirar ou trocar um hospital da rede, ela precisa avisar com 30 dias de antecedência, e mudanças na sua cidade devem ser comunicadas individualmente (SMS, e-mail, aplicativo ou carta). Se um hospital sair, você pode fazer portabilidade de carências em até 180 dias, sem precisar cumprir o tempo mínimo no plano (RN 585 da ANS).';
    }
    if(tem(/quanto tempo|prazo|demora|agendar|marcar (consulta|exame)|esperar/) && tem(/consulta|exame|cirurgia|internac|terapia|marcar|agendar/)){
      return 'A ANS define prazos máximos de atendimento (RN 566), em dias úteis, depois da carência: urgência e emergência é imediato; consulta com pediatra, clínico, cirurgião geral ou ginecologista em até 7; outras especialidades em até 14; psicologia, fono, nutrição, terapia ocupacional e fisioterapia em até 10; exames de laboratório em até 3; cirurgias agendadas e procedimentos de alta complexidade em até 21. Se não conseguir na rede nesse prazo, a operadora tem que garantir em outro lugar ou reembolsar. Sempre peça o número de protocolo.';
    }
    if(tem(/urgencia|emergencia|pronto.?socorro|acidente|infarto|passar mal/)){
      return 'Urgência e emergência têm carência máxima de 24 horas. Emergência é risco imediato de vida ou de lesão grave; urgência é acidente pessoal ou complicação na gravidez. Se não for possível usar a rede, há reembolso nos limites do contrato. Durante a carência, algumas regras podem limitar o atendimento, então confirme no contrato.';
    }
    if(tem(/fora do rol|nao (esta|ta|consta) no rol|negou|negaram|negativa|recusou|stf/)){
      return 'O Rol da ANS é a cobertura mínima. Para cobrir algo fora dele, o STF decidiu em setembro de 2025 que precisam valer cinco condições juntas: prescrição do médico ou dentista, não ter negativa expressa da ANS nem análise pendente, não existir alternativa no Rol, ter comprovação científica de eficácia e segurança, e ter registro na Anvisa. Em caso de negativa, peça a recusa por escrito com o motivo e registre reclamação na ANS (0800 701 9656 ou gov.br/ans). O Rhuann pode te orientar.';
    }
    if(tem(/autis|\btea\b|\baba\b|fono|psicolog|terapia ocupacional|fisioterap|sessoes|sessao/)){
      return 'Psicologia, fonoaudiologia, terapia ocupacional e fisioterapia previstas no Rol não têm mais limite de número de sessões. Para autismo (TEA) e outros transtornos do desenvolvimento, o plano cobre o método ou técnica indicado pelo médico. Em planos com coparticipação parcial, pode haver um valor por sessão; o Rhuann te mostra a tabela.';
    }
    if(tem(/cancer|quimio|radioterap|oncolog|tumor/)){
      return 'Quimioterapia, radioterapia, cirurgias e os remédios orais contra o câncer que estão no Rol são cobertos, inclusive os de uso em casa. E a partir de fevereiro de 2027 os planos também terão de cobrir um painel genético e um medicamento oral para alguns casos de câncer de pulmão avançado.';
    }
    if(tem(/telemedicina|teleconsulta|consulta online|por video|on.?line/)){
      return 'Consultas por telemedicina são válidas e podem ser oferecidas pela operadora (Lei 14.510/2022). Muitos planos têm pronto-atendimento digital 24 horas; o Rhuann confirma como funciona em cada operadora.';
    }
    if(tem(/home care|internacao domiciliar|atendimento em casa|cuidar em casa/)){
      return 'Home care não é obrigatório pelo Rol como regra. Quando o contrato prevê, ou quando substitui uma internação indicada pelo médico, costuma ser exigível. Cada caso é analisado; o Rhuann confirma com a operadora.';
    }
    if(tem(/preexist|ja tenho (uma )?doenca|doenca que (eu )?ja tenho|declaracao de saude|\bcpt\b|diabet|pressao alta|hipertens/)){
      return 'Na contratação você preenche a declaração de saúde. Para doença que você já tem e declara, pode haver cobertura parcial temporária de até 24 meses, só para cirurgias, UTI e procedimentos de alta complexidade ligados a ela; consultas, exames e o resto seguem normais. Em plano empresarial com 30 vidas ou mais isso não se aplica. Nunca omita uma doença conhecida: isso pode virar processo de fraude.';
    }
    if(tem(/estetic|plastica|inseminac|fertiliz|o que (o plano )?nao cobre|nao cobre|exclus/)){
      return 'Pela Lei 9.656, o plano não é obrigado a cobrir: tratamentos experimentais, procedimentos estéticos, inseminação artificial, tratamentos de emagrecimento ou rejuvenescimento com finalidade estética, remédios importados não nacionalizados, remédios de uso em casa (exceto os contra o câncer) e próteses que não sejam ligadas a uma cirurgia. Cirurgia plástica reparadora tem cobertura.';
    }
    if(tem(/demiti|aposentad|sair da empresa|mandaram embora|perdi o emprego/)){
      return 'Quem contribuía para o plano da empresa pode continuar nele pagando o valor integral: o demitido sem justa causa, por um terço do tempo em que contribuiu (mínimo 6 e máximo 24 meses); o aposentado com 10 anos ou mais de contribuição, por tempo indeterminado (arts. 30 e 31 da Lei 9.656).';
    }
    if(tem(/cancelar|cancelamento|desistir do plano|sair do plano/)){
      return 'O titular pode pedir o cancelamento a qualquer momento: o pedido vale na hora e a operadora deve dar comprovante. No plano empresarial, a operadora só pode rescindir o contrato sem motivo depois de 12 meses, avisando com 60 dias de antecedência.';
    }
    if(tem(/\brol\b|\bdut\b|diretriz/)){
      return 'O Rol é a lista mínima de procedimentos que todo plano regulamentado precisa cobrir (RN 465 da ANS, atualizada várias vezes por ano). A DUT, Diretriz de Utilização, define as condições em que alguns itens do Rol são obrigatórios, como a bariátrica, que tem critérios de IMC. Para saber de um procedimento específico, a consulta oficial é no site da ANS, em "Verificar cobertura de plano".';
    }
    if(tem(/reclam|ouvidoria|denunci|procon/)){
      return 'Primeiro reclame na operadora e anote o protocolo. Se não resolver, registre na ANS pelo site gov.br/ans ou no 0800 701 9656; a ANS faz a mediação, e a operadora tem prazo para responder. O Rhuann também ajuda a resolver.';
    }
    if(tem(/carencia|quando (posso|vou|da pra|consigo) (usar|comecar)|comeca a valer|prazo para usar/)){
      return 'Pelas regras da ANS, os prazos máximos de carência são: 24 horas para urgência e emergência, 300 dias para parto, 180 dias para os demais atendimentos (consultas, exames, internações e cirurgias) e até 24 meses de cobertura parcial para doenças ou lesões que você já tem e declarar.\n\nMuitas operadoras reduzem esses prazos. Em plano empresarial com 30 vidas ou mais, quem entra no prazo certo pode não ter carência. E se você já tem plano, a portabilidade pode aproveitar as carências já cumpridas. O Rhuann confirma os prazos exatos do plano que você escolher.';
    }
    if(tem(/portabilidade|ja tenho plano|trocar de plano|mudar de plano|aproveitar.*carencia/)){
      return 'Com a portabilidade de carências você troca de plano sem cumprir carências de novo. Pelas regras da ANS, na primeira vez você precisa estar no plano atual há pelo menos 2 anos (3 anos se cumpriu cobertura parcial temporária), estar com as mensalidades em dia e escolher um plano compatível. O Rhuann verifica se o seu caso se encaixa.';
    }
    if(tem(/copart|coparticip|pago a mais|pagar a mais|taxa por uso|franquia|pago quando uso/)){
      var sem = planos.filter(function(p){ return p.copart === 'sem'; }).map(function(p){ return p.nome; });
      var par = planos.filter(function(p){ return p.copart === 'parcial'; }).map(function(p){ return p.nome; });
      var t = '';
      if(sem.length) t += 'Sem coparticipação (você paga só a mensalidade): ' + listaNomes(sem) + '.\n';
      if(par.length) t += 'Com coparticipação parcial: ' + listaNomes(par) + '. Nesses, além da mensalidade, você paga um valor extra quando usa alguns serviços, como terapias. A tabela de valores por uso vem no contrato, e o Rhuann te envia.';
      return t.trim() || 'A coparticipação destes planos precisa ser confirmada com o Rhuann.';
    }
    if(tem(/reajuste|aumento|aumenta|vai subir/)){
      return 'Existem dois reajustes: o anual e o por mudança de faixa etária (as faixas desta tabela; depois dos 59 anos não há aumento por idade). ' +
        (P.m === 'pf' ? 'No plano individual/familiar, o reajuste anual é limitado pela ANS: o teto de 2026 é de 5,11%, válido de maio de 2026 a abril de 2027.' :
         'No plano empresarial, o reajuste anual é definido pela operadora; contratos com menos de 30 vidas entram num agrupamento com o mesmo percentual para todos.');
    }
    if(tem(/reembolso|reembolsa|medico particular|livre escolha/)){
      return 'Ainda não tenho as regras de reembolso destes planos cadastradas, então não vou chutar. O Rhuann te passa quais planos têm reembolso e os valores.';
    }
    if(tem(/enfermaria|apartamento|quarto|acomodacao|acompanhante/)){
      return 'Enfermaria é quarto coletivo; apartamento é quarto individual com direito a acompanhante. Nas opções: ' +
        planos.map(function(p){ return p.nome + ' é ' + p.acomodacao.toLowerCase(); }).join('; ') + '.';
    }
    if(tem(/documento|como (faco|faço) para contratar|como contrato|contratar|assinar|preciso enviar|quero fechar/)){
      return (P.m === 'pme'
        ? 'Para o plano empresarial, normalmente pedimos: cartão CNPJ, contrato social ou CCMEI, documento com foto e CPF de cada pessoa, comprovante de vínculo (funcionários ou sócios) e comprovante de endereço. Há também uma declaração de saúde.'
        : 'Para o plano individual/familiar, normalmente pedimos: documento com foto e CPF de cada pessoa, comprovante de endereço e certidão de casamento ou nascimento para dependentes. Há também uma declaração de saúde.') +
        '\nCada operadora pode pedir algo a mais. Quer fechar? Fale com o Rhuann pelo WhatsApp que ele te guia.';
    }
    if(tem(/dependente|incluir|filh|esposa|marido|conjuge|companheir|pai|mae|bebe/)){
      return 'Normalmente podem entrar cônjuge ou companheiro(a) e filhos; cada operadora tem as suas regras de parentesco e idade. Cada pessoa nova muda o valor conforme a faixa de idade. Peça ao Rhuann uma nova cotação com as idades.';
    }
    if(tem(/parto|gravid|gestante|obstetr|maternidade/)){
      return 'Parto é coberto quando o plano inclui obstetrícia, e a carência máxima pela ANS é de 300 dias. Confirme com o Rhuann se o plano escolhido tem obstetrícia e quais maternidades estão na rede.';
    }
    if(tem(/cobre|cobertura|exame|cirurgia|terapia|consulta|rol|tratamento|internacao/)){
      return 'Todo plano regulamentado cobre, no mínimo, o Rol de Procedimentos da ANS dentro da sua segmentação: consultas, exames, terapias, internações e cirurgias. Por isso a diferença entre os planos está na rede de hospitais, na acomodação, na coparticipação e no preço. Quer saber de um hospital específico? É só perguntar o nome.';
    }
    if(tem(/melhor|diferenca|compar|qual (escolher|eu escolho|vale)|vale a pena|indica|recomenda|qual (o |e o )?plano|qual deles|qual (e|seria) (o )?ideal|vai (me )?atender|me atende|o que (voce|vc) sugere|qual pegar/)){
      var b = maisBarato(planos), r = maiorRede(planos);
      var t2 = 'O mais em conta é o ' + b.nome + ', por ' + M.fmt(b.total) + ' por mês.';
      if(r && r !== b) t2 += ' A maior rede é a do ' + r.nome + ', com ' + r.rede.length + ' hospitais e unidades.';
      else if(r && planos.length > 1) t2 += ' Ele também tem a maior rede, com ' + r.rede.length + ' hospitais e unidades.';
      if(hosp.length){
        var todos = planos.filter(function(p){ return hosp.every(function(h){ var a = M.redeTem(p.rede, h); return a && a.length; }); });
        t2 += todos.length ? ' Atendem todos os hospitais que você pediu: ' + listaNomes(todos.map(function(p){ return p.nome; })) + '.' : ' Nenhuma opção atende todos os hospitais que você pediu ao mesmo tempo.';
      }
      return t2 + '\nA escolha é sua; se quiser, o Rhuann te ajuda a decidir.';
    }
    if(tem(/preco|valor|quanto|custa|mensalidade|por pessoa|por vida|caro|barato/)){
      return planos.map(function(p){ return p.nome + ': ' + M.fmt(p.total) + ' por mês (' + p.linhas.map(function(l){ return l.vidas + ' de ' + l.faixa + ' anos a ' + M.fmt(l.unit); }).join(', ') + ').'; }).join('\n') +
        (atual && atual.valor ? '\nHoje você paga ' + M.fmt(atual.valor) + '.' : '');
    }
    if(tem(/outra cidade|viagem|viajar|nacional|abrangencia|fora de sao paulo|outro estado/)){
      return 'A rede que tenho cadastrada é de ' + M.TABELAS_REGIAO + '. Atendimento em outras cidades e estados depende da abrangência de cada plano; o Rhuann confirma isso para você.';
    }
    // hospital pedido explicitamente, mas não achado em lugar nenhum
    var termo2 = termoHospital(q);
    if(termo2 && termo2.split(' ').length <= 4 && /hospital|clinica|laboratorio|maternidade|pronto socorro/.test(q)){
      return { t: 'Não encontrei "' + termo2 + '" na rede cadastrada destas opções. Pode ser outro nome ou a unidade de outro bairro. Posso mandar sua pergunta para o Rhuann:', zap: true };
    }
    return null;
  }


  var CSS = '.ia-chat{display:flex;flex-direction:column;gap:10px;max-height:420px;overflow:auto;padding:4px 2px}' +
    '.ia-msg{max-width:88%;padding:10px 14px;border-radius:14px;font-size:15px;white-space:pre-line}' +
    '.ia-msg.bot{background:#F1F6FA;align-self:flex-start;border-top-left-radius:4px}' +
    '.ia-msg.user{background:#2E9BE6;color:#fff;align-self:flex-end;border-top-right-radius:4px}' +
    '.ia-sug{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}' +
    '.ia-sug button{border:1px solid #C5D4E1;background:#fff;border-radius:999px;padding:0 14px;min-height:40px;font:inherit;font-size:14px;cursor:pointer;color:#0F1B2D}' +
    '.ia-ask{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:12px}.ia-ask input{flex:1 1 240px}' +
    '.ia-toggle{display:flex;align-items:center;gap:8px;font-size:14px;margin-top:10px}.ia-toggle input{width:20px;height:20px;min-height:0}' +
    '.ia-mini{min-height:36px !important;font-size:13px !important;padding:0 12px !important;margin-top:6px}' +
    '.lig{position:fixed;inset:0;z-index:50;background:linear-gradient(160deg,#0F3C66 0%,#1573B8 50%,#14907A 100%);display:flex;align-items:center;justify-content:center;padding:20px;color:#fff}' +
    '.lig[hidden]{display:none}.lig-box{width:100%;max-width:440px;display:flex;flex-direction:column;align-items:center;gap:16px;text-align:center}' +
    '.lig-top{font-size:13px;opacity:.85}.lig-av{width:132px;height:132px;border-radius:50%;background:rgba(255,255,255,.16);display:flex;align-items:center;justify-content:center;position:relative;margin:10px 0}' +
    '.lig-av span{width:96px;height:96px;border-radius:50%;background:#fff;color:#1573B8;font-weight:800;font-size:34px;display:flex;align-items:center;justify-content:center}' +
    '.lig-av::before,.lig-av::after{content:"";position:absolute;inset:0;border-radius:50%;border:2px solid rgba(255,255,255,.55);opacity:0}' +
    '.lig[data-estado="ouvindo"] .lig-av::before{animation:onda 1.6s ease-out infinite}' +
    '.lig[data-estado="falando"] .lig-av::before,.lig[data-estado="falando"] .lig-av::after{animation:onda 1s ease-out infinite}.lig[data-estado="falando"] .lig-av::after{animation-delay:.5s}' +
    '.lig[data-estado="pensando"] .lig-av span{animation:pulso 1s ease-in-out infinite}' +
    '@keyframes onda{from{transform:scale(1);opacity:.9}to{transform:scale(1.5);opacity:0}}@keyframes pulso{50%{transform:scale(.92)}}' +
    '.lig-est{font-size:20px;font-weight:700;min-height:28px}.lig-fala{width:100%;background:rgba(255,255,255,.12);border-radius:14px;padding:10px 14px;text-align:left;min-height:52px}' +
    '.lig-fala small{display:block;font-size:11px;opacity:.75}.lig-fala div{font-size:15px;line-height:1.45}.lig-fala.ia{background:rgba(255,255,255,.2)}' +
    '.lig-falar{background:#fff !important;color:#1573B8 !important;border-color:#fff !important;min-width:220px}' +
    '.lig-fim{background:#D93B30;color:#fff;border:0;border-radius:999px;min-height:56px;padding:0 28px;font:inherit;font-size:16px;font-weight:700;cursor:pointer}' +
    '.lig-nota{font-size:11px;opacity:.75}@media (prefers-reduced-motion:reduce){.lig *{animation:none !important}}';

  // opts: { raiz, ctx() -> {planos,todos,modo,hosp,atual}, contexto() -> texto para a IA, nome, sugestoes, aoPerguntar }
  function montar(opts){
    var raiz = opts.raiz;
    if(!document.getElementById('ia-css')){ var st = document.createElement('style'); st.id = 'ia-css'; st.textContent = CSS; document.head.appendChild(st); }
    raiz.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><h2 style="margin:0;font-size:22px">Tire suas dúvidas com o assistente</h2>' +
      '<button class="btn verde" type="button" data-ia="ligar">📞 Ligar para o assistente</button></div>' +
      '<p class="hint" style="margin:6px 0 0">Pergunte por texto ou pelo microfone sobre os planos acima, hospitais, carência, coparticipação e regras da ANS. As respostas são automáticas; para decidir, confirme com o Rhuann.</p>' +
      '<div class="ia-sug" data-ia="sug"></div><div class="ia-chat" data-ia="chat" aria-live="polite"></div>' +
      '<form class="ia-ask" data-ia="form"><input data-ia="perg" aria-label="Sua pergunta" placeholder="Ex.: O Hospital São Camilo atende?" autocomplete="off">' +
      '<button class="btn sec" type="button" data-ia="mic" aria-label="Perguntar por voz">🎤 Falar</button><button class="btn" type="submit">Perguntar</button></form>' +
      '<label class="ia-toggle"><input type="checkbox" data-ia="voz"> Ler as respostas em voz alta</label>';
    var tela = document.createElement('div');
    tela.className = 'lig'; tela.hidden = true; tela.setAttribute('role','dialog'); tela.setAttribute('aria-modal','true'); tela.setAttribute('aria-label','Ligação com o assistente');
    tela.innerHTML = '<div class="lig-box"><div class="lig-top">Ligação com o assistente · Rhuann Carvalho Planos de Saúde</div><div class="lig-av" aria-hidden="true"><span>RC</span></div>' +
      '<div class="lig-est" aria-live="polite"></div><div class="lig-fala"><small>Você</small><div data-l="voce"></div></div><div class="lig-fala ia"><small>Assistente</small><div data-l="ia"></div></div>' +
      '<button class="btn lig-falar" type="button" style="display:none">🎤 Toque para falar</button><button class="lig-fim" type="button">Encerrar ligação</button>' +
      '<div class="lig-nota">Respostas automáticas com base nos planos cotados e nas regras da ANS.</div></div>';
    document.body.appendChild(tela);

    var q = function(n){ return raiz.querySelector('[data-ia="'+n+'"]'); };
    var chat = q('chat'), autoVoz = q('voz'), mic = q('mic'), bLigar = q('ligar');
    var historico = [], ocupado = false;

    function botaoOuvir(el, texto){
      if(!IA.temVoz()) return;
      var b = document.createElement('button'); b.className = 'btn sec ia-mini'; b.type = 'button'; b.textContent = '🔊 Ouvir';
      b.onclick = function(){ IA.falar(texto); };
      el.appendChild(document.createElement('br')); el.appendChild(b);
    }
    function addMsg(texto, quem){
      var d = document.createElement('div'); d.className = 'ia-msg ' + quem;
      var t = document.createElement('span'); t.textContent = texto; d.appendChild(t);
      if(quem === 'bot') botaoOuvir(d, texto);
      chat.appendChild(d); chat.scrollTop = chat.scrollHeight;
      return d;
    }
    function linkDuvida(texto){
      return '<a class="btn ia-mini" target="_blank" rel="noopener" href="'+M.waLink('Olá, Rhuann! Estou cotando um plano de saúde no seu site e tenho uma dúvida: ' + texto)+'">Enviar dúvida no WhatsApp</a>';
    }
    var NAO_SEI = 'Essa eu não sei responder com segurança. Posso mandar sua pergunta para o Rhuann agora:';
    function obterResposta(texto, aoEscrever, ligacao){
      if(opts.aoPerguntar) opts.aoPerguntar(texto);
      var c = opts.ctx(), semCotacao = !c || !c.planos || !c.planos.length;
      if(semCotacao) c = { planos:[], todos:[], modo:'pme', hosp:[] };
      var PEDE_IDADES = 'Para eu falar de preços e comparar planos, digite as idades lá em cima. Sobre carência, coparticipação, regras da ANS ou a rede de uma operadora, já pode perguntar.';
      return IA.perguntar(texto, historico, opts.contexto(), aoEscrever, ligacao).then(function(r){
        if(r){ historico.push({ role:'user', content:texto }, { role:'assistant', content:r }); return { texto:r, zap:false }; }
        var l = null;
        try{ l = responder(c, texto); }catch(e){ l = null; }
        if(semCotacao && !l) return { texto:PEDE_IDADES, zap:false };
        historico.push({ role:'user', content:texto }, { role:'assistant', content:(l && (l.t || l)) || 'sem resposta' });
        if(l && l.zap) return { texto:l.t, zap:true };
        if(l) return { texto:l, zap:false };
        return { texto:NAO_SEI, zap:true };
      }, function(){ return { texto:'Não consegui responder agora. Tente de novo ou fale com o Rhuann.', zap:true }; });
    }
    function bolhaBot(){
      var bolha = document.createElement('div'); bolha.className = 'ia-msg bot';
      var corpo = document.createElement('span'); corpo.textContent = 'Pensando…'; bolha.appendChild(corpo);
      chat.appendChild(bolha); chat.scrollTop = chat.scrollHeight;
      return { bolha:bolha, corpo:corpo };
    }
    function fecharBolha(b, res, pergunta){
      b.corpo.textContent = res.texto;
      if(res.zap){ var w = document.createElement('div'); w.style.marginTop = '8px'; w.innerHTML = linkDuvida(pergunta); b.bolha.appendChild(w); }
      else botaoOuvir(b.bolha, res.texto);
      chat.scrollTop = chat.scrollHeight;
    }
    function perguntar(texto){
      texto = String(texto || '').trim(); if(!texto || ocupado) return;
      ocupado = true; addMsg(texto, 'user');
      var b = bolhaBot();
      obterResposta(texto, function(p){ b.corpo.textContent = p; chat.scrollTop = chat.scrollHeight; }, false)
        .then(function(res){ fecharBolha(b, res, texto); if(autoVoz.checked && !res.zap) IA.falar(res.texto); })
        .then(function(){ ocupado = false; });
    }

    /* modo ligação */
    var lgEstado = tela.querySelector('.lig-est'), lgVoce = tela.querySelector('[data-l="voce"]'), lgIa = tela.querySelector('[data-l="ia"]'), lgFalar = tela.querySelector('.lig-falar');
    var naLigacao = false, silencios = 0;
    function estado(e){ tela.dataset.estado = e; lgEstado.textContent = { ouvindo:'Ouvindo… pode falar', pensando:'Pensando…', falando:'Falando…', pausa:'Toque no botão para falar' }[e] || ''; lgFalar.style.display = e === 'pausa' ? '' : 'none'; }
    function abrirLigacao(){
      if(naLigacao) return; naLigacao = true; silencios = 0;
      tela.hidden = false; document.body.style.overflow = 'hidden'; lgVoce.textContent = '';
      var c = opts.ctx();
      var oi = c && c.planos && c.planos.length ? 'Olá! Aqui é o assistente do Rhuann. Pode me perguntar o que quiser sobre os planos que você cotou.' : 'Olá! Aqui é o assistente do Rhuann. Para eu falar dos preços, digite as idades no cotador. Mas já pode me perguntar sobre carência, coparticipação ou regras da ANS.';
      lgIa.textContent = oi; estado('falando');
      IA.falar(oi).then(function(){ if(naLigacao) ouvir(); });
    }
    function encerrar(){ naLigacao = false; IA.pararFala(); if(IA.ouvirUmaVez.parar) IA.ouvirUmaVez.parar(); tela.hidden = true; document.body.style.overflow = ''; bLigar.focus(); }
    function ouvir(){
      if(!naLigacao) return; estado('ouvindo');
      var inicio = Date.now();
      IA.ouvirUmaVez().then(function(texto){
        if(!naLigacao) return;
        if(!texto){
          if(Date.now() - inicio < 700){ estado('pausa'); return; }
          silencios++;
          if(silencios === 3){ estado('falando'); var m = 'Ainda está aí? Se quiser, pode perguntar. Ou toque em encerrar.'; lgIa.textContent = m; IA.falar(m).then(ouvir); return; }
          if(silencios >= 5){ estado('pausa'); return; }
          return ouvir();
        }
        silencios = 0; lgVoce.textContent = texto; lgIa.textContent = '';
        addMsg(texto, 'user'); var b = bolhaBot(); estado('pensando');
        obterResposta(texto, function(p){ b.corpo.textContent = p; }, true).then(function(res){
          fecharBolha(b, res, texto);
          if(!naLigacao) return;
          var fala = res.zap ? 'Essa eu prefiro não responder sem ter certeza. Deixei um botão na conversa para você mandar a pergunta para o Rhuann no WhatsApp. Quer perguntar mais alguma coisa?' : res.texto;
          lgIa.textContent = fala; estado('falando'); IA.falar(fala).then(ouvir);
        });
      });
    }
    bLigar.onclick = abrirLigacao;
    tela.querySelector('.lig-fim').onclick = encerrar;
    lgFalar.onclick = function(){ silencios = 0; ouvir(); };
    document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && naLigacao) encerrar(); });

    (opts.sugestoes || []).forEach(function(s){
      var b = document.createElement('button'); b.type = 'button'; b.textContent = s;
      b.onclick = function(){ if(/hospital que eu uso/i.test(s)){ q('perg').value = 'O hospital '; q('perg').focus(); return; } perguntar(s); };
      q('sug').appendChild(b);
    });
    addMsg(opts.boasVindas || 'Olá! Sou o assistente do Rhuann. Pergunte sobre os planos, carência, coparticipação, Rol da ANS ou se um hospital atende.', 'bot');
    q('form').addEventListener('submit', function(e){ e.preventDefault(); var i = q('perg'); perguntar(i.value); i.value = ''; });

    var pararMic = null;
    function ajustarMic(){ var ok = IA.temMicrofone(); mic.style.display = ok ? '' : 'none'; bLigar.style.display = ok ? '' : 'none'; }
    ajustarMic(); IA.iniciar().then(ajustarMic);
    mic.onclick = function(){
      if(pararMic){ pararMic(); pararMic = null; return; }
      pararMic = IA.ouvir(function(texto){ autoVoz.checked = true; perguntar(texto); }, function(e){
        if(e === 'ouvindo') mic.textContent = '⏹ Parar'; else { mic.textContent = '🎤 Falar'; pararMic = null; }
        if(e === 'erro') addMsg('Não consegui usar o microfone. Verifique a permissão ou digite sua pergunta.', 'bot');
      });
    };
    if('speechSynthesis' in window) speechSynthesis.getVoices();
    return { perguntar:perguntar, historico:historico };
  }

  global.Assistente = { responder: responder, montar: montar };
})(typeof window !== 'undefined' ? window : globalThis);
