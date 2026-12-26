// The wedding procession: three players who nearly agree on the tune, a deep horn, a dhol with its two skins, and cymbals.
// It is written bar by bar while it plays, on oscillators that never change, so it costs the same however long it goes on.
import { semis } from './kit.js';

const SCALE = [0, 1, 4, 5, 7, 8, 10, 12, 13], TONIC = 233; // the tune is made up here, on a scale that sounds like a wedding
const TUNE = [ // four bars, then four more: [step of the scale, long], eight to a bar. null is a breath
  [[4, 1], [4, 1], [5, 1], [4, 1], [2, 2], [3, 1], [4, 1]], [[5, 2], [4, 1], [3, 1], [2, 1], [1, 1], [2, 2]],
  [[4, 1], [4, 1], [5, 1], [4, 1], [7, 2], [6, 1], [5, 1]], [[4, 1], [3, 1], [2, 1], [1, 1], [0, 3], [null, 1]],
  [[7, 3], [8, 1], [7, 1], [6, 1], [5, 2]], [[6, 1], [5, 1], [4, 1], [5, 1], [4, 2], [2, 2]],
  [[3, 1], [2, 1], [3, 1], [4, 1], [5, 1], [4, 1], [3, 1], [2, 1]], [[1, 2], [2, 1], [1, 1], [0, 2], [0, 1], [null, 1]],
];
const DEEP = 'X..X..X.X..X..x.', SHARP = '..x.x.xX..x.xxxX', BASS = [0, 0, 0, 1, 3, 2, 3, 0]; // sixteen to a bar

const BEAT = 0.6; // 100 beats a minute, the same as the procession in events/

export function band(k, t, how) {
  let beat = BEAT, sixteenth = beat / 4, long = beat * 4; const far = 1e5; // they play until they are cut
  const brass = k.filter('lowpass', 900, 1), lead = [], tonic = TONIC * k.vary(1, 0.05);
  for (const [type, ratio, late, loud] of [['sawtooth', 1, 0, 0.34], ['sawtooth', 1.011, 0.024, 0.26], ['square', 2.004, 0.01, 0.09]]) { const o = k.osc(type, tonic, t, far), g = k.gain(); k.line(o, g, brass); k.shake(o.frequency, t, far, 40, 6); lead.push({ o, g, ratio, late, loud }); }
  k.line(brass, k.bend(2), k.out);
  const tuba = k.osc('sawtooth', tonic / 2, t, far), oom = k.gain(); k.line(tuba, k.filter('lowpass', 520, 1), oom, k.out);
  const skin = k.osc('sine', 80, t, far), dhin = k.gain(), n = k.noise(t, far), stick = k.osc('triangle', 410, t, far), ta = k.gain(), rim = k.gain(), jhan = k.gain();
  k.line(skin, dhin, k.bend(3), k.gain(0.9), k.out); k.line(stick, ta, k.out); k.line(n, k.filter('bandpass', 1900, 0.9), rim, k.out); k.line(n, k.filter('highpass', 6000), jhan, k.out);

  function bar(number, at) {
    if (number > 0 || k.chance(0.7)) { // they do not always start together
      let e = at;
      for (const [step, l] of TUNE[number % 8]) {
        const held = l * beat / 2;
        if (step !== null) {
          const f = tonic * semis(SCALE[step]), sour = k.chance(0.05) ? k.pick([0.944, 1.06]) : 1;
          for (const { o, g, ratio, late, loud } of lead) {
            const s = e + late * k.between(0.5, 1.4), wrong = ratio === 1.011 ? sour : 1;
            o.frequency.setTargetAtTime(f * ratio * 0.96 * wrong, s - 0.006, 0.003); o.frequency.setTargetAtTime(f * ratio, s + (wrong === 1 ? 0.01 : 0.12), 0.014);
            k.hold(g.gain, s, held * 0.8, loud, 0.012, 0.025);
          }
          brass.frequency.setTargetAtTime(3600, e, 0.02); brass.frequency.setTargetAtTime(1700, e + 0.09, 0.12);
        }
        e += held;
      }
    }
    const root = tonic / 4 * semis(SCALE[BASS[number % 8]]);
    for (let i = 0; i < 4; i++) { const s = at + i * beat + k.between(0, 0.015); tuba.frequency.setTargetAtTime(root * (i % 2 ? 1.5 : 2), s - 0.005, 0.004); k.hold(oom.gain, s, beat * 0.42, 0.42, 0.015, 0.03); }
    for (let i = 0; i < 16; i++) {
      const s = at + (i + (i % 2 ? 0.16 : 0)) * sixteenth + k.between(0, 0.006), d = DEEP[i], h = SHARP[i];
      if (d !== '.') { const hard = d === 'X' ? 1 : 0.6; skin.frequency.setTargetAtTime(150, s - 0.003, 0.002); skin.frequency.setTargetAtTime(74, s + 0.012, 0.035); k.hit(dhin.gain, s, hard, 0.004, 0.085); }
      if (h !== '.' || k.chance(0.12)) { const hard = (h === 'X' ? 1 : 0.55) * k.between(0.8, 1); k.hit(ta.gain, s, 0.3 * hard, 0.002, 0.024); k.hit(rim.gain, s, 0.75 * hard, 0.001, 0.018); }
    }
    for (const i of number % 2 ? [0, 4, 6] : [0, 4]) k.hit(jhan.gain, at + i * beat / 2, i ? 0.16 : 0.3, 0.004, 0.09);
  }
  // At least two bars, and on for as long as somebody asks for it.
  // beat, 0 to 1, is where the dancers are in their beat now. What is heard now was asked for a little earlier: outputLatency, long with
  // a wireless headphone. The first note waits for their beat, and if they drift apart later each bar is a little shorter or longer
  let number = 0, zero = null; // zero: a moment on their beat
  k.follow = (at) => { if (Number.isFinite(at)) zero = k.ctx.currentTime - Math.min(0.4, k.ctx.outputLatency || 0) - at * BEAT; };
  const off = (time) => { const x = (time - zero) / BEAT; return (x - Math.round(x)) * BEAT; }; // seconds after the nearest beat
  k.follow(how.beat);
  let next = t; if (zero !== null) { next = t - off(t); if (next < t) next += BEAT; }
  const write = () => {
    long = BEAT * 4; if (zero !== null) long -= Math.max(-0.2, Math.min(0.2, off(next)));
    beat = long / 4; sixteenth = beat / 4; bar(number++, next); next += long; k.end = next + 0.12;
  };
  for (let i = 0; i < 2; i++) write();
  k.more = (now, wanted) => { if (wanted && next - now < 1.5) write(); };
}
export default { band: { make: band, level: 0.26, rank: 6, most: 1, stays: true, fresh: true } };
