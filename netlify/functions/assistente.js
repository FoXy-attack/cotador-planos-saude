/* Função do Netlify: recebe a pergunta do cliente e responde com a IA (Claude).
   A chave fica SÓ na variável de ambiente ANTHROPIC_API_KEY do Netlify, nunca no site.
   Endereço: /.netlify/functions/assistente  (POST JSON {pergunta, historico, contexto}) */
const CONHECIMENTO = require('../../conhecimento.js');

const MODELO = process.env.IA_MODELO || 'claude-haiku-5-5';
const ORIGENS_EXTRAS = (process.env.IA_ORIGENS || '').split(',').map((s) => s.trim()).filter(Boolean);
const LIMITE_POR_HORA = Number(process.env.IA_LIMITE_HORA || 40); // perguntas por IP por hora

const visitas = new Map(); // limite simples em memória (zera quando a função reinicia)

// Aceita o próprio site (mesmo endereço da função), localhost e os endereços em IA_ORIGENS.
function origemOk(origin, host) {
  // Sem Origin = chamada de fora do navegador (curl, script): bloqueia para ninguém usar a chave da IA de graça.
  if (!origin) return false;
  return origin === 'https://' + host || ORIGENS_EXTRAS.includes(origin) || /^http:\/\/localhost(:\d+)?$/.test(origin);
}

function corsHeaders(origin, host) {
  const ok = origemOk(origin, host);
  return {
    'Access-Control-Allow-Origin': ok && origin ? origin : 'https://' + host,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json; charset=utf-8',
  };
}

function resposta(status, corpo, headers) {
  return { statusCode: status, headers, body: JSON.stringify(corpo) };
}

function limpar(texto, max) {
  return String(texto || '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, max);
}

exports.handler = async (event) => {
  const origin = event.headers.origin || event.headers.Origin || '';
  const host = event.headers.host || '';
  const headers = corsHeaders(origin, host);

  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers, body: '' };
  if (event.httpMethod !== 'POST') return resposta(405, { erro: 'Use POST' }, headers);
  if (!origemOk(origin, host)) {
    return resposta(403, { erro: 'Origem não permitida' }, headers);
  }
  if (!process.env.ANTHROPIC_API_KEY) return resposta(503, { erro: 'IA não configurada' }, headers);

  // limite por IP
  const ip = (event.headers['x-nf-client-connection-ip'] || event.headers['x-forwarded-for'] || 'anon').split(',')[0].trim();
  const agora = Date.now();
  const lista = (visitas.get(ip) || []).filter((t) => agora - t < 3600e3);
  if (lista.length >= LIMITE_POR_HORA) return resposta(429, { erro: 'Muitas perguntas seguidas. Fale com o Rhuann no WhatsApp.' }, headers);
  lista.push(agora);
  visitas.set(ip, lista);

  let dados;
  try { dados = JSON.parse(event.body || '{}'); } catch (e) { return resposta(400, { erro: 'JSON inválido' }, headers); }

  const pergunta = limpar(dados.pergunta, 1000).trim();
  if (!pergunta) return resposta(400, { erro: 'Pergunta vazia' }, headers);
  const contexto = limpar(dados.contexto, 16000);
  const historico = Array.isArray(dados.historico) ? dados.historico.slice(-8) : [];

  const mensagens = [];
  historico.forEach((m) => {
    const role = m && m.role === 'assistant' ? 'assistant' : 'user';
    const content = limpar(m && m.content, 1500);
    if (!content) return;
    if (mensagens.length && mensagens[mensagens.length - 1].role === role) mensagens[mensagens.length - 1].content += '\n' + content;
    else mensagens.push({ role, content });
  });
  while (mensagens.length && mensagens[0].role !== 'user') mensagens.shift();
  const atual = 'Pergunta do cliente: ' + pergunta;
  if (mensagens.length && mensagens[mensagens.length - 1].role === 'user') mensagens[mensagens.length - 1].content += '\n' + atual;
  else mensagens.push({ role: 'user', content: atual });

  const DICA_LIGACAO = 'MODO LIGAÇÃO: você está numa ligação de voz com o cliente. Fale como um atendente humano, simpático e atencioso, que se preocupa de verdade com a pessoa: trate pelo nome se ela disser; se ela cumprimentar, cumprimente e pergunte como ela está; se disser que não está bem ou que está doente, demonstre cuidado e, se parecer urgente, oriente procurar o pronto-socorro ou ligar 192. Descubra com calma o que ela precisa (consulta, exame, cirurgia, parto, terapia, plano para família ou empresa, se já tem plano, hospital de preferência), fazendo uma pergunta por vez. Responda em 2 a 4 frases curtas, faladas, sem listas, sem siglas difíceis e sem números longos (arredonde: "uns mil e quinhentos reais"). Varie o jeito de começar, reconheça o que a pessoa disse e quase sempre termine com uma pergunta curta para continuar a conversa. Nunca invente preço ou regra; se não souber, diga que o Rhuann confirma pelo WhatsApp.';
  // A base de regras é igual em toda pergunta: fica em cache na Anthropic (sai mais barato e mais rápido).
  const system = [
    { type: 'text', text: CONHECIMENTO, cache_control: { type: 'ephemeral' } },
    { type: 'text', text: (dados.modo === 'ligacao' ? DICA_LIGACAO + '\n\n' : '') + '<proposta>\n' + (contexto || 'Sem dados de proposta.') + '\n</proposta>' },
  ];

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ model: MODELO, max_tokens: 700, system, messages: mensagens }),
    });
    if (!r.ok) {
      const t = await r.text();
      console.error('Anthropic', r.status, t.slice(0, 500));
      return resposta(502, { erro: 'IA indisponível no momento' }, headers);
    }
    const j = await r.json();
    const texto = (j.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('\n').trim();
    return resposta(200, { resposta: texto }, headers);
  } catch (e) {
    console.error(e);
    return resposta(502, { erro: 'IA indisponível no momento' }, headers);
  }
};
