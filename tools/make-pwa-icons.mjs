// PWA icons for manifest.json, redrawn from the MetaPlay VR-headset mark (metaplay/img/favicon-package/apple-touch-icon.png,
// which is only 180px). Writes metaplay/img/pwa/: icon-192/512 (any), maskable-192/512 (safe zone), and 96px shortcut icons
// made from the illustrated nav icons in metaplay/h5/ill.
//   node tools/make-pwa-icons.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const OUT = path.join(ROOT, 'metaplay/img/pwa');
await fs.mkdir(OUT, { recursive: true });

// scale = size of the headset relative to the canvas (maskable keeps it inside the 80% safe zone)
const mark = (scale, radius) => {
  let grid = '';
  for (let i = 16; i < 512; i += 32) grid += `<path d="M${i} 0V512M0 ${i}H512" stroke="#ffffff" stroke-opacity=".04" stroke-width="1"/>`;
  const s = scale, o = 256 - 256 * s;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    <rect width="512" height="512" rx="${radius}" fill="#0e1630"/>${grid}
    <g transform="translate(${o} ${o}) scale(${s})" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M96 150h320a40 40 0 0 1 40 40v120a40 40 0 0 1-40 40h-84l-34-44a28 28 0 0 0-44 0l-34 44H96a40 40 0 0 1-40-40V190a40 40 0 0 1 40-40z" stroke="#ffffff" stroke-width="30"/>
      <circle cx="176" cy="248" r="36" stroke="#ff8a1f" stroke-width="26"/>
      <circle cx="336" cy="248" r="36" stroke="#ff8a1f" stroke-width="26"/>
    </g></svg>`;
};
for (const [name, scale, radius] of [['icon', 0.92, 96], ['maskable', 0.66, 0]]) {
  const buf = Buffer.from(mark(scale, radius));
  for (const size of [192, 512]) await sharp(buf).resize(size, size).png().toFile(path.join(OUT, `${name}-${size}.png`));
}
for (const n of ['games', 'reward', 'profile', 'home']) {
  const svg = await fs.readFile(path.join(ROOT, 'metaplay/h5/ill', `nav-${n}.svg`));
  const inner = await sharp(svg, { density: 300 }).resize(68, 68, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  await sharp({ create: { width: 96, height: 96, channels: 4, background: '#0e1630' } }).composite([{ input: inner, gravity: 'center' }]).png().toFile(path.join(OUT, `shortcut-${n}.png`));
}
console.log('pwa icons written to', OUT);
