// Mirror demo.metaplay.id portal pages + assets into OUT, rewriting portal URLs to root-relative.
// WARNING: home, games, register and login in this project were customised (HTML5 games, Movie Based Games folder).
// Run this into an EMPTY folder and merge by hand; do not run it over C:/Users/Haifa/metaplay-clone.
import fs from 'node:fs/promises';
import path from 'node:path';

const OUT = process.argv[2];
const SITE = 'https://demo.metaplay.id';
const CMS = 'https://demo-cms.metaplay.id';
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130 Safari/537.36' };

const done = new Set();
const log = (...a) => console.log(...a);

function localPath(u) {
  const url = new URL(u);
  let p = decodeURIComponent(url.pathname);
  if (url.host === 'code.jquery.com' || url.host === 'cdnjs.cloudflare.com') p = '/vendor/' + path.posix.basename(p);
  return p;
}

async function get(u) {
  const r = await fetch(u, { headers: UA, redirect: 'follow' });
  return r;
}

async function save(rel, buf) {
  const f = path.join(OUT, rel);
  await fs.mkdir(path.dirname(f), { recursive: true });
  await fs.writeFile(f, buf);
}

async function asset(u) {
  u = u.split('#')[0];
  const key = u.split('?')[0];
  if (done.has(key)) return;
  done.add(key);
  const r = await get(u).catch(() => null);
  if (!r || !r.ok) { log('  ! asset', r && r.status, u); return; }
  const buf = Buffer.from(await r.arrayBuffer());
  const rel = localPath(key);
  if (/\.css$/i.test(key)) {
    let css = buf.toString('utf8');
    const refs = [...css.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)].map(m => m[1]).filter(x => !x.startsWith('data:'));
    for (const ref of refs) await asset(new URL(ref, key).href);
    css = css.replaceAll(SITE, '');
    await save(rel, css);
  } else if (/\.js$/i.test(key) && key.startsWith(SITE)) {
    await save(rel, buf.toString('utf8').replaceAll(SITE, ''));
  } else {
    await save(rel, buf);
  }
  log('  + ' + rel);
}

const TRACKERS = [
  /<script>\s*\(function\(m, a, z, e\)[\s\S]*?<\/script>/,           // maze
  /<!-- Google tag \(gtag\.js\) -->[\s\S]*?<\/script>\s*<script>[\s\S]*?<\/script>/,
  /<!-- Hotjar Tracking Code[\s\S]*?<\/script>/,
  /<script>\s*\/\/ Register Service Worker[\s\S]*?<\/script>/,
];

async function page(route) {
  const r = await get(SITE + route);
  if (!r.ok) { log('! page', r.status, route); return null; }
  let html = await r.text();
  // assets referenced from the portal + CDNs
  const urls = new Set();
  for (const m of html.matchAll(/(?:src|href)="(https:\/\/(?:demo\.metaplay\.id|code\.jquery\.com|cdnjs\.cloudflare\.com)\/[^"$`{]+)"/g)) urls.add(m[1]);
  for (const m of html.matchAll(/['"`](https:\/\/demo\.metaplay\.id\/metaplay\/[^'"`$]+\.(?:json|webp|png|jpg|jpeg|svg|gif|mp3|mp4))['"`]/g)) urls.add(m[1]);
  for (const u of urls) {
    const pathOnly = new URL(u).pathname;
    if (/\.(css|js|json|webp|png|jpe?g|svg|gif|ico|woff2?|ttf|eot|mp3|mp4)$/i.test(pathOnly)) await asset(u);
  }
  for (const t of TRACKERS) html = html.replace(t, '');
  // CDN scripts -> local vendor copies (drop SRI since files are local)
  html = html.replace(/<script src="https:\/\/(?:code\.jquery\.com|cdnjs\.cloudflare\.com)\/[^"]*\/([^"\/]+)"([^>]*)>/g, (_, f, rest) =>
    `<script src="/vendor/${f}"${rest.replace(/\s*integrity="[^"]*"/, '').replace(/\s*crossorigin="[^"]*"/, '').replace(/\s*referrerpolicy="[^"]*"/, '')}>`);
  html = html.replaceAll(SITE, '');
  html = html.replace(/<meta name="csrf-token"[^>]*>\s*/, '');
  const rel = route === '/' ? '/index.html' : route.replace(/\/$/, '') + '/index.html';
  await save(rel, html);
  log('PAGE ' + route);
  return html;
}

const routes = ['/', '/home', '/games', '/register', '/login'];
for (const r of routes) await page(r);

// game detail pages for every game in the CMS
const cat = await (await get(CMS + '/api/allNewCategory')).json();
const ids = new Set();
(cat.data?.games || []).forEach(g => ids.add(String(g.id)));
const latest = await (await get(CMS + '/api/latestGame')).json();
latest.data.latestGame.forEach(g => ids.add(String(g.id)));
log('game ids:', [...ids].join(','));
for (const id of ids) await page('/games/detail/' + id);

for (const extra of ['/manifest.json']) await asset(SITE + extra).catch(() => {});
log('DONE', done.size, 'assets');
