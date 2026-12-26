import { Erro, json, lerJson, rota } from '../lib/http.js';
import { guardar, listar, remover } from '../lib/leads.js';

export const GET = rota(async () => json({ leads: await listar() }));

export const POST = rota(async (request) => {
  const { empresas } = await lerJson(request);
  if (!Array.isArray(empresas) || !empresas.length || empresas.length > 2000) throw new Erro(400, 'Nada para guardar.');
  return json({ leads: await guardar(empresas) });
});

export const DELETE = rota(async (request) => {
  const id = new URL(request.url).searchParams.get('id');
  if (!id) throw new Erro(400, 'Qual lead?');
  return json({ leads: await remover(id) });
});
