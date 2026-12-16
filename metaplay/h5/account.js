// Clone-only account state for MetaPlay (no backend): subscription and play history, all kept in this browser's localStorage.
window.MP_ACC = (() => {
  const LS = localStorage;
  const get = (k, d) => { try { const v = JSON.parse(LS.getItem(k)); return v == null ? d : v; } catch { return d; } };
  const set = (k, v) => LS.setItem(k, JSON.stringify(v));
  const day = (d = new Date()) => d.toLocaleDateString('en-CA'); // YYYY-MM-DD, local time
  const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n); return day(d); };
  const fmt = n => Number(n || 0).toLocaleString('en-US');
  const fmtDate = iso => new Date(iso.length === 10 ? iso + 'T00:00:00' : iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  const PACKS = {
    '10': { key: '10', name: 'Free Trial', price: 'Free for 1 day', days: 1 },
    '50': { key: '50', name: 'Daily', price: 'IDR 1,000 / day', days: 1 },
    '500': { key: '500', name: 'Weekly', price: 'IDR 7,000 / week', days: 7 },
  };

  const loggedIn = () => LS.getItem('mp_subscribed') === '1';
  const phone = () => LS.getItem('mp_phone') || '';
  const maskPhone = p => { const d = (p || '').replace(/\D/g, ''); return d.length < 7 ? d : d.slice(0, 4) + '•'.repeat(d.length - 7) + d.slice(-3); };
  const account = () => get('mp_account', null);
  const saveAccount = a => set('mp_account', a);
  const pack = () => PACKS[(account() || {}).pack] || PACKS['50'];

  // Called by the (simulated) register / login form.
  function signIn(ph, packKey) {
    LS.setItem('mp_subscribed', '1');
    LS.setItem('mp_phone', ph);
    let a = account();
    const digits = ph.replace(/\D/g, '');
    if (!a || a.phone !== digits) {
      a = { phone: digits, name: 'Player ' + digits.slice(-4), avatar: 'cat-arcade', joined: day(), pack: packKey || '50', since: day() };
      saveAccount(a);
    } else if (packKey && packKey !== a.pack) {
      a.pack = packKey; a.since = day(); saveAccount(a);
    }
    if (a.unsubscribed) { delete a.unsubscribed; a.since = day(); saveAccount(a); }
  }
  function logout() { LS.removeItem('mp_subscribed'); }
  function unsubscribe() { const a = account(); if (a) { a.unsubscribed = day(); saveAccount(a); } LS.removeItem('mp_subscribed'); }
  function nextRenewal() {
    const a = account(); if (!a) return null;
    const p = pack(); let d = a.since;
    while (d <= day()) d = addDays(d, p.days);
    return d;
  }
  // Free trial: the day it turns into the paid Daily package (null when not on a trial)
  function trialEnds() {
    const a = account();
    return loggedIn() && a && a.pack === '10' && !a.unsubscribed ? nextRenewal() : null;
  }

  // Play history (written by the game player page)
  const history = () => get('mp_history', []);
  function recordPlay(g) {
    const h = history();
    h.unshift({ slug: g.slug, cat: g.category, free: !!g.free, at: new Date().toISOString() });
    set('mp_history', h.slice(0, 100));
  }
  function todayStats() {
    const t = history().filter(x => day(new Date(x.at)) === day());
    return { plays: t.length, free: t.filter(x => x.free).length, cats: new Set(t.map(x => x.cat)).size };
  }
  const recentSlugs = (n = 10) => [...new Set(history().map(x => x.slug))].slice(0, n);
  function playStreak() {
    const days = new Set(history().map(x => day(new Date(x.at))));
    let d = day(), n = 0;
    if (!days.has(d)) d = addDays(d, -1);
    while (days.has(d)) { n++; d = addDays(d, -1); }
    return n;
  }

  return { PACKS, loggedIn, phone, maskPhone, account, saveAccount, pack,
    signIn, logout, unsubscribe, nextRenewal, trialEnds, history, recordPlay, todayStats, recentSlugs, playStreak,
    fmt, fmtDate, day };
})();

