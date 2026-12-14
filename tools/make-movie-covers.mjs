// Draw original cover art for the renamed movie-based games (see metaplay/h5/movie-titles.js).
// Each cover is a layered illustration (sky, light, ridges, one scene motif, particles, vignette),
// drawn as SVG and saved as one 640x800 WebP per game: metaplay/h5/story-covers/mb-<id>.webp
// (cards, detail page and the Home hero all use it).
//
//   node tools/make-movie-covers.mjs            (all)
//   node tools/make-movie-covers.mjs 400 352    (some)
//   node tools/make-movie-covers.mjs --svg      (also write the SVG next to the script output, for review)
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const OUT = path.join(ROOT, 'metaplay/h5/story-covers');
const BANNERS = [401, 404];
// Covers replaced with painted posters (WebP q75, 640px wide plus a 240px -sm copy; not cropped, so the title stays whole)
const PAINTED = [352, 354, 355, 360, 373, 375, 376, 377, 378, 379, 380, 382, 383, 384, 385, 386, 387, 390, 392, 400, 401, 404, 410, 421];
const W = 400, H = 500;

// ---------- helpers ----------
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const f = n => Math.round(n * 10) / 10;

function ridge(r, y, amp, color, { steps = 14, rough = 1, sharp = false } = {}) {
  let d = `M-10,${H + 10} L-10,${f(y)}`;
  let cur = y;
  for (let i = 1; i <= steps; i++) {
    const x = -10 + (W + 20) * i / steps;
    cur = y + (r() - 0.5) * amp * 2 * rough;
    if (sharp) d += ` L${f(x)},${f(cur)}`;
    else { const cx = x - (W + 20) / steps / 2; d += ` Q${f(cx)},${f(cur - amp * 0.6 * r())} ${f(x)},${f(cur)}`; }
  }
  return `<path d="${d} L${W + 10},${H + 10} Z" fill="${color}"/>`;
}

function stars(r, n, col = '#fff', maxY = H * 0.6) {
  let s = '';
  for (let i = 0; i < n; i++) s += `<circle cx="${f(r() * W)}" cy="${f(r() * maxY)}" r="${f(0.4 + r() * 1.3)}" fill="${col}" opacity="${f(0.3 + r() * 0.7)}"/>`;
  return s;
}

function glowOrb(cx, cy, rad, col, glow = 3) {
  return `<circle cx="${cx}" cy="${cy}" r="${rad * glow}" fill="url(#orb)" opacity=".55"/><circle cx="${cx}" cy="${cy}" r="${rad}" fill="${col}"/>`;
}

function person(x, y, s = 1, col = '#0b0b14') {
  return `<g transform="translate(${x},${y}) scale(${s})" fill="${col}"><circle cx="0" cy="-34" r="6"/><path d="M-7,-27 L7,-27 L10,0 L3,0 L1,-12 L-1,-12 L-3,0 L-10,0 Z"/></g>`;
}

function trees(r, y, n, col, h = 60) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = -20 + r() * (W + 40), th = h * (0.6 + r() * 0.8), w = th * 0.35;
    s += `<path d="M${f(x)},${f(y - th)} L${f(x + w)},${f(y)} L${f(x - w)},${f(y)} Z" fill="${col}"/>`;
  }
  return s;
}

function skyline(r, base, col, { minH = 40, maxH = 160, lit = null, broken = false } = {}) {
  let s = '', x = -10;
  while (x < W + 10) {
    const w = 18 + r() * 34, h = minH + r() * (maxH - minH);
    if (broken) s += `<path d="M${f(x)},${base} L${f(x)},${f(base - h)} L${f(x + w * 0.4)},${f(base - h + 14 * r())} L${f(x + w * 0.7)},${f(base - h - 10 * r())} L${f(x + w)},${f(base - h + 20 * r())} L${f(x + w)},${base} Z" fill="${col}"/>`;
    else s += `<rect x="${f(x)}" y="${f(base - h)}" width="${f(w)}" height="${f(h + 2)}" fill="${col}"/>`;
    if (lit) for (let wy = base - h + 8; wy < base - 6; wy += 9) for (let wx = x + 4; wx < x + w - 5; wx += 7) if (r() < 0.22) s += `<rect x="${f(wx)}" y="${f(wy)}" width="3" height="4" fill="${lit}" opacity="${f(0.5 + r() * 0.5)}"/>`;
    x += w + 2 + r() * 6;
  }
  return s;
}

