// Checks what happens on the road (jaipur-3d-map/events/), in parts that can run at the same time:
//   node tools/3d-tiles/check-events.mjs             all of it, about a minute
//   node tools/3d-tiles/check-events.mjs rides 400   only the rides without a screen, so many
//   node tools/3d-tiles/check-events.mjs chrome      only the test page in Chrome: triangles, draw calls, errors, frame times
// The rides go with seven kinds of driver, each in a process of its own. Everything is checked at every step: when things happen, that the road is
// never blocked for long, that nobody is hit, that nothing moves into you, and that nothing is left behind.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const [part = 'all', ...more] = process.argv.slice(2), self = fileURLToPath(import.meta.url);
const DRIVERS = {
  'hands off': () => ({ to: 0, careful: true }),
  'goes round': (t, r, { me }, boxes, route) => ({ to: round(me, boxes, route), careful: true, horn: t % 0.6 < 0.017 }),
  'keeps left': () => ({ to: -9, careful: true, fast: true }),
  'keeps right': () => ({ to: 9, careful: true, fast: true }),
  'full gas': () => ({ to: 0, fast: true }), // brakes for nothing: animals and vehicles stop it, people have to jump
  'dares': (t, r, { me }, boxes, route, actors, active) => { const gap = active.find((e) => e.kind === 'convoy' && e.open); return { to: gap ? gap.open * 9 : 0, careful: true, fast: true }; }, // takes the gap in the convoy
  'aims at people': (t, r, { me }, boxes, route, actors) => { let to = 0, least = 30; for (const p of actors) { const on = route.ahead(me.s, p.s); if (p.body && p.body < 0.32 && on > 2 && on < least) { least = on; to = p.d; } } return { to, fast: true }; },
};
// The freest way past what is ahead
function round(me, boxes, route) {
  const [a, b] = route.sides(me.s + 6); let best = 0, most = -1;
  for (let d = a; d <= b; d += 0.3) { let free = 26; for (const o of boxes) { const on = route.ahead(me.s, o.s), turn = o.h - route.at(o.s)[2], wide = o.wide * Math.abs(Math.cos(turn)) + o.long * Math.abs(Math.sin(turn)); if (on > -3 && on < free && Math.abs(o.d - d) < wide + 0.95) free = Math.max(0, on); } free -= Math.abs(d - me.d) * 1.2; if (free > most) { most = free; best = d; } }
  return best;
}

