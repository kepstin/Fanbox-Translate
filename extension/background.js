// Fanbox Translate — service worker
// Registers the page scripts that switch FANBOX/pixiv to official English and the profile-language
// guard, according to the user's settings.

const DEFAULTS = { mode: 'official', cobanDict: true, pixivDict: true, pixivOfficial: true, protectLang: true };
const SWAP_ID = 'ft-swap';
const PIXIV_ID = 'ft-swap-pixiv';
const GUARD_ID = 'ft-guard';

let chain = Promise.resolve();
function sync() {
  chain = chain.then(doSync).catch((err) => console.warn('[Fanbox Translate]', err));
  return chain;
}

async function doSync() {
  const s = await chrome.storage.local.get(DEFAULTS);
  const existing = await chrome.scripting.getRegisteredContentScripts({ ids: [SWAP_ID, PIXIV_ID, GUARD_ID] });
  if (existing.length) await chrome.scripting.unregisterContentScripts({ ids: existing.map((x) => x.id) });

  if (s.protectLang) {
    await chrome.scripting.registerContentScripts([{
      id: GUARD_ID,
      matches: ['https://*.pixiv.net/*', 'https://*.fanbox.cc/*'],
      js: ['guard.js'],
      runAt: 'document_start',
      world: 'MAIN',
      allFrames: true,
      persistAcrossSessions: true
    }]);
  }
  if (s.pixivOfficial) {
    await chrome.scripting.registerContentScripts([{
      id: PIXIV_ID,
      matches: ['https://www.pixiv.net/*'],
      js: ['swap-pixiv.js'],
      runAt: 'document_start',
      world: 'MAIN',
      persistAcrossSessions: true
    }]);
  }
  if (s.mode !== 'official') return;

  await chrome.scripting.registerContentScripts([{
    id: SWAP_ID,
    matches: ['https://*.fanbox.cc/*'],
    js: ['swap.js'],
    runAt: 'document_start',
    world: 'MAIN',
    persistAcrossSessions: true
  }]);
}

chrome.runtime.onInstalled.addListener(sync);
chrome.runtime.onStartup.addListener(sync);

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg && msg.type === 'ft-alert' && sender.tab) {
    chrome.action.setBadgeBackgroundColor({ color: '#d93025', tabId: sender.tab.id });
    chrome.action.setBadgeText({ text: '!', tabId: sender.tab.id });
    chrome.action.setTitle({ title: 'Fanbox Translate — ' + msg.text, tabId: sender.tab.id });
    return;
  }
  if (msg && msg.type === 'ft-apply') {
    sync().then(() => reply({ ok: true }));
    return true;
  }
});
