import { Erro } from './http.js';

const CAMPOS_EMPRESA = [
  'id', 'displayName', 'formattedAddress', 'nationalPhoneNumber', 'internationalPhoneNumber',
  'websiteUri', 'googleMapsUri', 'rating', 'userRatingCount', 'businessStatus', 'primaryTypeDisplayName',
];

// Links que muita empresa coloca no lugar do site. Quem só tem isso continua sendo um bom lead.
const NAO_E_SITE = {
  'instagram.com': 'Instagram', 'facebook.com': 'Facebook', 'fb.com': 'Facebook', 'fb.me': 'Facebook',
  'tiktok.com': 'TikTok', 'youtube.com': 'YouTube', 'x.com': 'X', 'twitter.com': 'X',
  'wa.me': 'WhatsApp', 'whatsapp.com': 'WhatsApp', 'wa.link': 'WhatsApp',
  'linktr.ee': 'Linktree', 'linktree.com': 'Linktree', 'beacons.ai': 'página de links',
  'bio.link': 'página de links', 'bio.site': 'página de links', 'linkbio.co': 'página de links',
  'ifood.com.br': 'iFood', 'doctoralia.com.br': 'Doctoralia',
  'google.com': 'página do Google', 'goo.gl': 'página do Google', 'business.site': 'página do Google',
};

/** Diz se o endereço é um site de verdade, nenhum site ou só uma rede social. */
export function classificarSite(url) {
  if (!url) return { temSite: false, rede: null };
  let host;
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return { temSite: false, rede: null };
  }
  const achado = Object.keys(NAO_E_SITE).find((d) => host === d || host.endsWith(`.${d}`));
  // sites.google.com hospeda sites de verdade
  if (!achado || host === 'sites.google.com') return { temSite: true, rede: null };
  return { temSite: false, rede: NAO_E_SITE[achado] };
}

async function buscarTexto(corpo, campos) {
  const chave = process.env.GOOGLE_MAPS_API_KEY;
  if (!chave) throw new Erro(503, 'Falta configurar a chave do Google (GOOGLE_MAPS_API_KEY).');
  const base = process.env.PLACES_URL ?? 'https://places.googleapis.com';
  let resposta;
  try {
    resposta = await fetch(`${base}/v1/places:searchText`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': chave, 'X-Goog-FieldMask': campos },
      body: JSON.stringify({ languageCode: 'pt-BR', regionCode: 'BR', ...corpo }),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new Erro(502, 'O Google não respondeu. Tente de novo em instantes.');
  }
  if (resposta.ok) return resposta.json();
  const detalhe = await resposta.text();
  console.error('Places API', resposta.status, detalhe.slice(0, 500));
  if (resposta.status === 429) throw new Erro(429, 'O limite de consultas do Google foi atingido.');
  if (resposta.status === 403 || /API key/i.test(detalhe)) {
    throw new Erro(502, 'O Google recusou a chave. Confira se a "Places API (New)" e o faturamento estão ativados.');
  }
  throw new Erro(502, 'O Google recusou a busca. Tente escrever de outro jeito.');
}

export async function acharLocal(texto) {
  const { places } = await buscarTexto(
    { textQuery: texto, pageSize: 1 },
    'places.displayName,places.formattedAddress,places.types,places.viewport',
  );
  const p = places?.[0];
  if (!p?.viewport?.low || !p.viewport.high) {
    throw new Erro(404, `Não achei "${texto}" no mapa. Tente com a cidade e o estado.`);
  }
  const eCidade = p.types?.some((t) => t === 'locality' || t === 'administrative_area_level_2');
  return {
    nome: p.formattedAddress || p.displayName?.text || texto,
    // A área de uma cidade é um retângulo e pega pedaços das vizinhas; o nome serve para tirar essas.
    cidade: eCidade ? p.displayName?.text ?? null : null,
    area: { low: p.viewport.low, high: p.viewport.high },
  };
}

const simples = (s) => (s ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export async function buscarEmpresas({ tipo, area, cidade, pagina }) {
  const r = await buscarTexto(
    { textQuery: tipo, pageSize: 20, locationRestriction: { rectangle: area }, ...(pagina && { pageToken: pagina }) },
    [...CAMPOS_EMPRESA.map((c) => `places.${c}`), 'nextPageToken'].join(','),
  );
  const todas = r.places ?? [];
  const daqui = todas.filter(
    (p) =>
      (!p.businessStatus || p.businessStatus === 'OPERATIONAL') &&
      (!cidade || !p.formattedAddress || simples(p.formattedAddress).includes(simples(cidade))),
  );
  return {
    recebidas: todas.length,
    proxima: r.nextPageToken ?? null,
    analisadas: daqui.map((p) => p.id),
    semSite: daqui.flatMap((p) => {
      const { temSite, rede } = classificarSite(p.websiteUri);
      if (temSite) return [];
      return {
        id: p.id,
        nome: p.displayName?.text ?? 'Sem nome',
        ramo: p.primaryTypeDisplayName?.text ?? null,
        endereco: p.formattedAddress ?? null,
        telefone: p.nationalPhoneNumber ?? null,
        telefoneInternacional: p.internationalPhoneNumber ?? null,
        mapa: p.googleMapsUri ?? null,
        nota: p.rating ?? null,
        avaliacoes: p.userRatingCount ?? 0,
        rede,
        link: rede ? p.websiteUri : null,
      };
    }),
  };
}