async function rides(name, many) {
  const { createRoute } = await import('../../jaipur-3d-map/drive/route.js'), { createSums, KINDS } = await import('../../jaipur-3d-map/events/sums.js'), { createStandIn } = await import('../../jaipur-3d-map/events/stand-in.js');
  const { gapOf, gapTo, mine, PASS } = await import('../../jaipur-3d-map/events/common.js');
  const route = createRoute(), out = { name, count: {}, first: [], gaps: [], blocked: 0, stood: 0, near: 9, touches: 0, short: [], shortTime: [], firstRides: 0, both: 0, debuts: 0, debut: 0, rare: 0, late: 0, time: [], problems: [], moments: {} }, blind = !DRIVERS[name](0, Math.random, { me: { s: 0, d: 0 } }, [], route, [], []).careful;
  const wrong = (what, seed, at) => { if (out.problems.length < 12 && !out.problems.some((p) => p.startsWith(what))) out.problems.push(`${what} (ride ${seed}, ${at})`); };
  for (let seed = 1; seed <= many; seed++) {
    let k = seed * 7919 + name.length; const rnd = () => { k = (k * 1664525 + 1013904223) >>> 0; return k / 4294967296; };
    const short = seed % 2 === 0, long = short ? 50 : 80, drop = short ? 846 : 1003, nth = 1 + seed % 8; // half of the rides are short, and all go from the first ride of a visit to the eighth
    const ride = createStandIn({ route, drop }), sums = createSums({ route, rnd, calm: seed % 5 === 0, keep: [548, route.wrap(drop)], odds: 0.4 }), { me } = ride, dt = [1 / 60, 1 / 30, 0.05][seed % 3];
    sums.begin({ ride: nth, seconds: long });
    const least = 4.2 + long * 0.1 - 0.7, came = {}, order = Object.keys(KINDS); let cab = false;
    if (sums.kinds.join() !== order.slice(0, 2 + nth).join()) wrong(`the kinds of ride ${nth} are ${sums.kinds}`, seed, '');
    let t = 0, last = '', noticed = 0, blocked = 0, stood = 0, hooted = false;
    while (!ride.done && t < 240) {
      const boxes = sums.boxes, hand = DRIVERS[name](t, rnd, ride, boxes, route, sums.actors, sums.active), at = () => `${t.toFixed(1)} s, ${me.s.toFixed(0)} m, ${sums.active.map((e) => e.kind).join('+')}`;
      if (hand.horn && !hooted) sums.horn();
      hooted = !!hand.horn;
      ride.step(dt, hand, blind ? boxes.filter((b) => !['baraat', 'police', 'astronaut', 'fare'].includes(b.kind) || b.long > 1) : boxes);
      if (ride.touched) out.touches++;
      const box = mine(me), was = new Map(sums.actors.map((a) => [a, a.long ? gapOf(box, a) : 9]));
      sums.step(dt, me); t += dt;
      const home = ride.along > drop - 60; // nearly there: nothing new has to happen
      for (const { moment } of sums.said) { out.moments[moment] = (out.moments[moment] ?? 0) + 1; if (sums.kinds.includes(moment)) { // something new
        out.count[moment] = (out.count[moment] ?? 0) + 1; came[moment] = true;
        if (!noticed) { out.first.push(t); if (t > long * 0.1 + 0.1) wrong('the first thing comes late', seed, at()); } else { const most = Math.max(4.2 + long * 0.133 + 2, last === 'convoy' ? 17.5 : 0); (short ? out.short : out.gaps).push(t - noticed); if ((t - noticed > most && !home) || t - noticed < least) wrong(`${(t - noticed).toFixed(1)} s between two things`, seed, at()); }
        if (moment === last) wrong(`${moment} twice in a row`, seed, at());
        last = moment; noticed = t;
      } }
      if (noticed && t - noticed > 18 && !home) wrong('nothing happens for 18 s', seed, at());
      if (sums.active.some((e) => e.kind === 'cab')) { if (!cab && nth < 3) wrong('the rare one comes too early', seed, at()); cab = true; }
      for (const a of sums.actors) {
        if (a.body && !a.riding) { const g = gapTo(me, a.u, a.v) - (a.long > 1 ? 0 : a.body); if (a.y < 1) out.near = Math.min(out.near, a.long > 1 ? gapOf(box, { ...a, long: a.long - 0.25, wide: a.wide - 0.12 }) : g); if (a.y < 1 && (a.long > 1 ? gapOf(box, { ...a, long: a.long - 0.25, wide: a.wide - 0.12 }) < 0 : g < 0)) wrong(`hits ${a.role ?? a.what}`, seed, at()); }
        if (a.long && was.has(a)) { const g = gapOf(box, a); if (g < 0 && g < was.get(a) - 1e-4 && a.long > 1) wrong(`${a.what} moves into you`, seed, at()); }
        if (![a.u, a.v, a.h, a.y, a.s, a.d].every(Number.isFinite)) wrong(`${a.what} is nowhere`, seed, at());
      }
      // Is there a way past everything within 14 m? What moves as fast as you does not count
      const [a, b] = route.sides(me.s + 6), now = sums.boxes.filter((o) => { const on = route.ahead(me.s, o.s); return on > 0 && on < 14 && Math.abs(o.speed) < 3; });
      let open = !now.length;
      const spans = now.map((o) => { const turn = o.h - route.at(o.s)[2]; return [o.d, o.wide * Math.abs(Math.cos(turn)) + o.long * Math.abs(Math.sin(turn)) + PASS - 0.12]; });
      for (let d = a; d <= b && !open; d += 0.1) open = spans.every(([c, wide]) => Math.abs(c - d) >= wide);
      blocked = open ? 0 : blocked + dt; out.blocked = Math.max(out.blocked, blocked);
      if (blocked > 8.3) wrong('the road is blocked for more than 8 s', seed, at());
      stood = Math.abs(me.speed) < 0.3 && !ride.waits ? stood + dt : 0; out.stood = Math.max(out.stood, stood);
      if (stood > 10) wrong('you stand for 10 s', seed, at());
      const stale = sums.active.find((e) => route.ahead(me.s, e.s) < -32 && !e.cars); if (stale) wrong(`${stale.kind} stays behind`, seed, at());
      if (sums.active.filter((e) => e.kind !== 'cab' && route.ahead(me.s, e.s) > -5).length > 3) wrong('too much at once', seed, at());
    }
    if (!ride.done) wrong('does not get there', seed, `${me.s.toFixed(0)} m`);
    (short ? out.shortTime : out.time).push(t);
    if (nth === 1) { out.firstRides++; if (came.cow && came.baraat) out.both++; } else if (nth < 6) { out.debuts++; if (came[order[1 + nth]]) out.debut++; }
    if (cab) out.rare++;
    sums.rest(); if (sums.actors.length || sums.boxes.length || sums.lift) wrong('something is left after rest()', seed, '');
  }
  return out;
}

