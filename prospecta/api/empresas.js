import { buscarEmpresas } from '../lib/google.js';
import { Erro, json, lerJson, rota } from '../lib/http.js';

const ponto = (p) => {
  if (!Number.isFinite(p?.latitude) || !Number.isFinite(p?.longitude)) throw new Erro(400, 'Área inválida.');
  return { latitude: p.latitude, longitude: p.longitude };
};

export const POST = rota(async (request) => {
  const { tipo, area, cidade, pagina } = await lerJson(request);
  if (typeof tipo !== 'string' || !tipo.trim()) throw new Erro(400, 'Diga o tipo de empresa.');
  return json(await buscarEmpresas({
    tipo: tipo.trim().slice(0, 200),
    area: { low: ponto(area?.low), high: ponto(area?.high) },
    cidade: typeof cidade === 'string' ? cidade : null,
    pagina: typeof pagina === 'string' ? pagina : null,
  }));
});
