// Arches, columns, eaves, railings and domes for Albert Hall and Masala Chowk. A classic script for ram-niwas-worker.js, loaded
// after real/stone.js. A frame f(s, y, d) has s to the viewer's right along a front, y up and d out to the viewer.
/* global S, Kit, face, flood, box, lathe, lean */
/* eslint-disable no-unused-vars */
// Finishes. Up to 15 are cells of the picture sheet (tools/3d-tiles/ram-niwas-photos.py), the rest are made in the shader.
const BLOCKS = 0, MARBLE = 1, BARRED = 2, TIMBER = 3, ORNAMENT = 4, CARVED = 5, RAILING = 6, DOOR = 7, BRICK = 8, STALLS = [9, 12, 13, 14], SIGNS = [10, 11], POSTERS = 15;
const PLAZA = 16, TERRACE = 17, TILES = 18, REDBASE = 19, EAVE = 20, WHITEDOME = 21, GRASS = 22, HEDGE = 23, CREAM = 24, SLATE = 25, PATH = 26, COAT = 27, LAMP = 28, SOFFIT = 29, CANVAS = 30, GOLDEN = 31;
const WHITE = CREAM, PALEBLOCK = MARBLE; // the names real/stone.js uses
const J = new Kit(); // railings: pictures with holes
let FINE = true;
const GREY = [0.8, 0.8, 0.8], RAD = Math.PI / 180;
const tone = (hex) => [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });

// A frame inside a frame: moved to s, d, turned (a quarter turn faces right) and lifted
const sub = (f, s, d, turn = 0, y = 0) => { const c = Math.cos(turn), k = Math.sin(turn); return (a, h, b) => f(s + c * a + k * b, h + y, d - k * a + c * b); };
// The four fronts of a block, each with its width: front, right, back, left
const fronts = (f, s0, s1, d0, d1) => ({ f: [sub(f, s0, d1), s1 - s0], r: [sub(f, s1, d1, Math.PI / 2), d1 - d0], b: [sub(f, s1, d0, Math.PI), s1 - s0], l: [sub(f, s0, d0, -Math.PI / 2), d1 - d0] });
// Shapes of real/kit.js in one of this place's finishes
function plain(kind, draw, lit = flood) { const from = S.t.length; S.when = kind; draw(); for (let k = from + 3; k < S.t.length; k += 4) S.t[k] = lit * 65535; }
const slab = (kind, f, s0, s1, y0, y1, d0, d1, faces = 'flrbt', tint = GREY, lit = flood) => plain(kind, () => box(S, f, s0, s1, y0, y1, d0, d1, tint, { faces }), lit);
// A picture stretched over a four-cornered face. part: left, top, right, bottom of the picture, 0 to 1
function fit(mat, a, b, c, d, [u0, v0, u1, v1] = [0, 0, 1, 1], o = {}) { face(mat, a, b, c, d, { ...o, uv: [[u0 * 100, v1 * 100], [u1 * 100, v1 * 100], [u1 * 100, v0 * 100], [u0 * 100, v0 * 100]] }); }
// One of the four ornament strips: 0 the band round arches, 1 drops, 2 painted scallops, 3 a frieze
const strip = (f, n, s0, s1, y0, y1, d, o = {}) => face(ORNAMENT, f(s0, y0, d), f(s1, y0, d), f(s1, y1, d), f(s0, y1, d), { ...o, uv: [[0, n * 25 + 24], [s1 - s0, n * 25 + 24], [s1 - s0, n * 25 + 1], [0, n * 25 + 1]] });

