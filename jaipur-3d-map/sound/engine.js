// The one cylinder of the auto: putt, putt, putt. A short loop of eight putts, none quite like the next, played faster as it revs.
import { clamp } from './kit.js';

const PUTTS = 8, SLOW = 20; // putts in the loop, and how many a second it has when played as it is
const GEARS = [[0, 3.1], [2.3, 6.4], [5, 11]]; // metres a second each gear is for

function putts(shelf, rnd) {
  return shelf.keep('putts', () => shelf.buffer(PUTTS / SLOW, (d, rate) => {
    for (let p = 0; p < PUTTS; p++) {
      const at = Math.round((p + (rnd() - 0.5) * 0.12) * rate / SLOW), hard = p === 5 ? 0.62 : 0.86 + rnd() * 0.14, long = rate * 0.03;
      for (let i = 0; i < long; i++) { const x = i / rate, up = Math.min(1, x / 0.0012); d[(at + i + d.length) % d.length] += hard * up * Math.exp(-x / 0.0068) * (Math.cos(2 * Math.PI * 88 * x) + (rnd() - 0.5) * 0.9); }
    }
  }));
}
// How fast it turns, 0 to 1, and in which gear
export function createGearbox() {
  let gear = 0;
  return (speed, gas) => {
    const v = Math.abs(speed);
    if (gear < 2 && v > GEARS[gear][1] - 0.15) gear++; else if (gear && v < GEARS[gear][0] + 0.2) gear--;
    const [from, to] = GEARS[gear], pull = v < 0.15 ? 0.06 + 0.34 * gas : 0.2 + 0.62 * (v - from) / (to - from) + 0.14 * gas;
    return { gear, revs: clamp(pull, 0, 1) };
  };
}
export function createEngine(k, t) {
  const end = 1e6, s = k.loop(putts(k.shelf, k.rnd), t, end), sum = k.gain(1), drive = k.gain(0.7), tone = k.filter('lowpass', 1200, 0.8), level = k.gain(), rattle = k.gain(), box = createGearbox();
  s.playbackRate.value = 0.5;
  for (const [f, q, g] of [[135, 1.6, 0.7], [380, 2.2, 1.5], [960, 2.2, 2.2], [1900, 2.4, 1.6]]) k.line(s, k.filter('bandpass', f, q), k.gain(g), sum);
  k.line(sum, drive, k.bend(3), tone, level, k.out);
  k.line(s, k.filter('highpass', 2300), rattle, level); // the tin of the body
  const sway = k.osc('sine', 0.83, t, end), much = k.gain(0.018); k.line(sway, much); much.connect(s.playbackRate);
  let gear = 0, was = [];
  return {
    k,
    set(speed, gas, now) {
      const at = box(speed, gas), next = [0.62 + 2.35 * at.revs, 0.5 + 0.9 * gas + 0.3 * at.revs, 1700 + 1300 * at.revs + 1300 * gas, 0.9 - 0.3 * at.revs + 0.1 * gas, 0.2 + 0.2 * at.revs];
      const shift = at.gear !== gear; gear = at.gear;
      [s.playbackRate, drive.gain, tone.frequency, level.gain, rattle.gain].forEach((p, i) => {
        if (was[i] !== undefined && !shift && Math.abs(next[i] - was[i]) < 0.004 * Math.abs(was[i])) return;
        if (shift && i === 3) { p.setTargetAtTime(next[i] * 0.35, now, 0.02); p.setTargetAtTime(next[i], now + 0.11, 0.05); } else p.setTargetAtTime(next[i], now, i ? 0.06 : 0.09); // the clutch, for a moment
        was[i] = next[i];
      });
    },
  };
}
