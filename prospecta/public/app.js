import { avancar, novaBusca, whatsapp } from './busca.js';

const CONSULTAS_POR_VEZ = 30;
const $ = (id) => document.getElementById(id);
const numero = (n) => n.toLocaleString('pt-BR');
const plural = (n, um, varios) => `${numero(n)} ${n === 1 ? um : varios}`;

let leads = [];
let busca = lerBuscaSalva();
let buscando = false;

async function api(caminho, opcoes) {
  let r;
  try {
    r = await fetch(`/api/${caminho}`, opcoes);
  } catch {
    throw new Error('Sem conexão. Confira a internet e tente de novo.');
  }
  const dados = await r.json().catch(() => ({}));
  if (r.ok) return dados;
  if (r.status === 401 && caminho !== 'entrar') mostrarEntrada();
  throw new Error(dados.erro ?? 'Algo deu errado. Tente de novo.');
}
const enviar = (caminho, corpo) =>
  api(caminho, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });

/* ---------- Telas ---------- */

const TELAS = ['inicio', 'prospectar', 'leads'];

function mostrar(nome) {
  for (const t of [...TELAS, 'entrar']) $(`tela-${t}`).hidden = t !== nome;
  $('topo').hidden = nome === 'entrar';
  for (const a of document.querySelectorAll('.topo nav a')) {
    if (a.hash === `#${nome}`) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
}
function navegar() {
  const nome = location.hash.slice(1);
  mostrar(TELAS.includes(nome) ? nome : 'inicio');
  scrollTo(0, 0);
}
function mostrarEntrada() {
  mostrar('entrar');
  $('senha').focus();
}

/* ---------- Lista de empresas ---------- */

function botao(texto, { classe = 'botao-leve', href, aoClicar, rotulo }) {
  const el = document.createElement(href ? 'a' : 'button');
  el.className = `botao ${classe}`;
  el.textContent = texto;
  if (rotulo) el.setAttribute('aria-label', rotulo);
  if (href) {
    el.href = href;
    if (!href.startsWith('tel:')) { el.target = '_blank'; el.rel = 'noopener noreferrer'; }
  } else {
    el.type = 'button';
    el.addEventListener('click', () => aoClicar(el));
  }
  return el;
}

function itemEmpresa(e, ultimaAcao) {
  const li = $('modelo-empresa').content.firstElementChild.cloneNode(true);
  const nota = e.nota ? `nota ${numero(e.nota)} (${plural(e.avaliacoes, 'avaliação', 'avaliações')})` : null;
  li.querySelector('h3').textContent = e.nome;
  li.querySelector('.ramo').textContent = [e.ramo, nota].filter(Boolean).join(', ');
  li.querySelector('.endereco').textContent = e.endereco ?? '';
  li.querySelector('.rede').textContent = e.rede ? `Sem site próprio, só ${e.rede}` : '';

  const zap = whatsapp(e.telefoneInternacional);
  const fone = (e.telefoneInternacional ?? e.telefone ?? '').replace(/[^\d+]/g, '');
  const acoes = [];
  if (zap) acoes.push(botao('WhatsApp', { classe: 'zap', href: zap, rotulo: `WhatsApp de ${e.nome}` }));
  if (fone) acoes.push(botao(e.telefone ?? fone, { href: `tel:${fone}`, rotulo: `Ligar para ${e.nome}: ${e.telefone ?? fone}` }));
  if (e.link) acoes.push(botao(e.rede, { href: e.link, rotulo: `${e.rede} de ${e.nome}` }));
  if (e.mapa) acoes.push(botao('Mapa', { href: e.mapa, rotulo: `${e.nome} no mapa` }));
  li.querySelector('.acoes').append(...acoes, ultimaAcao);
  return li;
}

/* ---------- Meus leads ---------- */

const guardado = (id) => leads.some((l) => l.id === id);

function receberLeads(novos) {
  leads = novos;
  const total = document.querySelector('[data-total-leads]');
  total.textContent = numero(leads.length);
  total.hidden = !leads.length;
  $('info-leads').textContent = leads.length
    ? plural(leads.length, 'empresa guardada', 'empresas guardadas')
    : 'Empresas que você guardou';
  desenharLeads();
}

const simples = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

function desenharLeads() {
  $('leads-vazio').hidden = leads.length > 0;
  $('leads-cheio').hidden = !leads.length;
  const termo = simples($('filtro').value.trim());
  const visiveis = leads.filter((l) => simples(`${l.nome} ${l.ramo ?? ''} ${l.endereco ?? ''}`).includes(termo));
  $('lista-leads').replaceChildren(...visiveis.map((l) =>
    itemEmpresa(l, botao('Remover', { rotulo: `Remover ${l.nome}`, aoClicar: (b) => removerLead(l, b) }))));
}

async function removerLead(lead, b) {
  if (!confirm(`Remover "${lead.nome}" dos seus leads?`)) return;
  b.disabled = true;
  $('erro-leads').textContent = '';
  try {
    receberLeads((await api(`leads?id=${encodeURIComponent(lead.id)}`, { method: 'DELETE' })).leads);
    atualizarBotoes();
  } catch (e) {
    b.disabled = false;
    $('erro-leads').textContent = e.message;
  }
}

async function guardar(empresas, b) {
  b.disabled = true;
  $('erro-busca').textContent = '';
  try {
    receberLeads((await enviar('leads', { empresas })).leads);
  } catch (e) {
    $('erro-busca').textContent = `Não guardei. ${e.message}`;
    $('erro-busca').scrollIntoView({ block: 'center' });
  }
  atualizarBotoes();
}

/* ---------- Prospectar ---------- */

const botoesGuardar = new Map();

function atualizarBotoes() {
  for (const [id, b] of botoesGuardar) {
    const ja = guardado(id);
    b.textContent = ja ? 'Guardado' : 'Guardar';
    b.disabled = ja;
  }
  const faltam = busca?.achados.filter((e) => !guardado(e.id)).length ?? 0;
  $('guardar-todas').hidden = buscando || !faltam;
  $('guardar-todas').disabled = false;
}

function desenharBusca() {
  $('resultado').hidden = !busca;
  if (!busca) return;
  // Só acrescenta o que é novo, para a lista não pular enquanto a pessoa lê.
  for (const e of busca.achados) {
    if (botoesGuardar.has(e.id)) continue;
    const b = botao('Guardar', { aoClicar: (el) => guardar([e], el) });
    botoesGuardar.set(e.id, b);
    $('lista-busca').append(itemEmpresa(e, b));
  }
  const n = busca.achados.length;
  $('resumo-titulo').textContent = n
    ? plural(n, 'empresa sem site', 'empresas sem site')
    : buscando ? 'Procurando…' : 'Nenhuma empresa sem site';
  $('resumo-info').textContent =
    `${busca.tipo} em ${busca.local}. ${plural(busca.analisadas.length, 'empresa analisada', 'empresas analisadas')}, ` +
    `${plural(busca.consultas, 'consulta', 'consultas')} ao Google.`;
  $('andamento').hidden = !buscando;
  $('mais').hidden = buscando || !busca.fila.length;
  atualizarBotoes();
}

// Abrir o WhatsApp no celular pode recarregar a página; guardar a busca evita gastar consultas de novo.
function lerBuscaSalva() {
  try { return JSON.parse(sessionStorage.getItem('busca')); } catch { return null; }
}
function salvarBusca() {
  try { sessionStorage.setItem('busca', JSON.stringify(busca)); } catch {}
}

async function procurar(iniciar) {
  buscando = true;
  $('buscar').disabled = true;
  $('buscar').textContent = 'Buscando…';
  $('erro-busca').textContent = '';
  try {
    if (iniciar) {
      busca = null;
      botoesGuardar.clear();
      $('lista-busca').replaceChildren();
      desenharBusca();
      busca = await iniciar();
    }
    desenharBusca();
    await avancar(busca, (p) => enviar('empresas', p), {
      limite: CONSULTAS_POR_VEZ,
      aoAndar: () => { salvarBusca(); desenharBusca(); },
    });
  } catch (e) {
    $('erro-busca').textContent = e.message;
  }
  buscando = false;
  $('buscar').disabled = false;
  $('buscar').textContent = 'Buscar';
  salvarBusca();
  desenharBusca();
}

$('form-busca').addEventListener('submit', (ev) => {
  ev.preventDefault();
  const tipo = $('tipo').value.trim();
  const local = $('local').value.trim();
  if (!tipo || !local || buscando) return;
  document.activeElement?.blur();
  procurar(async () => novaBusca(tipo, await enviar('local', { local })));
});
$('continuar').addEventListener('click', () => procurar());
$('guardar-todas').addEventListener('click', (ev) =>
  guardar(busca.achados.filter((e) => !guardado(e.id)), ev.currentTarget));
$('filtro').addEventListener('input', desenharLeads);

$('form-entrar').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  $('erro-entrar').textContent = '';
  try {
    await enviar('entrar', { senha: $('senha').value });
    $('senha').value = '';
    await iniciar();
  } catch (e) {
    $('erro-entrar').textContent = e.message;
  }
});

async function iniciar() {
  if (busca) {
    $('tipo').value = busca.tipo;
    $('local').value = busca.local;
  }
  try {
    receberLeads((await api('leads')).leads);
  } catch (e) {
    if (!$('tela-entrar').hidden) return;
    $('erro-leads').textContent = e.message;
  }
  desenharBusca();
  navegar();
}

addEventListener('hashchange', () => { if ($('tela-entrar').hidden) navegar(); });
iniciar();
