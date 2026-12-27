// What check-screen.mjs and check-drive.mjs share: the site on a port of its own, Chrome, and the first steps on the page.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = process.env.ROOT ?? fileURLToPath(new URL('../../', import.meta.url));
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let checks = 0;
const problems = [], began = Date.now();
export const check = (ok, what) => { checks++; if (!ok) { problems.push(what); console.log(`  NOT RIGHT  ${what}`); } return ok; };

/* ---------- the site, with the content policy it has when published ---------- */
export const site = { switches: {}, also: [], flags: [] }; // attributes of <html> to change, as you would in index.html. also: other addresses a page may load from, flags: more for Chrome
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.avif': 'image/avif', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
const policy = /Content-Security-Policy: (.*)/.exec(readFileSync(join(ROOT, '_headers'), 'utf8'))[1];
const server = createServer((q, a) => {
  let path = normalize(decodeURIComponent(q.url.split('?')[0]));
  try {
    if (/\/\.|^\/(docs|tools)\b/.test(path)) throw 0;
    if (path.endsWith('/')) path += 'index.html';
    let body = readFileSync(join(ROOT, path));
    if (path === '/jaipur-3d-map/index.html') body = Object.entries(site.switches).reduce((s, [name, value]) => s.replace(new RegExp(`(<html[^>]*) data-${name}="[^"]*"`), `$1 data-${name}="${value}"`), String(body));
    a.writeHead(200, { 'Content-Type': TYPES[extname(path)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache', ...(path.startsWith('/jaipur-3d-map/') && { 'Content-Security-Policy': policy }) }).end(body);
  } catch { a.writeHead(404).end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
export const BASE = `http://127.0.0.1:${server.address().port}/jaipur-3d-map/`;

/* ---------- Chrome ---------- */
const chromePath = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
try { statSync(chromePath); } catch { console.log(`No Chrome at ${chromePath}. Set CHROME to where it is.`); process.exit(2); }
// A check that ends takes its Chrome and the profile folder with it: at the end, by Ctrl+C, a time limit or an error. If it is killed so hard that it
// cannot do anything any more, a small shell script notices within a second and does it. That one ends by itself as soon as its Chrome is gone.
const open_ = new Map(), WATCH = 'while kill -0 "$1" 2>/dev/null && kill -0 "$2" 2>/dev/null; do sleep 1; done; kill "$2" 2>/dev/null; for i in 1 2 3 4 5 6; do kill -0 "$2" 2>/dev/null || break; sleep 0.5; done; kill -9 "$2" 2>/dev/null; sleep 0.5; rm -rf "$3"';
const drop = (profile) => { try { rmSync(profile, { recursive: true, force: true, maxRetries: 5 }); } catch { /* the script removes it a moment later */ } };
process.on('exit', () => { for (const [profile, chrome] of open_) { chrome.kill('SIGKILL'); drop(profile); } });
for (const [signal, code] of [['SIGINT', 130], ['SIGTERM', 143], ['SIGHUP', 129]]) process.on(signal, () => process.exit(code));
export async function browser() {
  const profile = mkdtempSync(join(tmpdir(), 'check-screen-'));
  const chrome = spawn(chromePath, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--mute-audio', '--ignore-gpu-blocklist', ...site.flags, ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []), 'about:blank'], { stdio: 'ignore' });
  open_.set(profile, chrome); spawn('/bin/sh', ['-c', WATCH, 'watch-chrome', process.pid, chrome.pid, profile], { stdio: 'ignore', detached: true }).unref();
  let port; for (let k = 0; k < 100 && !port; k++) { await wait(100); try { port = +readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch { /* not yet */ } }
  const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
  const waiting = new Map(); let id = 0;
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) { waiting.get(m.id)?.(m); waiting.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') check(false, `an error on the page: ${(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).slice(0, 300)}`);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') check(false, `an error on the page: ${m.params.args.map((x) => x.value ?? x.description).join(' ').slice(0, 300)}`);
    if (m.method === 'Network.requestWillBeSent' && !/^(blob|data|about):/.test(m.params.request.url) && ![new URL(BASE).origin, ...site.also].some((o) => m.params.request.url.startsWith(o))) check(false, `a request to another site: ${m.params.request.url}`);
  };
  const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const run = async (js) => {
    const { result, error } = await send('Runtime.evaluate', { expression: `(async () => { ${js} })()`, awaitPromise: true, returnByValue: true, userGesture: true });
    if (error || result.exceptionDetails) throw new Error(error?.message ?? result.exceptionDetails.exception?.description);
    return result.result.value;
  };
  const until = async (js, what, seconds = 30) => { for (let k = 0; k < seconds * 10; k++) { if (await run(`return !!(${js})`).catch(() => false)) return true; await wait(100); } return check(false, `${what}: did not happen in ${seconds} s`); };
  const size = (width, height, mobile = false) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
  const go = async (url) => { await send('Page.navigate', { url }); await until(`location.pathname === ${JSON.stringify(new URL(url).pathname)} && document.readyState === 'complete'`, `opening ${url}`); };
  const key = async (k) => { for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: k, code: k, windowsVirtualKeyCode: { Escape: 27 }[k] }); };
  // The browser's own Back and Forward
  const travel = async (by) => { const { result: { currentIndex, entries } } = await send('Page.getNavigationHistory'), to = entries[currentIndex + by]; if (!to) return false; await send('Page.navigateToHistoryEntry', { entryId: to.id }); await wait(500); return true; };
  // Nothing is spoken aloud by a check: the lines of the ride are read by the computer's own voice (sound/speech.js), and that ignores --mute-audio
  await send('Page.addScriptToEvaluateOnNewDocument', { source: "if (window.speechSynthesis && !window.quiet) { window.quiet = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = (u) => { u.volume = 0; window.quiet(u); }; }" });
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable'); await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  return { send, run, until, size, go, key, travel, async close() { ws.close(); const gone = new Promise((r) => { chrome.once('exit', r); }); chrome.kill(); await Promise.race([gone, wait(3000)]); drop(profile); open_.delete(profile); } };
}
export const click = (sel, text) => `const b = [...document.querySelectorAll(${JSON.stringify(sel)})].find((e) => e.getClientRects().length${text ? ` && e.textContent.trim() === ${JSON.stringify(text)}` : ''}); if (!b) throw new Error('no button ${sel} ${text ?? ''}'); b.focus(); b.click();`;
export const IDLE = "document.querySelector('#busy').hidden && !jaipur.nav.flying && !jaipur.nav.me.speed";
export const open = async (b, place, time = '12:00') => { // from another page, as somebody would come
  await b.go(`${BASE}credits/`);
  await b.go(`${BASE}?debug&time=${time}&place=${place}`);
  await b.run(click('#start'));
  await b.until(`window.jaipur?.places.current() === '${place}' && jaipur.places.built('${place}') && !document.querySelector('#walk').hidden && ${IDLE}`, `${place} in 3D`, 60);
};
export const walk = async (b) => { await b.run(`document.querySelector('#card:not([hidden]) .shut')?.click(); ${click('#walk')}`); await b.until(`jaipur.nav.foot && ${IDLE}`, 'walking'); };

// Does the work with a browser, closes it all, says how it went
export async function main(work) {
  const b = await browser();
  try { await work(b); } catch (error) { check(false, `stopped: ${error.message}`); } finally { await b.close(); server.close(); server.closeAllConnections(); }
  console.log(`${checks} checks in ${Math.round((Date.now() - began) / 1000)} s, ${problems.length} problem${problems.length === 1 ? '' : 's'}`);
  process.exit(problems.length ? 1 : 0);
}
