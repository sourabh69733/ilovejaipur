// Hawa Mahal's street front, built in code from the same storey proportions as the drawing in js/art.js.
// Local space: x along the front, y up, z out towards the street, in metres. The low wings and the two
// courtyards behind it come from the map data. Size: 39 m wide from the height raster, 26.5 m (87 ft) to the top.
import { BufferAttribute, BufferGeometry, Color } from './vendor/three-0.187.0.c1c8ac9e.min.js';

// Half width, height and number of projecting bays for each storey.
// The first storey is split in two: street level, then the first row of bays.
const STOREYS = [[19.5, 4.2, 0], [19.5, 4.1, 13], [16.6, 4.5, 11], [14, 4.1, 9], [10.9, 3.4, 7], [7, 2.6, 5]];
const C = Object.fromEntries(Object.entries({
  body: '#E08672', side: '#D4796A', pale: '#FFF1DC', trim: '#F6C7B3', dark: '#5B1F30', dome: '#EFA28C', gold: '#D9A441',
}).map(([k, v]) => [k, new Color(v)]));

class Shape {
  p = []; n = []; c = []; i = [];
  quad(a, b, c, d, colour) {
    const u = b.map((v, k) => v - a[k]), w = d.map((v, k) => v - a[k]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1;
    const o = this.p.length / 3;
    for (const q of [a, b, c, d]) { this.p.push(...q); this.n.push(n[0] / l, n[1] / l, n[2] / l); this.c.push(colour.r, colour.g, colour.b); }
    this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  // An upright block from a floor outline (anticlockwise seen from above, as [x, z] with z towards the street).
  block(outline, y0, y1, colour, top = colour) {
    outline.forEach((a, k) => {
      const b = outline[(k + 1) % outline.length];
      this.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], colour);
    });
    for (const [y, flip] of [[y1, false], [y0, true]]) {
      for (let k = 1; k < outline.length - 1; k += 2) {
        const q = [outline[0], outline[k], outline[k + 1], outline[Math.min(k + 2, outline.length - 1)]].map(([x, z]) => [x, y, z]);
        if (flip) q.reverse();
        this.quad(...q, flip ? C.side : top);
      }
    }
  }
  box(x0, x1, y0, y1, z0, z1, colour, top) { this.block([[x0, z1], [x1, z1], [x1, z0], [x0, z0]], y0, y1, colour, top); }
  // A flat arched panel on a wall that runs from a to b (both [x, z]), centred at t along it.
  arch(a, b, t, y, w, h, colour, off) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l;
    const cx = a[0] + (b[0] - a[0]) * t - uz * off, cz = a[1] + (b[1] - a[1]) * t + ux * off;
    const at = (s, up) => [cx + ux * s, y + up, cz + uz * s], r = w / 2, o = this.p.length / 3;
    const rim = [at(-r, 0), at(r, 0), at(r, h - r), at(r * 0.7, h - r * 0.3), at(0, h), at(-r * 0.7, h - r * 0.3), at(-r, h - r)];
    for (const q of rim) { this.p.push(...q); this.n.push(-uz, 0, ux); this.c.push(colour.r, colour.g, colour.b); }
    for (let k = 1; k < rim.length - 1; k++) this.i.push(o, o + k, o + k + 1);
  }
  // Turned shape: profile is [radius, height] from the bottom up. From a0 to a1 around the upright axis.
  turn(x, y, z, profile, sides, colour, a0 = 0, a1 = Math.PI * 2) {
    const o = this.p.length / 3;
    profile.forEach(([r, h], j) => {
      const [r0, h0] = profile[Math.max(0, j - 1)], [r1, h1] = profile[Math.min(profile.length - 1, j + 1)];
      const l = Math.hypot(h1 - h0, r0 - r1) || 1, out = (h1 - h0) / l, up = (r0 - r1) / l;
      for (let k = 0; k <= sides; k++) {
        const a = a0 + (a1 - a0) * k / sides;
        this.p.push(x + Math.sin(a) * r, y + h, z + Math.cos(a) * r);
        this.n.push(Math.sin(a) * out, up, Math.cos(a) * out); this.c.push(colour.r, colour.g, colour.b);
      }
    });
    for (let j = 0; j < profile.length - 1; j++) for (let k = 0; k < sides; k++) {
      const a = o + j * (sides + 1) + k, b = a + sides + 1;
      this.i.push(a, a + 1, b + 1, a, b + 1, b);
    }
  }
  finial(x, y, z, s) { this.turn(x, y, z, [[0.07 * s, 0], [0.16 * s, 0.22 * s], [0.04 * s, 0.4 * s], [0.02 * s, 1.1 * s]], 5, C.gold); }
  chhatri(x, y, z, s, fine) {
    const r = 0.8 * s;
    if (fine) for (const [px, pz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) this.box(x + px * r * 0.8 - 0.09 * s, x + px * r * 0.8 + 0.09 * s, y, y + 1.2 * s, z + pz * r * 0.8 - 0.09 * s, z + pz * r * 0.8 + 0.09 * s, C.trim);
    else this.box(x - r * 0.8, x + r * 0.8, y, y + 1.2 * s, z - r * 0.8, z + r * 0.8, C.side);
    this.box(x - r * 1.15, x + r * 1.15, y + 1.2 * s, y + 1.38 * s, z - r * 1.15, z + r * 1.15, C.pale);
    this.turn(x, y + 1.38 * s, z, [[r * 0.86, 0], [r * 1.0, 0.3 * s], [r * 0.82, 0.68 * s], [r * 0.36, 1.0 * s], [0, 1.3 * s]], fine ? 10 : 5, C.dome);
    if (fine) this.finial(x, y + 2.62 * s, z, s * 0.8);
  }
  geometry() {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.c), 3));
    g.setIndex(new BufferAttribute(new (this.p.length / 3 > 65535 ? Uint32Array : Uint16Array)(this.i), 1));
    return g;
  }
}