// Small UI helpers shared by the Profile, register and home pages.
window.MP_UI = (() => {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let wrap, opener = null;
  // Keep Tab inside the open sheet (WCAG 2.4.3 / 2.1.2)
  function trap(e) {
    if (e.key !== 'Tab' || !wrap || !wrap.classList.contains('show')) return;
    const f = [...wrap.querySelectorAll('a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])')].filter(x => x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  function open(html, { center = false } = {}) {
    opener = document.activeElement;
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'sheet-wrap';
      wrap.addEventListener('click', e => { if (e.target === wrap || e.target.closest('[data-close]')) close(); });
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && wrap.classList.contains('show')) close(); trap(e); });
      document.body.appendChild(wrap);
    }
    wrap.classList.toggle('center', center);
    wrap.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheetTitle">${center ? '' : '<div class="grab" aria-hidden="true"></div>'}${html}</div>`;
    const h = wrap.querySelector('h3'); if (h) h.id = 'sheetTitle'; else wrap.firstElementChild.removeAttribute('aria-labelledby');
    wrap.classList.add('show');
    document.body.style.overflow = 'hidden';
    const f = wrap.querySelector('input, button:not([data-close])'); if (f) f.focus({ preventScroll: true });
    return wrap.firstElementChild;
  }
  function close() {
    if (!wrap || !wrap.classList.contains('show')) return;
    wrap.classList.remove('show'); document.body.style.overflow = '';
    if (opener && document.contains(opener) && opener.focus) opener.focus({ preventScroll: true });
  }
  function confirm({ icon, title, text, ok = 'Confirm', danger = false }) {
    return new Promise(res => {
      const el = open(`${icon ? `<img class="big-ico" src="${icon}" alt="" width="64" height="64">` : ''}<h3>${esc(title)}</h3><p class="note">${text}</p>
        <button class="btn-mp block${danger ? ' ghost' : ''}" data-ok>${esc(ok)}</button>
        <button class="btn-link" data-close>Cancel</button>`, { center: true });
      el.querySelector('[data-ok]').onclick = () => { close(); res(true); };
      el.querySelector('[data-close]').addEventListener('click', () => res(false));
    });
  }
  function toast(msg) {
    const t = document.createElement('div'); t.className = 'toast-mp'; t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), 2400);
  }

  // Reminder shown while on the free trial, before it turns into the paid Daily package
  function trialNote() {
    const ends = MP_ACC.trialEnds();
    if (!ends) return '';
    // The trial ends at midnight (local time) at the start of the day it turns paid
    const ms = new Date(ends + 'T00:00:00') - Date.now();
    const h = Math.max(0, Math.floor(ms / 36e5)), m = Math.max(0, Math.floor(ms % 36e5 / 6e4));
    const left = h ? `${h} h ${m} min` : `${m} min`;
    const title = ms <= 864e5
      ? `Your free trial ends tonight at midnight, ${left} left`
      : `Your free trial ends on ${esc(new Date(ends + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' }))}`;
    return `<div class="trial-note${ms < 3 * 36e5 ? ' urgent' : ''}" role="note">
        <img src="/metaplay/h5/ill/cat-free.svg" alt="" width="64" height="64">
        <div><p class="t-title">${title}</p>
        <p class="t-text">After that, <b>${esc(MP_ACC.PACKS['50'].price.replace(' / day', ''))} is charged every day</b> until you cancel. You can cancel anytime before then.</p>
        <a class="btn-link" href="/profile#package">Manage package</a></div></div>`;
  }

  // Puts the reminder in el and keeps the countdown current (once a minute)
  function mountTrial(el) {
    if (!el) return;
    const draw = () => { el.innerHTML = trialNote(); };
    draw(); clearInterval(el._trialTimer); el._trialTimer = setInterval(draw, 6e4);
  }

  return { esc, open, close, confirm, toast, trialNote, mountTrial };
})();
