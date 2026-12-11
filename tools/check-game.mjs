// Smoke-test a page in headless Chrome: collects JS errors, optionally clicks PLAY,
// sends input, and saves screenshots.
// Usage: node tools/check-game.mjs <url> <outPrefix> [--play] [--sub] [--keys=ArrowLeft,ArrowUp,...] [--taps=x,y;x,y] [--wait=ms] [--w=420 --h=860]
// Coordinates for --taps are CSS px in the viewport. Needs the clone server on :8080.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [url, outPrefix, ...rest] = process.argv.slice(2);
const opt = Object.fromEntries(rest.map(a => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
const W = Number(opt.w || 420), H = Number(opt.h || 860);
const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(f => fs.existsSync(f));
const port = 9300 + Math.floor(Math.random() * 500);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'mpchk-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--disable-gpu', '--autoplay-policy=no-user-gesture-required', `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' });

const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws, id = 0; const pending = new Map(); const errors = [];
async function connect() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      const pg = list.find(t => t.type === 'page');
      if (pg) { ws = new WebSocket(pg.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); return; }
    } catch { }
    await sleep(200);
  }
  throw new Error('chrome did not start');
}
const send = (method, params = {}) => new Promise(res => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const evalJs = async expr => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;
async function shot(name) {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${outPrefix}-${name}.png`, Buffer.from(r.result.data, 'base64'));
}
async function tap(x, y) {
  for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
}
const KEYCODES = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, ' ': 32, Enter: 13 };
async function key(k) {
  const code = KEYCODES[k] || k.toUpperCase().charCodeAt(0);
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: k === ' ' ? 'Space' : k, windowsVirtualKeyCode: code });
  await sleep(60);
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: k === ' ' ? 'Space' : k, windowsVirtualKeyCode: code });
}

try {
  await connect();
  ws.onmessage = m => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); }
    if (d.method === 'Runtime.exceptionThrown') errors.push('EXCEPTION: ' + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text));
    if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push('console.error: ' + d.params.args.map(a => a.value ?? a.description).join(' '));
    if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error' && !/fonts\.g|favicon/.test(d.params.entry.url || '')) errors.push('log: ' + d.params.entry.text + ' ' + (d.params.entry.url || ''));
  };
  await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  if (opt.sub) {
    await send('Page.navigate', { url: 'http://localhost:8080/' }); await sleep(800);
    await evalJs(`localStorage.setItem('mp_subscribed','1')`);
  }
  if (opt.setup) { // run a JS file on this origin first (e.g. seed localStorage)
    await send('Page.navigate', { url: new URL(url).origin + '/metaplay/h5/ill/_preview.html' }); await sleep(800);
    await evalJs(fs.readFileSync(opt.setup, 'utf8'));
  }
  await send('Page.navigate', { url }); await sleep(Number(opt.load || 1800));
  await shot('1-load');
  if (opt.play) {
    const clicked = await evalJs(`(()=>{const b=document.querySelector('.mp-overlay.show [data-act=play]'); if(b){b.click(); return true} return false})()`);
    if (!clicked) errors.push('NO PLAY BUTTON FOUND');
    await sleep(500);
  }
  if (opt.eval) { await evalJs(fs.readFileSync(opt.eval, 'utf8')); await sleep(400); }
  if (opt.keys) for (const k of String(opt.keys).split(',')) { await key(k === 'Space' ? ' ' : k); await sleep(250); }
  if (opt.taps) for (const p of String(opt.taps).split(';')) { const [x, y] = p.split(',').map(Number); await tap(x, y); await sleep(300); }
  await sleep(Number(opt.wait || 1500));
  await shot('2-play');
  const state = await evalJs(`JSON.stringify({title: document.title, path: location.pathname + location.search, score: document.getElementById('mpScore')?.textContent, overlay: document.querySelector('.mp-overlay.show .mp-tag')?.textContent || null})`);
  console.log('STATE', state);
} catch (e) { errors.push('CHECKER: ' + e.message); }
finally {
  console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'NO ERRORS');
  try { ws && ws.close(); } catch { }
  chrome.kill();
  setTimeout(() => process.exit(errors.length ? 1 : 0), 300);
}
