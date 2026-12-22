export async function getProfile() {
  return (await chrome.storage.local.get('profile')).profile || {};
}

// "pais" já vem preenchido com Brasil, então sozinho não conta.
export const hasData = (p) => Object.entries(p).some(([k, v]) => v && k !== 'pais');

// Injeta o preenchedor na aba e devolve { filled: [...], missing: [...] }.
export async function fillTab(tabId, profile) {
  const target = { tabId, allFrames: true };
  await chrome.scripting.executeScript({ target, files: ['content.js'] });
  const frames = await chrome.scripting.executeScript({
    target,
    func: (p) => globalThis.__preencheFacil?.fill(p),
    args: [profile],
  });
  const all = frames.map((f) => f.result).filter(Boolean);
  const missing = new Set(all.flatMap((r) => r.missing));
  return { filled: all.flatMap((r) => r.filled), missing: [...missing] };
}
