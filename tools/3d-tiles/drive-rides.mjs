// Drives the auto-rickshaw by Hawa Mahal without a screen, badly, and checks every step of every ride:
// it never touches a vehicle or a person, never leaves the road, never stays stuck, and always gets there.
// In manual it crashes, and has to: there it checks that you are never held up for more than 3 seconds, that no vehicle ends inside
// another or off the road, that nobody on foot is touched, and that you can still get there. With off as the last word it drives
// manual as it is with data-crash="off", which touches nothing.
// Then it steers it as people do and measures how much it sways.
// And it adds up the levels: wild rides in which somebody gets out after a hard crash, a fight that is won, lost and left, and the rupees that take you up.
//   node tools/3d-tiles/drive-rides.mjs [rides of each kind, 40 if left out] [only these: names with a ; between them, sway for the steering, in the way for what comes from outside, events for the real street events, levels for the levels and the fight]
// The kinds do not depend on each other, so a long run goes faster as several of these at the same time.
// The same rides in a browser, with the real crowd, the camera and the walls: node tools/3d-tiles/check-drive.mjs
import { createRoute, shortest, HALF } from '../../jaipur-3d-map/drive/route.js';
import { createRide, gapOf } from '../../jaipur-3d-map/drive/ride.js';
import { createSway } from '../../jaipur-3d-map/drive/sway.js';
import { swings } from './swings.mjs';
import { manualDrivers } from './drivers.mjs';

