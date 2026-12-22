import { getProfile, hasData, fillTab } from './fill.js';

// Só as páginas da própria extensão podem ler os dados salvos.
chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });

chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') chrome.runtime.openOptionsPage();
});

chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command !== 'preencher' || !tab?.id) return;
  const profile = await getProfile();
  if (!hasData(profile)) return chrome.runtime.openOptionsPage();
  try {
    await fillTab(tab.id, profile);
  } catch (e) {
    console.warn('Não foi possível preencher esta página:', e.message);
  }
});
