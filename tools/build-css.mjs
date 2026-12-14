// Build the site CSS: every page loads two files.
//   metaplay/css/base.min.css        Bootstrap + icons + Swiper + portal base styles, purged against the whole site
//   metaplay/css/<group>.min.css     the page group's own styles (theme last, as before), purged against that group
// Source files stay as they are; edit them, then run:  npm i && node tools/build-css.mjs
// Order inside each bundle is the order the pages used to load the files in, so the cascade is unchanged.
import fs from 'node:fs';
import path from 'node:path';
import { PurgeCSS } from 'purgecss';
import { minify } from 'csso';

const read = f => fs.readFileSync(f, 'utf8');
const exists = f => fs.existsSync(f);
const SRC = {
  bootstrap: 'metaplay/css/bootstrap.min.css',
  icons: 'metaplay/uicons/css/uicons-rr-subset.css',
  swiper: 'metaplay/css/swiper-bundle.min.css',
  style: 'metaplay/css/style.min.css',
  onboard: 'metaplay/h5/onboard.css',
  h5: 'metaplay/h5/h5.css',
  theme: 'metaplay/h5/theme.css',
  account: 'metaplay/h5/account.css',
  auth: 'metaplay/h5/auth.css',
  movie: 'metaplay/h5/movie.css',
};

const htmlIn = dir => fs.readdirSync(dir, { recursive: true }).filter(f => f.endsWith('.html')).map(f => path.join(dir, f));
const detail = htmlIn('games/movie-based/detail');
// Scripts whose templates add classes at runtime
const JS = ['metaplay/h5/portal.js', 'metaplay/h5/account.js', 'metaplay/h5/catalog.js', 'metaplay/h5/demo-auth.js',
  'metaplay/js/main.js'];

const GROUPS = {
  onboard: { css: ['onboard', 'h5', 'theme', 'account', 'auth'], pages: ['index.html'] },
  portal: { css: ['h5', 'theme', 'movie'], pages: ['home/index.html', 'games/index.html', 'games/movie-based/index.html', 'games/play/index.html', ...detail] },
  account: { css: ['h5', 'theme', 'account'], pages: ['reward/index.html', 'profile/index.html'] },
  auth: { css: ['h5', 'theme', 'account', 'auth'], pages: ['login/index.html', 'register/index.html', 'otp/index.html', 'register/success/index.html'] },
};
const ALL_PAGES = [...new Set(Object.values(GROUPS).flatMap(g => g.pages))];

// Classes only ever added by libraries or state, never written out in our HTML/JS
const SAFELIST = {
  // Bootstrap's JS is only used for the modal on story game pages.
  // Swiper: core, pagination, autoplay and free mode only (no effects, navigation, scrollbar, zoom, grid or virtual).
  standard: ['show', 'fade', 'showing', 'hiding', 'collapsing', 'light', 'active', 'disabled', 'at-end', 'bump', 'bad', 'on', 'swiper',
    /^swiper-(slide|wrapper|initialized|horizontal|backface-hidden|pagination|watch-progress|free-mode|centered|android|ios|pointer-events|lock|notification|button-lock)/,
    /^modal/,
    // Icon classes are often built in JS (fi('film') -> fi-rr-film); the icon font is already cut to the used set
    /^fi-rr-/],
};

async function bundle(name, parts, content) {
  const css = parts.map(p => `/* ${SRC[p]} */\n` + read(SRC[p])).join('\n')
    // Anta / Inter are never shown: theme.css sets Outfit on every element
    .replace(/@import url\(https:\/\/fonts\.googleapis\.com[^)]*\);?/g, '');
  const [res] = await new PurgeCSS().purge({
    content: content.map(f => ({ raw: read(f), extension: path.extname(f).slice(1) })),
    css: [{ raw: css }],
    safelist: SAFELIST,
    keyframes: false, fontFace: false, variables: false,
  });
  const out = minify(res.css, { restructure: false }).css;
  const file = `metaplay/css/${name}.min.css`;
  fs.writeFileSync(file, out + '\n');
  console.log(`${file}: ${(css.length / 1024).toFixed(0)} KB -> ${(out.length / 1024).toFixed(1)} KB`);
}

const jsFiles = JS.filter(exists);
await bundle('base', ['bootstrap', 'icons', 'swiper', 'style'], [...ALL_PAGES, ...jsFiles]);
for (const [name, g] of Object.entries(GROUPS)) await bundle(name, g.css, [...g.pages, ...jsFiles]);

// mode.js has to run before the first paint (dark / day colours), so it is inlined into every page.
// Pages mark the spot with <script data-inline="mode.js"></script>; this fills it from metaplay/h5/mode.js.
const mode = read('metaplay/h5/mode.js').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\n\s*/g, '\n').trim();
let inlined = 0;
for (const p of [...ALL_PAGES]) {
  // Keep each page's own line endings (some are CRLF) so only real changes show up in git
  const s = read(p), nl = s.includes('\r\n') ? '\r\n' : '\n';
  const t = s.replace(/<script data-inline="mode\.js">[\s\S]*?<\/script>/, `<script data-inline="mode.js">${nl}${mode.replace(/\n/g, nl)}${nl}</script>`);
  // Only write when the script really changed, not just its line endings
  if (t.replace(/\r/g, '') !== s.replace(/\r/g, '')) { fs.writeFileSync(p, t); inlined++; }
}
console.log(`mode.js inlined into ${inlined} pages`);
