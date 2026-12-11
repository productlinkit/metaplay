// Generates the MetaPlay illustrated icon set (nav + game categories) into metaplay/h5/ill/.
// Style: flat 2D, solid brand colours, no extrusion, shadow or gloss.
// Run: node tools/make-illustrations.mjs
import fs from 'node:fs';
const OUT = new URL('../metaplay/h5/ill/', import.meta.url);
fs.mkdirSync(OUT, { recursive: true });

const C = {
  purple: ['#d38bff', '#8a2be2', '#4f1291'],
  magenta: ['#ff8ae6', '#ff2ed9', '#a1088a'],
  orange: ['#ffd27a', '#fb9110', '#a85300'],
  cyan: ['#b6f6ff', '#3fd0f5', '#0f6f9a'],
  yellow: ['#fff2a8', '#ffc60a', '#9a6a00'],
  red: ['#ffa38a', '#ff3d5e', '#9c0f2e'],
  green: ['#c4ffe6', '#2fe0a5', '#0b7a58'],
};
let n = 0;
// gradient fill for a colour family, returns [defs, url]
function grad(fam, dir = 'v') {
  const id = 'g' + (++n);
  const [a, b] = C[fam];
  const xy = dir === 'v' ? 'x1="0" y1="0" x2="0" y2="1"' : 'x1="0" y1="0" x2="1" y2="1"';
  return [`<linearGradient id="${id}" ${xy}><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`, `url(#${id})`];
}
const dark = fam => C[fam][2];
// a shape drawn twice: extrusion (offset, dark) + face (gradient)
function chunk(shape, fam, { extra = '' } = {}) {
  return shape.replace('/>', ` fill="${C[fam][1]}" ${extra}/>`);
}
const shine = () => '';
const shadow = () => '';
let defs = [];
function write(name, body) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><defs>${defs.join('')}</defs>${body}</svg>\n`;
  fs.writeFileSync(new URL(name + '.svg', OUT), svg);
  defs = [];
}

/* ---------- NAV ---------- */
write('nav-home', [
  shadow(),
  chunk('<rect x="14" y="29" width="36" height="25" rx="6"/>', 'orange'),
  chunk('<path d="M7 31.5 30 11a3 3 0 0 1 4 0l23 20.5c1.4 1.3.5 3.5-1.4 3.5H8.4c-1.9 0-2.8-2.2-1.4-3.5Z"/>', 'magenta'),
  chunk('<rect x="26.5" y="38" width="11" height="16" rx="4.5"/>', 'cyan', { dy: 0 }),
  `<circle cx="34.5" cy="46.5" r="1.3" fill="#0f6f9a"/>`,
  shine('M13 29 31 13.5c.8-.7 1.6-.2 1 .6L17 28.5c-1 .9-4.6 1.7-4 .5Z'),
].join(''));

write('nav-games', [
  shadow(),
  chunk('<path d="M14 21h36c5 0 7.6 3 8.4 7.4l2.2 13.4c1 6.4-6.6 10.6-11.4 6.1L44 43H20l-5.2 4.9C10 52.4 2.4 48.2 3.4 41.8l2.2-13.4C6.4 24 9 21 14 21Z"/>', 'purple'),
  `<rect x="13" y="30.5" width="13" height="5" rx="2" fill="#5ce4ff"/><rect x="17" y="26.5" width="5" height="13" rx="2" fill="#5ce4ff"/>`,
  `<circle cx="44" cy="29" r="3.6" fill="#fb9110"/><circle cx="50.5" cy="34.5" r="3.6" fill="#ff2ed9"/><circle cx="38" cy="35" r="2.6" fill="#ffe066"/>`,
  shine('M12 24h30c1.5 0 1.5 1.8 0 1.8H13c-2 0-3.2 2-3.6 3.3-.5 1.3-2 .6-1.5-.8C8.8 26 10 24 12 24Z'),
].join(''));

write('nav-reward', [
  shadow(),
  chunk('<rect x="12" y="31" width="40" height="23" rx="5"/>', 'orange'),
  chunk('<rect x="8" y="22" width="48" height="12" rx="4.5"/>', 'yellow', { dy: 2.5 }),
  chunk('<rect x="28" y="22" width="8" height="32" rx="2"/>', 'magenta', { dy: 0 }),
  chunk('<path d="M32 22c-3-9-13-13-15.5-7.2C14.6 19.5 22 22 32 22Z"/>', 'magenta', { dy: 2 }),
  chunk('<path d="M32 22c3-9 13-13 15.5-7.2C49.4 19.5 42 22 32 22Z"/>', 'magenta', { dy: 2 }),
  `<circle cx="32" cy="21.5" r="3.4" fill="#ff8ae6"/>`,
  shine('M11 24.5h14c1.2 0 1.2 1.6 0 1.6H12c-1 0-1.6.6-1.8 1.3-.3.9-1.5.6-1.3-.4.3-1.4 1-2.5 2.1-2.5Z'),
].join(''));

write('nav-profile', [
  shadow(),
  chunk('<path d="M9 55c0-11 9.5-17 23-17s23 6 23 17Z"/>', 'purple'),
  chunk('<circle cx="32" cy="23" r="12.5"/>', 'orange'),
  shine('M24 17c2-4 7-5.6 9.6-4.6 1 .4.5 1.5-.5 1.4-3.2-.3-5.8.8-7.5 3.7-.6 1-2.1.5-1.6-.5Z'),
  chunk('<path d="M49 39.5l2.1 4.3 4.7.7-3.4 3.3.8 4.7-4.2-2.2-4.2 2.2.8-4.7-3.4-3.3 4.7-.7Z"/>', 'cyan', { dy: 1.5 }),
].join(''));

/* ---------- CATEGORIES ---------- */
write('cat-all', [
  shadow(32, 59, 22),
  chunk('<rect x="7" y="7" width="23" height="23" rx="7"/>', 'magenta'),
  chunk('<rect x="34" y="7" width="23" height="23" rx="7"/>', 'cyan'),
  chunk('<rect x="7" y="33" width="23" height="23" rx="7"/>', 'orange'),
  chunk('<rect x="34" y="33" width="23" height="23" rx="7"/>', 'purple'),
  shine('M11 10h10c1 0 1 1.5 0 1.5h-9c-.6 0-1 .5-1 1v4c0 1-1.5 1-1.5 0v-4.5c0-1.2.8-2 1.5-2Z'),
  shine('M38 10h10c1 0 1 1.5 0 1.5h-9c-.6 0-1 .5-1 1v4c0 1-1.5 1-1.5 0v-4.5c0-1.2.8-2 1.5-2Z'),
].join(''));

write('cat-free', [
  shadow(),
  `<g transform="rotate(-12 32 32)">`,
  chunk('<path d="M10 17h44a3 3 0 0 1 3 3v7a5 5 0 0 0 0 10v7a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3v-7a5 5 0 0 0 0-10v-7a3 3 0 0 1 3-3Z"/>', 'green'),
  `<path d="M22 20v24" stroke="#0b7a58" stroke-width="2" stroke-dasharray="3 3" opacity=".6"/>`,
  chunk('<path d="M39 21.5l3 6.1 6.7 1-4.9 4.7 1.2 6.7-6-3.2-6 3.2 1.2-6.7-4.9-4.7 6.7-1Z"/>', 'yellow', { dy: 1.5 }),
  shine('M11 20h20c1 0 1 1.5 0 1.5H12c-.6 0-1 .5-1 1v3c0 1-1.5 1-1.5 0v-3.5c0-1.2.7-2 1.5-2Z'),
  `</g>`,
].join(''));

write('cat-movie', [
  shadow(),
  chunk('<rect x="9" y="27" width="46" height="28" rx="6"/>', 'purple'),
  `<g transform="rotate(-14 10 24)">`,
  chunk('<rect x="9" y="15" width="46" height="10" rx="3"/>', 'magenta', { dy: 2 }),
  `<path d="M16 15h6l-5 10h-6Zm12 0h6l-5 10h-6Zm12 0h6l-5 10h-6Z" fill="#fff" opacity=".85"/>`,
  `</g>`,
  `<path d="M28 34.5v13l11-6.5Z" fill="#ffd27a"/>`,
  shine('M13 30h24c1 0 1 1.5 0 1.5H14c-.6 0-1 .5-1 1v5c0 1-1.5 1-1.5 0v-5.5c0-1.2.7-2 1.5-2Z'),
].join(''));

write('cat-puzzle', [
  shadow(),
  chunk('<path d="M13 19h11.5c-1.8-2-2.4-3.6-2.4-5.2C22.1 9.6 26.6 7 31 7s8.9 2.6 8.9 6.8c0 1.6-.6 3.2-2.4 5.2H49a2 2 0 0 1 2 2v11.5c2-1.8 3.6-2.4 5.2-2.4 4.2 0 6.8 4.5 6.8 8.9s-2.6 8.9-6.8 8.9c-1.6 0-3.2-.6-5.2-2.4V54a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2V21a2 2 0 0 1 2-2Z"/>', 'purple', { extra: '' }),
  shine('M15 22h8c1 0 1 1.5 0 1.5h-7c-.6 0-1 .5-1 1v9c0 1-1.5 1-1.5 0v-9.5c0-1.2.7-2 1.5-2Z'),
  `<circle cx="27" cy="13" r="2" fill="#fff" opacity=".45"/>`,
].join(''));

write('cat-arcade', [
  shadow(),
  chunk('<rect x="8" y="40" width="48" height="15" rx="7"/>', 'cyan'),
  `<rect x="29" y="20" width="6" height="25" rx="3" fill="#c9bfe0"/><rect x="29" y="20" width="2.5" height="25" rx="1.2" fill="#fff" opacity=".5"/>`,
  chunk('<circle cx="32" cy="18" r="11"/>', 'red', { dy: 2.5 }),
  `<circle cx="47" cy="47" r="3.3" fill="#fb9110"/><circle cx="17" cy="47" r="3.3" fill="#ff2ed9"/>`,
  shine('M25 13.5c1.6-3 5-4.4 7.5-3.8 1 .2.8 1.5-.2 1.5-2.4 0-4.6 1.2-5.7 3.2-.5.9-2 .1-1.6-.9Z'),
].join(''));

write('cat-action', [
  shadow(),
  chunk('<path d="M37 5 13 36.5c-.8 1 0 2.5 1.2 2.5H29l-4.6 18.4c-.3 1.3 1.3 2 2.1 1L51 26.5c.8-1 0-2.5-1.2-2.5H35l4.6-17.9c.3-1.3-1.4-2-2.2-1Z"/>', 'yellow'),
  shine('M35.5 9.5 17.5 33.5c-.6.8.5 1.6 1.2.9L35.8 12c.5-.8-.1-3.1-.3-2.5Z'),
].join(''));

write('cat-sports', [
  shadow(),
  chunk('<circle cx="32" cy="31" r="23"/>', 'orange', { dir: 'd' }),
  `<g fill="none" stroke="#8a3a00" stroke-width="2.6" stroke-linecap="round" opacity=".85">
     <path d="M9 31h46"/><path d="M32 8v46"/>
     <path d="M16 13.5c6 4.6 9 10.4 9 17.5s-3 12.9-9 17.5"/><path d="M48 13.5c-6 4.6-9 10.4-9 17.5s3 12.9 9 17.5"/></g>`,
  shine('M17 18c3.4-5 9.4-7.6 14.4-7.2 1.3.1 1.2 1.8-.1 1.9-5 .3-9.4 2.8-12.1 6.6-.8 1.1-2.9.1-2.2-1.3Z'),
].join(''));

write('cat-racing', [
  `<defs><pattern id="chk" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#fff"/><rect width="5" height="5" fill="#2a1450"/><rect x="5" y="5" width="5" height="5" fill="#2a1450"/></pattern></defs>`,
  shadow(26, 59, 14),
  `<rect x="11" y="7" width="5" height="51" rx="2.5" fill="#c9bfe0"/><rect x="11" y="7" width="2" height="51" rx="1" fill="#fff" opacity=".6"/>`,
  `<path d="M16 12c7-4 13 3 21-1s13 1 20-2v24c-7 3-12-2-20 2s-14-3-21 1Z" fill="url(#chk)"/>`,
  `<path d="M16 12c7-4 13 3 21-1s13 1 20-2v24c-7 3-12-2-20 2s-14-3-21 1Z" fill="#b51bf9" opacity=".25"/>`,
  `<circle cx="13.5" cy="7" r="4" fill="#fb9110"/>`,
].join(''));

