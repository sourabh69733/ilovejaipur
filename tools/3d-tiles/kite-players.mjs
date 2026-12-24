// Plays the kite game many times without a screen, to see that good and slow players are both served:
//     node tools/3d-tiles/kite-players.mjs
import { createFlight, LONG, GUST } from '../../jaipur-3d-map/kite/flight.js';
const seeded = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const late = (by) => (f) => f.windAt(f.t - by) < GUST; // sees the wind turn, and acts so many seconds later
const players = {
  'exactly right': late(0), '0.4 s late': late(0.4), '0.8 s late': late(0.8), '1.5 s late': late(1.5), '2.5 s late': late(2.5), 'half a second early': late(-0.5),
  'always lets go': () => false, 'always holds': () => true, 'the wrong way round': (f) => f.wind >= GUST, 'taps without looking': (f) => Math.floor(f.t / 1.7) % 2 === 0,
};
for (const [name, plays] of Object.entries(players)) {
  const best = [], end = [];
  for (let n = 1; n <= 200; n++) { const f = createFlight(seeded(n * 7919)); while (!f.over) f.step(1 / 60, plays(f)); best.push(f.best); end.push(f.height); }
  best.sort((a, b) => a - b);
  console.log(`${name.padEnd(22)} highest ${best[100].toFixed(0).padStart(3)} m (from ${best[10].toFixed(0)} to ${best[190].toFixed(0)}), at the end ${(end.reduce((a, b) => a + b) / 200).toFixed(0)} m`);
}
console.log(`${LONG} seconds a game`);