/* ---------- the test page in Chrome ---------- */
const PAGES = { // each in a browser of its own
  phone: (b, h) => counts(b, h, 390, 844, '&phone'), sideways: (b, h) => counts(b, h, 844, 390, '&phone&night'), laptop: (b, h) => counts(b, h, 1280, 740, ''),
  calm: async (b, { check, BASE }) => {
    await load(b, BASE, 390, 844, '&phone&calm');
    const kinds = await b.run('return test.events.kinds');
    for (const kind of kinds) check(await b.run(`test.begin('${kind}'); test.stop(); for (let t = 0; t < 9; t += 1 / 30) { test.step(1 / 30); test.draw(1 / 30); } return test.events.triangles > 0 || !test.events.active.length`), `${kind} with calm: nothing is drawn`);
    const rest = await b.run(`test.begin('baraat'); test.stop(); test.step(.02); test.draw(); test.events.rest(); const all = test.draw().calls; test.events.group.visible = false; return { extra: all - test.draw().calls, drawn: test.events.triangles, boxes: test.events.boxes.length, kept: localStorage.length + sessionStorage.length + document.cookie.length, hidden: document.querySelector('meta[name=robots]').content }`);
    check(rest.extra === 0 && rest.drawn === 0 && rest.boxes === 0, `at rest something is still drawn: ${JSON.stringify(rest)}`); check(rest.kept === 0, 'the page keeps something'); check(/noindex/.test(rest.hidden), 'the page may be indexed');
    return `calm      all ${kinds.length} kinds drawn, nothing at rest, nothing kept`;
  },
  frames: async (b, { check, BASE }) => { // a phone four times slower than this computer
    await load(b, BASE, 390, 844, '&phone'); await b.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const out = [];
    for (const kind of ['baraat', 'convoy', 'cow']) {
      const r = await b.run(`test.stop(); test.begin('${kind}'); test.stop(); const own = [], all = []; let last = 0; const step = test.events.step; test.events.step = (...a) => { const t = performance.now(); step.apply(test.events, a); own.push(performance.now() - t); };
        await new Promise((done) => { const f = (now) => { if (last) all.push(now - last); last = now; test.step(1 / 60); test.draw(1 / 60); if (all.length < 420) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); }); test.events.step = step;
        const at = (l, p) => l.sort((x, y) => x - y)[Math.floor(l.length * p)]; return { mid: at(all, .5), slow: at(all, .95), own: at(own, .5), most: at(own, .95) }`);
      out.push(`${kind} ${r.mid.toFixed(1)} ms a frame (95%: ${r.slow.toFixed(1)}), events ${r.own.toFixed(1)} ms (${r.most.toFixed(1)})`);
      check(r.own < 8, `${kind}: the events alone take ${r.own.toFixed(1)} ms of a frame`); check(r.mid < 34, `${kind}: ${r.mid.toFixed(1)} ms a frame`);
    }
    return `frames    ${out.join('\n          ')}`;
  },
};
async function load(b, BASE, w, h, more) { await b.size(w, h, w < 1000); await b.go(`${BASE}events/?bare&seed=5${more}`); await b.until('window.test', 'the test page', 60); }
// Whole rides, looked at four times a second: how much is drawn for events/ at most, and that every kind was seen
async function counts(b, { check, BASE }, w, h, more) {
  await load(b, BASE, w, h, `${more}&nth=3&rare`);
  const r = await b.run(`const most = { triangles: 0, calls: 0, at: '', busiest: '' }, seen = {}, { group } = test.events;
    for (let ride = 0; ride < 6; ride++) { test.begin('ride'); test.stop(); let k = 0;
      while (!test.auto.done && k < 3600) { test.step(1 / 30); if (k++ % 8) continue;
        const all = test.draw(1 / 30), calls = all.calls, triangles = all.triangles, on = group.visible; group.visible = false; const bare = test.draw(0); group.visible = on; const own = { calls: calls - bare.calls, triangles: triangles - bare.triangles }, now = test.events.active.map((e) => e.kind).join('+');
        for (const e of test.events.active) seen[e.kind] = Math.max(seen[e.kind] ?? 0, own.triangles); if (own.triangles > most.triangles) { most.triangles = own.triangles; most.at = now; } if (own.calls > most.calls) { most.calls = own.calls; most.busiest = now; } } }
    return { most, seen, kinds: test.events.kinds }`);
  if (w < 1000) { check(r.most.triangles <= 25000, `${r.most.triangles} triangles on a phone (${r.most.at})`); check(r.most.calls <= 10, `${r.most.calls} draw calls on a phone (${r.most.busiest})`); }
  check(r.kinds.every((k) => r.seen[k]), `not seen in six rides: ${r.kinds.filter((k) => !r.seen[k])}`);
  return `${`${w}x${h}`.padEnd(10)}at most ${r.most.triangles} triangles (${r.most.at}), ${r.most.calls} draw calls (${r.most.busiest})`;
}

