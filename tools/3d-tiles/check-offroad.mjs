// Drives the auto off the road in Manual, on the real ground and in Node: over the kerb, along the footpath, across the squares and
// through the gaps in the divider. It never ends in a wall, never sits still for long, never loses what it has driven, the traffic
// stays on the road, and in the end every ride arrives. The stalls stand there too: it goes through them, and they are no wall.
//
//   node tools/3d-tiles/check-offroad.mjs 16     so many rides, about 6 seconds each and 8 seconds to build the street. SEED=... for other ones
import { streetOf } from './ground.mjs';
import { createRoute } from '../../jaipur-3d-map/drive/route.js';
import { createRide } from '../../jaipur-3d-map/drive/ride.js';
import { createParked } from '../../jaipur-3d-map/drive/parked.js';
import { createBikes } from '../../jaipur-3d-map/footpath/bikes.js';
import { createSums } from '../../jaipur-3d-map/footpath/sums.js';

const many = +(process.argv[2] ?? 16), { ground: street, standing } = await streetOf(), route = createRoute(), dt = 1 / 60, swing = (h) => Math.atan2(Math.sin(h), Math.cos(h));
let seed = +(process.env.SEED ?? 7); const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const bikes = createBikes({ list: standing.filter((s) => s[4] === 0.85).map(([x, z, c, s]) => ({ u: -z, v: x, h: Math.atan2(c, -s) })), rnd }), ground = createParked({ ground: street, list: bikes.bikes }), walk = createSums({ ground: street, rnd });
const sum = { off: 0, kerbs: 0, home: 0, fell: 0, stalls: 0, longest: 0, arrived: 0, crossed: 0, ms: 0, steps: 0 }, wrong = [], bad = (r, what) => { if (!wrong.some((w) => w[0] === r && w[1] === what.split(':')[0])) { wrong.push([r, what.split(':')[0]]); console.log(`  NOT RIGHT  ride ${r}: ${what}`); } };
// 0 to 60 s: here and there. Then it wants to arrive, and at 100 s it gives the wheel back
for (let r = 0; r < many; r++) {
  const ride = createRide({ route, rnd, many: 52, crash: true, aboard: true, ground }), { me } = ride, kind = r % 4; let still = 0; bikes.reset(); walk.begin({ ride: r + 1 }); let want = null, back = 0, t = 0, at = [me.u, me.v, 0];
  for (; t < 300 && ride.stage !== 'done'; t += dt) {
    if (!want || Math.hypot(want[0] - me.u, want[1] - me.v) < 4 || rnd() < dt / 6) for (let n = 0; n < 40; n++) { const p = route.at(me.s + 8 + rnd() * 22, t > 60 ? -0.5 : kind === 3 ? rnd() * 22 - 10 : rnd() < 0.6 ? -4 - rnd() * 9 : -1); if (ground.room(p[0], p[1]) > 0.7) { want = p; break; } }
    const aim = swing(Math.atan2(want[1] - me.v, want[0] - me.u) - me.h), rev = (back -= dt) > 0; if (still > 1.2) { back = 1.2; still = 0; }
    const there = t > 60 && ride.rest < 2, hand = t > 100 ? { manual: false, steer: 0 } : { manual: true, steer: kind === 2 && t < 60 ? rnd() * 2 - 1 : Math.max(-1, Math.min(1, aim * 2.5)) * (rev ? -1 : 1), gas: !rev && !there, brake: rev && !there, halt: there };
    const { u, v, away } = me, rest = ride.rest, began = performance.now(), s = me.s; ride.step(dt, hand, []); if (hand.manual) { bikes.step(dt, me); walk.step(dt, me); me.speed *= bikes.left * walk.left; sum.fell += bikes.costs.length; } sum.ms += performance.now() - began; sum.steps++;
    const moved = Math.hypot(me.u - u, me.v - v); if (away > 0.5) sum.off += dt; if (Math.abs(route.ahead(s, me.s)) > 20) sum.crossed++;
    for (const e of ride.events.splice(0)) { if (e.what === 'kerb') sum.kerbs++; if (e.what === 'home') { sum.home++; want = null; } }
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
console.log(`${many} rides: ${(sum.off / many).toFixed(0)} s off the road each, ${sum.kerbs} kerbs, ${sum.crossed} times across to the other side, ${sum.home} times put back, ${sum.fell} scooters and ${sum.stalls} stalls down, longest stop ${sum.longest.toFixed(1)} s, ${sum.arrived} arrived, ${(sum.ms / sum.steps).toFixed(2)} ms a step. ${wrong.length} problems`);
process.exitCode = wrong.length ? 1 : 0;
