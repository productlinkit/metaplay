/* MetaPlay HTML5 game kit.
 * Load order in a game page:
 *   <link rel="stylesheet" href="/h5games/_kit/kit.css">
 *   <script src="/metaplay/h5/catalog.js"></script>
 *   <script src="/h5games/_kit/kit.js"></script>
 *   <script> const G = MP.boot('your-slug'); ... </script>
 *
 * API (G = MP.boot(slug)):
 *   G.game                      catalog entry (name, howTo, ...)
 *   G.stage                     element the game lives in (position:relative, flex-centered)
 *   G.canvas(W, H)              -> { canvas, ctx, W, H }  canvas fitted to the stage, drawn in W x H logical units (DPR-sharp, refits on resize)
 *   G.onStart(fn)               fn() runs every time a run starts (PLAY / PLAY AGAIN). Reset your state there.
 *   G.loop(fn)                  fn(dt seconds, capped at 0.05) every frame while a run is active and not paused
 *   G.running                   true between start and over()
 *   G.score(n) / G.addScore(n)  set / add to the score shown in the bar; G.getScore()
 *   G.over({ score, win, title, text })   ends the run, saves best, shows the result card
 *   G.toast(text, ms)           short message at the top of the stage
 *   G.sfx(name)                 'tap' | 'score' | 'hit' | 'win' | 'lose' | 'pop' | 'move'
 *   G.pointer(el, { down, move, up })     unified mouse/touch, callbacks get (x, y, e) in el's logical units (canvas) or CSS px
 *   G.swipe(el, fn)             fn('up'|'down'|'left'|'right'); also fires for arrow keys / WASD
 *   G.keys                      Set of pressed key names: 'left','right','up','down','space' (plus raw e.key)
 *   G.pad(['left','right'])     on-screen buttons for touch devices that press G.keys (labels: left,right,up,down,space,fire)
 *   G.rand(a, b), G.randInt(a, b), G.clamp(v, a, b)
 */
