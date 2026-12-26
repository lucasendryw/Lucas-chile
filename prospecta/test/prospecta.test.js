import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { avancar, dividir, novaBusca, whatsapp } from '../public/busca.js';
import { acharLocal, buscarEmpresas, classificarSite } from '../lib/google.js';
import { limpar } from '../lib/leads.js';
import { POST as entrar } from '../api/entrar.js';
import { POST as rotaEmpresas } from '../api/empresas.js';
import { AREA, empresas, googleFalso } from './google-falso.js';

const google = googleFalso();
before(async () => {
  await new Promise((r) => google.listen(0, '127.0.0.1', r));
  process.env.PLACES_URL = `http://127.0.0.1:${google.address().port}`;
  process.env.GOOGLE_MAPS_API_KEY = 'chave-teste';
  process.env.APP_SENHA = 'segredo';
});
after(() => google.close());

test('rede social e página de links não contam como site', () => {
  for (const u of [undefined, 'https://www.instagram.com/x', 'https://m.facebook.com/x', 'https://linktr.ee/x', 'https://api.whatsapp.com/send', 'https://x.business.site/']) {
    assert.equal(classificarSite(u).temSite, false, u);
  }
  for (const u of ['https://clinica.com.br', 'http://meuinstagram.com', 'https://sites.google.com/view/x', 'https://netx.com/']) {
    assert.equal(classificarSite(u).temSite, true, u);
  }
});

test('a varredura acha todas as empresas abertas, da cidade e sem site', async () => {
  const busca = novaBusca('dentista', await acharLocal('Belém, PA'));
  let rodadas = 0;
  while (busca.fila.length && ++rodadas < 50) await avancar(busca, buscarEmpresas, { limite: 30 });
  const esperado = empresas
    .filter((e) => e.businessStatus === 'OPERATIONAL' && e.formattedAddress.includes('Belém') && !classificarSite(e.websiteUri).temSite)
    .map((e) => e.id).sort();
  assert.ok(esperado.length > 300);
  assert.deepEqual(busca.achados.map((e) => e.id).sort(), esperado);
});

test('cada rodada para perto do limite de consultas', async () => {
  const busca = novaBusca('dentista', await acharLocal('Belém, PA'));
  await avancar(busca, buscarEmpresas, { limite: 30 });
  assert.ok(busca.consultas >= 31 && busca.consultas <= 33, String(busca.consultas));
  assert.ok(busca.fila.length > 0);
});

test('se uma consulta falha, o pedaço continua na fila', async () => {
  const busca = novaBusca('dentista', { nome: 'x', cidade: null, area: AREA });
  await assert.rejects(avancar(busca, async () => { throw new Error('caiu'); }, { limite: 5 }));
  assert.equal(busca.fila.length, 1);
});

test('dividir cobre a área inteira', () => {
  const p = dividir(AREA);
  assert.deepEqual(p[0].low, AREA.low);
  assert.deepEqual(p[3].high, AREA.high);
  assert.deepEqual(p[0].high, p[3].low);
});

test('WhatsApp só para celular brasileiro', () => {
  assert.equal(whatsapp('+55 91 98240-0022'), 'https://wa.me/5591982400022');
  assert.equal(whatsapp('+55 91 3222-1000'), null);
  assert.equal(whatsapp(null), null);
});

test('sem senha não entra e não gasta consulta', async () => {
  const pedido = (corpo, headers = {}) => new Request('https://x.test/api', { method: 'POST', headers, body: JSON.stringify(corpo) });
  assert.equal((await rotaEmpresas(pedido({ tipo: 'x', area: AREA }))).status, 401);
  assert.equal((await rotaEmpresas(pedido({ tipo: 'x', area: AREA }, { cookie: 'prospecta=errado' }))).status, 401);
  assert.equal((await entrar(pedido({ senha: 'errada' }))).status, 401);
  const ok = await entrar(pedido({ senha: 'segredo' }));
  assert.match(ok.headers.get('set-cookie'), /HttpOnly.*Secure/);
  const cookie = ok.headers.get('set-cookie').split(';')[0];
  assert.equal((await rotaEmpresas(pedido({ tipo: 'x', area: AREA }, { cookie }))).status, 200);
});

test('lead com link perigoso perde o link', () => {
  assert.equal(limpar({ id: 'a', nome: 'b', mapa: 'javascript:alert(1)' }).mapa, null);
  assert.throws(() => limpar({ id: 'a' }));
});
