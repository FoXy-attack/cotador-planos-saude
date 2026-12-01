// Protege o painel do corretor com usuário e senha (o navegador pede antes de abrir).
// A senha fica nas variáveis de ambiente do Netlify: PAINEL_USUARIO e PAINEL_SENHA.
export default async (request, context) => {
  const usuario = Netlify.env.get('PAINEL_USUARIO') || 'rhuann';
  const senha = Netlify.env.get('PAINEL_SENHA');
  if (!senha) {
    return new Response('Painel bloqueado: defina PAINEL_SENHA nas variáveis de ambiente do Netlify.', {
      status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' },
    });
  }
  const auth = request.headers.get('authorization') || '';
  if (auth.startsWith('Basic ')) {
    try {
      const bytes = Uint8Array.from(atob(auth.slice(6)), (c) => c.charCodeAt(0));
      const texto = new TextDecoder().decode(bytes);
      const i = texto.indexOf(':');
      if (i > -1 && texto.slice(0, i) === usuario && texto.slice(i + 1) === senha) {
        const resp = await context.next();
        resp.headers.set('Cache-Control', 'private, no-store');
        return resp;
      }
    } catch (e) { /* cai no pedido de senha */ }
  }
  return new Response('Acesso restrito ao corretor.', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="Painel do Corretor", charset="UTF-8"',
      'content-type': 'text/plain; charset=utf-8',
    },
  });
};

export const config = { path: ['/painel.html', '/painel'] };
