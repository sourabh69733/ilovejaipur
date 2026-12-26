// Checks the fight (jaipur-3d-map/fight/), in under a minute:
//   node tools/3d-tiles/check-fight.mjs          all of it
//   node tools/3d-tiles/check-fight.mjs sums     only the words, the rules and who stands where, without a browser
//   node tools/3d-tiles/check-fight.mjs chrome   only the test page in Chrome. The two halves can run at the same time
// Whether it is funny no script can say.
import { FIGHTERS, UNCLES, WHO } from '../../jaipur-3d-map/fight/words.js';
import { createBout, SLAP } from '../../jaipur-3d-map/fight/bout.js';
import { createScene } from '../../jaipur-3d-map/fight/scene.js';

let checks = 0; const problems = new Map();
const right = (ok, what, where = '') => { checks++; if (!ok && !problems.has(what)) problems.set(what, where); return ok; };
const random = (k) => () => { k = (k + 0x6D2B79F5) | 0; let t = Math.imul(k ^ (k >>> 15), 1 | k); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* ---------- the words ---------- */
const SWEARS = /chuti|bhosd|madarch|bhench|gaand|lavd|lund|\bsaal[ae]\b|\bharaa?m|jhaat|chud|\bphat[ie]\b|fuck|arse|\bshit|\bshat\b|bastard|dickhead|\bsod\b/i;
const NEVER = /randi|hijd|chakk[ae]|gandu|\bandh[aei]\b|langd|pagal|behr[aei]\b|katu[ae]|chamar|bhangi|bihari|\bmulla/i; // against people for what they are
const seen = new Map();
function look(l, most, where) {
  for (const mode of ['full', 'shareef']) {
    const pair = Array.isArray(l) ? l : l?.[mode];
    if (!right(Array.isArray(pair) && pair.length === 2 && pair.every((t) => typeof t === 'string' && t.trim()), `a line is missing or has the wrong shape (${mode})`, where)) continue;
    const [text, meaning] = pair, at = `${where}: ${text}`;
    right(text.length <= most, `longer than ${most} letters`, at); right(meaning.length <= 46, 'a meaning longer than 46 letters', `${where}: ${meaning}`);
    right(!/[\u2013\u2014]/.test(text + meaning), 'a long dash', at); right(!NEVER.test(text), 'a word that is never used', at);
    if (mode === 'shareef') right(!SWEARS.test(`${text} ${meaning}`), 'swearing in shareef', at);
  }
  const key = JSON.stringify(l); right(!seen.has(key), 'the same line twice', where); seen.set(key, where);
}
let lines = 0; const OFTEN = ['car', 'scooter', 'auto']; // whom you hit most: three fights without hearing anything twice
for (const [who, f] of Object.entries(FIGHTERS)) {
  const often = OFTEN.includes(who); right(f.rounds.length >= (often ? 9 : 6), 'too few rounds', who); right(Math.min(f.win.length, f.lose.length) >= (often ? 3 : 2), 'too few ways to end', who); right(f.name.length <= 22, 'a long name', who);
  f.rounds.forEach((r, k) => { const at = `${who} ${k + 1}`; look(r.says, 40, at); look(r.good, 38, at); for (const w of Array.isArray(r.weak[0]) ? r.weak : [r.weak]) look(w, 38, at); lines += 3; });
  for (const w of f.win) { right(['pays', 'leaves', 'laughs'].includes(w.how), 'an unknown way to win', who); look(w.line, 40, `${who} win`); }
  for (const l of f.lose) look(l, 40, `${who} lose`);
}
for (const k of ['won', 'lost', 'ran']) UNCLES[k].forEach((l) => look(l, 40, `uncles ${k}`));
for (const k of ['hit', 'roar', 'flop', 'late']) for (const t of UNCLES[k]) right(t.length <= 16 && !SWEARS.test(t), 'a shout that is long or not clean', t);
for (const who of Object.values(WHO)) right(FIGHTERS[who], 'a vehicle without a fighter', who);
console.log(`words     ${Object.keys(FIGHTERS).length} fighters, ${lines} lines in rounds, ${seen.size} in all`);

/* ---------- the rules, and who stands where ---------- */
const KINDS = Object.keys(WHO), SIZE = { car: [1.96, 0.85], car2: [1.96, 0.85], suv: [2.2, 0.95], scooter: [0.95, 0.36], scooter2: [0.95, 0.36], auto: [1.32, 0.7], erickshaw: [1.4, 0.55], rickshaw: [1.35, 0.5] };
const PLAYERS = { // when they answer, and which: 1 or 2, or null for nothing
  good: (t, now) => (t > 2 ? 1 + now.replies.findIndex((r) => r.good) : null), weak: (t, now) => (t > 2 ? 1 + now.replies.findIndex((r) => !r.good) : null), quick: (t, now) => (t > 0.9 ? 1 + now.replies.findIndex((r) => r.good) : null),
  asleep: () => null, coin: (t, now, rnd) => (t > 2.2 ? 1 + Math.floor(rnd() * 2) : null), slow: (t, now, rnd, limit) => (t > limit - 0.06 ? /* the last moment */ 1 + Math.floor(rnd() * 2) : null), runs: () => null,
};
const SOUNDS = ['horn-car', 'horn-scooter', 'horn-bulb', 'crowd-comes', 'crowd-roar', 'crowd-ooh', 'crowd-laugh', 'chappal-fly', 'chappal-slap', 'dhol-win', 'trumpet-loss', 'coins', 'talk-uncle', 'talk-aunty', 'talk-driver']; // as they are called in sound/
const time = {}, how = {}; let nearest = 9, fights = 0;
for (let seed = 1; seed <= 1400 && process.argv[2] !== 'chrome'; seed++) {
  const rnd = random(seed), name = Object.keys(PLAYERS)[seed % 7], mode = seed % 3 ? 'full' : 'shareef', dt = [1 / 60, 1 / 30, 0.05][seed % 3], bout = createBout({ rnd, mode }), kind = KINDS[seed % KINDS.length], heard = new Set();
  const wall = rnd() < 0.5 ? 2.8 + rnd() * 4 : 99, free = (u, v) => Math.abs(v) < wall, scene = createScene({ rnd, people: seed % 2 ? 14 : 22, free });
  for (let ride = 0; ride < (OFTEN.includes(WHO[kind]) ? 3 : 2); ride++) {
    const at = `${kind}, ${name}, seed ${seed}, ride ${ride + 1}`, me = { u: 0, v: 0, h: rnd() * 6.28, speed: 0 }, way = rnd() * 6.28, [long, wide] = SIZE[kind], other = { u: Math.cos(way) * (1.7 + long), v: Math.sin(way) * (1.7 + long), h: rnd() * 6.28, long, wide };
    bout.rest(); right(bout.start(kind, rnd()), 'does not start', at); right(!bout.start(kind), 'starts twice in a ride', at); scene.start(other, me, bout.who);
    let t = 0, held = 0, told = 0, still = null; const rang = []; const quits = name === 'runs' ? 0.75 + rnd() * 7 : 99, run = rnd() < 0.8 ? me.h : me.h + 2;
    const watched = scene.actors.filter((a) => a !== scene.you && a !== scene.them);
    right(watched.length >= (wall < 3.5 ? 3 : 5), 'too few come to watch', at); // two vehicles across a lane of less than 7 m leave little room
    right(watched.every((a) => ![other, { ...me, long: 1.32, wide: 0.7 }].some((b) => { const x = a.goal[0] - b.u, y = a.goal[1] - b.v, c = Math.cos(b.h), s = Math.sin(b.h); return Math.abs(x * c + y * s) < b.long + 0.1 && Math.abs(y * c - x * s) < b.wide + 0.1; })), 'somebody stands in a vehicle', at);
    while (bout.state !== 'idle' && t < 40) {
      if (bout.state === 'ask') { const n = PLAYERS[name](bout.time, bout.now, rnd, bout.limit); if (n) bout.answer(n); }
      if (t > quits && bout.holds) right(bout.leave(), 'you cannot leave', at);
      if (!bout.holds) { me.speed = Math.min(8, me.speed + 5 * dt); me.h += (run - me.h) * dt; me.u += Math.cos(me.h) * me.speed * dt; me.v += Math.sin(me.h) * me.speed * dt; }
      const was = bout.holds; bout.step(dt); scene.step(dt, bout, me); t += dt; if (was) held += dt;
      for (const s of bout.said) if (s.moment === 'fight-says') { told++; right(!heard.has(s.text), 'the same insult again in the next fight', at); heard.add(s.text); }
      for (const h of bout.heard) { right(SOUNDS.includes(h.name), 'a sound that does not exist', h.name); rang.push([h.name, bout.state === 'end' ? bout.time : -1]); }
      if (scene.frozen(bout)) { const now = JSON.stringify(scene.actors.map((a) => [a.u, a.v].map((x) => Math.round(x * 4)))), at_ = scene.time(bout); right(still === null || still === at_, 'the time goes on when the chappal lands', at); still = at_; right(now.length > 2, 'nobody is there', at); }
      for (const a of scene.actors) {
        right([a.u, a.v, a.h, a.y].every(Number.isFinite), 'somebody is nowhere', at);
        if (Math.abs(me.speed) > 0.3 && a !== scene.you) { const x = a.u - me.u, y = a.v - me.v, c = Math.cos(me.h), s = Math.sin(me.h), gap = Math.hypot(Math.max(0, Math.abs(x * c + y * s) - 1.32), Math.max(0, Math.abs(y * c - x * s) - 0.7)); nearest = Math.min(nearest, gap); right(gap > 0.1, 'the auto touches somebody', at); }
      }
    }
    const r = bout.result; fights++;
    if (name !== 'runs') { const order = rang.filter(([, when]) => when >= 0).map(([n]) => n).filter((n) => /slap|laugh|trumpet|dhol|coins/.test(n)).join(' '); right(order === (r.won ? 'dhol-win coins' : 'chappal-slap crowd-laugh trumpet-loss'), 'the end sounds wrong', `${at}: ${order}`); if (!r.won) { right(still !== null, 'no still moment', at); right(Math.abs((rang.find(([n]) => n === 'chappal-slap')?.[1] ?? 9) - SLAP) < 0.06, 'the slap is not heard when it lands', at); } }
    right(bout.state === 'idle' && !scene.actors.length && !scene.flies.length, 'something is left over', at);
    right(r && (r.left ? r.rupees === 0 : r.won ? r.rupees >= 200 && r.rupees <= 700 : r.rupees < 0 && r.rupees > -1100), 'odd money', `${at}: ${r?.rupees}`);
    if (name === 'good' || name === 'quick') right(r.won && r.best?.text, 'good answers do not win', at); if (name === 'weak' || name === 'asleep') right(!r.won, 'weak answers win', at); if (name === 'runs') right(r.left || held < 12, 'leaving does not work', at);
    right(told <= 3, 'more than three rounds', at);
    how[r.how] = (how[r.how] ?? 0) + 1; const [least, sum, most, n] = time[name] ?? [99, 0, 0, 0]; time[name] = [Math.min(least, held), sum + held, Math.max(most, held), n + 1];
  }
}
if (fights) for (const name of ['good', 'weak', 'quick', 'asleep', 'coin']) right(time[name][2] <= 13, 'a fight takes longer than 13 s', `${name}: ${time[name][2].toFixed(1)}`);
if (fights) right(time.slow[2] <= 13, 'a slow fight takes longer than 13 s', time.slow[2].toFixed(1));
if (fights) console.log(`fights    ${fights}, ended: ${Object.entries(how).map(([k, n]) => `${k} ${n}`).join(', ')}. The auto came within ${nearest.toFixed(2)} m of somebody`);
for (const [name, [least, sum, most, n]] of Object.entries(time)) console.log(`  ${name.padEnd(8)}you stand still ${least.toFixed(1)} to ${most.toFixed(1)} s, ${(sum / n).toFixed(1)} on average`);
for (const [what, where] of problems) console.log(`  NOT RIGHT  ${what} (${where})`);
console.log(`${checks} checks of words and rules, ${problems.size} problems`);
if (process.argv[2] === 'sums') process.exit(problems.size ? 1 : 0);

/* ---------- the test page in Chrome ---------- */
const { main, check, BASE, wait } = await import('./browser.mjs');
await main(async (b) => {
  check(!problems.size, `${problems.size} problems in words and rules, see above`);
  const load = async (w, h, more) => { await b.size(w, h, w < 1000); await b.go(`${BASE}credits/`); await b.go(`${BASE}fight/?seed=5${more}`); await b.until('window.test', 'the test page'); };
  const BOX = `const box = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, over = (p, q) => p[0] < q[2] - 1 && q[0] < p[2] - 1 && p[1] < q[3] - 1 && q[1] < p[3] - 1;`;
  for (const [w, h, more] of [[390, 844, '&phone'], [360, 640, '&phone'], [844, 390, '&phone&night'], [1280, 740, '']]) {
    await load(w, h, more);
    const r = await b.run(`${BOX} const out = { calls: 0, triangles: 0, bad: [], small: 99, ends: {} }, { fight } = test, q = (s) => [...document.querySelectorAll('#fight ' + s)].filter((e) => e.getClientRects().length);
      const count = () => { const a = test.draw(0), all = [a.calls, a.triangles], on = fight.group.visible; fight.group.visible = false; const c = test.draw(0); fight.group.visible = on; out.calls = Math.max(out.calls, all[0] - c.calls); out.triangles = Math.max(out.triangles, all[1] - c.triangles); };
      const layout = () => { const [bubble] = q(':scope > .bubble'), buttons = q('button'), all = [bubble, ...buttons, ...q('.replies .bubble')].filter(Boolean).map(box);
        for (const e of [bubble, ...buttons]) if (e) { const c = box(e); if (c[0] < 0 || c[1] < 0 || c[2] > innerWidth || c[3] > innerHeight) out.bad.push('off the screen: ' + e.textContent); if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) out.bad.push('text does not fit: ' + e.textContent); }
        all.forEach((p, i) => all.slice(i + 1).forEach((o) => { if (over(p, o)) out.bad.push('one over the other in ' + fight.state); }));
        for (const e of buttons) out.small = Math.min(out.small, e.getBoundingClientRect().height); };
      for (let turn = 0; turn < 24; turn++) { test.crash(test.kinds[turn % 6]); test.stop(); let was = '';
        for (let t = 0; t < 30 && fight.state !== 'idle'; t += 1 / 30) { test.step(1 / 30); if (fight.state === 'ask' && fight.bout.time > 1) { const k = 1 + fight.bout.now.replies.findIndex((a) => a.good === (turn % 4 < 2)); fight.answer(k); } if (Math.round(t * 30) % 9 === 0) count(); const key = fight.state + fight.bout.round; if (key !== was) { was = key; await new Promise((d) => setTimeout(d)); layout(); } }
        out.ends[fight.result.how] = 1; }
      out.bad = [...new Set(out.bad)].slice(0, 4); out.ends = Object.keys(out.ends).length; return out;`);
    console.log(`${`${w}x${h}`.padEnd(10)}at most ${r.calls} draw calls, ${r.triangles} triangles, buttons at least ${Math.round(r.small)} px high`);
    if (w < 1000) { check(r.calls <= 6, `${w}x${h}: ${r.calls} draw calls`); check(r.triangles <= 14000, `${w}x${h}: ${r.triangles} triangles`); }
    else check(r.calls <= 6, `laptop: ${r.calls} draw calls`);
    check(!r.bad.length, `${w}x${h}: ${r.bad.join(' | ')}`); check(r.small >= 48, `${w}x${h}: a button is ${r.small} px high`); check(r.ends === 4, `${w}x${h}: ${r.ends} of 4 endings seen`);
  }

  // Keys, in real time
  await load(1280, 740, ''); const state = () => b.run('return test.fight.state'), answered = () => b.run('return test.fight.bout.marks.length'), press = async (key, more = {}) => { for (const type of ['keyDown', 'keyUp']) await b.send('Input.dispatchKeyEvent', { type, key, code: more.code ?? key, windowsVirtualKeyCode: more.vk ?? 0, ...(more.text && type === 'keyDown' ? { text: more.text } : {}) }); };
  await b.run("document.querySelector('#kinds button').focus(); test.crash('auto')");
  await b.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'w', code: 'KeyW', autoRepeat: true }); check(await state() === 'out', 'the gas still held from the crash ends the fight');
  await b.until("test.fight.state === 'ask'", 'the first question', 5);
  const heard = await b.run("return document.querySelector('#fight [role=status]').textContent"); check(/1: .+2: /.test(heard), `a screen reader does not hear the answers: ${heard}`);
  await wait(900); await press('Tab', { vk: 9 }); const tabbed = await b.run("return { on: document.activeElement.closest('.replies') !== null, time: test.fight.bout.time }"); check(tabbed.on, 'Tab does not go to the answers'); check(tabbed.time < 0.7, 'the time does not start again for Tab');
  await wait(300); await press('Enter', { vk: 13, text: '\r' }); check(await answered() === 1, 'Enter on an answer does nothing');
  await b.until("test.fight.state === 'ask' || test.fight.state === 'end'", 'the second question', 5); await wait(450); await press('2'); check(await answered() === 2, 'the key 2 does nothing');
  const ended = await state() === 'end'; await press('Escape', { vk: 27 }); check(await state() === (ended ? 'over' : 'chase'), 'Escape does not leave');
  await b.until("document.querySelector('#fight').hidden", 'the panel is gone', 3); await b.until('!document.querySelector("#menu").hidden', 'the end', 12);
  // A finger on the way out
  await b.run("test.crash('car')"); await wait(1000); await b.run("document.querySelector('#fight .run').click()"); check(await state() === 'chase', 'the button does not leave'); check(await b.run("return document.querySelector('#fight').hidden"), 'the panel stays after leaving'); check(await b.run('return test.fight.result.left && test.fight.result.rupees === 0'), 'leaving costs money');

  // Calm: nothing spins, twice the time
  await load(390, 844, '&phone&calm');
  const calm = await b.run(`test.crash('scooter2'); test.stop(); const { fight } = test; let limit = 0, moved = 0, last = null; for (let t = 0; t < 40 && fight.state !== 'idle'; t += 1 / 30) { test.step(1 / 30); test.draw(1 / 30); if (fight.state === 'ask') limit = Math.max(limit, fight.bout.limit); if (fight.holds) { const e = JSON.stringify(fight.view(.46)); if (last && e !== last) moved++; last = e; } } return { limit, moved, how: fight.result.how }`);
  check(calm.limit > 6 && !calm.moved && calm.how === 'slap', `calm: ${JSON.stringify(calm)}`);
  const rest = await b.run(`test.crash('car'); test.stop(); test.step(1); test.fight.rest(); const a = test.draw(0).calls; test.fight.group.visible = false; return { extra: a - test.draw(0).calls, panel: document.querySelector('#fight').hidden, kept: localStorage.length + sessionStorage.length + document.cookie.length, hidden: document.querySelector('meta[name=robots]').content }`);
  check(!rest.extra && rest.panel && !rest.kept && /noindex/.test(rest.hidden), `at rest: ${JSON.stringify(rest)}`);

  // A phone four times slower than this computer
  await load(390, 844, '&phone'); await b.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const f = await b.run(`test.crash('car'); test.stop(); const all = [], own = []; let last = 0; await new Promise((done) => { const f = (now) => { if (last) all.push(now - last); last = now; const t = performance.now(); if (test.fight.state === 'ask' && test.fight.bout.time > 1.5) test.fight.answer(1); test.step(1 / 60); test.draw(1 / 60); own.push(performance.now() - t); if (all.length < 560) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); }); const at = (l, p) => l.sort((x, y) => x - y)[Math.floor(l.length * p)]; return { mid: at(all, .5), slow: at(all, .95), own: at(own, .5), ownSlow: at(own, .95) }`);
  console.log(`frames    ${f.mid.toFixed(1)} ms (95%: ${f.slow.toFixed(1)}), of which work ${f.own.toFixed(1)} ms (95%: ${f.ownSlow.toFixed(1)}), 4 times slower`);
  check(f.slow <= 17.5, `95% of frames take up to ${f.slow.toFixed(1)} ms`);
});