(function () {
  const fontLink = document.createElement('link');
  fontLink.rel = 'stylesheet';
  fontLink.href = 'https://fonts.googleapis.com/css2?family=Anta&family=Inter:wght@400;600;700&display=swap';
  document.head.appendChild(fontLink);
  const iconLink = document.createElement('link');
  iconLink.rel = 'stylesheet';
  iconLink.href = '/metaplay/uicons/css/uicons-regular-rounded.min.css';
  document.head.appendChild(iconLink);
  const fi = n => '<i class="fi fi-rr-' + n + '"></i>';

  const KEYMAP = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down', A: 'left', D: 'right', W: 'up', S: 'down', ' ': 'space', Spacebar: 'space' };
  const PADICON = { left: 'angle-left', right: 'angle-right', up: 'angle-up', down: 'angle-down', space: 'circle', fire: 'bullseye' };

  let audioCtx = null;
  function tone(freq, dur, type = 'square', vol = 0.06, slide = 0) {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const t = audioCtx.currentTime, o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(audioCtx.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* audio is optional */ }
  }
  const SFX = {
    tap: () => tone(520, 0.05, 'triangle', 0.05),
    move: () => tone(300, 0.04, 'triangle', 0.035),
    pop: () => tone(760, 0.07, 'triangle', 0.06, 300),
    score: () => { tone(660, 0.08, 'square', 0.05); setTimeout(() => tone(990, 0.1, 'square', 0.05), 70); },
    hit: () => tone(180, 0.16, 'sawtooth', 0.07, -120),
    win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.14, 'square', 0.05), i * 110)),
    lose: () => [392, 311, 233].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'sawtooth', 0.05), i * 140)),
  };

  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function boot(slug) {
    const cat = window.MP_H5;
    const game = (cat && cat.bySlug[slug]) || { slug, name: slug, howTo: [], free: true, categoryName: '' };
    document.title = game.name + ' | MetaPlay';
    const backUrl = game.detailUrl || '/games';

    // Access rule: non-free games need a subscription.
    if (cat && !cat.canPlay(game)) { location.replace(backUrl + '&locked=1'); throw new Error('locked'); }

    const bestKey = 'mp_best_' + slug;
    let best = Number(localStorage.getItem(bestKey) || 0);
    let score = 0;

    const bar = el('div', 'mp-bar', `
      <a class="mp-back" href="${backUrl}">${fi('angle-small-left')}BACK</a>
      <div class="mp-title">${esc(game.name)}</div>
      <div class="mp-stats">
        <div class="mp-stat"><small>Score</small><b id="mpScore">0</b></div>
        <div class="mp-stat"><small>Best</small><b id="mpBest">${best}</b></div>
      </div>`);
    const stage = el('div', 'mp-stage');
    const overlay = el('div', 'mp-overlay');
    const toastEl = el('div', 'mp-toast');
    const padEl = el('div', 'mp-pad');
    stage.append(overlay, toastEl, padEl);
    document.body.prepend(bar, stage);
    const scoreEl = bar.querySelector('#mpScore'), bestEl = bar.querySelector('#mpBest');

    const G = {
      game, stage, running: false, paused: false, keys: new Set(),
      rand: (a, b) => a + Math.random() * (b - a),
      randInt: (a, b) => Math.floor(a + Math.random() * (b - a + 1)),
      clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
      sfx: name => SFX[name] && SFX[name](),
    };

    let startFns = [], loopFns = [];
    G.onStart = fn => startFns.push(fn);
    G.loop = fn => loopFns.push(fn);
    G.score = n => { score = n; scoreEl.textContent = n; };
    G.addScore = n => G.score(score + n);
    G.getScore = () => score;

    let toastTimer;
    G.toast = (text, ms = 1200) => {
      toastEl.textContent = text; toastEl.classList.add('show');
      clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
    };

    function showCard(html) { overlay.innerHTML = `<div class="mp-card">${html}</div>`; overlay.classList.add('show'); }
    function hideCard() { overlay.classList.remove('show'); }

    function start() {
      hideCard(); G.score(0); G.keys.clear(); G.running = true; G.paused = false;
      startFns.forEach(fn => fn());
      G.sfx('tap');
    }

    G.over = (opts = {}) => {
      if (!G.running) return;
      G.running = false;
      const s = opts.score != null ? opts.score : score;
      G.score(s);
      const isBest = s > best;
      if (isBest) { best = s; localStorage.setItem(bestKey, best); bestEl.textContent = best; }
      G.sfx(opts.win ? 'win' : 'lose');
      setTimeout(() => {
        showCard(`
          <span class="mp-tag">${opts.win ? 'You win' : 'Game over'}</span>
          <h2>${esc(opts.title || (opts.win ? 'Well played!' : 'Nice try!'))}</h2>
          ${opts.text ? `<p>${esc(opts.text)}</p>` : ''}
          <div class="mp-big">${s}</div>
          <p>${isBest ? 'New best score!' : 'Best: ' + best}</p>
          <button class="mp-btn" data-act="again">${fi('rotate-right')}PLAY AGAIN</button>
          <a class="mp-btn ghost" href="${backUrl}">BACK TO GAME PAGE</a>`);
        overlay.querySelector('[data-act=again]').onclick = start;
      }, 350);
    };

    // Start card
    showCard(`
      <span class="mp-tag">${esc(game.categoryName || 'Game')}${game.free ? ' · Free' : ''}</span>
      <h2>${esc(game.name)}</h2>
      ${game.tagline ? `<p>${esc(game.tagline)}</p>` : ''}
      <ul>${(game.howTo || []).map(h => `<li>${esc(h)}</li>`).join('')}</ul>
      <button class="mp-btn" data-act="play">${fi('play')}PLAY</button>`);
    overlay.querySelector('[data-act=play]').onclick = start;

    // Main loop
    let last = performance.now();
    function frame(t) {
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      if (G.running && !G.paused) loopFns.forEach(fn => fn(dt));
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    document.addEventListener('visibilitychange', () => { G.paused = document.hidden; last = performance.now(); });

    // Canvas fitted to the stage
    G.canvas = (W, H) => {
      const canvas = el('canvas'); stage.prepend(canvas);
      const ctx = canvas.getContext('2d');
      const info = { canvas, ctx, W, H, scale: 1 };
      function fit() {
        const r = stage.getBoundingClientRect();
        const aw = r.width - 20, ah = r.height - 18;
        const s = Math.max(0.1, Math.min(aw / W, ah / H));
        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        canvas.style.width = Math.floor(W * s) + 'px'; canvas.style.height = Math.floor(H * s) + 'px';
        canvas.width = Math.floor(W * s * dpr); canvas.height = Math.floor(H * s * dpr);
        ctx.setTransform(s * dpr, 0, 0, s * dpr, 0, 0);
        info.scale = s;
      }
      fit();
      window.addEventListener('resize', fit);
      canvas._mpInfo = info;
      return info;
    };

    // Pointer helper (logical coords for canvases made by G.canvas)
    G.pointer = (target, h) => {
      const pos = e => {
        const p = e.touches ? (e.touches[0] || e.changedTouches[0]) : e;
        const r = target.getBoundingClientRect();
        const s = target._mpInfo ? target._mpInfo.scale : 1;
        return [(p.clientX - r.left) / s, (p.clientY - r.top) / s];
      };
      let down = false;
      target.addEventListener('pointerdown', e => { down = true; target.setPointerCapture && target.setPointerCapture(e.pointerId); h.down && h.down(...pos(e), e); e.preventDefault(); });
      target.addEventListener('pointermove', e => { h.move && h.move(...pos(e), e, down); });
      const up = e => { if (!down) return; down = false; h.up && h.up(...pos(e), e); };
      target.addEventListener('pointerup', up);
      target.addEventListener('pointercancel', up);
      target.addEventListener('contextmenu', e => e.preventDefault());
    };

    // Swipe helper (+ arrow keys)
    G.swipe = (target, fn) => {
      let sx = 0, sy = 0, active = false;
      target.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; active = true; });
      target.addEventListener('pointerup', e => {
        if (!active) return; active = false;
        const dx = e.clientX - sx, dy = e.clientY - sy;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
        fn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
      });
      window.addEventListener('keydown', e => {
        const k = KEYMAP[e.key];
        if (k && k !== 'space' && G.running) { e.preventDefault(); fn(k); }
      });
    };

    // Keyboard state
    window.addEventListener('keydown', e => {
      const k = KEYMAP[e.key];
      if (k) { G.keys.add(k); e.preventDefault(); }
      G.keys.add(e.key);
      if ((e.key === 'Enter' || e.key === ' ') && overlay.classList.contains('show')) {
        const b = overlay.querySelector('[data-act]'); if (b) { e.preventDefault(); b.click(); }
      }
    });
    window.addEventListener('keyup', e => { const k = KEYMAP[e.key]; if (k) G.keys.delete(k); G.keys.delete(e.key); });
    window.addEventListener('blur', () => G.keys.clear());

    // On-screen pad for touch devices
    G.pad = names => {
      padEl.innerHTML = '';
      names.forEach(n => {
        const b = el('button', '', PADICON[n] ? fi(PADICON[n]) : n);
        const on = e => { e.preventDefault(); G.keys.add(n); b.classList.add('on'); };
        const off = () => { G.keys.delete(n); b.classList.remove('on'); };
        b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off);
        b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
        padEl.appendChild(b);
      });
      if (matchMedia('(pointer: coarse)').matches) padEl.classList.add('show');
    };

    return G;
  }

  window.MP = { boot };
})();
