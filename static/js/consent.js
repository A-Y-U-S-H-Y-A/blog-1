/* Haxnation Blog — cookie consent (default deny).
 * No non-essential script (Microsoft Clarity yhnl14eoha) loads until the
 * visitor opts in to Analytics. Stored under `haxnation-consent-v1`.
 * Reopen anytime via any [data-cookie-settings] control (footer injection
 * below adds one). Vanilla JS/CSS only — CSS lives in src/css/custom.css
 * (.hax-consent-*). */
(function () {
  'use strict';
  var KEY = 'haxnation-consent-v1';
  var LEGACY_KEYS = [];
  var VERSION = 'v1';
  var BANNER_ID = 'hax-consent-banner';
  var CLARITY_ID = 'yhnl14eoha';
  var CLARITY_SCRIPT_ID = 'hax-clarity-script';
  var BEACON_SRC = 'https://static.cloudflareinsights.com/beacon.min.js';
  var BEACON_TOKEN = 'e823b793b4f3489f856902e39a92329f';
  var BEACON_SCRIPT_ID = 'hax-cf-beacon';

  function dnt() {
    return window.doNotTrack === '1' || navigator.doNotTrack === '1' || navigator.msDoNotTrack === '1';
  }
  function defaults() {
    return { version: VERSION, necessary: true, analytics: false, marketing: false, timestamp: null };
  }
  function getConsent() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return { state: defaults(), decided: false };
      var p = JSON.parse(raw);
      if (!p || p.version !== VERSION) return { state: defaults(), decided: false };
      var s = {
        version: VERSION,
        necessary: true,
        analytics: dnt() ? false : !!p.analytics,
        marketing: dnt() ? false : !!p.marketing,
        timestamp: p.timestamp || null,
      };
      return { state: s, decided: true };
    } catch (e) {
      return { state: defaults(), decided: false };
    }
  }
  function saveConsent(analytics, marketing) {
    var s = defaults();
    s.analytics = dnt() ? false : !!analytics;
    s.marketing = dnt() ? false : !!marketing;
    s.timestamp = new Date().toISOString();
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
    LEGACY_KEYS.forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
    applyConsent(s);
    try { window.dispatchEvent(new CustomEvent('hax:consent-changed', { detail: s })); } catch (e) {}
    return s;
  }

  /* --- Microsoft Clarity: lazy-load only, ONLY existing vendor --- */
  function loadClarity() {
    if (document.getElementById(CLARITY_SCRIPT_ID)) return;
    var t = document.createElement('script');
    t.id = CLARITY_SCRIPT_ID;
    t.async = true;
    // Official Clarity loader snippet, injected only after analytics consent.
    t.textContent =
      '(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};' +
      't=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;' +
      'y=l.getElementsByTagName(r)[0];if(y&&y.parentNode){y.parentNode.insertBefore(t,y);}' +
      'else{(document.head||document.documentElement).appendChild(t);}})' +
      '(window,document,"clarity","script","' + CLARITY_ID + '");';
    (document.head || document.documentElement).appendChild(t);
  }
  function unloadClarity() {
    try { if (typeof window.clarity === 'function') window.clarity('stop'); } catch (e) {}
    var el = document.getElementById(CLARITY_SCRIPT_ID);
    if (el) el.remove();
    document.querySelectorAll('script[src*="clarity.ms"]').forEach(function (s) { s.remove(); });
    try { delete window.clarity; } catch (e) { window.clarity = undefined; }
    // Best-effort expiry of Clarity's own cookies on this host/path.
    ['_clck', '_clsk', '_clsa'].forEach(function (name) {
      var host = location.hostname;
      var domain = host.split('.').slice(-2).join('.');
      document.cookie = name + '=; Max-Age=0; path=/; domain=' + domain;
      document.cookie = name + '=; Max-Age=0; path=/';
    });
  }
  /* --- Cloudflare Web Analytics beacon: lazy-load only after consent --- */
  function loadBeacon() {
    if (document.getElementById(BEACON_SCRIPT_ID)) return;
    var t = document.createElement('script');
    t.id = BEACON_SCRIPT_ID;
    t.defer = true;
    t.src = BEACON_SRC;
    t.setAttribute('data-cf-beacon', '{"token": "' + BEACON_TOKEN + '"}');
    (document.head || document.documentElement).appendChild(t);
  }
  function unloadBeacon() {
    var el = document.getElementById(BEACON_SCRIPT_ID);
    if (el) el.remove();
    document.querySelectorAll('script[src*="cloudflareinsights.com"]').forEach(function (s) { s.remove(); });
  }
  function applyConsent(s) {
    if (s && s.analytics && s.version === VERSION) { loadClarity(); loadBeacon(); }
    else { unloadClarity(); unloadBeacon(); }
  }

  /* --- Banner --- */
  function renderBanner(customizing) {
    var existing = document.getElementById(BANNER_ID);
    if (existing) existing.remove();
    var cur = getConsent().state;
    var isDnt = dnt();

    var wrap = document.createElement('div');
    wrap.id = BANNER_ID;
    wrap.className = 'hax-consent';
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-labelledby', 'hax-consent-title');
    wrap.setAttribute('aria-describedby', 'hax-consent-desc');
    wrap.innerHTML =
      '<div class="hax-consent__panel">' +
        '<h2 id="hax-consent-title" class="hax-consent__title">Privacy: cookies &amp; analytics</h2>' +
        '<p id="hax-consent-desc" class="hax-consent__text">' +
          'We use strictly-necessary storage only to run this site (theme, sidebar). ' +
          'Analytics (Microsoft Clarity) is <strong>off by default</strong> and only loads if you opt in. ' +
          'No marketing scripts are used on this blog.' +
          (isDnt ? ' <span class="hax-consent__notice">Do-Not-Track detected: optional tracking stays off.</span>' : '') +
        '</p>' +
        '<div id="hax-consent-toggles" class="hax-consent__toggles' + (customizing ? '' : ' hax-consent__hidden') + '">' +
          '<label class="hax-consent__toggle hax-consent__toggle--locked">' +
            '<input type="checkbox" checked disabled aria-label="Necessary (always on)">' +
            '<span><strong>Necessary</strong> — essential site functioning. Always on.</span></label>' +
          '<label class="hax-consent__toggle">' +
            '<input id="hax-c-analytics" type="checkbox"' + (cur.analytics ? ' checked' : '') + (isDnt ? ' disabled' : '') + '>' +
            '<span><strong>Analytics</strong> — Microsoft Clarity usage statistics.</span></label>' +
          '<label class="hax-consent__toggle">' +
            '<input id="hax-c-marketing" type="checkbox"' + (cur.marketing ? ' checked' : '') + (isDnt ? ' disabled' : '') + '>' +
            '<span><strong>Marketing / Optional</strong> — saved for future use; no marketing vendor loads today.</span></label>' +
        '</div>' +
        '<div class="hax-consent__actions">' +
          '<button type="button" id="hax-c-reject" class="hax-consent__btn hax-consent__btn--secondary">Reject all</button>' +
          '<button type="button" id="hax-c-customize" class="hax-consent__btn hax-consent__btn--secondary' + (customizing ? ' hax-consent__hidden' : '') + '">Customize</button>' +
          '<button type="button" id="hax-c-save" class="hax-consent__btn hax-consent__btn--secondary hax-consent__hidden">Save my choices</button>' +
          '<button type="button" id="hax-c-accept" class="hax-consent__btn hax-consent__btn--primary">Accept all</button>' +
        '</div>' +
        (getConsent().decided
          ? '<button type="button" id="hax-c-close" class="hax-consent__close" aria-label="Close cookie settings">&times;</button>'
          : '') +
      '</div>';
    document.body.appendChild(wrap);

    function close() { wrap.remove(); }
    wrap.querySelector('#hax-c-reject').addEventListener('click', function () { saveConsent(false, false); close(); });
    wrap.querySelector('#hax-c-accept').addEventListener('click', function () { saveConsent(true, true); close(); });
    wrap.querySelector('#hax-c-customize').addEventListener('click', function () {
      wrap.querySelector('#hax-consent-toggles').classList.remove('hax-consent__hidden');
      wrap.querySelector('#hax-c-customize').classList.add('hax-consent__hidden');
      wrap.querySelector('#hax-c-save').classList.remove('hax-consent__hidden');
    });
    wrap.querySelector('#hax-c-save').addEventListener('click', function () {
      saveConsent(
        !!wrap.querySelector('#hax-c-analytics').checked,
        !!wrap.querySelector('#hax-c-marketing').checked
      );
      close();
    });
    var closeBtn = wrap.querySelector('#hax-c-close');
    if (closeBtn) closeBtn.addEventListener('click', close);
    var first = wrap.querySelector('#hax-c-accept');
    if (first) first.focus({ preventScroll: true });
  }
  function reopen() { renderBanner(true); }

  /* --- Footer "Cookie settings" control + global delegation --- */
  function ensureFooterControl() {
    if (document.querySelector('[data-cookie-settings]')) return;
    var footer = document.querySelector('.footer, footer');
    if (!footer) return;
    var copyright = footer.querySelector('.footer__copyright, [class*="copyright"]');
    var host = copyright || footer;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('data-cookie-settings', '');
    btn.className = 'hax-consent__footer-btn';
    btn.textContent = 'Cookie settings';
    if (copyright) copyright.appendChild(document.createTextNode(' · '));
    host.appendChild(btn);
  }

  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-cookie-settings]') : null;
    if (t) { e.preventDefault(); reopen(); }
  });

  function init() {
    var c = getConsent();
    applyConsent(c.state); // loads Clarity only if previously consented; else ensures absent
    ensureFooterControl();
    // Docusaurus SPA re-renders footer on some navigations; re-assert lazily.
    var obs = new MutationObserver(function () {
      if (!document.querySelector('[data-cookie-settings]')) ensureFooterControl();
    });
    if (document.body) obs.observe(document.body, { childList: true, subtree: true });
    if (!c.decided) renderBanner(false);
  }

  // Expose for debugging / future pages.
  window.HaxnationConsent = { getConsent: getConsent, saveConsent: saveConsent, reopen: reopen, KEY: KEY, VERSION: VERSION };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
