// Local, small copies of the CMS posters for the story games that keep their CMS title
// (the renamed ones already have painted covers, see movie-titles.js).
// The CMS serves 500-1500px PNGs of 170-870 KB each; this saves, per game:
//   metaplay/h5/story-covers/mb-<id>.webp     640px wide  (detail page, Home hero)
//   metaplay/h5/story-covers/mb-<id>-sm.webp  240px wide  (cards)
// and writes the list of ids into the LOCAL line of metaplay/h5/movie-titles.js.
//
//   node tools/cache-cms-covers.mjs        (needs sharp: npm i --no-save sharp)
// Re-run it when the CMS adds story games. A game without a local copy keeps the CMS image.
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const CMS = 'https://demo-cms.metaplay.id';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const OUT = path.join(ROOT, 'metaplay/h5/story-covers');

const titles = await fs.readFile(path.join(ROOT, 'metaplay/h5/movie-titles.js'), 'utf8');
const renamed = new Set([...titles.matchAll(/^\s{4}(\d+): \[/gm)].map(m => Number(m[1])));

const cat = await (await fetch(CMS + '/api/allNewCategory')).json();
const ids = [];
for (const g of cat.data.games) {
  if (renamed.has(g.id)) continue;
  const big = path.join(OUT, `mb-${g.id}.webp`), small = path.join(OUT, `mb-${g.id}-sm.webp`);
  try { await fs.access(big); await fs.access(small); ids.push(g.id); continue; } catch {}
  const res = await fetch(`${CMS}/images/${g.image}`);
  if (!res.ok) { console.log('missing', g.id, res.status); continue; }
  const buf = Buffer.from(await res.arrayBuffer());
  await sharp(buf).resize({ width: 640, withoutEnlargement: true }).webp({ quality: 75, effort: 6 }).toFile(big);
  await sharp(buf).resize(240, 300, { fit: 'cover', position: 'top' }).webp({ quality: 75, effort: 6 }).toFile(small);
  ids.push(g.id);
  console.log('saved', g.id, g.name);
}
ids.sort((a, b) => a - b);
const tf = path.join(ROOT, 'metaplay/h5/movie-titles.js');
await fs.writeFile(tf, (await fs.readFile(tf, 'utf8')).replace(/const LOCAL = \[[^\]]*\];/,`const LOCAL = ${JSON.stringify(ids).replace(/,/g, ', ')};`));
console.log(ids.length, 'games with local covers');
