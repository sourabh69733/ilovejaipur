// The fight: chappals, and the crowd that has come to watch. Nobody is hurt, and nobody says a word you know.
import { semis } from './kit.js';

// Flat rubber on a cheek: a crack that is much too big, and the sole that goes on trembling
function slap(k, t) {
  const g = k.gain(), n = k.noise(t, t + 0.6), palm = k.osc('sine', 260, t, t + 0.6), low = k.gain();
  k.hit(g.gain, t, 5, 0.0006, 0.013); k.hit(g.gain, t + k.between(0.011, 0.017), 3.5, 0.001, 0.026);
  k.line(n, k.filter('bandpass', k.vary(1750, 0.14), 0.6), g, k.out);
  k.glide(palm.frequency, [[t, 420], [t + 0.03, 190], [t + 0.2, 120]]); k.hit(low.gain, t, 0.7, 0.001, 0.03); k.line(palm, low, k.out);
  const sole = k.osc('triangle', 150, t, t + 1.1), wob = k.gain(), f = k.vary(300, 0.15), pitch = []; // doinggg
  for (let i = 0; i < 9; i++) pitch.push([t + 0.03 + i * 0.045, f * (1 + (i % 2 ? 0.34 : -0.16) * (1 - i / 10))]);
  k.glide(sole.frequency, pitch); k.hit(wob.gain, t + 0.03, 1, 0.012, 0.13); k.line(sole, k.bend(2), wob, k.out);
}
// It turns over and over as it flies past: each turn is a small whoosh, highest where it is next to your ear
function whizz(k, t) {
  const long = k.between(0.45, 0.65), end = t + long + 0.1, mid = t + long * 0.5, air = k.filter('bandpass', 700, 1.8), turns = k.gain(0.5), much = k.gain(0.5), spin = k.osc('sine', k.vary(17, 0.15), t, end), level = k.gain(), o = k.osc('triangle', 500, t, end), tone = k.gain(0.2), f = k.vary(560, 0.12);
  k.glide(air.frequency, [[t, 650], [mid, k.vary(2300, 0.12)], [t + long, 520]]); k.glide(level.gain, [[t, 0.08], [mid, 1], [t + long, 0]]);
  k.glide(o.frequency, [[t, f], [mid - 0.05, f], [mid + 0.07, f * 0.68], [t + long, f * 0.62]]);
  k.line(spin, much); much.connect(turns.gain); k.line(k.noise(t, end), air, k.gain(1.5), turns); k.line(o, tone, turns); k.line(turns, level, k.out);
}

/* ---------- the crowd ---------- */
// Many throats, two mouths: the men and the women open theirs together, but each has a pitch and a moment of its own
// score(person, voice): writes the pitch and the level of one of them
function throng(k, t, end, people, shapes, score) {
  for (const [size, group] of [[0.97, people.filter((p) => p.f < 190)], [1.15, people.filter((p) => p.f >= 190)]]) {
    if (!group.length) continue;
    const sum = k.gain(0.5);
    for (const p of group) { const o = k.osc('sawtooth', p.f, t, end), g = k.gain(); score(p, o.frequency, g.gain); k.line(o, g, sum); }
    k.line(k.mouth(sum, shapes.map(([a, s]) => [a, s.map((x) => x * size)]), [1, 0.75, 0.3], [3.5, 5, 7]), k.out);
  }
}
const people = (k, n) => Array.from({ length: n }, (_, i) => ({ i, f: i % 5 < 3 ? k.between(98, 168) : k.between(205, 330), late: k.rnd() }));
const breath = (k, t, end, f, q, points) => { const g = k.gain(); k.glide(g.gain, points); k.line(k.noise(t, end), k.filter('bandpass', f, q), g, k.out); };

