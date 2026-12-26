// Checks life on the footpath (jaipur-3d-map/footpath/), in parts that can run at the same time:
//   node tools/3d-tiles/check-footpath.mjs             all of it, about a minute
//   node tools/3d-tiles/check-footpath.mjs drives 400  only the drives without a screen, so many
//   node tools/3d-tiles/check-footpath.mjs chrome      only the test page in Chrome: triangles, draw calls, errors, frame times
// The drives go over the street's real ground (ground.mjs) with five kinds of driver, each in a process of its own: that nothing stands
// in the lane or in a wall, that there is a way past, that nobody is ever touched, and that nothing is left behind.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [part = 'all', ...more] = process.argv.slice(2), self = fileURLToPath(import.meta.url), angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const to = (me, u, v) => Math.max(-1, Math.min(1, angle(Math.atan2(v - me.v, u - me.u) - me.h) * 3));
const nearest = (me, list, most) => { let best = null, least = most; for (const o of list) { const x = (o.u - me.u) * Math.cos(me.h) + (o.v - me.v) * Math.sin(me.h), far = Math.hypot(o.u - me.u, o.v - me.v); if (x > -0.5 && far < least) { least = far; best = o; } } return best; };
const DRIVERS = {
  'straight through': () => ({ wheel: 0 }),
  'aims at people': (me, s) => { const p = nearest(me, s.people, 30); return { wheel: p ? to(me, p.u, p.v) : 0 }; },
  'turns late': (me, s) => { const p = nearest(me, s.people, 7); return { wheel: p ? to(me, p.u, p.v) : 0.25 }; }, // away at first, and at them in the last moment
  'back and forth': (me, s, t) => ({ wheel: Math.sin(t * 2.1), brake: t % 5 > 3.6 }), // also backwards
  'creeps': (me, s) => { const p = nearest(me, s.people, 20); return { wheel: p ? to(me, p.u, p.v) : 0, top: 2.2 }; },
};

