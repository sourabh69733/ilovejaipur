// The horns of the road. `horn` is yours. All tunes are made up here.
import { semis } from './kit.js';

// The thin metal plate of an electric horn: a buzz, and most of what you hear is far above its pitch
function plate(k, freqs, t, end, { ring = 2600, body = 0.5, type = 'sawtooth' } = {}) {
  const level = k.gain(), sum = k.gain(0.5), bright = k.filter('peaking', ring, 1.6), reeds = freqs.map((f) => k.osc(type, f, t, end));
  for (const o of reeds) k.line(o, sum);
  bright.gain.value = 13;
  k.line(sum, k.filter('highpass', 500), bright, level, k.out);
  k.line(sum, k.filter('lowpass', 900), k.gain(body), level);
  return { level: level.gain, reeds };
}
const beeps = (k, level, t, list, high = 1) => { let at = t; for (const [long, gap] of list) { k.hold(level, at, long, high, 0.005, 0.014); at += long + gap; } return at; };

// Yours: small, nasal and proud. Held, the battery gives in: it sags, then it croaks
function horn(k, t, { hold }) {
  const f = k.vary(398, 0.012), end = hold ? t + 6.2 : t + 0.62;
  const { level, reeds } = plate(k, [f, f * 1.012, f * 2.02], t, end, { ring: 2300 });
  if (hold) k.hold(level, t, 6, 1, 0.006, 0.03);
  else beeps(k, level, t, k.pick([[[0.2, 0]], [[0.24, 0]], [[0.09, 0.06], [0.19, 0]], [[0.17, 0]]]));
  reeds.forEach((o, i) => {
    const p = f * [1, 1.012, 2.02][i], from = [[t, p * 0.93], [t + 0.03, p]];
    k.glide(o.frequency, hold ? [...from, [t + 1.1, p], [t + 2.6, p * 0.9], [t + 3.4, p * 0.93], [t + 6, p * 0.74]] : [...from, [t + 0.5, p * 0.99]]);
  });
  if (hold) { const wobble = k.osc('triangle', 9, t, end), much = k.gain(); k.glide(much.gain, [[t, 0], [t + 1.3, 0], [t + 6, 34]]); k.line(wobble, much); for (const o of reeds) much.connect(o.frequency); }
}
function car(k, t) {
  const f = k.vary(410, 0.06), list = k.pick([[[0.32, 0]], [[0.1, 0.08], [0.3, 0]], [[0.11, 0.07], [0.11, 0.07], [0.42, 0]], [[0.75, 0]]]), long = list.reduce((s, [a, b]) => s + a + b, 0);
  const { level } = plate(k, [f, f * 1.262, f * 1.267], t, t + long + 0.14, { ring: 1900, body: 0.8 });
  beeps(k, level, t, list);
}
function scooter(k, t) {
  const f = k.vary(690, 0.08), n = k.pick([2, 2, 3, 5]), list = Array.from({ length: n }, () => [k.between(0.05, 0.09), k.between(0.04, 0.06)]);
  const { level } = plate(k, [f, f * 1.02], t, t + n * 0.15 + 0.12, { ring: 3300, body: 0.25, type: 'square' });
  beeps(k, level, t, list);
}
// A rubber bulb on a brass trumpet: pressed it honks, let go it sucks the air back
function bulb(k, t) {
  const n = k.pick([1, 2, 2]), gap = k.between(0.3, 0.36), end = t + n * gap + 0.3, f = k.vary(236, 0.08);
  const o = k.osc('sawtooth', f, t, end), o2 = k.osc('sawtooth', f * 1.01, t, end), level = k.gain(), air = k.gain(), pitch = [], shape = [];
  for (let i = 0; i < n; i++) {
    const a = t + i * gap, p = f * (i % 2 ? 0.9 : 1);
    pitch.push([a, p * 0.8], [a + 0.05, p * 1.15], [a + 0.2, p * 0.84]); shape.push([a, [420, 900, 2100]], [a + 0.06, [760, 1500, 2700]], [a + 0.22, [380, 800, 2000]]);
    k.hold(level.gain, a, 0.16, 1, 0.012, 0.03); k.hit(air.gain, a + 0.2, 0.09, 0.05, 0.03);
  }
  k.glide(o.frequency, pitch); k.glide(o2.frequency, pitch.map(([a, p]) => [a, p * 1.01]));
  const both = k.gain(0.6); k.line(o, both); k.line(o2, both);
  k.line(k.mouth(both, shape, [1, 0.8, 0.35], [4, 5, 7]), level, k.out);
  k.line(k.noise(t, end), k.filter('bandpass', 1500, 1.2), air, k.out);
}