const many = +(process.argv[2] ?? 40), route = createRoute();
export const DRIVERS = { // what each does with the controls. t: seconds, r: random numbers, m: where they are
  'hands off': () => ({ steer: 0 }),
  'hard left': () => ({ steer: -1 }),
  'hard right': () => ({ steer: 1 }),
  'hard left, fast': () => ({ steer: -1, fast: true }),
  'hard right, fast': () => ({ steer: 1, fast: true }),
  zigzag: (t) => ({ steer: Math.sin(t * 2.2) > 0 ? 1 : -1, fast: true }),
  'left, then right': (t) => ({ steer: t % 16 < 8 ? -1 : 1 }),
  'always braking': (t) => ({ steer: 0, brake: t % 3 < 1.5 }),
  'keeps stopping': (t) => ({ steer: Math.sin(t), brake: t % 9 > 6.5 }),
  jittery: (t, r) => ({ steer: r() * 2 - 1, brake: r() < 0.1, fast: r() < 0.5 }),
  'overtakes well': (t, r, ride) => { // goes to the freer side of whoever is ahead
    const { me, cars } = ride, [a, b] = route.sides(me.s);
    let best = 0, most = -1;
    for (let d = a; d <= b; d += 0.4) { let free = 30; for (const o of cars) { const on = route.ahead(me.s, o.s); if (on > -2 && on < free && Math.abs(o.d - d) < o.wide + 1) free = on; } free -= Math.abs(d - me.d) * 1.5; if (free > most) { most = free; best = d; } }
    return { steer: Math.max(-1, Math.min(1, (best - me.d) * 0.9)) };
  },
};
const MANUAL = manualDrivers(route), CRASHES = process.argv[4] !== 'off';
let bad = 0;
const only = process.argv[3]?.split(';'), names = [...Object.keys(DRIVERS), ...Object.keys(MANUAL)].filter((n) => !only || only.includes(n));
console.log(`${route.length.toFixed(0)} m round. ${many} rides each.\n${'driver'.padEnd(18)}seconds  km/h  brakes itself  least gap  longest stop  crashes, bumps, near misses, knocked over, rupees, best row`);
for (const name of names) {
  const times = [], speeds = []; let least = 9, still = 0, brakes = 0, problems = new Map(), sum = [0, 0, 0, 0, 0, 0]; const wild = CRASHES && !!MANUAL[name];
  const wrong = (what, seed, ride) => { if (!problems.has(what)) problems.set(what, `${what} (seed ${seed}, at ${ride.me.s.toFixed(0)} m)`); };
  for (let seed = 1; seed <= many; seed++) {
    let k = seed * 7919; const rnd = () => { k = (k * 1664525 + 1013904223) >>> 0; return k / 4294967296; };
    const ride = createRide({ route, rnd, many: [20, 40, 56, 76][seed % 4], crash: CRASHES, aboard: wild && seed % 5 < 2 }), dt = [1 / 60, 1 / 30, 0.05][seed % 3];
    // Some stand right at the kerb and never move: one just past the pick-up, the rest anywhere on the way
    const standing = [547.7 + rnd() * 3, ...Array.from({ length: 7 }, () => 560 + rnd() * 420)].map((s, n) => { const at = route.wrap(s), [a, b] = route.sides(at), off = (n ? 1.3 : 1.35) + rnd() * 0.5; return route.at(at, n % 3 === 2 ? b + off : a - off); });
    const mind = {}, waits = new Map(); let t = 0, stopped = 0, way = 0, was = false, mark = [0, 0], held = [0, 0, 0], inside = new Map(), off = new Map();
    while (ride.stage !== 'done' && t < (wild ? 400 : 900)) {
      const hand = MANUAL[name] ? { manual: true, ...MANUAL[name](t, rnd, ride, mind) } : DRIVERS[name](t, rnd, ride), stops = hand.brake || hand.halt || (hand.manual && !hand.gas);
      ride.step(dt, hand, standing);
      t += dt; way += Math.abs(ride.me.speed) * dt;
      const { me, cars } = ride, [a, b] = route.sides(me.s), box = ride.box(me);
      for (const o of cars) if (Math.abs(o.u - me.u) + Math.abs(o.v - me.v) < 12) least = Math.min(least, gapOf(box, ride.box(o)));
      if (least < 0 && !wild) wrong('touches a vehicle', seed, ride);
      for (const [u, v] of standing) if (Math.abs(u - me.u) + Math.abs(v - me.v) < 6 && gapOf(box, [u, v, 0, 0.2, 0.2]) < 0.02) wrong('touches somebody', seed, ride);
      if (me.d < a - 0.2 || me.d > b + 0.2) wrong('leaves the road', seed, ride);
      if (wild) {
        // Held up: you ask it to go and in 3 seconds it has not gone half a metre. In automatic, for whoever changes to it, 8: it waits for others
        if (!(hand.gas || hand.brake || hand.manual === false) || !/pickup|ride/.test(ride.stage) || Math.hypot(me.u - held[0], me.v - held[1]) > 0.5) held = [me.u, me.v, t];
        else if (t - held[2] > (hand.manual === false ? 8 : 3.2)) wrong('held up for more than 3 seconds', seed, ride);
        const all = [me, ...cars.filter((o) => Math.abs(o.u - me.u) + Math.abs(o.v - me.v) < 40)];
        for (let i = 0; i < all.length; i++) {
          const o = all[i], [p, q] = route.sides(o.s), is = ride.box(o);
          for (let j = i + 1; j < all.length; j++) { if (Math.abs(all[j].u - o.u) + Math.abs(all[j].v - o.v) > 5) continue; const key = `${cars.indexOf(o)} ${cars.indexOf(all[j])}`, deep = -gapOf(is, ride.box(all[j])) > 0.12 ? (inside.get(key) ?? 0) + dt : 0; inside.set(key, deep); if (deep > 2) wrong(`${o === me ? 'you' : 'a vehicle'} inside another for 2 seconds`, seed, ride); }
          const out = o.d < p - 0.9 || o.d > q + 0.9 ? (off.get(o) ?? 0) + dt : 0; off.set(o, out); if (out > 4) wrong('a vehicle stays off the road', seed, ride);
        }
      }
      for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const at = [me.u + Math.cos(me.h) * HALF.long * x - Math.sin(me.h) * HALF.wide * y, me.v + Math.sin(me.h) * HALF.long * x + Math.cos(me.h) * HALF.wide * y], p = route.find(...at, me.s, 8), [a, b] = route.sides(p.s); if (route.room(...at) < (p.d > (a + b) / 2 ? 0.24 : -0.1)) wrong('a corner is over the edge', seed, ride); } // the stone of the pool and the divider is on the right of the road
      stopped = Math.abs(me.speed) < 0.3 && !stops && /pickup|ride/.test(ride.stage) ? stopped + dt : 0;
      still = Math.max(still, stopped);
      for (const o of cars) { waits.set(o, o.speed < 0.2 ? (waits.get(o) ?? 0) + dt : 0); if (waits.get(o) > 60) wrong('traffic stands for a minute', seed, ride); }
      if (stops || !/pickup|ride/.test(ride.stage) || Math.abs(route.ahead(mark[0], me.s)) > 2) mark = [me.s, t]; // wheels that turn are not enough
      if (t - mark[1] > (wild ? 20 : 8)) wrong('gets no further', seed, ride);
      if (me.braked && !was) brakes++;
      was = me.braked;
    }
    if (ride.stage !== 'done') wrong('does not get there', seed, ride);
    times.push(ride.time); speeds.push(way / t * 3.6);
    { const { crashes, bumps, near, broken, points, best } = ride.score; [crashes, bumps, near, Object.values(broken).reduce((x, y) => x + y, 0), points, best].forEach((n, k) => { sum[k] += n; }); }
  }
  if (wild && !sum[0] && /no steering|zigzag/.test(name)) problems.set('dull', 'never crashes');
  if (!wild && still > (MANUAL[name] ? 12 : 8)) problems.set('stuck', `stands still for ${still.toFixed(0)} s`);
  const mid = (l) => l.sort((x, y) => x - y)[Math.floor(l.length / 2)];
  console.log(`${name.padEnd(18)}${`${mid(times).toFixed(0)} (${times[0].toFixed(0)}-${times.at(-1).toFixed(0)})`.padEnd(13)}${mid(speeds).toFixed(0).padEnd(6)}${(brakes / many).toFixed(1).padEnd(15)}${`${least.toFixed(2)} m`.padEnd(11)}${`${still.toFixed(1)} s`.padEnd(14)}${wild ? sum.map((n) => (n / many).toFixed(1)).join(', ') : ''}${[...problems.values()].map((p) => `\n  NOT RIGHT  ${p}`).join('')}`);
  bad += problems.size;
}

