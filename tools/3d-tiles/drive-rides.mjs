// Drives the auto-rickshaw by Hawa Mahal without a screen, badly, and checks every step of every ride:
// it never touches a vehicle or a person, never leaves the road, never stays stuck, and always gets there.
//   node tools/3d-tiles/drive-rides.mjs [rides of each kind, 40 if left out]
// The same rides in a browser, with the real crowd, the camera and the walls: node tools/3d-tiles/check-drive.mjs
import { createRoute, HALF } from '../../jaipur-3d-map/drive/route.js';
import { createRide, gapOf } from '../../jaipur-3d-map/drive/ride.js';

const many = +(process.argv[2] ?? 40), route = createRoute();
export const DRIVERS = { // what each does with the controls. t: seconds, r: random numbers, m: where they are
  'hands off': () => ({ steer: 0 }),
  'hard left': () => ({ steer: -1 }),
  'hard right': () => ({ steer: 1 }),
  'hard left, fast': () => ({ steer: -1, fast: true }),
  'hard right, fast': () => ({ steer: 1, fast: true }),
  zigzag: (t) => ({ steer: Math.sin(t * 2.2) > 0 ? 1 : -1, fast: true }),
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
let bad = 0;
const names = Object.keys(DRIVERS);
console.log(`${route.length.toFixed(0)} m round. ${many} rides each.\n${'driver'.padEnd(18)}seconds  km/h  brakes itself  least gap  longest stop`);
for (const name of names) {
  const times = [], speeds = []; let least = 9, still = 0, brakes = 0, problems = new Map();
  const wrong = (what, seed, ride) => { if (!problems.has(what)) problems.set(what, `${what} (seed ${seed}, at ${ride.me.s.toFixed(0)} m)`); };
  for (let seed = 1; seed <= many; seed++) {
    let k = seed * 7919; const rnd = () => { k = (k * 1664525 + 1013904223) >>> 0; return k / 4294967296; };
    const ride = createRide({ route, rnd, many: [20, 40, 56, 76][seed % 4] }), dt = [1 / 60, 1 / 30, 0.05][seed % 3];
    // Some stand right at the kerb and never move: one just past the pick-up, the rest anywhere on the way
    const standing = [547.7 + rnd() * 3, ...Array.from({ length: 7 }, () => 560 + rnd() * 420)].map((s, n) => { const at = route.wrap(s), [a, b] = route.sides(at), off = (n ? 1.3 : 1.35) + rnd() * 0.5; return route.at(at, n % 3 === 2 ? b + off : a - off); });
    let t = 0, stopped = 0, way = 0, was = false, mark = [0, 0];
    while (ride.stage !== 'done' && t < 900) {
      const hand = DRIVERS[name](t, rnd, ride);
      ride.step(dt, hand, standing);
      t += dt; way += ride.me.speed * dt;
      const { me, cars } = ride, [a, b] = route.sides(me.s), box = ride.box(me);
      for (const o of cars) if (Math.abs(o.u - me.u) + Math.abs(o.v - me.v) < 12) least = Math.min(least, gapOf(box, ride.box(o)));
      if (least < 0) wrong('touches a vehicle', seed, ride);
      for (const [u, v] of standing) if (Math.abs(u - me.u) + Math.abs(v - me.v) < 6 && gapOf(box, [u, v, 0, 0.2, 0.2]) < 0.02) wrong('touches somebody', seed, ride);
      if (me.d < a - 0.2 || me.d > b + 0.2) wrong('leaves the road', seed, ride);
      for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) if (route.room(me.u + Math.cos(me.h) * HALF.long * x - Math.sin(me.h) * HALF.wide * y, me.v + Math.sin(me.h) * HALF.long * x + Math.cos(me.h) * HALF.wide * y) < -0.1) wrong('a corner is over the edge', seed, ride);
      stopped = me.speed < 0.3 && !hand.brake && /pickup|ride/.test(ride.stage) ? stopped + dt : 0;
      still = Math.max(still, stopped);
      if (hand.brake || !/pickup|ride/.test(ride.stage) || Math.abs(route.ahead(mark[0], me.s)) > 2) mark = [me.s, t]; // wheels that turn are not enough
      if (t - mark[1] > 8) wrong('gets no further', seed, ride);
      if (me.braked && !was) brakes++;
      was = me.braked;
    }
    if (ride.stage !== 'done') wrong('does not get there', seed, ride);
    times.push(ride.time); speeds.push(way / t * 3.6);
  }
  if (still > 8) problems.set('stuck', `stands still for ${still.toFixed(0)} s`);
  const mid = (l) => l.sort((x, y) => x - y)[Math.floor(l.length / 2)];
  console.log(`${name.padEnd(18)}${`${mid(times).toFixed(0)} (${times[0].toFixed(0)}-${times.at(-1).toFixed(0)})`.padEnd(13)}${mid(speeds).toFixed(0).padEnd(6)}${(brakes / many).toFixed(1).padEnd(15)}${`${least.toFixed(2)} m`.padEnd(11)}${still.toFixed(1)} s${[...problems.values()].map((p) => `\n  NOT RIGHT  ${p}`).join('')}`);
  bad += problems.size;
}
console.log(`${names.length * many} rides, ${bad} problem${bad === 1 ? '' : 's'}`);
process.exit(bad ? 1 : 0);
