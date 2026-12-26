import { createHmac, timingSafeEqual } from 'node:crypto';

const COOKIE = 'prospecta';

export class Erro extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.status = status;
  }
}

export const json = (dados, status = 200, headers = {}) =>
  Response.json(dados, { status, headers: { 'Cache-Control': 'no-store', ...headers } });

const assinar = (texto) => createHmac('sha256', 'prospecta-sessao-v1').update(texto).digest();

function senhaConfigurada() {
  const senha = process.env.APP_SENHA;
  if (!senha) throw new Erro(503, 'Falta configurar a senha do sistema (APP_SENHA).');
  return senha;
}

export const senhaCorreta = (tentativa) =>
  timingSafeEqual(assinar(String(tentativa ?? '')), assinar(senhaConfigurada()));

const tokenDaSessao = () =>
  createHmac('sha256', senhaConfigurada()).update('sessao').digest('hex');

export function cookieDeSessao(request) {
  const seguro = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${COOKIE}=${tokenDaSessao()}; Path=/; HttpOnly; SameSite=Strict; Max-Age=7776000${seguro}`;
}

function exigirSessao(request) {
  const esperado = tokenDaSessao();
  const recebido = (request.headers.get('cookie') ?? '')
    .split(/;\s*/)
    .find((c) => c.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);
  if (!recebido || !timingSafeEqual(assinar(recebido), assinar(esperado))) {
    throw new Erro(401, 'Entre com a senha para continuar.');
  }
}

export async function lerJson(request) {
  try {
    const corpo = await request.json();
    if (corpo && typeof corpo === 'object') return corpo;
  } catch {}
  throw new Erro(400, 'Pedido inválido.');
}

/** Envolve uma rota: confere a sessão e transforma erros em respostas JSON. */
export const rota = (fn, { publica = false } = {}) => async (request) => {
  try {
    if (!publica) exigirSessao(request);
    return await fn(request);
  } catch (e) {
    if (e instanceof Erro) return json({ erro: e.message }, e.status);
    console.error(e);
    return json({ erro: 'Algo deu errado no servidor. Tente de novo.' }, 500);
  }
};
