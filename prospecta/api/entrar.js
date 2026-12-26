import { Erro, cookieDeSessao, json, lerJson, rota, senhaCorreta } from '../lib/http.js';

export const POST = rota(async (request) => {
  const { senha } = await lerJson(request);
  if (!senhaCorreta(senha)) {
    await new Promise((r) => setTimeout(r, 800));
    throw new Erro(401, 'Senha incorreta.');
  }
  return json({ ok: true }, 200, { 'Set-Cookie': cookieDeSessao(request) });
}, { publica: true });