/* ---------- something else on the road: boxes from outside ---------- */
// A cow and a procession, which are only stopped at, and a cart that is hit. Each comes when you are near and there is room, and goes after a while
if (CRASHES && (!only || only.includes('in the way'))) {
  const THINGS = [{ at: 640, kind: 'cow', d: -1.2, turn: 1.2, long: 1.1, wide: 0.4, soft: true }, { at: 720, kind: 'baraat', d: 0, turn: 0, long: 4, wide: 2.6, soft: true }, { at: 860, kind: 'cart', d: 1, turn: 0.3, long: 1, wide: 0.6, soft: false }, { at: 960, kind: 'cow', d: 0.6, turn: 1.6, long: 1.1, wide: 0.4, soft: true }];
  console.log(`\n${'in the way of'.padEnd(18)}seconds  stopped at  crashed into`);
  for (const [name, f] of Object.entries({ ...DRIVERS, ...MANUAL }).filter(([n]) => ['hands off', 'zigzag', 'sensible', 'gas, no steering', 'gas, zigzag'].includes(n))) {
    const problems = new Map(), times = []; let stopped = 0, hit = 0;
    for (let seed = 1; seed <= many; seed++) {
      let k = seed * 7919, t = 0; const rnd = () => { k = (k * 1664525 + 1013904223) >>> 0; return k / 4294967296; }, wrong = (what) => { if (!problems.has(what)) problems.set(what, `${what} (seed ${seed}, at ${ride.me.s.toFixed(0)} m)`); };
      const ride = createRide({ route, rnd, many: [20, 40, 56][seed % 3], crash: true }), { me, cars } = ride, left = THINGS.map((o) => { const s = route.wrap(o.at), [u, v, h] = route.at(s, o.d); return { ...o, u, v, h: h + o.turn, s, until: null, deep: 0 }; }), mind = {}, manual = !!MANUAL[name], dt = 1 / 60;
      while (ride.stage !== 'done' && t < 600) {
        for (const o of left) if (o.until === null && Math.abs(route.ahead(me.s, o.s)) < 45 && route.ahead(me.s, o.s) > 12 && cars.every((q) => gapOf(ride.box(q), ride.box(o)) > 4)) o.until = t + 14;
        const now = left.filter((o) => o.until > t);
        ride.step(dt, manual ? { manual: true, ...f(t, rnd, ride, mind) } : f(t, rnd, ride), [], now.map(({ u, v, h, long, wide, kind, soft }) => ({ u, v, h, long, wide, kind, soft })));
        for (const e of ride.events.splice(0)) { if (e.what === 'stopped') stopped++; if (e.o?.kind === 'cart') hit++; }
        t += dt;
        for (const o of now) {
          const g = gapOf(ride.box(me), ride.box(o)); if (g < (manual ? -0.15 : 0)) wrong(`you are in the ${o.kind}`);
          o.deep = cars.some((q) => gapOf(ride.box(q), ride.box(o)) < -0.15) ? o.deep + dt : 0; if (o.deep > (o.soft ? 0.5 : 2)) wrong(`a vehicle is in the ${o.kind}`);
        }
      }
      if (ride.stage !== 'done') wrong('does not get there'); times.push(t);
    }
    bad += problems.size;
    console.log(`${name.padEnd(18)}${times.sort((a, b) => a - b)[many >> 1].toFixed(0).padEnd(9)}${(stopped / many).toFixed(1).padEnd(12)}${(hit / many).toFixed(1)}${[...problems.values()].map((p) => `\n  NOT RIGHT  ${p}`).join('')}`);
  }
}