/* ---------- the big ones, that play a tune ---------- */
// Air trumpets. notes: [semitones, long, short of breath]. All of it on a few oscillators that change their pitch
function trumpets(k, t, notes, { base, beat, reeds, dull, sag }) {
  const long = notes.reduce((s, [, l]) => s + l, 0) * beat, end = t + long + 0.3, level = k.gain(), tone = k.filter('lowpass', dull, 1.2), sum = k.gain(0.4);
  const players = reeds.map(([ratio, type]) => { const o = k.osc(type, base * ratio, t, end); k.line(o, sum); return [o, ratio]; });
  k.line(sum, tone, k.bend(2), level, k.out);
  let at = t;
  notes.forEach(([n, l], i) => {
    const f = base * semis(n), last = i === notes.length - 1, held = l * beat - (l * beat > 0.14 ? 0.035 : 0.022);
    for (const [o, ratio] of players) {
      o.frequency.setTargetAtTime(f * ratio * 0.95, at - 0.004, 0.002); o.frequency.setTargetAtTime(f * ratio, at + 0.012, 0.012);
      if (last && sag) o.frequency.setTargetAtTime(f * ratio * 0.72, at + held * 0.45, held * 0.35); // out of air
    }
    k.hold(level.gain, at, held, 1, 0.007, 0.013); at += l * beat;
  });
}
const TRUCK = [ // semitones from the lowest trumpet, and how long, in beats
  [[0, 1], [5, 1], [4, 1], [9, 1], [7, 2], [4, 1], [5, 1], [0, 3]],
  [[7, 1], [7, 1], [2, 1], [7, 1], [11, 1], [7, 1], [2, 2], [4, 1], [0, 3]],
  [[12, 1], [9, 1], [12, 1], [9, 1], [5, 1], [9, 1], [2, 1], [5, 1], [0, 4]],
];
const truck = (k, t) => trumpets(k, t, k.pick(TRUCK), { base: k.vary(294, 0.07), beat: k.between(0.098, 0.122), reeds: [[1, 'sawtooth'], [1.008, 'sawtooth'], [2.01, 'square']], dull: 3400, sag: k.chance(0.35) });
// Two deep trumpets back and forth, quicker than anybody needs, with a step up on the way
function bus(k, t) {
  const up = k.pick([3, 4, 5]), n = k.pick([3, 4]), notes = [];
  for (let i = 0; i < n; i++) notes.push([0, 1], [up, 1]);
  for (let i = 0; i < 2; i++) notes.push([2, 1], [up + 3, 1]);
  notes.push([0, 5]);
  trumpets(k, t, notes, { base: k.vary(172, 0.06), beat: k.between(0.076, 0.092), reeds: [[1, 'sawtooth'], [1.498, 'sawtooth'], [2.006, 'sawtooth']], dull: 2300, sag: k.chance(0.25) });
}

export default {
  horn: { make: horn, level: 0.27, rank: 8, most: 2, fresh: true },
  'horn-car': { make: car, level: 0.19, rank: 3 },
  'horn-scooter': { make: scooter, level: 0.18, rank: 3 },
  'horn-bulb': { make: bulb, level: 1.1, rank: 3 },
  'horn-truck': { make: truck, level: 0.2, rank: 5, most: 1 },
  'horn-bus': { make: bus, level: 0.27, rank: 5, most: 1 },
};
