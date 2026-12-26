// Drives the auto off the road in Manual, on the real ground and in Node: over the kerb, along the footpath, across the squares and
// through the gaps in the divider. It never ends in a wall, never sits still for long, never loses what it has driven, the traffic
// stays on the road, and in the end every ride arrives. The stalls stand there too: it goes through them, and they are no wall.
// The divider: it is solid but for GAPS of route.js. Through a gap there is much less to go: a shortcut, at most one a ride, which it says,
// and a constable may fine you. Nothing else makes the distance jump: it never grows by more than you have driven.
// After a hard crash (tumble.js) the auto stands on its wheels again within 4.5 seconds.
//
//   node tools/3d-tiles/check-offroad.mjs 16     so many rides, about 6 seconds each and 8 seconds to build the street. SEED=... for other ones
import { streetOf } from './ground.mjs';
import { createRoute, GAPS } from '../../jaipur-3d-map/drive/route.js';
import { createRide, FINE } from '../../jaipur-3d-map/drive/ride.js';
import { createParked } from '../../jaipur-3d-map/drive/parked.js';
import { createBikes } from '../../jaipur-3d-map/footpath/bikes.js';
import { createSums } from '../../jaipur-3d-map/footpath/sums.js';

const many = +(process.argv[2] ?? 16), { ground: street, standing } = await streetOf(), route = createRoute(), dt = 1 / 60, swing = (h) => Math.atan2(Math.sin(h), Math.cos(h));
let seed = +(process.env.SEED ?? 7); const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const bikes = createBikes({ list: standing.filter((s) => s[4] === 0.85).map(([x, z, c, s]) => ({ u: -z, v: x, h: Math.atan2(c, -s) })), rnd }), ground = createParked({ ground: street, list: bikes.bikes }), walk = createSums({ ground: street, rnd });
const sum = { thrown: 0, off: 0, kerbs: 0, home: 0, fell: 0, stalls: 0, longest: 0, arrived: 0, crossed: 0, short: 0, caught: 0, ms: 0, steps: 0 }, wrong = [], bad = (r, what) => { if (!wrong.some((w) => w[0] === r && w[1] === what.split(':')[0])) { wrong.push([r, what.split(':')[0]]); console.log(`  NOT RIGHT  ride ${r}: ${what}`); } };
// The divider rule, for one step. from: what it was before, { u, v, rest, stage, points }. events: of this step
const DIVIDER = -1.45;
function divider(r, ride, from, events) {
  const { me } = ride, moved = Math.hypot(me.u - from.u, me.v - from.v), said = events.find((e) => e.what === 'shortcut'), at = `at ${me.u.toFixed(0)}, ${me.v.toFixed(0)}`;
  if (said) sum.short++;
  if (events.some((e) => e.what === 'caught')) { sum.caught++; if (from.points - ride.score.points < FINE - 100) bad(r, `caught and not fined: ${at}`); }
  if (events.some((e) => e.what === 'home')) return;
  if ((from.v < DIVIDER) !== (me.v < DIVIDER) && me.u > -128 && me.u < 228 && !GAPS.some(([a, b]) => me.u > a - 1 && me.u < b + 1)) bad(r, `through the divider: ${at}, where there is no gap`);
  if (ride.stage !== from.stage || ride.late || from.rest < 0) return;
  if (ride.rest > from.rest + moved + 0.01) bad(r, `the distance jumps up: from ${from.rest.toFixed(0)} to ${ride.rest.toFixed(0)} m, ${at}`);
  if (ride.rest < from.rest - moved * 3 - 0.01 && !said) bad(r, `the distance jumps down and nothing is said: from ${from.rest.toFixed(0)} to ${ride.rest.toFixed(0)} m, ${at}`);
}
// Drives through these points, with nobody else on the road
function through(name, points) {
  const ride = createRide({ route, rnd, many: 0, crash: true, aboard: true, ground }), { me } = ride, all = [], rests = [];
  let i = 0; for (let t = 0; t < 90 && i < points.length && ride.stage === 'ride'; t += dt) {
    const [u, v] = points[i]; if (Math.hypot(u - me.u, v - me.v) < 2.5) { rests.push(ride.rest); i++; continue; }
    const aim = swing(Math.atan2(v - me.v, u - me.u) - me.h), from = { u: me.u, v: me.v, rest: ride.rest, stage: ride.stage, points: ride.score.points };
    ride.step(dt, { manual: true, steer: Math.max(-1, Math.min(1, aim * 3)), gas: me.speed < (Math.abs(aim) > 1 ? 3 : 7) }, []); const events = ride.events.splice(0); all.push(...events); divider(name, ride, from, events);
  }
  if (i < points.length) bad(name, `does not get there: ${points[i]}`);
  return { ride, rests, cuts: all.filter((e) => e.what === 'shortcut').length };
}
const SOUTH = [[-24, -13], [0, -25]], END = [[60, -6], [86, -6]], ROUND = [[-46, 4], [-32, 2], [-28, -4]];
for (const [name, points, cuts] of [['the way round', [[-100, 3], [-128, 1], [-128, -5], [-44, -6], [0, -25], ...END], 0], ['a gap', [[-70, 3], [-81, 2], [-83, -1.5], [-78, -6], [-44, -6], [0, -25], ...END], 1],
  ['beside the pool', [[-56, 6], ...ROUND, ...SOUTH, ...END], 1], ['through and back over', [[-56, 6], ...ROUND, ...SOUTH, [25, -11], [27, 0], [22, 13], [28, 3], [33, -5], ...END], 1]]) {
  const o = through(name, points); if (o.cuts !== cuts) bad(name, `${o.cuts} shortcuts and not ${cuts}`);
  if (name === 'through and back over' && Math.max(...o.rests.slice(6)) > 110) bad(name, `it says ${Math.max(...o.rests.slice(6)).toFixed(0)} m to go, and the gap is right behind you`);
}
{ const o = through('into the divider', [[-60, 3]]), { me } = o.ride; Object.assign(me, { h: Math.PI / 2 * -1, speed: 9 }); for (let k = 0; k < 120; k++) o.ride.step(dt, { manual: true, steer: 0, gas: true }, []); if (me.v < DIVIDER) bad('into the divider', 'it is on the other side'); }
// 0 to 60 s: here and there. Then it wants to arrive, and at 100 s it gives the wheel back
for (let r = 0; r < many; r++) {
  const ride = createRide({ route, rnd, many: 52, crash: true, aboard: true, ground }), { me } = ride, kind = r % 4; let still = 0, down = 0; bikes.reset(); walk.begin({ ride: r + 1 }); let want = null, back = 0, t = 0, at = [me.u, me.v, 0];
  for (; t < 300 && ride.stage !== 'done'; t += dt) {
    if (!want || Math.hypot(want[0] - me.u, want[1] - me.v) < 4 || rnd() < dt / 6) for (let n = 0; n < 40; n++) { const p = route.at(me.s + 8 + rnd() * 22, t > 60 ? -0.5 : kind === 3 ? rnd() * 22 - 10 : rnd() < 0.6 ? -4 - rnd() * 9 : -1); if (ground.room(p[0], p[1]) > 0.7) { want = p; break; } }
    const aim = swing(Math.atan2(want[1] - me.v, want[0] - me.u) - me.h), rev = (back -= dt) > 0; if (still > 1.2) { back = 1.2; still = 0; }
    const there = t > 60 && ride.rest < 2, hand = t > 100 ? { manual: false, steer: 0 } : { manual: true, steer: kind === 2 && t < 60 ? rnd() * 2 - 1 : Math.max(-1, Math.min(1, aim * 2.5)) * (rev ? -1 : 1), gas: !rev && !there, brake: rev && !there, halt: there };
    const { u, v, away } = me, rest = ride.rest, before = { u, v, rest, stage: ride.stage, points: ride.score.points }, began = performance.now(), s = me.s; ride.step(dt, hand, []); if (hand.manual) { bikes.step(dt, me); walk.step(dt, me); me.speed *= bikes.left * walk.left; sum.fell += bikes.costs.length; } sum.ms += performance.now() - began; sum.steps++;
    const moved = Math.hypot(me.u - u, me.v - v); if (away > 0.5) sum.off += dt; if (Math.abs(route.ahead(s, me.s)) > 20) sum.crossed++;
    down = me.wreck ? down + dt : 0; if (down > 4.5) bad(r, `lies there for ${down.toFixed(1)} s: at ${me.u.toFixed(0)}, ${me.v.toFixed(0)}`); if (!Number.isFinite(me.u + me.v + me.h)) { bad(r, 'is nowhere: after a crash'); break; }
    const news = ride.events.splice(0); if (hand.manual) divider(r, ride, before, news);
    for (const e of news) { if (e.what === 'big') sum.thrown++; if (e.what === 'kerb') sum.kerbs++; if (e.what === 'home') { sum.home++; want = null; } }
    if (ride.stage === 'ride' && ride.rest > rest + 3 + moved * 3) bad(r, `thrown back: from ${rest.toFixed(0)} m to go to ${ride.rest.toFixed(0)}, at ${u.toFixed(0)}, ${v.toFixed(0)}`);
    if (hand.manual) for (const x of [-0.61, 0, 0.61]) if (ground.room(me.u + Math.cos(me.h) * x, me.v + Math.sin(me.h) * x) < 0.55) bad(r, `in a wall: at ${me.u.toFixed(1)}, ${me.v.toFixed(1)}, ${ground.room(me.u + Math.cos(me.h) * x, me.v + Math.sin(me.h) * x).toFixed(2)} m of room for ${x < 0 ? 'its back' : x ? 'its nose' : 'its middle'}`);
    for (const o of ride.cars) { const [a, b] = route.sides(o.s); if (o.d < a - 1.5 || o.d > b + 1.5) bad(r, `traffic off the road: ${o.kind} at ${o.s.toFixed(0)} m, ${o.d.toFixed(1)} of ${a.toFixed(1)} to ${b.toFixed(1)}, ${o.loose ? 'thrown' : 'driving'}`); }
    still = Math.abs(me.speed) < 0.4 && hand.manual && hand.gas ? still + dt : 0;
    if (Math.hypot(me.u - at[0], me.v - at[1]) > 1.5 || !hand.manual || there) at = [me.u, me.v, t]; else sum.longest = Math.max(sum.longest, t - at[2]);
    if (t - at[2] > 8) bad(r, `stuck: at ${me.u.toFixed(1)}, ${me.v.toFixed(1)}`);
    if (!Number.isFinite(me.u + me.v + me.h + me.y + ride.rest)) { bad(r, 'not a number'); break; }
  }
  sum.stalls += walk.stalls.filter((s) => s.hit).length;
  if (ride.stage === 'done') sum.arrived++; else bad(r, `did not arrive: ${ride.rest.toFixed(0)} m to go at ${me.s.toFixed(0)} m`);
}
console.log(`${many} rides: ${(sum.off / many).toFixed(0)} s off the road each, ${sum.kerbs} kerbs, ${sum.crossed} times across to the other side, ${sum.short} shortcuts and ${sum.caught} fines, ${sum.thrown} times thrown, ${sum.home} times put back, ${sum.fell} scooters and ${sum.stalls} stalls down, longest stop ${sum.longest.toFixed(1)} s, ${sum.arrived} arrived, ${(sum.ms / sum.steps).toFixed(2)} ms a step. ${wrong.length} problems`);
process.exitCode = wrong.length ? 1 : 0;