// Something has happened. Feet, and more and more of them who ask each other what
function comes(k, t) {
  const long = k.between(2.2, 2.8), end = t + long + 0.5, shapes = [], lips = [[620, 1150, 2450], [380, 1900, 2600], [560, 950, 2400], [420, 850, 2350]]; let s = t;
  while (s < t + long) { shapes.push([s, k.pick(lips)]); s += k.between(0.11, 0.2); }
  throng(k, t, end, people(k, 8), shapes, (p, pitch, level) => { // each comes in later than the one before
    const pts = [], from = t + p.i / 8 * long * 0.5; let at = from;
    while (at < t + long - 0.1) { const l = k.between(0.11, 0.2), f = p.f * k.between(0.95, 1.4); pts.push([at, f * 0.92], [at + l * 0.5, f], [at + l, f * 0.9]); k.hold(level, at, l * 0.7, k.between(0.5, 1) * (0.5 + 0.5 * (at - t) / long), 0.015, 0.02); at += l + (k.chance(0.25) ? k.between(0.1, 0.35) : 0); }
    k.glide(pitch, pts);
  });
  const feet = k.gain(); let at = t; for (const pace = k.between(0.075, 0.095); at < t + long * 0.75; at += k.vary(pace, 0.35)) k.hit(feet.gain, at, k.between(0.5, 1.4) * (1 - 0.6 * (at - t) / long), 0.003, 0.013); // chappals on the road
  k.line(k.noise(t, end), k.filter('bandpass', 820, 0.8), feet, k.out);
}
// Ooooh! Up, because it was close, and then slowly down, because it was only close
function oooh(k, t) {
  const long = k.between(1.1, 1.6), end = t + long + 0.45, high = k.between(1.3, 1.6);
  throng(k, t, end, people(k, 8), [[t, [330, 800, 2300]], [t + long * 0.3, [430, 900, 2400]], [t + long, [310, 730, 2250]]], (p, pitch, level) => {
    const a = t + p.late * 0.16 * (p.i ? 1 : 0), l = long * k.between(0.8, 1), f = p.f;
    k.glide(pitch, [[a, f * 0.95], [a + l * 0.3, f * high], [a + l, f * k.between(0.72, 0.86)]]); k.glide(level, [[a, 0], [a + 0.09, 0.8], [a + l * 0.35, 1], [a + l, 0.15], [a + l + 0.15, 0]]);
  });
  breath(k, t, end, 780, 1.6, [[t, 0], [t + 0.15, 0.3], [t + long, 0.05], [t + long + 0.2, 0]]);
}
// They cheer, two of them put their fingers in their mouths, and somebody claps
function roar(k, t) {
  const long = k.between(2, 2.6), end = t + long + 0.7;
  throng(k, t, end, people(k, 9), [[t, [480, 1000, 2400]], [t + 0.3, [760, 1350, 2700]], [t + long * 0.6, [680, 1500, 2700]], [t + long, [520, 1300, 2500]]], (p, pitch, level) => {
    const up = k.between(1.45, 1.95), pts = [], loud = [[t, 0]]; let at = t + p.late * 0.22 * (p.i ? 1 : 0); // each shouts two or three times
    while (at < t + long - 0.3) { const l = k.between(0.55, 1.05); pts.push([at, p.f * up * 0.75], [at + l * 0.35, p.f * up * k.between(0.95, 1.1)], [at + l, p.f * up * 0.75]); loud.push([at, 0.1], [at + 0.08, 1], [at + l * 0.7, 0.85], [at + l, 0.1]); at += l + 0.02; }
    k.glide(pitch, pts); k.glide(level, [...loud, [t + long + 0.3, 0]]);
  });
  breath(k, t, end, 1250, 0.8, [[t, 0], [t + 0.3, 0.55], [t + long * 0.7, 0.45], [t + long + 0.4, 0]]);
  for (let i = 0; i < 2; i++) { // whistles: up, over the top and down again
    const o = k.osc('sine', 2000, t, end), g = k.gain(), f = k.between(1650, 2100); let at = t + 0.25 + i * k.between(0.3, 0.6); const pts = [];
    for (let j = 0; j < 2 && at < t + long - 0.5; j++) { const l = k.between(0.4, 0.6); pts.push([at, f], [at + l * 0.3, f * 1.12], [at + l * 0.4, f * 0.94], [at + l * 0.8, f * 1.6], [at + l, f * 1.1]); k.hold(g.gain, at, l * 0.32, 0.22, 0.012, 0.012); k.hold(g.gain, at + l * 0.4, l * 0.55, 0.26, 0.015, 0.02); at += l + k.between(0.25, 0.5); }
    k.glide(o.frequency, pts); k.line(o, g, k.out);
  }
  const claps = k.gain(); for (let i = 0; i < 34; i++) k.hit(claps.gain, t + 0.35 + k.rnd() * (long - 0.3), k.between(0.2, 0.75), 0.001, 0.009);
  k.line(k.noise(t, end), k.filter('bandpass', 1350, 1.1), claps, k.out);
}
// Ha ha ha, each at a speed of their own, running down until the breath is gone. One of them starts again
function laugh(k, t) {
  const crowd = people(k, 7), air = k.gain(); let last = t;
  const plans = crowd.map((p) => { let at = t + p.late * 0.3 * (p.i ? 1 : 0), gap = k.between(0.155, 0.215); const n = 6 + Math.floor(k.rnd() * 5), list = []; for (let i = 0; i < n + (p.i ? 0 : 5); i++) { if (!p.i && i === n) at += 0.22; list.push([at, gap, i % n / n]); at += gap; gap *= 1.018; } last = Math.max(last, at); return list; });
  const end = last + 0.25;
  throng(k, t, end, crowd, [[t, [780, 1300, 2600]], [end, [690, 1200, 2500]]], (p, pitch, level) => {
    const pts = []; for (const [at, gap, x] of plans[p.i]) { const f = p.f * (1.75 - 0.75 * x) * k.vary(1, 0.05); pts.push([at, f * 0.92], [at + gap * 0.25, f * 1.08], [at + gap * 0.7, f * 0.86]); k.hold(level, at, gap * 0.42, 1 - 0.55 * x, 0.012, 0.022); if (p.i < 3) k.hit(air.gain, at + gap * 0.62, 0.3 * (1 - x), 0.02, 0.018); }
    k.glide(pitch, pts);
  });
  k.line(k.noise(t, end), k.filter('bandpass', 1500, 0.9), air, k.out); // the h of ha
}

