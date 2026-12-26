// Everybody with a voice: animals, a constable's whistle, and people, who say nothing you can understand.

function cow(k, t) {
  const long = k.between(1.3, 2.1), end = t + long + 0.2, f = k.vary(142, 0.14), o = k.osc('sawtooth', f, t, end), level = k.gain();
  k.glide(o.frequency, [[t, f * 0.8], [t + long * 0.3, f * 1.12], [t + long * 0.7, f * 1.06], [t + long, f * 0.7]]); k.shake(o.frequency, t, end, 60, 18);
  const m = k.mouth(o, [[t, [230, 620, 1900]], [t + long * 0.22, [260, 700, 1950]], [t + long * 0.42, [520, 960, 2300]], [t + long * 0.8, [430, 820, 2250]], [t + long, [260, 640, 1900]]], [1, 0.9, 0.35], [3, 5, 7]);
  k.line(m, level, k.out); k.line(k.noise(t, end), k.filter('bandpass', 750, 1), k.gain(0.07), level);
  k.glide(level.gain, [[t, 0], [t + 0.12, 0.5], [t + long * 0.42, 1], [t + long * 0.8, 0.75], [t + long, 0]]);
}
function dog(k, t) {
  const n = 2 + Math.floor(k.rnd() * 3), f = k.vary(330, 0.22), pitch = [], shape = [], level = k.gain(); let at = t;
  const starts = Array.from({ length: n }, () => { const a = at; at += k.between(0.2, 0.34) + (k.chance(0.2) ? 0.25 : 0); return a; }), end = starts.at(-1) + 0.4;
  const o = k.osc('sawtooth', f, t, end), both = k.gain(0.8);
  for (const a of starts) { const p = k.vary(f, 0.07); pitch.push([a, p * 0.8], [a + 0.045, p * 1.75], [a + 0.13, p * 0.75]); shape.push([a, [480, 1150, 2500]], [a + 0.05, [980, 1750, 3100]], [a + 0.14, [500, 1100, 2500]]); k.hold(level.gain, a, 0.085, k.between(0.8, 1), 0.006, 0.022); }
  k.glide(o.frequency, pitch); k.shake(o.frequency, t, end, 260, 90);
  k.line(o, both); k.line(k.noise(t, end), k.gain(0.3), both);
  k.line(k.mouth(both, shape, [1, 0.8, 0.4], [3, 4, 6]), level, k.out);
}
// A scolding: quick shrieks, some with the voice breaking, and at times two deep hoots first
function monkey(k, t) {
  const n = 5 + Math.floor(k.rnd() * 5), hoots = k.chance(0.5) ? 2 : 0, pitch = [], shape = [], level = k.gain(); let at = t;
  for (let i = 0; i < hoots + n; i++) {
    const deep = i < hoots, p = deep ? k.vary(360, 0.08) : k.vary(1050, 0.16), long = deep ? 0.13 : k.between(0.045, 0.1);
    pitch.push([at, p * 0.75], [at + long * 0.5, p * (deep ? 1.1 : 1.5)], [at + long, p * 0.85]); shape.push([at, deep ? [420, 800, 2200] : [1200, 2300, 3600]], [at + long, deep ? [480, 900, 2300] : [1500, 2700, 3800]]);
    k.hold(level.gain, at, long, deep ? 0.9 : k.between(0.6, 1), 0.006, 0.012); at += long + (deep ? 0.1 : k.between(0.03, 0.09));
  }
  const end = at + 0.15, o = k.osc('sawtooth', pitch[0][1], t, end); k.glide(o.frequency, pitch); k.shake(o.frequency, t, end, 500, 110);
  k.line(k.mouth(o, shape, [1, 0.7, 0.2], [2.5, 4, 6]), level, k.out);
}
// Wings, quick and then slower, and one or two that coo about it
function pigeons(k, t) {
  const flap = k.gain(), n = 11 + Math.floor(k.rnd() * 7); let at = t, gap = k.between(0.05, 0.062);
  for (let i = 0; i < n; i++) { k.hit(flap.gain, at, (0.5 + k.rnd() * 0.5) * (1 - i / n * 0.75), 0.012, 0.012); at += gap; gap *= 1.035; }
  k.line(k.noise(t, at + 0.15), k.filter('bandpass', k.vary(1500, 0.15), 0.8), flap, k.out);
  const calls = 1 + Math.floor(k.rnd() * 2), from = t + k.between(0.3, 0.6); let c = from;
  const o = k.osc('triangle', 400, from, from + calls * 0.75 + 0.2), roll = k.osc('sine', k.vary(24, 0.1), from, from + calls * 0.75 + 0.2), level = k.gain(), tremble = k.gain(0.7), much = k.gain(0.3), pitch = [];
  for (let i = 0; i < calls; i++) { const f = k.vary(420, 0.08); pitch.push([c, f * 0.85], [c + 0.15, f * 1.08], [c + 0.5, f * 0.82]); k.hold(level.gain, c, 0.12, 0.3, 0.03, 0.03); k.hold(level.gain, c + 0.2, 0.26, 0.42, 0.04, 0.05); c += 0.75; }
  k.glide(o.frequency, pitch); k.line(roll, much); much.connect(tremble.gain); k.line(o, tremble, level, k.out);
}
// The pea in it makes the trill
function whistle(k, t) {
  const list = k.pick([[0.14, 0.55], [0.12, 0.12, 0.6], [0.8], [0.16, 0.16, 0.16, 0.4]]), long = list.reduce((s, x) => s + x + 0.08, 0), end = t + long + 0.1, f = k.vary(2650, 0.05);
  const level = k.gain(), trill = k.gain(0.62), much = k.gain(0.38), wave = k.osc('triangle', k.vary(31, 0.12), t, end), sum = k.gain(0.5);
  const a = k.osc('sine', f, t, end), b = k.osc('sine', f * 1.09, t, end), wide = k.gain(75); k.line(wave, much); much.connect(trill.gain); k.line(wave, wide); wide.connect(a.frequency); wide.connect(b.frequency);
  k.line(a, sum); k.line(b, sum); k.line(k.noise(t, end), k.filter('bandpass', f, 2.5), k.gain(0.5), sum); k.line(sum, trill, level, k.out);
  let at = t; for (const x of list) { k.hold(level.gain, at, x, 1, 0.014, 0.018); at += x + 0.08; }
}

