/* conversa.js — jeito humano de conversar do assistente (sem custo, roda no navegador).
   Cumprimenta, pergunta como a pessoa está, entende o que ela precisa (exame, consulta,
   cirurgia, parto, terapia, preço) e sempre devolve uma pergunta para continuar a conversa. */
(function (global) {
  'use strict';
  function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim(); }
  function sorteia(l) { return l[Math.floor(Math.random() * l.length)]; }

  var est = { nome: '', paraQuem: '', temPlano: null, necessidade: '', perguntas: 0, ultimaDica: '' };
  function reiniciar() { est = { nome: '', paraQuem: '', temPlano: null, necessidade: '', perguntas: 0, ultimaDica: '' }; }
  function voc() { return est.nome ? ', ' + est.nome : ''; }

  function saudacao(temCotacao) {
    reiniciar();
    var h = new Date().getHours();
    var oi = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
    return oi + '! Aqui é o assistente virtual do Rhuann, corretor de planos de saúde. Tudo bem com você? ' +
      (temCotacao ? 'Vi que você já fez uma cotação. Me conta: o que você está precisando hoje?' :
        'Me conta: o que você está precisando? Pode ser uma consulta, um exame, plano para a família ou para a empresa. Eu te ajudo.');
  }

  // Pergunta que mantém a conversa andando, conforme o que já sabemos da pessoa.
  function proximaPergunta(temCotacao) {
    if (!est.paraQuem) return sorteia(['E o plano seria só para você, para a família ou para a sua empresa?', 'Me diz uma coisa: é para você, para a família ou para a empresa?']);
    if (est.temPlano === null) return 'Você já tem algum plano hoje, ou seria o primeiro?';
    if (!temCotacao) return 'Se quiser, me fala as idades de quem vai entrar que eu já te passo os valores. Ou digita as idades lá no cotador.';
    return sorteia(['Ficou alguma dúvida sobre isso?', 'Quer que eu te explique mais alguma coisa?', 'Posso te ajudar com mais alguma coisa?', 'Tem algum hospital que você faz questão de ter no plano?']);
  }
  function aprende(q) {
    var m = q.match(/(?:meu nome e|me chamo|aqui e o|aqui e a|sou o|sou a)\s+([a-z]{3,15})/);
    if (m && !/corretor|dono|cliente|mae|pai|gerente|medico|medica/.test(m[1])) est.nome = m[1].charAt(0).toUpperCase() + m[1].slice(1);
    if (/empresa|funcionari|cnpj|socio|\bmei\b|colaborador/.test(q)) est.paraQuem = 'empresa';
    else if (/familia|esposa|marido|filh|mae|pai|minha mulher|meu marido|casal|nos dois|bebe/.test(q)) est.paraQuem = est.paraQuem || 'familia';
    else if (/so pra mim|so para mim|para mim|pra mim|individual|sozinh/.test(q)) est.paraQuem = est.paraQuem || 'voce';
    if (/nao tenho (nenhum |um )?plano|nunca tive|primeiro plano|sem plano|nao tenho nenhum/.test(q)) est.temPlano = false;
    else if (/(ja )?tenho (um |o )?plano|tenho a (amil|bradesco|sulamerica|hapvida|unimed|porto)|meu plano atual|estou no plano|sou cliente/.test(q)) est.temPlano = true;
  }

  // Respostas que não precisam da base de regras: cumprimento, sentimentos, necessidades, despedida.
  function antes(texto, temCotacao) {
    var q = norm(texto); est.perguntas++;
    var antesNome = est.nome, antesPara = est.paraQuem, antesTem = est.temPlano;
    aprende(q);
    var aprendeu = est.nome !== antesNome || est.paraQuem !== antesPara || est.temPlano !== antesTem;
    var assunto = /carencia|copart|reembolso|preco|valor|quanto|hospital|rede|exame|consulta|cirurgia|terapia|parto|gravid|dentista|odonto|cancel|document|dependente|operadora|amil|bradesco|sulamerica|hapvida|porto|alice|prevent|medsenior|\?/.test(q);
    if (!q) return null;
    if (/\b(192|193|samu|infarto|avc|desmai|nao consigo respirar|falta de ar forte|sangrando muito|pensando em me matar|quero morrer|me machucar)\b/.test(q))
      return 'Isso é sério e eu quero que você fique bem. Se for uma emergência, ligue agora para o SAMU no 192 ou vá ao pronto-socorro mais perto. Se estiver pensando em se machucar, ligue 188, do CVV, a qualquer hora. Depois, com calma, eu te ajudo com o plano.';
    var curto = q.split(' ').length <= 6;
    if (curto && /^(oi|ola|opa|e ai|bom dia|boa tarde|boa noite|alo|hey)\b/.test(q) && !/plano|carencia|preco|valor|quanto/.test(q))
      return sorteia(['Oi' + voc() + '! Que bom falar com você. Como você está?', 'Olá' + voc() + '! Tudo bem por aí? Me conta como posso te ajudar.']);
    if (/^(tudo (bem|bom|otimo|certo|tranquilo)|to bem|estou bem|bem e (voce|vc)|otimo|tranquilo|de boa)\b/.test(q) || /^(e )?(voce|vc) (ta|esta) bem/.test(q))
      return sorteia(['Que bom' + voc() + '! Eu tô ótimo, obrigado por perguntar. ', 'Fico feliz' + voc() + '! Por aqui tudo certo também. ']) + 'Me conta, o que você está procurando no plano de saúde?';
    if (/nao (to|estou) bem|to mal|estou mal|to doente|estou doente|com dor|sentindo dor|preocupad|ansios|to triste|estou triste|dificil/.test(q))
      return 'Poxa' + voc() + ', sinto muito que você não esteja bem. Se for algo urgente, procure um pronto-socorro agora, tá? Se puder esperar, me conta o que está acontecendo que eu vejo qual plano te atende mais rápido. É uma consulta, um exame ou um tratamento?';
    if (curto && /^(obrigad|valeu|brigad|muito obrigad|agradeco)/.test(q))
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
    if (aprendeu && !assunto) {
      var ack = est.nome !== antesNome && !antesNome ? 'Prazer, ' + est.nome + '! ' :
        est.temPlano === false && antesTem !== false ? 'Entendi' + voc() + ', então vai ser o seu primeiro plano. Pode deixar que eu te explico tudo com calma. ' :
        est.temPlano === true && antesTem !== true ? 'Ótimo' + voc() + '. Quem já tem plano pode trocar aproveitando as carências que já cumpriu, a famosa portabilidade. ' :
        est.paraQuem === 'empresa' ? 'Legal' + voc() + ', plano pela empresa costuma sair bem mais em conta. ' :
        est.paraQuem === 'familia' ? 'Que bom cuidar da família' + voc() + '. ' : 'Perfeito' + voc() + '. ';
      return ack + proximaPergunta(temCotacao);
    }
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

  global.Conversa = { saudacao: saudacao, antes: antes, depois: depois, silencio: silencio, reiniciar: reiniciar, estado: function () { return est; } };
})(typeof window !== 'undefined' ? window : this);
