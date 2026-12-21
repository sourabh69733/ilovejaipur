// Shapes shared by the workers that build detailed places: a kit of quads, and the boxes, posts, domes, people and trees
// made from it. A classic script, loaded with importScripts after paint.js. Its names are global in the worker.
/* global CELLS */
/* eslint-disable no-unused-vars */
let seed = 77;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const between = (a, b) => a + (b - a) * rnd();
const pick = (list) => list[Math.floor(rnd() * list.length)];
const linear = (hex) => [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
// The wall shader brightens tinted parts by 1.4, so plain coloured parts are made darker by as much.
const solid = (hex) => linear(hex).map((v) => v / 1.4);

const WALLS = ['#CD8566', '#D28E6E', '#C67C60', '#D6977A', '#CB8672', '#DAA488', '#C17A62', '#D59C82'].map(linear);
const STONE = solid('#C9A07C'), PALE = solid('#E6D8C6'), CONCRETE = solid('#A79F94'), IRON = solid('#2B2A2A'), GOLD = solid('#D6A23C'), BLACK = solid('#1D1D1F');
const CLOTH = ['#B3273A', '#D9822B', '#E0B12E', '#1F7A6D', '#274B8F', '#8A2A6D', '#E8DCC8', '#3F8F4F', '#D45B8A', '#EDEAE4', '#5B7FA6', '#33363D'].map(solid);
const PAINT = ['#E8E8E6', '#B8BBBE', '#8E1F24', '#24364F', '#DADAD4', '#4E5256', '#1F2022'].map(solid);

class Kit {
  p = []; n = []; t = []; c = []; i = [];
  when = 255; // tint alpha: 255 always there, 1 to 119 people and carts (the crowd level they need), 130 to 248 shop fronts (the share of shops open they need)
  // Corners run bottom left, bottom right, top right, top left, seen from the front. area: part of an atlas cell, y down.
  // normals: one per corner, for rounded things.
  quad(a, b, c, d, cell, tint, { area = [0, 0, 1, 1], low = 1, high = 1, lit = 1, normal, normals, uvs } = {}) { // uvs: own picture points instead of an atlas cell
    let n = normal;
    if (!n) {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const l = Math.hypot(...n) || 1; n = n.map((v) => v / l);
    }
    const o = this.p.length / 3, cx = cell % 8, cy = Math.floor(cell / 8), e = 0.012, [x0, y0, x1, y1] = area.map((v) => Math.min(1 - e, Math.max(e, v)));
    const uv = [[x0, y1], [x1, y1], [x1, y0], [x0, y0]];
    [a, b, c, d].forEach((q, k) => {
      const m = normals ? normals[k] : n;
      this.p.push(q[0], q[1], q[2]); this.n.push(m[0] * 127, m[1] * 127, m[2] * 127, 0);
      const [tx, ty] = uvs ? uvs[k] : [(cx + uv[k][0]) / 8, (cy + uv[k][1]) / 4];
      this.t.push(tx * 65535, ty * 65535, (k < 2 ? low : high) * 65535, lit * 65535);
      this.c.push(tint[0] * 255, tint[1] * 255, tint[2] * 255, this.when);
    });
    this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  out() {
    const big = this.p.length / 3 > 65535;
    return { steps: this.steps && new Float32Array([0, this.fixed, ...this.steps]), position: new Float32Array(this.p), normal: new Int8Array(this.n), pic: new Uint16Array(this.t), tint: Uint8Array.from(this.c, (v) => Math.min(255, Math.round(v))), index: big ? new Uint32Array(this.i) : new Uint16Array(this.i) };
  }
}

// A place to build: s runs to the right along a wall, y up, d out towards the road.
const frame = (x, z, rx, rz) => {
  const at = (s, y, d) => [x + rx * s - rz * d, y, z + rz * s + rx * d];
  at.sub = (s, d, turn = 0) => { const [X, , Z] = at(s, 0, d), c = Math.cos(turn), k = Math.sin(turn); return frame(X, Z, rx * c - rz * k, rz * c + rx * k); };
  return at;
};
const PLAIN = CELLS.plain;
function box(kit, f, s0, s1, y0, y1, d0, d1, tint, { cell = PLAIN, low = 1, high = 1, faces = 'flrbt', area } = {}) {
  const o = { low, high, area };
  if (faces.includes('f')) kit.quad(f(s0, y0, d1), f(s1, y0, d1), f(s1, y1, d1), f(s0, y1, d1), cell, tint, o);
  if (faces.includes('b')) kit.quad(f(s1, y0, d0), f(s0, y0, d0), f(s0, y1, d0), f(s1, y1, d0), cell, tint, o);
  if (faces.includes('l')) kit.quad(f(s0, y0, d0), f(s0, y0, d1), f(s0, y1, d1), f(s0, y1, d0), cell, tint, o);
  if (faces.includes('r')) kit.quad(f(s1, y0, d1), f(s1, y0, d0), f(s1, y1, d0), f(s1, y1, d1), cell, tint, o);
  if (faces.includes('t')) kit.quad(f(s0, y1, d1), f(s1, y1, d1), f(s1, y1, d0), f(s0, y1, d0), cell, tint, { area, low: high, high });
  if (faces.includes('u')) kit.quad(f(s0, y0, d0), f(s1, y0, d0), f(s1, y0, d1), f(s0, y0, d1), cell, tint, { area, low: 0.4, high: 0.5 });
}
// Upright prism with n sides, narrowing from r0 to r1.
function post(kit, f, s, d, y0, y1, r0, r1, n, tint, { cell = PLAIN, cap = true, low = 1, high = 1 } = {}) {
  for (let k = 0; k < n; k++) {
    const a = k / n * Math.PI * 2, b = (k + 1) / n * Math.PI * 2, q = (t, r, y) => f(s + Math.cos(t) * r, y, d - Math.sin(t) * r);
    kit.quad(q(b, r0, y0), q(a, r0, y0), q(a, r1, y1), q(b, r1, y1), cell, tint, { area: [0.1, 0.1, 0.3, 0.9], low, high, normal: undefined });
    if (cap && r1 > 0.02 && k % 2 === 0) kit.quad(f(s, y1, d), q(a, r1, y1), q(b, r1, y1), q((k + 2) / n * Math.PI * 2, r1, y1), cell, tint, { area: [0.1, 0.1, 0.3, 0.3], normal: [0, 1, 0] });
  }
}
// A rounded body from rings of [y, across, deep, shift across, shift deep], bottom up. The normals are smooth, so a few sides
// still look round. tints: one per band between two rings.
function lathe(kit, f, rings, n, tints, { s = 0, d = 0 } = {}) {
  const o = f(0, 0, 0), dir = (v) => { const w = f(...v); return [w[0] - o[0], w[1] - o[1], w[2] - o[2]]; };
  const at = (j, k) => { const [y, rs, rd, ds = 0, dd = 0] = rings[j], a = k / n * Math.PI * 2; return f(s + ds + Math.cos(a) * rs, y, d + dd - Math.sin(a) * rd); };
  const normal = (j, k) => {
    const [, rs, rd] = rings[j], lo = rings[Math.max(0, j - 1)], hi = rings[Math.min(rings.length - 1, j + 1)], a = k / n * Math.PI * 2;
    const slope = (hi[1] + hi[2] - lo[1] - lo[2]) / 2 / (hi[0] - lo[0] || 1), es = Math.cos(a) / Math.max(rs, 0.01), ed = -Math.sin(a) / Math.max(rd, 0.01), l = Math.hypot(es, ed);
    const v = [es / l, -slope, ed / l], m = Math.hypot(...v);
    return dir(v.map((c) => c / m));
  };
  for (let j = 0; j < rings.length - 1; j++) for (let k = 0; k < n; k++) {
    kit.quad(at(j, k + 1), at(j, k), at(j + 1, k), at(j + 1, k + 1), PLAIN, tints[j], { area: [0.1, 0.1, 0.3, 0.9], normals: [normal(j, k + 1), normal(j, k), normal(j + 1, k), normal(j + 1, k + 1)] });
  }
}
// Ribbed dome with its spike. part: 1 for a whole turn, .5 for the half that sticks out of a wall.
function dome(kit, f, s, d, y, r, tint, { part = 1, n = 8, tall = 0.95, spike = true } = {}) {
  const ring = [[1.06, 0], [1.02, 0.28], [0.78, 0.66], [0.3, 0.95], [0, 1.1]], q = (k, [w, h]) => { const a = -k / n * Math.PI * 2 * part + Math.PI; return f(s + Math.cos(a) * r * w, y + h * r * tall, d + Math.sin(a) * r * w); };
  for (let k = 0; k < n; k++) for (let j = 0; j < 4; j++) kit.quad(q(k, ring[j]), q(k + 1, ring[j]), q(k + 1, ring[j + 1]), q(k, ring[j + 1]), CELLS.dome, tint, { area: [k / n, 1 - (j + 1) / 4, (k + 1) / n, 1 - j / 4], low: j ? 1 : 0.8 });
  if (spike) post(kit, f, s, d + (part < 1 ? r * 0.25 : 0), y + r * tall, y + r * tall + 0.35 + r * 0.6, 0.06 + r * 0.04, 0.01, 4, GOLD, { cap: false });
}
// Curved Bengal roof over a bay.
function bangla(kit, f, s, d0, d1, y, w, rise, tint, steps = 6) {
  const h = (k) => y + rise * Math.sin(Math.PI * k / steps) ** 0.8, x = (k) => s - w / 2 + w * k / steps;
  for (let k = 0; k < steps; k++) {
    kit.quad(f(x(k), h(k), d1 + 0.12), f(x(k + 1), h(k + 1), d1 + 0.12), f(x(k + 1), h(k + 1) + 0.32, d0), f(x(k), h(k) + 0.32, d0), CELLS.dome, tint, { area: [0, 0, 0.3, 1] });
    kit.quad(f(x(k), y - 0.02, d1), f(x(k + 1), y - 0.02, d1), f(x(k + 1), h(k + 1), d1), f(x(k), h(k), d1), CELLS.plaster, tint, { area: [k / steps, 0.2, (k + 1) / steps, 0.5], high: 0.75 });
  }
}

const HAIR = solid('#1E1815');
function person(K, f, s, d, y = 0) {
  const g = f.sub(s, d, rnd() * 6.3), T = between(0.92, 1.05), woman = rnd() < 0.45, sari = woman && rnd() < 0.8, h = (v) => y + v * T;
  const top = pick(CLOTH), low = pick([CLOTH[11], CLOTH[4], CLOTH[6], BLACK, CONCRETE, CLOTH[10]]), skin = solid(pick(['#8A5A3C', '#9C6B4A', '#744A32', '#A87452'])), stride = between(0.02, 0.12), lean = between(-0.03, 0.03);
  if (sari) lathe(K, g, [[h(0.01), 0.25, 0.2], [h(0.45), 0.21, 0.165], [h(0.9), 0.165, 0.125]], 7, [top, top]);
  else for (const e of [-1, 1]) lathe(K, g, [[h(0), 0.055, 0.07, 0, e * stride + 0.02], [h(0.47), 0.06, 0.066, 0, e * stride * 0.5], [h(0.88), 0.085, 0.09]], 5, [low, low], { s: e * 0.09 });
  const blouse = sari ? pick(CLOTH) : top, hem = woman ? (sari ? 0.86 : 0.6) : rnd() < 0.3 ? 0.62 : 0.84;
  lathe(K, g, [[h(hem), hem < 0.7 ? 0.2 : 0.165, 0.13], [h(1.02), 0.145, 0.105], [h(1.24), woman ? 0.165 : 0.18, 0.115, 0, lean], [h(1.4), 0.2, 0.1, 0, lean], [h(1.47), 0.065, 0.06, 0, lean]], 6, [top, blouse, blouse, blouse]);
  for (const e of [-1, 1]) {
    const swing = between(-0.07, 0.07) * e;
    lathe(K, g, [[h(0.76), 0.03, 0.032, 0, 0.07 + swing], [h(1.1), 0.045, 0.048, e * 0.02, 0.03 + swing * 0.5], [h(1.37), 0.055, 0.06, 0, lean]], 4, [sari ? skin : top, sari ? blouse : top], { s: e * 0.215 });
  }
  const hair = HAIR, covered = sari && rnd() < 0.4 ? top : hair;
  lathe(K, g, [[h(1.44), 0.045, 0.05, 0, lean], [h(1.52), 0.07, 0.08, 0, lean], [h(1.61), 0.083, 0.095, 0, lean], [h(1.69), 0.075, 0.087, 0, lean], [h(1.735), 0.012, 0.012, 0, lean]], 5, [skin, skin, woman ? covered : skin, covered]);
  const patch = (k, r = 0.32) => g(Math.cos(k * Math.PI / 4) * r, y + 0.02, Math.sin(k * Math.PI / 4) * r * 0.85); // a soft-edged shade on the ground
  for (let k = 0; k < 8; k += 2) K.quad(g(0, y + 0.02, 0), patch(k + 2), patch(k + 1), patch(k), PLAIN, solid('#5A534A'), { normal: [0, 1, 0] });
}
function tree(A, x, z, size) {
  const f = frame(x, z, 1, 0), bark = solid('#5E4A3A'), up = size * 0.42;
  post(A.solid, f, 0, 0, 0, up, size * 0.045, size * 0.03, 6, bark, { cap: false, low: 0.7 });
  for (let k = 0; k < 3; k++) { const a = k * 2.1 + x, g = f.sub(0, 0, a), b = up * 0.95; A.solid.quad(g(-0.1, b, 0), g(0.12, b, 0), g(size * 0.2, b + size * 0.22, 0), g(size * 0.17, b + size * 0.24, 0), PLAIN, bark); }
  const lobes = [0, 1, 2, 3].map((k) => [Math.cos(k * 1.7 + x) * size * 0.17, (k % 2) * size * 0.13 - size * 0.03, Math.sin(k * 1.7 + x) * size * 0.17]);
  for (let k = 0; k < 36; k++) {
    const a = k * 2.399, y = 1 - (k + 0.5) / 18, r = Math.sqrt(Math.max(0, 1 - y * y)), R = size * 0.235 * between(0.7, 1.15), lobe = lobes[k % 4], dir = [Math.cos(a) * r, y, Math.sin(a) * r];
    const c = [x + lobe[0] + dir[0] * R, up + size * 0.24 + lobe[1] + dir[1] * R * 0.85, z + lobe[2] + dir[2] * R], h = size * between(0.12, 0.18), t = rnd() * 6.3, lean = between(-0.5, 0.5);
    const e1 = [Math.cos(t) * h, lean * h * 0.4, Math.sin(t) * h], e2 = [-Math.sin(t) * h * lean, h, Math.cos(t) * h * lean], q = (i, j) => c.map((v, m) => v + e1[m] * i + e2[m] * j), n = [dir[0] * 0.8, dir[1] * 0.8 + 0.45, dir[2] * 0.8], l = Math.hypot(...n), dark = 0.62 + 0.38 * Math.max(0, (dir[1] + 1) / 2);
    A.holes.quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), CELLS.leaves, PALE, { low: dark * 0.85, high: dark, normal: n.map((v) => v / l) });
  }
}