if (part === 'page') for (const kind of ['uncaughtException', 'unhandledRejection']) process.on(kind, (error) => { if (error?.code === 'ENOTEMPTY') process.exit(process.exitCode ?? 0); console.error(error); process.exit(1); }); // Chrome still wrote to its folder while it was deleted: nothing to do with the page
if (part === 'page') { const helper = await import('./browser.mjs'); await helper.main(async (b) => { try { console.log(await PAGES[more[0]](b, helper)); } catch (error) { process.exitCode = 1; throw error; } }); }
if (part === 'one') { process.stdout.write(JSON.stringify(await rides(more[0], +more[1]))); process.exit(0); }
let bad = 0, total = 0;
const node = (args) => new Promise((done) => { const p = spawn(process.execPath, [self, ...args], { stdio: ['ignore', 'pipe', 'inherit'] }); let text = ''; p.stdout.on('data', (d) => { text += d; }); p.on('close', (code) => done({ code, text })); });

async function allRides(many) {
  const each = Math.ceil(many / Object.keys(DRIVERS).length), all = await Promise.all(Object.keys(DRIVERS).map((name) => node(['one', name, each]))), mid = (l) => l.sort((x, y) => x - y)[l.length >> 1], sum = {}, moments = {};
  const most = (l) => Math.max(...l).toFixed(1), least = (l) => Math.min(...l).toFixed(1), add = {};
  console.log(`${'driver'.padEnd(16)}long  every         short  every         blocked  stood   nearest`);
  for (const { code, text } of all) {
    if (code) { bad++; console.log('  NOT RIGHT  a process stopped'); continue; }
    const o = JSON.parse(text); total += each;
    for (const k of ['firstRides', 'both', 'debuts', 'debut', 'rare']) add[k] = (add[k] ?? 0) + o[k];
    for (const [k, n] of Object.entries(o.count)) sum[k] = (sum[k] ?? 0) + n;
    for (const [k, n] of Object.entries(o.moments)) moments[k] = (moments[k] ?? 0) + n;
    console.log(`${o.name.padEnd(16)}${`${mid(o.time).toFixed(0)} s`.padEnd(6)}${`${least(o.gaps)}-${most(o.gaps)} s`.padEnd(14)}${`${mid(o.shortTime).toFixed(0)} s`.padEnd(7)}${`${least(o.short)}-${most(o.short)} s`.padEnd(14)}${`${o.blocked.toFixed(1)} s`.padEnd(9)}${`${o.stood.toFixed(1)} s`.padEnd(8)}${o.near.toFixed(2)} m${o.problems.map((p) => `\n  NOT RIGHT  ${p}`).join('')}`);
    bad += o.problems.length;
    if (o.name === 'dares' && !(o.moments['convoy-cut'] >= o.moments['convoy-gap'] * 0.8)) { bad++; console.log(`  NOT RIGHT  the gap was taken ${o.moments['convoy-cut'] ?? 0} times of ${o.moments['convoy-gap']}`); }
  }
  console.log(`${total} rides. ${Object.entries(sum).map(([k, n]) => `${k} ${(n / total).toFixed(2)}`).join(', ')} a ride`);
  console.log(`first rides with cow and baraat: ${add.both} of ${add.firstRides}. Rides that show their new kind: ${add.debut} of ${add.debuts}. The rare one: ${add.rare}`);
  if (add.both < add.firstRides * 0.95) { bad++; console.log('  NOT RIGHT  cow and baraat belong in the first ride'); }
  if (add.debut < add.debuts * 0.95) { bad++; console.log('  NOT RIGHT  the new kind does not come'); }
  if (process.env.MOMENTS) console.log(moments);
}
// The frame times come last and alone, or they would measure the other parts
async function allPages() {
  for (const names of [['phone', 'sideways', 'laptop', 'calm'], ['frames']]) for (const { code, text } of await Promise.all(names.map((name) => node(['page', name])))) { process.stdout.write(text); if (code) bad++; }
}
if (part === 'all' || part === 'rides') await allRides(+(more[0] ?? 300));
if (part === 'all' || part === 'chrome') await allPages();
console.log(`${bad} problem${bad === 1 ? '' : 's'}`);
process.exit(bad ? 1 : 0);
