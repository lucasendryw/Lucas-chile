// Imita o places:searchText: respeita o retângulo, páginas de 20 e o teto de 60 por área.
import { createServer } from 'node:http';

const NOMES = ['Clínica Sorriso', 'Odonto Vida', 'Dental Norte', 'Consultório Dra. Lima', 'OrtoBelém', 'Espaço Oral'];
const BAIRROS = ['Batista Campos', 'Nazaré', 'Umarizal', 'Marco', 'Pedreira', 'Guamá'];
const SITES = [undefined, undefined, 'https://www.instagram.com/exemplo', 'https://exemplo.com.br/', 'https://linktr.ee/exemplo', 'https://clinica.com/'];

let semente = 7;
const sorte = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
export const AREA = { low: { latitude: -1.5, longitude: -48.52 }, high: { latitude: -1.35, longitude: -48.38 } };

export const empresas = Array.from({ length: 700 }, (_, i) => {
  // metade amontoada no centro, para forçar a divisão do mapa
  const centro = i % 2 ? 1 : 0.15;
  const vizinha = i % 25 === 0;
  const celular = i % 3 !== 0;
  const fim = String(1000 + i);
  return {
    id: `lugar-${i}`,
    displayName: { text: `${NOMES[i % 6]} ${i}` },
    primaryTypeDisplayName: { text: 'Clínica odontológica' },
    formattedAddress: `Tv. Exemplo, ${i} - ${BAIRROS[i % 6]}, ${vizinha ? 'Ananindeua' : 'Belém'} - PA, 66000-000, Brasil`,
    nationalPhoneNumber: i % 10 === 0 ? undefined : celular ? `(91) 90000-${fim}` : `(91) 3000-${fim}`,
    internationalPhoneNumber: i % 10 === 0 ? undefined : celular ? `+55 91 90000-${fim}` : `+55 91 3000-${fim}`,
    websiteUri: SITES[Math.floor(sorte() * 6)],
    googleMapsUri: `https://maps.google.com/?cid=${i}`,
    rating: i % 4 ? 4.6 : undefined,
    userRatingCount: i % 4 ? 1 + (i % 90) : undefined,
    businessStatus: i % 40 === 1 ? 'CLOSED_PERMANENTLY' : 'OPERATIONAL',
    posicao: { latitude: AREA.low.latitude + 0.15 * sorte() * centro, longitude: AREA.low.longitude + 0.14 * sorte() * centro },
  };
});

export function googleFalso() {
  return createServer(async (req, res) => {
    let texto = '';
    for await (const p of req) texto += p;
    const corpo = JSON.parse(texto);
    const responder = (status, dados) =>
      res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(dados));
    if (req.headers['x-goog-api-key'] !== 'chave-teste') return responder(400, { error: { message: 'API key not valid.' } });
    if (!corpo.locationRestriction) {
      if (/nada/i.test(corpo.textQuery)) return responder(200, {});
      return responder(200, { places: [{ displayName: { text: 'Belém' }, formattedAddress: 'Belém, PA, Brasil', types: ['locality', 'political'], viewport: AREA }] });
    }
    const { low, high } = corpo.locationRestriction.rectangle;
    const dentro = empresas.filter(({ posicao: p }) =>
      p.latitude >= low.latitude && p.latitude <= high.latitude && p.longitude >= low.longitude && p.longitude <= high.longitude).slice(0, 60);
    const inicio = Number(corpo.pageToken ?? 0);
    const fim = inicio + 20;
    responder(200, { places: dentro.slice(inicio, fim), ...(fim < dentro.length && { nextPageToken: String(fim) }) });
  });
}

if (process.argv[1] === import.meta.filename) googleFalso().listen(4001, '127.0.0.1');
