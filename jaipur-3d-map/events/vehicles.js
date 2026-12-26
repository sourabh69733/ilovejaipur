// The white cars of the convoy, the scooter with too much on it, and the e-rickshaw. In metres, looking along +x.
import { Kit } from './kit.js';

const mirror = (f) => { for (const e of [-1, 1]) f(e); };
const WHITE = '#F2F2F0', GLASS = '#10161B', DARK = '#2A2C2F';

// Version 0 has dark windows, version 1 has them open and nobody inside, version 2 has lamps on its roof
export function makeSuv(fine) {
  const K = new Kit(), S = fine ? 12 : 8;
  for (const x of [-1.38, 1.36]) mirror((e) => K.wheel(x, e * 0.78, 0.37, 0.11, S));
  K.hull([[-2.2, 0.4, 0.86], [-2.24, 0.75, 0.9], [-2.18, 1.1, 0.88], [0.92, 1.1, 0.88], [2.0, 1.0, 0.86], [2.18, 0.84, 0.84], [2.2, 0.4, 0.84]], WHITE);
  mirror((e) => { for (const x of [-1.38, 1.36]) K.flat(Array.from({ length: 7 }, (_, k) => { const a = k / 6 * Math.PI; return [x + Math.cos(a) * 0.45, 0.4 + Math.sin(a) * 0.44, e * 0.905]; })[e > 0 ? 'slice' : 'reverse'](), '#1A1B1D'); K.box(-0.86, 0.84, 0.4, 0.5, e * 0.9 - 0.05, e * 0.9 + 0.05, DARK); K.box(0.62, 0.78, 1.1, 1.24, e * 0.98 - 0.09, e * 0.98 + 0.09, WHITE); });
  // Windows, posts and roof
  const glass = [[-2.12, 1.1, 0.83], [-1.98, 1.68, 0.72], [0.2, 1.7, 0.72], [0.88, 1.1, 0.82]]; K.hull(glass, GLASS, { code: 5, skip: [3] });
  K.hull([[-2.02, 1.66, 0.74], [-1.94, 1.78, 0.68], [0.1, 1.8, 0.68], [0.26, 1.68, 0.74]], WHITE);
  mirror((e) => { for (const [x0, x1, w] of [[-2.13, -1.99, 0.1], [-1.2, -1.17, 0.07], [-0.32, -0.3, 0.09], [0.86, 0.2, 0.08]]) { const at = (x, y, z) => [x, y, e * z], q = [at(x0 - w / 2, 1.08, 0.845), at(x0 + w / 2, 1.08, 0.845), at(x1 + w / 2, 1.7, 0.735), at(x1 - w / 2, 1.7, 0.735)]; K.flat(e > 0 ? q : q.reverse(), WHITE); K.flat((e > 0 ? [...q].reverse() : [...q].reverse()), WHITE, { shade: 0.7 }); } K.box(-1.9, 0.05, 1.8, 1.85, e * 0.6 - 0.02, e * 0.6 + 0.02, '#9DA1A5'); });
  // Lamps, grille, plates
  K.box(2.17, 2.23, 0.42, 0.6, -0.84, 0.84, DARK); K.box(-2.28, -2.2, 0.42, 0.62, -0.86, 0.86, DARK); K.box(2.1, 2.2, 0.68, 0.86, -0.42, 0.42, '#3A3D40'); K.box(2.22, 2.24, 0.48, 0.58, -0.25, 0.25, '#E9E6DA'); K.box(-2.3, -2.27, 0.66, 0.78, -0.25, 0.25, '#E9E6DA');
  mirror((e) => { K.box(2.08, 2.17, 0.72, 0.88, e * 0.64 - 0.17, e * 0.64 + 0.17, '#FFF3D0', { code: 2 }); K.box(-2.27, -2.2, 0.8, 1.08, e * 0.77 - 0.09, e * 0.77 + 0.09, '#D01818', { code: 7 }); });
  // The empty one: seats with a white towel over each, and a wheel nobody holds
  for (const [x, zs] of [[-0.12, [-0.38, 0.38]], [-1.05, [-0.45, 0, 0.45]]]) for (const z of zs) { K.box(x - 0.32, x - 0.16, 1.1, 1.52, z - 0.2, z + 0.2, '#8A6A4A', { code: 11 }); K.box(x - 0.34, x - 0.14, 1.3, 1.55, z - 0.17, z + 0.17, '#FFFFFF', { code: 11 }); }
  K.tube([[0.3, 1.1, 0.38, 0.02, 0.02], [0.2, 1.24, 0.38, 0.03, 0.03], [0.19, 1.25, 0.38, 0.17, 0.17], [0.17, 1.27, 0.38, 0.17, 0.17]], 9, '#1B1B1D', { code: 11 });
  K.box(-0.62, -0.44, 1.8, 1.86, -0.55, 0.55, DARK, { code: 12 }); K.box(-0.64, -0.42, 1.86, 1.98, -0.54, -0.06, '#E03030', { code: 32 }); K.box(-0.64, -0.42, 1.86, 1.98, 0.06, 0.54, '#3050FF', { code: 32 });
  return K.out();
}

