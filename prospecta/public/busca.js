// Varre uma área inteira. Cada consulta ao Google devolve poucas empresas, então, quando um pedaço
// do mapa vem "cheio", ele é dividido em quatro e cada parte é buscada de novo.

const CHEIO = 60; // máximo que o Google devolve por área, em 3 páginas de 20
const LADO_MINIMO = 0.004; // graus, uns 400 m

export function dividir({ low, high }) {
  const lat = (low.latitude + high.latitude) / 2;
  const lng = (low.longitude + high.longitude) / 2;
  const q = (a, b, c, d) => ({ low: { latitude: a, longitude: b }, high: { latitude: c, longitude: d } });
  return [
    q(low.latitude, low.longitude, lat, lng),
    q(low.latitude, lng, lat, high.longitude),
    q(lat, low.longitude, high.latitude, lng),
    q(lat, lng, high.latitude, high.longitude),
  ];
}

const divisivel = ({ low, high }) =>
  low.longitude < high.longitude &&
  Math.max(high.latitude - low.latitude, high.longitude - low.longitude) > LADO_MINIMO;

export const novaBusca = (tipo, local) => ({
  tipo,
  local: local.nome,
  cidade: local.cidade,
  fila: [local.area],
  analisadas: [],
  achados: [],
  consultas: 1, // a que localizou a área
});

/** Gasta até `limite` consultas e altera a busca no lugar. `buscar` faz uma consulta. */
export async function avancar(busca, buscar, { limite, aoAndar = () => {} }) {
  const vistas = new Set(busca.analisadas);
  const teto = busca.consultas + limite;
  while (busca.fila.length && busca.consultas < teto) {
    const area = busca.fila[0];
    let recebidas = 0;
    let pagina = null;
    do {
      const r = await buscar({ tipo: busca.tipo, area, cidade: busca.cidade, pagina });
      busca.consultas++;
      recebidas += r.recebidas;
      for (const id of r.analisadas) {
        if (vistas.has(id)) continue;
        vistas.add(id);
        busca.analisadas.push(id);
        const empresa = r.semSite.find((e) => e.id === id);
        if (empresa) busca.achados.push(empresa);
      }
      pagina = r.proxima;
      aoAndar(busca);
    } while (pagina && recebidas < CHEIO);
    busca.fila.shift();
    if (recebidas >= CHEIO && divisivel(area)) busca.fila.push(...dividir(area));
  }
  return busca;
}

/** Só celular brasileiro (DDD + 9 dígitos) ganha botão de WhatsApp. */
export function whatsapp(internacional) {
  const n = (internacional ?? '').replace(/\D/g, '');
  return /^55\d{2}9\d{8}$/.test(n) ? `https://wa.me/${n}` : null;
}
