// Lê e-mails recentes do Outlook/Hotmail ou do Gmail já logado neste Chrome. Nada sai do navegador.
// Outlook: lê por script a aba que já estiver aberta. Se não houver, cria uma fixada e a reaproveita sempre.
// Gmail: usa o feed, sem abrir nada; se o Google recusar, lê uma aba em segundo plano.
import { extractCode, looksLikeCodeMail, senderMatchesSite } from './codes.js';

const MAX_AGE_MIN = 10;
const TOP = 3; // em cada pasta, os 3 primeiros e-mails têm prioridade
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

// ---------- Qual serviço ----------
export function providerOf(email = '') {
  const domain = email.split('@')[1]?.toLowerCase() ?? '';
  if (/^(hotmail|outlook|live|msn)\./.test(domain)) return 'outlook';
  if (!domain || /^(yahoo|ymail|icloud|me|uol|bol|terra|ig|proton|protonmail|aol)\./.test(domain)) return null;
  return 'gmail'; // inclui e-mails de empresa que usam o Gmail
}
const ORIGINS = { gmail: 'https://mail.google.com/*', outlook: 'https://outlook.live.com/*' };
const permission = (email) => ({ origins: [ORIGINS[providerOf(email)]] });

export const isConnected = async (email) => !!providerOf(email) && chrome.permissions.contains(permission(email));
export const connect = (email) => chrome.permissions.request(permission(email));
export const disconnect = () => chrome.permissions.remove({ origins: Object.values(ORIGINS) });

// ---------- Feed ----------
const unescapeXml = (s) =>
  s.replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const tag = (xml, name) => unescapeXml(xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))?.[1] ?? '');

async function readFeed(index) {
  try {
    const res = await fetch(`https://mail.google.com/mail/u/${index}/feed/atom`, { credentials: 'include', cache: 'no-store' });
    const xml = await res.text();
    if (!res.ok || !/<feed[\s>]/.test(xml)) return null;
    const mails = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => ({
      id: unescapeXml(e.match(/<link[^>]*href="([^"]*)"/)?.[1] ?? '').match(/message_id=([\da-f]+)/i)?.[1] ?? '',
      subject: tag(e, 'title'),
      snippet: tag(e, 'summary'),
      from: tag(e, 'email'),
      age: (Date.now() - Date.parse(tag(e, 'issued') || tag(e, 'modified'))) / 60000,
    }));
    return { account: tag(xml, 'title').match(/[^\s<>]+@[^\s<>]+/)?.[0] ?? '', mails };
  } catch {
    return null;
  }
}

async function findFeedIndex(email) {
  const seen = new Set();
  for (let i = 0; i < 6; i++) {
    const feed = await readFeed(i);
    if (!feed || seen.has(feed.account)) return -1;
    if (same(feed.account, email)) return i;
    seen.add(feed.account);
  }
  return -1;
}

// ---------- Aba em segundo plano ----------
const openPage = async (url) => (await chrome.tabs.create({ url, active: false })).id;
const closePage = (tabId) => chrome.tabs.remove(tabId).catch(() => {});

async function inTab(tabId, func, args = []) {
  try {
    return (await chrome.scripting.executeScript({ target: { tabId }, func, args }))[0].result;
  } catch {
    return null; // ainda carregando, ou foi parar na tela de login
  }
}

async function untilReady(tabId, func, seconds, args) {
  let outside = 0;
  for (let i = 0; i < seconds * 2; i++) {
    const result = await inTab(tabId, func, args);
    if (result) return result;
    // Sem permissão o Chrome esconde o endereço: sinal de que saiu do e-mail para o login.
    const tab = await chrome.tabs.get(tabId).catch(() => null);
    if (!tab) return null;
    outside = tab.status === 'complete' && !tab.url ? outside + 1 : 0;
    if (outside > 12) return null;
    await wait(500);
  }
  return null;
}