/* ---------- arches ---------- */
// Height of an opening's edge at t, from -1 at one side to 1 at the other. cusp: how far its scallops hang in.
const curve = (o, at, t = Math.max(-1, Math.min(1, at))) => o.spring + (o.tip - o.spring) * (1 - 0.2 * Math.abs(t) - 0.8 * (1 - Math.sqrt(Math.max(0, 1 - t * t)))) - (o.cusp ? o.cusp * (1 - Math.abs(Math.sin(5 * Math.acos(t)))) ** 1.5 * (1 - t * t) ** 0.3 : 0);
// A wall from b0 (its back) to b1 (its front) with arched openings. opens: { s, w, spring, tip, y: its sill, free: no jambs, columns
// stand there, fill: { mat, b, tint } what one sees in it }. gap: [s0, s1, y]: between s0 and s1 the wall only starts at height y.
function screen(mat, f, s0, s1, foot, top, b0, b1, opens = [], { back = mat, ends = 'lr', cap = false, mould = 0, gap, tint, inner = mat, innerTint } = {}) {
  const steps = (o) => (o.cusp ? (FINE ? 20 : 10) : o.w < 1 ? (FINE ? 8 : 4) : FINE ? 12 : 6), cuts = [s0, s1, ...(gap ? [gap[0], gap[1]] : [])], T = typeof top === 'function' ? top : () => top;
  if (typeof top === 'function') for (let k = 1; k < 12; k++) cuts.push(s0 + (s1 - s0) * k / 12);
  for (const o of opens) for (let k = 0; k <= steps(o); k++) cuts.push(o.s - o.w / 2 * Math.cos(k / steps(o) * Math.PI));
  const list = cuts.filter((s) => s >= s0 - 1e-6 && s <= s1 + 1e-6).sort((a, b) => a - b).filter((s, k, l) => !k || s - l[k - 1] > 1e-4), start = (m) => (gap && m > gap[0] && m < gap[1] ? gap[2] : foot);
  const both = (a, b, ya, yb, ta, tb) => { // a stretch of wall, on both sides
    if (ta - ya < 1e-3 && tb - yb < 1e-3) return;
    const from = f((a + b) / 2, (ya + ta) / 2, (b0 + b1) / 2);
    face(mat, f(a, ya, b1), f(b, yb, b1), f(b, tb, b1), f(a, ta, b1), { tint, from });
    if (back !== null) face(back, f(b, yb, b0), f(a, ya, b0), f(a, ta, b0), f(b, tb, b0), { tint: innerTint ?? tint, from });
  };
  let plainFrom = null;
  const flush = (to) => { if (plainFrom !== null) { both(plainFrom, to, start(plainFrom + 1e-3), start(plainFrom + 1e-3), T(plainFrom), T(to)); plainFrom = null; } };
  for (let k = 0; k < list.length - 1; k++) {
    const a = list[k], b = list[k + 1], m = (a + b) / 2, o = opens.find((q) => Math.abs(m - q.s) < q.w / 2);
    if (!o) { if (plainFrom === null) plainFrom = a; if (typeof top === 'function' || (gap && (Math.abs(b - gap[0]) < 1e-6 || Math.abs(b - gap[1]) < 1e-6))) flush(b); continue; }
    flush(a);
    if (o.y > foot + 0.01) both(a, b, foot, foot, o.y, o.y);
    both(a, b, curve(o, (a - o.s) / o.w * 2), curve(o, (b - o.s) / o.w * 2), T(a), T(b));
  }
  flush(s1);
  if (gap) face(inner, f(gap[0], gap[2], b1), f(gap[1], gap[2], b1), f(gap[1], gap[2], b0), f(gap[0], gap[2], b0), { under: true, low: 0.7, high: 0.7 });
  if (ends.includes('l')) face(mat, f(s0, start(s0 + 1e-3), b0), f(s0, start(s0 + 1e-3), b1), f(s0, T(s0), b1), f(s0, T(s0), b0), { tint, from: f(s0 + 1, foot, (b0 + b1) / 2) });
  if (ends.includes('r')) face(mat, f(s1, start(s1 - 1e-3), b1), f(s1, start(s1 - 1e-3), b0), f(s1, T(s1), b0), f(s1, T(s1), b1), { tint, from: f(s1 - 1, foot, (b0 + b1) / 2) });
  if (cap) face(cap === true ? mat : cap, f(s0, T(s0), b1), f(s1, T(s1), b1), f(s1, T(s1), b0), f(s0, T(s0), b0), { tint });
  for (const o of opens) {
    const l = o.s - o.w / 2, r = o.s + o.w / 2, y = o.y ?? foot, deep = o.fill?.b ?? b0, n = steps(o), to = f(o.s, (y + o.spring) / 2, (b1 + deep) / 2), arc = [0];
    if (!o.free) for (const s of [l, r]) face(inner, f(s, y, b1), f(s, y, deep), f(s, o.spring, deep), f(s, o.spring, b1), { tint: innerTint ?? tint, to, low: 0.85, high: 0.85 });
    if (y > foot + 0.01) face(inner, f(l, y, b1), f(r, y, b1), f(r, y, deep), f(l, y, deep), { tint });
    for (let k = 0; k < n; k++) {
      const ta = -Math.cos(k / n * Math.PI), tb = -Math.cos((k + 1) / n * Math.PI), a = o.s + ta * o.w / 2, b = o.s + tb * o.w / 2, ya = curve(o, ta), yb = curve(o, tb), len = Math.hypot(b - a, yb - ya);
      arc.push(arc[k] + len);
      face(inner, f(a, ya, b1), f(b, yb, b1), f(b, yb, deep), f(a, ya, deep), { tint: innerTint ?? tint, to, low: 0.78, high: 0.78 });
      if (o.fill) { // one tall face for each step, so the picture keeps its shape
        const u = (s) => (s - l) / o.w * 100, v = (h) => (o.tip - h) / (o.tip - y) * 100, F = o.fill;
        face(F.mat, f(a, y, deep), f(b, y, deep), f(b, yb, deep), f(a, ya, deep), { tint: F.tint, to: f(o.s, y, b1 + 1), lit: F.lit, uv: F.mat > 1 && F.mat < 16 ? [[u(a), 100], [u(b), 100], [u(b), v(yb)], [u(a), v(ya)]] : undefined });
      }
      if (mould) {
        const out = (t, h) => [o.s + t * (o.w / 2 + mould), h + mould * (1 - 0.4 * Math.abs(t))], [oa, pa] = out(ta, ya), [ob, pb] = out(tb, yb);
        face(ORNAMENT, f(a, ya, b1 + 0.035), f(b, yb, b1 + 0.035), f(ob, pb, b1 + 0.035), f(oa, pa, b1 + 0.035), { from: f(o.s, o.spring, b1 - 1), uv: [[arc[k], 23], [arc[k + 1], 23], [arc[k + 1], 1], [arc[k], 1]] });
        if (FINE) face(MARBLE, f(oa, pa, b1), f(ob, pb, b1), f(ob, pb, b1 + 0.035), f(oa, pa, b1 + 0.035), { from: f(o.s, o.spring, b1) });
      }
    }
  }
}