async function drives(name, many) {
  const { streetOf } = await import('./ground.mjs'), { ground, standing } = await streetOf(), F = '../../jaipur-3d-map/footpath/';
  const { createSums } = await import(`${F}sums.js`), { createBikes } = await import(`${F}bikes.js`), { createStandIn } = await import(`${F}stand-in.js`), { ORDER, FIRST, SQUARES, FIRST_SQUARES, STALLS } = await import(`${F}stalls.js`), { gapTo } = await import('../../jaipur-3d-map/events/common.js'), { headOf, still } = await import(`${F}poses.js`), { inside, free, passable } = await import('./place-footpath.mjs');
  const out = { name, moments: {}, near: 9, bird: 9, late: 0, low: 9, hit: 0, fled: 0, up: 0, bill: [], slow: 0, problems: [], rare: 0, bikes: 0 }, wrong = (what, seed, at) => { if (out.problems.length < 12 && !out.problems.some((p) => p.startsWith(what))) out.problems.push(`${what} (drive ${seed}, ${at})`); };
  const parked = standing.filter((s) => s[4] === 0.85).map((s) => ({ u: -s[1], v: s[0], h: Math.atan2(s[2], -s[3]), home: [-s[1], s[0]] }));
  for (let seed = 1; seed <= many; seed++) {
    let k = seed * 7919 + name.length; const rnd = () => { k = (k * 1664525 + 1013904223) >>> 0; return k / 4294967296; };
    const nth = 1 + seed % 8, calm = seed % 5 === 0, sums = createSums({ ground, rnd, calm, odds: 0.5 }), bikes = createBikes({ list: parked, rnd, calm }), auto = createStandIn({ ground, bikes: bikes.bikes }), { me } = auto, dt = [1 / 60, 1 / 30, 0.05][seed % 3];
    sums.begin({ ride: nth });
    if (sums.names.join() !== [...ORDER.slice(0, FIRST - 1 + nth), ...SQUARES.slice(0, FIRST_SQUARES - 1 + nth)].join()) wrong(`the kinds of ride ${nth} are ${sums.names}`, seed, '');
    if (sums.stalls.length < 18) wrong(`only ${sums.stalls.length} stalls`, seed, '');
    if (sums.fresh && !sums.stalls.some((s) => s.kind === sums.fresh)) wrong(`the new ${sums.fresh} is nowhere`, seed, '');
    for (const s of sums.stalls) {
      const at = `${s.kind} at ${s.u}, ${s.v}`;
      if (s.open) { if (ground.room(s.u, s.v) < 0.8 || inside(s.u, s.v) < 1.5) wrong('stands in a wall or in the lane', seed, at); } else if (!free(ground, s.u, s.v, s.h, s.deep, s.long)) wrong('stands in a wall or in the lane', seed, at);
      if (!s.open && !passable(ground, s.u, s.v, s.h, s.deep, s.long)) wrong('no way past', seed, at);
      for (const p of s.people) if (ground.room(p.u, p.v) < 0.2 || inside(p.u, p.v) < 0.3) wrong(`${p.role} stands in a wall or in the lane`, seed, at);
      if (s.people.some((p) => p.cool)) { out.rare++; if (nth < 3) wrong('the one who stays seated comes too early', seed, at); }
    }
    // Before one stall after the other, along the shops, or at one of the rows of scooters
    for (let go = 0; go < 5; go++) {
      const s = sums.stalls[Math.floor(rnd() * sums.stalls.length)], b = parked[Math.floor(rnd() * parked.length)], rows = go === 4, way = rnd() < 0.5 ? 1 : -1, h = rows ? b.h + Math.PI / 2 : s.h + way * Math.PI / 2 + (rnd() - 0.5) * 0.3, target = rows ? b : s; let from = 16;
      while (from > 7 && !auto.free(target.u - Math.cos(h) * from, target.v - Math.sin(h) * from, h)) from -= 0.5;
      if (from <= 7) continue;
      const top = [6, 9, 11, 14.5][Math.floor(rnd() * 4)]; auto.put(target.u - Math.cos(h) * from, target.v - Math.sin(h) * from, h, top * 0.7);
      let clear = false, draped = 0; const was = new Map();
      for (let t = 0; t < 8; t += dt) {
        auto.step(dt, { top, ...DRIVERS[name](me, sums, t) }, sums.left * bikes.left);
        const began = performance.now(); sums.step(dt, me); bikes.step(dt, me); out.slow = Math.max(out.slow, seed > 3 ? performance.now() - began : 0);
        const at = `${t.toFixed(1)} s, ${me.u.toFixed(0)}, ${me.v.toFixed(0)}, ${me.speed.toFixed(1)} m/s, ride ${nth}`;
        for (const { moment } of [...sums.said, ...bikes.said]) { out.moments[moment] = (out.moments[moment] ?? 0) + 1; if (!/^footpath-/.test(moment)) wrong(`a moment called ${moment}`, seed, at); }
        for (const p of sums.people) {
          const gap = gapTo(me, p.u, p.v) - 0.2;
          if (![p.u, p.v, p.y, p.h, ...(p.limbs ?? [])].every(Number.isFinite)) wrong(`${p.role} is nowhere at ${p.state}`, seed, at);
          if (p.state !== 'calm' && p.limbs) { // nobody may look dead: never flat, never still, and up in arms within a second
            const head = headOf(p.limbs, p.sink), old = was.get(p); out.low = Math.min(out.low, head); if (head < 0.62 || p.limbs[8] > 0.9 || p.limbs[8] < -0.6) wrong(`${p.role} lies flat at ${p.state}: head ${head.toFixed(2)} m, leans ${p.limbs[8].toFixed(2)}`, seed, at);
            const quiet = old && still(old.limbs, p.limbs) ? old.quiet + dt : 0; if (quiet > 0.12 && !calm) wrong(`${p.role} is still at ${p.state}`, seed, at);
            const since = p.state === 'fly' || p.state === 'up' || p.state === 'lift' || p.state === 'float' || p.state === 'drop' ? 0 : p.state === 'land' ? (old?.since ?? 0) + dt : 0; out.late = Math.max(out.late, since); was.set(p, { limbs: [...p.limbs], since, quiet });
            if (since > 0.8) wrong(`${p.role} needs ${since.toFixed(1)} s to find his feet`, seed, at);
          }
          if (!clear) continue; // put down on top of somebody: they get a moment to leave
          if (p.y < 1.8) { out.near = Math.min(out.near, gap); if (gap < 0) wrong(`touches ${p.role}, who is at ${p.state}`, seed, at); }
          if (p.y < 0.2 && !(p.state === 'fly' && p.to.how === 'leap') && ground.room(p.u, p.v) < 0.03) wrong(`${p.role} is in a wall at ${p.state}`, seed, at);
        }
        if (clear) for (const s of sums.stalls) if (s.awake) for (const o of s.birds) { if (o.y < 1.9) { const gap = gapTo(me, o.u, o.v) - 0.15; out.bird = Math.min(out.bird, gap); if (gap < 0) wrong('touches a pigeon', seed, at); } if (![o.u, o.v, o.y, o.h, o.tilt].every(Number.isFinite) || o.y > 22) wrong('a pigeon is nowhere', seed, at); }
        if (t > 0.3) clear = true;
        for (const s of sums.stalls) if (s.awake) for (const o of s.parts) { if (o.on > 0) draped++; if (![o.u, o.v, o.y, o.h, o.tilt].every(Number.isFinite)) wrong(`${o.look} is nowhere`, seed, at); if (o.y < -0.05 || (o.y > 14 && !o.rises && !o.bird)) wrong(`${o.look} at ${o.y.toFixed(1)} m`, seed, at); }
      }
      if (draped * dt > 3.9) wrong(`cloth over the windscreen for ${(draped * dt).toFixed(1)} s`, seed, '');
    }
    for (const s of sums.stalls) { if (s.hit) out.hit++; for (const p of s.people) { if (p.state !== 'calm') out.fled++; if (p.state === 'up') out.up++; } }
    out.bikes += bikes.bikes.filter((b) => b.way).length; out.bill.push(sums.bill + bikes.bill);
    if (sums.boxes.length !== sums.stalls.filter((s) => !s.hit && !s.birds.length).length) wrong('boxes of what is gone', seed, '');
    sums.rest(); bikes.reset(); if (sums.stalls.length || sums.people.length || sums.boxes.length || sums.bill || bikes.moving.length || bikes.bikes.some((b) => b.tilt || b.u !== b.home[0])) wrong('something is left after rest()', seed, '');
  }
  for (const [k, S] of Object.entries(STALLS)) { const all = S.parts().reduce((sum, o) => sum + o.cost, 0); if (all < 50 || all > 800) wrong(`${k} costs ₹${all}`, 0, ''); }
  if (!Object.keys(STALLS).every((k) => ORDER.includes(k) || SQUARES.includes(k))) wrong('a stall that never comes', 0, '');
  return out;
}