// "15:30" ou "3:30 PM" só aparece em e-mails de hoje; o resto conta como antigo.
export function ageOf(time, now = new Date()) {
  const m = time.match(/^(\d{1,2})[:.h](\d{2})\s*(?:([ap])\.?\s?m\.?)?$/i);
  if (!m) return Infinity;
  const hour = m[3] ? (m[1] % 12) + (m[3].toLowerCase() === 'p' ? 12 : 0) : +m[1];
  const age = (now.getHours() * 60 + now.getMinutes() - hour * 60 - m[2] + 1440) % 1440;
  return age >= 1438 ? 0 : age; // relógios levemente diferentes
}
// Sem hora legível, só confia nos primeiros da lista, que são os mais novos.
const withAge = (rows) => (rows ?? []).map((r, i) => ({ ...r, age: r.time ? ageOf(r.time) : i < TOP ? MAX_AGE_MIN : Infinity }));

// ---------- Funções injetadas no Gmail ----------
function gmailAccount() {
  return document.title.match(/[^\s<>()]+@[^\s<>()]+/)?.[0] ?? null;
}
function gmailRows() {
  const rows = [...document.querySelectorAll('tr.zA')].filter((n) => n.checkVisibility()).slice(0, 15).map((row) => ({
    id: row.querySelector('[data-legacy-last-message-id]')?.getAttribute('data-legacy-last-message-id')
      ?? row.querySelector('[data-legacy-thread-id]')?.getAttribute('data-legacy-thread-id') ?? '',
    subject: row.querySelector('.bog')?.textContent ?? '',
    snippet: row.querySelector('.y2')?.textContent ?? '',
    from: [...row.querySelectorAll('span[email]')].at(-1)?.getAttribute('email') ?? '',
    time: [...row.querySelectorAll('td.xW span')].map((s) => s.textContent.trim()).find(Boolean) ?? '',
  }));
  return rows.length ? rows : null;
}
function gmailBody() {
  return [...document.querySelectorAll('.a3s')].map((n) => n.innerText.trim()).filter(Boolean).at(-1) ?? null;
}

// ---------- Funções injetadas no Outlook ----------
function outlookRows() {
  const rows = [...document.querySelectorAll('[role="option"][data-convid], [role="listbox"] [role="option"]')].slice(0, 15).map((row) => {
    const leaves = [...row.querySelectorAll('*')].filter((n) => !n.children.length).map((n) => n.textContent.trim()).filter(Boolean);
    const isTime = (t) => /^\d{1,2}[:.h]\d{2}(\s*[ap]\.?\s?m\.?)?$/i.test(t);
    const isDate = (t) => /^\d{1,2}[/.-]\d{1,2}|^(seg|ter|qua|qui|sex|s[aá]b|dom|mon|tue|wed|thu|fri|sat|sun|ontem|yesterday)\b.*\d|^(ontem|yesterday)$/i.test(t);
    // O endereço real fica na dica do remetente; o nome exibido não é confiável.
    const from = [...row.querySelectorAll('[title]')].map((n) => n.title.trim()).find((t) => /^[^\s<>@]+@[^\s<>@]+$/.test(t)) ?? '';
    return {
      id: row.getAttribute('data-convid') || row.id,
      subject: leaves.filter((t) => !isTime(t) && !isDate(t)).join('\n'),
      snippet: '',
      from,
      name: leaves.find((t) => t.length > 2 && !isTime(t)) ?? '',
      time: leaves.find(isTime) ?? leaves.find(isDate) ?? '',
    };
  });
  return rows.length ? rows : null;
}
// Caixa separada em "Destaques" e "Outros": códigos podem cair na segunda.
function outlookPivot(other) {
  const re = other ? /^(outros?|outras|other)\b/i : /^(destaques?|priorit[aá]ri[oa]s?|focused)\b/i;
  const tab = [...document.querySelectorAll('[role="tab"], [role="radio"]')].find((n) => re.test(n.textContent.trim()));
  tab?.click();
  return !!tab;
}
function outlookFolder(junk) {
  const re = junk ? /^\W*(lixo eletr[oô]nico|spam|junk)/i : /^\W*(caixa de entrada|inbox)/i;
  const item = [...document.querySelectorAll('[role="treeitem"]')]
    .find((n) => re.test(n.title || n.getAttribute('data-folder-name') || n.textContent.trim()));
  item?.click();
  return !!item;
}
// Com um e-mail sendo escrito, a aba do usuário não pode ser mexida.
function outlookWriting() {
  return !!document.querySelector('[role="textbox"][contenteditable="true"], [contenteditable="true"][aria-multiline="true"]');
}
function outlookClick(id) {
  const row = [...document.querySelectorAll('[role="option"]')].find((r) => (r.getAttribute('data-convid') || r.id) === id);
  row?.click();
  return !!row;
}
function outlookBody() {
  const nodes = document.querySelectorAll('[id^="UniqueMessageBody"], [aria-label="Corpo da mensagem"], [aria-label="Message body"]');
  return [...nodes].map((n) => n.innerText.trim()).filter(Boolean).at(-1) ?? null;
}