/* ---------- columns, eaves, railings ---------- */
function column(f, s, d, y0, y1, r, { kind = WHITEDOME, tint = GREY, n = FINE ? 8 : 6 } = {}) {
  const h = y1 - y0, k = Math.min(1, h / 2.2), rings = FINE
    ? [[y0, r * 1.55, r * 1.55], [y0 + 0.2 * k, r * 1.55, r * 1.55], [y0 + 0.28 * k, r * 1.05, r * 1.05], [y1 - 0.42 * k, r * 0.86, r * 0.86], [y1 - 0.38 * k, r * 1.1, r * 1.1], [y1 - 0.12 * k, r * 1.55, r * 1.55], [y1, r * 1.7, r * 1.7]]
    : [[y0, r * 1.4, r * 1.4], [y0 + 0.25 * k, r, r], [y1 - 0.4 * k, r * 0.88, r * 0.88], [y1, r * 1.6, r * 1.6]];
  plain(kind, () => lathe(S, f, rings, n, rings.map(() => tint), { s, d }));
}
// A sloping stone eave round a block, with brackets under it. y: the height of its outer edge, out: how far it stands off.
// on: which sides have one. raise(a, w): lifts the edge along a side.
function eave(f, s0, s1, d0, d1, y, out, { drop = 0.4, thick = 0.12, on = 'frbl', gap = 1.15, deep = Math.min(0.75, out * 0.6), high = 0.6, drops = false, tint = GREY } = {}) {
  const sides = fronts(f, s0, s1, d0, d1), next = { f: 'lr', r: 'fb', b: 'rl', l: 'bf' };
  for (const k of on) {
    const [g, w] = sides[k], a = on.includes(next[k][0]) ? -out : 0, b = on.includes(next[k][1]) ? w + out : w, t = y + drop + thick, from = g(w / 2, y - 3, -1);
    face(EAVE, g(a, y + thick, out), g(b, y + thick, out), g(w, t, 0), g(0, t, 0), { tint, from: g(w / 2, y - 9, 0) });
    face(SOFFIT, g(a, y, out), g(b, y, out), g(w, y + drop, 0), g(0, y + drop, 0), { tint, to: g(w / 2, y - 9, 0) });
    face(EAVE, g(a, y, out), g(b, y, out), g(b, y + thick, out), g(a, y + thick, out), { tint, from });
    if (drops) strip(g, 1, 0, w, y + drop - 0.42, y + drop - 0.04, 0.06);
    const n = Math.max(1, Math.round(w / (FINE ? gap : gap * 2)));
    for (let q = 0; q <= n; q++) {
      const c = 0.12 + (w - 0.24) * q / n, m = 0.07, top = y + drop - 0.02, tip = y + drop * (1 - deep / out) - 0.02, P = [[0, top - high], [deep * 0.42, top - high * 0.6], [deep, tip - 0.1], [deep, tip], [0, top]];
      plain(SOFFIT, () => {
        for (const [e, way] of [[c - m, 1], [c + m, -1]]) S.quad(g(e, P[0][1], 0), g(e, P[1][1], P[1][0]), g(e, P[3][1], P[3][0]), g(e, P[4][1], 0), 0, GREY, { normal: g(-way, 0, 0).map((v, i) => v - g(0, 0, 0)[i]) });
        S.quad(g(c - m, P[0][1], 0), g(c + m, P[0][1], 0), g(c + m, P[1][1], P[1][0]), g(c - m, P[1][1], P[1][0]), 0, GREY);
        S.quad(g(c - m, P[1][1], P[1][0]), g(c + m, P[1][1], P[1][0]), g(c + m, P[3][1], P[3][0]), g(c - m, P[3][1], P[3][0]), 0, GREY);
      });
    }
  }
}
// A carved railing along points [s, d], with posts and their knobs
const WORN = [0.56, 0.45, 0.38]; // railings darkened by weather
function rail(f, pts, y, h = 0.85, { gap = 1.75, tint = WORN, lit = 0.12, ends = true } = {}) {
  for (let k = 0; k < pts.length - 1; k++) {
    const [a, b] = [pts[k], pts[k + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), g = sub(f, a[0], a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0])), n = Math.max(1, Math.round(l / (FINE ? gap : gap * 1.6)));
    J.when = RAILING;
    J.quad(g(0, y, 0), g(l, y, 0), g(l, y + h, 0), g(0, y + h, 0), 0, tint, { uvs: [[0, 99], [l, 99], [l, 1], [0, 1]].map((q) => [q[0] / 256, q[1] / 256]), lit });
    slab(COAT, g, 0, l, y + h - 0.09, y + h, -0.07, 0.07, FINE ? 'fbt' : 't', tone('#CDBFA8').map((v, i) => v * tint[i]), lit);
    for (let q = ends || k ? 0 : 1; q <= (k === pts.length - 2 && ends ? n : n - 1); q++) {
      const s = l * q / n;
      slab(COAT, g, s - 0.09, s + 0.09, y, y + h + 0.06, -0.09, 0.09, 'flrbt', tone('#C9BAA2').map((v, i) => v * tint[i]), lit);
      if (FINE) plain(COAT, () => lathe(S, g, [[y + h + 0.06, 0.05, 0.05], [y + h + 0.14, 0.085, 0.085], [y + h + 0.26, 0.01, 0.01]], 5, Array(2).fill(tone('#D5C8B2').map((v, i) => v * tint[i])), { s }), lit);
    }
  }
}