// The real ones, events/, one after the other. Everybody gets there, nobody drives into them, and the traffic goes round them
if (CRASHES && (!only || only.includes('events'))) {
  const { createSums } = await import('../../jaipur-3d-map/events/sums.js'), { outside } = await import('../../jaipur-3d-map/drive/outside.js');
  console.log(`\n${'street events'.padEnd(18)}seconds  longest stop  close passes  seconds of a ride in which traffic is in one of them`);
  for (const [name, f] of Object.entries({ ...DRIVERS, ...MANUAL }).filter(([n]) => ['hands off', 'left, then right', 'jittery', 'zigzag', 'sensible', 'gas, no steering', 'gas, zigzag', 'gives it back', 'reverses a lot'].includes(n))) {
    const problems = new Map(), times = []; let most = 0, near = 0, mixed = 0;
    for (let seed = 1; seed <= many; seed++) {
      let k = seed * 7919, t = 0; const rnd = () => { k = (k * 1664525 + 1013904223) >>> 0; return k / 4294967296; }, wrong = (what) => { if (!problems.has(what)) problems.set(what, `${what} (seed ${seed}, at ${ride.me.s.toFixed(0)} m)`); };
      const ride = createRide({ route, rnd, many: [40, 52, 76][seed % 3], crash: true, aboard: !!MANUAL[name] && seed % 4 > 0 }), { me, cars } = ride, sums = createSums({ route, rnd, keep: ride.keep }), mind = {}, manual = !!MANUAL[name], dt = 1 / 60, inside = {}; let mark = [me.s, 0];
      sums.begin({ ride: 1 + seed % 6, seconds: 62 });
      while (ride.stage !== 'done' && t < 400) {
        sums.step(dt, me, cars); const { boxes, more } = outside(route, me, sums);
        ride.step(dt, manual ? { manual: true, ...f(t, rnd, ride, mind) } : f(t, rnd, ride), [], boxes, more); t += dt;
        for (const e of ride.events.splice(0)) if (e.what === 'near' && e.o.key) near++;
        if (Math.abs(route.ahead(mark[0], me.s)) > 2) mark = [me.s, t]; most = Math.max(most, t - mark[1]); if (t - mark[1] > 35) wrong('gets no further');
        for (const b of boxes) {
          if (b.wait) continue;
          const is = [b.u, b.v, b.h, b.long, b.wide], on = route.ahead(me.s, b.s);
          inside[b.kind] = gapOf(ride.box(me), is) < -0.15 ? (inside[b.kind] ?? 0) + dt : 0; if (inside[b.kind] > (b.wheels ? 1.5 : 0.2)) wrong(`you are in the ${b.kind}`);
          if (on > -3 && on < 60 && cars.some((q) => Math.abs(q.u - b.u) + Math.abs(q.v - b.v) < 6 && gapOf(ride.box(q), is) < -0.1)) mixed += dt;
        }
      }
      if (ride.stage !== 'done') wrong('does not get there'); times.push(ride.time);
    }
    if (mixed / many > 6) problems.set('mixed', 'the traffic drives through them');
    bad += problems.size;
    console.log(`${name.padEnd(18)}${times.sort((a, b) => a - b)[many >> 1].toFixed(0).padEnd(9)}${`${most.toFixed(0)} s`.padEnd(14)}${(near / many).toFixed(1).padEnd(14)}${(mixed / many).toFixed(1)}${[...problems.values()].map((p) => `\n  NOT RIGHT  ${p}`).join('')}`);
  }
}