// ---------- Fontes ----------
// Cada fonte devolve { folders: [{ name, read() }], body(id), close() } ou { error }.
// body(id) é chamado logo depois do read() da pasta onde a mensagem está.
async function openGmail(email) {
  const url = (hash) => `https://mail.google.com/mail/u/?authuser=${encodeURIComponent(email)}#${hash}`;
  const body = async (id) => {
    const tabId = await openPage(url(`all/${id}`));
    const text = await untilReady(tabId, gmailBody, 15);
    await closePage(tabId);
    return text ?? '';
  };
  let tabId = null;
  const close = async () => { if (tabId !== null) await closePage(tabId); };
  // Abre a aba na primeira vez e depois só troca a pesquisa.
  const search = (query) => async () => {
    const page = url(`search/${encodeURIComponent(query)}`);
    if (tabId === null) tabId = await openPage(page);
    else { await chrome.tabs.update(tabId, { url: page }); await wait(1500); }
    const account = await untilReady(tabId, gmailAccount, 25);
    if (!account || !same(account, email)) return null;
    return withAge(await untilReady(tabId, gmailRows, 4));
  };

  const index = await findFeedIndex(email);
  if (index >= 0) {
    return {
      folders: [
        { name: 'Entrada', read: async () => (await readFeed(index))?.mails ?? [] },
        { name: 'todas as pastas', read: search('in:anywhere newer_than:1d') },
      ],
      body, close,
    };
  }
  const inbox = search('newer_than:1d'); // inclui as abas Promoções, Social e Atualizações
  if (!(await inbox())) {
    const account = await inTab(tabId, gmailAccount);
    await close();
    return { error: account ? 'other-account' : 'no-login' };
  }
  return { folders: [{ name: 'Entrada', read: inbox }, { name: 'Spam', read: search('in:spam newer_than:1d') }], body, close };
}

// Aba do Outlook que já está aberta, a usada por último.
async function existingOutlook() {
  const tabs = await chrome.tabs.query({ url: 'https://outlook.live.com/mail/*' });
  return tabs.sort((a, b) => (b.lastAccessed ?? 0) - (a.lastAccessed ?? 0))[0];
}

