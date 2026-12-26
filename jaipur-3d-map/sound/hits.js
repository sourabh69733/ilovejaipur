// What happens to the auto and to whatever stands in its way.

// Struck metal: a few pitches that do not belong together. strikes: [time, how hard, how long it rings]
function metal(k, f, ratios, strikes, end, to = k.out) {
  const from = strikes[0][0];
  ratios.forEach((r, i) => {
    const g = k.gain(); k.line(k.osc(i % 2 ? 'sine' : 'triangle', f * r, from, end), g, to);
    for (const [t, hard, ring] of strikes) k.hit(g.gain, t, hard / (1 + i * 0.35), 0.002, ring / (1 + i * 0.4));
  });
}
const spinDown = (t, gap, less, n) => Array.from({ length: n }, () => { const at = t; t += gap; gap *= less; return at; });

function tyres(k, t) {
  const long = k.between(0.45, 0.95), end = t + long + 0.15, f = k.vary(980, 0.12), level = k.gain(), sum = k.gain(0.5);
  for (const r of [1, 1.31]) { const o = k.osc('sawtooth', f, t, end); k.glide(o.frequency, [[t, f * r * 0.8], [t + 0.07, f * r * 1.06], [t + long * 0.7, f * r], [t + long, f * r * 0.78]]); k.shake(o.frequency, t, end, 420, 60); k.line(o, sum); }
  k.line(sum, k.filter('bandpass', f * 1.5, 1.1), level, k.out);
  k.line(k.noise(t, end), k.filter('bandpass', 2400, 0.8), k.gain(0.35), level);
  k.glide(level.gain, [[t, 0], [t + 0.03, 1], [t + long * 0.75, 0.8], [t + long, 0]]);
}
function scrape(k, t) {
  const long = k.between(0.3, 0.65), end = t + long + 0.1, level = k.gain(), rough = k.gain(0.55), sum = k.gain(1), n = k.noise(t, end);
  for (const [f, q, g] of [[k.vary(1150, 0.1), 9, 1], [k.vary(1900, 0.1), 14, 1.1], [k.vary(3300, 0.1), 16, 0.8]]) k.line(n, k.filter('bandpass', f, q), k.gain(g), sum);
  k.line(n, k.filter('bandpass', 700, 0.7), k.gain(0.16), sum);
  k.shake(rough.gain, t, end, 5, 34);
  k.line(sum, rough, level, k.out);
  k.glide(level.gain, [[t, 0], [t + 0.02, 1], [t + long * 0.6, 0.7], [t + long, 0]]);
}
// The thud, the metal, and then a wheel cover that takes its time to lie down
function crash(k, t) {
  const o = k.osc('sine', 120, t, t + 0.7), low = k.gain(), burst = k.gain(), n = k.noise(t, t + 0.7), f = k.vary(410, 0.12);
  k.glide(o.frequency, [[t, k.vary(190)], [t + 0.05, 92], [t + 0.3, 44]]); k.hit(low.gain, t, 1.5, 0.003, 0.1);
  k.line(o, k.bend(6), low, k.out);
  k.line(n, k.filter('lowpass', 3400), burst, k.out); k.hit(burst.gain, t, 1.3, 0.002, 0.045); k.hit(burst.gain, t + k.between(0.09, 0.14), 0.55, 0.002, 0.05);
  metal(k, f, [1, 1.47, 2.09, 2.76, 3.91, 5.2], [[t, 0.4, 0.16], [t + k.between(0.1, 0.16), 0.22, 0.12]], t + 1);
  const glass = k.gain(); k.line(k.noise(t, t + 1), k.filter('highpass', 4600), glass, k.out);
  for (let i = 0; i < 7; i++) k.hit(glass.gain, t + 0.06 + i * k.between(0.05, 0.1), k.between(0.05, 0.22), 0.002, 0.016);
  const rolls = spinDown(t + k.between(0.45, 0.6), k.vary(0.17, 0.15), k.between(0.83, 0.87), 13);
  metal(k, k.vary(890, 0.15), [1, 1.52, 2.63], rolls.map((at, i) => [at, 0.17 * (1 - i * 0.045), 0.05]), rolls.at(-1) + 0.35);
}
function crate(k, t) {
  const n = 3 + Math.floor(k.rnd() * 3), knocks = []; let at = t;
  for (let i = 0; i < n; i++) { knocks.push([at, i ? k.between(0.35, 0.75) : 1]); at += k.between(0.06, 0.17); }
  const end = at + 0.4, snap = k.gain();
  for (const r of [1, 1.72, 2.6]) { const o = k.osc('sine', 240, t, end), g = k.gain(); for (const [a, hard] of knocks) { o.frequency.setValueAtTime(k.vary(290, 0.25) * r, a); k.hit(g.gain, a, hard / r, 0.002, 0.034 / Math.sqrt(r)); } k.line(o, g, k.out); }
  for (const [a, hard] of knocks) k.hit(snap.gain, a, hard * 1.7, 0.001, 0.016);
  k.line(k.noise(t, end), k.filter('bandpass', 1500, 0.9), snap, k.out);
}
// One bursts, the others hop away: each hop shorter and higher
function fruit(k, t) {
  const splat = k.gain(), wet = k.filter('bandpass', 900, 1.6), n = 3 + Math.floor(k.rnd() * 2), hops = []; let last = t;
  k.glide(wet.frequency, [[t, 1700], [t + 0.12, 480]]); k.hit(splat.gain, t, 1.1, 0.004, 0.04); k.hit(splat.gain, t + 0.09, 0.5, 0.01, 0.03);
  k.line(k.noise(t, t + 0.6), wet, splat, k.out);
  for (let i = 0; i < n; i++) hops.push(spinDown(t + k.between(0.08, 0.4), k.between(0.16, 0.24), 0.72, 7).map((at, j) => [at, k.vary(260, 0.2) * (1 + j * 0.09), 0.62 * 0.8 ** j]));
  last = Math.max(...hops.map((h) => h.at(-1)[0])) + 0.25;
  for (const h of hops) { const o = k.osc('sine', 260, t, last), g = k.gain(); for (const [at, f, hard] of h) { o.frequency.setValueAtTime(f * 1.7, at); o.frequency.setTargetAtTime(f, at, 0.012); k.hit(g.gain, at, hard, 0.003, 0.022); } k.line(o, g, k.out); }
}
// Air, and an engine whose pitch falls as it passes
function near(k, t) {
  const long = k.between(0.42, 0.6), end = t + long + 0.1, air = k.filter('bandpass', 600, 1.1), a = k.gain(), o = k.osc('sawtooth', 190, t, end), b = k.gain(), f = k.vary(205, 0.12), mid = t + long * 0.42;
  k.glide(air.frequency, [[t, 420], [mid, k.vary(1900, 0.2)], [t + long, 380]]); k.glide(a.gain, [[t, 0], [mid, 1], [t + long, 0]]);
  k.line(k.noise(t, end), air, a, k.out);
  k.glide(o.frequency, [[t, f], [mid - 0.05, f * 0.98], [mid + 0.08, f * 0.74], [t + long, f * 0.7]]); k.glide(b.gain, [[t, 0], [mid, 0.3], [t + long, 0]]);
  k.line(o, k.filter('lowpass', 1300), b, k.out);
}
const clinks = (k, t, n) => { let at = t; return Array.from({ length: n }, () => { const one = [at, k.between(0.4, 1), k.between(0.035, 0.09)]; at += k.between(0.035, 0.12); return one; }); };
function coins(k, t) {
  const a = clinks(k, t, 3 + Math.floor(k.rnd() * 3)), b = clinks(k, t + 0.03, 3);
  metal(k, k.vary(3100, 0.1), [1, 1.63, 2.21], a, a.at(-1)[0] + 0.5); metal(k, k.vary(3900, 0.1), [1, 1.48], b, b.at(-1)[0] + 0.5);
}
// Two bells that go up, and the coins
function tip(k, t) {
  const f = k.vary(1175, 0.03), up = k.pick([1.335, 1.5]);
  metal(k, f, [1, 2.01, 3.98], [[t, 0.8, 0.12]], t + 0.7); metal(k, f * up, [1, 2.01, 3.98], [[t + 0.1, 1, 0.2]], t + 1.3);
  const a = clinks(k, t + 0.22, 6); metal(k, k.vary(3300, 0.1), [1, 1.63], a.map(([at, h, r]) => [at, h * 0.4, r]), a.at(-1)[0] + 0.5);
}
// Off the gas at speed, now and then the exhaust has something to say
function backfire(k, t) {
  const n = k.pick([1, 1, 2]), g = k.gain(), low = k.gain(), o = k.osc('sine', 150, t, t + 0.6);
  for (let i = 0; i < n; i++) { const at = t + i * k.between(0.11, 0.17); k.hit(g.gain, at, i ? 1.6 : 2.2, 0.001, 0.024); o.frequency.setValueAtTime(230, at); o.frequency.setTargetAtTime(75, at, 0.02); k.hit(low.gain, at, i ? 0.5 : 0.7, 0.002, 0.035); }
  k.line(k.noise(t, t + 0.6), k.filter('bandpass', 1300, 0.5), g, k.out); k.line(o, k.bend(8), low, k.out);
}

export default {
  tyres: { make: tyres, level: 0.34, rank: 5, gap: 0.35 },
  scrape: { make: scrape, level: 1.7, rank: 5, gap: 0.18 },
  crash: { make: crash, level: 1.4, rank: 9, gap: 0.25 },
  crate: { make: crate, level: 0.84, rank: 6 },
  fruit: { make: fruit, level: 0.53, rank: 6 },
  near: { make: near, level: 0.55, rank: 6, gap: 0.2 },
  coins: { make: coins, level: 0.11, close: true, rank: 7 },
  tip: { make: tip, level: 0.18, close: true, rank: 8, most: 1 },
  backfire: { make: backfire, level: 2.6, rank: 4, gap: 1 },
};
