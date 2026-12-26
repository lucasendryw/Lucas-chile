import { acharLocal } from '../lib/google.js';
import { Erro, json, lerJson, rota } from '../lib/http.js';

export const POST = rota(async (request) => {
  const { local } = await lerJson(request);
  if (typeof local !== 'string' || !local.trim()) throw new Erro(400, 'Diga o local da busca.');
  return json(await acharLocal(local.trim().slice(0, 200)));
});