/* ---------- people ---------- */
// pitch in Hz, size of the head (a small one is brighter), syllables a second, how much the voice goes up and down
export const PEOPLE = {
  passenger: { level: 0.97, pitch: 158, size: 1.04, quick: 6.4, swing: 0.3 },
  uncle: { level: 1.1, pitch: 108, size: 0.96, quick: 5.2, swing: 0.2, rough: 7 },
  aunty: { level: 0.94, pitch: 228, size: 1.16, quick: 7, swing: 0.34 },
  driver: { level: 1.1, pitch: 136, size: 1, quick: 7.3, swing: 0.26, rough: 9 },
  police: { level: 0.69, pitch: 101, size: 0.93, quick: 4.7, swing: 0.13, rough: 5, tin: true }, // through a hand loudspeaker
  boy: { level: 0.78, pitch: 292, size: 1.27, quick: 7.4, swing: 0.36 },
};
const VOWELS = [[740, 1240, 2550], [740, 1240, 2550], [310, 2200, 2950], [330, 820, 2400], [500, 1900, 2600], [500, 900, 2500]];
// chars: how long the line in the bubble is
const talk = (who) => (k, t, { chars }) => {
  const { size, quick, swing, rough = 0, tin } = PEOPLE[who], pitch = k.vary(PEOPLE[who].pitch, 0.05);
  const n = chars > 0 ? Math.round(Math.min(15, Math.max(3, chars / 3.4))) : 5 + Math.floor(k.rnd() * 5), asks = k.chance(0.35), notes = [], shape = [], level = k.gain(), lips = k.gain();
  let at = t, vowel, since = 0;
  for (let i = 0; i < n; i++) {
    const last = i === n - 1, long = k.vary(1 / quick, 0.28) * (last ? 1.6 : 1), strong = k.chance(0.35) || last, f = pitch * (1.1 - 0.22 * i / n) * (1 + (strong ? swing : -swing * 0.25) * k.rnd());
    let v; do v = k.pick(VOWELS); while (v === vowel && k.chance(0.7)); vowel = v;
    notes.push([at, f * 0.94], [at + long * 0.4, f], [at + long * 0.85, f * (last ? (asks ? 1.4 : 0.76) : 0.95)]);
    shape.push([at, [270 * size, v[1] * size * 0.85, v[2] * size]], [at + long * 0.3, v.map((x) => x * size)], [at + long * 0.75, v.map((x) => x * size)]);
    k.hold(level.gain, at, long * 0.72, strong ? 1 : 0.72, 0.012, 0.018);
    if (k.chance(0.55)) k.hit(lips.gain, at, k.between(0.12, 0.35), 0.006, 0.012);
    at += long; if (++since > 3 && !last && k.chance(0.35)) { at += k.between(0.08, 0.2); since = 0; }
  }
  const end = at + 0.18, o = k.osc('sawtooth', pitch, t, end), voice = k.mouth(o, shape, [1, 0.62, 0.26], [5, 8, 10]);
  k.glide(o.frequency, notes); k.shake(o.frequency, t, end, 14 + rough * 9, rough ? 45 : 14);
  const to = tin ? k.filter('bandpass', 1250, 0.9) : k.out; if (tin) k.line(to, k.bend(4), k.out);
  k.line(voice, level, to); k.line(k.noise(t, end), k.filter('bandpass', 3200 * size, 1.1), lips, to);
};

export default {
  cow: { make: cow, level: 0.75, rank: 5, most: 1 },
  dog: { make: dog, level: 1, rank: 4 },
  monkey: { make: monkey, level: 0.37, rank: 4 },
  pigeons: { make: pigeons, level: 0.46, rank: 3, most: 1 },
  whistle: { make: whistle, level: 0.16, rank: 7, most: 1 },
  ...Object.fromEntries(Object.keys(PEOPLE).map((who) => [`talk-${who}`, { make: talk(who), level: PEOPLE[who].level, rank: 7, most: 1, group: 'talk', duck: true, close: true }])),
};
