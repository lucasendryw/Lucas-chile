// Lê e-mails recentes do Outlook/Hotmail ou do Gmail já logado neste Chrome.
// Abre o e-mail numa aba em segundo plano, lê a lista e fecha a aba. Nada sai do navegador.
// No Gmail tenta antes o feed, que é mais rápido, mas o Google não garante para toda conta.
import { extractCode, looksLikeCodeMail, senderMatchesSite } from './codes.js';

const MAX_AGE_MIN = 10;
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
// Alguns sites não desenham a lista em aba escondida; aí usa uma janelinha sem foco.
async function openPage(url, inWindow) {
  if (!inWindow) return (await chrome.tabs.create({ url, active: false })).id;
  const win = await chrome.windows.create({ url, focused: false, type: 'popup', width: 900, height: 700 });
  return win.tabs[0].id;
}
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
const withAge = (rows) => (rows ?? []).map((r) => ({ ...r, age: ageOf(r.time) }));

// ---------- Funções injetadas no Gmail ----------
function gmailAccount() {
  return document.title.match(/[^\s<>()]+@[^\s<>()]+/)?.[0] ?? null;
}
function gmailRows() {
  const rows = [...document.querySelectorAll('tr.zA')].slice(0, 15).map((row) => ({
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
    // O endereço real fica na dica do remetente; o nome exibido não é confiável.
    const from = [...row.querySelectorAll('[title]')].map((n) => n.title.trim()).find((t) => /^[^\s<>@]+@[^\s<>@]+$/.test(t)) ?? '';
    return {
      id: row.getAttribute('data-convid') || row.id,
      subject: leaves.filter((t) => !isTime(t)).join('\n'),
      snippet: '',
      from,
      name: leaves.find((t) => t.length > 2 && !isTime(t)) ?? '',
      time: leaves.find(isTime) ?? '',
    };
  });
  return rows.length ? rows : null;
}
// Caixa separada em "Destaques" e "Outros": códigos podem cair na segunda.
function outlookOther() {
  const tab = [...document.querySelectorAll('[role="tab"], [role="radio"]')].find((n) => /^(outros?|other)\b/i.test(n.textContent.trim()));
  tab?.click();
  return !!tab;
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
// Cada fonte devolve { read(), body(id), close() } ou { error }.
async function openGmail(email) {
  const url = (hash) => `https://mail.google.com/mail/u/?authuser=${encodeURIComponent(email)}#${hash}`;
  const body = async (id) => {
    const tabId = await openPage(url(`all/${id}`));
    const text = await untilReady(tabId, gmailBody, 15);
    await closePage(tabId);
    return text ?? '';
  };
  const index = await findFeedIndex(email);
  if (index >= 0) return { read: async () => (await readFeed(index))?.mails ?? [], body, close: async () => {} };

  const tabId = await openPage(url('search/newer_than%3A1d'));
  const account = await untilReady(tabId, gmailAccount, 25);
  if (!account || !same(account, email)) {
    await closePage(tabId);
    return { error: account ? 'other-account' : 'no-login' };
  }
  let first = true;
  return {
    read: async () => {
      if (!first) { await chrome.tabs.reload(tabId); await wait(1500); }
      first = false;
      return withAge(await untilReady(tabId, gmailRows, 8));
    },
    body,
    close: () => closePage(tabId),
  };
}

async function openOutlook(email) {
  const url = `https://outlook.live.com/mail/0/inbox?login_hint=${encodeURIComponent(email)}`;
  const { outlookWindow = false } = await chrome.storage.local.get('outlookWindow');
  for (const inWindow of outlookWindow ? [true] : [false, true]) {
    const tabId = await openPage(url, inWindow);
    if (!(await untilReady(tabId, outlookRows, 25))) {
      const outside = !(await chrome.tabs.get(tabId).catch(() => null))?.url;
      await closePage(tabId);
      if (outside) return { error: 'no-login' };
      continue;
    }
    if (inWindow && !outlookWindow) await chrome.storage.local.set({ outlookWindow: true });
    let first = true;
    return {
      read: async () => {
        if (!first) { await chrome.tabs.reload(tabId); await wait(1500); }
        first = false;
        const main = await untilReady(tabId, outlookRows, 15);
        const hasOther = main && await inTab(tabId, outlookOther);
        if (hasOther) await wait(1200);
        const other = hasOther ? await inTab(tabId, outlookRows) : [];
        const all = new Map([...(main ?? []), ...(other ?? [])].map((m) => [m.id, m]));
        return withAge([...all.values()]);
      },
      body: async (id) => {
        const before = await inTab(tabId, outlookBody);
        if (!(await inTab(tabId, outlookClick, [id]))) {
          // Está na outra metade da caixa: recarrega para voltar a "Destaques".
          await chrome.tabs.reload(tabId);
          await wait(1500);
          await untilReady(tabId, outlookRows, 15);
          if (!(await inTab(tabId, outlookClick, [id]))) return '';
        }
        for (let i = 0; i < 16; i++) {
          await wait(500);
          const text = await inTab(tabId, outlookBody);
          if (text && text !== before) return text;
        }
        return '';
      },
      close: () => closePage(tabId),
    };
  }
  return { error: 'no-list' };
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

// Espera chegar um código. Devolve { code, from, match } ou { error }.
// Um código de remetente diferente do site só volta se nada melhor aparecer logo.
export async function waitForCode({ email, host, length = 0, seconds = 60, ignore = [] }) {
  const source = await openSource(email);
  if (source.error) return { error: source.error };
  const start = Date.now();
  const bodies = new Map();
  try {
    for (;;) {
      const mails = (await source.read()).filter((m) => m.age <= MAX_AGE_MIN && !ignore.includes(m.id));
      mails.sort((a, b) => a.age - b.age);
      let other = null;
      for (const m of mails) {
        const match = senderMatchesSite(m.from, host);
        const text = `${m.subject}\n${m.snippet}`;
        let code = extractCode(text, length);
        // O resumo às vezes corta antes do código: abre a mensagem, uma vez só.
        if (!code && m.id && (match || bodies.has(m.id) || (looksLikeCodeMail(text) && bodies.size < 2))) {
          if (!bodies.has(m.id)) bodies.set(m.id, await source.body(m.id));
          code = extractCode(`${m.subject}\n${bodies.get(m.id)}`, length);
        }
        if (!code) continue;
        const hit = { code, from: m.from || m.name || 'remetente desconhecido', id: m.id, match };
        if (match) return hit;
        other ??= hit;
      }
      const elapsed = (Date.now() - start) / 1000;
      if (other && elapsed > 8) return other;
      if (elapsed > seconds) return { error: 'timeout' };
      await wait(4000);
    }
  } finally {
    await source.close();
  }
}
