import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { get, put } from '@vercel/blob';
import { Erro } from './http.js';

const ARQUIVO = 'leads.json';
const LOCAL = new URL('../.dados/', import.meta.url);
const usaBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

async function ler() {
  if (!usaBlob()) {
    if (process.env.VERCEL) throw new Erro(503, 'Falta conectar o armazenamento dos leads (Vercel Blob).');
    try {
      return { leads: JSON.parse(await readFile(new URL(ARQUIVO, LOCAL), 'utf8')) };
    } catch (e) {
      if (e.code === 'ENOENT') return { leads: [] };
      throw e;
    }
  }
  const r = await get(ARQUIVO, { access: 'private', useCache: false });
  if (!r) return { leads: [] };
  return { leads: await new Response(r.stream).json(), etag: r.blob.etag };
}

async function gravar(leads, etag) {
  const texto = JSON.stringify(leads);
  if (!usaBlob()) {
    await mkdir(LOCAL, { recursive: true });
    return writeFile(new URL(ARQUIVO, LOCAL), texto);
  }
  // Com ifMatch, uma gravação simultânea falha em vez de apagar a outra.
  await put(ARQUIVO, texto, {
    access: 'private',
    contentType: 'application/json',
    cacheControlMaxAge: 60,
    ...(etag && { allowOverwrite: true, ifMatch: etag }),
  });
}

export const listar = async () => (await ler()).leads;

// Uma alteração de cada vez; entre servidores diferentes, quem protege é o ifMatch.
let fila = Promise.resolve();
function alterar(fn) {
  const vez = fila.then(() => tentar(fn));
  fila = vez.catch(() => {});
  return vez;
}

async function tentar(fn) {
  for (let tentativa = 1; ; tentativa++) {
    const { leads, etag } = await ler();
    const novos = fn(leads);
    try {
      await gravar(novos, etag);
      return novos;
    } catch (e) {
      if (tentativa === 5) throw e;
      await new Promise((r) => setTimeout(r, 80 * tentativa + Math.random() * 120));
    }
  }
}

const texto = (v, max = 300) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
const numero = (v) => (Number.isFinite(v) ? v : null);
const link = (v) => (typeof v === 'string' && /^https?:\/\//i.test(v) ? v.slice(0, 1000) : null);

export function limpar(e) {
  const id = texto(e?.id);
  const nome = texto(e?.nome);
  if (!id || !nome) throw new Erro(400, 'Lead inválido.');
  return {
    id, nome,
    ramo: texto(e.ramo), endereco: texto(e.endereco),
    telefone: texto(e.telefone, 40), telefoneInternacional: texto(e.telefoneInternacional, 40),
    mapa: link(e.mapa), nota: numero(e.nota), avaliacoes: numero(e.avaliacoes) ?? 0,
    rede: texto(e.rede, 40), link: link(e.link),
  };
}

export function guardar(empresas) {
  const salvoEm = new Date().toISOString();
  const limpas = empresas.map(limpar);
  return alterar((leads) => {
    const jaTem = new Set(leads.map((l) => l.id));
    const novos = limpas.filter((e) => !jaTem.has(e.id) && jaTem.add(e.id));
    return [...novos.map((e) => ({ ...e, salvoEm })), ...leads];
  });
}

export const remover = (id) => alterar((leads) => leads.filter((l) => l.id !== id));
