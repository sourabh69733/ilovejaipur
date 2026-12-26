// The footpath, and all that stands on it when you come along.
import { metal, spinDown } from './kit.js';

// The kerb: front wheel, back wheels, the body that comes down on its springs, and everything loose in it
function kerb(k, t) {
  const back = t + k.between(0.13, 0.2), sit = back + k.between(0.1, 0.14), blows = [[t, 1], [back, 1.25], [sit, 0.5]], end = sit + 0.7;
  const o = k.osc('sine', 150, t, end), low = k.gain(), tyre = k.gain();
  for (const [a, hard] of blows) { o.frequency.setValueAtTime(k.vary(185, 0.1), a); o.frequency.setTargetAtTime(58, a, 0.03); k.hit(low.gain, a, hard * 0.55, 0.004, 0.065); k.hit(tyre.gain, a, hard * 2.2, 0.003, 0.024); }
  k.line(o, low, k.bend(4), k.out); k.line(k.noise(t, end), k.filter('bandpass', 760, 0.8), tyre, k.out);
  const loose = Array.from({ length: 7 }, (_, i) => [t + 0.03 + i * k.between(0.045, 0.075), k.between(0.2, 0.5), 0.035]).sort((a, b) => a[0] - b[0]);
  metal(k, k.vary(720, 0.12), [1, 1.63, 2.9], loose, end);
}
// Plastic chairs are light: they clack, hop, turn over and scrape a little
function chairs(k, t, { count = 0 }) {
  const n = count > 0 ? Math.round(Math.min(8, count)) : 2 + Math.floor(k.rnd() * 3), knocks = [];
  for (let i = 0; i < n; i++) spinDown(t + (i ? k.between(0.03, 0.34) : 0), k.between(0.12, 0.2), 0.76, 5).forEach((at, j) => knocks.push([at, (i ? k.between(0.6, 0.95) : 1) * 0.68 ** j]));
  knocks.sort((a, b) => a[0] - b[0]);
  const end = knocks.at(-1)[0] + 0.3, snap = k.gain();
  for (const [r, loud] of [[1, 1], [2.17, 0.7], [3.46, 0.4]]) { const o = k.osc('triangle', 400, t, end), g = k.gain(); for (const [a, hard] of knocks) { o.frequency.setValueAtTime(k.vary(430, 0.16) * r, a); k.hit(g.gain, a, hard * loud, 0.001, 0.019 / Math.sqrt(r)); } k.line(o, g, k.out); }
  for (const [a, hard] of knocks) k.hit(snap.gain, a, hard, 0.001, 0.009);
  k.line(k.noise(t, end), k.filter('bandpass', 2300, 0.8), snap, k.out);
  const drag = k.gain(), from = t + k.between(0.1, 0.25), long = k.between(0.2, 0.35), hum = k.osc('sawtooth', k.vary(155, 0.15), from, from + long + 0.1);
  k.shake(hum.frequency, from, from + long + 0.1, 260, 40); k.hold(drag.gain, from, long, 0.3, 0.04, 0.03); k.line(hum, k.filter('bandpass', 1050, 2), drag, k.out);
}
// Clay: a dull bang for each pot, and shards that ring short and high
function pots(k, t, { count = 0 }) {
  const n = count > 0 ? Math.round(Math.min(8, count)) : 2 + Math.floor(k.rnd() * 3), breaks = []; let at = t;
  for (let i = 0; i < n; i++) { breaks.push(at); at += k.between(0.07, 0.21); }
  const bits = breaks.flatMap((a) => Array.from({ length: 6 }, () => a + 0.02 + k.rnd() ** 1.6 * 0.5)).sort((a, b) => a - b), end = bits.at(-1) + 0.35;
  const belly = k.osc('sine', 300, t, end), low = k.gain(), burst = k.gain();
  for (const a of breaks) { belly.frequency.setValueAtTime(k.vary(410, 0.25), a); belly.frequency.setTargetAtTime(190, a, 0.02); k.hit(low.gain, a, 0.9, 0.002, 0.034); k.hit(burst.gain, a, 1.4, 0.001, 0.026); }
  k.line(belly, low, k.out); k.line(k.noise(t, end), k.filter('bandpass', 1800, 0.6), burst, k.out);
  for (let i = 0; i < 3; i++) { const o = k.osc('triangle', 1800, t, end), g = k.gain(); for (let j = i; j < bits.length; j += 3) { o.frequency.setValueAtTime(k.between(1300, 3900), bits[j]); k.hit(g.gain, bits[j], k.between(0.12, 0.45), 0.001, k.between(0.01, 0.026)); } k.line(o, g, k.out); }
}
// Cloth: thread after thread, quicker and higher, and a last jerk
function cloth(k, t) {
  const long = k.between(0.38, 0.7), end = t + long + 0.15, tone = k.filter('bandpass', 1500, 0.9), threads = k.gain(0.45), much = k.gain(0.55), saw = k.osc('sawtooth', 70, t, end), level = k.gain(), top = k.vary(3300, 0.12);
  k.glide(tone.frequency, [[t, top * 0.4], [t + long * 0.8, top * 0.85], [t + long, top * 1.25]]);
  k.glide(saw.frequency, [[t, k.vary(62, 0.15)], [t + long, k.vary(170, 0.15)]]); k.shake(saw.frequency, t, end, 160, 20); k.line(saw, much); much.connect(threads.gain);
  k.glide(level.gain, [[t, 0], [t + 0.015, 0.8], [t + long * 0.3, 0.5], [t + long * 0.85, 0.85], [t + long, 1.1], [t + long + 0.035, 0]]);
  k.line(k.noise(t, end), tone, threads, level, k.out);
}
// Steel glasses that jump about, and the kettle with its lid
function steel(k, t) {
  const kettle = t + k.between(0.03, 0.12), hops = spinDown(kettle, k.between(0.21, 0.28), 0.72, 5), lid = spinDown(kettle + k.between(0.3, 0.45), 0.13, 0.86, 11);
  metal(k, k.vary(505, 0.1), [1, 2.12, 3.37, 5.05], hops.map((a, i) => [a, 0.8 * 0.6 ** i, 0.13]), hops.at(-1) + 1);
  metal(k, k.vary(1480, 0.08), [1, 1.55], lid.map((a, i) => [a, 0.24 * (1 - i * 0.07), 0.045]), lid.at(-1) + 0.35);
  for (let i = 0; i < 3; i++) { const l = spinDown(t + i * k.between(0.04, 0.13), k.between(0.13, 0.2), 0.78, 7); metal(k, k.vary(2550, 0.2), [1, 1.53], l.map((a, j) => [a, 0.5 * 0.76 ** j, 0.05]), l.at(-1) + 0.4); }
}
// Fruit that rolls away over the stones: soft knocks, many at first, and one that will not stop
function roll(k, t) {
  const long = k.between(1.3, 2), end = t + long + 0.3;
  for (let i = 0; i < 4; i++) {
    const o = k.osc('triangle', 300, t, end), g = k.gain(), f = k.vary(330, 0.25), until = t + long * (i ? k.between(0.45, 0.8) : 1); let at = t + i * 0.03, gap = k.between(0.05, 0.075);
    while (at < until) { const x = (at - t) / (until - t); o.frequency.setValueAtTime(k.vary(f, 0.1) * 1.4, at); o.frequency.setTargetAtTime(f, at, 0.01); k.hit(g.gain, at, (1 - 0.8 * x) * k.between(0.3, 0.75), 0.004, 0.016); at += k.vary(gap, 0.25); gap *= 1.06; }
    k.line(o, g, k.out);
  }
  const g = k.gain(); k.glide(g.gain, [[t, 0], [t + 0.05, 0.5], [t + long * 0.8, 0]]); k.line(k.noise(t, end), k.filter('bandpass', 700, 1), g, k.out);
}
// Water: the wheel hits it, a sheet goes up, and it comes down in drops
function splash(k, t) {
  const g = k.gain(), sheet = k.filter('bandpass', 700, 0.6), o = k.osc('sine', 130, t, t + 0.5), low = k.gain(), rain = k.gain(), end = t + 1.5;
  k.glide(o.frequency, [[t, 150], [t + 0.12, 62]]); k.hit(low.gain, t, 0.9, 0.006, 0.05); k.line(o, k.bend(3), low, k.out);
  k.glide(sheet.frequency, [[t, 520], [t + 0.09, k.vary(2500, 0.15)], [t + 0.6, 1100]]); k.hit(g.gain, t, 1.2, 0.035, k.between(0.11, 0.16));
  const n = k.noise(t, end); k.line(n, sheet, g, k.out);
  for (let i = 0; i < 22; i++) k.hit(rain.gain, t + 0.2 + k.rnd() ** 1.3 * 0.75, k.between(0.08, 0.34), 0.002, 0.009);
  k.line(n, k.filter('bandpass', 3600, 0.9), rain, k.out);
  const drops = k.osc('sine', 900, t, end), d = k.gain(); let at = t + 0.24;
  while (at < t + 1) { const f = k.between(650, 1500); drops.frequency.setValueAtTime(f, at); drops.frequency.linearRampToValueAtTime(f * 1.5, at + 0.035); k.hit(d.gain, at, k.between(0.08, 0.26), 0.004, 0.012); at += k.between(0.05, 0.12); }
  k.line(drops, d, k.out);
}

export default {
  kerb: { make: kerb, level: 0.43, rank: 7, gap: 0.3, fresh: true },
  chairs: { make: chairs, level: 0.82, rank: 6 },
  pots: { make: pots, level: 0.48, rank: 6 },
  cloth: { make: cloth, level: 0.69, rank: 5 },
  steel: { make: steel, level: 0.26, rank: 6 },
  'fruit-roll': { make: roll, level: 0.38, rank: 4 },
  splash: { make: splash, level: 0.74, rank: 6 },
};
