// Fanbox Translate — pixiv.net (experimental), runs in the page context at start-up.
// pixiv.net is a Next.js app: the interface language comes in __NEXT_DATA__ ("lang":"ja")
// and, during in-app navigation, in /_next/data/…json files. The app receives "en" instead,
// only in this browser: the profile setting on the server stays Japanese.
// Settings pages are covered too: guard.js prevents English from being saved as profile language.
(() => {
  if (window.__ftSwapPixiv) return;
  window.__ftSwapPixiv = true;

  const de = document.documentElement;
  de.dataset.ftSwapped = '1';

  // Only "lang":"ja" (the interface language) changes; other languages (e.g. a novel's) stay.
  const LANG_RE = /"lang"\s*:\s*"ja"/g;
  const swapText = (txt) => {
    if (typeof txt !== 'string' || !txt.includes('"lang"')) return txt;
    return txt.replace(LANG_RE, '"lang":"en"');
  };
  // Real profile language: the first "lang" in __NEXT_DATA__, read before the change.
  const recordOrig = (txt) => {
    const m = /"lang"\s*:\s*"([A-Za-z_-]{2,10})"/.exec(txt || '');
    if (m) de.dataset.ftOrigLang = m[1];
  };

  // 1) __NEXT_DATA__: rewritten as soon as it appears, before Next.js reads it.
  const textDesc = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent');
  const fixed = new WeakSet();
  const fixNextData = (el) => {
    if (fixed.has(el)) return;
    fixed.add(el);
    const raw = textDesc.get.call(el);
    recordOrig(raw);
    const out = swapText(raw);
    if (out !== raw) textDesc.set.call(el, out);
  };
  const existing = document.getElementById('__NEXT_DATA__');
  if (existing) {
    fixNextData(existing);
  } else {
    const mo = new MutationObserver((records) => {
      for (const r of records) {
        for (const n of r.addedNodes) {
          if (n.nodeType === 1 && n.id === '__NEXT_DATA__') { fixNextData(n); mo.disconnect(); return; }
        }
      }
    });
    mo.observe(de, { childList: true, subtree: true });
    document.addEventListener('DOMContentLoaded', () => {
      mo.disconnect();
      const el = document.getElementById('__NEXT_DATA__');
      if (el) fixNextData(el);
    }, { once: true });
  }

  // 2) In-app navigation: only /_next/data/ responses are touched.
  const origFetch = window.fetch;
  window.fetch = async function (input, init) {
    const res = await origFetch.apply(this, arguments);
    try {
      const url = typeof input === 'string' ? input : (input && input.url) || String(input || '');
      if (!url.includes('/_next/data/') || !res.ok) return res;
      const txt = await res.clone().text();
      const out = swapText(txt);
      if (out === txt) return res;
      const headers = new Headers(res.headers);
      headers.delete('content-length');
      headers.delete('content-encoding');
      return new Response(out, { status: res.status, statusText: res.statusText, headers });
    } catch (_) {
      return res;
    }
  };

  const setLang = () => { if (de.getAttribute('lang') !== 'en') de.setAttribute('lang', 'en'); };
  setLang();
  document.addEventListener('DOMContentLoaded', setLang, { once: true });
})();
