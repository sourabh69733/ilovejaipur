// How the people of the footpath hold themselves while they get away. Only sums. A pose is twelve angles, as people/draw.js takes them:
// left hip and knee, right hip and knee, left shoulder and elbow, right shoulder and elbow, how far they lean, turn, look aside and nod.
// Forward is positive. Nobody ever lies flat, and nobody is ever still: every pose here moves with the clock.
import { hypot } from '../events/common.js';

const { sin, cos, max, abs } = Math, THIGH = 0.43, SHIN = 0.49, HIP = 0.92;
const deep = (hip, knee) => THIGH * cos(hip) + SHIN * cos(hip - knee); // how far below the hips that foot is
export const sinkOf = (q) => max(deep(q[0], q[1]), deep(q[2], q[3]), 0.14) - HIP; // so that they stand on the lower foot, or sit

// In the air. t: seconds since they jumped, a: how lively (less with reduced motion), s: their own number
export const FLIGHT = {
  tuck: (t, a, s) => { const f = sin(t * 19 + s) * a; return [1.9 + f * 0.15, 2.1, 1.35, 2.25, 2.75 + f * 0.35, 0.35, 2.2 - f * 0.45, 0.7, 0.3, 0.25 * f, 0, 0.1]; }, // knees up, arms up
  run: (t, a, s) => { const f = sin(t * 11 + s) * a, w = t * 15 * a + s; return [1.15 + f * 0.3, 0.45, -0.85 - f * 0.2, 1.35, 2 + sin(w) * 1.3, 0.25, 2 - sin(w) * 1.3, 0.25, 0.2, 0.3 * f, 0, -0.2]; }, // a long stride, arms like a mill
  bum: (t, a, s) => { const f = sin(t * 17 + s) * a; return [1.6 + f * 0.25, 1.0, 1.15 - f * 0.35, 1.5, 2.1 + f * 0.4, 0.2, 2.7 - f * 0.3, 0.3, 0.05, 0, 0, 0.3]; }, // backwards, feet first
  spin: (t, a, s) => { const f = sin(t * 16 + s) * a; return [0.9, 1.7, -0.35 + f * 0.2, 1.1, 1.75 + f * 0.3, 0.15, -1.1 - f * 0.3, 0.2, 0.1, 0.4, 0, 0]; },
  hold: (t, a, s) => { const f = sin(t * 18 + s) * a; return [1.55 + f * 0.2, 1.3, -0.55, 1.5, 2.7 + f * 0.45, 0.4, 1.25, 0.45, 0.1, -0.2, 0, 0.15]; }, // what he holds stays level, the rest does not
  up: (t, a, s) => { const w = t * 17 * max(a, 0.4) + s; return [0.75 + sin(w), 1.35 - cos(w) * 0.5, 0.75 - sin(w), 1.35 + cos(w) * 0.5, 2.6 + sin(w * 1.3) * 0.35 * a, 0.4, 2.6 - sin(w * 1.3) * 0.35 * a, 0.4, 0.15, 0, 0, 0.45]; }, // runs in the air over your roof
  lift: (t, a, s) => { const w = t * 9 * max(a, 0.4) + s; return [0.6 + sin(w) * 0.8, 1.1 - cos(w) * 0.5, 0.6 - sin(w) * 0.8, 1.1 + cos(w) * 0.5, 1.6 + sin(w) * 0.5 * a, 0.4, 3, 0.08, 0.05, 0, 0, 0.35]; }, // hangs on his balloons
};
// Just landed. t: seconds since
export const LANDED = {
  tuck: (t, a, s) => { const f = sin(t * 16 + s) * a; return [1.55, 2.2, 1.0, 2.15, 1.3 + f * 0.7, 0.4, 1.7 - f * 0.7, 0.3, 0.55 + f * 0.08, 0.2 * f, 0, -0.2]; }, // squats and rows with his arms
  run: (t, a, s) => { const w = t * 17 + s; return [0.3 + sin(w) * 0.8, 0.7 - cos(w) * 0.6, 0.3 - sin(w) * 0.8, 0.7 + cos(w) * 0.6, 1.6 + sin(w * 0.8) * 1.3 * a, 0.3, 1.6 - sin(w * 0.8) * 1.3 * a, 0.3, 0.5 - t * 0.5, 0, 0, 0.2]; }, // cannot stop at once
  bum: (t, a, s) => { const f = sin(t * 15 + s) * a; return [1.75 + f * 0.25, 0.45, 1.65 - f * 0.25, 0.6, -0.75, 0.15, 2.4 + f * 0.5, 0.4, -0.28, 0, 0, 0.1]; }, // sits there and kicks
  spin: (t, a, s) => { const f = sin(t * 12 + s) * a; return [0.45 + f * 0.25, 0.8, -0.2 + f * 0.2, 0.6, 1.5 + f * 0.4, 0.2, -0.95 + f * 0.4, 0.2, 0.22 * f, 0.4 * f, 0.5 * f, 0.1]; }, // giddy
  hold: (t, a, s) => { const f = sin(t * 14 + s) * a; return [1.5, 1.5, -0.1, 1.75, 2.5 + f * 0.4, 0.4, 1.0, 0.75, 0.15, 0, -0.3, 0.35]; }, // on one knee, and has a look whether it is all there
};
// Lets you know. Each in his own way
export function fist(style, t, a, s) {
  const f = sin(t * 13 + s) * a, stamp = max(0, sin(t * 7 + s)) * a;
  if (style === 'bum' && t < 1.8) return [1.7 + f * 0.12, 0.5, 1.6 - f * 0.12, 0.6, -0.7, 0.15, 2.3 + f * 0.4, 0.9 - f * 0.5, -0.12 + f * 0.05, 0.15, 0, -0.05]; // from where he sits
  if (style === 'hold') return [0.04, 0.1, 0.5 * stamp, 1.0 * stamp, 2.25 + f * 0.4, 0.95 - f * 0.5, 0.75, 1.05, 0.1 + f * 0.05, 0.1, 0, -0.05];
  if (style === 'run') return [0.1, 0.2, 0.05, 0.15 + stamp * 0.3, 2.3 + f * 0.35, 0.7 - f * 0.4, 2.3 - f * 0.35, 0.7 + f * 0.4, 0.08 + f * 0.06, 0, 0, -0.1]; // both arms: what was that
  if (style === 'spin') return [0.05, 0.1, 0.05, 0.1, 1.2, 0.3, 1.45 + f * 0.15, 0.12 + stamp * 0.5, 0.2 + f * 0.05, -0.2, 0, -0.1]; // points at you
  return [0.05, 0.1, 0.65 * stamp, 1.25 * stamp, 0.35, 1.5, 2.25 + f * 0.4, 0.95 - f * 0.5, 0.1 + f * 0.07, 0, 0, -0.05];
}
// Behind a tree: hugs it, looks out to one side, and has a fist out as well
export const behind = (t, a, s) => { const f = sin(t * 12 + s) * a, on = t > 0.5 ? 1 : 0; return [0.35, 0.7, 0.3, 0.6, 1.35, 0.55, on ? 2.4 + f * 0.4 : 1.35, on ? 0.8 - f * 0.5 : 0.55, 0.22 + f * 0.04, 0, sin(t * 3 + s) * 0.7, 0.05]; };
export const RUN = (t) => { const w = t * 15; return [0.35 + sin(w) * 0.8, 0.8 - cos(w) * 0.7, 0.35 - sin(w) * 0.8, 0.8 + cos(w) * 0.7, 2.4 + sin(w) * 0.25, 0.5, 2.4 - sin(w) * 0.25, 0.5, 0.25, 0, 0, -0.1]; }; // after his cart, arms up
// While nothing happens. The hand with the glass or the cards goes up now and then
export const CALM = {
  stool: (t, a, s) => { const sip = max(0, sin(t * 0.8 + s * 6)) ** 5; return [1.42, 1.38, 1.46, 1.5, 0.5, 1.05, 0.6 + sip * 0.35, 1.2 + sip * 1.0, 0.1, 0, sin(t * 0.5 + s * 9) * 0.5, sin(t * 0.3 + s) * 0.06]; },
  squat: (t, a, s) => { const f = max(0, sin(t * 0.9 + s * 6)) ** 6; return [2.05, 2.6, 1.95, 2.55, 0.95, 0.7, 0.9 + f * 0.7, 0.95, 0.3 + sin(t * 0.7 + s) * 0.03, 0, sin(t * 0.6 + s * 9) * 0.4, 0.05]; },
  feed: (t, a, s) => { const f = sin(t * 1.7 + s); return [2.05, 2.6, 1.95, 2.55, 0.9, 1.2, 0.8 + max(0, f) * 0.75, 0.7 - max(0, f) * 0.45, 0.25, 0, 0, 0.15]; }, // throws grain
  hold: (t, a, s) => [0.02, 0.04, 0.02, 0.04, 0.05, 0.2, 2.35 + sin(t * 0.8 + s) * 0.05, 0.5, 0.02, 0, sin(t * 0.5 + s) * 0.4, 0], // his balloons
};
export const SEAT = 0.45 - HIP + 0.06; // on a stool or a bench
// From one pose towards another, and whether anybody could take him for dead: how high the head is, over where the feet would be
export const blend = (q, to, k) => { for (let i = 0; i < 12; i++) q[i] += (to[i] - q[i]) * k; return q; };
export const headOf = (q, sink) => 0.95 + sink + cos(q[8]) * 0.65;
// Where the hand is: [u, v, y]. right: that one
export function handOf(p, right = true) {
  const q = p.limbs ?? [0, 0, 0, 0, ...(p.arms ?? [0.02, 0.16, 0.02, 0.16]), 0.02, 0, 0, 0], a = q[right ? 6 : 4] - q[8], b = a + q[right ? 7 : 5];
  const on = sin(q[8]) * 0.435 + 0.27 * sin(a) + 0.33 * sin(b), y = 0.95 + 0.435 * cos(q[8]) - 0.27 * cos(a) - 0.33 * cos(b) + (p.limbs ? p.sink : 0), side = right ? 0.2 : -0.2, c = cos(p.h), e = sin(p.h);
  return [p.u + c * on - e * side, p.v + e * on + c * side, p.y + y];
}
export const still = (a, b) => a && b && hypot(...a.map((x, i) => abs(x - b[i]))) < 1e-4;
