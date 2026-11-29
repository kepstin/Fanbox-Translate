// Fanbox Translate — dictionary translation and profile protection.
// With "Official English" the site is already English thanks to swap.js / swap-pixiv.js:
// here we only translate leftover Japanese text (e.g. pixivcoban labels).
(() => {
  if (window.__ftTranslate) return;
  window.__ftTranslate = true;

  const DEFAULTS = { mode: 'official', cobanDict: true, pixivDict: true, pixivOfficial: true, protectLang: true };
  const JP = /[ぁ-ゖァ-ヺー㐀-䶿一-鿿]/;
  const MAX_LEN = 120; // UI strings are short; creators' long posts are ignored
  const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'CODE', 'PRE', 'SVG', 'svg']);
  const de = document.documentElement;
  const isTop = window.top === window;
  const isCoban = location.hostname === 'coban.pixiv.net';
  const isPixiv = !isCoban && /(^|\.)pixiv\.net$/.test(location.hostname);

  const norm = (s) => s.normalize('NFKC').replace(/\s+/g, ' ').trim();

  let map = new Map();
  let tokenRe = null;
  const memo = new Map();     // text → translation already computed
  const done = new WeakMap(); // node/attribute → text we wrote ourselves

  // ---------- Dictionary ----------

  function buildDict() {
    memo.clear();
    map = new Map();
    for (const [k, v] of Object.entries(globalThis.FT_DICT || {})) map.set(norm(k), v);
    const keys = [...map.keys()].filter((k) => JP.test(k)).sort((a, b) => b.length - a.length);
    const esc = (k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    tokenRe = keys.length ? new RegExp(keys.map(esc).join('|'), 'g') : null;
  }

  function translateCore(key) {
    const exact = map.get(key);
    if (exact) return exact;
    for (const [re, rep] of globalThis.FT_PATTERNS || []) {
      if (re.test(key)) return key.replace(re, rep);
    }
    // Phrases built from known entries: accepted only if no Japanese is left.
    if (!tokenRe) return null;
    let out = key
      .replace(/([\d,]+)\s*コバン/g, ' $1 Coban ')
      .replace(/([\d,]+)\s*円/g, ' ¥$1 ')
      .replace(tokenRe, (m) => ` ${map.get(m)} `)
      .replace(/、/g, ', ').replace(/。/g, '. ').replace(/・/g, ' · ')
      .replace(/「|」|『|』/g, '"');
    if (JP.test(out)) return null;
    out = out.replace(/\s+/g, ' ').replace(/\s+([.,:;!?)\]])/g, '$1').replace(/([(\[])\s+/g, '$1').trim();
    return out || null;
  }

  function translate(raw) {
    if (!raw || raw.length > MAX_LEN * 2 || !JP.test(raw)) return null;
    const key = norm(raw);
    if (!key || key.length > MAX_LEN) return null;
    let t = memo.get(key);
    if (t === undefined) {
      t = translateCore(key);
      if (memo.size > 5000) memo.clear();
      memo.set(key, t);
    }
    if (t == null) return null;
    const lead = raw.match(/^\s*/)[0];
    const trail = raw.match(/\s*$/)[0];
    return lead + t + trail;
  }

  function skippable(el) {
    for (let e = el; e && e !== de; e = e.parentElement) {
      if (SKIP.has(e.tagName) || e.isContentEditable) return true;
    }
    return false;
  }

  function doText(node) {
    const v = node.data;
    if (done.get(node) === v) return;
    const t = translate(v);
    if (t != null && t !== v) { node.data = t; done.set(node, t); }
  }

  function doAttrs(el) {
    let rec = done.get(el);
    for (const a of ATTRS) {
      const v = el.getAttribute(a);
      if (!v || (rec && rec[a] === v)) continue;
      const t = translate(v);
      if (t != null && t !== v) {
        el.setAttribute(a, t);
        rec = rec || {}; rec[a] = t; done.set(el, rec);
      }
    }
    if (el.tagName === 'INPUT' && /^(button|submit|reset)$/i.test(el.type) && el.value) {
      const t = translate(el.value);
      if (t != null) el.value = t;
    }
  }

  function walk(root) {
    if (root.nodeType === Node.TEXT_NODE) {
      if (root.parentElement && !skippable(root.parentElement)) doText(root);
      return;
    }
    if (root.nodeType !== Node.ELEMENT_NODE || skippable(root)) return;
    doAttrs(root);
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        if (n.nodeType === Node.ELEMENT_NODE) {
          return (SKIP.has(n.tagName) || n.isContentEditable) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
        }
        return JP.test(n.data) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
      }
    });
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      if (n.nodeType === Node.TEXT_NODE) doText(n); else doAttrs(n);
    }
  }

  // ---------- Page observer (shared) ----------

  const pageHooks = [];
  let hookQueued = false;
  function runHooksSoon() {
    if (hookQueued || !pageHooks.length) return;
    hookQueued = true;
    // A short timer (not requestAnimationFrame, which can stall in background tabs).
    setTimeout(() => { hookQueued = false; pageHooks.forEach((f) => f()); }, 30);
  }

  let dictOn = false;
  function startObserver() {
    if (dictOn) walk(document.body || de);
    // Synchronous in the observer callback: no flash of Japanese before the next paint.
    new MutationObserver((records) => {
      if (dictOn) {
        for (const r of records) {
          if (r.type === 'childList') r.addedNodes.forEach(walk);
          else if (r.type === 'characterData') { if (r.target.parentElement && !skippable(r.target.parentElement)) doText(r.target); }
          else if (r.type === 'attributes' && r.target.nodeType === 1) doAttrs(r.target);
        }
      }
      runHooksSoon();
    }).observe(de, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    runHooksSoon();
  }

  // ---------- In-page messages ----------

  function toast(text, danger) {
    if (!isTop) return;
    const el = document.createElement('div');
    el.textContent = text;
    el.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647;max-width:340px;' +
      'padding:10px 14px;border-radius:10px;font:13px/1.4 system-ui,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.25);' +
      'cursor:pointer;color:#fff;background:' + (danger ? '#c5221f' : '#7a5600');
    el.title = 'Click to close';
    el.onclick = () => el.remove();
    (document.body || de).appendChild(el);
    if (!danger) setTimeout(() => el.remove(), 7000);
  }

  // If the server says the profile is NOT Japanese any more, warn right away.
  function checkProfileLang() {
    if (isCoban || isPixiv) return; // checked on FANBOX, where pixivcoban is offered
    const orig = de.dataset.ftOrigLang;
    if (!orig || orig === 'ja') return;
    toast(`Warning: your pixiv profile language is "${orig}", not Japanese. pixivcoban may disappear from FANBOX — set 日本語 again in pixiv settings.`, true);
    try { chrome.runtime.sendMessage({ type: 'ft-alert', text: 'profile is not Japanese' }); } catch (_) {}
  }

  // ---------- pixiv settings: show the real values and lock them ----------
  // The language menu would show "English" (what the extension tells pixiv to display).
  // Here it shows the real profile language and is locked together with Country/Region.

  const optionValues = (sel) => [...sel.options].map((o) => (o.value || '').toLowerCase());
  // pixiv may use "ja", "ja_JP", "ja-JP"… as values, so match by prefix or by the visible label.
  const optText = (o) => (o.text || '').trim();
  const isJaOpt = (o) => /^ja([_-]|$)/i.test(o.value || '') || /^(日本語|japanese)$/i.test(optText(o));
  const isEnOpt = (o) => /^en([_-]|$)/i.test(o.value || '') || /^english$/i.test(optText(o));
  const isLangSelect = (sel) => sel.options.length < 40 && [...sel.options].some(isJaOpt) && [...sel.options].some(isEnOpt);
  function realLangOption(sel, real) {
    const base = real.toLowerCase().split(/[_-]/)[0];
    return [...sel.options].find((o) => (o.value || '').toLowerCase().split(/[_-]/)[0] === base)
      || (base === 'ja' ? [...sel.options].find(isJaOpt) : null);
  }
  const isRegionSelect = (sel) => {
    const v = optionValues(sel);
    return sel.options.length > 20 && (v.includes('jp') || [...sel.options].some((o) => /^(japan|日本)$/i.test(o.text.trim())));
  };
  const isJapanSelected = (sel) => {
    const o = sel.options[sel.selectedIndex];
    return !!o && ((o.value || '').toLowerCase() === 'jp' || /^(japan|日本)$/i.test(o.text.trim()));
  };

  // pixiv hides the real <select> under its own label ("English"), so that label is fixed too.
  const LANG_LABELS = /^(english|日本語|japanese|한국어|korean|简体中文|繁體中文|中文|chinese.*|ภาษาไทย|thai|bahasa melayu|malay)$/i;
  function fixLangLabel(sel) {
    let box = sel.parentElement;
    for (let i = 0; i < 3 && box; i++, box = box.parentElement) {
      if (box.querySelectorAll('select').length > 1) break; // never reach the region menu
      const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
      let found = false;
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (sel.contains(n)) continue; // the <select>'s own options
        const t = n.data.trim();
        if (t && LANG_LABELS.test(t)) {
          found = true;
          if (t !== 'Japanese') n.data = n.data.replace(t, 'Japanese');
        }
      }
      if (found) return;
    }
  }

  function lockSelect(sel, value) {
    if (value != null && sel.value !== value) sel.value = value;
    if (!sel.disabled) sel.disabled = true;
    const tip = 'Locked by Fanbox Translate to keep pixivcoban on FANBOX';
    if (sel.title !== tip) sel.title = tip; // only when different: avoids an endless observer loop
    if (sel.style.cursor !== 'not-allowed') sel.style.cursor = 'not-allowed';
  }

  function addLockNote(anchor) {
    if (document.getElementById('ft-lock-note')) return;
    const note = document.createElement('div');
    note.id = 'ft-lock-note';
    note.setAttribute('role', 'note');
    note.style.cssText = 'margin:12px 0 0;padding:10px 12px;border-radius:8px;border:1px solid #c9961f;' +
      'background:rgba(201,150,31,.12);color:inherit;font:13px/1.45 system-ui,sans-serif;';
    const strong = document.createElement('strong');
    strong.textContent = 'Locked by Fanbox Translate. ';
    note.append(strong, document.createTextNode(
      'Your real profile is Japanese / Japan: keep it that way so pixivcoban stays available on FANBOX. ' +
      'The English interface exists only in your browser. To change these settings, turn off ' +
      '"Protect profile language & region" in the extension first.'));
    anchor.appendChild(note);
  }

  // Smallest element containing every locked menu: the note goes at its end, below the menus.
  function commonParent(els) {
    let p = els[0].parentElement;
    while (p && !els.every((e) => p.contains(e))) p = p.parentElement;
    return p || els[0].parentElement;
  }

  function protectSettings() {
    if (!/setting/i.test(location.pathname)) return;
    const real = de.dataset.ftOrigLang || 'ja';
    const locked = [];
    for (const sel of document.querySelectorAll('select')) {
      if (isLangSelect(sel)) {
        const opt = realLangOption(sel, real);
        lockSelect(sel, opt ? opt.value : null);
        if (opt && /^ja/i.test(opt.value || '')) fixLangLabel(sel);
        locked.push(sel);
      } else if (isRegionSelect(sel) && isJapanSelected(sel)) {
        lockSelect(sel, null);
        locked.push(sel);
      }
    }
    if (!locked.length) return;
    const box = locked.length > 1 ? commonParent(locked) : locked[0].parentElement.parentElement || locked[0].parentElement;
    if (box) addLockNote(box);
  }

  // ---------- Start ----------

  chrome.storage.local.get(DEFAULTS).then((s) => {
    checkProfileLang();
    window.addEventListener('ft-guard', (e) => {
      toast(`Fanbox Translate kept Japanese as your profile language (blocked: ${String(e.detail || '').slice(0, 60)}).`, false);
    });
    if (isPixiv && s.protectLang && s.pixivOfficial) {
      pageHooks.push(protectSettings);
      // React can reset a menu without changing the page structure: re-check once a second.
      setInterval(runHooksSoon, 1000);
    }

    dictOn = isCoban ? s.cobanDict : isPixiv ? s.pixivDict : s.mode !== 'off';
    if (dictOn) buildDict();
    if (dictOn || pageHooks.length) startObserver();
  });
})();
