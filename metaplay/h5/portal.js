// Shared portal helpers: game cards, favorites, the Story games folder tile, the subscribe modal.
// Needs /metaplay/h5/catalog.js loaded first.
window.MP_PORTAL = (function () {
  const CMS = 'https://demo-cms.metaplay.id';
  const H5 = window.MP_H5;
  // Icons come from the portal's own Uicons set (fi fi-rr-*), already loaded on every page
  const fi = name => `<i class="fi fi-rr-${name}"></i>`;
  const LOCK = fi('lock');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const COIN = '<img src="/metaplay/img/icon-coin.svg" alt="" width="43" height="43">';

  // Original local titles and covers replace CMS ones that copy real films (metaplay/h5/movie-titles.js)
  const rename = g => (window.MP_MOVIE_TITLES ? window.MP_MOVIE_TITLES.rename(g) : g);
  const storyImg = m => m.cover || `${CMS}/images/${m.image}`;
  // Cards show the cover at ~110px: use the 240px copy (mb-<id>-sm.webp) instead of the 640px one
  const storyThumb = m => m.cover ? m.cover.replace(/\.webp$/, '-sm.webp') : `${CMS}/images/${m.image}`;

  // ---------- Favorites (kept in this browser) ----------
  // Keys: "h5:<slug>" for HTML5 games, "m:<id>" for story games.
  const FAV_KEY = 'mp_favs';
  const favs = () => { try { return JSON.parse(localStorage.getItem(FAV_KEY)) || []; } catch { return []; } };
  const isFav = key => favs().includes(key);
  function toggleFav(key) {
    const list = favs(), on = !list.includes(key);
    localStorage.setItem(FAV_KEY, JSON.stringify(on ? [key, ...list] : list.filter(k => k !== key)));
    return on;
  }
  const HEART = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 20.3 4.6 13a4.7 4.7 0 0 1 6.7-6.7l.7.7.7-.7a4.7 4.7 0 0 1 6.7 6.7Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
  const favBtn = (key, name) =>
    `<button type="button" class="fav-btn" data-fav="${esc(key)}" aria-pressed="${isFav(key)}" aria-label="Favorite ${esc(name)}">${HEART}</button>`;

  // Polite announcement for favorite changes
  let live;
  function announce(msg) {
    if (!live) { live = document.createElement('div'); live.className = 'visually-hidden'; live.setAttribute('aria-live', 'polite'); document.body.appendChild(live); }
    live.textContent = ''; setTimeout(() => { live.textContent = msg; }, 50);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('.fav-btn');
    if (!b) return;
    e.preventDefault();
    const on = toggleFav(b.dataset.fav);
    document.querySelectorAll(`.fav-btn[data-fav="${CSS.escape(b.dataset.fav)}"]`).forEach(x => x.setAttribute('aria-pressed', on));
    if (on) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); clearTimeout(b._pop); b._pop = setTimeout(() => b.classList.remove('pop'), 500); }
    announce((b.getAttribute('aria-label') || '').replace(/^Favorite /, '') + (on ? ' added to favorites' : ' removed from favorites'));
    document.dispatchEvent(new CustomEvent('mp:favs', { detail: { key: b.dataset.fav, on } }));
  });

  // Glass game card. The title link covers the whole card; the heart button sits above it.
  // Free games link straight into the game; others go to the detail page.
  function card(g, opts = {}) {
    const locked = !H5.canPlay(g);
    const href = g.free ? g.url : g.detailUrl;
    return `
      <div class="gcard" data-slug="${g.slug}">
        <div class="gc-media">
          <img class="cover" src="${g.cover}" alt="" width="320" height="320"${opts.eager ? '' : ' loading="lazy"'}>
          ${g.free ? `<span class="gc-pill">${fi('gift')}Free</span>` : ''}
          ${locked ? `<span class="gc-lock">${LOCK}<span class="visually-hidden">Subscribers only</span></span>` : ''}
        </div>
        <div class="gc-body">
          <div class="gc-text"><h3><a class="gc-link" href="${href}">${esc(g.name)}</a></h3><p>${esc(g.categoryName)}</p></div>
          ${favBtn('h5:' + g.slug, g.name)}
        </div>
      </div>`;
  }

  // Card for a story game coming from the CMS
  function movieCard(m) {
    m = rename(m);
    return `
      <div class="gcard">
        <div class="gc-media tall">
          <img class="cover" src="${storyThumb(m)}" alt="" width="532" height="664" loading="lazy">
          <span class="gc-pill" title="Coins per play">${COIN}<span aria-hidden="true">${esc(m.coins)}/play</span><span class="visually-hidden">${esc(m.coins)} coin${m.coins == 1 ? '' : 's'} per play</span></span>
        </div>
        <div class="gc-body">
          <div class="gc-text"><h3><a class="gc-link" href="/games/movie-based/detail/${m.id}">${esc(m.name)}</a></h3><p>${esc(m.categories)}</p></div>
          ${favBtn('m:' + m.id, m.name)}
        </div>
      </div>`;
  }

  function folderCard(movies) {
    const thumbs = movies.slice(0, 4).map(m => `<img src="${storyThumb(m)}" alt="" width="532" height="664" loading="lazy">`);
    while (thumbs.length < 4) thumbs.push('<span></span>');
    return `
      <a href="/games/movie-based" class="folder-glass">
        <div class="fg-collage">${thumbs.join('')}</div>
        <div class="fg-info">
          <span class="gc-pill static">${fi('film')}${movies.length ? movies.length + ' games' : 'Folder'}</span>
          <h3>Story games</h3>
          <p>${movies.length ? movies.length + ' original' : 'Original'} story games with mysteries, chases and puzzles.</p>
        </div>
      </a>`;
  }

  // Bento items: one shape for HTML5 games and CMS story games.
  const gameItem = g => ({ href: g.free ? g.url : g.detailUrl, img: g.cover, w: 320, h: 320, name: g.name, sub: g.categoryName, fav: 'h5:' + g.slug,
    pill: g.free ? fi('gift') + 'Free' : '', locked: !H5.canPlay(g) });
  const movieItem = m => (m = rename(m), { href: '/games/movie-based/detail/' + m.id, img: storyImg(m), w: 532, h: 664, name: m.name, fav: 'm:' + m.id,
    sub: m.categories, pill: COIN + esc(m.coins), locked: false });

  // Bento block: one large game card and two small game cards beside it.
  // opts: { flip } puts the large card on the right; { eager } for a block that is on screen at load.
  function bento(items, opts = {}) {
    const [hero, ...minis] = items;
    if (!hero) return '';
    // The whole tile is one link; the heart button sits beside it, over the caption's right end.
    const tile = (it, cls) => `
      <div class="bento-card ${cls}">
        <a class="bento-hit" href="${it.href}">
          <img src="${it.img}" alt="" width="${it.w}" height="${it.h}"${opts.eager ? '' : ' loading="lazy"'}>
          ${it.pill ? `<span class="gc-pill">${it.pill}</span>` : ''}
          ${it.locked ? `<span class="gc-lock">${LOCK}<span class="visually-hidden">Subscribers only</span></span>` : ''}
          <div class="bento-cap"><div><h3>${esc(it.name)}</h3><p>${esc(it.sub)}</p></div></div>
        </a>
        ${favBtn(it.fav, it.name)}
      </div>`;
    return `<div class="bento${opts.flip ? ' flip' : ''}${opts.top ? ' top' : ''}">${tile(hero, 'hero')}${minis.slice(0, 2).map(m => tile(m, 'mini')).join('')}</div>`;
  }

  // CMS answers are kept in localStorage: a repeat visit renders at once from the saved copy
  // while a fresh copy is fetched in the background for the next visit. First visit waits for the network.
  const DAY = 864e5;
  function cached(key, load, maxAge = DAY) {
    const k = 'mp_cache_' + key;
    let hit = null;
    try { hit = JSON.parse(localStorage.getItem(k)); } catch (e) { hit = null; }
    const fresh = load().then(d => { try { localStorage.setItem(k, JSON.stringify({ t: Date.now(), d })); } catch (e) { /* storage full */ } return d; });
    if (hit && Date.now() - hit.t < maxAge) { fresh.catch(() => {}); return Promise.resolve(hit.d); }
    return fresh.catch(err => { if (hit) return hit.d; throw err; });
  }
  // Give up after 12 s so the page can show "Couldn't load" + Retry instead of an empty screen
  const fetchJson = (url, opts) => {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 12000);
    return fetch(url, Object.assign({}, opts, { signal: ctl.signal }))
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .finally(() => clearTimeout(timer));
  };
  const cmsJson = (path, opts) => cached(path + (opts && opts.body ? '#' + opts.body : ''), () => fetchJson(CMS + path, opts));

  // Resolves to the story games, or [] when the CMS can't be reached; movies.failed tells the two apart.
  // A failed load is not kept, so calling movies() again retries.
  let moviesPromise = null;
  function movies() {
    moviesPromise = moviesPromise || cmsJson('/api/allNewCategory')
      .then(d => { movies.failed = false; return ((d && d.data && d.data.games) || []).map(rename); })
      .catch(() => { movies.failed = true; moviesPromise = null; return []; });
    return moviesPromise;
  }

  // Arrow keys move between the cards of a horizontal row (WCAG 2.1.1). Tab still walks every card;
  // whichever card gets focus is slid into view.
  function keyRow(el, sw) {
    if (el._keyRow) return; el._keyRow = true;
    const links = () => [...el.querySelectorAll('.swiper-slide:not([aria-hidden]) .gc-link, .swiper-slide:not([aria-hidden]) .hero-card, .swiper-slide:not([aria-hidden]) .home-prize')];
    el.addEventListener('keydown', e => {
      if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
      const list = links(), i = list.indexOf(document.activeElement);
      if (i < 0) return;
      e.preventDefault();
      const j = e.key === 'Home' ? 0 : e.key === 'End' ? list.length - 1 : Math.max(0, Math.min(list.length - 1, i + (e.key === 'ArrowRight' ? 1 : -1)));
      list[j].focus({ preventScroll: true });
    });
    el.addEventListener('focusin', e => {
      const s = e.target.closest('.swiper-slide'); if (!s) return;
      el.scrollLeft = 0; // the browser may scroll the container itself while focusing; Swiper owns the position
      const r = s.getBoundingClientRect(), box = el.getBoundingClientRect();
      if (r.left >= box.left - 1 && r.right <= box.right + 1) return; // already fully visible
      if (sw.params.loop) sw.slideToLoop(+s.dataset.swiperSlideIndex || 0);
      else sw.slideTo([...sw.slides].indexOf(s));
    });
  }

  function initSwipers(root = document) {
    root.querySelectorAll('.swiper-h5:not(.swiper-initialized)').forEach(el => {
      const edge = s => el.classList.toggle('at-end', s.isEnd || s.isLocked);
      const sw = new Swiper(el, { slidesPerView: 2.5, spaceBetween: 8, speed: 500, freeMode: true,
        breakpoints: { 360: { slidesPerView: 3.2 }, 700: { slidesPerView: 4.3, spaceBetween: 10 }, 1000: { slidesPerView: 5.3, spaceBetween: 12 } },
        on: { progress: edge, resize: edge, slideChange: edge } });
      edge(sw);
      keyRow(el, sw);
    });
  }

  // Keep Tab inside an open dialog (WCAG 2.4.3 / 2.1.2)
  function trapTab(box, e) {
    if (e.key !== 'Tab') return;
    const f = [...box.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), summary, [tabindex]:not([tabindex="-1"])')].filter(x => x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function subscribeModal(g) {
    let m = document.getElementById('subModal');
    const close = () => { m.classList.remove('show'); if (m && m._opener && m._opener.focus) m._opener.focus(); };
    if (!m) {
      m = document.createElement('div');
      m.id = 'subModal'; m.className = 'sub-modal';
      m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'subModalTitle');
      document.addEventListener('keydown', e => {
        if (!m.classList.contains('show')) return;
        if (e.key === 'Escape') close(); else trapTab(m, e);
      });
      document.body.appendChild(m);
      m.addEventListener('click', e => { if (e.target === m || e.target.dataset.close) close(); });
    }
    const next = encodeURIComponent(g ? g.detailUrl : location.pathname + location.search);
    m.innerHTML = `
      <div class="card-in">
        <div class="lock-ico" aria-hidden="true">${LOCK}</div>
        <h2 id="subModalTitle">Subscribers only</h2>
        <p>${g ? esc(g.name) + ' is part of the MetaPlay subscription.' : 'This game is part of the MetaPlay subscription.'}</p>
        <p>Subscribe to unlock all ${H5.games.length} HTML5 games. The ${H5.free.length} free games stay free for everyone.</p>
        <a href="/register?next=${next}" class="btn button-primary w-100 radius-100 sub-cta">Subscribe now</a>
        <details class="why-locked">
          <summary>Why is this locked?</summary>
          <p>Locked games are part of the MetaPlay subscription. One daily or weekly package opens all ${H5.games.length} games, so you never pay per game. The ${H5.free.length} free games stay open to everyone.</p>
        </details>
        <a href="/login?next=${next}" class="btn-ghost">I already have an account</a>
        <button class="btn-ghost" data-close="1">Not now</button>
      </div>`;
    m._opener = document.activeElement;
    m.classList.add('show');
    setTimeout(() => m.querySelector('.sub-cta').focus(), 30);
  }

  const seeAll = (href, n, what) => `<a href="${href}" class="see-all">See all${what ? `<span class="visually-hidden"> ${esc(what)}</span>` : ''}${n ? `<span class="n">${n}<span class="visually-hidden"> games</span></span>` : ''} ${fi('angle-small-right')}</a>`;

  const ill = (src, cls = 'ill') => `<img class="${cls}" src="${src}" alt="" aria-hidden="true" width="64" height="64">`;
  return { rename, ill, card, movieCard, folderCard, bento, gameItem, movieItem, movies, favs, isFav, toggleFav,
    initSwipers, keyRow, trapTab, subscribeModal, esc, fi, seeAll, CMS, cached, cmsJson };
})();
