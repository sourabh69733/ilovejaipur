// Opens the 3D map in Chrome and checks what the other scripts cannot see:
//   screen  no button, bar or line of text covers another, at every window width from 700 to 1440 and at phone widths,
//           at all five places, from above and on foot
//   back    the browser's Back button closes what is open first, then goes back through the places, then closes the 3D view,
//           then leaves, and closing something by its own button leaves no press of Back that does nothing
//
//   node tools/3d-tiles/check-screen.mjs            everything, about five minutes
//   node tools/3d-tiles/check-screen.mjs quick      every 20th width, for while you work
//   node tools/3d-tiles/check-screen.mjs back       one part only: screen, back or off (both parts with the switches off)
//
// Needs Node 22 and Google Chrome (or CHROME=/path/to/it). It serves the repo to this machine only and stops by itself.
// ROOT=/another/copy checks that copy.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = process.env.ROOT ?? fileURLToPath(new URL('../../', import.meta.url)), asked = process.argv.slice(2), quick = asked.includes('quick');
const parts = asked.filter((a) => a !== 'quick'), does = (part) => !parts.length || parts.includes(part);
const PLACES = ['hawa-mahal', 'jantar-mantar', 'albert-hall', 'masala-chowk', 'jal-mahal'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let checks = 0;
const problems = [], check = (ok, what) => { checks++; if (!ok) { problems.push(what); console.log(`  NOT RIGHT  ${what}`); } return ok; };

/* ---------- the site, with the content policy it has when published ---------- */
let switches = {}; // attributes of <html> to change, as you would in index.html
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.avif': 'image/avif', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
const policy = /Content-Security-Policy: (.*)/.exec(readFileSync(join(ROOT, '_headers'), 'utf8'))[1];
const server = createServer((q, a) => {
  let path = normalize(decodeURIComponent(q.url.split('?')[0]));
  try {
    if (/\/\.|^\/(docs|tools)\b/.test(path)) throw 0;
    if (path.endsWith('/')) path += 'index.html';
    let body = readFileSync(join(ROOT, path));
    if (path === '/jaipur-3d-map/index.html') body = Object.entries(switches).reduce((s, [name, value]) => s.replace(new RegExp(`(<html[^>]*) data-${name}="[^"]*"`), `$1 data-${name}="${value}"`), String(body));
    a.writeHead(200, { 'Content-Type': TYPES[extname(path)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache', ...(path.startsWith('/jaipur-3d-map/') && { 'Content-Security-Policy': policy }) }).end(body);
  } catch { a.writeHead(404).end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/jaipur-3d-map/`;

/* ---------- Chrome ---------- */
const chromePath = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
try { statSync(chromePath); } catch { console.log(`No Chrome at ${chromePath}. Set CHROME to where it is.`); process.exit(2); }
async function browser() {
  const profile = mkdtempSync(join(tmpdir(), 'check-screen-'));
  const chrome = spawn(chromePath, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []), 'about:blank'], { stdio: 'ignore' });
  let port; for (let k = 0; k < 100 && !port; k++) { await wait(100); try { port = +readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch { /* not yet */ } }
  const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
  const waiting = new Map(); let id = 0;
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) { waiting.get(m.id)?.(m); waiting.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') check(false, `an error on the page: ${(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).slice(0, 300)}`);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') check(false, `an error on the page: ${m.params.args.map((x) => x.value ?? x.description).join(' ').slice(0, 300)}`);
    if (m.method === 'Network.requestWillBeSent' && !/^(blob|data|about):/.test(m.params.request.url) && !m.params.request.url.startsWith(new URL(BASE).origin)) check(false, `a request to another site: ${m.params.request.url}`);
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
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable'); await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  return { send, run, until, size, go, key, travel, async close() { ws.close(); chrome.kill(); await wait(500); rmSync(profile, { recursive: true, force: true, maxRetries: 5 }); } };
}
const click = (sel, text) => `const b = [...document.querySelectorAll(${JSON.stringify(sel)})].find((e) => e.getClientRects().length${text ? ` && e.textContent.trim() === ${JSON.stringify(text)}` : ''}); if (!b) throw new Error('no button ${sel} ${text ?? ''}'); b.focus(); b.click();`;
const IDLE = "document.querySelector('#busy').hidden && !jaipur.nav.flying && !jaipur.nav.me.speed";
const open = async (b, place) => { // from another page, as somebody would come
  await b.go(`${BASE}credits/`);
  await b.go(`${BASE}?debug&time=12:00&place=${place}`);
  await b.run(click('#start'));
  await b.until(`window.jaipur?.places.current() === '${place}' && jaipur.places.built('${place}') && !document.querySelector('#walk').hidden && ${IDLE}`, `${place} in 3D`, 60);
};
const walk = async (b) => { await b.run(`document.querySelector('#card:not([hidden]) .shut')?.click(); ${click('#walk')}`); await b.until(`jaipur.nav.foot && ${IDLE}`, 'walking'); };

/* ---------- nothing covers anything ---------- */
const COVERED = `const seen = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' ? [e] : [], name = (e) => e.getAttribute('aria-label') || e.id || e.className || e.tagName;
  const every = ['.panel.top', '.panel.bottom', '.tools .round', '#close', '#stats summary', '#mini', '#hint', '#talkto', '#pad', '.sheet', '#moves', '#map .credit'].flatMap((s) => [...document.querySelectorAll(s)]).flatMap(seen).map((e) => ({ e, r: e.getBoundingClientRect() })), out = [];
  for (const [i, a] of every.entries()) {
    if (a.r.left < -0.5 || a.r.top < -0.5 || a.r.right > innerWidth + 0.5 || a.r.bottom > innerHeight + 0.5) out.push(name(a.e) + ' is partly outside the window');
    for (const b of every.slice(i + 1)) if (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 0.5 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 0.5) out.push(name(a.e) + ' and ' + name(b.e) + ' overlap');
  }
  for (const b of document.querySelectorAll('.tools .round, #close')) if (seen(b).length) { const r = b.getBoundingClientRect(), top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (top !== b) out.push(name(b) + ' cannot be pressed, ' + (top ? name(top) : 'nothing') + ' is there'); }
  const bar = document.querySelector('.panel.bottom'); if (seen(bar).length && bar.offsetHeight > 76) out.push('the bottom bar has more than one row');`;
async function screen(b, label = '') {
  const wide = []; for (let w = 700; w <= 1440; w += quick ? 20 : 1) wide.push([w, 740]);
  const phones = [320, 344, 360, 375, 390, 412, 430, 480, 540, 600, 620, 640, 680].map((w) => [w, 800]), side = [640, 667, 740, 812, 844, 915, 932].map((w) => [w, 375]), short = [768, 900, 1024, 1180, 1280].map((w) => [w, 560]);
  for (const place of PLACES) {
    await b.size(1280, 740);
    await open(b, place);
    for (const foot of place === 'hawa-mahal' && !switches.talk ? [false, true, 'by the shop'] : [false, true]) {
      if (foot === true) await walk(b);
      if (foot === 'by the shop') { await b.run('jaipur.nav.stand(jaipur.nav.street.STANDS.shop)'); await b.until("!document.querySelector('#talkto').hidden", 'the Talk button'); }
      for (const list of foot ? [false] : [true, false]) { // from above with the place's card, and without it
        await b.run(`document.querySelector('#card').hidden = ${!list}`);
        const bad = new Map();
        for (const [w, h] of list ? [...wide.filter(([w]) => w % 20 === 0), ...phones, ...side, ...short] : [...wide, ...phones, ...side, ...short]) {
          await b.size(w, h);
          for (const what of await b.run(`await new Promise(requestAnimationFrame); const map = document.querySelector('#map'), was = map.classList.contains('touch'), all = new Set(); for (const touch of [false, true]) { map.classList.toggle('touch', touch); ${COVERED} for (const w of out) all.add(w); } map.classList.toggle('touch', was); return [...all];`)) bad.set(what, [...(bad.get(what) ?? []), `${w}x${h}`]);
        }
        const where = `${label}${place}, ${foot === true ? 'on foot' : foot ? foot : list ? 'from above with the card' : 'from above'}`;
        if (!bad.size) { check(true); console.log(`  fine  ${where}`); }
        for (const [what, at] of bad) check(false, `${where}: ${what} (${at.length} sizes: ${at.length > 6 ? `${at.slice(0, 3).join(', ')} ... ${at.slice(-2).join(', ')}` : at.join(', ')})`);
      }
    }
  }
}

/* ---------- Back ---------- */
const STATE = "const q = (s) => document.querySelector(s), has = (s) => !q(s).hidden; return location.pathname.endsWith('/credits/') ? 'left' : q('#map').hidden ? 'page' : [new URL(location.href).searchParams.get('place') ?? 'overview', has('#kite') && 'kite', has('#talk') && 'talk', has('#postcard') && 'postcard'].filter(Boolean).join(' ')";
const expect = async (b, want, what) => { let is; for (let k = 0; k < 40; k++) { is = await b.run(STATE).catch(() => 'nothing'); if (is === want) break; await wait(100); } return check(is === want, `${what}: expected "${want}", got "${is}"`); };
const backs = async (b, what, ...wants) => { for (const [k, want] of wants.entries()) { if (!await b.travel(-1)) { check(false, `${what}: no page to go back to`); return; } if (!await expect(b, want, `${what}, Back ${k + 1}`)) return; } };
const START = { kite: click('#fly'), talk: click('#meet'), postcard: click('#card3d') }, OUT = { kite: '#kite button', talk: '#talk .stop', postcard: '#postcard header button' };
const PLACE = { kite: 'jal-mahal', talk: 'hawa-mahal', postcard: 'albert-hall' };
const begin = async (b, what) => { await b.until(`jaipur.nav.foot && ${IDLE} && !document.querySelector('#map').classList.contains('playing')`, `ready for ${what}`); await b.run(START[what]); await b.until(what === 'postcard' ? 'jaipur.places.postcard()?.close' : `jaipur.places.${what}()`, `opening ${what}`); await wait(300); };
const shown = async (b, what) => check(await b.run("return !document.querySelector('#map').classList.contains('playing') && ['.panel.bottom', '#card'].some((s) => document.querySelector(s).getClientRects().length) && !jaipur.nav.flying"), `${what}: the map and its buttons are back`);
const cardAfterTalk = async (b) => { // talks to the end, always with the first answer
  await b.until("(() => { const s = jaipur.places.talk().state; if (s.stage === 'end') return true; (document.querySelector('#talk .answers button') ?? document.querySelector('#talk .more')).click(); })()", 'the end of a talk', 60);
  await b.run(click('.talkcard button', 'Postcard')); await b.until('jaipur.places.postcard()?.close', 'a postcard after a talk');
};
async function back(b) {
  await b.size(390, 844, true);
  for (const what of ['kite', 'talk', 'postcard']) {
    const place = PLACE[what];
    await open(b, place); await walk(b); await begin(b, what);
    await expect(b, `${place} ${what}`, `${what} open`);
    await backs(b, `${what}, then Back`, place);
    await b.until("!document.querySelector('#map').classList.contains('playing')", `${what} closed by Back`, 5);
    await b.until(IDLE, 'at rest'); await shown(b, `${what} closed by Back`);
    for (const how of ['button', 'Escape', 'twice']) { // the same again and again leaves nothing behind
      await begin(b, what);
      if (how === 'Escape') await b.key('Escape'); else await b.run(what === 'kite' ? click(OUT.kite, 'Not now') : click(OUT[what]));
      await expect(b, place, `${what} closed by ${how}`);
      await b.until("!document.querySelector('#map').classList.contains('playing')", `${what} closed by ${how}`, 5);
    }
    await backs(b, `${what} closed by its button`, 'page', 'left');
    console.log(`  done  ${what}`);
  }
  // A postcard on top of a talk: one at a time
  await open(b, 'hawa-mahal'); await walk(b); await begin(b, 'talk');
  await cardAfterTalk(b);
  await expect(b, 'hawa-mahal talk postcard', 'a postcard after a talk');
  await backs(b, 'a postcard after a talk', 'hawa-mahal talk', 'hawa-mahal', 'page', 'left');
  // Both closed by their buttons
  await open(b, 'hawa-mahal'); await walk(b); await begin(b, 'talk');
  await cardAfterTalk(b);
  await b.key('Escape'); await expect(b, 'hawa-mahal talk', 'Escape closes the postcard only');
  await b.key('Escape'); await expect(b, 'hawa-mahal', 'Escape again closes the talk');
  await wait(1000);
  // Places one after the other, with a game at the end, then Forward
  await b.run("jaipur.places.go('albert-hall')"); await b.until(`jaipur.places.current() === 'albert-hall' && ${IDLE}`, 'to Albert Hall', 60);
  await b.run("jaipur.places.go('jal-mahal')"); await b.until(`jaipur.places.current() === 'jal-mahal' && ${IDLE}`, 'to Jal Mahal', 60);
  await b.run('jaipur.places.fly()'); await b.until('jaipur.places.kite()', 'the kite from the card');
  await backs(b, 'places and a game', 'jal-mahal', 'albert-hall', 'hawa-mahal');
  await b.until("jaipur.places.current() === 'hawa-mahal'", 'the view is back at Hawa Mahal');
  await b.travel(1); await expect(b, 'albert-hall', 'Forward goes to the next place');
  await b.travel(1); await expect(b, 'jal-mahal', 'Forward again');
  await b.travel(1); await wait(600); await expect(b, 'jal-mahal', 'Forward to a closed game does nothing');
  await backs(b, 'after Forward', 'albert-hall', 'hawa-mahal', 'page');
  await b.travel(1); await wait(600); await expect(b, 'page', 'Forward to the closed 3D view does nothing');
  await backs(b, 'after all that', 'left');
  console.log('  done  places, Back and Forward');
  // The cross at the top closes all of it at once, and the page's button opens it again
  await open(b, 'hawa-mahal');
  await b.run("jaipur.places.go('jantar-mantar')"); await b.until(`jaipur.places.current() === 'jantar-mantar' && ${IDLE}`, 'to Jantar Mantar', 60);
  await b.run(click('#close')); await expect(b, 'page', 'the cross');
  await wait(400);
  check(await b.run("return document.querySelector('#start').textContent") === 'See Jantar Mantar in 3D', 'the button on the page names the place you were at');
  await b.run(click('#start')); await expect(b, 'jantar-mantar', 'opened again');
  await backs(b, 'opened again', 'page');
  await b.run(click('.place [data-go="hawa-mahal"]')); await expect(b, 'hawa-mahal', 'opened again by the button of another place');
  await backs(b, 'opened by the button of another place', 'page', 'left');
  // In the middle of loading
  await b.go(`${BASE}?debug&place=hawa-mahal`); await b.run(click('#start')); await b.until("!document.querySelector('#map').hidden", 'the 3D view covers the page');
  await backs(b, 'while the 3D view loads', 'page');
  await b.until("document.querySelector('#start').textContent.startsWith('See')", 'the page is ready again', 60);
  await b.run(click('#start')); await b.until(`window.jaipur?.places.current() === 'hawa-mahal' && ${IDLE}`, 'opened after that', 60);
  await b.run("jaipur.places.go('jal-mahal')"); await wait(200); await b.run('jaipur.places.fly()'); await wait(150);
  await backs(b, 'while the kite is being got ready', 'jal-mahal');
  await wait(6000); await expect(b, 'jal-mahal', 'the kite game does not open after Back'); await shown(b, 'after a kite game that was not opened');
  // Two presses at once
  await b.until(IDLE, 'at rest'); await walk(b); await begin(b, 'postcard'); await b.travel(-1); await b.travel(-1); await expect(b, 'hawa-mahal', 'two presses');
  // Loaded again in the middle
  await b.send('Page.reload'); await wait(1500); await b.until("document.readyState === 'complete'", 'loaded again'); await expect(b, 'page', 'loaded again');
  await backs(b, 'loaded again', 'left');
  console.log('  done  opening, closing, loading');
}

/* ---------- with the switches off ---------- */
async function off(b) {
  switches = { kite: 'off', talk: 'off' };
  await b.size(390, 844, true);
  for (const place of ['jal-mahal', 'hawa-mahal']) {
    await open(b, place); await walk(b);
    check(await b.run("return [...document.querySelectorAll('#fly, #meet, #talkto, .talkmark')].every((e) => !e.getClientRects().length)"), `${place}: no kite and nobody to talk to when they are off`);
    await begin(b, 'postcard'); await backs(b, `switches off, ${place}`, place, 'page', 'left');
  }
  const all = PLACES.splice(0); PLACES.push('hawa-mahal', 'jal-mahal');
  await screen(b, 'switches off, ');
  PLACES.splice(0, 9, ...all);
  switches = { hide: 'jal-mahal' };
  await b.size(390, 844, true);
  await open(b, 'hawa-mahal'); await b.run("jaipur.places.go('albert-hall')"); await expect(b, 'albert-hall', 'one place hidden');
  await backs(b, 'one place hidden', 'hawa-mahal', 'page', 'left');
  switches = { '3d': 'off' };
  await b.go(`${BASE}?place=hawa-mahal`);
  check(await b.run("return [...document.querySelectorAll('.go3d')].every((e) => e.hidden) && !document.querySelector('#page').hidden"), '3D off: the page without its 3D buttons');
  await backs(b, '3D off', 'left');
  switches = {};
}

const b = await browser(), began = Date.now();
try {
  for (const [name, part] of [['back', back], ['off', off], ['screen', screen]]) if (does(name)) { console.log(name); await part(b); }
} catch (error) { check(false, `stopped: ${error.message}`); } finally { await b.close(); server.close(); server.closeAllConnections(); }
console.log(`${checks} checks in ${Math.round((Date.now() - began) / 1000)} s, ${problems.length} problem${problems.length === 1 ? '' : 's'}`);
process.exit(problems.length ? 1 : 0);
