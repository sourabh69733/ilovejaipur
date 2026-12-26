// The heavy ones: a crash, the auto on its side, a row of scooters, a railing, and a horn that does not get over it.
// What makes them heavy: the deep blow is bent, so that a phone gives its overtones, the metal gives way in many small steps instead of
// one, a second blow follows when the rest of the body arrives, and engine and street step back.
import { metal, spinDown } from './kit.js';

// The deep blow. blows: [time, how hard]
function thud(k, blows, { high = 175, deep = 42, away = 0.11, end }) {
  const o = k.osc('sine', high, blows[0][0], end), g = k.gain();
  for (const [t, hard] of blows) { o.frequency.setValueAtTime(k.vary(high, 0.1), t); o.frequency.setTargetAtTime(deep, t, 0.055); k.hit(g.gain, t, hard, 0.003, away); }
  k.line(o, g, k.bend(5), k.gain(1.1), k.out);
}
// Sheet metal that folds: many small snaps, close together at first, and duller as it goes
function crumple(k, t, long, hard, n) {
  const g = k.gain(), tone = k.filter('lowpass', 5200), end = t + long + 0.4;
  for (let i = 0; i < n; i++) { const x = (i / n) ** 1.5; k.hit(g.gain, t + x * long + k.between(0, 0.012), hard * (1 - 0.75 * x) * (i ? k.between(0.45, 1) : 1), 0.002, k.between(0.016, 0.045)); }
  k.glide(tone.frequency, [[t, 5200], [t + long * 0.5, 2100], [t + long, 900]]);
  k.line(k.noise(t, end), tone, g, k.bend(3), k.out);
}
const shards = (k, t, n, loud) => { const g = k.gain(); let at = t; for (let i = 0; i < n; i++) { k.hit(g.gain, at, loud * k.between(0.25, 1), 0.001, 0.014); at += k.between(0.03, 0.1); } k.line(k.noise(t, at + 0.15), k.filter('highpass', 4300), g, k.out); };