/* ---------- how it ended ---------- */
// A short roll on the dhol that gets tighter, and three blows to finish it
function won(k, t) {
  const hits = []; let at = t, gap = k.between(0.105, 0.12); const n = 10 + 2 * Math.floor(k.rnd() * 3);
  for (let i = 0; i < n; i++) { hits.push([at, i % 4 === 0, 0.5 + 0.4 * i / n]); at += gap; gap = Math.max(0.056, gap * 0.94); }
  for (const l of k.pick([[0.17, 0.17, 0], [0.13, 0.24, 0], [0.24, 0.13, 0]])) { hits.push([at + 0.03, true, l ? 1 : 1.35]); at += l; }
  const last = at + 0.03, end = last + 1.7, skin = k.osc('sine', 80, t, end), dhin = k.gain(), stick = k.osc('triangle', k.vary(410, 0.05), t, end), ta = k.gain(), rim = k.gain(), jhan = k.gain(), n1 = k.noise(t, end);
  for (const [a, deep, hard] of hits) { if (deep) { skin.frequency.setValueAtTime(165, a); skin.frequency.setTargetAtTime(76, a, 0.035); k.hit(dhin.gain, a, hard * 0.5, 0.003, a === last ? 0.16 : 0.075); } k.hit(ta.gain, a, 0.6 * hard, 0.002, 0.026); k.hit(rim.gain, a, 1.8 * hard, 0.001, 0.02); }
  k.hit(jhan.gain, last, 0.4, 0.004, 0.2);
  k.line(skin, dhin, k.bend(3), k.gain(0.9), k.out); k.line(stick, ta, k.out); k.line(n1, k.filter('bandpass', 1900, 0.9), rim, k.out); k.line(n1, k.filter('highpass', 6000), jhan, k.out);
}
// One man from the band, who is sorry for you. Made up here: a sigh, a small hope, and a long way down
function lost(k, t) {
  const f = k.vary(262, 0.04), notes = k.pick([[[5, 0.36], [1, 0.3], [3, 0.26], [-4, 1.35]], [[3, 0.42], [6, 0.24], [0, 0.4], [-5, 1.3]]]), long = notes.reduce((s, [, l]) => s + l, 0), end = t + long + 0.25;
  const mute = k.filter('bandpass', 900, 1.1), level = k.gain(), sum = k.gain(0.6), wave = k.osc('sine', 5.6, t, end), much = k.gain(), pitch = []; let at = t;
  k.line(wave, much);
  notes.forEach(([n, l], i) => {
    const p = f * semis(n), last = i === notes.length - 1;
    pitch.push([at, p * 0.93], [at + 0.06, p], ...(last ? [[at + l * 0.4, p * 0.97], [at + l, p * 0.6]] : [[at + l * 0.85, p * 0.98]]));
    k.hold(level.gain, at, l * (last ? 0.92 : 0.8), 1, 0.02, 0.03);
    mute.frequency.setTargetAtTime(1450, at, 0.03); mute.frequency.setTargetAtTime(620, at + 0.1, last ? 0.35 : 0.08); // the hand before the bell
    if (last) k.glide(much.gain, [[t, 0], [at, 0], [at + 0.3, 7], [at + l, 13]]);
    at += l;
  });
  for (const [r, type] of [[1, 'sawtooth'], [1.006, 'sawtooth'], [2.003, 'square']]) { const o = k.osc(type, f, t, end), g = k.gain(r > 2 ? 0.18 : 0.6); k.glide(o.frequency, pitch.map(([a, p]) => [a, p * r])); much.connect(o.frequency); k.line(o, g, sum); }
  k.line(sum, mute, level, k.out); k.line(sum, k.filter('lowpass', 520), k.gain(0.35), level);
}

export default {
  'chappal-slap': { make: slap, level: 0.69, rank: 9, fresh: true },
  'chappal-fly': { make: whizz, level: 0.82, rank: 7 },
  'crowd-ooh': { make: oooh, level: 0.47, rank: 7, most: 1, fresh: true },
  'crowd-comes': { make: comes, level: 0.83, rank: 6, most: 1, fresh: true },
  'crowd-roar': { make: roar, level: 0.47, rank: 7, most: 1, fresh: true },
  'crowd-laugh': { make: laugh, level: 0.96, rank: 7, most: 1, fresh: true },
  'dhol-win': { make: won, level: 0.42, rank: 8, most: 1, fresh: true },
  'trumpet-loss': { make: lost, level: 0.84, rank: 8, most: 1, fresh: true },
};
