// What people carry, the pothole and its splash. In metres, looking along +x.
import { Kit } from './kit.js';

// One shape for all that is carried, each copy shows one version of it: 0 trumpet, 1 drum, 2 lamps on a tray, 3 a parasol, 4 a stop sign
export const CARRIED = { horn: 0, drum: 1, lamp: 2, parasol: 3, stop: 4 };
export function makeCarried(fine = 1) { // fine 0: for a phone, with fewer corners
  const K = new Kit(), round = (n, few) => (fine ? n : few), brass = '#E3AC34', of = (n, glow = false) => ({ code: (glow ? 20 : 10) + n });
  K.tube([[0.13, 1.53, 0, 0.018, 0.018], [0.5, 1.56, 0, 0.022, 0.022], [0.66, 1.58, 0, 0.05, 0.05], [0.76, 1.59, 0, 0.14, 0.14]], round(7, 5), brass, of(0)); K.tube([[0.22, 1.5, 0, 0.018, 0.06], [0.44, 1.48, 0, 0.018, 0.06]], round(5, 3), brass, of(0));
  K.tube([[0.3, 1.02, -0.34, 0.17, 0.17], [0.3, 1.02, -0.3, 0.19, 0.19], [0.3, 1.02, 0, 0.23, 0.23], [0.3, 1.02, 0.3, 0.19, 0.19], [0.3, 1.02, 0.34, 0.17, 0.17]], round(9, 7), ['#F1E6D2', '#B3182F', '#B3182F', '#F1E6D2'], { ...of(1), up: [1, 0, 0] });
  for (const e of [-1, 1]) K.tube([[0.3, 1.02, e * 0.335, 0.17, 0.17], [0.3, 1.02, e * 0.345, 0.01, 0.01]], round(9, 7), '#F4EFE2', { ...of(1), up: [1, 0, 0] });
  K.tube([[0, 1.78, 0, 0.16, 0.16], [0, 1.82, 0, 0.18, 0.18], [0, 1.84, 0, 0.02, 0.02], [0, 2.3, 0, 0.018, 0.018]], round(7, 4), [brass, brass, '#8A6A2A'], of(2));
  for (const [z, y] of [[0, 2.36], [-0.22, 2.2], [0.22, 2.2], [-0.4, 2.02], [0.4, 2.02]]) { K.ball([0, y, z], [0.085, 0.085, 0.085], round(5, 4), 3, '#FFE9B0', of(2, true)); if (z) K.box(-0.012, 0.012, y - 0.1, y - 0.075, Math.min(0, z), Math.max(0, z), '#8A6A2A', of(2)); }
  K.tube([[-0.34, 1.35, 0, 0.02, 0.02], [-0.3, 2.95, 0, 0.016, 0.016]], round(4, 3), brass, of(3)); // held over the groom
  K.tube([[-0.3, 2.56, 0, 0.74, 0.74], [-0.3, 2.62, 0, 0.76, 0.76], [-0.3, 2.82, 0, 0.45, 0.45], [-0.3, 2.95, 0, 0.02, 0.02]], round(10, 8), [brass, '#B3182F', '#D2263C'], of(3));
  K.tube([[0.16, 1.75, 0.22, 0.016, 0.016], [0.16, 2.08, 0.22, 0.016, 0.016]], round(4, 3), '#E9E6DA', of(4)); K.tube([[0.14, 2.24, 0.22, 0.2, 0.2], [0.18, 2.24, 0.22, 0.2, 0.2]], round(10, 8), '#F4F1EA', of(4));
  for (const e of [-1, 1]) K.tube([[0.16 + e * 0.021, 2.24, 0.22, 0.2, 0.2], [0.16 + e * 0.024, 2.24, 0.22, 0.17, 0.17], [0.16 + e * 0.025, 2.24, 0.22, 0.01, 0.01]], round(10, 8), ['#F4F1EA', '#D0202A'], of(4));
  return K.out();
}

// Broken asphalt round a brown pond, 3.8 by 2.5 m, with loose stones
export function makeHole() {
  const K = new Kit(), S = 34, edge = (a) => 1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7) + 0.035 * Math.sin(a * 13 + 2), at = (r, y) => Array.from({ length: S }, (_, k) => { const a = k / S * Math.PI * 2, q = r * edge(a); return [Math.cos(a) * 1.9 * q, y * (r > 0.95 ? 0.6 + 0.6 * Math.abs(Math.sin(a * 11)) : 1), Math.sin(a) * 1.25 * q]; });
  const rings = [[1.12, 0.012, '#5E5A55'], [1.03, 0.07, '#4A4644'], [0.97, 0.06, '#2A2522'], [0.9, 0.028, '#5C4631'], [0.84, 0.026, null]].map(([r, y, c]) => [at(r, y), c]);
  for (let j = 0; j < rings.length - 1; j++) for (let k = 0; k < S; k++) { const m = (k + 1) % S, [a, c] = rings[j], [b] = rings[j + 1]; K.flat([a[k], b[k], b[m], a[m]].reverse(), c, { shade: 0.88 + 0.24 * ((k * 7) % 5) / 5 }); }
  const water = rings.at(-1)[0]; for (let k = 0; k < S; k++) K.flat([[0, 0.026, 0], water[(k + 1) % S], water[k]], '#6E5A42', { code: 4 });
  for (let k = 0; k < 13; k++) { const a = k * 2.4, r = 1.14 + (k % 4) * 0.09, x = Math.cos(a) * 1.9 * r, z = Math.sin(a) * 1.25 * r, q = 0.045 + (k % 3) * 0.03; K.box(x - q, x + q, 0, q * 1.3, z - q * 0.8, z + q * 0.8, k % 2 ? '#4F4C49' : '#6A645C'); }
  return K.out();
}
export function makeDrop() { const K = new Kit(); K.ball([0, 0, 0], [0.035, 0.075, 0.035], 5, 3, '#A9C3D2'); return K.out(); }
