// Opens the 3D map in Chrome and checks what the other scripts cannot see:
//   screen  no button, bar or line of text covers another, at every window width from 700 to 1440 and at phone widths,
//           at all five places, from above and on foot
//   back    the browser's Back button closes what is open first, then goes back through the places, then closes the 3D view,
//           then leaves, and closing something by its own button leaves no press of Back that does nothing
//
//   node tools/3d-tiles/check-screen.mjs            everything, about five minutes
//   node tools/3d-tiles/check-screen.mjs quick      every 20th width, for while you work
//   node tools/3d-tiles/check-screen.mjs back       one part only: screen, driving (the auto's buttons), back or off (both parts with the switches off)
//
// Needs Node 22 and Google Chrome (or CHROME=/path/to/it). It serves the repo to this machine only and stops by itself.
// ROOT=/another/copy checks that copy.
import { site, check, wait, main, click, open, walk, IDLE, BASE } from './browser.mjs';

const asked = process.argv.slice(2), quick = asked.includes('quick');
const parts = asked.filter((a) => a !== 'quick'), does = (part) => !parts.length || parts.includes(part);
const PLACES = ['hawa-mahal', 'jantar-mantar', 'albert-hall', 'masala-chowk', 'jal-mahal'];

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
    for (const foot of place === 'hawa-mahal' && !site.switches.talk ? [false, true, 'by the shop'] : [false, true]) {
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

/* ---------- the auto's buttons, in automatic and in manual ---------- */
async function driving(b) {
  await b.size(1280, 740); await open(b, 'hawa-mahal'); await walk(b); await begin(b, 'drive');
  const sizes = [...Array.from({ length: 13 }, (_, k) => [700 + k * 60, 740]), ...[320, 344, 360, 375, 390, 412, 430, 480, 540, 600, 620, 640, 680].map((w) => [w, 800]), ...[568, 640, 667, 740, 812, 844, 915, 932].map((w) => [w, 375]), [844, 340], [768, 560], [1024, 560]];
  for (const manual of [false, true]) {
    const bad = new Map();
    for (const [w, h] of sizes) {
      await b.size(w, h);
      for (const what of await b.run(`const D = jaipur.places.drive(), box = document.querySelector('#drive'), map = document.querySelector('#map'), was = map.classList.contains('touch'), all = new Set(); for (const touch of [true, false]) { map.classList.toggle('touch', touch); D.choose(${!manual}); D.choose(${manual}); await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame);
        const wish = box.querySelector('.wish'), hush = wish.hidden; if (D.manual) { wish.hidden = false; wish.className = 'wish'; wish.firstChild.textContent = 'Close passes: 27 of 30 km/h'; }
        const note = box.querySelector('.note'), rest = ['.brake', '.gas', '.horn', '.loud', '.stop', '.choice', '.where', '.how', '.pop'].map((s) => box.querySelector(s)); { const was = note.hidden, off = wish.hidden; note.hidden = false; wish.hidden = true; const r = note.getBoundingClientRect(); if (r.left < 0 || r.right > innerWidth) all.add('the note is partly outside the window'); for (const e of rest) { const q = e.getBoundingClientRect(); if (q.width && !e.hidden && Math.min(r.right, q.right) - Math.max(r.left, q.left) > 0.5 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 0.5) all.add('the note and ' + e.className + ' overlap'); } note.hidden = was; wish.hidden = off; }
        const loud = box.querySelector('.pop'); loud.hidden = false; loud.textContent = 'Close! 12 in a row  +120'; loud.style.animation = 'none'; const said = box.querySelector('.fare'), hid = said.hidden; said.hidden = false; said.children[1].textContent = 'Dheere bhai, udhar left mein lights dekh, meri pehli baar hai.'; said.lastChild.hidden = false; said.lastChild.textContent = 'Slowly, brother, look at the lights over there on the left, it is my first time.';
        const every = ['.stop', '.choice', '.where', '.how', '.brake', '.gas', '.horn', '.loud', '.fare', '.pop', '.wish'].map((s) => box.querySelector(s)).concat(document.querySelector('#map .credit')).filter((e) => e?.getClientRects().length).map((e) => [e.className, e.getBoundingClientRect()]);
        for (const [i, [a, r]] of every.entries()) { if (r.left < -0.5 || r.top < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5) all.add(a + ' is partly outside the window'); for (const [c, q] of every.slice(i + 1)) if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 0.5 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 0.5) all.add(a + ' and ' + c + ' overlap'); if (/^(brake|gas|horn)/.test(a) && Math.min(r.width, r.height) < 56) all.add(a + ' is too small'); }
        if (box.querySelector('.gas').getClientRects().length !== ${manual ? 1 : 0}) all.add('the Gas button is there in the wrong mode'); said.hidden = hid; loud.hidden = true; wish.hidden = hush; } map.classList.toggle('touch', was); return [...all];`)) bad.set(what, [...(bad.get(what) ?? []), `${w}x${h}`]);
    }
    if (!bad.size) { check(true); console.log(`  fine  driving, ${manual ? 'manual' : 'automatic'}`); }
    for (const [what, at] of bad) check(false, `driving, ${manual ? 'manual' : 'automatic'}: ${what} (${at.length} sizes: ${at.slice(0, 5).join(', ')}${at.length > 5 ? ' ...' : ''})`);
  }
  await b.key('Escape'); await b.size(1280, 740);
}

/* ---------- Back ---------- */
const STATE = "const q = (s) => document.querySelector(s), has = (s) => !q(s).hidden; return location.pathname.endsWith('/credits/') ? 'left' : q('#map').hidden ? 'page' : [new URL(location.href).searchParams.get('place') ?? 'overview', has('#kite') && 'kite', has('#talk') && 'talk', has('#drive') && 'drive', has('#postcard') && 'postcard'].filter(Boolean).join(' ')";
const expect = async (b, want, what) => { let is; for (let k = 0; k < 40; k++) { is = await b.run(STATE).catch(() => 'nothing'); if (is === want) break; await wait(100); } return check(is === want, `${what}: expected "${want}", got "${is}"`); };
const backs = async (b, what, ...wants) => { for (const [k, want] of wants.entries()) { if (!await b.travel(-1)) { check(false, `${what}: no page to go back to`); return; } if (!await expect(b, want, `${what}, Back ${k + 1}`)) return; } };
const START = { kite: click('#fly'), talk: click('#meet'), drive: click('#ride'), postcard: click('#card3d') }, OUT = { kite: '#kite button', talk: '#talk .stop', drive: '#drive .stop', postcard: '#postcard header button' };
const PLACE = { kite: 'jal-mahal', talk: 'hawa-mahal', drive: 'hawa-mahal', postcard: 'albert-hall' };
const begin = async (b, what) => { await b.until(`jaipur.nav.foot && ${IDLE} && !document.querySelector('#map').classList.contains('playing')`, `ready for ${what}`); await b.run(START[what]); await b.until(what === 'postcard' ? 'jaipur.places.postcard()?.close' : `jaipur.places.${what}()`, `opening ${what}`); await wait(300); };
const shown = async (b, what) => check(await b.run("return !document.querySelector('#map').classList.contains('playing') && ['.panel.bottom', '#card'].some((s) => document.querySelector(s).getClientRects().length) && !jaipur.nav.flying"), `${what}: the map and its buttons are back`);
const cardAfterTalk = async (b) => { // talks to the end, always with the first answer
  await b.until("(() => { const s = jaipur.places.talk().state; if (s.stage === 'end') return true; (document.querySelector('#talk .answers button') ?? document.querySelector('#talk .more')).click(); })()", 'the end of a talk', 60);
  await b.run(click('.talkcard button', 'Postcard')); await b.until('jaipur.places.postcard()?.close', 'a postcard after a talk');
};
async function back(b) {
  await b.size(390, 844, true);
  for (const what of ['kite', 'talk', 'drive', 'postcard']) {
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
  site.switches = { kite: 'off', talk: 'off', drive: 'off', street: 'off' };
  await b.size(390, 844, true);
  for (const place of ['jal-mahal', 'hawa-mahal']) {
    await open(b, place); await walk(b);
    check(await b.run("return [...document.querySelectorAll('#fly, #meet, #ride, #talkto, .talkmark')].every((e) => !e.getClientRects().length)"), `${place}: no kite, no auto to drive and nobody to talk to when they are off`);
    await begin(b, 'postcard'); await backs(b, `switches off, ${place}`, place, 'page', 'left');
  }
  const all = PLACES.splice(0); PLACES.push('hawa-mahal', 'jal-mahal');
  await screen(b, 'switches off, ');
  PLACES.splice(0, 9, ...all);
  site.switches = { hide: 'jal-mahal' };
  await b.size(390, 844, true);
  await open(b, 'hawa-mahal'); await b.run("jaipur.places.go('albert-hall')"); await expect(b, 'albert-hall', 'one place hidden');
  await backs(b, 'one place hidden', 'hawa-mahal', 'page', 'left');
  site.switches = { '3d': 'off' };
  await b.go(`${BASE}?place=hawa-mahal`);
  check(await b.run("return [...document.querySelectorAll('.go3d')].every((e) => e.hidden) && !document.querySelector('#page').hidden"), '3D off: the page without its 3D buttons');
  await backs(b, '3D off', 'left');
  site.switches = {};
}

await main(async (b) => {
  for (const [name, part] of [['back', back], ['off', off], ['driving', driving], ['screen', screen]]) if (does(name)) { console.log(name); await part(b); }
});