// ---------- scenes ----------
// Each scene returns { pal, body } ; pal: sky1, sky2, orb, glow
const S = {
  400(r) { // jungle island, volcano, long-neck giant
    const pal = { sky1: '#0f3b2e', sky2: '#f08a3c', glow: '#ffb15c' };
    const body = `
      ${glowOrb(300, 150, 34, '#ffd27a')}
      <path d="M90,330 L170,190 L190,200 L205,185 L290,330 Z" fill="#3b2a26"/>
      <path d="M170,190 L190,200 L205,185 L196,175 L178,178 Z" fill="#ff7a2e"/>
      <circle cx="190" cy="160" r="16" fill="#6b5a55" opacity=".7"/><circle cx="205" cy="132" r="22" fill="#6b5a55" opacity=".5"/><circle cx="185" cy="100" r="28" fill="#6b5a55" opacity=".35"/>
      ${ridge(r, 330, 14, '#1d5a3f')}
      <g fill="#0c2a1f">
        <ellipse cx="215" cy="372" rx="72" ry="30"/>
        <path d="M262,360 Q322,300 296,226" stroke="#0c2a1f" stroke-width="22" fill="none" stroke-linecap="round"/>
        <ellipse cx="300" cy="220" rx="20" ry="11"/>
        <path d="M150,372 Q92,392 40,356" stroke="#0c2a1f" stroke-width="18" fill="none" stroke-linecap="round"/>
        <rect x="168" y="385" width="18" height="44" rx="6"/><rect x="200" y="388" width="18" height="44" rx="6"/><rect x="240" y="385" width="18" height="44" rx="6"/>
      </g>
      ${ridge(r, 420, 10, '#082018')}
      ${[30, 90, 350, 380].map(x => `<g transform="translate(${x},430)"><path d="M0,0 Q4,-40 0,-70" stroke="#04140e" stroke-width="5" fill="none"/>${[-60, -20, 20, 60, 100, 140].map(a => `<ellipse cx="0" cy="-70" rx="26" ry="6" fill="#04140e" transform="rotate(${a} 0 -70) translate(18 0)"/>`).join('')}</g>`).join('')}`;
    return { pal, body };
  },
  352(r) { // folding dream city
    const pal = { sky1: '#1a1240', sky2: '#4fd1c5', glow: '#b69cff' };
    const top = skyline(r, 0, '#2b1f63', { minH: 60, maxH: 170, lit: '#b69cff' });
    const body = `
      ${stars(r, 40, '#e9e3ff', H)}
      <g transform="translate(0,${H * 0.42}) scale(1,-1)">${top}</g>
      ${glowOrb(200, 250, 26, '#f4f1ff', 4)}
      ${Array.from({ length: 9 }, (_, i) => `<rect x="${150 + i * 12}" y="${300 - i * 14}" width="16" height="6" fill="#f4f1ff" opacity="${0.35 + i * 0.07}" transform="rotate(${i * 8} 200 250)"/>`).join('')}
      <circle cx="200" cy="250" r="90" fill="none" stroke="#b69cff" stroke-width="1.5" stroke-dasharray="4 8" opacity=".7"/>
      <circle cx="200" cy="250" r="130" fill="none" stroke="#4fd1c5" stroke-width="1" stroke-dasharray="2 10" opacity=".6"/>
      ${skyline(r, H, '#120c30', { minH: 60, maxH: 180, lit: '#4fd1c5' })}
      ${person(200, 470, 1.1, '#07051a')}`;
    return { pal, body };
  },
  354(r) { // glasshouse + magnifier
    const pal = { sky1: '#0a1f1a', sky2: '#2e5e4e', glow: '#e9c46a' };
    const arch = (x, w, h) => `<path d="M${x},430 L${x},${430 - h} Q${x + w / 2},${430 - h - w * 0.6} ${x + w},${430 - h} L${x + w},430" fill="#e9c46a" fill-opacity=".08" stroke="#e9c46a" stroke-width="2.5"/>`;
    let grid = '';
    for (let x = 70; x <= 330; x += 26) grid += `<line x1="${x}" y1="430" x2="${x}" y2="${240 + Math.abs(200 - x) * 0.35}" stroke="#e9c46a" stroke-width="1" opacity=".45"/>`;
    for (let y = 270; y <= 420; y += 30) grid += `<line x1="70" y1="${y}" x2="330" y2="${y}" stroke="#e9c46a" stroke-width="1" opacity=".35"/>`;
    let plants = '';
    for (let i = 0; i < 14; i++) { const x = 80 + r() * 240, h = 30 + r() * 80; plants += `<path d="M${f(x)},430 Q${f(x + (r() - .5) * 40)},${f(430 - h / 2)} ${f(x + (r() - .5) * 30)},${f(430 - h)}" stroke="#2f8f5b" stroke-width="3" fill="none"/><ellipse cx="${f(x + (r() - .5) * 30)}" cy="${f(430 - h)}" rx="10" ry="5" fill="#3fbf7a" opacity=".8"/>`; }
    const body = `
      ${stars(r, 30, '#f6efd2', 180)}
      ${glowOrb(80, 90, 18, '#f6efd2')}
      ${arch(70, 260, 150)}${grid}${plants}
      <rect x="0" y="430" width="${W}" height="70" fill="#06120e"/>
      <g transform="translate(260,330) rotate(-30)">
        <circle cx="0" cy="0" r="58" fill="#f6efd2" fill-opacity=".12" stroke="#e9c46a" stroke-width="9"/>
        <rect x="-8" y="62" width="16" height="80" rx="6" fill="#7a4e1d"/>
      </g>
      <path d="M150,440 l12,-20 l12,20 z" fill="#c1121f" opacity=".8"/>`;
    return { pal, body };
  },
  355(r) { // rooftop agent, searchlights
    const pal = { sky1: '#0b1026', sky2: '#3a1c3f', glow: '#ff4d5e' };
    const body = `
      ${stars(r, 30)}
      <polygon points="80,500 40,0 110,0" fill="#ffffff" opacity=".06"/><polygon points="320,500 300,0 380,0" fill="#ffffff" opacity=".07"/>
      ${glowOrb(290, 110, 30, '#ffe3e6')}
      ${skyline(r, 420, '#1c1838', { minH: 80, maxH: 230, lit: '#ffcf7a' })}
      ${skyline(r, 470, '#0e0b1e', { minH: 30, maxH: 90, lit: '#ff4d5e' })}
      <rect x="120" y="400" width="160" height="100" fill="#05040d"/>
      <g transform="translate(200,402) scale(2.2)" fill="#05040d"><circle cx="0" cy="-34" r="6"/><path d="M-6,-28 L6,-28 L12,0 L-12,0 Z"/><path d="M-6,-30 Q-14,-20 -10,-8" stroke="#05040d" stroke-width="3" fill="none"/></g>
      <line x1="0" y1="300" x2="${W}" y2="300" stroke="#ff4d5e" stroke-width="1" opacity=".4"/>`;
    return { pal, body };
  },
  360(r) { // countdown clock + reactor
    const pal = { sky1: '#12060a', sky2: '#5a0f1c', glow: '#ff3b3b' };
    let ticks = '';
    for (let i = 0; i < 60; i++) { const a = i * 6 * Math.PI / 180, r1 = i % 5 ? 92 : 84; ticks += `<line x1="${f(200 + Math.sin(a) * r1)}" y1="${f(220 - Math.cos(a) * r1)}" x2="${f(200 + Math.sin(a) * 100)}" y2="${f(220 - Math.cos(a) * 100)}" stroke="#ffd6d6" stroke-width="${i % 5 ? 1 : 3}"/>`; }
    const body = `
      <circle cx="200" cy="220" r="170" fill="url(#orb)" opacity=".6"/>
      <circle cx="200" cy="220" r="110" fill="#1a0a0f" stroke="#ff3b3b" stroke-width="6"/>
      ${ticks}
      <line x1="200" y1="220" x2="${f(200 + Math.sin(-6 * Math.PI / 180) * 80)}" y2="${f(220 - Math.cos(-6 * Math.PI / 180) * 80)}" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
      <line x1="200" y1="220" x2="${f(200 + Math.sin(-1 * Math.PI / 180) * 60)}" y2="${f(220 - Math.cos(-1 * Math.PI / 180) * 60)}" stroke="#ff3b3b" stroke-width="7" stroke-linecap="round"/>
      <circle cx="200" cy="220" r="8" fill="#fff"/>
      <rect x="0" y="400" width="${W}" height="100" fill="#0a0306"/>
      ${Array.from({ length: 12 }, (_, i) => `<polygon points="${i * 40 - 20},400 ${i * 40},400 ${i * 40 - 10},420 ${i * 40 - 30},420" fill="#ffcc00"/>`).join('')}
      ${[90, 150, 250, 310].map(x => `<rect x="${x - 12}" y="350" width="24" height="50" rx="4" fill="#2a0d14" stroke="#ff3b3b" stroke-width="2"/><rect x="${x - 6}" y="368" width="12" height="26" fill="#7dfc9a" opacity=".8"/>`).join('')}`;
    return { pal, body };
  },
  373(r) { // crystal jungle moon
    const pal = { sky1: '#071a2b', sky2: '#6a3ba8', glow: '#7ef0ff' };
    let crystals = '';
    for (let i = 0; i < 9; i++) { const x = 20 + r() * 360, h = 40 + r() * 110, w = 10 + r() * 16; crystals += `<path d="M${f(x)},430 L${f(x - w)},${f(430 - h * 0.7)} L${f(x)},${f(430 - h)} L${f(x + w)},${f(430 - h * 0.7)} Z" fill="#7ef0ff" opacity="${f(0.5 + r() * 0.4)}"/><path d="M${f(x)},430 L${f(x)},${f(430 - h)} L${f(x + w)},${f(430 - h * 0.7)} Z" fill="#fff" opacity=".25"/>`; }
    let plants = '';
    for (let i = 0; i < 7; i++) { const x = r() * W, h = 120 + r() * 120; plants += `<path d="M${f(x)},440 Q${f(x + 30)},${f(440 - h / 2)} ${f(x + 10)},${f(440 - h)}" stroke="#0c2f2a" stroke-width="5" fill="none"/><circle cx="${f(x + 10)}" cy="${f(440 - h)}" r="9" fill="#ff6fd8" opacity=".9"/>`; }
    const body = `
      ${stars(r, 60)}
      <g transform="rotate(-18 280 120)"><ellipse cx="280" cy="120" rx="110" ry="20" fill="none" stroke="#f9d8ff" stroke-width="4" opacity=".6"/>${glowOrb(280, 120, 52, '#c77dff', 1.8)}<path d="M170,120 A110,20 0 0 0 390,120" fill="none" stroke="#f9d8ff" stroke-width="4" opacity=".9"/></g>
      ${ridge(r, 360, 22, '#173a5e')}
      ${plants}${crystals}
      ${ridge(r, 440, 8, '#06141f')}
      <path d="M60,450 L120,420 L135,440 Z" fill="#c8d2dc" opacity=".8"/><circle cx="118" cy="408" r="10" fill="#ff8a3d" opacity=".7"/>`;
    return { pal, body };
  },
  375(r) { // machine towers
    const pal = { sky1: '#030b14', sky2: '#0b3b4f', glow: '#29e7ff' };
    let lines = '';
    for (let i = 0; i < 18; i++) { const x = r() * W, y = 300 + r() * 180; lines += `<path d="M${f(x)},${f(y)} h${f(20 + r() * 40)} v${f(-20 - r() * 40)} h${f(20 + r() * 30)}" stroke="#29e7ff" stroke-width="1.5" fill="none" opacity=".5"/><circle cx="${f(x)}" cy="${f(y)}" r="2.5" fill="#29e7ff"/>`; }
    const tower = (x, w, h) => `<rect x="${x}" y="${440 - h}" width="${w}" height="${h}" fill="#071722" stroke="#29e7ff" stroke-opacity=".35"/>${Array.from({ length: Math.floor(h / 22) }, (_, i) => `<rect x="${x + 6}" y="${440 - h + 10 + i * 22}" width="${w - 12}" height="3" fill="#29e7ff" opacity="${f(0.2 + r() * 0.6)}"/>`).join('')}`;
    const body = `
      ${stars(r, 30, '#9ff6ff')}
      ${tower(40, 60, 240)}${tower(300, 70, 280)}${tower(120, 40, 170)}${tower(250, 40, 200)}
      <circle cx="200" cy="200" r="120" fill="url(#orb)" opacity=".5"/>
      <circle cx="200" cy="200" r="62" fill="#04121c" stroke="#29e7ff" stroke-width="5"/>
      <circle cx="200" cy="200" r="34" fill="#ff2e63"/><circle cx="200" cy="200" r="14" fill="#fff"/>
      <circle cx="200" cy="200" r="80" fill="none" stroke="#29e7ff" stroke-width="1" stroke-dasharray="3 6"/>
      ${lines}
      <rect x="0" y="440" width="${W}" height="60" fill="#02070c"/>
      ${person(110, 480, 1, '#000')}${person(135, 482, 0.9, '#000')}${person(160, 480, 1, '#000')}`;
    return { pal, body };
  },
  376(r) { // night patrol road
    const pal = { sky1: '#0d0820', sky2: '#4b1d6b', glow: '#ff3fa4' };
    const body = `
      ${stars(r, 20)}
      ${glowOrb(320, 90, 22, '#ffe0f2')}
      ${skyline(r, 330, '#22154a', { minH: 90, maxH: 220, lit: '#ffcf7a' })}
      ${skyline(r, 350, '#140c30', { minH: 40, maxH: 120, lit: '#3fd0ff' })}
      <polygon points="0,500 170,350 230,350 400,500" fill="#0a0716"/>
      ${[0, 1, 2, 3, 4].map(i => `<polygon points="${f(196 - i * 2)},${355 + i * 30} ${f(204 + i * 2)},${355 + i * 30} ${f(205 + i * 3)},${370 + i * 34} ${f(195 - i * 3)},${370 + i * 34}" fill="#ffd166" opacity=".8"/>`).join('')}
      <polygon points="150,440 0,500 120,500" fill="#fff6c9" opacity=".15"/><polygon points="250,440 400,500 280,500" fill="#fff6c9" opacity=".15"/>
      <rect x="140" y="412" width="120" height="40" rx="10" fill="#05030b"/><rect x="160" y="395" width="80" height="24" rx="8" fill="#05030b"/>
      <rect x="170" y="388" width="24" height="8" rx="2" fill="#ff3b3b"/><rect x="206" y="388" width="24" height="8" rx="2" fill="#3b7bff"/>
      <circle cx="152" cy="438" r="7" fill="#fff6c9"/><circle cx="248" cy="438" r="7" fill="#fff6c9"/>`;
    return { pal, body };
  },
  377(r) { // twin suns, dunes, ruins
    const pal = { sky1: '#4a1e0c', sky2: '#f4a259', glow: '#ffe0a3' };
    const dune = (y, c, a) => `<path d="M-10,${y} Q100,${y - a} 200,${y - 10} T410,${y - a / 2} L410,510 L-10,510 Z" fill="${c}"/>`;
    const body = `
      ${glowOrb(120, 150, 40, '#fff2c7', 2.4)}${glowOrb(250, 110, 20, '#ffd27a', 2.4)}
      ${dune(320, '#c46b2d', 60)}
      ${[80, 110, 300].map((x, i) => `<rect x="${x}" y="${270 - i * 10}" width="14" height="${70 + i * 10}" fill="#7a3a17"/><rect x="${x - 4}" y="${266 - i * 10}" width="22" height="6" fill="#7a3a17"/>`).join('')}
      ${dune(370, '#a8541f', 50)}
      ${dune(430, '#7a3a17', 40)}
      ${person(250, 400, 1.2, '#2b1206')}
      <path d="M250,400 ${Array.from({ length: 6 }, (_, i) => `L${270 + i * 18},${412 + i * 8}`).join(' ')}" stroke="#2b1206" stroke-width="2" stroke-dasharray="3 7" fill="none" opacity=".6"/>`;
    return { pal, body };
  },
  378(r) { // colony domes & ships
    const pal = { sky1: '#0a0f2e', sky2: '#c2553b', glow: '#ff9f43' };
    let ships = '';
    for (let i = 0; i < 6; i++) { const x = 60 + r() * 280, y = 60 + r() * 150, s = 0.6 + r() * 0.8; ships += `<g transform="translate(${f(x)},${f(y)}) scale(${f(s)}) rotate(20)"><line x1="-60" y1="0" x2="-8" y2="0" stroke="#ff9f43" stroke-width="2" opacity=".6"/><polygon points="0,-6 24,0 0,6 -8,0" fill="#1a1530"/></g>`; }
    const dome = (x, rr) => `<path d="M${x - rr},420 A${rr},${rr} 0 0 1 ${x + rr},420 Z" fill="#1e2a4a" stroke="#ffd29a" stroke-width="2"/><path d="M${x - rr * 0.7},420 A${rr * 0.7},${rr * 0.7} 0 0 1 ${x + rr * 0.7},420" fill="none" stroke="#ffd29a" stroke-width="1" opacity=".5"/><rect x="${x - 5}" y="${420 - rr * 0.4}" width="10" height="${rr * 0.4}" fill="#ffd29a"/>`;
    const body = `
      ${stars(r, 50)}
      ${glowOrb(320, 300, 40, '#ffb36b', 2)}
      ${ridge(r, 380, 30, '#3a2340', { sharp: true })}
      ${ships}
      ${dome(110, 50)}${dome(220, 70)}${dome(320, 40)}
      <rect x="0" y="420" width="${W}" height="80" fill="#120d20"/>
      ${Array.from({ length: 10 }, (_, i) => `<path d="M${i * 44},500 Q${i * 44 + 6},460 ${i * 44 + 2},440" stroke="#3c5c2a" stroke-width="3" fill="none"/>`).join('')}`;
    return { pal, body };
  },
  379(r) { // lantern in dark forest
    const pal = { sky1: '#03060d', sky2: '#122340', glow: '#ffcf6b' };
    const body = `
      ${stars(r, 15, '#9fb4d8', 120)}
      ${trees(r, 380, 16, '#0b1628', 140)}
      ${trees(r, 470, 14, '#050a14', 170)}
      <circle cx="200" cy="360" r="130" fill="url(#orb)" opacity=".75"/>
      <g transform="translate(200,360)">
        <path d="M-10,-50 Q0,-62 10,-50" stroke="#2b2b2b" stroke-width="3" fill="none"/>
        <rect x="-16" y="-48" width="32" height="8" rx="2" fill="#2b2b2b"/>
        <rect x="-13" y="-40" width="26" height="40" rx="4" fill="#ffe7a3"/><ellipse cx="0" cy="-18" rx="6" ry="10" fill="#fff"/>
        <rect x="-16" y="0" width="32" height="7" rx="2" fill="#2b2b2b"/>
      </g>
      ${[[70, 300], [330, 270], [300, 330]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#ff4040"/><circle cx="${x + 11}" cy="${y}" r="3" fill="#ff4040"/>`).join('')}
      ${person(170, 470, 1.4, '#020408')}${person(232, 472, 1.1, '#020408')}${person(255, 474, 0.8, '#020408')}`;
    return { pal, body };
  },
  380(r) { // astronaut helmet with nebula
    const pal = { sky1: '#050314', sky2: '#3d1a6e', glow: '#9a7bff' };
    let rings = '';
    for (let i = 1; i <= 5; i++) rings += `<circle cx="330" cy="80" r="${i * 22}" fill="none" stroke="#7af5ff" stroke-width="1.5" opacity="${f(0.7 - i * 0.12)}"/>`;
    const body = `
      ${stars(r, 120, '#fff', H)}
      <ellipse cx="120" cy="150" rx="160" ry="70" fill="#ff5fa2" opacity=".18" transform="rotate(-25 120 150)"/>
      <ellipse cx="250" cy="120" rx="140" ry="50" fill="#5f8bff" opacity=".18" transform="rotate(15 250 120)"/>
      ${rings}<circle cx="330" cy="80" r="5" fill="#7af5ff"/>
      <g transform="translate(200,320)">
        <rect x="-110" y="70" width="220" height="140" rx="60" fill="#d9dde8"/>
        <circle cx="0" cy="0" r="110" fill="#e9ecf4"/>
        <circle cx="0" cy="6" r="82" fill="#140a2e"/>
        <ellipse cx="-10" cy="-10" rx="60" ry="30" fill="#ff5fa2" opacity=".35" transform="rotate(-25)"/>
        <ellipse cx="20" cy="20" rx="50" ry="22" fill="#5f8bff" opacity=".4" transform="rotate(15)"/>
        <circle cx="35" cy="-20" r="4" fill="#7af5ff"/>
        <path d="M-60,-30 Q-50,-60 -20,-68" stroke="#fff" stroke-width="8" fill="none" opacity=".5" stroke-linecap="round"/>
      </g>`;
    return { pal, body };
  },
  382(r) { // top hat + cards
    const pal = { sky1: '#1a0508', sky2: '#6b0f1a', glow: '#ffd166' };
    const card = (rot, suit, col) => `<g transform="translate(200,300) rotate(${rot}) translate(0,-120)"><rect x="-34" y="-48" width="68" height="96" rx="8" fill="#fdf6e3" stroke="#d4a017" stroke-width="2"/><text x="0" y="14" font-family="serif" font-size="42" text-anchor="middle" fill="${col}">${suit}</text></g>`;
    let sparks = '';
    for (let i = 0; i < 26; i++) { const x = 40 + r() * 320, y = 40 + r() * 260, s = 2 + r() * 5; sparks += `<path d="M${f(x)},${f(y - s)} L${f(x + s / 3)},${f(y)} L${f(x)},${f(y + s)} L${f(x - s / 3)},${f(y)} Z" fill="#ffd166" opacity="${f(0.4 + r() * 0.6)}"/>`; }
    const body = `
      <circle cx="200" cy="230" r="200" fill="url(#orb)" opacity=".45"/>
      ${sparks}
      ${card(-40, '&#9824;', '#111')}${card(-14, '&#9829;', '#c1121f')}${card(14, '&#9827;', '#111')}${card(40, '&#9830;', '#c1121f')}
      <path d="M120,330 Q200,300 280,330" stroke="#fff" stroke-width="2" fill="none" opacity=".25"/>
      <g transform="translate(200,400)">
        <ellipse cx="0" cy="40" rx="120" ry="22" fill="#0b0b0f"/>
        <rect x="-70" y="-70" width="140" height="110" rx="6" fill="#111118"/>
        <rect x="-70" y="10" width="140" height="18" fill="#c1121f"/>
        <ellipse cx="0" cy="-70" rx="70" ry="14" fill="#1c1c26"/>
      </g>`;
    return { pal, body };
  },
  383(r) { // tornado over fields
    const pal = { sky1: '#1d2a33', sky2: '#7d8f8a', glow: '#e8f1ef' };
    let funnel = '';
    for (let i = 0; i < 16; i++) { const t = i / 15, y = 90 + t * 300, rx = 110 * (1 - t) + 10, cx = 210 + Math.sin(t * 5) * 18 * t; funnel += `<ellipse cx="${f(cx)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(10 + 8 * (1 - t))}" fill="#c9d3d1" opacity="${f(0.25 + 0.03 * i)}"/>`; }
    let rows = '';
    for (let i = 0; i < 12; i++) rows += `<path d="M${200 + (i - 6) * 8},400 L${200 + (i - 6) * 60},500" stroke="#c9a227" stroke-width="2" opacity=".55"/>`;
    const body = `
      <ellipse cx="200" cy="80" rx="260" ry="70" fill="#2c3a44"/>
      ${funnel}
      <path d="M300,60 L285,120 L300,118 L280,190" stroke="#fff7c2" stroke-width="3" fill="none"/>
      <rect x="0" y="400" width="${W}" height="100" fill="#5c4a1d"/>${rows}
      <g transform="translate(70,400)"><rect x="0" y="-36" width="44" height="36" fill="#7a1f1f"/><polygon points="-4,-36 22,-56 48,-36" fill="#5a1414"/></g>
      <g transform="translate(300,430)"><rect x="-30" y="-16" width="60" height="18" rx="5" fill="#111"/><rect x="-16" y="-28" width="30" height="14" rx="4" fill="#111"/><circle cx="-18" cy="4" r="6" fill="#222"/><circle cx="18" cy="4" r="6" fill="#222"/><line x1="0" y1="-28" x2="0" y2="-48" stroke="#111" stroke-width="2"/></g>`;
    return { pal, body };
  },
  384(r) { // howling wolf under silver moon
    const pal = { sky1: '#050a1a', sky2: '#24406e', glow: '#dfe8ff' };
    const wolf = 'M-30,0 C-40,-20 -34,-42 -22,-54 L-14,-80 L-10,-100 L-13,-112 L-7,-130 L0,-115 L14,-127 L32,-142 L33,-136 L21,-122 L28,-117 L12,-107 L8,-90 L12,-60 L14,-30 L18,0 L8,0 L4,-26 L-4,-6 L-2,0 Z';
    const body = `
      ${stars(r, 60)}
      ${glowOrb(200, 190, 105, '#eef3ff', 1.7)}
      <circle cx="170" cy="160" r="16" fill="#cfd8ee" opacity=".6"/><circle cx="235" cy="220" r="11" fill="#cfd8ee" opacity=".6"/><circle cx="215" cy="140" r="7" fill="#cfd8ee" opacity=".6"/>
      ${trees(r, 420, 18, '#0b1a33', 120)}
      <path d="M150,500 L180,330 L235,310 L290,350 L330,500 Z" fill="#060c1a"/>
      <g transform="translate(222,322) scale(1.3)" fill="#060c1a"><path d="${wolf}"/><path d="M-30,-4 Q-56,-2 -64,-20" stroke="#060c1a" stroke-width="13" fill="none" stroke-linecap="round"/></g>
      ${trees(r, 500, 10, '#03060e', 150)}`;
    return { pal, body };
  },
  385(r) { // rocket to the moon
    const pal = { sky1: '#0b0a2a', sky2: '#ff7eb6', glow: '#fff1c1' };
    const body = `
      ${stars(r, 70)}
      ${glowOrb(290, 110, 60, '#fff1c1', 1.6)}
      <circle cx="270" cy="95" r="10" fill="#f1dfa0"/><circle cx="310" cy="130" r="7" fill="#f1dfa0"/>
      <path d="M200,470 Q150,380 160,300" stroke="#fff" stroke-width="2" stroke-dasharray="4 8" fill="none" opacity=".5"/>
      <g transform="translate(175,250) rotate(25)">
        <path d="M0,-80 Q26,-40 22,30 L-22,30 Q-26,-40 0,-80 Z" fill="#f4f4f8"/>
        <circle cx="0" cy="-20" r="11" fill="#3fb8ff" stroke="#c1c7d6" stroke-width="4"/>
        <path d="M-22,10 L-40,40 L-22,30 Z M22,10 L40,40 L22,30 Z" fill="#ff4d6d"/>
        <path d="M-14,30 Q0,80 14,30 Z" fill="#ffb84d"/><path d="M-8,30 Q0,60 8,30 Z" fill="#fff1c1"/>
      </g>
      ${[[90, 440, 40], [140, 470, 50], [60, 480, 45], [250, 480, 55], [320, 470, 40]].map(([x, y, rr]) => `<circle cx="${x}" cy="${y}" r="${rr}" fill="#f3e9ff" opacity=".85"/>`).join('')}
      ${person(330, 455, 1, '#2a2350')}`;
    return { pal, body };
  },
  386(r) { // keyhole, gold rings
    const pal = { sky1: '#07070a', sky2: '#2a2116', glow: '#d4a017' };
    let rings = '';
    for (let i = 0; i < 4; i++) rings += `<circle cx="200" cy="230" r="${120 + i * 26}" fill="none" stroke="#d4a017" stroke-width="${i ? 1 : 3}" opacity="${f(0.8 - i * 0.18)}" stroke-dasharray="${i % 2 ? '2 6' : ''}"/>`;
    const glyph = Array.from({ length: 12 }, (_, i) => { const a = i * 30 * Math.PI / 180; return `<text x="${f(200 + Math.sin(a) * 133)}" y="${f(236 - Math.cos(a) * 133)}" font-family="serif" font-size="14" fill="#d4a017" text-anchor="middle">${'ΔΣΩΨΦΛ'[i % 6]}</text>`; }).join('');
    const body = `
      <circle cx="200" cy="230" r="190" fill="url(#orb)" opacity=".35"/>
      ${rings}${glyph}
      <circle cx="200" cy="200" r="44" fill="#000"/><path d="M180,215 L220,215 L238,320 L162,320 Z" fill="#000"/>
      <circle cx="200" cy="200" r="44" fill="none" stroke="#d4a017" stroke-width="2"/>
      <path d="M190,300 L190,270 Q200,250 210,270 L210,300 Z" fill="#d4a017" opacity=".8"/>
      ${[[80, 440], [320, 440]].map(([x, y]) => `<rect x="${x - 6}" y="${y - 50}" width="12" height="50" fill="#e8dcc0"/><ellipse cx="${x}" cy="${y - 60}" rx="5" ry="10" fill="#ffb347"/><circle cx="${x}" cy="${y - 60}" r="30" fill="url(#orb)" opacity=".6"/>`).join('')}
      <rect x="0" y="440" width="${W}" height="60" fill="#0b0906"/>`;
    return { pal, body };
  },
  387(r) { // procedural maze
    const pal = { sky1: '#1a0f07', sky2: '#4a2a12', glow: '#ff9f1c' };
    const N = 11, C = 28, ox = 200 - N * C / 2, oy = 90;
    const seen = Array.from({ length: N }, () => Array(N).fill(false));
    const walls = new Set();
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { walls.add(`h${x},${y}`); walls.add(`v${x},${y}`); }
    const stack = [[0, 0]]; seen[0][0] = true;
    while (stack.length) {
      const [x, y] = stack[stack.length - 1];
      const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [x + dx, y + dy, dx, dy]).filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N && !seen[b][a]);
      if (!nb.length) { stack.pop(); continue; }
      const [a, b, dx, dy] = nb[Math.floor(r() * nb.length)];
      if (dx === 1) walls.delete(`v${x + 1},${y}`); if (dx === -1) walls.delete(`v${x},${y}`);
      if (dy === 1) walls.delete(`h${x},${y + 1}`); if (dy === -1) walls.delete(`h${x},${y}`);
      seen[b][a] = true; stack.push([a, b]);
    }
    let d = '';
    for (const w of walls) { const [x, y] = w.slice(1).split(',').map(Number); if ((w[0] === 'h' && y === 0 && x === 0) || (w[0] === 'v' && x === 0 && y === 0)) continue; d += w[0] === 'h' ? `M${ox + x * C},${oy + y * C} h${C} ` : `M${ox + x * C},${oy + y * C} v${C} `; }
    d += `M${ox},${oy + N * C} h${(N - 1) * C} M${ox + N * C},${oy} v${N * C - C}`;
    let spikes = '';
    for (let i = 0; i < 8; i++) { const x = ox + Math.floor(r() * N) * C + C / 2, y = oy + Math.floor(r() * N) * C + C / 2; spikes += `<path d="M${x - 6},${y + 5} l3,-9 l3,9 l3,-9 l3,9" stroke="#ff4d4d" stroke-width="1.5" fill="none"/>`; }
    const body = `
      <g transform="translate(200,250) scale(1,0.62) rotate(45) translate(-200,-244)">
        <rect x="${ox - 8}" y="${oy - 8}" width="${N * C + 16}" height="${N * C + 16}" fill="#2a1a0d"/>
        <path d="${d}" stroke="#000" stroke-opacity=".45" stroke-width="9" fill="none" transform="translate(3,5)"/>
        <path d="${d}" stroke="#c98a4b" stroke-width="7" stroke-linecap="square" fill="none"/>
        ${spikes}
        <circle cx="${ox + C / 2}" cy="${oy + C / 2}" r="6" fill="#7dfc9a"/><circle cx="${ox + N * C - C / 2}" cy="${oy + N * C - C / 2}" r="9" fill="#ff9f1c"/>
      </g>
      <circle cx="${200}" cy="${250 + 0.62 * (N * C / 2) * 1.2}" r="60" fill="url(#orb)" opacity=".5"/>`;
    return { pal, body };
  },
  390(r) { // stormy tower
    const pal = { sky1: '#0c0718', sky2: '#3d2a66', glow: '#c9b6ff' };
    let bats = '';
    for (let i = 0; i < 7; i++) { const x = 60 + r() * 280, y = 60 + r() * 140, s = 0.6 + r() * 0.6; bats += `<path transform="translate(${f(x)},${f(y)}) scale(${f(s)})" d="M0,0 Q-8,-8 -18,-2 Q-12,0 -10,6 Q-5,1 0,6 Q5,1 10,6 Q12,0 18,-2 Q8,-8 0,0 Z" fill="#05030a"/>`; }
    const body = `
      ${stars(r, 20)}
      <ellipse cx="200" cy="70" rx="260" ry="60" fill="#241a3d"/>
      <path d="M90,40 L70,120 L88,118 L60,210" stroke="#efe6ff" stroke-width="3" fill="none"/><path d="M340,60 L325,110 L338,108 L318,170" stroke="#efe6ff" stroke-width="2" fill="none"/>
      ${ridge(r, 420, 30, '#140d26', { sharp: true })}
      <path d="M150,440 L170,170 L230,170 L250,440 Z" fill="#0a0614"/>
      <path d="M158,170 L200,100 L242,170 Z" fill="#0a0614"/><rect x="196" y="70" width="3" height="32" fill="#0a0614"/>
      ${[[178, 160], [205, 165], [232, 160]].map(([x, y]) => `<rect x="${x - 7}" y="${y}" width="14" height="14" fill="#0a0614"/>`).join('')}
      ${[220, 280, 340, 400].map((y, i) => `<rect x="${190 + (i % 2) * 14}" y="${y}" width="10" height="16" rx="5" fill="#ffcf6b" opacity=".9"/>`).join('')}
      <circle cx="200" cy="240" r="60" fill="url(#orb)" opacity=".35"/>
      ${bats}
      ${person(120, 480, 1.3, '#05030a')}<line x1="128" y1="440" x2="140" y2="404" stroke="#c9b6ff" stroke-width="3"/>`;
    return { pal, body };
  },
  392(r) { // honeycomb + bee
    const pal = { sky1: '#1f1300', sky2: '#6b4300', glow: '#ffc300' };
    let hex = '';
    const hs = 26, hw = hs * Math.sqrt(3);
    for (let row = 0; row < 14; row++) for (let col = 0; col < 9; col++) {
      const cx = col * hw + (row % 2) * hw / 2 - 10, cy = row * hs * 1.5 + 10;
      const pts = Array.from({ length: 6 }, (_, k) => { const a = Math.PI / 6 + k * Math.PI / 3; return `${f(cx + Math.cos(a) * (hs - 2))},${f(cy + Math.sin(a) * (hs - 2))}`; }).join(' ');
      const fill = r() < 0.4 ? '#ffb703' : r() < 0.5 ? '#e09400' : '#2b1a00';
      hex += `<polygon points="${pts}" fill="${fill}" opacity="${f(0.45 + r() * 0.5)}" stroke="#1f1300" stroke-width="3"/>`;
    }
    const body = `
      ${hex}
      <circle cx="200" cy="240" r="170" fill="#1f1300" opacity=".55"/>
      <circle cx="200" cy="240" r="150" fill="url(#orb)" opacity=".5"/>
      <g transform="translate(200,240) rotate(-15) scale(2.2)">
        <ellipse cx="-14" cy="-22" rx="16" ry="24" fill="#e8f6ff" opacity=".75" transform="rotate(-25 -14 -22)"/>
        <ellipse cx="14" cy="-22" rx="16" ry="24" fill="#e8f6ff" opacity=".75" transform="rotate(25 14 -22)"/>
        <ellipse cx="0" cy="8" rx="20" ry="30" fill="#ffc300"/>
        <rect x="-20" y="0" width="40" height="7" fill="#1f1300"/><rect x="-18" y="14" width="36" height="7" fill="#1f1300"/><rect x="-12" y="28" width="24" height="5" fill="#1f1300"/>
        <circle cx="0" cy="-26" r="13" fill="#1f1300"/><circle cx="-5" cy="-29" r="3" fill="#fff"/><circle cx="5" cy="-29" r="3" fill="#fff"/>
        <path d="M-5,-38 Q-10,-50 -16,-50 M5,-38 Q10,-50 16,-50" stroke="#1f1300" stroke-width="2" fill="none"/>
      </g>
      ${[[90, 430], [310, 420], [260, 470]].map(([x, y]) => `<path d="M${x},${y - 18} Q${x + 10},${y} ${x},${y + 4} Q${x - 10},${y} ${x},${y - 18} Z" fill="#ffb703"/>`).join('')}`;
    return { pal, body };
  },
  401(r) { // radio tower over small town
    const pal = { sky1: '#08051a', sky2: '#6e1f3a', glow: '#ff3355' };
    let lattice = '';
    for (let i = 0; i < 10; i++) { const y1 = 110 + i * 28, y2 = y1 + 28, w1 = 6 + i * 4.2, w2 = 6 + (i + 1) * 4.2; lattice += `<path d="M${f(200 - w1)},${y1} L${f(200 + w2)},${y2} M${f(200 + w1)},${y1} L${f(200 - w2)},${y2} M${f(200 - w2)},${y2} L${f(200 + w2)},${y2}" stroke="#14091f" stroke-width="2.5"/>`; }
    let waves = '';
    for (let i = 1; i <= 4; i++) waves += `<path d="M${200 - i * 34},${100 - i * 6} A${i * 40},${i * 40} 0 0 1 ${200 + i * 34},${100 - i * 6}" fill="none" stroke="#ff3355" stroke-width="2" opacity="${f(0.9 - i * 0.18)}"/>`;
    let houses = '';
    for (let i = 0; i < 8; i++) { const x = i * 52 - 10 + r() * 10, w = 36 + r() * 10, h = 24 + r() * 16; houses += `<rect x="${f(x)}" y="${f(440 - h)}" width="${f(w)}" height="${f(h)}" fill="#0c0618"/><polygon points="${f(x - 4)},${f(440 - h)} ${f(x + w / 2)},${f(440 - h - 18)} ${f(x + w + 4)},${f(440 - h)}" fill="#0c0618"/>${r() < 0.6 ? `<rect x="${f(x + w / 2 - 5)}" y="${f(440 - h + 8)}" width="10" height="9" fill="#ffd27a"/>` : ''}`; }
    const body = `
      ${stars(r, 60)}
      ${glowOrb(80, 80, 16, '#ffe3e6')}
      ${waves}
      <circle cx="200" cy="100" r="7" fill="#ff3355"/><circle cx="200" cy="100" r="30" fill="url(#orb)" opacity=".8"/>
      <path d="M194,110 L206,110 L248,390 L152,390 Z" fill="none"/>${lattice}
      <path d="M196,104 L158,390 M204,104 L242,390" stroke="#14091f" stroke-width="5"/>
      ${trees(r, 420, 14, '#0f0820', 90)}
      ${houses}
      <rect x="0" y="440" width="${W}" height="60" fill="#05020b"/>`;
    return { pal, body };
  },
  404(r) { // lakeside house with one lit window, reflection
    const pal = { sky1: '#03131a', sky2: '#24525c', glow: '#ffd98a' };
    const house = `<g fill="#041016"><rect x="130" y="210" width="150" height="90"/><polygon points="120,212 205,150 290,212"/><rect x="240" y="160" width="16" height="36"/><rect x="150" y="240" width="20" height="24" fill="#0b2a33"/><rect x="186" y="240" width="20" height="24" fill="#0b2a33"/><rect x="226" y="240" width="20" height="24" fill="#ffd98a"/><rect x="196" y="186" width="18" height="18" fill="#0b2a33"/></g>`;
    const body = `
      ${stars(r, 30, '#cfe9ef', 200)}
      ${glowOrb(90, 90, 24, '#e6f7fa')}
      ${trees(r, 300, 12, '#062027', 110)}
      ${house}
      <circle cx="236" cy="252" r="40" fill="url(#orb)" opacity=".6"/>
      <rect x="0" y="300" width="${W}" height="200" fill="#04161d"/>
      <g transform="translate(0,600) scale(1,-1)" opacity=".28">${house}</g>
      ${Array.from({ length: 10 }, (_, i) => `<line x1="${f(r() * 300)}" y1="${310 + i * 18}" x2="${f(60 + r() * 340)}" y2="${310 + i * 18}" stroke="#9fd6e0" stroke-width="1" opacity=".25"/>`).join('')}
      <rect x="0" y="292" width="${W}" height="22" fill="#cfe9ef" opacity=".08"/>
      <path d="M40,330 L90,326 L84,334 Z" fill="#041016"/>`;
    return { pal, body };
  },
  410(r) { // ruined coast, seaplane, crowd
    const pal = { sky1: '#1b1a10', sky2: '#c8692a', glow: '#ffb169' };
    let horde = '';
    for (let i = 0; i < 26; i++) horde += person(f(20 + r() * 360), f(470 + r() * 25), f(0.45 + r() * 0.3), '#1a0f07');
    const body = `
      ${glowOrb(110, 210, 46, '#ffd49a', 2)}
      ${[60, 160, 280, 340].map(x => `<circle cx="${x}" cy="${120 + r() * 60}" r="${30 + r() * 30}" fill="#3a2a1a" opacity=".35"/>`).join('')}
      ${skyline(r, 380, '#3b2516', { minH: 70, maxH: 200, broken: true })}
      <rect x="0" y="380" width="${W}" height="60" fill="#2b4a55"/>
      ${Array.from({ length: 6 }, (_, i) => `<line x1="${f(r() * 380)}" y1="${390 + i * 8}" x2="${f(20 + r() * 380)}" y2="${390 + i * 8}" stroke="#ffb169" opacity=".3"/>`).join('')}
      <g transform="translate(250,150) rotate(-8)" fill="#120a04"><rect x="-50" y="-6" width="100" height="12" rx="6"/><rect x="-14" y="-30" width="10" height="60" rx="3"/><path d="M40,-6 L56,-22 L58,-4 Z"/><rect x="-40" y="10" width="30" height="4"/><rect x="10" y="10" width="30" height="4"/></g>
      <rect x="0" y="440" width="${W}" height="60" fill="#24160a"/>
      ${horde}
      ${person(320, 446, 1.3, '#05030a')}<path d="M336,446 l10,-10 l6,0 l4,6 l-2,6 l-14,0 Z" fill="#05030a"/>`;
    return { pal, body };
  },
  421(r) { // carnival ferris wheel
    const pal = { sky1: '#0e0418', sky2: '#5a1a4a', glow: '#ff3d7f' };
    let wheel = '';
    const cx = 230, cy = 230, R = 120;
    for (let i = 0; i < 12; i++) { const a = i * 30 * Math.PI / 180, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R; wheel += `<line x1="${cx}" y1="${cy}" x2="${f(x)}" y2="${f(y)}" stroke="#2a0f33" stroke-width="3"/><rect x="${f(x - 9)}" y="${f(y)}" width="18" height="14" rx="3" fill="#2a0f33"/><circle cx="${f(x)}" cy="${f(y)}" r="3.5" fill="${i % 2 ? '#ffd166' : '#ff3d7f'}"/>`; }
    let bulbs = '';
    for (let i = 0; i <= 14; i++) { const x = i * 30, y = 330 + Math.sin(i / 14 * Math.PI) * 30; bulbs += `<circle cx="${x}" cy="${f(y)}" r="3.5" fill="${i % 3 ? '#ffd166' : '#7af5ff'}"/>`; }
    const body = `
      ${stars(r, 50)}
      ${glowOrb(80, 90, 30, '#fff0f6')}
      <circle cx="${cx}" cy="${cy}" r="${R + 30}" fill="url(#orb)" opacity=".35"/>
      <circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#2a0f33" stroke-width="6"/>
      ${wheel}
      <path d="M${cx},${cy} L${cx - 70},440 M${cx},${cy} L${cx + 70},440" stroke="#2a0f33" stroke-width="7"/>
      <path d="M0,330 Q200,390 400,330" stroke="#2a0f33" stroke-width="1.5" fill="none"/>${bulbs}
      <g transform="translate(90,440)"><path d="M-80,0 L-60,-90 L0,-120 L60,-90 L80,0 Z" fill="#2a0f33"/>${[-60, -30, 0, 30, 60].map((x, i) => `<path d="M${x / 1.5},-115 L${x},0 L${x + 14},0 L${x / 1.5 + 6},-112 Z" fill="${i % 2 ? '#b5174a' : '#2a0f33'}"/>`).join('')}<path d="M0,-120 L0,-140 L18,-134 L0,-128" fill="#ff3d7f"/></g>
      <rect x="0" y="440" width="${W}" height="60" fill="#07020c"/>`;
    return { pal, body };
  },
};

function svgFor(id, vb = `0 0 ${W} ${H}`, w = W, h = H) {
  const r = rng(Number(id) * 7919);
  const { pal, body } = S[id](r);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${pal.sky1}"/><stop offset="1" stop-color="${pal.sky2}"/></linearGradient>
    <radialGradient id="orb"><stop offset="0" stop-color="${pal.glow}" stop-opacity=".9"/><stop offset="1" stop-color="${pal.glow}" stop-opacity="0"/></radialGradient>
    <radialGradient id="vig" cx=".5" cy=".45" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
  </defs>
  <rect x="-50" y="-50" width="${W + 100}" height="${H + 100}" fill="url(#sky)"/>
  ${body}
  <rect x="-50" y="-50" width="${W + 100}" height="${H + 100}" fill="url(#vig)"/>
</svg>`;
}

const args = process.argv.slice(2);
const keepSvg = args.includes('--svg');
const ids = args.filter(a => /^\d+$/.test(a)).map(Number);
const todo = ids.length ? ids : Object.keys(S).map(Number);
await fs.mkdir(OUT, { recursive: true });
for (const id of todo) {
  if (!S[id]) { console.log('no scene for', id); continue; }
  // Painted posters supplied by hand: never overwrite them (pass --force to redraw anyway)
  if (PAINTED.includes(id) && !args.includes('--force')) { console.log('painted, kept', id); continue; }
  const poster = Buffer.from(svgFor(id, `0 0 ${W} ${H}`, 640, 800));
  await sharp(poster, { density: 144 }).resize({ width: 640 }).webp({ quality: 78, effort: 6 }).toFile(path.join(OUT, `mb-${id}.webp`));
  if (keepSvg) await fs.writeFile(path.join(ROOT, 'tools', `cover-${id}.svg`), svgFor(id));
  await sharp(path.join(OUT, `mb-${id}.webp`)).resize(240, 300).webp({ quality: 75, effort: 6 }).toFile(path.join(OUT, `mb-${id}-sm.webp`));
  console.log('cover', id);
}