// Version 0 carries a fridge on its tail, version 1 a mattress over everybody's heads
export function makeScooter(fine) {
  const K = new Kit(), N = fine ? 9 : 6, dye = { code: 1 }, w = '#FFFFFF';
  for (const x of [-0.62, 0.66]) K.wheel(x, 0, 0.25, 0.055, fine ? 12 : 8);
  K.tube([[-0.95, 0.66, 0, 0.05, 0.03], [-0.84, 0.62, 0, 0.12, 0.14], [-0.4, 0.55, 0, 0.18, 0.21], [0.02, 0.45, 0, 0.12, 0.11]], N, w, dye); K.tube([[-0.86, 0.78, 0, 0.03, 0.02], [-0.7, 0.785, 0, 0.05, 0.14], [0, 0.76, 0, 0.05, 0.12], [0.06, 0.73, 0, 0.03, 0.02]], N, '#232326');
  K.box(-0.04, 0.42, 0.27, 0.34, -0.15, 0.15, DARK); K.tube([[0.46, 0.27, 0, 0.05, 0.13], [0.48, 0.45, 0, 0.07, 0.2], [0.44, 0.76, 0, 0.065, 0.19], [0.39, 0.94, 0, 0.06, 0.1]], N, w, dye); K.tube([[0.28, 1.02, 0, 0.03, 0.05], [0.36, 1.03, 0, 0.09, 0.15], [0.45, 1.01, 0, 0.08, 0.1], [0.47, 1.0, 0, 0.05, 0.06]], N, w, dye);
  K.ball([0.485, 1.0, 0], [0.02, 0.06, 0.07], 8, 2, '#FFF3D0', { code: 2 }); K.tube([[0.44, 0.46, 0, 0.03, 0.06], [0.64, 0.53, 0, 0.03, 0.08], [0.88, 0.4, 0, 0.02, 0.06]], 6, w, dye); K.box(0.34, 0.38, 1.02, 1.06, -0.34, 0.34, DARK); K.box(-0.98, -0.93, 0.62, 0.7, -0.06, 0.06, '#D01818', { code: 7 });
  mirror((e) => { K.box(0.335, 0.365, 1.16, 1.25, e * 0.25 - 0.055, e * 0.25 + 0.055, DARK); K.box(0.345, 0.355, 1.05, 1.17, e * 0.22 - 0.01, e * 0.22 + 0.01, DARK); });
  // The fridge, with a rope round it
  const cold = '#BFD9E4'; K.box(-1.42, -0.9, 0.62, 2.02, -0.32, 0.32, cold, { code: 10 }); K.box(-1.445, -1.42, 0.66, 1.52, -0.3, 0.3, '#D6E8EF', { code: 10 }); K.box(-1.445, -1.42, 1.55, 1.99, -0.3, 0.3, '#D6E8EF', { code: 10 }); K.box(-1.48, -1.445, 1.1, 1.46, 0.2, 0.235, '#5C6A72', { code: 10 }); K.box(-1.48, -1.445, 1.6, 1.8, 0.2, 0.235, '#5C6A72', { code: 10 });
  K.box(-1.455, -0.88, 1.2, 1.235, -0.335, 0.335, '#C8862E', { code: 10 }); K.box(-1.455, -0.88, 0.84, 0.875, -0.335, 0.335, '#C8862E', { code: 10 });
  // The mattress sags at both ends. Striped
  const line = [[-1.35, 1.68], [-1.0, 1.84], [-0.4, 1.89], [0.2, 1.88], [0.7, 1.76]], C = ['#D9566B', '#F1E6D2', '#D9566B', '#F1E6D2', '#D9566B'], T = 0.17;
  for (let k = 0; k < line.length - 1; k++) for (let s = 0; s < 5; s++) { const [a, b] = [line[k], line[k + 1]], z0 = -0.64 + s * 0.256, z1 = z0 + 0.256; K.flat([[a[0], a[1] + T, z0], [a[0], a[1] + T, z1], [b[0], b[1] + T, z1], [b[0], b[1] + T, z0]], C[s], { code: 11 }); K.flat([[a[0], a[1], z1], [a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1]], C[s], { code: 11, shade: 0.55 }); if (s === 0 || s === 4) { const z = s ? z1 : z0, q = [[a[0], a[1], z], [b[0], b[1], z], [b[0], b[1] + T, z], [a[0], a[1] + T, z]]; K.flat(s ? q : q.reverse(), '#E8D9C0', { code: 11 }); } }
  for (const [p, way] of [[line[0], -1], [line.at(-1), 1]]) { const q = [[p[0], p[1], 0.64 * way], [p[0], p[1], -0.64 * way], [p[0], p[1] + T, -0.64 * way], [p[0], p[1] + T, 0.64 * way]]; K.flat(q, '#E8D9C0', { code: 11 }); }
  return K.out();
}

