import { getProfile, hasData, fillTab, fillCode, notify, watchTab } from './fill.js';
import { isConnected, testMail, waitForCode } from './mail.js';

// Só as páginas da própria extensão podem ler os dados salvos.
chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });

const WATCH_MS = 10 * 60 * 1000;

chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') chrome.runtime.openOptionsPage();
});

// ---------- Códigos ----------
const searching = new Map(); // tabId -> busca em andamento

// Busca o código e preenche sozinho apenas se o remetente for do mesmo site.
function findCode(tabId, host, length, ignore = []) {
  if (!searching.has(tabId)) {
    const job = (async () => {
      const { email } = await getProfile();
      if (!email) return { error: 'no-email' };
      const hit = await waitForCode({ email, host, length, ignore });
      if (hit.match) {
        hit.filled = await fillCode(tabId, hit.code, host).catch(() => false);
        if (hit.filled) await remember(hit.id);
      }
      return hit;
    })().finally(() => searching.delete(tabId));
    searching.set(tabId, job);
  }
  return searching.get(tabId);
}

const usedIds = async () => (await chrome.storage.session.get('used')).used ?? [];
const remember = async (id) => chrome.storage.session.set({ used: [...(await usedIds()), id].slice(-30) });

async function autoCode(tabId, host, length) {
  const hit = await findCode(tabId, host, length, await usedIds());
  if (hit.code && !hit.match) await notify(tabId, `Preenche Fácil: chegou um código de ${hit.from}. Clique no ícone da extensão para conferir e usar.`).catch(() => {});
}

// ---------- Vigia: a tela do código costuma vir depois do cadastro ----------
async function startWatch(tabId, host) {
  await chrome.storage.session.set({ [`watch${tabId}`]: { host, until: Date.now() + WATCH_MS } });
  await watchTab(tabId, WATCH_MS).catch(() => {});
}

chrome.tabs.onUpdated.addListener(async (tabId, change) => {
  if (change.status !== 'complete') return;
  const key = `watch${tabId}`;
  const watch = (await chrome.storage.session.get(key))[key];
  if (!watch) return;
  const left = watch.until - Date.now();
  // Ao mudar de site o Chrome retira o acesso à aba, e a vigia acaba aqui.
  const ok = left > 0 && await watchTab(tabId, left).then(() => true, () => false);
  if (!ok) await chrome.storage.session.remove(key);
});
chrome.tabs.onRemoved.addListener((tabId) => chrome.storage.session.remove(`watch${tabId}`));

// Preenche os dados e informa se a página pede um código.
async function fillPage(tabId, profile) {
  const result = await fillTab(tabId, profile);
  result.connected = await isConnected(profile.email);
  if (result.connected && !result.code && result.filled.includes('E-mail')) await startWatch(tabId, result.host);
  return result;
}

// ---------- Atualização ----------
// O instalador troca os arquivos na pasta; aqui a extensão percebe e se recarrega.
chrome.alarms.create('atualizar', { periodInMinutes: 15 });
chrome.alarms.onAlarm.addListener(async ({ name }) => {
  if (name !== 'atualizar' || searching.size) return;
  const onDisk = await fetch(chrome.runtime.getURL('manifest.json'), { cache: 'no-store' }).then((r) => r.json()).catch(() => null);
  if (!onDisk || onDisk.version === chrome.runtime.getManifest().version) return;
  // Com a tela de dados aberta, espera: recarregar perderia o que está sendo digitado.
  const open = await chrome.runtime.getContexts({ contextTypes: ['TAB', 'POPUP'] });
  if (!open.length) chrome.runtime.reload();
});

// ---------- Entradas ----------
chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command !== 'preencher' || !tab?.id) return;
  const profile = await getProfile();
  if (!hasData(profile)) return chrome.runtime.openOptionsPage();
  try {
    const { code, connected, host } = await fillPage(tab.id, profile);
    if (code && ['phone', 'app'].includes(code.channel)) {
      await notify(tab.id, code.channel === 'phone' ? 'Preenche Fácil: este código foi para o seu celular.' : 'Preenche Fácil: este código está no seu aplicativo.');
    } else if (code && connected) await autoCode(tab.id, host, code.length);
  } catch (e) {
    console.warn('Não foi possível preencher esta página:', e.message);
  }
});

const HANDLERS = {
  fill: async ({ tabId }) => fillPage(tabId, await getProfile()),
  findCode: ({ tabId, host, length }) => findCode(tabId, host, length),
  useCode: ({ tabId, host, code }) => fillCode(tabId, code, host),
  testMail: ({ email }) => testMail(email),
};

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (sender.id !== chrome.runtime.id) return;
  // Da página só aceitamos o aviso de que apareceu um campo de código; nada é devolvido a ela.
  if (msg.type === 'codeField') {
    if (!sender.tab) return;
    getProfile().then(({ email }) => isConnected(email)).then((on) => on && autoCode(sender.tab.id, new URL(sender.url).hostname, msg.length));
    return;
  }
  if (!sender.url?.startsWith(chrome.runtime.getURL('')) || !Object.hasOwn(HANDLERS, msg.type)) return;
  HANDLERS[msg.type](msg).then((value) => reply({ value }), (e) => reply({ failed: e.message }));
  return true;
});