// The blow, the metal that folds, glass, and then a wheel cover that takes its time to lie down
function crash(k, t) {
  const second = t + k.between(0.12, 0.19), third = second + k.between(0.16, 0.24), f = k.vary(118, 0.14);
  thud(k, [[t, 1.5], [second, 1.1], [third, 0.45]], { end: t + 1.4, away: 0.13 });
  crumple(k, t, k.between(0.42, 0.6), 1.5, 15);
  metal(k, f, [1, 1.63, 2.42, 3.55, 5.3, 8.1], [[t, 0.62, 0.2], [second, 0.5, 0.17], [third, 0.22, 0.13]], t + 1.7);
  shards(k, t + 0.07, 11, 0.24);
  const rolls = spinDown(t + k.between(0.62, 0.8), k.vary(0.17, 0.15), k.between(0.83, 0.87), 13);
  metal(k, k.vary(890, 0.15), [1, 1.52, 2.63], rolls.map((at, i) => [at, 0.15 * (1 - i * 0.045), 0.05]), rolls.at(-1) + 0.35);
}
// The auto falls on its side: the frame groans, then all of its tin at once, twice, and what was in it falls after
function topple(k, t) {
  const down = t + k.between(0.16, 0.24), again = down + k.between(0.19, 0.27), rest = again + k.between(0.12, 0.17), f = k.vary(152, 0.12), end = rest + 1.2;
  const groan = k.osc('sawtooth', 90, t, down + 0.1), g = k.gain(); k.glide(groan.frequency, [[t, k.vary(72, 0.1)], [down, 190]]); k.shake(groan.frequency, t, down + 0.1, 260, 45);
  k.glide(g.gain, [[t, 0], [t + 0.04, 0.35], [down, 0.6], [down + 0.05, 0]]); k.line(groan, k.filter('bandpass', 620, 2.2), g, k.out);
  thud(k, [[down, 1], [again, 0.55], [rest, 0.25]], { high: 170, end });
  crumple(k, down, 0.34, 1.5, 9); crumple(k, again, 0.12, 0.7, 4);
  metal(k, f, [1, 1.41, 2.23, 3.18, 4.7], [[down, 0.9, 0.26], [again, 0.6, 0.2], [rest, 0.3, 0.14]], end); // the roof is a drum
  const loose = Array.from({ length: 6 }, () => [down + k.between(0.05, 0.75), k.between(0.08, 0.22), 0.03]).sort((a, b) => a[0] - b[0]);
  metal(k, k.vary(1240, 0.15), [1, 1.71], loose, end);
}
// On its side along the road, for as long as somebody asks: it grinds, sings, catches on the stones and throws sparks
function slide(k, t) {
  const far = 1e5, n = k.noise(t, far), sum = k.gain(), rough = k.gain(0.6), catches = k.gain(0.75), sparks = k.gain(0.14), low = k.gain(1.5), wander = k.gain(1500); k.line(n, k.filter('lowpass', 3), wander); // they sing up and down together
  for (const [f, q, g] of [[290, 5, 1.5], [610, 8, 1.4], [1180, 14, 1.3], [2150, 20, 1.2]]) {
    const b = k.filter('bandpass', k.vary(f, 0.08), q); wander.connect(b.detune); k.line(n, b, k.gain(g), rough);
  }
  k.shake(rough.gain, t, far, 5, 38); k.shake(catches.gain, t, far, 9, 5);
  k.line(rough, catches, k.bend(4), sum, k.out);
  k.line(k.noise(t, far, 'pink'), k.filter('lowpass', 210), low, catches);
  k.line(n, k.filter('highpass', 5200), sparks, catches);
  k.glide(sum.gain, [[t, 0], [t + 0.03, 1]]); k.end = far;
}
// Parked scooters, one takes the next. count: how many, every: seconds from one to the next, else they get quicker by themselves
function scooters(k, t, { count = 0, every = 0 }) {
  const n = count > 0 ? Math.round(Math.min(12, count)) : 5 + Math.floor(k.rnd() * 3), falls = []; let at = t, gap = every > 0 ? every : k.between(0.27, 0.33);
  for (let i = 0; i < n; i++) { falls.push(at); at += k.vary(gap, 0.12); if (!(every > 0)) gap = Math.max(0.13, gap * 0.88); }
  const last = falls.at(-1), end = last + 1.3, hard = (i) => (i === n - 1 ? 1.25 : k.between(0.7, 1)), g = k.gain(), shell = k.filter('bandpass', 780, 0.8);
  thud(k, falls.map((a, i) => [a + 0.012, 0.5 * hard(i)]), { high: 190, deep: 68, away: 0.055, end });
  for (const a of falls) { shell.frequency.setValueAtTime(k.vary(820, 0.35), a); k.hit(g.gain, a, 1.5, 0.002, 0.028); k.hit(g.gain, a + k.between(0.05, 0.08), 0.8, 0.002, 0.022); }
  k.line(k.noise(t, end), shell, g, k.bend(2), k.out); // the plastic of their sides
  metal(k, k.vary(385, 0.1), [1, 1.57, 2.71, 4.1], falls.map((a, i) => [a, 0.42 * hard(i), i === n - 1 ? 0.2 : 0.085]), end);
  metal(k, k.vary(2380, 0.1), [1, 1.49], falls.map((a) => [a + k.between(0.02, 0.06), k.between(0.05, 0.16), 0.05]), end); // stands and mirrors
  const rolls = spinDown(last + 0.32, 0.12, 0.84, 8); metal(k, k.vary(1310, 0.1), [1, 1.6], rolls.map((a, i) => [a, 0.13 * (1 - i * 0.09), 0.035]), rolls.at(-1) + 0.3); // one mirror goes on
}
// A railing: a clang that runs along the bars, then iron that gives way slowly, in jerks, lower and lower
function railing(k, t) {
  const long = k.between(0.75, 1.15), end = t + long + 1.5, f = k.vary(236, 0.1), bars = Array.from({ length: 5 }, (_, i) => [t + i * k.between(0.035, 0.06), 0.85 * 0.8 ** i, 0.24]).sort((a, b) => a[0] - b[0]);
  thud(k, [[t, 1]], { high: 160, end: t + 0.8, away: 0.08 });
  metal(k, f, [1, 2.32, 3.86, 6.1], [...bars, [t + long, 0.4, 0.2]], end);
  const o = k.osc('sawtooth', 60, t, end), level = k.gain(), jerks = [], sum = k.gain(1); let at = t + 0.12, p = k.vary(74, 0.12);
  while (at < t + long) { const l = k.between(0.05, 0.16); jerks.push([at, p * 0.8], [at + l * 0.8, p * k.between(1.15, 1.5)]); k.hold(level.gain, at, l * 0.75, k.between(0.6, 1), 0.012, 0.014); at += l; p *= 0.95; }
  k.glide(o.frequency, jerks); k.shake(o.frequency, t, end, 90, 30);
  for (const [a, b, q, g] of [[430, 300, 9, 1.3], [990, 720, 12, 1.2], [1850, 1500, 14, 0.7]]) { const b1 = k.filter('bandpass', a, q); k.glide(b1.frequency, [[t, k.vary(a, 0.08)], [t + long, b]]); k.line(o, b1, k.gain(g), sum); }
  k.line(sum, level, k.gain(1.6), k.out);
}
// The horn sticks. It sags with the battery, drops out, comes back, croaks and is dead
function stuck(k, t) {
  const long = k.between(5, 6.4), end = t + long + 0.4, f = k.vary(398, 0.02), level = k.gain(), sum = k.gain(0.5), bright = k.filter('peaking', 2300, 1.6), dull = k.filter('lowpass', 7000), wobble = k.osc('triangle', 11, t, end), much = k.gain();
  bright.gain.value = 13; const fall = [[0, 0.94], [0.03, 1], [0.3, 0.97], [0.55, 0.84], [0.8, 0.62], [1, 0.36]];
  for (const r of [1, 1.017, 2.02]) { const o = k.osc('sawtooth', f, t, end); k.glide(o.frequency, fall.map(([x, y]) => [t + x * long, f * r * y])); much.connect(o.frequency); k.line(o, sum); }
  k.line(wobble, much); k.glide(much.gain, [[t, 0], [t + long * 0.3, 3], [t + long, 40]]); k.glide(wobble.frequency, [[t, 13], [t + long, 6]]);
  k.glide(dull.frequency, [[t, 7000], [t + long * 0.5, 4200], [t + long, 900]]);
  k.line(sum, k.filter('highpass', 380), bright, dull, level, k.out);
  let at = t;
  while (at < t + long - 0.15) { // the further it is, the more often it drops out
    const x = (at - t) / long, l = Math.min(k.between(0.9, 1.5) * (1 - x) ** 1.4 + k.between(0.07, 0.16), t + long - at);
    k.hold(level.gain, at, l, 1 - 0.65 * x, 0.008, 0.02); at += l + k.between(0.05, 0.09) + 0.13 * x * k.rnd();
  }
}

export default {
  crash: { make: crash, level: 0.52, rank: 10, gap: 0.25, fresh: true, duck: 0.3 },
  topple: { make: topple, level: 0.4, rank: 9, gap: 0.4, fresh: true, duck: 0.3 },
  slide: { make: slide, level: 0.31, rank: 8, most: 1, stays: true, linger: 0.6, fresh: true },
  scooters: { make: scooters, level: 0.4, rank: 8, most: 1, fresh: true, duck: 0.45 },
  railing: { make: railing, level: 0.43, rank: 8, gap: 0.3 },
  'horn-stuck': { make: stuck, level: 0.13, rank: 6, most: 1 },
};