export function makeErickshaw(fine) {
  const K = new Kit(), w = '#FFFFFF', dye = { code: 1 }, S = fine ? 12 : 8, steel = '#B9BDC1';
  K.wheel(1.12, 0, 0.25, 0.05, S); mirror((e) => K.wheel(-0.82, e * 0.46, 0.25, 0.05, S));
  K.box(-1.3, 0.78, 0.3, 0.42, -0.5, 0.5, DARK); K.hull([[0.74, 0.32, 0.46], [0.76, 0.98, 0.5], [1.0, 1.0, 0.44], [1.28, 0.72, 0.3], [1.3, 0.5, 0.26]], w, dye); // floor and nose
  K.box(-1.34, -1.28, 0.42, 1.12, -0.52, 0.52, w, dye); mirror((e) => K.box(-1.32, -0.42, 0.42, 0.7, e * 0.51 - 0.02, e * 0.51 + 0.02, w, dye));
  K.box(-1.26, -0.72, 0.42, 0.68, -0.47, 0.47, '#8E2A2A'); K.box(-1.28, -1.16, 0.68, 1.12, -0.46, 0.46, '#A33A32'); K.box(0.14, 0.5, 0.42, 0.68, -0.3, 0.3, '#8E2A2A'); // benches
  mirror((e) => { for (const [x0, x1] of [[-1.3, -1.3], [-0.2, -0.2], [0.8, 0.66]]) K.tube([[x0, 0.42, e * 0.49, 0.02, 0.02], [x1, 1.78, e * 0.49, 0.02, 0.02]], 4, steel); });
  K.hull([[-1.42, 1.72, 0.56], [-1.36, 1.84, 0.54], [0.72, 1.86, 0.54], [0.92, 1.74, 0.54]], w, dye); // roof with a fringe
  for (let k = 0; k < 9; k++) mirror((e) => { const x = -1.36 + k * 0.245, q = [[x, 1.74, e * 0.56], [x + 0.12, 1.62, e * 0.565], [x + 0.245, 1.74, e * 0.56]]; K.flat(q, ['#F2B92B', '#D8432E', '#2F8F6B'][k % 3]); K.flat(q.reverse(), ['#F2B92B', '#D8432E', '#2F8F6B'][k % 3]); });
  K.box(0.8, 0.83, 1.0, 1.08, -0.47, 0.47, DARK); K.ball([1.29, 0.86, 0], [0.03, 0.08, 0.08], 8, 2, '#FFF3D0', { code: 2 }); mirror((e) => K.box(-1.37, -1.34, 0.76, 0.88, e * 0.42 - 0.07, e * 0.42 + 0.07, '#D01818', { code: 7 })); K.box(-1.36, -1.34, 0.46, 0.6, -0.2, 0.2, '#F0C23A');
  K.tube([[0.98, 0.98, 0, 0.02, 0.02], [0.8, 1.12, 0, 0.02, 0.02]], 5, DARK); K.box(0.77, 0.81, 1.1, 1.14, -0.3, 0.3, DARK);
  return K.out();
}
