// Fanbox Translate — runs in the page context, before FANBOX starts.
// FANBOX reads its interface language from <meta name="metadata"> (context.user.lang).
// The app is shown "en" ONLY in this browser: the pixiv profile and the server stay Japanese,
// so Japanese payment methods (pixivcoban) remain available.
(() => {
  if (window.__ftSwap) return;
  window.__ftSwap = true;

  const de = document.documentElement;
  de.dataset.ftSwapped = '1';

  const origGetAttr = Element.prototype.getAttribute;
  const origSetAttr = Element.prototype.setAttribute;
  const contentDesc = Object.getOwnPropertyDescriptor(HTMLMetaElement.prototype, 'content');
  const cache = new WeakMap();

  const isTarget = (el) => el instanceof HTMLMetaElement && origGetAttr.call(el, 'name') === 'metadata';

  function patch(raw) {
    try {
      const o = JSON.parse(raw);
      const u = o && o.context && o.context.user;
      // Record the real profile language once (logged-in users only: logged-out visitors
      // have no profile, their language just follows the browser).
      if (u && u.lang && u.userId && !de.dataset.ftOrigLang) de.dataset.ftOrigLang = String(u.lang);
      if (u && u.lang && u.lang !== 'en') {
        u.lang = 'en';
        return JSON.stringify(o);
      }
    } catch (_) { /* not JSON: leave unchanged */ }
    return raw;
  }

  function patched(el, raw) {
    if (raw == null) return raw;
    const c = cache.get(el);
    if (c && c.raw === raw) return c.out;
    const out = patch(raw);
    cache.set(el, { raw, out });
    return out;
  }

  // However the app reads the meta tag, it gets the "en" version.
  Object.defineProperty(HTMLMetaElement.prototype, 'content', {
    configurable: true,
    enumerable: contentDesc.enumerable,
    get() {
      const v = contentDesc.get.call(this);
      return isTarget(this) ? patched(this, v) : v;
    },
    set(v) { contentDesc.set.call(this, v); }
  });

  Element.prototype.getAttribute = function (name) {
    const v = origGetAttr.call(this, name);
    return (typeof name === 'string' && name.length === 7 && name.toLowerCase() === 'content' && isTarget(this))
      ? patched(this, v) : v;
  };

  // Also rewrite the real attribute as soon as the meta tag appears.
  function fixNow(meta) {
    const raw = origGetAttr.call(meta, 'content');
    const out = patch(raw);
    if (out !== raw) origSetAttr.call(meta, 'content', out);
  }

  const found = document.querySelector('meta[name="metadata"]');
  if (found) {
    fixNow(found);
  } else {
    const mo = new MutationObserver(() => {
      const m = document.querySelector('meta[name="metadata"]');
      if (m) { fixNow(m); mo.disconnect(); }
    });
    mo.observe(de, { childList: true, subtree: true });
    document.addEventListener('DOMContentLoaded', () => mo.disconnect(), { once: true });
  }

  const setLang = () => { if (de.getAttribute('lang') !== 'en') de.setAttribute('lang', 'en'); };
  setLang();
  document.addEventListener('DOMContentLoaded', setLang, { once: true });
})();
