// Can every wish of a passenger be won, and lost? Scripted people drive it: careful, quick, wild, and with full gas into everything.
//   node tools/3d-tiles/check-wishes.mjs [rides of each kind, 16 if left out]     about half a minute
import { createRoute } from '../../jaipur-3d-map/drive/route.js';
import { createRide } from '../../jaipur-3d-map/drive/ride.js';
import { createWish, WHO } from '../../jaipur-3d-map/drive/wishes.js';
import { createSums } from '../../jaipur-3d-map/events/sums.js';
import { outside } from '../../jaipur-3d-map/drive/outside.js';
import { manualDrivers } from './drivers.mjs';

const many = +(process.argv[2] ?? 16), route = createRoute(), M = manualDrivers(route), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), swing = (h) => Math.atan2(Math.sin(h), Math.cos(h));
const quick = (pace) => (t, r, ride) => { // full gas, to the side with more room, and brakes for the stop
  const { me, cars } = ride;
  if (ride.stage === 'pickup' || ride.rest < 32 || Math.cos(me.off ?? 0) < 0.3) return M.sensible(t, r, ride);
  const [a, b] = route.sides(me.s + 6); let best = 0, most = -9, bend = 0;
  for (let d = a + 0.1; d <= b; d += 0.35) { let free = 30; for (const o of cars) { const on = route.ahead(me.s, o.s); if (on > -2 && on < free && Math.abs(o.d - d) < o.wide + 0.85) free = on; } free -= Math.abs(d - me.d) * 2; if (free > most) { most = free; best = d; } }
  for (let m = 0; m < 18; m += 2) bend = Math.max(bend, Math.abs(route.bend(me.s + m)));
  const [u, v] = route.at(me.s + 3 + me.speed * 0.6, best), go = Math.min(pace, Math.sqrt(6 / Math.max(bend, 0.01)));
  return { steer: clamp(swing(Math.atan2(v - me.v, u - me.u) - me.h) * 2.6, -1, 1), gas: me.speed < go, halt: me.speed > go + 1.5 };
};
const PEOPLE = { careful: M.sensible, quick: quick(12), wild: (t, r, ride) => (ride.stage === 'ride' && ride.rest > 40 ? { steer: Math.sin(t * 2.2) > 0 ? 1 : -1, gas: true } : M.sensible(t, r, ride)), 'full gas': (t, r, ride) => (ride.rest > 40 ? M['gas, no steering'](t, r, ride) : M.sensible(t, r, ride)) };
const times = Object.fromEntries(Object.keys(PEOPLE).map((n) => [n, []])), won = Object.fromEntries(WHO.map((who) => [who, {}])), early = Object.fromEntries(WHO.map((who) => [who, []])); // early: how far into the ride it was won
for (const [name, f] of Object.entries(PEOPLE)) for (let seed = 1; seed <= many; seed++) {
  let k = seed * 7919, t = 0; const rnd = () => { k = (k * 1664525 + 1013904223) >>> 0; return k / 4294967296; }, ride = createRide({ route, rnd, many: [35, 50, 74][seed % 3], crash: true, aboard: true }), wishes = WHO.map(createWish), street = createSums({ route, rnd, keep: ride.keep });
  street.begin({ ride: 1 + seed % 6, seconds: 62 });
  const at = {};
  while (ride.stage !== 'done' && t < 300) {
    street.step(1 / 60, ride.me, ride.cars); const { boxes, more } = outside(route, ride.me, street);
    ride.step(1 / 60, { manual: true, ...f(t, rnd, ride, {}) }, [], boxes, more); t += 1 / 60;
    for (const e of ride.events.splice(0)) if (ride.stage === 'ride') for (const w of wishes) w.happened(e.what, e.fast);
    if (ride.stage === 'ride') for (const w of wishes) w.step(ride.time, ride.rest);
    for (const w of wishes) if (w.state === 'won') at[w.who] ??= ride.time;
  }
  times[name].push(ride.time);
  for (const w of wishes) won[w.who][name] = (won[w.who][name] ?? 0) + (w.end() === 'won' ? 1 : 0);
  for (const w of wishes) if (w.state === 'won') early[w.who].push((at[w.who] ?? ride.time) / ride.time);
}
console.log(`won, of ${many}`.padEnd(14) + Object.keys(PEOPLE).map((n) => n.padEnd(10)).join('') + 'won after');
console.log('seconds'.padEnd(14) + Object.values(times).map((l) => { l.sort((a, b) => a - b); return `${l[0].toFixed(0)}-${l[l.length >> 1].toFixed(0)}-${l.at(-1).toFixed(0)}`.padEnd(10); }).join(''));
let bad = 0;
for (const [who, by] of Object.entries(won)) {
  const all = Object.values(by), when = early[who].sort((a, b) => a - b), half = when[when.length >> 1] ?? 1, soon = half < 0.5, ok = Math.max(...all) >= many * 0.5 && Math.min(...all) <= many * 0.5;
  console.log(who.padEnd(14) + all.map((n) => String(n).padEnd(10)).join('') + `${(half * 100).toFixed(0)}% of the ride` + (soon ? '\n  NOT RIGHT  won too soon' : '') + (ok ? '' : '\n  NOT RIGHT  nobody can win it, or nobody can lose it')); if (!ok || soon) bad++;
}
console.log(`${WHO.length} wishes, ${bad} problem${bad === 1 ? '' : 's'}`);
process.exit(bad ? 1 : 0);