// The low stepped walls beside a flight of steps, at s, going down from y1 at d to y0 at d + run
function cheek(kind, f, s, d, run, y0, y1, n = 3) {
  for (let k = 0; k < n; k++) { const top = y1 - (y1 - y0) * k / n + 0.52; slab(kind, f, s - 0.15, s + 0.15, y0, top, d + run * k / n, d + run * (k + 1) / n, 'flr'); slab(TERRACE, f, s - 0.19, s + 0.19, top, top + 0.07, d + run * k / n, d + run * (k + 1) / n + 0.04, 'flrt'); }
}

/* ---------- domes ---------- */
// A ribbed marble dome with petals round its foot, an opened flower on top and a golden spike
function ribbed(f, s, d, y, r, { ribs = 16, tall = 1.02, petals = true, spike = 0.95, steps = FINE ? 4 : 2, kind = WHITEDOME } = {}) {
  const rings = [[0, 0.94], [0.14, 1.01], [0.32, 1.02], [0.5, 0.95], [0.67, 0.8], [0.82, 0.58], [0.93, 0.33], [1, 0.14]].filter((_, k) => FINE || k % 2 === 1 || k === 0), n = ribs * steps, H = r * 2 * tall * 0.62;
  const at = (k, [h, w]) => { const a = k / n * Math.PI * 2, lobe = 0.915 + 0.085 * Math.abs(Math.sin(ribs * a / 2)) ** 0.7, q = r * w * (1 - (1 - lobe) * Math.min(1, w * 1.4)); return f(s + Math.cos(a) * q, y + h * H, d - Math.sin(a) * q); };
  plain(kind, () => {
    for (let k = 0; k < n; k++) for (let j = 0; j < rings.length - 1; j++) {
      const c = f(s, y + H * 0.25, d), P = [at(k + 1, rings[j]), at(k, rings[j]), at(k, rings[j + 1]), at(k + 1, rings[j + 1])];
      const valley = (q) => (Math.abs(Math.sin(ribs * (q / n) * Math.PI)) < 0.01 ? 0.62 : 1); // darker between the ribs
      const e1 = P[1].map((v, i) => v - P[0][i]), e2 = P[3].map((v, i) => v - P[0][i]), m = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...m) || 1, way = m[0] * (P[0][0] - c[0]) + m[1] * (P[0][1] - c[1]) + m[2] * (P[0][2] - c[2]) < 0 ? -1 : 1, flat = m.map((v) => v / l * way);
      const normals = P.map((p) => { const o = [p[0] - c[0], p[1] - c[1], p[2] - c[2]], q = Math.hypot(...o) || 1, z = o.map((v, i) => v / q * 0.55 + flat[i] * 0.45), w = Math.hypot(...z); return z.map((v) => v / w); });
      const o = S.c.length;
      S.quad(...P, 0, GREY, { normals });
      [k + 1, k, k, k + 1].forEach((q, i) => { for (let e = 0; e < 3; e++) S.c[o + i * 4 + e] *= valley(q); });
    }
  });
  if (petals) {
    const N = FINE ? ribs * 2 : ribs, w = Math.PI * r / N;
    plain(kind, () => { for (let k = 0; k < N; k++) { const a = k / N * Math.PI * 2, g = sub(f, s + Math.cos(a) * r * 0.99, d - Math.sin(a) * r * 0.99, Math.PI / 2 + a); S.quad(g(-w, y + 0.02 * r, 0.03), g(w, y + 0.02 * r, 0.03), g(w * 0.7, y + 0.2 * r, 0.075 * r), g(-w * 0.7, y + 0.2 * r, 0.075 * r), 0, GREY, { low: 0.75 }); S.quad(g(-w * 0.7, y + 0.2 * r, 0.075 * r), g(w * 0.7, y + 0.2 * r, 0.075 * r), g(0, y + 0.33 * r, 0.05 * r), g(0, y + 0.33 * r, 0.05 * r), 0, GREY); } });
  }
  const t = y + H, q = r * 0.4;
  plain(kind, () => lathe(S, f, [[t - 0.08 * r, q * 1.25, q * 1.25], [t + 0.02 * r, q * 1.05, q * 1.05], [t + 0.1 * r, q * 0.45, q * 0.45], [t + 0.16 * r, q * 0.5, q * 0.5], [t + 0.2 * r, q * 0.2, q * 0.2]], FINE ? 12 : 6, Array(4).fill(GREY), { s, d }));
  if (spike) { const b = t + 0.18 * r, e = spike; plain(GOLDEN, () => lathe(S, f, [[b, 0.05 * r, 0.05 * r], [b + 0.12 * e, 0.12 * r, 0.12 * r], [b + 0.26 * e, 0.035 * r, 0.035 * r], [b + 0.38 * e, 0.085 * r, 0.085 * r], [b + 0.5 * e, 0.03 * r, 0.03 * r], [b + 0.6 * e, 0.05 * r, 0.05 * r], [b + 0.7 * e, 0.02 * r, 0.02 * r], [b + e, 0.004, 0.004]].filter((_, k) => FINE || k % 2 === 0 || k === 7), FINE ? 7 : 4, Array(7).fill(GREY), { s, d })); }
  return t;
}
// A small open pavilion: four posts, an eave and a dome
function kiosk(f, s, d, y, half, h, r, { spike = 0.7, arches = true } = {}) {
  const g = sub(f, s, d), w = half * 0.2;
  for (const a of [-1, 1]) for (const b of [-1, 1]) slab(WHITEDOME, g, a * half - w / 2, a * half + w / 2, y, y + h, b * half - w / 2, b * half + w / 2, 'flrb');
  if (arches) for (const [e, l] of Object.values(fronts(g, -half, half, -half, half))) screen(WHITEDOME, e, 0, l, y + h * 0.62, y + h, -w / 2, w / 2, [{ s: l / 2, w: l - w, spring: y + h * 0.62, tip: y + h * 0.93, free: true }], { ends: '' });
  eave(g, -half, half, -half, half, y + h - 0.12, half * 0.62, { drop: 0.16, thick: 0.05, gap: half * 1.3, high: 0.22 });
  slab(WHITEDOME, g, -half * 0.95, half * 0.95, y + h, y + h + r * 0.3, -half * 0.95, half * 0.95, 'flrbt');
  ribbed(g, 0, 0, y + h + r * 0.28, r, { ribs: 12, spike, petals: FINE, steps: FINE ? 3 : 2 });
}