/* ---------- the test page in Chrome ---------- */
const PAGES = {
  phone: (b, h) => counts(b, h, 390, 844, '&phone'), both: (b, h) => counts(b, h, 844, 390, '&phone&night&events'), laptop: (b, h) => counts(b, h, 1280, 740, ''),
  calm: async (b, { check, BASE }) => {
    await load(b, BASE, 390, 844, '&phone&calm');
    const r = await b.run(`const { footpath: f, renderer } = test; test.stop(); test.begin('pots'); test.stop(); const m = f.group.parent.children.filter((c) => /ikes/.test(c.userData.layer ?? '')), sum = () => m.map((c) => c.geometry.attributes.position.array.reduce((a, x, i) => (a + x * (1 + i % 7)) % 1e6, 0)).join(), was = sum();
      test.begin('scooters'); test.stop(); for (let t = 0; t < 3; t += 1 / 30) { test.step(1 / 30); test.draw(1 / 30); } const fell = f.bikes.bikes.filter((c) => c.way).length, other = sum() !== was; f.rest(); const back = sum() === was, all = test.draw(0).calls; f.group.visible = false;
      return { fell, other, back, extra: all - test.draw(0).calls, boxes: f.boxes.length, kept: localStorage.length + sessionStorage.length + document.cookie.length, hidden: document.querySelector('meta[name=robots]').content }`);
    check(r.fell > 3 && r.other, `scooters do not fall: ${JSON.stringify(r)}`); check(r.back, 'the scooters do not stand up again as they were'); check(r.extra === 0 && r.boxes === 0, `at rest something is still there: ${JSON.stringify(r)}`); check(r.kept === 0, 'the page keeps something'); check(/noindex/.test(r.hidden), 'the page may be indexed');
    return `calm      ${r.fell} scooters fell and stand again, nothing at rest, nothing kept`;
  },
  frames: async (b, { check, BASE }) => { // a phone four times slower than this computer
    await load(b, BASE, 390, 844, '&phone&events'); await b.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const out = [];
    for (const kind of ['chai', 'fruit', 'scooters']) {
      const r = await b.run(`test.stop(); test.begin('${kind}'); test.stop(); const own = [], all = []; let last = 0; const { footpath: f } = test, step = f.step; f.step = (...a) => { const t = performance.now(); step.apply(f, a); own.push(performance.now() - t); };
        await new Promise((done) => { const g = (now) => { if (last) all.push(now - last); last = now; test.step(1 / 60); test.draw(1 / 60); if (all.length < 300) requestAnimationFrame(g); else done(); }; requestAnimationFrame(g); }); f.step = step;
        const t0 = performance.now(); f.begin(); const start = performance.now() - t0, at = (l, p) => l.sort((x, y) => x - y)[Math.floor(l.length * p)]; return { mid: at(all, .5), slow: at(all, .95), own: at(own, .5), most: at(own, .95), start }`);
      out.push(`${kind} ${r.mid.toFixed(1)} ms a frame (95%: ${r.slow.toFixed(1)}), footpath ${r.own.toFixed(1)} ms (${r.most.toFixed(1)}), begin() ${r.start.toFixed(0)} ms`);
      check(r.own < 5, `${kind}: the footpath alone takes ${r.own.toFixed(1)} ms of a frame`); check(r.mid < 34, `${kind}: ${r.mid.toFixed(1)} ms a frame`);
    }
    return `frames    ${out.join('\n          ')}`;
  },
};
async function load(b, BASE, w, h, more) { await b.size(w, h, w < 1000); await b.go(`${BASE}footpath/?bare&plain&seed=5${more}`); await b.until('window.test', 'the test page', 60); }
// Past every kind, looked at eight times a second: what footpath/ draws at most, and what it adds when the events draw its people.
// With events: every kind with every pair of events that can meet, each time with other people. Then again the heaviest ones, SEEDS times each
const SEEDS = 12, FIRST = +(process.env.SEED ?? Math.floor(Math.random() * 1e6)); // other people each time. SEED=... repeats a run
async function counts(b, { check, BASE }, w, h, more) {
  await load(b, BASE, w, h, more);
  const r = await b.run(`const most = { things: 0, triangles: 0, calls: 0, own: 0, goods: 0, bare: 0, at: '', busiest: '', gone: Infinity, goneAt: '', runs: 0 }, seen = {}, f = test.footpath, e = test.events, kinds = [...Object.keys(f.sums.STALLS), 'scooters'], WHERE = { cow: 200, baraat: 200, pothole: 200, convoy: 225, scooter: 190, erickshaw: 200, monkey: 210 }, also = e ? e.kinds.filter((k) => WHERE[k]) : [];
    test.stop();
    const run = (kind, seed, events) => { test.reseed(seed); test.begin(kind); test.stop(); let n = 0, top = 0; most.runs++;
      if (e) { e.rest(); const p = test.route.find(test.auto.me.u, test.auto.me.v); Object.assign(test.auto.me, { s: p.s, d: p.d }); for (const one of events) e.start(one, test.auto.me); }
      while (n < 150) { test.step(1 / 30); if (n++ % 4) continue;
        const all = { ...test.draw(1 / 30) }, own = f.triangles, on = [f.group.visible, e?.group.visible]; f.group.visible = false; const gone = { ...test.draw(0) }; if (e) e.group.visible = false; const bare = { ...test.draw(0) }; f.group.visible = on[0]; if (e) e.group.visible = on[1];
        const calls = all.calls - bare.calls, triangles = all.triangles - bare.triangles, now = kind + (e ? '+' + e.active.map((a) => a.kind).join('+') : '') + ', seed ' + seed;
        top = Math.max(top, triangles); seen[kind] = Math.max(seen[kind] ?? 0, own); if (triangles > most.triangles) { most.triangles = triangles; most.at = now; } if (calls > most.calls) { most.calls = calls; most.busiest = now; } most.own = Math.max(most.own, all.calls - gone.calls); most.goods = Math.max(most.goods, own);
        if (e) { const things = own + e.group.children.reduce((sum, m) => sum + (m.isMesh && m.visible ? m.count * m.geometry.index.count / 3 : 0), 0); most.things = Math.max(most.things, things); if (e.missing !== null && e.missing < most.gone) { most.gone = e.missing; most.goneAt = now; } } }
      return top; };
    if (!e) for (const [k, kind] of kinds.entries()) run(kind, 100 + k, []);
    else { const list = []; let seed = ${FIRST}; for (const kind of kinds) also.forEach((one, k) => { for (const two of also.slice(k + 1)) { const events = [one, two]; seed++; list.push([run(kind, seed, events), kind, events]); } });
      for (const [, kind, events] of list.sort((x, y) => y[0] - x[0]).slice(0, 15)) for (let k = 0; k < ${SEEDS}; k++) run(kind, seed++, events); }
    return { most, seen, kinds }`);
  if (w < 1000) { check(r.most.triangles <= 25000, `${r.most.triangles} triangles on a phone (${r.most.at})`); check(r.most.calls <= 10, `${r.most.calls} draw calls on a phone (${r.most.busiest})`); }
  check(r.kinds.every((k) => k === 'scooters' || r.seen[k]), `not seen: ${r.kinds.filter((k) => !r.seen[k])}`);
  if (/events/.test(more)) { check(r.most.own <= 1, `${r.most.own} draw calls more for the stalls`); check(r.most.gone === null || r.most.gone >= 25, `somebody ${r.most.gone?.toFixed(0)} m off is not drawn, for want of triangles (${r.most.goneAt})`); } // events/draw.js leaves out the farthest when there is no room
  return `${`${w}x${h}`.padEnd(10)}${/events/.test(more) ? 'with events: ' : ''}at most ${r.most.triangles} triangles (${r.most.at}), of them stalls ${r.most.goods}, ${r.most.calls} draw calls (${r.most.busiest})${r.most.things ? `. ${r.most.runs} runs from SEED=${FIRST}. Without the people at most ${r.most.things}. ${r.most.gone === null || r.most.gone === Infinity ? 'Nobody left out' : `The nearest one left out: ${r.most.gone.toFixed(0)} m off (${r.most.goneAt})`}` : ''}`;
}