write('cat-strategy', [
  shadow(),
  chunk('<rect x="12" y="47" width="40" height="9" rx="4"/>', 'purple', { dy: 2 }),
  chunk('<path d="M14 9h7v6h5V9h12v6h5V9h7v12l-6 5 2 21H18l2-21-6-5Z"/>', 'yellow'),
  `<rect x="29" y="31" width="6" height="9" rx="3" fill="#9a6a00" opacity=".55"/>`,
  shine('M16 12h3v8l5 4-1.6 18c-.1 1-1.6 1-1.5-.1l1.4-16.8-5-4.1c-.3-.3-.3-9 -.3-9Z'),
].join(''));

write('cat-casual', [
  shadow(),
  `<g transform="rotate(-10 32 32)">`,
  chunk('<rect x="11" y="10" width="42" height="42" rx="11"/>', 'magenta'),
  `<g fill="#fff"><circle cx="22" cy="21" r="4"/><circle cx="42" cy="21" r="4"/><circle cx="32" cy="31" r="4"/><circle cx="22" cy="41" r="4"/><circle cx="42" cy="41" r="4"/></g>`,
  shine('M16 13h16c1 0 1 1.5 0 1.5H17c-1 0-1.5.8-1.5 1.6v7c0 1-1.5 1-1.5 0v-7.3c0-1.7 1-2.8 2-2.8Z'),
  `</g>`,
].join(''));

const pawn = (x, fam) => [
  chunk(`<path d="M${x - 11} 54c0-3 1.5-5 4-6l2.5-13h9l2.5 13c2.5 1 4 3 4 6Z"/>`, fam),
  chunk(`<circle cx="${x}" cy="24" r="9"/>`, fam),
  shine(`M${x - 5} 20c1.4-2.6 4.2-3.6 6.4-3 .9.3.6 1.4-.3 1.4-2 0-3.6.8-4.6 2.3-.5.8-1.9.2-1.5-.7Z`),
].join('');
write('cat-pvp', [shadow(32, 59, 24), pawn(22, 'cyan'), pawn(42, 'magenta')].join(''));

console.log('icons:', fs.readdirSync(OUT).join(' '));