// One projecting bay: five sides of an octagon with small arched windows, a ledge and a ribbed half dome.
function bay(s, x, y, z, w, h, fine) {
  const r = w / 2, out = r * 0.95, wall = h * 0.72;
  const plan = (k) => [[x - r * k, z], [x - r * 0.48 * k, z + out * k], [x + r * 0.48 * k, z + out * k], [x + r * k, z]];
  s.block(plan(1), y, y + wall, C.body);
  if (!fine) { s.turn(x, y + wall, z, [[r * 1.05, 0], [r * 0.8, h * 0.17], [0, h * 0.3]], 4, C.dome, -Math.PI / 2, Math.PI / 2); return; }
  s.block(plan(1.1), y, y + 0.14, C.pale);
  s.block(plan(1.16), y + wall, y + wall + 0.14, C.pale);
  const sides = plan(1);
  for (let k = 0; k < 3; k++) {
    const a = sides[k], b = sides[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = k === 1 ? 2 : 1;
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n, ww = Math.min(0.62, l / n * 0.62);
      for (const [from, tall] of [[0.1, 0.34], [0.52, 0.4]]) {
        s.arch(a, b, t, y + wall * from, ww * 1.32, wall * tall + 0.08, C.pale, 0.02);
        s.arch(a, b, t, y + wall * from + 0.06, ww, wall * tall - 0.06, C.dark, 0.045);
      }
    }
  }
  s.turn(x, y + wall + 0.14, z, [[r * 1.02, 0], [r * 1.0, h * 0.08], [r * 0.72, h * 0.19], [r * 0.3, h * 0.26], [0, h * 0.3]], 8, C.dome, -Math.PI / 2, Math.PI / 2);
  s.finial(x, y + wall + 0.1 + h * 0.29, z + 0.12, 0.55);
}

export function hawaMahal(fine) {
  const s = new Shape();
  let y = 0;
  STOREYS.forEach(([half, h, bays], storey) => {
    const depth = 4.6 - storey * 0.35;
    s.box(-half, half, y, y + h, -depth, 0, C.body, C.trim);
    if (fine) {
      s.box(-half - 0.15, half + 0.15, y + h - 0.2, y + h, -depth - 0.1, 0.22, C.pale);
      const front = [[-half, 0], [half, 0]], n = storey ? bays + 1 : 11;
      if (!storey) for (let k = 0; k < n; k++) { // street level: shop arches and the middle doorway
        const mid = k === 5, t = (k + 0.5) / n;
        s.arch(...front, t, 0, mid ? 3 : 2.5, mid ? 3.8 : 3.2, C.pale, 0.03); s.arch(...front, t, 0, mid ? 2.4 : 1.95, mid ? 3.4 : 2.85, C.dark, 0.06);
      }
      for (let k = 0; k < Math.round(half * 1.2); k++) { // windows on the back
        s.arch([half, -depth], [-half, -depth], (k + 0.5) / Math.round(half * 1.2), y + 0.8, 0.8, Math.min(2, h * 0.5), C.dark, 0.04);
      }
    }
    const step = half * 2 / bays;
    for (let k = 0; k < bays; k++) bay(s, -half + step * (k + 0.5), y, 0, step * 0.95, h, fine);
    const next = STOREYS[storey + 1];
    if (storey && next) for (const e of [-1, 1]) s.chhatri(e * (half + next[0]) / 2, y + h, -depth * 0.45, Math.min(1.1, (half - next[0]) * 0.55), fine);
    y += h;
  });
  for (const [x, k] of [[-4.6, 0.85], [-2.3, 1], [0, 1.1], [2.3, 1], [4.6, 0.85]]) s.chhatri(x, y, -1, k * 0.92, fine);
  return s.geometry();
}

// Where it stands: the middle of the front, and the turn that points it at the street.
export const PLACE = { x: 2159.4, z: -2100.8, turn: Math.atan2(0.969, 0.246), height: 26.5, half: 19.5 };
