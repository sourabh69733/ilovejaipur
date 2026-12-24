// Plays the kite game many times without a screen, to see that good and slow players are both served:
//     node tools/3d-tiles/kite-players.mjs
import { createFlight, LONG, GUST, KITES } from '../../jaipur-3d-map/kite/flight.js';
const seeded = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const late = (by) => () => (f) => f.windAt(f.t - by) < GUST; // sees the wind turn, and acts so many seconds later
// People are never equally late. mean and spread in seconds, and how often a turn of the wind is missed until 1.5 s have gone by
const person = (mean, spread, miss) => (rnd) => {
  let was = true, by = 0, next = null;
  const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(rnd() * 6.283);
  const pick = () => mean + gauss() * spread + (rnd() < miss ? 1.5 : 0);
  by = pick();
  return (f) => {
    if (next === null) { for (let d = -1; d <= 3; d += 0.05) if ((f.windAt(f.t + d) < GUST) !== was) { next = f.t + d + by; break; } }
    if (next !== null && f.t >= next) { was = !was; next = null; by = pick(); }
    return was;
  };
};
const players = {
  'exactly right': late(0), 'a good player': person(0.05, 0.16, 0), 'practised': person(0.2, 0.25, 0.04), 'a first try': person(0.55, 0.35, 0.15), 'a slow first try': person(0.9, 0.5, 0.2),
  'always 0.4 s late': late(0.4), 'always 0.8 s late': late(0.8), 'always 1.5 s late': late(1.5), 'half a second early': late(-0.5),
  'always lets go': () => () => false, 'always holds': () => () => true, 'taps without looking': () => (f) => Math.floor(f.t / 1.7) % 2 === 0,
};
for (const [name, make] of Object.entries(players)) {
  const best = [];
  for (let n = 1; n <= 400; n++) { const f = createFlight(seeded(n * 7919)), plays = make(seeded(n * 104729)); while (!f.over) f.step(1 / 60, plays(f)); best.push(f.best); }
  best.sort((a, b) => a - b);
  const past = best.map((b) => KITES.filter((k) => b > k).length);
  console.log(`${name.padEnd(22)} ${best[200].toFixed(0).padStart(3)} m (${best[20].toFixed(0)} to ${best[380].toFixed(0)}), past ${(past.reduce((a, b) => a + b) / 400).toFixed(1)} of 6 kites, past all in ${Math.round(past.filter((p) => p === 6).length / 4)}%`);
}
console.log(`${LONG} seconds a game, 400 games each. In brackets: 9 games of 10 lie between these`);
