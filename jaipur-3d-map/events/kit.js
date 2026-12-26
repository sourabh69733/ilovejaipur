// A kit for the shapes of animals, vehicles and things: tubes along a line, flat boxes, and silhouettes with a width. +x is ahead, y up,
// z to the right, in metres. One material draws all of them (skin.js), so each corner also says:
// paint: its colour and a code. 0 as it is, 1 dyed per copy, 2 glows, 4 water, 5 not in version 1, 7 a brake lamp,
//   10 + n only in version n, 20 + n the same and glows, 30 + n the same and flashes red and blue
// joint: what moves it: [x, y of the hinge, kind, how much]. Kinds: 1 swings with the step, 2 the head, 3 the tail, 4 a wheel
// lie: where it is in the other pose (a cow lying down, a monkey sitting, an arm at the salute)
import { BufferGeometry, BufferAttribute } from '../vendor/three-0.187.0.c1c8ac9e.min.js';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v, other = [0, 1, 0]) => { const l = Math.hypot(...v); return l > 1e-7 ? v.map((c) => c / l) : other; }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const bytes = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const NONE = [0, 0, 0, 0];

export class Kit {
  p = []; n = []; c = []; j = []; l = []; i = [];
  corner(p, n, colour, code, joint, lie, shade = 1) {
    this.p.push(...p); this.n.push(...n.map((v) => Math.round(v * 127)), 0); this.c.push(...bytes(colour).map((v) => Math.min(255, v * shade)), code); this.j.push(...joint); this.l.push(...lie);
    return this.p.length / 3 - 1;
  }
  // Rings [x, y, z, half height, half width] along a line. colour: one, or one for each band. lie: the same rings in the other pose
  tube(rings, sides, colour, { code = 0, joint = NONE, lie = rings, up = [0, 0, 1], shade } = {}) {
    const net = (list) => list.map((r, k) => {
      const t = unit(sub(list[Math.min(list.length - 1, k + 1)], list[Math.max(0, k - 1)]), [1, 0, 0]), z = unit(up.map((v, m) => v - t[m] * dot(t, up)), [0, 0, 1]), y = cross(z, t);
      return Array.from({ length: sides }, (_, m) => { const a = m / sides * Math.PI * 2, c = Math.cos(a) * r[4], s = Math.sin(a) * r[3]; return [0, 1, 2].map((e) => r[e] + z[e] * c + y[e] * s); });
    });
    const stands = net(rings), lies = lie === rings ? stands : net(lie), h = rings.length, middle = (k) => rings[k].slice(0, 3);
    const normal = stands.map((row, k) => row.map((p, m) => {
      const v = unit(cross(sub(row[(m + 1) % sides], row[(m + sides - 1) % sides]), sub(stands[Math.min(h - 1, k + 1)][m], stands[Math.max(0, k - 1)][m])), unit(sub(p, middle(k))));
      return dot(v, sub(p, middle(k))) < -1e-6 ? v.map((c) => -c) : v;
    }));
    const pick = (k) => (Array.isArray(colour) ? colour[Math.min(k, colour.length - 1)] : colour);
    for (let k = 0; k < h - 1; k++) {
      const o = this.p.length / 3;
      for (const r of [k, k + 1]) for (let m = 0; m < sides; m++) this.corner(stands[r][m], normal[r][m], pick(k), Array.isArray(code) ? code[Math.min(k, code.length - 1)] : code, joint, lies[r][m], shade ? shade(stands[r][m]) : 1);
      for (let m = 0; m < sides; m++) { const a = o + m, b = o + (m + 1) % sides; this.i.push(a, b, a + sides, b, b + sides, a + sides); }
    }
    return this;
  }
  ball([x, y, z], [rx, ry, rz], sides, rows, colour, more = {}) { return this.tube(Array.from({ length: rows + 1 }, (_, k) => { const a = (k / rows - 0.5) * Math.PI, r = Math.max(0.03, Math.cos(a)); return [x + Math.sin(a) * rx, y, z, ry * r, rz * r]; }), sides, colour, more); }
  flat(corners, colour, { code = 0, joint = NONE, shade = 1, lie = corners } = {}) {
    const n = unit(cross(sub(corners[1], corners[0]), sub(corners[2], corners[0]))), o = corners.map((p, k) => this.corner(p, n, colour, code, joint, lie[k], shade));
    for (let k = 1; k < o.length - 1; k++) this.i.push(o[0], o[k], o[k + 1]);
    return this;
  }
  // A silhouette seen from the side, [x, y, half width], going round clockwise from the lower back, filled on both sides
  hull(line, colour, { sides = colour, skip = [], z = 0, ...more } = {}) {
    const at = ([x, y, w], e) => [x, y, z + e * w], L = line.length;
    this.flat(line.map((p) => at(p, 1)).reverse(), sides, more); this.flat(line.map((p) => at(p, -1)), sides, more);
    for (let k = 0; k < L; k++) if (!skip.includes(k)) { const a = line[k], b = line[(k + 1) % L]; this.flat([at(a, -1), at(a, 1), at(b, 1), at(b, -1)], colour, { ...more, shade: b[0] < a[0] - 0.02 && Math.abs(b[1] - a[1]) < 0.02 ? 0.45 : 1 }); }
    return this;
  }
  box(x0, x1, y0, y1, z0, z1, colour, more = {}) { return this.hull([[x0, y0], [x0, y1], [x1, y1], [x1, y0]].map(([x, y]) => [x, y, (z1 - z0) / 2]), colour, { z: (z0 + z1) / 2, ...more }); }
  wheel(x, z, r, wide, sides = 10, hub = '#A9ADB2') {
    const joint = [x, r, 4, 1], ring = (e, q) => Array.from({ length: sides }, (_, k) => { const a = k / sides * Math.PI * 2; return [x + Math.cos(a) * q, r + Math.sin(a) * q, z + e * wide]; });
    for (const e of [-1, 1]) { const out = ring(e, r), hubs = ring(e * 1.04, r * 0.55); this.flat(e > 0 ? out : out.reverse(), '#1B1B1D', { joint }); this.flat((e > 0 ? hubs : hubs.reverse()).filter((_, k) => k % 2), hub, { joint }); }
    const a = ring(1, r), b = ring(-1, r);
    for (let k = 0; k < sides; k++) { const m = (k + 1) % sides; this.flat([a[k], b[k], b[m], a[m]], '#232326', { joint }); }
    return this;
  }
  out() {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new BufferAttribute(Int8Array.from(this.n), 4, true));
    g.setAttribute('paint', new BufferAttribute(Uint8Array.from(this.c), 4, true)); g.setAttribute('joint', new BufferAttribute(new Float32Array(this.j), 4)); g.setAttribute('lie', new BufferAttribute(new Float32Array(this.l), 3));
    g.setIndex(new BufferAttribute(new Uint16Array(this.i), 1));
    return g;
  }
}