async function openOutlook(email) {
  const old = await existingOutlook();
  let tabId = old?.id;
  // O Chrome descarrega abas paradas para poupar memória: acorda antes de ler.
  if (old?.discarded) { await chrome.tabs.reload(tabId); await wait(1000); }
  if (!old) {
    const url = `https://outlook.live.com/mail/0/inbox?login_hint=${encodeURIComponent(email)}`;
    tabId = (await chrome.tabs.create({ url, active: false, pinned: true })).id;
  }

  const rows = (seconds) => untilReady(tabId, outlookRows, seconds);
  let ready = await rows(old ? 8 : 25);
  if (!ready && await inTab(tabId, outlookPivot, [true])) ready = await rows(4); // "Destaques" vazio
  if (!ready) {
    const inside = (await chrome.tabs.get(tabId).catch(() => null))?.url;
    if (!inside && !old) await closePage(tabId);
    return { error: inside ? 'no-list' : 'no-login' };
  }

  const writing = await inTab(tabId, outlookWriting);
  const go = (func, arg) => (writing ? false : inTab(tabId, func, [arg]));
  const start = Date.now();
  let refreshed = !old;
  const goInbox = async () => {
    const moved = await go(outlookFolder, false);
    if (moved) await wait(400);
    return (await go(outlookPivot, false)) || moved;
  };
  return {
    folders: [
      { name: 'Destaques', read: async () => {
        // O Outlook recebe sozinho as mensagens novas. Se nada vier, a aba pode ter adormecido: recarrega uma vez.
        if (!refreshed && !writing && Date.now() - start > 20000) {
          refreshed = true;
          await chrome.tabs.reload(tabId);
          await wait(1500);
          await rows(15);
        }
        if (await goInbox()) await wait(800);
        return withAge(await rows(2));
      } },
      { name: 'Outros', read: async () => {
        if (!(await go(outlookPivot, true))) return [];
        await wait(800);
        return withAge(await rows(2));
      } },
      { name: 'Lixo Eletrônico', read: async () => {
        if (!(await go(outlookFolder, true))) return [];
        await wait(800);
        return withAge(await rows(2));
      } },
    ],
    body: async (id) => {
      const before = await inTab(tabId, outlookBody);
      if (!(await go(outlookClick, id))) return '';
      for (let i = 0; i < 24; i++) {
        await wait(300);
        const text = await inTab(tabId, outlookBody);
        if (text && text !== before) return text;
      }
      return before ?? ''; // a mensagem já estava aberta
    },
    close: goInbox, // devolve a aba na caixa de entrada; ela fica para a próxima vez
  };
}

async function openSource(email) {
  const provider = providerOf(email);
  if (!provider) return { error: 'unsupported' };
  return provider === 'outlook' ? openOutlook(email) : openGmail(email);
}

// ---------- Busca ----------
export async function testMail(email) {
  const source = await openSource(email);
  if (source.error) return source.error;
  await source.close();
  return 'ok';
}

// Espera chegar um código. Devolve { code, from, folder, match } ou { error }.
// Ordem: os 3 primeiros de cada pasta e, só se não houver nada neles, os seguintes.
// Um código de remetente diferente do site só volta se nada melhor aparecer logo.
export async function waitForCode({ email, host, length = 0, seconds = 80, ignore = [] }) {
  const source = await openSource(email);
  if (source.error) return { error: source.error };
  const start = Date.now();
  const bodies = new Map();
  const fresh = (m) => m.age <= MAX_AGE_MIN && !ignore.includes(m.id);
  const hitOf = (m, folder, code) => ({
    code, folder, id: m.id, from: m.from || m.name || 'remetente desconhecido', match: senderMatchesSite(m.from, host),
  });
  try {
    for (;;) {
      let other = null; // dos 3 primeiros, mas de outro remetente
      const later = []; // do 4º e-mail em diante
      for (const { name, read } of source.folders) {
        const mails = (await read()) ?? [];
        for (const m of mails.slice(0, TOP).filter(fresh)) {
          const text = `${m.subject}\n${m.snippet}`;
          let code = extractCode(text, length);
          // O resumo às vezes corta antes do código: abre a mensagem, uma vez só.
          if (!code && m.id && (bodies.has(m.id) || senderMatchesSite(m.from, host) || (looksLikeCodeMail(text) && bodies.size < 6))) {
            if (!bodies.has(m.id)) bodies.set(m.id, await source.body(m.id));
            code = extractCode(`${m.subject}\n${bodies.get(m.id)}`, length);
          }
          if (!code) continue;
          const hit = hitOf(m, name, code);
          if (hit.match) return hit;
          other ??= hit;
        }
        for (const m of mails.slice(TOP).filter(fresh)) {
          const code = extractCode(`${m.subject}\n${m.snippet}`, length);
          if (code) later.push(hitOf(m, name, code));
        }
      }
      const match = later.find((h) => h.match);
      if (match) return match;
      const elapsed = (Date.now() - start) / 1000;
      other ??= later[0];
      if (other && elapsed > 8) return other;
      if (elapsed > seconds) return { error: 'timeout' };
      await wait(3000);
    }
  } finally {
    await source.close();
  }
}
