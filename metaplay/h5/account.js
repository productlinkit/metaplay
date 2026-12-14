// Clone-only account state for MetaPlay (no backend): subscription, tickets, daily check-in,
// missions, redeemed prizes and play history, all kept in this browser's localStorage.
window.MP_ACC = (() => {
  const LS = localStorage;
  const get = (k, d) => { try { const v = JSON.parse(LS.getItem(k)); return v == null ? d : v; } catch { return d; } };
  const set = (k, v) => LS.setItem(k, JSON.stringify(v));
  const day = (d = new Date()) => d.toLocaleDateString('en-CA'); // YYYY-MM-DD, local time
  const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n); return day(d); };
  const fmt = n => Number(n || 0).toLocaleString('en-US');
  const fmtDate = iso => new Date(iso.length === 10 ? iso + 'T00:00:00' : iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  const PACKS = {
    '10': { key: '10', name: 'Free Trial', price: 'Free for 1 day', coins: 10, days: 1 },
    '50': { key: '50', name: 'Daily', price: 'IDR 1,000 / day', coins: 50, days: 1 },
    '500': { key: '500', name: 'Weekly', price: 'IDR 7,000 / week', coins: 500, days: 7 },
  };
  const WELCOME_TICKETS = 1000; // below the cheapest prize (10,000), so prizes are earned through check-ins and missions
  const CHECKIN = [100, 150, 200, 300, 400, 500, 1000];
  const MISSIONS = [
    { id: 'play1', title: 'Play 1 game', reward: 100, goal: 1, progress: t => t.plays },
    { id: 'play3', title: 'Play 3 games', reward: 300, goal: 3, progress: t => t.plays },
    { id: 'free1', title: 'Play a free game', reward: 100, goal: 1, progress: t => t.free },
    { id: 'cats2', title: 'Play 2 different categories', reward: 200, goal: 2, progress: t => t.cats },
  ];

  const loggedIn = () => LS.getItem('mp_subscribed') === '1';
  const phone = () => LS.getItem('mp_phone') || '';
  const maskPhone = p => { const d = (p || '').replace(/\D/g, ''); return d.length < 7 ? d : d.slice(0, 4) + '•'.repeat(d.length - 7) + d.slice(-3); };
  const account = () => get('mp_account', null);
  const saveAccount = a => set('mp_account', a);
  const pack = () => PACKS[(account() || {}).pack] || PACKS['50'];

  function tickets() { return get('mp_tickets', 0); }
  function addTickets(n, label) {
    set('mp_tickets', tickets() + n);
    const log = get('mp_ticket_log', []);
    log.unshift({ n, label, at: new Date().toISOString() });
    set('mp_ticket_log', log.slice(0, 60));
  }
  const ticketLog = () => get('mp_ticket_log', []);

  // Called by the (simulated) register / login form.
  function signIn(ph, packKey) {
    LS.setItem('mp_subscribed', '1');
    LS.setItem('mp_phone', ph);
    let a = account();
    const digits = ph.replace(/\D/g, '');
    if (!a || a.phone !== digits) {
      a = { phone: digits, name: 'Player ' + digits.slice(-4), avatar: 'cat-arcade', joined: day(), pack: packKey || '50', since: day(), coins: (PACKS[packKey] || PACKS['50']).coins };
      saveAccount(a);
      ['mp_tickets', 'mp_ticket_log', 'mp_checkin', 'mp_missions', 'mp_redeemed'].forEach(k => LS.removeItem(k));
      addTickets(WELCOME_TICKETS, 'Welcome bonus');
    } else if (packKey && packKey !== a.pack) {
      a.pack = packKey; a.since = day(); a.coins += PACKS[packKey].coins; saveAccount(a);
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

  // Daily check-in: one claim per calendar day, a missed day restarts the 7-day cycle.
  function checkinState() {
    const c = get('mp_checkin', { last: null, streak: 0 });
    const t = day();
    if (c.last === t) return { claimedToday: true, dayIndex: (c.streak - 1) % 7, streak: c.streak };
    const cont = c.last === addDays(t, -1);
    const streak = cont ? c.streak : 0;
    return { claimedToday: false, dayIndex: streak % 7, streak };
  }
  function checkin() {
    const s = checkinState(); if (s.claimedToday) return 0;
    const n = CHECKIN[s.dayIndex];
    set('mp_checkin', { last: day(), streak: s.streak + 1 });
    addTickets(n, `Daily check-in, day ${s.dayIndex + 1}`);
    return n;
  }

  function missions() {
    const m = get('mp_missions', { date: day(), claimed: [] });
    const claimed = m.date === day() ? m.claimed : [];
    const t = todayStats();
    return MISSIONS.map(x => { const p = Math.min(x.progress(t), x.goal); return { ...x, p, done: p >= x.goal, claimed: claimed.includes(x.id) }; });
  }
  function claimMission(id) {
    const x = missions().find(m => m.id === id);
    if (!x || !x.done || x.claimed) return 0;
    const m = get('mp_missions', { date: day(), claimed: [] });
    const claimed = m.date === day() ? m.claimed : [];
    set('mp_missions', { date: day(), claimed: [...claimed, id] });
    addTickets(x.reward, 'Mission: ' + x.title);
    return x.reward;
  }

  const redeemed = () => get('mp_redeemed', []);
  function redeem(prize) {
    if (!loggedIn() || tickets() < prize.price_point) return null;
    const code = 'MP-' + Math.random().toString(36).slice(2, 8).toUpperCase();
    const r = { code, id: prize.id, name: prize.name, img: prize.img, price: prize.price_point, at: new Date().toISOString(), status: 'Processing' };
    set('mp_redeemed', [r, ...redeemed()]);
    addTickets(-prize.price_point, 'Redeemed ' + prize.name);
    return r;
  }

  return { PACKS, CHECKIN, WELCOME_TICKETS, loggedIn, phone, maskPhone, account, saveAccount, pack, tickets, addTickets, ticketLog,
    signIn, logout, unsubscribe, nextRenewal, trialEnds, history, recordPlay, todayStats, recentSlugs, playStreak,
    checkinState, checkin, missions, claimMission, redeemed, redeem, fmt, fmtDate, day };
})();

// Small UI helpers shared by the Reward and Profile pages.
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
  // One-time explainer: what coins and tickets are. Shown the first time either appears, then never again.
  function currencyIntro() {
    if (localStorage.getItem('mp_seen_currency')) return;
    localStorage.setItem('mp_seen_currency', '1');
    const w = document.createElement('div');
    w.className = 'cur-intro';
    w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-labelledby', 'curTitle');
    w.innerHTML = `
      <div class="cur-card">
        <h4 id="curTitle">Coins and tickets</h4>
        <div class="cur-row"><img src="/metaplay/img/icon-coin.svg" alt="" width="43" height="43"><p><b>Coins</b> come with your package and are used for story games. HTML5 games are included in the subscription.</p></div>
        <div class="cur-row"><img src="/metaplay/h5/ill/cat-free.svg" alt="" width="64" height="64"><p><b>Tickets</b> are earned from daily check-ins and missions, and exchanged for prizes on Reward.</p></div>
        <button type="button" class="cur-ok">Got it</button>
      </div>`;
    const opener = document.activeElement;
    const close = () => { w.remove(); if (opener && opener.focus) opener.focus(); };
    w.addEventListener('click', e => { if (e.target === w || e.target.closest('.cur-ok')) close(); });
    w.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    document.body.appendChild(w);
    w.querySelector('.cur-ok').focus();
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

  return { esc, open, close, confirm, toast, currencyIntro, trialNote, mountTrial };
})();
