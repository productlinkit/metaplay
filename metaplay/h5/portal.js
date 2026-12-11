// Shared portal helpers: game cards, the Movie Based Games folder tile, the subscribe modal.
// Needs /metaplay/h5/catalog.js loaded first.
window.MP_PORTAL = (function () {
  const CMS = 'https://demo-cms.metaplay.id';
  const H5 = window.MP_H5;
  // Icons come from the portal's own Uicons set (fi fi-rr-*), already loaded on every page
  const fi = name => `<i class="fi fi-rr-${name}"></i>`;
  const LOCK = fi('lock');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const COIN = '<img src="/metaplay/img/icon-coin.svg" alt="">';
  const GO = `<span class="gc-go" aria-hidden="true">${fi('arrow-up-right')}</span>`;

  // Glass game card: image on top with floating pills, title + category below, round orange go button.
  // Free games link straight into the game; others go to the detail page.
  function card(g) {
    const locked = !H5.canPlay(g);
    const href = g.free ? g.url : g.detailUrl;
    return `
      <a href="${href}" class="gcard" data-slug="${g.slug}">
        <div class="gc-media">
          <img class="cover" src="${g.cover}" alt="${esc(g.name)}" loading="lazy">
          <span class="gc-pill">${g.free ? fi('gift') + 'Free' : COIN + g.coins}</span>
          ${locked ? `<span class="gc-lock" title="Subscribers only">${LOCK}</span>` : ''}
        </div>
        <div class="gc-body">
          <div class="gc-text"><h5>${esc(g.name)}</h5><p>${esc(g.categoryName)}</p></div>
          ${GO}
        </div>
      </a>`;
  }

  // Card for a movie based game coming from the CMS
  function movieCard(item) {
    return `
      <a href="/games/movie-based/detail/${item.id}" class="gcard">
        <div class="gc-media tall">
          <img class="cover" src="${CMS}/images/${item.image}" alt="${esc(item.name)}" loading="lazy">
          <span class="gc-pill">${COIN}${esc(item.coins)}</span>
        </div>
        <div class="gc-body">
          <div class="gc-text"><h5>${esc(item.name)}</h5><p>${esc(item.categories)}</p></div>
          ${GO}
        </div>
      </a>`;
  }

  function folderCard(movies) {
    const thumbs = movies.slice(0, 4).map(m => `<img src="${CMS}/images/${m.image}" alt="" loading="lazy">`);
    while (thumbs.length < 4) thumbs.push('<span></span>');
    return `
      <a href="/games/movie-based" class="folder-glass">
        <div class="fg-collage">${thumbs.join('')}</div>
        <div class="fg-info">
          <span class="gc-pill static">${fi('film')}${movies.length ? movies.length + ' games' : 'Folder'}</span>
          <h4>Movie Based Games</h4>
          <p>Story games inspired by your favourite movies and series.</p>
        </div>
        ${GO}
      </a>`;
  }

  // Bento items: one shape for HTML5 games and CMS movie games.
  const gameItem = g => ({ href: g.free ? g.url : g.detailUrl, img: g.cover, name: g.name, sub: g.categoryName,
    pill: g.free ? fi('gift') + 'Free' : COIN + g.coins, locked: !H5.canPlay(g) });
  const movieItem = m => ({ href: '/games/movie-based/detail/' + m.id, img: CMS + '/images/' + m.image, name: m.name,
    sub: m.categories, pill: COIN + esc(m.coins), locked: false });

  // Bento block: one large game card and two small game cards beside it.
  // opts: { flip } puts the large card on the right.
  function bento(items, opts = {}) {
    const [hero, ...minis] = items;
    if (!hero) return '';
    const tile = (it, cls) => `
      <a href="${it.href}" class="bento-card ${cls}">
        <img src="${it.img}" alt="${esc(it.name)}" loading="lazy">
        <span class="gc-pill">${it.pill}</span>
        ${it.locked ? `<span class="gc-lock" title="Subscribers only">${LOCK}</span>` : ''}
        <div class="bento-cap"><div><h5>${esc(it.name)}</h5><p>${esc(it.sub)}</p></div>${GO}</div>
      </a>`;
    return `<div class="bento${opts.flip ? ' flip' : ''}${opts.top ? ' top' : ''}">${tile(hero, 'hero')}${minis.slice(0, 2).map(m => tile(m, 'mini')).join('')}</div>`;
  }

  let moviesPromise = null;
  function movies() {
    moviesPromise = moviesPromise || fetch(CMS + '/api/allNewCategory')
      .then(r => r.json())
      .then(d => (d && d.data && d.data.games) || [])
      .catch(() => []);
    return moviesPromise;
  }

  function initSwipers(root = document) {
    root.querySelectorAll('.swiper-h5:not(.swiper-initialized)').forEach(el => {
      new Swiper(el, { slidesPerView: 2.5, spaceBetween: 8, speed: 500, freeMode: true,
        breakpoints: { 360: { slidesPerView: 3.2 }, 700: { slidesPerView: 4.3, spaceBetween: 10 }, 1000: { slidesPerView: 5.3, spaceBetween: 12 } } });
    });
  }

  function subscribeModal(g) {
    let m = document.getElementById('subModal');
    if (!m) {
      m = document.createElement('div');
      m.id = 'subModal'; m.className = 'sub-modal';
      document.body.appendChild(m);
      m.addEventListener('click', e => { if (e.target === m || e.target.dataset.close) m.classList.remove('show'); });
    }
    const next = encodeURIComponent(g ? g.detailUrl : location.pathname + location.search);
    m.innerHTML = `
      <div class="card-in">
        <div class="lock-ico">${LOCK}</div>
        <h4>Subscribers only</h4>
        <p>${g ? esc(g.name) + ' is part of the MetaPlay subscription.' : 'This game is part of the MetaPlay subscription.'}</p>
        <p>Subscribe to unlock all ${H5.games.length} HTML5 games. The ${H5.free.length} free games stay free for everyone.</p>
        <a href="/register?next=${next}" class="btn button-primary w-100 radius-100 sub-cta">Subscribe now</a>
        <a href="/login?next=${next}" class="btn-ghost">I already have an account</a>
        <button class="btn-ghost" data-close="1">Not now</button>
      </div>`;
    m.classList.add('show');
  }

  const seeAll = (href, n) => `<a href="${href}" class="see-all">See all${n ? `<span class="n">${n}</span>` : ''} ${fi('angle-small-right')}</a>`;

  const ill = (src, cls = 'ill') => `<img class="${cls}" src="${src}" alt="" aria-hidden="true">`;
  return { ill, card, movieCard, folderCard, bento, gameItem, movieItem, movies, initSwipers, subscribeModal, esc, fi, seeAll, CMS };
})();
