export async function getProfile() {
  return (await chrome.storage.local.get('profile')).profile || {};
}

// "pais" já vem preenchido com Brasil, então sozinho não conta.
export const hasData = (p) => Object.entries(p).some(([k, v]) => v && k !== 'pais');

async function run(tabId, func, args = []) {
  const target = { tabId, allFrames: true };
  await chrome.scripting.executeScript({ target, files: ['content.js'] });
  return (await chrome.scripting.executeScript({ target, func, args })).map((f) => f.result);
}

// Injeta o preenchedor na aba.
// Devolve { filled: [...], missing: [...], code: { length } | null, host }.
export async function fillTab(tabId, profile) {
  const frames = await run(tabId, (p) => globalThis.__preencheFacil?.fill(p), [profile]);
  const all = frames.filter(Boolean);
  const code = all.find((r) => r.code);
  return {
    filled: all.flatMap((r) => r.filled),
    missing: [...new Set(all.flatMap((r) => r.missing))],
    code: code?.code ?? null,
    host: (code ?? all[0])?.host ?? '',
  };
}

// O endereço é conferido de novo dentro da página, na hora de preencher.
export async function fillCode(tabId, code, host) {
  const frames = await run(tabId, (c, h) => globalThis.__preencheFacil?.fillCode(c, h), [code, host]);
  return frames.some(Boolean);
}

export const watchTab = (tabId, ms) => run(tabId, (t) => { globalThis.__preencheFacil?.watch(t); }, [ms]);
export const notify = (tabId, text) =>
  run(tabId, (t) => { if (window === window.top) globalThis.__preencheFacil?.toast(t); }, [text]);
