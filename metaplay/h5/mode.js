/* Dark / Day mode. Inlined right after <body> by tools/build-css.mjs so the page never flashes the wrong colours.
   The choice is kept in localStorage ('mp_mode' = 'light' | 'dark'); default is dark. */
(function () {
  const KEY = 'mp_mode';
  const get = () => (localStorage.getItem(KEY) === 'light' ? 'light' : 'dark');
  const apply = m => {
    document.body.classList.toggle('light', m === 'light');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', m === 'light' ? '#f6f3ee' : '#12052b');
    document.querySelectorAll('[data-mode-toggle]').forEach(b => {
      b.setAttribute('aria-label', m === 'light' ? 'Switch to dark mode' : 'Switch to day mode');
    });
    document.querySelectorAll('[data-mode-set]').forEach(b => b.classList.toggle('active', b.dataset.modeSet === m));
  };
  const set = m => { localStorage.setItem(KEY, m); apply(m); };
  apply(get());
  document.addEventListener('DOMContentLoaded', () => {
    apply(get());
    // Landmark for the page content (WCAG 1.3.1 / 2.4.1) when the page has no <main>
    if (!document.querySelector('main, [role="main"]')) { const c = document.querySelector('.bg-mobile'); if (c) c.setAttribute('role', 'main'); }
  });
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-mode-toggle],[data-mode-set]');
    if (!t) return;
    e.preventDefault();
    set(t.dataset.modeSet || (get() === 'light' ? 'dark' : 'light'));
  });
  window.MP_MODE = { get, set, apply };
  // Service worker: saved pages open offline, unseen pages show /offline.html instead of the browser error
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
})();
