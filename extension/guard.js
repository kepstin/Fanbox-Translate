// Fanbox Translate — profile-language protection (page context).
// With the interface in English, a settings page could send "en" as the profile language when
// you save something, and pixivcoban would disappear from FANBOX. This script only inspects
// requests that CHANGE data (POST/PUT/PATCH/DELETE) to pixiv and FANBOX; if one contains a
// language field other than Japanese, it is set back to "ja". Everything else passes unchanged.
(() => {
  if (window.__ftGuard) return;
  window.__ftGuard = true;

  const KEY_RE = /^(lang|language|user_?language|ui_?lang(uage)?|display_?lang(uage)?|locale)$/i;
  const CODE_RE = /^[a-z]{2}([_-][A-Za-z]{2,4})?$/i;
  const HOST_RE = /(^|\.)(pixiv\.net|fanbox\.cc)$/;

  const badValue = (v) => typeof v === 'string' && CODE_RE.test(v) && v.toLowerCase() !== 'ja';
  const notify = (field, value) => {
    try { window.dispatchEvent(new CustomEvent('ft-guard', { detail: `${field}=${value}`.slice(0, 60) })); } catch (_) {}
  };

  function fixJson(o) {
    let changed = false;
    const walk = (x) => {
      if (!x || typeof x !== 'object') return;
      for (const k of Object.keys(x)) {
        if (KEY_RE.test(k) && badValue(x[k])) { notify(k, x[k]); x[k] = 'ja'; changed = true; }
        else if (typeof x[k] === 'object') walk(x[k]);
      }
    };
    walk(o);
    return changed;
  }

  function fixParams(p) {
    let changed = false;
    for (const [k, v] of [...p.entries()]) {
      if (KEY_RE.test(k) && badValue(v)) { notify(k, v); p.set(k, 'ja'); changed = true; }
    }
    return changed;
  }

  function fixBody(body) {
    try {
      if (typeof body === 'string') {
        const t = body.trim();
        if (t.startsWith('{') || t.startsWith('[')) {
          const o = JSON.parse(t);
          return fixJson(o) ? JSON.stringify(o) : body;
        }
        if (body.includes('=')) {
          const p = new URLSearchParams(body);
          return fixParams(p) ? p.toString() : body;
        }
        return body;
      }
      if (body instanceof URLSearchParams || body instanceof FormData) { fixParams(body); return body; }
    } catch (_) { /* unreadable body: leave unchanged */ }
    return body;
  }

  const relevant = (method, url) => {
    if (!method || /^(GET|HEAD|OPTIONS)$/i.test(method)) return false;
    try { return HOST_RE.test(new URL(url, location.href).hostname); } catch (_) { return false; }
  };

  // fetch
  const origFetch = window.fetch;
  window.fetch = function (input, init) {
    try {
      const url = typeof input === 'string' ? input : (input && input.url) || String(input);
      const method = (init && init.method) || (input && input.method) || 'GET';
      if (init && init.body != null && relevant(method, url)) {
        init = { ...init, body: fixBody(init.body) };
        return origFetch.call(this, input, init);
      }
      if (!init && input instanceof Request && relevant(input.method, input.url)) {
        const self = this;
        return input.clone().text().then((txt) => {
          const fixed = txt ? fixBody(txt) : txt;
          return origFetch.call(self, fixed === txt ? input : new Request(input, { body: fixed }));
        }, () => origFetch.call(self, input));
      }
    } catch (_) {}
    return origFetch.apply(this, arguments);
  };

  // XMLHttpRequest
  const origOpen = XMLHttpRequest.prototype.open;
  const origSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (method, url) {
    this.__ftReq = { method, url };
    return origOpen.apply(this, arguments);
  };
  XMLHttpRequest.prototype.send = function (body) {
    const r = this.__ftReq;
    if (r && body != null && relevant(r.method, r.url)) body = fixBody(body);
    return origSend.call(this, body);
  };
})();
