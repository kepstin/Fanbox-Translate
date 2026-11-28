const DEFAULTS = { mode: 'official', cobanDict: true, pixivDict: true, pixivOfficial: true, protectLang: true };
const $ = (id) => document.getElementById(id);
let settings = { ...DEFAULTS };
let tab = null;

const status = (t) => { $('status').textContent = t; };
const isOurs = (url) => /^https:\/\/([^/]+\.)?(fanbox\.cc|pixiv\.net)\//.test(url || '');

async function save(patch) {
  settings = { ...settings, ...patch };
  await chrome.storage.local.set(settings);
  await chrome.runtime.sendMessage({ type: 'ft-apply' });
  if (tab && isOurs(tab.url)) {
    chrome.tabs.reload(tab.id);
    status('Saved — page reloaded.');
  } else {
    status('Saved.');
  }
}

(async () => {
  settings = await chrome.storage.local.get(DEFAULTS);
  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  document.querySelector(`input[name=mode][value=${settings.mode}]`).checked = true;
  for (const id of ['cobanDict', 'pixivDict', 'pixivOfficial', 'protectLang']) $(id).checked = settings[id];

  document.querySelectorAll('input[name=mode]').forEach((r) =>
    r.addEventListener('change', () => save({ mode: r.value })));
  for (const id of ['cobanDict', 'pixivDict', 'pixivOfficial']) {
    $(id).addEventListener('change', (e) => save({ [id]: e.target.checked }));
  }
  $('protectLang').addEventListener('change', (e) => {
    if (!e.target.checked && !confirm('Without protection, saving pixiv settings while the interface is in English could change your profile language or region, and pixivcoban may disappear from FANBOX. Turn protection off?')) {
      e.target.checked = true; return;
    }
    save({ protectLang: e.target.checked });
  });
})();