/* ---------- the levels and the fight: only their sums. In a browser: check-drive.mjs 20 fight ---------- */
if (CRASHES && (!only || only.includes('levels'))) {
  const { createLevels, LEVELS } = await import('../../jaipur-3d-map/drive/levels.js'), { wants, AFTER } = await import('../../jaipur-3d-map/drive/quarrel.js'), { createBout } = await import('../../jaipur-3d-map/fight/bout.js');
  const { FIGHTERS, WHO } = await import('../../jaipur-3d-map/fight/words.js'), { createSums, KINDS: EVENTS } = await import('../../jaipur-3d-map/events/sums.js'), FARES = (await import('../../jaipur-3d-map/drive/fares.js')).default;
  const problems = [], right = (ok, what) => { if (!ok && !problems.includes(what)) problems.push(what); }, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  { // the table: what each rank opens is there, and the street gets exactly its kinds when it is asked for the level
    let purse = 0; const levels = createLevels({ read: () => purse, write: (n) => { purse = n; } }), top = LEVELS.length;
    right(levels.level === 1 && levels.next.left === LEVELS[1].from && levels.next.part === 0, 'a visit does not begin at level 1 with all of the way to go');
    right(LEVELS.every((l, k) => (k ? l.from > LEVELS[k - 1].from && l.says.length : l.from === 0) && l.name), 'the ranks are not in order, or one opens nothing');
    right(LEVELS.flatMap((l) => l.who).every((who) => FARES.some((f) => f.who === who)) && LEVELS.flatMap((l) => l.fighter).every((who) => FIGHTERS[who]), 'a rank opens a passenger or a fighter that does not exist');
    right(levels.fights('car') && levels.fights('car2') && levels.fights('scooter') && levels.fights('auto') && !levels.fights('scooter2') && !levels.fights('rickshaw') && !levels.fights('cow'), 'level 1: who gets out');
    right(Object.keys(WHO).every((kind) => !levels.fights(kind) || FIGHTERS[WHO[kind]]), 'somebody gets out who has no words');
    right(same(FARES.filter((f) => levels.rides(f.who)).map((f) => f.who), ['student', 'aunty']), 'level 1: who gets in');
    right(same(levels.earn(-300), { earned: 0, up: false, level: 1, name: LEVELS[0].name, opens: [] }) && purse === 0, 'a ride that cost money takes rupees away');
    right(!levels.earn(LEVELS[1].from - 1).up && levels.next.left === 1, 'one rupee short and already up');
    const up = levels.earn(1); right(up.up && up.level === 2 && same(up.opens, LEVELS[1].says) && levels.name === LEVELS[1].name && levels.fights('scooter2') && levels.rides('groom'), 'the rupee that takes you up does not');
    const two = levels.earn(LEVELS[3].from - purse); right(two.up && two.level === 4 && same(two.opens, [...LEVELS[2].says, ...LEVELS[3].says]), 'two ranks at once do not open what both open');
    levels.earn(1e6); right(levels.level === top && levels.next === null && FARES.every((f) => levels.rides(f.who)), 'at the top somebody still does not get in');
    for (let level = 1; level <= top; level++) { purse = LEVELS[level - 1].from; const sums = createSums({ route, rnd: Math.random }); sums.begin({ ride: level, seconds: 62 }); right(same(sums.kinds, levels.events) && same(levels.events, Object.keys(EVENTS).slice(0, 2 + level)), `level ${level}: the street has ${sums.kinds} and the level says ${levels.events}`); }
  }
  // the rides: a hard crash with a vehicle brings its driver out, once a ride and not at its start. The ride stands for it, and goes on
  let purse = 0, rides = 0, first = Infinity, ups = 0; const levels = createLevels({ read: () => purse, write: (n) => { purse = n; } }), ends = { won: 0, lost: 0, left: 0 }, stood = [];
  for (let seed = 1; seed <= Math.max(many, 12); seed++) {
    let k = seed * 7919, t = 0, fought = false; const rnd = () => { k = (k * 1664525 + 1013904223) >>> 0; return k / 4294967296; }, name = ['gas, no steering', 'gas, zigzag', 'jittery, manual'][seed % 3], mind = {}, dt = 1 / 60;
    const ride = createRide({ route, rnd, many: [40, 56, 76][seed % 3], crash: true, aboard: seed % 4 > 0 }), bout = createBout({ rnd }), how = ['won', 'lost', 'left'][(ends.won + ends.lost + ends.left) % 3]; // each way in turn
    while (ride.stage !== 'done' && t < 400) {
      ride.step(dt, { manual: true, ...MANUAL[name](t, rnd, ride, mind) }); t += dt;
      for (const e of ride.events.splice(0)) {
        if (!wants(e, { seconds: t, stage: ride.stage, cars: ride.cars, fought, open: (kind) => levels.fights(kind) })) continue;
        right(t >= AFTER && ride.cars.includes(e.o) && !fought, `somebody gets out at the wrong moment (seed ${seed}, after ${t.toFixed(1)} s)`);
        if (!right(bout.start(e.o.kind, 0.5), `the fight does not begin (seed ${seed})`) && bout.state === 'idle') continue;
        fought = true; first = Math.min(first, t);
        const before = [ride.me.s, ride.time, ride.score.points]; let held = 0;
        while (bout.holds && held < 60) { // the ride stands: only the fight is stepped
          bout.step(dt); held += dt;
          if (bout.state !== 'ask' || bout.time < 0.4) continue;
          if (how === 'left') bout.leave(); else bout.answer(bout.now.replies.findIndex((r) => r.good === (how === 'won')) + 1);
        }
        const r = bout.result; stood.push(held);
        right(!bout.holds && r && ride.me.s === before[0] && ride.time === before[1], `the fight does not end, or the ride went on in it (seed ${seed})`);
        right(how === 'won' ? r.won && r.rupees > 0 : how === 'lost' ? !r.won && !r.left && r.rupees < 0 : r.left && r.rupees === 0, `a fight that is ${how} gives ${JSON.stringify(r)} (seed ${seed})`);
        ride.score.points += r.rupees; ends[how]++;
      }
    }
    right(ride.stage === 'done', `the ride does not get there${fought ? ' after its fight' : ''} (seed ${seed})`);
    const was = purse, gain = levels.earn(60 + ride.score.points); rides++; if (gain.up) ups++;
    right(purse >= was && gain.earned === Math.max(0, 60 + ride.score.points), `the rupees of a ride are added wrongly (seed ${seed})`);
  }
  right(ends.won && ends.lost && ends.left, `not every way a fight ends was seen: ${JSON.stringify(ends)}`); right(ups > 0, `no level went up in ${rides} rides and ${purse} rupees`);
  bad += problems.length;
  console.log(`\n${'levels, fights'.padEnd(18)}${rides} rides: ${ends.won} won, ${ends.lost} lost, ${ends.left} left, the first after ${first.toFixed(0)} s, standing ${Math.min(...stood).toFixed(1)} to ${Math.max(...stood).toFixed(1)} s. ${purse} rupees: level ${levels.level}, ${levels.name}, up ${ups} times${problems.map((p) => `\n  NOT RIGHT  ${p}`).join('')}`);
}