if (part === 'page') {
  const helper = await import('./browser.mjs'), leave = (error) => { if (error?.code === 'ENOTEMPTY') process.exit(process.exitCode ?? 0); throw error; }; // Chrome still wrote to its folder while it was deleted. That says nothing about the page
  process.on('uncaughtException', leave); process.on('unhandledRejection', leave);
  await helper.main(async (b) => { try { console.log(await PAGES[more[0]](b, helper)); } catch (error) { process.exitCode = 1; throw error; } const close = b.close; b.close = () => close.call(b).catch((error) => { if (error.code !== 'ENOTEMPTY') throw error; }); });
}
if (part === 'one') { process.stdout.write(JSON.stringify(await drives(more[0], +more[1]))); process.exit(0); }
let bad = 0;
const node = (args) => new Promise((done) => { const p = spawn(process.execPath, [self, ...args], { stdio: ['ignore', 'pipe', 'inherit'] }); let text = ''; p.stdout.on('data', (d) => { text += d; }); p.on('close', (code) => done({ code, text })); });
async function allDrives(many) {
  const folder = mkdtempSync(join(tmpdir(), 'footpath-')), { streetOf } = await import('./ground.mjs'); await streetOf(join(folder, 'ground')); process.env.GROUND = join(folder, 'ground'); // once for all
  const each = Math.ceil(many / Object.keys(DRIVERS).length), all = await Promise.all(Object.keys(DRIVERS).map((name) => node(['one', name, each]))), moments = {}; let rare = 0; rmSync(folder, { recursive: true, force: true });
  console.log(`${'driver'.padEnd(20)}stalls hit  people fled  scooters  bill (middle)  nearest   pigeon    head      slowest step`);
  for (const { code, text } of all) {
    if (code) { bad++; console.log('  NOT RIGHT  a process stopped'); continue; }
    const o = JSON.parse(text); rare += o.rare; for (const [k, n] of Object.entries(o.moments)) moments[k] = (moments[k] ?? 0) + n;
    console.log(`${o.name.padEnd(20)}${String(o.hit).padEnd(12)}${String(o.fled).padEnd(13)}${String(o.bikes).padEnd(10)}${`₹${o.bill.sort((a, b) => a - b)[o.bill.length >> 1]}`.padEnd(15)}${[o.near, o.bird, o.low].map((x) => `${x.toFixed(2)} m`.padEnd(10)).join('')}${o.slow.toFixed(1)} ms${o.problems.map((p) => `\n  NOT RIGHT  ${p}`).join('')}`); bad += o.problems.length;
  }
  console.log(`${each * all.length} rides, five drives in each. ${Object.entries(moments).map(([k, n]) => `${k.slice(9)} ${n}`).join(', ')}. The one who stays seated: ${rare}`);
}
async function allPages() { for (const names of [['phone', 'both', 'laptop', 'calm'], ['frames']]) for (const { code, text } of await Promise.all(names.map((name) => node(['page', name])))) { process.stdout.write(text); if (code) bad++; } }
if (part === 'all' || part === 'drives') await allDrives(+(more[0] ?? 200));
if (part === 'all' || part === 'chrome') await allPages();
console.log(`${bad} problem${bad === 1 ? '' : 's'}`);
process.exit(bad ? 1 : 0);
