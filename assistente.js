/* Assistente de dúvidas compartilhado (cotador e proposta).
   Responde com a IA quando ela está ligada; sem IA, usa as respostas prontas abaixo. */
(function(global){
  'use strict';
  var M = global.Motor;
  /* ---------- hospitais por operadora e por região ---------- */
  var ZONAS = {
    'Centro': ['bela vista','b vista','centro','se','liberdade','consolacao','santa cecilia','vila buarque','higienopolis','cambuci','aclimacao','bras','caninde','republica','pari','canindé','luz','bom retiro','glicerio'],
    'Zona Sul': ['brooklin paulista','brooklin','campo belo','cantinho do ceu','capao redondo','chacara santo antonio','ibirapuera','indianopolis','moema','ipiranga','jardim leonor','jardim umuarama','paraiso','shopping paulista','santo amaro','saude','vila da saude','vila clementino','vila congonhas','vila mariana','vila nova conceicao','vila parque jabaquara','jabaquara','jardim das acacias','jardim campo grande','vila firmiano pinto','vila monumento','morumbi','campo limpo','interlagos','socorro','jardim angela','grajau','parelheiros','cidade ademar','vila andrade','sacoma','cursino','cidade dutra','pedreira','jardim sao luis','americanopolis'],
    'Zona Oeste': ['butanta','cerqueira cesar','jardim america','jardim paulista','lapa','perdizes','pinheiros','sumarezinho','vila pompeia','pompeia','vila romana','agua branca','vila jaguara','vila progredior','cidade jardim','real parque','itaim bibi','vila olimpia','barra funda','vila leopoldina','alto de pinheiros','rio pequeno','jaguare','vila sonia','raposo tavares','vila madalena'],
    'Zona Norte': ['carandiru','jardim sao paulo','parada inglesa','parque novo mundo','santana','tucuruvi','vila maria alta','vila maria','agua fria','jardim jaragua','jardim jaragua, sao domingos','sao domingos','pirituba','casa verde','freguesia do o','limao','brasilandia','cachoeirinha','mandaqui','vila guilherme','vila medeiros','jacana','tremembe','perus','jaragua','vila nova cachoeirinha','imirim','lauzane paulista'],
    'Zona Leste': ['alto da mooca','analia franco','belenzinho','ermelino matarazzo','itaquera','mooca','penha de franca','penha','quarta parada','sao mateus','sao miguel paulista','tatuape','vila alpina','vila campanela','vila formosa','vila gomes cardim','vila matilde','vila prudente','vila regente feijo','cidade nitro operaria','colonia zona leste','jardim helena','jardim belem','jardim pedro jose nunes','jardim santa terezinha','jardim santa terezinha, zona leste','vila iolanda/lajeado','vila carmosina','guaianases','itaim paulista','aricanduva','cidade tiradentes','sapopemba','agua rasa','belem','parque do carmo','iguatemi','lajeado','vila curuca','vila jacui','cangaiba','ponte rasa','artur alvim','carrao','cidade lider','jose bonifacio','sao lucas','vila ema','penha de franca'],
    'ABC': ['santo andre','sao bernardo do campo','sao bernardo','sao caetano do sul','sao caetano','diadema','maua','ribeirao pires'],
    'Grande SP': ['aruja','barueri','cabreuva','caieiras','cajamar','carapicuiba','cotia','ferraz de vasconcelos','franco da rocha','guararema','guarulhos','itapecerica da serra','itapevi','itaquaquecetuba','itupeva','jandira','osasco','suzano','taboao da serra','mogi das cruzes','santa isabel']
  };
  var ZONA_DE = {}; Object.keys(ZONAS).forEach(function(z){ ZONAS[z].forEach(function(b){ ZONA_DE[M.norm(b)] = z; }); });
  var OPS = [['Alice',/\balice\b/],['Hapvida',/hapvida|notredame|intermedica|gndi/],['SulAmérica Saúde',/sul ?america/],['MedSênior',/med ?senior/],['Amil',/\bamil\b/],['Bradesco Saúde',/bradesco/],['Porto Saúde',/\bporto\b/],['MedTour Saúde',/med ?tour/],['Transmontano Saúde',/tr[ae]n?smontano|trasmontano/],['Prevent Sênior',/\bprevent\b|prevent senior/],['São Miguel Saúde',/sao miguel(?! paulista)/],['São Cristóvão Saúde',/sao cristovao/]];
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
    if(/carencia|quanto tempo|prazo|cobre|cobertura/.test(q)) return null;
    q = q.replace(/\b(avenida |av )?paulista\b/, 'bela vista').replace(/pronto.?socorro/g, 'pronto atendimento');
    var op = null; OPS.forEach(function(o){ if(!op && o[1].test(q)) op = o[0]; });
    var zona = null;
    var mz = q.match(/zona (sul|norte|leste|oeste)/); if(mz) zona = 'Zona ' + mz[1].charAt(0).toUpperCase() + mz[1].slice(1);
    else if(/\bcentro\b|regiao central/.test(q)) zona = 'Centro';
    else if(/\babc\b/.test(q)) zona = 'ABC';
    else if(/grande (sp|sao paulo)/.test(q)) zona = 'Grande SP';
    var bairro = null;
    if(!zona){ Object.keys(ZONA_DE).sort(function(a,b){ return b.length - a.length; }).forEach(function(b){ if(!bairro && b.length > 3 && b !== 'centro' && b !== 'se' && (' ' + q + ' ').indexOf(' ' + b + ' ') !== -1) bairro = b; }); }
    var pedeLista = /quais|lista|onde|hospita|perto|proximo|regiao|bairro|unidade|pronto socorro|maternidade|clinica|atende|\bmoro\b/.test(q);
    if(!pedeLista || (!op && !zona && !bairro)) return null;
    if(global.RegrasOps && RegrasOps.tema(q) && !/hospita|unidade|perto|proximo|zona|bairro|regiao|maternidade|pronto socorro|clinica|laborat/.test(q)) return null;
    if(op && !zona && !bairro){
      var t0 = q; OPS.forEach(function(o){ t0 = t0.replace(o[1], ' '); });
      var tt = termoHospital(t0.replace(/\b(cobre|o|a|hospital|hospitais|tem|atende)\b/g, ' ').replace(/\s+/g, ' ').trim());
      if(tt && tt.length > 3 && !/^(quais|qual|lista|todos|onde|rede)$/.test(tt)){
        var ex = Object.keys(HOSPITAL_DB).map(function(k){ return { name: HOSPITAL_DB[k].display }; });
        if((M.redeTem(ex, tt) || []).length) return null;
      }
    }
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
    [/\b(avo|avos|vo|vovo|vovos|bisav\w*|neto|neta|netos|netas|sogr\w*|irma|irmao|irmas|irmaos|tio|tia|tios|sobrinh\w*|prim[oa]s?|cunhad\w*|entead\w*|namorad\w*|genro|nora|pai|mae|pais|madrasta|padrasto)\b/,
     function(c, q){
       var idade = (q.match(/\b(\d{2,3}) anos\b/) || [])[1];
       var t = 'Dá para incluir, mas depende da operadora e do tipo de plano. Cônjuge ou companheiro(a) e filhos todas aceitam. Pais, avós, netos, irmãos, sogros, genro e nora só algumas operadoras aceitam como dependentes, em geral no plano empresarial, pedindo documento que comprove o parentesco. No plano individual ou familiar, costuma entrar só a família mais próxima.';
       t += '\nSe a operadora não aceitar o parente como dependente, ele pode ter um plano próprio no nome dele, ou entrar no plano empresarial se for sócio ou funcionário da empresa.';
       if(idade && +idade >= 59 || /\b(avo|avos|vo|vovo|vovos|bisav)/.test(q)) t += '\nIdade não impede: pela Lei 9.656 ninguém pode ser recusado por causa da idade ou de doença. Para 59 anos ou mais, o preço é o da última faixa, e doenças que a pessoa já tem entram na declaração de saúde.';
       return t + '\nMe diga a idade da pessoa (ou coloque ela no campo de idades lá em cima) para ver o preço. O Rhuann confere quais operadoras aceitam esse parentesco.';
     }],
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

  function opsDe(c, q){
    var nomeada = null; OPS.forEach(function(o){ if(!nomeada && o[1].test(q)) nomeada = o[0]; });
    if(nomeada) return [nomeada];
    var base = c.foco ? c.planos : (c.todos && c.todos.length ? c.todos : c.planos);
    return (base || []).map(function(p){ return p.opLabel; }).filter(function(x, i, a){ return x && a.indexOf(x) === i; });
  }
  // regras de cada operadora (manuais), quando a pergunta é sobre carência, dependentes, coparticipação etc.
  function regrasDaOperadora(q, c, pergunta){
    if(!global.RegrasOps) return null;
    var tm = RegrasOps.tema(q); if(!tm) return null;
    var ops = opsDe(c, q); if(!ops.length) return null;
    var com = ops.filter(function(o){ return RegrasOps.REGRAS[o] && RegrasOps.REGRAS[o][tm]; });
    var sem = ops.filter(function(o){ return com.indexOf(o) === -1; });
    if(!com.length) return null;
    var defin = '';
    if(/o que (e|eh|significa|sao)|como funciona/.test(q)){
      for(var i = 0; i < FAQ.length; i++) if(FAQ[i][0].test(q)){ defin = typeof FAQ[i][1] === 'function' ? FAQ[i][1](c, q) : FAQ[i][1]; break; }
    }
    var nomeada = OPS.some(function(o){ return o[1].test(q); });
    var geral = !nomeada && !c.foco && com.length > 1;
    if(geral && !defin){
      var INTRO = {
        vidas: 'No plano empresarial (PME), a empresa contrata para sócios e funcionários, e eles podem incluir a família. MEI pode contratar na maioria das operadoras, em geral com 6 meses de CNPJ. Empresa recém-aberta (LTDA) costuma poder contratar logo. Cada operadora tem um mínimo de pessoas:',
        carencia: 'Carência é o tempo de espera para usar alguns serviços: no máximo 24 horas para urgência, 300 dias para parto e 180 dias para o resto (regra da ANS). Quem vem de outro plano pode ter redução. Por operadora:',
        copart: 'Coparticipação é um valor pequeno que você paga quando usa consultas e exames, em troca de uma mensalidade menor. Por operadora:',
        reembolso: 'Reembolso é quando você usa um médico fora da rede e a operadora devolve parte do valor, até o limite do plano. Nem todo plano tem. Por operadora:',
        cancelamento: 'No plano empresarial, o contrato tem vigência mínima de 12 meses; depois pode ser cancelado com aviso de 60 dias. No individual, você cancela quando quiser, sem multa. Por operadora:',
        implantacao: 'O plano começa a valer depois que a operadora aprova a proposta e o primeiro pagamento é feito; a análise costuma levar de 2 a 20 dias, conforme a operadora. Por operadora:',
        documentos: 'Em geral: documento com foto e CPF de todos, comprovante de endereço, certidões dos dependentes e, na empresa, cartão CNPJ, contrato social e o vínculo dos funcionários. Por operadora:',
        odonto: 'Na maioria dos planos o dentista não vem incluso e pode ser contratado à parte. Por operadora:',
        dependentes: 'Em todas as operadoras entram cônjuge ou companheiro(a) e filhos. Outros parentes dependem da operadora:',
        abrangencia: 'Abrangência é onde o plano funciona. Por operadora:'
      };
      defin = INTRO[tm] || '';
    }
    var corta = function(t){ if(!geral) return t; var f = String(t).replace(/\.\s+/g, '.\u0001').split('\u0001'); var o = ''; for(var i = 0; i < f.length && (o + f[i]).length < 150; i++) o += (o ? ' ' : '') + f[i]; if(!o){ o = String(t).slice(0, 140).replace(/\s+\S*$/, '') + '…'; } return o; };
    var nomePlano = function(o){ var p = c.foco && (c.planos || []).filter(function(x){ return x.opLabel === o; })[0]; return p ? 'No ' + p.nome : 'Na ' + o; };
    var querIncluir = /colocar|coloca|incluir|inclui|inclusao|aceita|entrar|entra |entra$|dependente|agregad|botar|por no plano|pode ter|consigo/.test(q);
    if(tm === 'dependentes' && !querIncluir) return null;
    var veredito = tm === 'dependentes' ? com.map(function(o){ return RegrasOps.aceitaParente(o, q); }).filter(Boolean) : [];
    if(veredito.length){
      var nenhuma = veredito.every(function(v){ return / não aceita /.test(v); });
      if(nenhuma) veredito.push('Alternativa: essa pessoa pode ter um plano no nome dela (o Rhuann cota um individual ou familiar), ou entrar no plano empresarial se for sócia ou funcionária da empresa. Idade não impede a contratação.');
      defin = veredito.join('\n') + (defin ? '\n\n' + defin : '') + '\n\nDetalhes:';
    }
    var corpo = com.map(function(o){ return (geral ? '• ' + o : nomePlano(o)) + ': ' + corta(RegrasOps.REGRAS[o][tm]); }).join(geral ? '\n' : '\n\n');
    var resto = sem.length ? '\n\nPara ' + listaNomes(sem) + ', ainda não tenho o manual: vale a regra geral da ANS, e o Rhuann confirma.' : '';
    var dica = geral ? '\n\nQuer o detalhe de uma operadora? É só perguntar, por exemplo: "' + ({carencia:'carência', copart:'coparticipação', reembolso:'reembolso', cancelamento:'cancelamento', implantacao:'quando começa a valer', documentos:'documentos', odonto:'dentista', dependentes:'quem pode entrar', abrangencia:'abrangência', vidas:'mínimo de vidas'}[tm] || tm) + ' da ' + com[0] + '".' : '';
    return (defin ? defin + '\n\n' : '') + corpo + resto + dica + '\nRegras dos manuais e cursos das operadoras (nov/2026); a aprovação depende da análise da operadora.';
  }

  // perguntas comuns de leigo que precisam vir antes das regras por operadora
  var CIDADES_RE = [
    [/guarulhos|osasco|santo andre|sao bernardo|sao caetano|diadema|maua|barueri|carapicuiba|taboao|cotia|itapevi|embu|ferraz|poa|itaquaquecetuba|suzano|mogi das cruzes|franco da rocha|caieiras|santana de parnaiba|grande sp|grande sao paulo|\babc\b/, 'gsp', 'na Grande SP'],
    [/campinas|jundiai|sorocaba|santos|sao vicente|praia grande|guaruja|ribeirao preto|sao jose dos campos|taubate|americana|piracicaba|limeira|bauru|interior|litoral/, 'int', 'no interior ou litoral de SP'],
    [/rio de janeiro|niteroi|minas|belo horizonte|parana|curitiba|bahia|salvador|outro estado|nordeste|santa catarina|goias|brasilia/, 'out', 'em outro estado']
  ];
  // campanhas com data de validade: somem sozinhas depois do fim
  var CAMPANHAS = [
    ['Amil', '2026-12-31', 'Amil: 50% de desconto na 1ª e na 2ª mensalidade dos planos elegíveis, para vendas até 31/12/2026.'],
    ['Porto Saúde', '2026-12-07', 'Porto (empresas de 3 a 99 vidas): 50% de desconto na 1ª e na 2ª fatura em planos elegíveis (Linha Porto Saúde a partir do P320, Tradicional a partir do Prata Mais, Pro a partir do Ouro Pro), ou 50% na 2ª fatura nos demais, até 07/12/2026.'],
    ['Alice', '2026-12-04', 'Alice: condições especiais prorrogadas até 04/12/2026.']
  ];
  function campanhasAtivas(ops){
    var hoje = new Date().toLocaleDateString('sv-SE');
    return CAMPANHAS.filter(function(x){ return x[1] >= hoje && (!ops || !ops.length || ops.indexOf(x[0]) !== -1); }).map(function(x){ return x[2]; });
  }
  function opsNomeadas(q){ return OPS.filter(function(o){ return o[1].test(q); }).map(function(o){ return o[0]; }); }
  function resumoOperadora(op, todos){
    var ps = todos.filter(function(p){ return p.opLabel === op; }).sort(function(a, b){ return a.total - b.total; });
    var R = global.RegrasOps && RegrasOps.REGRAS[op] || {};
    var maiorR = ps.reduce(function(m, p){ return Math.max(m, p.rede ? p.rede.length : 0); }, 0);
    var t = op + ': ';
    if(ps.length) t += ps.length + (ps.length === 1 ? ' plano' : ' planos') + ' na sua cotação, a partir de ' + M.fmt(ps[0].total) + ' por mês' + (maiorR ? ', com até ' + maiorR + ' hospitais e unidades na rede' : '') + '.';
    else t += 'não apareceu na sua cotação (pode ser por idade, número de pessoas ou tipo de plano).';
    if(R.reembolso) t += ' Reembolso: ' + (/n[ãa]o t[eê]m|sem reembolso|n[ãa]o informa|n[ãa]o h[áa] reembolso/i.test(R.reembolso) ? 'não tem.' : 'tem, dentro dos limites do plano.');
    return t;
  }
  var EXTRA = [
    [/(posso|da pra|consigo) usar (logo|na hora|no mesmo dia|amanha|hoje)|usar imediatamente/, 'Urgência e emergência você já pode usar 24 horas depois do início do plano. Consultas e exames costumam liberar entre 24 horas e 30 dias, e internação em até 180 dias, conforme a operadora. Quem vem de outro plano pode ter essas carências reduzidas. Pergunte "qual a carência da Porto?" (ou de outra operadora) para ver os prazos exatos.'],
    [/fiz (uma )?cirurgia|ja (fiz|operei)|tive (um |uma )?(cancer|infarto|avc|derrame)|declara(r|cao) (de )?(doenca|saude)|preciso (contar|falar|declarar)|mentir|omitir|esconder (a )?doenca|nao contar (a )?doenca/, 'Na contratação você preenche a declaração de saúde, dizendo as doenças que já sabe que tem. É obrigatório e precisa ser verdadeiro: se a operadora provar que alguém omitiu uma doença de propósito, pode pedir à ANS para suspender ou cancelar o contrato. Declarar não impede de contratar: para doença já existente pode haver cobertura parcial temporária (CPT) de até 24 meses, só para cirurgias, UTI e procedimentos de alta complexidade ligados a ela. Consultas, exames e o resto seguem normais.'],
    [/(mais de|acima de|depois dos|com) (50|55|59|60|65|70|75|80)( anos)?\b|limite de idade|idade maxima|idade limite|velho demais|muito velho/, 'Não existe idade máxima para contratar: pela Lei 9.656, ninguém pode ser recusado por causa da idade. O que muda é o preço, que sobe por faixa de idade até os 59 anos (depois disso não há mais aumento por idade, só o reajuste anual). Para quem tem 44 anos ou mais, há planos pensados para essa idade, como MedSênior e Prevent Sênior, além das outras operadoras. Algumas operadoras têm limite de idade só para incluir certos parentes como dependentes.'],
    [/(abri|abriu|abrimos) (a )?empresa|empresa (nova|recem aberta|aberta (ha|faz) pouco)|cnpj novo|cnpj (de|com) (1|2|3|um|dois|tres) mes/, 'Dá para contratar com empresa recém-aberta em várias operadoras. LTDA e outras sociedades costumam poder contratar logo após a abertura (Hapvida e MedSênior, por exemplo). MEI normalmente precisa de 6 meses de CNPJ, e a Porto pede pelo menos 3 meses de empresa aberta. Se ainda não der pelo CNPJ, existem planos individuais e familiares.'],
    [/^(plano )?(pessoa fisica|individual|familiar|pf)\??$|plano (pessoa fisica|individual|familiar|pra (mim e )?(minha )?familia|sem cnpj)|nao tenho cnpj/, 'Sem CNPJ, você contrata um plano individual ou familiar, no seu nome. No cotador, escolha "Para mim e minha família" lá em cima. As opções de pessoa física aqui são Hapvida, São Cristóvão, Trasmontano, São Miguel (a partir de 44 anos), MedSênior e Prevent Sênior (a partir de 44 anos também têm opções). No individual você pode cancelar quando quiser e o reajuste anual é limitado pela ANS. Para quem tem CNPJ (até MEI), o plano empresarial costuma ser mais barato e tem mais operadoras.'],
    [/(escolher|escolho) (o )?(meu )?medico|meu medico (atende|aceita|e credenciado|esta na rede)|medico (que eu (ja )?uso|de confianca)|medico particular/, 'Cada plano tem uma rede de médicos, clínicas e hospitais. Se o seu médico for credenciado no plano, você continua com ele sem pagar nada a mais. Se ele não for, só os planos com reembolso devolvem parte da consulta: entre os do cotador, Bradesco, SulAmérica e alguns planos da Porto têm reembolso. Me mande o nome do médico ou da clínica pelo WhatsApp que o Rhuann confere se ele atende no plano que você quer.'],
    [/como (faco|faz|eu faco) (pra|para) (fechar|contratar|assinar)|como (contrato|fecho|assino)|quero (contratar|fechar|assinar)|proximo passo/, 'É simples: 1) escolha um ou mais planos aqui no cotador; 2) toque em "Receber minha proposta completa" e deixe seu nome e WhatsApp; 3) o Rhuann te manda a proposta e a lista de documentos; 4) você assina pelo celular; 5) a operadora analisa (de 2 a 20 dias, conforme a operadora) e o plano começa a valer. Você não paga nada antes da aprovação, a não ser que a operadora peça o primeiro boleto junto com a proposta.'],
    [/taxa de (adesao|implantacao|cadastro|inscricao)|tem taxa/, 'Na maioria dos planos não há taxa de adesão. As exceções que conheço: São Cristóvão cobra R$ 30 na segunda mensalidade e a Hapvida empresarial cobra R$ 25 de implantação por proposta. A Prevent Sênior é isenta de taxa de adesão.'],
    [/desempregad|perdi (o|meu) emprego|sem emprego|fiquei sem trabalho/, 'Se você saiu da empresa sem justa causa e pagava parte do plano, pode continuar nele pagando o valor integral por um terço do tempo em que contribuiu (de 6 a 24 meses). Se não for o caso, dá para contratar um plano individual ou familiar no seu nome; escolha "Para mim e minha família" lá em cima para ver os preços. Se você tiver MEI, o plano empresarial costuma sair mais barato.'],
    [/aposentad/, 'O aposentado que pagava parte do plano da empresa por 10 anos ou mais pode continuar nele, pagando o valor integral, por tempo indeterminado; com menos de 10 anos, por um ano para cada ano de contribuição (art. 31 da Lei 9.656). Também pode contratar um plano novo: não há idade máxima para contratar.'],
    [/(tem|qual|alguma|existe|tem algum) (desconto|promocao|campanha)(?! (em|na|de|para) farm)|desconto na (primeira|1)|mais barato no comeco/, function(c){ var ops = (c.todos || []).map(function(p){ return p.opLabel; }); var a = campanhasAtivas(ops); return a.length ? 'Campanhas em andamento nas operadoras da sua cotação (o Rhuann confirma se o seu plano entra):\n• ' + a.join('\n• ') : 'No momento não tenho campanha de desconto ativa cadastrada para as operadoras da sua cotação. As operadoras lançam campanhas com frequência; o Rhuann te avisa se aparecer alguma para o seu plano.'; }],
    [/(voce|vc|tu) (e|eh) (um )?(robo|bot|ia|humano|gente|pessoa|real)|(e|eh) (um )?(robo|bot)\b|falando com (um )?(robo|humano|pessoa)/, 'Sou o assistente virtual do cotador do Rhuann Carvalho, corretor de planos de saúde. Respondo dúvidas sobre os planos, regras e hospitais na hora. Para a proposta, negociação e casos especiais, o Rhuann te atende pessoalmente pelo WhatsApp.'],
    [/falar com (o )?(corretor|rhuann|alguem|atendente|humano|pessoa)|me (liga|ligue|chama)|(seu|qual o|teu) (whatsapp|zap|telefone|numero|contato)|quem (e|eh) (o )?rhuann/, { t: 'O Rhuann Carvalho é corretor de planos de saúde em São Paulo e atende pelo WhatsApp (11) 98609-4177. Toque no botão abaixo para mandar a sua mensagem direto para ele:', zap: true, contato: true }],
    [/(seguro|seguranca|confiavel|confiaveis|golpe|e verdade|e serio).*(dados|passar|voces|site|isso)|(meus )?dados (estao )?seguros|lgpd|confiaveis/, 'Sim. O cotador não pede CPF nem dados de saúde para mostrar os preços. Seu nome e WhatsApp só são usados para o Rhuann te mandar a proposta, como explica a política de privacidade (LGPD), e você pode pedir para apagar seus dados quando quiser. A contratação é feita direto com a operadora, com contrato registrado na ANS.'],
    [/\bapp\b|aplicativo|clube de vantage|desconto (em|na) farmacia|farmacia|(?:^|[^ ]|(?:^|[^o]|(?:^|[^t])o|(?:^|[^s])to|(?:^|[^u])sto|(?:^|[^c])usto) )beneficio/, function(c){ var R = global.RegrasOps ? RegrasOps.REGRAS : {}; var ops = (c.todos || []).map(function(p){ return p.opLabel; }).filter(function(x, i, a){ return a.indexOf(x) === i; }); var l = ops.filter(function(o){ return R[o] && R[o].abrangencia && /benef|aplicativo|app|farm|clube|telemedicina/i.test(R[o].abrangencia); }).map(function(o){ var t = R[o].abrangencia; var i = t.search(/Benef/i); return '• ' + o + ': ' + (i >= 0 ? t.slice(i) : t).slice(0, 200); }); return 'Quase todas as operadoras têm aplicativo com carteirinha digital, guia da rede e agendamento. Benefícios extras que tenho cadastrados:\n' + (l.length ? l.join('\n') : '• O Rhuann confirma os benefícios do plano escolhido.'); }],
    [/plano regional|regional ou nacional|nacional ou regional|o que (e|eh) (plano )?(regional|nacional)|(cobre|funciona|atende) (o )?brasil (todo|inteiro)|todo o brasil/, 'Plano nacional funciona no Brasil todo, na rede da operadora em cada estado. Plano regional ou municipal funciona só numa região (por exemplo, a Grande São Paulo); fora dela, só urgência e emergência em alguns casos. O regional costuma ser mais barato. No cotador, a abrangência aparece no nome ou nas informações de cada plano; pergunte "a Amil é nacional?" para ver uma operadora.'],
    [/exterior|fora do (brasil|pais)|internacional|outro pais|viagem internacional/, 'Os planos de saúde do Brasil cobrem atendimento só dentro do país. Alguns, como os da Bradesco Saúde e da MedSênior, incluem assistência em viagem, mas para fora do Brasil o recomendado é contratar um seguro viagem.'],
    [/segmentacao|so (hospitalar|ambulatorial)|plano (hospitalar|ambulatorial)|ambulatorial|hospitalar sem/, 'Segmentação é o que o plano cobre. Ambulatorial: consultas, exames e terapias, sem internação. Hospitalar: internações e cirurgias, sem consultas eletivas. Hospitalar com obstetrícia: inclui parto. Referência: o mais completo, com tudo. Os planos do cotador são, na maioria, ambulatorial + hospitalar com obstetrícia (a Prevent Sênior não cobre parto).'],
    [/(empresa|patrao|chefe) (paga|pagar|banca) (metade|parte|tudo|uma parte)|desconta(r|do)? (da|na|em) folha|funcionario (pode )?pagar (a parte|sua parte|parte)|coparticipacao do funcionario|contributario/, 'Pode. A empresa escolhe quanto paga: tudo, metade ou outra parte, e o restante é descontado do salário do funcionário (com autorização dele). Detalhe importante: o funcionário que paga uma parte ganha o direito de continuar no plano depois de sair da empresa (demitido sem justa causa ou aposentado), pagando o valor integral. Se a empresa paga tudo, esse direito não existe.'],
    [/bronze|prata|ouro|diamante|platina|black|(diferenca|muda) (entre|de|do) (um )?plano/, 'Os nomes (Bronze, Prata, Ouro, Diamante, Black...) indicam o nível do plano dentro da mesma operadora. Quanto mais alto, maior costuma ser a rede de hospitais, a chance de ter apartamento e o valor de reembolso, e maior o preço. As coberturas do Rol da ANS são as mesmas em todos. Abra a operadora na lista para comparar a rede de cada um, ou use "Comparar lado a lado".'],
    [/cesarea|cesariana|parto normal|(cobre|tem|inclui) (o )?parto|plano com (obstetricia|parto)|quero (plano com )?obstetricia/, 'Parto normal e cesárea são cobertos nos planos com obstetrícia (a maioria do cotador; a Prevent Sênior não cobre parto), depois da carência de até 300 dias. Urgências da gravidez são atendidas após 24 horas. O bebê inscrito em até 30 dias do nascimento entra sem carência.'],
    [/(quero|pretendo|planejo|penso em) (ter|engravidar|um) (filho|bebe|neném|nenem)|engravidar/, 'Boa ideia contratar antes: o parto tem carência de até 300 dias, então o ideal é ter o plano com obstetrícia uns 10 meses antes do parto. Pré-natal (consultas e exames) libera bem antes. Quem já tem plano com obstetrícia há mais tempo pode aproveitar a carência ao trocar, dependendo da operadora. O bebê entra sem carência se for incluído em até 30 dias do nascimento.'],
    [/namorad/, 'Namorado(a) entra como companheiro(a) se vocês tiverem união estável, comprovada por escritura em cartório ou documentos que mostrem a vida em comum (como conta conjunta ou mesmo endereço). Sem essa comprovação, a pessoa pode ter um plano próprio. Pergunte "a Porto aceita minha esposa?" para ver uma operadora.'],
    [/(pior|melhor) operadora|qual operadora (e|eh) (a )?(melhor|pior|boa)|operadora (boa|ruim)/, 'Não faço ranking de operadora, porque a melhor depende do que você precisa: os hospitais que você usa, quanto quer pagar e onde mora. Algumas dicas: veja se o hospital que você não quer perder está na rede, compare o valor total no ano (mensalidade + coparticipação) e confira o índice de reclamações da operadora no site da ANS. Use o botão "Me ajuda a escolher" que eu te mostro o plano que mais combina com você.'],
    [/mais hospita|maior rede|rede maior|melhor rede|mais completo|mais rede/, function(c){ var t = (c.todos || []).filter(function(p){ return p.rede; }).sort(function(a, b){ return b.rede.length - a.rede.length || a.total - b.total; }).slice(0, 3); return t.length ? 'Os planos com mais hospitais e unidades na sua cotação:\n' + t.map(function(p){ return '• ' + p.nome + ': ' + p.rede.length + ' na rede, ' + M.fmt(p.total) + ' por mês'; }).join('\n') + '\nMais rede costuma custar mais. Quer saber se algum hospital específico está na rede?' : null; }]
  ];

  function prioritarias(q, c, qc){
    var todos = c.todos || c.planos || [];
    // definição pura ("o que é carência?") antes das regras de cada operadora
    if(/^(o ?que|oque) (e|eh|significa|quer dizer|sao)\b/.test(qc || q) && !OPS.some(function(o){ return o[1].test(q); })){
      for(var i = 0; i < FAQ.length; i++) if(FAQ[i][0].test(q)) return typeof FAQ[i][1] === 'function' ? FAQ[i][1](c, q) : FAQ[i][1];
    }
    if(/^(o ?que|oque) (e|eh|significa|quer dizer)\b.*carencia/.test(qc || q)){
      return 'Carência é o tempo que você espera, depois de contratar, para usar alguns serviços do plano. Os prazos máximos da ANS são: 24 horas para urgência e emergência, 300 dias para parto e 180 dias para o resto (consultas, exames, internações). Na prática, as operadoras costumam dar prazos menores, como consultas em 15 a 30 dias. Quem vem de outro plano pode ter a carência reduzida ou zerada. Se quiser, pergunte a carência de uma operadora específica, por exemplo: "qual a carência da Porto?".';
    }
    // quantidade de funcionários / vidas na empresa
    var mN = q.match(/(\d{1,5}) (funcionarios|colaboradores|empregados|vidas|pessoas|socios)/);
    if(mN && /funcionari|colaborador|empregad|vidas|empresa|cnpj|colocar|incluir|tenho|somos|quiser/.test(q)){
      var n = +mN[1], R = global.RegrasOps ? RegrasOps.REGRAS : {};
      var opsF = c.foco && c.planos.length ? c.planos.map(function(p){ return p.opLabel; }) : (c.todos || []).map(function(p){ return p.opLabel; });
      opsF = opsF.filter(function(x, i, a){ return x && a.indexOf(x) === i; });
      var FAIXA = { 'Alice':[1,29], 'Hapvida':[1,99], 'Amil':[2,99], 'Bradesco Saúde':[3,199], 'Porto Saúde':[3,99], 'SulAmérica Saúde':[3,29], 'São Cristóvão Saúde':[2,99], 'MedSênior':[2,29] };
      var linhasF = opsF.map(function(o){ var m = FAIXA[o]; if(!m) return null; return '• ' + o + ': plano empresarial de ' + m[0] + ' a ' + m[1] + ' vidas' + (n > m[1] ? ' (com ' + n + ', vira cotação sob medida)' : n < m[0] ? ' (com ' + n + ', abaixo do mínimo)' : ' (' + n + ' cabe)'); }).filter(Boolean);
      var acima = n >= 100;
      return (acima
        ? 'Com ' + n + ' funcionários, a empresa já é de porte médio. A maioria das tabelas de empresa (PME) vai até 99 pessoas; acima disso, a operadora faz uma cotação sob medida, que tem condições próprias de preço e de carência, definidas pela operadora. Cada funcionário ainda pode incluir a família.'
        : 'Com ' + n + (n === 1 ? ' pessoa' : ' pessoas') + ', dá para contratar o plano empresarial (PME). O preço é por pessoa, conforme a faixa de idade, e cada funcionário pode incluir a família. A partir de 30 vidas, algumas operadoras podem retirar as carências, conforme a análise delas.') +
        (linhasF.length ? '\n' + linhasF.join('\n') : '') +
        '\nPara cotar, digite as idades de todos lá em cima' + (acima ? ' ou mande a lista de idades para o Rhuann pelo WhatsApp, que ele pede a cotação especial às operadoras.' : ' (pode colar separadas por vírgula).');
    }
    // atraso no pagamento
    if(/atras|nao pag|inadimpl|deixar de pagar|esquec.*pagar|dias de atraso|boleto vencido/.test(q)){
      return 'Pela regra da ANS, o plano só pode ser suspenso ou cancelado por falta de pagamento se houver pelo menos duas mensalidades em aberto, seguidas ou não, nos últimos 12 meses, e a operadora precisa avisar você de forma comprovada até o 50º dia de atraso. A mensalidade paga com atraso pode ter multa e juros. No plano empresarial, valem as regras do contrato da empresa.';
    }
    // troca de plano / portabilidade
    if(/trocar (de )?plano|mudar de plano|portabilidade|ja tenho (um )?plano|tenho (o |a )?(unimed|amil|bradesco|sulamerica|porto|hapvida|notredame|prevent|alice|medsenior|sao cristovao|golden|greenline|intermedica)\b|meu plano (atual )?(esta|ta) caro|plano (atual )?(esta|ta) caro|sair (da|do) (unimed|meu plano)/.test(q)){
      return 'Dá para trocar sem começar do zero. Existem dois caminhos: 1) portabilidade da ANS, que aproveita todas as carências, depois de 2 anos no plano atual na primeira vez (3 anos se cumpriu CPT) e de 1 ano nas próximas, para um plano de preço compatível; 2) redução de carência da própria operadora nova, que muitas oferecem para quem tem 6 a 12 meses ou mais de plano (com carta de permanência e os últimos boletos). Use o botão "Já tenho plano: vale trocar?", acima da lista de planos, para ver quanto você economiza. Não cancele o plano atual antes de o novo ser aprovado.';
    }
    // reajuste
    if(/reajust|aument|(preco|valor|mensalidade) (sobe|vai subir|muda)|sobe todo ano|fica mais caro com/.test(q) && !/copart/.test(q)){
      return 'O preço muda de dois jeitos: 1) reajuste anual, no aniversário do contrato (no individual o teto é definido pela ANS: 5,11% em 2026; no empresarial é negociado e, até 29 vidas, a operadora aplica o mesmo percentual para todas as pequenas empresas); 2) mudança de faixa de idade, quando alguém entra numa faixa nova (19, 24, 29, 34, 39, 44, 49, 54 e 59 anos). Depois dos 59 anos não há mais aumento por idade.';
    }
    // opinião sobre operadora: compara de forma neutra
    var nom = opsNomeadas(q);
    if(nom.length && /(e|eh|sao) (boa|bom|ruim|confiavel|cara|caro)|vale a pena|pior|melhor (operadora|que)|\bou\b|qual (a )?melhor|recomenda|indica|presta/.test(q) && !RegrasOps.tema(q)){
      return (nom.length > 1 ? 'Comparando as duas na sua cotação:\n' : '') + nom.map(function(o){ return '• ' + resumoOperadora(o, c.todos || []); }).join('\n') +
        '\nNão faço ranking de operadora: a melhor é a que tem os hospitais que você usa, cabe no bolso e atende onde você mora. Me diga o hospital que você quer manter que eu confiro.';
    }
    for(var x = 0; x < EXTRA.length; x++) if(EXTRA[x][0].test(q)){ var v = typeof EXTRA[x][1] === 'function' ? EXTRA[x][1](c, q) : EXTRA[x][1]; if(v) return v; }
    // cidade fora da capital
    if(global.Extras && !/hospita|clinica|laborat/.test(q)){
      for(var k = 0; k < CIDADES_RE.length; k++) if(CIDADES_RE[k][0].test(q)){
        var cod = CIDADES_RE[k][1], ops = [], foraL = [], avisos = [];
        todos.forEach(function(p){ if(ops.indexOf(p.opLabel) === -1) ops.push(p.opLabel); });
        ops.forEach(function(o){ var a = global.Extras.area(o, '', cod); if(a && a.fora) foraL.push(o + ' (' + a.fora + ')'); else if(a && a.aviso) avisos.push(o + ': ' + a.aviso.charAt(0).toLowerCase() + a.aviso.slice(1)); });
        var podem = ops.filter(function(o){ return !foraL.some(function(f){ return f.indexOf(o + ' (') === 0; }); });
        return 'Para quem mora ' + CIDADES_RE[k][2] + ':\n' + (podem.length ? 'Podem atender: ' + listaNomes(podem) + '.' : '') +
          (foraL.length ? '\nNão atendem: ' + listaNomes(foraL) + '.' : '') + (avisos.length ? '\nAtenção: ' + avisos.join('; ') + '.' : '') +
          '\n' + global.Extras.avisoCidade(cod) + (todos.length ? ' Dá para escolher a cidade no campo "Onde vocês moram", lá em cima, e a lista se ajusta.' : '');
      }
    }
    // mais barato
    if(/barat|mais em conta|menor preco|menor valor|preco mais baixo|o mais economico|preco bom|em conta/.test(q) && todos.length){
      var filtr = todos.filter(function(p){ return (!/apartamento|apto|quarto (individual|privativo)/.test(q) || p.acomodacao === 'Apartamento') && (!/enfermaria/.test(q) || p.acomodacao === 'Enfermaria') && (!/sem copart|sem coparticipacao/.test(q) || p.copart === 'sem'); });
      if(!filtr.length) filtr = todos;
      var ord = filtr.slice().sort(function(a, b){ return a.total - b.total; }).slice(0, 3);
      return 'O mais barato é o ' + ord[0].nome + ': ' + M.fmt(ord[0].total) + ' por mês (' + M.porFaixa(ord[0]) + ').' +
        (ord.length > 1 ? '\nDepois vêm: ' + ord.slice(1).map(function(p){ return p.nome + ' (' + M.fmt(p.total) + ')'; }).join(' e ') + '.' : '') +
        '\nO mais barato costuma ter rede menor e coparticipação. Quer que eu compare com o que tem mais hospitais?';
    }
    // preço de uma pessoa (pela idade ou pelo parentesco)
    if(/quanto|preco|valor|custa|pagar|paga /.test(q) && /filh|esposa|mulher|marido|mae\b|pai\b|\bvo\b|avo|sogr|irma|neto|bebe|crianca|\d{1,3} anos|pra mim|por pessoa|cada pessoa|cada um/.test(q) && todos.length){
      var idade = (q.match(/(\d{1,3}) anos/) || [])[1];
      var bi = -1;
      if(idade !== undefined){ var cs = M.countsFromAges([+idade]); bi = cs.indexOf(1); }
      var base = (c.foco ? c.planos : todos.slice().sort(function(a, b){ return a.total - b.total; })).slice(0, 4);
      if(bi >= 0){
        return 'Cada pessoa paga pela faixa de idade. Para ' + idade + ' anos (faixa ' + BANDS[bi].label + '):\n' +
          base.map(function(p){ var l = p.linhas.filter(function(x){ return x.faixa === BANDS[bi].label; })[0]; return '• ' + p.nome + ': ' + (l ? M.fmt(l.unit) : 'faixa fora desta cotação; inclua a idade lá em cima') + ' por mês'; }).join('\n');
      }
      return 'Cada pessoa paga pela faixa de idade dela (não é uma média). Na sua cotação:\n' + base.map(function(p){ return '• ' + p.nome + ': ' + M.porFaixa(p); }).join('\n') +
        '\nSe quiser o valor de alguém específico, me diga a idade.';
    }
    // forma de pagamento
    if(/cartao|\bpix\b|boleto|debito|forma de pagamento|como (eu )?pago|parcel/.test(q) && !/carteirinha/.test(q)){
      return 'A mensalidade é cobrada todo mês, normalmente por boleto ou débito automático. No plano empresarial, o boleto sai no nome da empresa. Cartão de crédito é aceito só por algumas operadoras e em alguns planos; o Rhuann confirma qual aceita no plano que você escolher. Não existe parcelamento: é sempre uma mensalidade por mês.';
    }
    // gravidez
    if(/gravid|gestante|esperando (um )?bebe|estou de [0-9]+ (semanas|meses)/.test(q) && !/recem|nasceu/.test(q)){
      return 'Todo plano com obstetrícia cobre pré-natal e parto, mas o parto tem carência de até 300 dias (cerca de 10 meses). Se a gravidez já começou antes da contratação, ela entra como condição já existente: o pré-natal é coberto depois das carências de consultas e exames, e o parto em geral fica para depois dos 300 dias. Urgências da gravidez são atendidas após 24 horas. Quem vem de outro plano com obstetrícia pode aproveitar a carência já cumprida, dependendo da operadora. O bebê, se incluído em até 30 dias do nascimento, entra sem carência.' +
        (todos.some(function(p){ return p.opLabel === 'Prevent Sênior'; }) ? '\nAtenção: a Prevent Sênior não cobre parto.' : '');
    }
    // terapias, autismo
    if(/autis|\btea\b|\baba\b|tdah|fono|psicolog|terapia ocupacional|fisioterap|sessoes|sessao/.test(q)){
      return 'Psicologia, fonoaudiologia, terapia ocupacional e fisioterapia previstas no Rol não têm limite de número de sessões. Para autismo (TEA) e outros transtornos do desenvolvimento, o plano cobre o método indicado pelo médico, como ABA, com profissionais da rede. A carência dessas terapias costuma ser de 90 a 180 dias, conforme a operadora. Em planos com coparticipação, pode haver um valor por sessão (na São Cristóvão, por exemplo, 30% até R$ 35). O Rhuann confirma quais clínicas da rede atendem perto de você.';
    }
    return null;
  }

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

  var STOP = ' estou to tou preciso precisando precisava quero queria gostaria procuro procurando busco buscando atenda atendam atender atendesse tenha tenham inclua incluam bom boa melhor perto onde eu me mim ele ela isso so oi ola cobre cobrem que tem? alguma algum o a os as um uma de do da dos das no na nos nas em e é tem ter atende atendem atendido aceita hospital hospitais clinica laboratorio lab rede plano planos esse este essa esta meu minha voces voce qual quais pelo pela para pra com sim nao por favor? ';
  function termoHospital(q){
    return q.replace(/[?!.,;:]/g, ' ').split(' ').filter(function(w){ return w.length > 1 && STOP.indexOf(' '+w+' ') === -1 && !/^(dia|tarde|noite|bom|boa|familia|vida|vidas|saude|minha|meu|meus|minhas|pra|pro|pros|pras|tudo|bem|obrigad\w*|valeu|tchau|ok|sim|nao|tanto|faz|isso|esse|essa|cancelei|tive|ja|mas|chamar|chama|pode|me|de)$/.test(w); }).join(' ');
  }
  function listaNomes(arr){ if(arr.length > 8){ arr = arr.slice(0,8).concat(['mais ' + (arr.length-8) + ' opções']); } return arr.length <= 1 ? arr.join('') : arr.slice(0,-1).join(', ') + ' e ' + arr[arr.length-1]; }
  function maisBarato(planos){ return planos.slice().sort(function(a,b){ return a.total - b.total; })[0]; }
  function maiorRede(planos){ return planos.filter(function(p){ return p.rede; }).sort(function(a,b){ return b.rede.length - a.rede.length; })[0]; }

  function responder(c, pergunta){
    var planos = c.planos, hosp = c.hosp || [], atual = c.atual || null, P = { m: c.modo };
    var todos0 = c.todos || planos;
    var qn = q0(pergunta);
    var q = M.norm(pergunta);
    var tem = function(re){ return re.test(q); };
    function hospitalCitado(){
      var opN = opsNomeadas(q); var baseH = opN.length ? todos0.filter(function(p){ return opN.indexOf(p.opLabel) !== -1; }) : todos0;
      if(opN.length && !baseH.length) baseH = todos0;
    // hospital citado pelo nome (só responde se achar o hospital de verdade)
      var qSemOp = q; OPS.forEach(function(o){ qSemOp = qSemOp.replace(o[1], ' '); }); var termo = termoHospital(qSemOp.replace(/\s+/g, ' ').trim());
      if(termo && termo.split(' ').length <= 5 && !baseH.length){
        var achadoDb = null;
        // prefere o hospital principal (ex.: Einstein Morumbi) aos centros médicos e unidades da mesma marca
        var candidatosDb = Object.keys(HOSPITAL_DB).map(function(k){ return HOSPITAL_DB[k]; }).filter(function(h){ return (M.redeTem([{ name:h.display }], termo) || []).length; });
        var secundario = function(h){ return /^(cm|ca|centro|espaco|clinica|unidade|ambulat|lab)\b/i.test(M.norm(h.display)) ? 1 : 0; };
        candidatosDb.sort(function(a, b){ return secundario(a) - secundario(b) || b.entries.length - a.entries.length; });
        achadoDb = candidatosDb[0] || null;
        if(achadoDb){
          var base = M.norm(achadoDb.display.replace(/\s*\([^()]*\)\s*$/, '')), opsH = [];
          Object.keys(HOSPITAL_DB).forEach(function(k){ var h = HOSPITAL_DB[k]; if(M.norm(h.display.replace(/\s*\([^()]*\)\s*$/, '')) === base) h.entries.forEach(function(e){ if(opsH.indexOf(e.operatorLabel) === -1) opsH.push(e.operatorLabel); }); });
          return 'Encontrei "' + achadoDb.display + '" na rede de: ' + listaNomes(opsH) + '. Nem todo plano dessas operadoras inclui esse hospital: digite as idades lá em cima e coloque o nome dele no campo de hospital para ver só os planos que atendem.';
        }
      }
      if(termo && termo.split(' ').length <= 5 && baseH.length){
        var achou = baseH.map(function(p){ return { p:p, h:M.redeTem(p.rede, termo) }; });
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
            (sim.length < baseH.length && baseH.length - sim.length <= 6 ? '\nNão encontrei em: ' + listaNomes(achou.filter(function(x){ return x.p.rede && !(x.h && x.h.length); }).map(function(x){ return x.p.nome; })) + '.' : '') +
            (semRede.length ? '\nRede a confirmar: ' + listaNomes(semRede.map(function(x){ return x.p.nome; })) + '.' : '');
        }
        var existe = Object.keys(HOSPITAL_DB).map(function(k){ return { name: HOSPITAL_DB[k].display }; });
        var noCadastro = M.redeTem(existe, termo);
        if(noCadastro && noCadastro.length && c.foco){
          return 'Não encontrei "' + String(pergunta).split(/\s+/).filter(function(w){ var n = M.norm(w); return n && (' ' + termo + ' ').indexOf(' ' + n + ' ') !== -1; }).join(' ').replace(/[?!.,]/g, '') + '" na rede ' + (planos.length > 1 ? 'dos planos escolhidos' : 'do ' + planos[0].nome) + '. Se esse hospital for importante para você, ' + (c.proposta ? 'peça ao Rhuann uma opção que o atenda.' : 'desmarque o plano e digite o nome dele no campo "Hospital que você não quer perder" para ver só os planos que atendem.');
        }
        if(noCadastro && noCadastro.length){
          return '"' + noCadastro[0].name + '" não está na rede ' + (opN.length ? 'da ' + listaNomes(opN) + ' que tenho cadastrada' : 'das opções cotadas') + '. Se esse hospital for importante, peça ao Rhuann planos que o atendam' + (opN.length ? ' ou pergunte "qual plano atende o ' + noCadastro[0].name.split(' (')[0] + '?"' : '') + '.';
        }
      }

      return null;
    }
    var foco = sobrePlanoEscolhido(qn, c);
    if(foco) return foco;
    var porRegiao = hospitaisPorRegiao(qn, c);
    if(porRegiao) return porRegiao;
    var prio = prioritarias(qn, c, q);
    if(prio) return prio;
    var hc = hospitalCitado();
    if(hc) return hc;
    var daOperadora = regrasDaOperadora(qn, c, pergunta);
    if(daOperadora) return daOperadora;
    // base para leigos primeiro: as perguntas dela são mais específicas que as respostas gerais abaixo
    for(var fi = 0; fi < FAQ.length; fi++) if(FAQ[fi][0].test(qn)) return typeof FAQ[fi][1] === 'function' ? FAQ[fi][1](c, qn) : FAQ[fi][1];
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
      if(!planos || !planos.length) return 'Para eu indicar o melhor para você, digite as idades lá em cima: com isso eu comparo preço, rede de hospitais e regras de cada operadora. Se tiver um hospital que não abre mão, me fala também.';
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
      return (c.foco ? planos : planos.slice().sort(function(a, b){ return a.total - b.total; })).map(function(p){ return p.nome + ': ' + M.fmt(p.total) + ' por mês (' + p.linhas.map(function(l){ return l.vidas + ' de ' + l.faixa + ' anos a ' + M.fmt(l.unit); }).join(', ') + ').'; }).join('\n') +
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


  var CSS = [
    '.ia-top{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap}',
    '.ia-quem{display:flex;gap:12px;align-items:center}',
    '.ia-av{flex:none;width:46px;height:46px;border-radius:15px;background:#12302C;color:#fff;display:flex;align-items:center;justify-content:center;font-family:"Schibsted Grotesk",system-ui,sans-serif;font-weight:800}',
    '.ia-quem h2{margin:0;font-size:clamp(21px,2.4vw,26px)}',
    '.ia-quem p{margin:2px 0 0;font-size:14px;color:#45605A}',
    '.ia-chat{display:flex;flex-direction:column;gap:10px;max-height:440px;overflow:auto;padding:14px;margin-top:16px;background:#F5F8F6;border-radius:18px;scroll-behavior:smooth}',
    '.ia-opc{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center;margin-top:10px}.ia-vozsel{font-size:14px;color:#45605A;display:inline-flex;align-items:center;gap:6px}.ia-vozsel[hidden]{display:none}',
    '.ia-vozsel select{font:inherit;font-size:14px;min-height:36px;border:1px solid #D5E2DC;border-radius:10px;padding:0 8px;background:#fff;color:#12302C;max-width:210px}.ia-testar{font:inherit;font-size:14px;min-height:36px;border:1px solid #D5E2DC;border-radius:10px;background:#fff;color:#12302C;padding:0 12px;cursor:pointer}',
    '.ia-msg{max-width:86%;padding:11px 15px;border-radius:18px;font-size:15.5px;line-height:1.5}.ia-msg > span{white-space:pre-line;display:block}.ia-msg br{display:none}',
    '@media(max-width:600px){.ia-av{display:none}.ia-msg{max-width:94%}.ia-top .btn{width:100%}}',
    '.ia-msg.bot{background:#fff;border:1px solid #D5E2DC;align-self:flex-start;border-bottom-left-radius:6px}',
    '.ia-msg.user{background:#12302C;color:#fff;align-self:flex-end;border-bottom-right-radius:6px}',
    '.ia-sug{display:flex;gap:8px;margin:14px 0 0;overflow-x:auto;padding-bottom:4px;scrollbar-width:thin}',
    '.ia-sug button{flex:none;border:1.5px solid #D5E2DC;background:#fff;border-radius:999px;padding:0 15px;min-height:40px;font:inherit;font-size:14px;font-weight:700;cursor:pointer;color:#12302C}',
    '.ia-sug button:hover{border-color:#12302C}',
    '.ia-ask{display:flex;gap:8px;align-items:center;margin-top:12px;background:#fff;border:1.5px solid #D5E2DC;border-radius:18px;padding:6px 6px 6px 14px}',
    '.ia-ask:focus-within{border-color:#0A8A64}',
    '.ia-ask input{flex:1;border:0;min-height:44px;padding:0;font-size:16px;outline:none;background:transparent}',
    '.ia-ask input:focus{outline:none}',
    '.ia-mic{flex:none;width:48px;height:48px;border-radius:50%;border:0;background:#DCEFE6;color:#12302C;font-size:20px;cursor:pointer;position:relative;display:inline-flex;align-items:center;justify-content:center}',
    '.ia-mic[aria-pressed="true"]{background:#C2362B;color:#fff}',
    '.ia-mic[aria-pressed="true"]::after{content:"";position:absolute;inset:-5px;border-radius:50%;border:3px solid rgba(194,54,43,.45);animation:iaPulso 1.3s ease-out infinite}',
    '@keyframes iaPulso{from{transform:scale(.9);opacity:1}to{transform:scale(1.25);opacity:0}}',
    '.ia-env{flex:none;min-height:48px !important;border-radius:14px !important}',
    '.ia-ouvindo{font-size:13.5px;color:#C2362B;font-weight:700;margin:8px 4px 0;min-height:20px}',
    '.ia-toggle{display:flex;align-items:center;gap:8px;font-size:14px;margin-top:8px;color:#45605A}.ia-toggle input{width:20px;height:20px;min-height:0;accent-color:#0A8A64}',
    '.ia-mini{min-height:36px !important;font-size:13px !important;padding:0 12px !important;margin:8px 0 0 !important;border-radius:10px !important;display:inline-flex !important}',
    '.ia-digitando span{display:inline-block;width:7px;height:7px;margin:0 2px;border-radius:50%;background:#8AA69E;animation:iaPonto 1s infinite}',
    '.ia-digitando span:nth-child(2){animation-delay:.15s}.ia-digitando span:nth-child(3){animation-delay:.3s}',
    '@keyframes iaPonto{0%,60%,100%{opacity:.3;transform:translateY(0)}30%{opacity:1;transform:translateY(-3px)}}',
    '.lig{position:fixed;inset:0;z-index:50;background:#12302C;display:flex;align-items:flex-start;justify-content:center;padding:20px;color:#fff;overflow-y:auto;-webkit-overflow-scrolling:touch}.lig-box{margin:auto 0}',
    '.lig-fala.ia div{max-height:34vh;overflow-y:auto;white-space:pre-line;overscroll-behavior:contain}',
    '.lig[hidden]{display:none}.lig-box{width:100%;max-width:440px;display:flex;flex-direction:column;align-items:center;gap:16px;text-align:center}',
    '.lig-top{font-size:14px;color:#B9D3CB}.lig-av{width:132px;height:132px;border-radius:50%;background:rgba(220,239,230,.1);display:flex;align-items:center;justify-content:center;position:relative;margin:10px 0}',
    '.lig-av span{width:96px;height:96px;border-radius:50%;background:#DCEFE6;color:#12302C;font-family:"Schibsted Grotesk",system-ui,sans-serif;font-weight:800;font-size:34px;display:flex;align-items:center;justify-content:center}',
    '.lig-av::before,.lig-av::after{content:"";position:absolute;inset:0;border-radius:50%;border:2px solid rgba(220,239,230,.5);opacity:0}',
    '.lig[data-estado="ouvindo"] .lig-av::before{animation:onda 1.6s ease-out infinite}',
    '.lig[data-estado="falando"] .lig-av::before,.lig[data-estado="falando"] .lig-av::after{animation:onda 1s ease-out infinite}.lig[data-estado="falando"] .lig-av::after{animation-delay:.5s}',
    '.lig[data-estado="pensando"] .lig-av span{animation:pulso 1s ease-in-out infinite}',
    '@keyframes onda{from{transform:scale(1);opacity:.9}to{transform:scale(1.5);opacity:0}}@keyframes pulso{50%{transform:scale(.92)}}',
    '.lig-est{font-family:"Schibsted Grotesk",system-ui,sans-serif;font-size:22px;font-weight:700;min-height:28px}.lig-fala{width:100%;background:rgba(255,255,255,.08);border-radius:16px;padding:10px 14px;text-align:left;min-height:52px}',
    '.lig-fala small{display:block;font-size:12px;color:#9DBDB3}.lig-fala div{font-size:15.5px;line-height:1.45}.lig-fala.ia{background:rgba(255,255,255,.14)}',
    '.lig-falar{background:#fff !important;color:#12302C !important;border-color:#fff !important;min-width:220px}',
    '.lig-pronto{background:#FFE066 !important;color:#12302C !important;border-color:#FFE066 !important;min-width:220px}',
    '.lig-fim{background:#C2362B;color:#fff;border:0;border-radius:999px;min-height:56px;padding:0 28px;font:inherit;font-size:16px;font-weight:700;cursor:pointer}',
    '.lig-nota{font-size:12px;color:#9DBDB3}@media (prefers-reduced-motion:reduce){.lig *,.ia-mic::after,.ia-digitando span{animation:none !important}}'
  ].join('');

  // Junta as regras das operadoras envolvidas ao contexto que vai para a IA (as regras primeiro, para não serem cortadas).
  function contextoComRegras(c, pergunta, contexto){
    var reg = global.RegrasOps ? RegrasOps.texto(opsDe(c, M.norm(pergunta))) : '';
    if(!reg) return contexto;
    reg = 'REGRAS DAS OPERADORAS (manuais oficiais, use para perguntas sobre estas operadoras):\n' + reg.slice(0, 9000);
    return reg + '\n\n' + String(contexto || '').slice(0, 15500 - reg.length);
  }

  // opts: { raiz, ctx() -> {planos,todos,modo,hosp,atual}, contexto() -> texto para a IA, nome, sugestoes, aoPerguntar }
  function montar(opts){
    var raiz = opts.raiz;
    if(!document.getElementById('ia-css')){ var st = document.createElement('style'); st.id = 'ia-css'; st.textContent = CSS; document.head.appendChild(st); }
    raiz.innerHTML =
      '<div class="ia-top"><div class="ia-quem"><div class="ia-av" aria-hidden="true">RC</div><div><h2>Tire suas dúvidas com o assistente</h2>' +
      '<p>Pergunte do seu jeito, por texto ou por áudio. Para decidir, confirme com o Rhuann.</p></div></div>' +
      '<button class="btn sec" type="button" data-ia="ligar">📞 Conversar por voz</button></div>' +
      '<div class="ia-chat" data-ia="chat" aria-live="polite"></div>' +
      '<div class="ia-sug" data-ia="sug" aria-label="Perguntas comuns"></div>' +
      '<form class="ia-ask" data-ia="form"><input data-ia="perg" aria-label="Sua pergunta" placeholder="Escreva sua dúvida…" autocomplete="off">' +
      '<button class="ia-mic" type="button" data-ia="mic" aria-pressed="false" aria-label="Falar a pergunta">🎤</button><button class="btn ia-env" type="submit">Enviar</button></form>' +
      '<div class="ia-ouvindo" data-ia="ouvindo" aria-live="polite"></div>' +
      '<div class="ia-opc"><label class="ia-toggle"><input type="checkbox" data-ia="voz"> Ler as respostas em voz alta</label>' +
      '<label class="ia-vozsel" data-ia="vozbox" hidden>Voz: <select data-ia="vozsel" aria-label="Escolher a voz do assistente"></select> <button type="button" class="ia-testar" data-ia="testar">Ouvir</button></label></div>';
    var tela = document.createElement('div');
    tela.className = 'lig'; tela.hidden = true; tela.setAttribute('role','dialog'); tela.setAttribute('aria-modal','true'); tela.setAttribute('aria-label','Ligação com o assistente');
    tela.innerHTML = '<div class="lig-box"><div class="lig-top">Ligação com o assistente · Rhuann Carvalho Planos de Saúde</div><div class="lig-av" aria-hidden="true"><span>RC</span></div>' +
      '<div class="lig-est" aria-live="polite"></div><div class="lig-fala"><small>Você</small><div data-l="voce"></div></div><div class="lig-fala ia"><small>Assistente</small><div data-l="ia"></div></div>' +
      '<button class="btn lig-pronto" type="button" style="display:none">Pronto, pode responder</button><button class="btn lig-falar" type="button" style="display:none">🎤 Toque para falar</button><button class="lig-fim" type="button">Encerrar conversa</button>' +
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
    // avisa o Rhuann das perguntas que a IA não soube responder, para ele ensinar depois
    function semResposta(texto){ try{ if(opts.aoSemResposta) opts.aoSemResposta(texto); }catch(e){} }
    function obterResposta(texto, aoEscrever, ligacao){
      if(opts.aoPerguntar) opts.aoPerguntar(texto);
      var c = opts.ctx(), semCotacao = !c || !c.planos || !c.planos.length;
      if(semCotacao) c = { planos:[], todos:[], modo:'pme', hosp:[] };
      var PEDE_IDADES = 'Para eu falar de preços e comparar planos, digite as idades lá em cima. Sobre carência, coparticipação, regras da ANS ou a rede de uma operadora, já pode perguntar.';
      // o agente de conversa (gratuito) responde primeiro: cumprimentos, cotação por voz, hospital, valores
      if(window.Conversa && Conversa.limpa) texto = Conversa.limpa(texto);
      var textoCorrigido = window.Conversa && Conversa.corrige ? Conversa.corrige(texto) : texto;
      var pre = null; try{ pre = window.Conversa ? Conversa.antes(texto, !semCotacao) : null; }catch(e){ pre = null; }
      if(pre){ historico.push({ role:'user', content:texto }, { role:'assistant', content:pre }); return Promise.resolve({ texto:pre, zap:false }); }
      return IA.perguntar(texto, historico, contextoComRegras(c, texto, opts.contexto()), aoEscrever, ligacao).then(function(r){
        if(r){ historico.push({ role:'user', content:texto }, { role:'assistant', content:r }); return { texto:r, zap:false }; }
        var l = null, conv = window.Conversa;
        try{ l = responder(c, textoCorrigido); }catch(e){ l = null; }
        if(l && typeof l === 'string' && conv) l = conv.depois(ligacao ? paraFala(l) : l, texto, ligacao, !semCotacao);
        if(!l && conv && conv.fallback){ try{ var fb = conv.fallback(texto, !semCotacao); if(fb) return { texto:fb, zap:false }; }catch(e){} }
        if(semCotacao && !l) return { texto:PEDE_IDADES, zap:false };
        historico.push({ role:'user', content:texto }, { role:'assistant', content:(l && (l.t || l)) || 'sem resposta' });
        if(l && l.zap){ if(!l.contato) semResposta(texto); return { texto:l.t, zap:true }; }
        if(l) return { texto:l, zap:false };
        semResposta(texto);
        return { texto:NAO_SEI, zap:true };
      }, function(){ return { texto:'Não consegui responder agora. Tente de novo ou fale com o Rhuann.', zap:true }; });
    }
    function bolhaBot(){
      var bolha = document.createElement('div'); bolha.className = 'ia-msg bot';
      var corpo = document.createElement('span'); corpo.className = 'ia-digitando'; corpo.setAttribute('aria-label', 'Escrevendo'); corpo.innerHTML = '<span></span><span></span><span></span>'; bolha.appendChild(corpo);
      chat.appendChild(bolha); chat.scrollTop = chat.scrollHeight;
      return { bolha:bolha, corpo:corpo };
    }
    // Na ligação, resposta longa vira uma fala curta; o texto completo fica no chat.
    function paraFala(t){
      t = String(t || '').replace(/\nRegras dos manuais[\s\S]*$/, '').replace(/\n\nQuer o detalhe[\s\S]*$/, '');
      var linhas = t.split('\n').filter(function(l){ return l.trim(); });
      var itens = linhas.filter(function(l){ return /^•/.test(l.trim()); });
      if(itens.length >= 3){
        var intro = linhas.filter(function(l){ return !/^•/.test(l.trim()); }).join(' ').replace(/\s*(Por operadora|Detalhes):?\s*$/i, '').trim();
        var nomes = itens.map(function(l){ return l.replace(/^•\s*/, '').split(':')[0].trim(); });
        return (intro ? intro + ' ' : '') + 'Cada operadora tem a sua regra, e eu deixei o resumo de todas na conversa. Quer que eu explique de alguma? Tenho ' + nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1] + '.';
      }
      if(t.length > 1500){ var fr = t.replace(/([.!?])\s+/g, '$1\u0001').split('\u0001'), o = ''; for(var i = 0; i < fr.length && (o + fr[i]).length < 1300; i++) o += (o ? ' ' : '') + fr[i]; return o + ' O restante eu deixei escrito na conversa.'; }
      return t;
    }
    function executarAcao(){
      var ac = window.Conversa && Conversa.acao ? Conversa.acao() : null;
      if(ac && ac.tipo === 'pdf' && Conversa.gancho && Conversa.gancho()) setTimeout(function(){ Conversa.gancho().pdf(ac.planos); }, 400);
    }
    function fecharBolha(b, res, pergunta){
      b.corpo.className = ''; b.corpo.removeAttribute('aria-label'); b.corpo.textContent = res.texto;
      if(res.zap){ var w = document.createElement('div'); w.style.marginTop = '8px'; w.innerHTML = linkDuvida(pergunta); b.bolha.appendChild(w); }
      else botaoOuvir(b.bolha, res.texto);
      chat.scrollTop = chat.scrollHeight;
    }
    function perguntar(texto){
      texto = String(texto || '').trim(); if(!texto || ocupado) return;
      ocupado = true; addMsg(texto, 'user');
      var b = bolhaBot();
      obterResposta(texto, function(p){ b.corpo.className = ''; b.corpo.textContent = p; chat.scrollTop = chat.scrollHeight; }, false)
        .then(function(res){ fecharBolha(b, res, texto); if(autoVoz.checked && !res.zap) IA.falar(res.texto); executarAcao(); })
        .then(function(){ ocupado = false; });
    }

    /* modo ligação */
    var lgEstado = tela.querySelector('.lig-est'), lgVoce = tela.querySelector('[data-l="voce"]'), lgIa = tela.querySelector('[data-l="ia"]'), lgFalar = tela.querySelector('.lig-falar');
    var naLigacao = false, silencios = 0, lgPronto = tela.querySelector('.lig-pronto');
    function estado(e){ tela.dataset.estado = e; lgEstado.textContent = { ouvindo:'Ouvindo… pode falar', pensando:'Pensando…', falando:'Falando…', pausa:'Toque no botão para falar' }[e] || ''; lgFalar.style.display = e === 'pausa' ? '' : 'none'; lgPronto.style.display = e === 'ouvindo' ? '' : 'none'; }
    lgPronto.onclick = function(){ if(IA.ouvirUmaVez.enviar) IA.ouvirUmaVez.enviar(); };
    function abrirLigacao(){
      if(naLigacao) return; naLigacao = true; silencios = 0;
      tela.hidden = false; document.body.style.overflow = 'hidden'; lgVoce.textContent = '';
      var c = opts.ctx();
      var temCot = !!(c && c.planos && c.planos.length);
      var oi = window.Conversa ? Conversa.saudacao(temCot) : (temCot ? 'Olá! Aqui é o assistente do Rhuann. Pode me perguntar o que quiser sobre os planos que você cotou.' : 'Olá! Aqui é o assistente do Rhuann. Pode me perguntar sobre carência, coparticipação ou regras da ANS.');
      historico.push({ role:'assistant', content:oi });
      lgIa.textContent = oi; estado('falando');
      IA.falar(oi).then(function(){ if(naLigacao) ouvir(); });
    }
    function encerrar(){ naLigacao = false; IA.pararFala(); if(IA.ouvirUmaVez.parar) IA.ouvirUmaVez.parar(); tela.hidden = true; document.body.style.overflow = ''; bLigar.focus(); }
    function ouvir(){
      if(!naLigacao) return; estado('ouvindo');
      var inicio = Date.now();
      lgVoce.textContent = '';
      IA.ouvirUmaVez(function(parcial){ lgVoce.textContent = parcial; }).then(function(texto){
        if(!naLigacao) return;
        if(!texto){
          if(Date.now() - inicio < 1500){ estado('pausa'); return; }
          silencios++;
          if(silencios === 3){ estado('falando'); var m = (window.Conversa && Conversa.silencio(3)) || 'Ainda está aí? Se quiser, pode perguntar. Ou toque em encerrar.'; lgIa.textContent = m; IA.falar(m).then(ouvir); return; }
          if(silencios >= 5){ estado('pausa'); return; }
          return ouvir();
        }
        silencios = 0; lgVoce.textContent = texto; lgIa.textContent = '';
        addMsg(texto, 'user'); var b = bolhaBot(); estado('pensando');
        obterResposta(texto, function(p){ b.corpo.textContent = p; }, true).then(function(res){
          fecharBolha(b, res, texto);
          if(!naLigacao) return;
          var fala = res.zap ? 'Essa eu prefiro não te responder sem ter certeza, porque não quero te passar nada errado. Deixei um botão aqui na conversa para você mandar a pergunta direto para o Rhuann no WhatsApp, ele te responde rapidinho. Posso te ajudar com mais alguma coisa enquanto isso?' : paraFala(res.texto);
          lgIa.textContent = fala; estado('falando');
          var ac = window.Conversa && Conversa.acao ? Conversa.acao() : null;
          IA.falar(fala).then(function(){
            if(ac){ encerrar(); if(ac.tipo === 'pdf' && window.Conversa && Conversa.gancho) Conversa.gancho().pdf(ac.planos); return; }
            ouvir();
          });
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
    try{ if(window.Conversa && !(opts.ctx() && opts.ctx().planos)) Conversa.estado().esperando = 'opfoco'; }catch(e){}
    q('form').addEventListener('submit', function(e){ e.preventDefault(); var i = q('perg'); perguntar(i.value); i.value = ''; });

    var pararMic = null, aviso = q('ouvindo'), perg = q('perg');
    function ajustarMic(){ var ok = IA.temMicrofone(); mic.style.display = ok ? '' : 'none'; bLigar.style.display = ok ? '' : 'none'; }
    ajustarMic(); IA.iniciar().then(ajustarMic);
    mic.onclick = function(){
      if(pararMic){ pararMic(); return; }   // tocar de novo envia o que já foi dito
      IA.pararFala();
      perg.value = '';
      pararMic = IA.ouvir(function(texto){ perg.value = ''; autoVoz.checked = true; perguntar(texto); }, function(e){
        var on = e === 'ouvindo';
        mic.setAttribute('aria-pressed', String(on));
        mic.textContent = on ? '⏹' : '🎤';
        mic.setAttribute('aria-label', on ? 'Parar e enviar' : 'Falar a pergunta');
        aviso.textContent = on ? 'Ouvindo… fale à vontade. Quando terminar, espere um instante ou toque em ⏹ para enviar.' : '';
        if(!on) pararMic = null;
        if(e === 'erro') addMsg('Não consegui usar o microfone. Libere a permissão do microfone no navegador ou digite sua pergunta.', 'bot');
      }, function(parcial){ perg.value = parcial; perg.scrollLeft = perg.scrollWidth; });
    };
    if('speechSynthesis' in window) speechSynthesis.getVoices();
    // seletor de voz: as mais naturais primeiro; a escolha fica salva neste aparelho
    var vozBox = q('vozbox'), vozSel = q('vozsel');
    function montarVozes(){
      var l = IA.listaVozes ? IA.listaVozes() : [];
      if(l.length < 2){ vozBox.hidden = true; return; }
      var atual = IA.vozEscolhida();
      vozSel.innerHTML = '';
      l.forEach(function(v, i){ var o = document.createElement('option'); o.value = v.id; o.textContent = v.nome + (i === 0 ? ' (mais natural)' : ''); if(v.id === atual) o.selected = true; vozSel.appendChild(o); });
      vozBox.hidden = false;
    }
    montarVozes();
    if('speechSynthesis' in window) speechSynthesis.addEventListener('voiceschanged', montarVozes);
    setTimeout(montarVozes, 1500);
    vozSel.onchange = function(){ IA.escolherVoz(vozSel.value); IA.falar('Oi! É assim que eu vou falar com você.'); };
    q('testar').onclick = function(){ IA.falar('Oi! Eu sou o assistente do Rhuann. Posso te explicar carência, coparticipação, rede de hospitais e o valor de cada pessoa no plano.'); };
    return { perguntar:perguntar, historico:historico };
  }

  global.Assistente = { zonaDe: zonaDe, ZONA_DE: ZONA_DE, ZONAS: ZONAS, responder: responder, montar: montar, contextoComRegras: contextoComRegras };
})(typeof window !== 'undefined' ? window : globalThis);