/* ---------- how much it sways, 60 frames a second ---------- */
const DEG = 180 / Math.PI, straight = (s) => [-6, -3, 0, 4, 8].every((d) => Math.abs(route.bend(s + d)) < 0.012), curve = (x) => Math.sign(x) * Math.abs(x) ** 1.25;
const tap = (t) => (t % 1.6 < 0.35 ? (Math.floor(t / 1.6) % 2 ? -1 : 1) : 0), along = (ride) => manualDrivers(route).sensible(0, 0, ride); // in manual somebody has to follow the road as well
export const HANDS = { // a key tapped, held and let go, and a thumb that drags. The most swings of the body in 10 seconds
  'keys tapped': [(t) => (t % 1.6 < 0.35 ? (Math.floor(t / 1.6) % 2 ? -1 : 1) : 0), 7.5], 'keys held 1.5 s': [(t) => (t % 5 < 1.5 ? (Math.floor(t / 5) % 2 ? -1 : 1) : 0), 6.5],
  'thumb dragged': [(t) => curve(Math.sin(t * 1.3) * 0.7), 6.5], 'hands off': [() => 0, 3],
  'manual, along': [(t, ride) => along(ride), 5], 'manual, tapped': [(t, ride) => { const h = along(ride); return { ...h, steer: Math.max(-1, Math.min(1, h.steer + tap(t))) }; }, 7],
};
console.log(`\n${'steering'.padEnd(18)}most lean  swings in 10 s  view off the road  dips`);
for (const [name, [steer, most]] of only && !only.includes('sway') ? [] : Object.entries(HANDS)) {
  let lean = 0, dip = 0, count = 0, seconds = 0, off = [];
  for (let seed = 1; seed <= Math.max(6, many); seed++) {
    let k = seed * 7919, t = 0; const rnd = () => { k = (k * 1664525 + 1013904223) >>> 0; return k / 4294967296; };
    const ride = createRide({ route, rnd, many: [30, 52, 76][seed % 3] }), sway = createSway(), body = [], { me } = ride;
    while (ride.stage !== 'done' && t < 300) {
      const h = steer(t, ride); ride.step(1 / 60, typeof h === 'number' ? { steer: h } : { manual: true, ...h }); t += 1 / 60;
      const road = route.at(me.s)[2]; sway.step(1 / 60, me, road, route.at(me.s + me.speed * 0.4)[2]);
      if (ride.stage !== 'ride') continue;
      body.push(sway.roll * DEG); lean = Math.max(lean, Math.abs(sway.roll) * DEG); dip = Math.max(dip, Math.abs(sway.pitch) * DEG);
      if (me.speed > 3 && straight(me.s)) off.push(Math.abs(shortest(sway.view - road)) * DEG);
    }
    count += swings(body, 0.5); seconds += body.length / 60;
  }
  const often = count / seconds * 10, view = off.sort((x, y) => x - y)[Math.floor(off.length * 0.99)], problems = [];
  if (lean > 3) problems.push(`leans ${lean.toFixed(1)} degrees`); if (often > most) problems.push(`swings ${often.toFixed(1)} times in 10 seconds`); if (view > 12) problems.push(`the view swings ${view.toFixed(0)} degrees off the road`); if (dip > 2.2) problems.push(`dips ${dip.toFixed(1)} degrees`);
  console.log(`${name.padEnd(18)}${lean.toFixed(1).padEnd(11)}${often.toFixed(1).padEnd(16)}${view.toFixed(1).padEnd(19)}${dip.toFixed(1)}${problems.map((p) => `\n  NOT RIGHT  ${p}`).join('')}`);
  bad += problems.length;
}
{ // on an empty straight: steer for 0.8 s and let go. It leans out, back once, and that is it, and it is quick enough to go round something
  const ride = createRide({ route, rnd: Math.random, many: 0 }), sway = createSway(), { me } = ride, step = (steer) => { ride.step(1 / 60, { steer }); sway.step(1 / 60, me, route.at(me.s)[2], route.at(me.s + me.speed * 0.4)[2]); };
  for (let k = 0; k < 9000 && !(ride.stage === 'ride' && me.speed > 7.5 && straight(me.s) && straight(me.s + 45)); k++) step(0);
  const from = me.d, body = []; let aside = 0;
  for (let k = 0; k < 330; k++) { step(k < 48 ? -Math.sign(from) : 0); body.push(sway.roll * DEG); if (k === 59) aside = Math.abs(me.d - from); }
  const n = swings(body, 0.3), left = Math.max(...body.slice(210).map(Math.abs)) ;
  console.log(`steered 0.8 s and let go: ${aside.toFixed(2)} m to the side after 1 s, ${n} swings, ${left.toFixed(1)} degrees left after 2.7 s`);
  if (aside < 1.4) { bad++; console.log('  NOT RIGHT  too slow to go round something'); } if (n > 2 || left > 0.35) { bad++; console.log('  NOT RIGHT  it swings on after you let go'); }
}
console.log(`${names.length * many} rides, ${bad} problem${bad === 1 ? '' : 's'}`);
process.exit(bad ? 1 : 0);
