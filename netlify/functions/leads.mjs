/* Função do Netlify: guarda e lista os leads do cotador.
   Endereço: /.netlify/functions/leads
   - POST (o site chama quando o cliente pede a proposta): salva o lead no Netlify Blobs.
   - GET  (a página leads.html chama): lista os leads. Só funciona com a senha do painel
     (variável PAINEL_SENHA no Netlify), enviada no cabeçalho "x-senha".
   - DELETE ?id=... (com a senha): apaga um lead, para atender pedido de exclusão (LGPD).
   Os dados ficam só no Netlify, nunca no código do site. */
import { getStore } from '@netlify/blobs';

const LIMITE_POR_HORA = 10; // envios por IP por hora
const visitas = new Map();
const DIAS_GUARDAR = 365; // leads mais antigos que isso são apagados ao listar

function limpar(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F<>]/g, '').trim().slice(0, max);
}

function json(status, corpo) {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

function origemOk(req) {
  const origin = req.headers.get('origin');
  if (!origin) return false; // navegadores sempre mandam Origin no POST; sem ele é script de fora
  const host = new URL(req.url).host;
  const extras = (Netlify.env.get('IA_ORIGENS') || '').split(',').map((s) => s.trim()).filter(Boolean);
  return origin === 'https://' + host || extras.includes(origin) || /^http:\/\/localhost(:\d+)?$/.test(origin);
}

function senhaOk(req) {
  const senha = Netlify.env.get('PAINEL_SENHA');
  if (!senha) return null; // sem senha cadastrada, a lista fica fechada
  return req.headers.get('x-senha') === senha;
}

function limiteOk(ip) {
  const agora = Date.now();
  const lista = (visitas.get(ip) || []).filter((t) => agora - t < 3600e3);
  if (lista.length >= LIMITE_POR_HORA) return false;
  lista.push(agora);
  visitas.set(ip, lista);
  return true;
}

export default async (req, context) => {
  const store = getStore({ name: 'leads', consistency: 'strong' });

  if (req.method === 'POST') {
    if (!origemOk(req)) return json(403, { erro: 'origem' });
    if (!limiteOk(context.ip || 'x')) return json(429, { erro: 'limite' });
    let d;
    try { d = await req.json(); } catch (e) { return json(400, { erro: 'json' }); }
    const tel = limpar(d.tel, 15).replace(/\D/g, '');
    const nome = limpar(d.nome, 80);
    if (nome.length < 2 || !/^\d{10,13}$/.test(tel) || d.autorizou !== true) return json(400, { erro: 'dados' });
    const agora = new Date();
    const id = agora.toISOString().replace(/[-:.TZ]/g, '') + '-' + Math.random().toString(36).slice(2, 7);
    const lead = {
      id,
      data: agora.toISOString(),
      nome,
      tel,
      empresa: limpar(d.empresa, 120),
      modo: d.modo === 'pf' ? 'pf' : 'pme',
      tipo: d.tipo === 'mei' ? 'mei' : 'ltda',
      vidas: Math.max(0, Math.min(999, Number(d.vidas) || 0)),
      idades: Array.isArray(d.idades) ? d.idades.slice(0, 400).map((n) => Math.max(0, Math.min(120, Number(n) || 0))) : [],
      cidade: limpar(d.cidade, 10),
      hospital: limpar(d.hospital, 120),
      planos: Array.isArray(d.planos) ? d.planos.slice(0, 6).map((p) => ({ nome: limpar(p.nome, 120), total: Number(p.total) || 0 })) : [],
      atual: limpar(d.atual, 160),
      origem: limpar(d.origem, 40) || 'direto',
      campanha: limpar(d.campanha, 60),
      proposta: limpar(d.proposta, 4000),
      status: 'novo',
    };
    await store.setJSON(id, lead);
    return json(200, { ok: true });
  }

  if (req.method === 'GET' || req.method === 'DELETE' || req.method === 'PATCH') {
    const ok = senhaOk(req);
    if (ok === null) return json(403, { erro: 'sem_senha', msg: 'Cadastre a variável PAINEL_SENHA no Netlify para ver os leads.' });
    if (!ok) return json(401, { erro: 'senha' });

    if (req.method === 'DELETE') {
      const id = new URL(req.url).searchParams.get('id') || '';
      if (!/^[\w-]{10,40}$/.test(id)) return json(400, { erro: 'id' });
      await store.delete(id);
      return json(200, { ok: true });
    }

    if (req.method === 'PATCH') {
      let d; try { d = await req.json(); } catch (e) { return json(400, { erro: 'json' }); }
      const id = limpar(d.id, 40);
      const status = ['novo', 'chamei', 'negociando', 'fechou', 'perdido'].includes(d.status) ? d.status : null;
      if (!/^[\w-]{10,40}$/.test(id) || !status) return json(400, { erro: 'dados' });
      const lead = await store.get(id, { type: 'json' });
      if (!lead) return json(404, { erro: 'nao_achou' });
      lead.status = status;
      await store.setJSON(id, lead);
      return json(200, { ok: true });
    }

    const { blobs } = await store.list();
    const limite = Date.now() - DIAS_GUARDAR * 864e5;
    const leads = [];
    for (const b of blobs) {
      const l = await store.get(b.key, { type: 'json' });
      if (!l) continue;
      if (Date.parse(l.data) < limite) { await store.delete(b.key); continue; }
      leads.push(l);
    }
    leads.sort((a, b) => (a.data < b.data ? 1 : -1));
    return json(200, { leads });
  }

  return json(405, { erro: 'metodo' });
};
