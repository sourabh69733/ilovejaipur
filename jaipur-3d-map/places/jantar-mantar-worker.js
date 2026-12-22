// Builds Jantar Mantar. Runs in a worker.
// Axes: metres, x east, y up, z south, from the map point MIDDLE on the ground. In this file n is metres north of it, so z = -n.
// The site's outline, the paths, lawns and the place of each instrument are OpenStreetMap's. The Small Sundial and the two
// hanging discs are not mapped: their places are read from photos. Sizes are read from photos too, to about half a metre.
// The angles are not: every sundial's edge points along the axis its instrument is made for, worked out from the latitude,
// so the shadows fall where they should.
/* global CELLS, seed, rnd, between, solid, linear, PALE, IRON, BLACK, GOLD, Kit, frame, PLAIN, box, post, lathe, person, tree */
importScripts('../real/paint.js', '../real/kit.js');

const MIDDLE = [1920, 2195], RAD = Math.PI / 180, LAT = 26.925 * RAD;
const at = (mx, my) => [mx - MIDDLE[0], my - MIDDLE[1]]; // map metres to [x, n]
// Pictures on the stone sheet (tools/3d-tiles/jantar-photos.py), and plain finishes made in the shader from 12 up
const CREAM = 0, WARM = 1, ORANGE = 2, RED = 3, PALEBLOCK = 4, ROUGH = 5, MARBLE = 6, SCALE = 7, DIAL = 8, DOOR = 9, BRONZE = 10, WHITE = 12, GRASS = 13, HEDGE = 14, DARK = 15, PAVING = 16, CEMENT = 17, ENGRAVED = 18;

const S = new Kit(), T = new Kit(), H = new Kit(), C = new Kit(); // stone, coloured parts, parts with holes, people
const blocks = []; // what nobody can walk through: { ring } or { x, n, r }, in [x, n]
const BUFF = [1, 0.93, 0.76]; // warms the pale stone
const ONE = [0.8, 0.8, 0.8]; // tint that leaves a picture as it is

/* ---------- surfaces ---------- */
// A stone face. Its picture is laid in metres: along the wall and down it, or east and south on level faces.
// Which side is the outside matters for shadows. A box or wall in a frame knows it from its corners' order. Other faces say it:
// from: a point behind the face, to: a point in front of it, under: it looks down. Level ones look up if nothing is said.
let mirrored = false; // building in a frame that is a mirror image, where corners run the other way round
const turned = (f) => { const o = f(0, 0, 0), [s, y, d] = [f(1, 0, 0), f(0, 1, 0), f(0, 0, 1)].map((q) => q.map((v, k) => v - o[k])); return (s[1] * y[2] - s[2] * y[1]) * d[0] + (s[2] * y[0] - s[0] * y[2]) * d[1] + (s[0] * y[1] - s[1] * y[0]) * d[2] < 0; };
function face(mat, a, b, c, d, { tint = ONE, low = 1, high = 1, uv, stain = 0, from, to, under, normals } = {}) { // stain: how weathered its top edge is
  S.when = mat;
  const e = [0, 1, 2].map((k) => c[k] - a[k]), g = [0, 1, 2].map((k) => d[k] - b[k]); // the diagonals, so two corners may be the same point
  let n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]];
  const len = Math.hypot(...n);
  if (len < 1e-7) return;
  n = n.map((k) => k / len);
  const mark = from ?? to, m = mark && [0, 1, 2].reduce((t, k) => t + n[k] * ((a[k] + b[k] + c[k] + d[k]) / 4 - mark[k]), 0);
  if (mark ? (from ? m < 0 : m > 0) : Math.abs(n[1]) > 0.3 ? n[1] < 0 !== !!under : mirrored) { [a, b, c, d] = [b, a, d, c]; uv &&= [uv[1], uv[0], uv[3], uv[2]]; normals &&= [normals[1], normals[0], normals[3], normals[2]]; n = n.map((k) => -k); }
  if (!uv) {
    if (Math.abs(n[1]) > 0.75) uv = [a, b, c, d].map((q) => [q[0], q[2]]);
    else { let tx = -n[2], tz = n[0]; const m = Math.hypot(tx, tz); if (tx < -1e-6 || (Math.abs(tx) < 1e-6 && tz < 0)) { tx = -tx; tz = -tz; } uv = [a, b, c, d].map((q) => [(q[0] * tx + q[2] * tz) / m, 24 - q[1]]); }
    uv = uv.map(([p, q]) => [p + 128, q + 100]);
  }
  S.quad(a, b, c, d, 0, tint, { uvs: uv.map(([p, q]) => [p / 256, q / 256]), low, high, normal: n, normals });
  if (stain) for (const k of [2, 3]) S.t[S.t.length - 16 + k * 4 + 3] = (1 - stain) * 65535;
}
// A box of stone in a frame. faces as in kit.js, plus its own picture for the top.
function block(mat, f, s0, s1, y0, y1, d0, d1, { faces = 'flrbt', top = mat, tint, walk = false } = {}) {
  const o = { tint, from: f((s0 + s1) / 2, (y0 + y1) / 2, (d0 + d1) / 2) };
  if (faces.includes('f')) face(mat, f(s0, y0, d1), f(s1, y0, d1), f(s1, y1, d1), f(s0, y1, d1), o);
  if (faces.includes('b')) face(mat, f(s1, y0, d0), f(s0, y0, d0), f(s0, y1, d0), f(s1, y1, d0), o);
  if (faces.includes('l')) face(mat, f(s0, y0, d0), f(s0, y0, d1), f(s0, y1, d1), f(s0, y1, d0), o);
  if (faces.includes('r')) face(mat, f(s1, y0, d1), f(s1, y0, d0), f(s1, y1, d0), f(s1, y1, d1), o);
  if (faces.includes('t')) face(top, f(s0, y1, d1), f(s1, y1, d1), f(s1, y1, d0), f(s0, y1, d0), o);
  if (faces.includes('u')) face(mat, f(s0, y0, d0), f(s1, y0, d0), f(s1, y0, d1), f(s0, y0, d1), { ...o, low: 0.6, high: 0.6 });
  if (!walk && y0 < 1.5) footprint(f, s0, s1, d0, d1);
}
const footprint = (f, s0, s1, d0, d1) => blocks.push({ ring: [[s0, d0], [s1, d0], [s1, d1], [s0, d1]].map(([s, d]) => { const [x, , z] = f(s, 0, d); return [x, -z]; }) });
// An upright round pillar
function pillar(mat, f, s, d, y0, y1, r0, r1, n = 16, { cap = true, tint } = {}) {
  for (let k = 0; k < n; k++) {
    const o = f(0, 0, 0), q = (j, r, y) => { const t = j / n * Math.PI * 2; return f(s + Math.cos(t) * r, y, d - Math.sin(t) * r); }, m = (j) => { const t = j / n * Math.PI * 2; return f(Math.cos(t), 0, -Math.sin(t)).map((v, i) => v - o[i]); }, a = (k + 1) / n * Math.PI * 2 * r0, b = k / n * Math.PI * 2 * r0;
    face(mat, q(k + 1, r0, y0), q(k, r0, y0), q(k, r1, y1), q(k + 1, r1, y1), { tint, normals: [m(k + 1), m(k), m(k), m(k + 1)], from: f(s, (y0 + y1) / 2, d), uv: [[a + 9, 24 - y0], [b + 9, 24 - y0], [b + 9, 24 - y1], [a + 9, 24 - y1]] });
    if (cap) face(mat, f(s, y1, d), q(k, r1, y1), q(k + 1, r1, y1), f(s, y1, d), { tint });
  }
  if (y0 < 1.5) { const [x, , z] = f(s, 0, d); blocks.push({ x, n: -z, r: r0 }); }
}

// The pointed arch of the site's openings: its height at t, from -1 at one side to 1 at the other
const arch = (o, t) => o.y + o.h - 0.44 * o.w * (0.22 * Math.abs(t) + 0.78 * (1 - Math.sqrt(Math.max(0, 1 - t * t))));
// An upright wall with a sloping or level top and arched openings. s runs right along its front, d out of it.
// opens: { s: middle, y, w, h, deep }: right through the wall, or a niche as deep as said, white inside.
function wall(mat, f, s0, s1, bottom, top, d0, d1, opens = [], { back = true, ends = 'lr', cap = mat, breaks = [], trim = 0, tint, niche = WHITE } = {}) {
  const T0 = typeof top === 'function' ? top : () => top, cuts = new Set([s0, s1, ...breaks]), steps = 8;
  mirrored = turned(f);
  for (const o of opens) for (let k = 0; k <= steps; k++) cuts.add(o.s - o.w / 2 * Math.cos(k / steps * Math.PI));
  const list = [...cuts].filter((s) => s >= s0 - 1e-6 && s <= s1 + 1e-6).sort((a, b) => a - b).filter((s, k, l) => !k || s - l[k - 1] > 1e-4);
  const side = (d, all) => {
    for (let k = 0; k < list.length - 1; k++) {
      const a = list[k], b = list[k + 1], m = (a + b) / 2;
      let ya = bottom, yb = bottom;
      const quad = (p, q, u, v, stain) => { if (d === d0) face(mat, f(b, q, d), f(a, p, d), f(a, v, d), f(b, u, d), { tint, stain }); else face(mat, f(a, p, d), f(b, q, d), f(b, u, d), f(a, v, d), { tint, stain }); };
      const piece = (ta, tb, last) => {
        if (ta - ya <= 1e-3 && tb - yb <= 1e-3) return;
        ta = Math.max(ya, ta); tb = Math.max(yb, tb);
        const band = last ? Math.min(3.2, (T0(m) - bottom) * 0.35) : 0; // the last metres under the top are weathered
        const ma = Math.max(ya, ta - band), mb = Math.max(yb, tb - band);
        if (ma > ya + 1e-3 || mb > yb + 1e-3) quad(ya, yb, mb, ma, 0);
        if (last) quad(ma, mb, tb, ta, 1);
      };
      for (const o of opens.filter((q) => (all || !q.deep) && Math.abs(m - q.s) < q.w / 2).sort((p, q) => p.y - q.y)) {
        piece(o.y, o.y);
        ya = arch(o, (a - o.s) / o.w * 2); yb = arch(o, (b - o.s) / o.w * 2);
      }
      piece(T0(a), T0(b), true);
    }
  };
  side(d1, true);
  if (back) side(d0, false);
  for (let k = 0; k < list.length - 1; k++) { const a = list[k], b = list[k + 1]; if (cap !== null) face(cap, f(a, T0(a), d1), f(b, T0(b), d1), f(b, T0(b), d0), f(a, T0(a), d0), { tint, from: f(T0(a) > T0(b) ? a - 1 : b + 1, Math.min(T0(a), T0(b)) - 1, (d0 + d1) / 2) }); }
  if (ends.includes('l')) face(mat, f(s0, bottom, d0), f(s0, bottom, d1), f(s0, T0(s0), d1), f(s0, T0(s0), d0), { tint });
  if (ends.includes('r')) face(mat, f(s1, bottom, d1), f(s1, bottom, d0), f(s1, T0(s1), d0), f(s1, T0(s1), d1), { tint });
  for (const o of opens) {
    const l = o.s - o.w / 2, r = o.s + o.w / 2, di = o.deep ? d1 - o.deep : d0, spring = arch(o, 1), shade = { tint, low: 0.86, high: 0.8 };
    if (o.y > bottom + 0.01 || o.deep) face(mat, f(l, o.y, d1), f(r, o.y, d1), f(r, o.y, di), f(l, o.y, di), { tint });
    face(mat, f(l, o.y, d1), f(l, o.y, di), f(l, spring, di), f(l, spring, d1), shade);
    face(mat, f(r, o.y, di), f(r, o.y, d1), f(r, spring, d1), f(r, spring, di), shade);
    for (let k = 0; k < steps; k++) {
      const ta = -Math.cos(k / steps * Math.PI), tb = -Math.cos((k + 1) / steps * Math.PI), a = o.s + ta * o.w / 2, b = o.s + tb * o.w / 2, ya = arch(o, ta), yb = arch(o, tb);
      face(mat, f(b, yb, d1), f(a, ya, d1), f(a, ya, di), f(b, yb, di), { tint, low: 0.75, high: 0.75, to: f(o.s, o.y, (d1 + di) / 2) });
      if (o.deep) face(o.back ?? niche, f(a, o.y, di), f(b, o.y, di), f(b, yb, di), f(a, ya, di), { tint: o.back ? ONE : [0.62, 0.61, 0.6], low: 0.95, high: 0.85 });
      if (trim) { // a band of pale stone round the opening
        const g = (t, y) => { const e = t * 1; return [o.s + (o.w / 2 + trim) * e, y + trim * (1 - Math.abs(e) * 0.25)]; }, [oa, pa] = g(ta, ya), [ob, pb] = g(tb, yb);
        for (const [dd, on] of [[d1 + 0.03, true], [d0 - 0.03, !o.deep]]) if (on) face(PALEBLOCK, f(a, ya, dd), f(b, yb, dd), f(ob, pb, dd), f(oa, pa, dd), { from: f(a, ya, dd * 0.9) });
      }
    }
    if (trim) for (const [dd, on] of [[d1 + 0.03, true], [d0 - 0.03, !o.deep]]) if (on) for (const [p, q] of [[l - trim, l], [r, r + trim]]) face(PALEBLOCK, f(p, o.y, dd), f(q, o.y, dd), f(q, spring + (q === l ? 0 : trim * 0.75), dd), f(p, spring + (p === r ? 0 : trim * 0.75), dd), { from: f(p, o.y, dd * 0.9) });
  }
  mirrored = false;
}

const PITS = []; // where the ground is left out, for the bowls and the sunken court: [x0, n0, x1, n1]

/* ---------- sundials ---------- */
// A frame whose s runs along compass angle az (0 north, clockwise) and d to the right of it
const towards = (x, n, az = 0) => { const s = Math.sin(az), c = Math.cos(az); return (a, y, d) => [x + s * a + c * d, y, -(n + c * a - s * d)]; };

// One quarter circle beside a sundial's edge. side: 1 right, -1 left. The edge passes at height hc above s = sc, out to half,
// and rises at angle alt. The arc is square to the edge, so the shadow moves along it by equal steps.
function quarter(f, side, { sc, hc, half, alt, R, wide, body, steps = 24, lip = 0.3, foot = 0, marble = SCALE }) {
  const ca = Math.cos(alt), sa = Math.sin(alt);
  const p = (k, a, r = R) => { const t = k / steps * Math.PI / 2; return f(sc + r * Math.sin(t) * sa + a * ca, hc - r * Math.sin(t) * ca + a * sa, side * (half + r * Math.cos(t))); };
  const low = (q) => [q[0], foot, q[2]], len = Math.PI / 2 * R, w = wide / 2;
  for (let k = 0; k < steps; k++) {
    const u0 = k / steps * len, u1 = (k + 1) / steps * len, uv = marble === SCALE ? [[u0, 0], [u1, 0], [u1, 1], [u0, 1]].map(([u, v]) => [u / R * 2.4, v * 0.999]) : undefined;
    const A = p(k, -w), B = p(k + 1, -w), Cc = p(k + 1, w), D = p(k, w);
    face(marble, A, B, Cc, D, { uv, tint: [0.86, 0.86, 0.86], to: f(sc, hc, side * half) });
    const t0 = k / steps * Math.PI / 2, t1 = (k + 1) / steps * Math.PI / 2, ds = (Math.sin(t1) - Math.sin(t0)) * sa * R, dd = (Math.cos(t1) - Math.cos(t0)) * R, l = Math.hypot(ds, dd), O = f(0, 0, 0), Q = f(-dd / l, 0, side * ds / l); // square to the arc's run, seen from above
    for (const [a, b, e] of [[A, B, -1], [Cc, D, 1]]) {
      const from = [0, 1, 2].map((i) => (a[i] + b[i]) / 2 - e * (Q[i] - O[i]));
      const drop = (q) => [q[0], Math.max(foot, q[1] - lip), q[2]], al = drop(a), bl = drop(b);
      face(MARBLE, al, bl, b, a, { low: 0.85, high: 0.95, from });
      if (al[1] > foot + 0.02 || bl[1] > foot + 0.02) face(body, low(a), low(b), bl, al, { low: 0.92, high: 0.92, from });
    }
  }
  const ends = [p(0, -w), p(0, w), p(steps, w), p(steps, -w)];
  face(body, low(ends[0]), low(ends[1]), ends[1], ends[0], { from: low(p(1, 0)) }); // the outer end
  blocks.push({ ring: ends.map((q) => [q[0], -q[2]]) });
  return p;
}

/* ---------- the Great Sundial, Vrihat Samrat Yantra ---------- */
const SLOPE = Math.tan(LAT);
// Its proportions are solved from three photos at once (three cameras and the building, 4 pixels off on average), scaled by the
// arcs' known radius of 15.15 m. Its foot and the arcs' feet stand in a sunken court.
const COURT = -4.6;
function greatSundial() {
  const [x, south] = at(1961.4, 2151.7), LONG = 40.8, half = 1.5, f = towards(x, south); // s: metres north from where its edge leaves the ground
  const west = (s, y, d) => f(LONG - s, y, -d), top = (s) => (LONG - s) * SLOPE; // seen from the west, s from the north end
  const holes = [[8.2, -3.9, 3.6], [8.2, 0.85, 3.8], [8.2, 5.55, 3.75], [8.2, 10.1, 3.8], [13.2, -3.9, 3.6], [13.2, 0.85, 3.8], [13.2, 5.55, 3.75], [13.2, 10.2, 1.95], [17.2, 7.1, 2.2], [22.4, -3.9, 3.4], [22.4, 0.65, 3.95], [22.4, 5.4, 2.2], [27.9, -3.9, 3.2], [27.9, 0.6, 3.9], [33.6, -3.4, 2.6]].map(([s, y, h]) => ({ s, y, h, w: s > 33 ? 2.6 : s < 20 ? 2.3 : 2 }));
  wall(CREAM, west, 0, LONG - 0.64, COURT, top, -half, half, holes, { cap: null, ends: 'lr', breaks: [5, 30, 36] });
  // Marble along both edges, and the stairs sunk between them
  for (const e of [-1, 1]) {
    const a = e * half, b = e * (half - 0.42), y = (s) => s * SLOPE;
    for (let k = 0; k < 10; k++) {
      const s = 0.64 + k * (LONG - 0.64) / 10, t = s + (LONG - 0.64) / 10;
      face(MARBLE, f(s, y(s) + 0.05, a * 1.012), f(t, y(t) + 0.05, a * 1.012), f(t, y(t) + 0.05, b), f(s, y(s) + 0.05, b), { tint: [0.86, 0.86, 0.85] });
      face(MARBLE, f(s, y(s) - 0.25, a * 1.012), f(t, y(t) - 0.25, a * 1.012), f(t, y(t) + 0.05, a * 1.012), f(s, y(s) + 0.05, a * 1.012), { tint: [0.84, 0.84, 0.83], from: f(s + 2, y(s + 2), 0) });
      face(CREAM, f(s, y(s) - 0.6, b), f(t, y(t) - 0.6, b), f(t, y(t) + 0.05, b), f(s, y(s) + 0.05, b), { low: 0.8, high: 0.9, to: f(s + 2, y(s + 2), 0) });
    }
    face(MARBLE, f(0.64, -0.5, a * 1.012), f(0.64, -0.5, b), f(0.64, 0.375, b), f(0.64, 0.375, a * 1.012), { tint: [0.84, 0.84, 0.83], from: f(3, 0, 0) });
  }
  const rise = 0.2, run = rise / SLOPE;
  for (let k = 15; (k + 1) * run < LONG; k++) {
    const s = k * run, y = k * rise - 0.42, w = half - 0.42;
    face(CREAM, f(s, y, w), f(s, y, -w), f(s, y + rise, -w), f(s, y + rise, w), { low: 0.7, high: 0.78, tint: [0.72, 0.7, 0.66], to: f(s - 5, y, 0) });
    face(CREAM, f(s, y + rise, w), f(s, y + rise, -w), f(s + run, y + rise, -w), f(s + run, y + rise, w), { tint: [0.72, 0.7, 0.66] });
  }
  // The door at its foot, in a small sunken yard
  const front = (s, y, d) => f(1.45 - d, y, s), W = half - 0.44, WELL = -0.45; // seen from the south, d towards you
  wall(CREAM, front, -W, W, WELL, 3.05, -5, 0, [], { back: false });
  for (const [a, b, c, d, m, o] of [[-0.8, 0.8, WELL, 2.32, WARM, 0.03], [-0.65, 0.65, WELL, 2.1, DOOR, 0.05]]) face(m, front(a, c, o), front(b, c, o), front(b, d, o), front(a, d, o), m === DOOR ? { to: front(0, 2, 9), uv: [[0, 1], [1, 1], [1, 0], [0, 0]] } : { low: 0.9, to: front(0, 2, 9) });
  // The pavilion on top
  const k = towards(x, south + LONG - 1.5), K0 = LONG * SLOPE - 0.86, OK = solid('#E3C68C');
  block(CREAM, k, -1.45, 1.5, K0 - 0.6, K0, -1.7, 1.7, { faces: 'flrbtu' });
  for (const s of [-1.1, 1.1]) for (const d of [-1.15, 1.15]) { post(T, k, s, d, K0, K0 + 2.1, 0.16, 0.13, 8, OK, { cap: false }); post(T, k, s, d, K0 + 1.85, K0 + 2.1, 0.13, 0.26, 8, OK, { cap: false }); }
  box(T, k, -1.35, 1.35, K0 + 2.1, K0 + 2.35, -1.4, 1.4, OK, { faces: 'flrbtu' });
  const EAVE = solid('#D9B97F');
  for (const [a, b, c, d] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { const q = (i, j, r, y) => k(i * r, y, j * (r + 0.05)); T.quad(q(a, b, 2.05, K0 + 1.95), q(c, d, 2.05, K0 + 1.95), q(c, d, 1.3, K0 + 2.42), q(a, b, 1.3, K0 + 2.42), PLAIN, EAVE); T.quad(q(c, d, 2.05, K0 + 1.93), q(a, b, 2.05, K0 + 1.93), q(a, b, 1.3, K0 + 2.36), q(c, d, 1.3, K0 + 2.36), PLAIN, EAVE, { low: 0.5, high: 0.5 }); }
  box(T, k, -1.15, 1.15, K0 + 2.42, K0 + 2.8, -1.2, 1.2, PALE, { faces: 'flrbt' });
  lathe(T, k, [[K0 + 2.8, 1.2, 1.25], [K0 + 3.05, 1.18, 1.22], [K0 + 3.3, 1.0, 1.05], [K0 + 3.5, 0.62, 0.72], [K0 + 3.6, 0.1, 0.35]], 16, [solid('#B06A55'), solid('#B06A55'), solid('#B06A55'), solid('#A8614D')]);
  for (const d of [-0.3, 0.3]) lathe(T, k, [[K0 + 3.5, 0.1, 0.1], [K0 + 3.75, 0.13, 0.13], [K0 + 3.95, 0.05, 0.05], [K0 + 4.3, 0.01, 0.01]], 6, [BLACK, BLACK, BLACK], { d });

  // The two quarter circles, 15 m in radius, and the stair towers behind them
  const sc = 19.25, hc = sc * SLOPE + 0.05; // the marble edge, which throws the shadow, is 5 cm above the wall
  for (const side of [-1, 1]) {
    const p = quarter(f, side, { sc, hc, half, alt: LAT, R: 15.15, wide: 2.8, body: CREAM, steps: 40, lip: 0.35, foot: COURT });
    // Doors and slits in the wall below the arc, on the south side, placed from photo 10
    for (const [q, y, w, h] of [[5.8, COURT + 0.05, 1.9, 3.27], [15.1, COURT + 0.05, 2, 2.45], [6.1, -0.3, 0.6, 2.97], [6.1, 3, 0.5, 1.37]]) {
      const a = p(q - 0.6, -1.4), b = p(q + 0.6, -1.4), m = p(q, -1.4), l = Math.hypot(b[0] - a[0], b[2] - a[2]), t = [(b[0] - a[0]) / l, (b[2] - a[2]) / l], mid = f(0, 0, 0), e = t[1] * (mid[0] - m[0]) - t[0] * (mid[2] - m[2]) > 0 ? 1 : -1, out = [t[1] * e, -t[0] * e]; // out: towards the foot of the edge
      const g = (s, yy, d) => [m[0] + t[0] * s + out[0] * d, yy, m[2] + t[1] * s + out[1] * d], hole = { s: 0, y, w, h };
      for (let j = 0; j < 8; j++) { const ta = -Math.cos(j / 8 * Math.PI), tb = -Math.cos((j + 1) / 8 * Math.PI); face(WARM, g(ta * w / 2, y, 0.2), g(tb * w / 2, y, 0.2), g(tb * w / 2, arch(hole, tb), 0.2), g(ta * w / 2, arch(hole, ta), 0.2), { tint: [0.5, 0.43, 0.36], low: 0.8, high: 0.9, to: g(0, y, 9) }); }
    }
    const N = 28.9, tower = (s, y, d) => f(N - s, y, side * (half + 15.15 + d)); // s from the tower's north end southwards, d outwards
    block(CREAM, tower, 0, 0.95, 0, 9.55, -0.2, 3.1); // the pier at its north end
    wall(CREAM, tower, 0.95, 13.6, 0, (s) => (s <= 8.1 ? 7.6 : s <= 12.3 ? 8.98 : 4.5), 0, 1.65, [], { breaks: [8.1, 8.101, 12.3, 12.301] });
    wall(CREAM, tower, 0.95, 9.7, 7.6, (s) => (s < 7.3 ? 8.9 : s < 7.9 ? 8.9 + (s - 7.3) * 1.6 : 9.86 - (s - 7.9) * 0.9), 0, 1.2, [], { breaks: [7.3, 7.9] });
    const stair = (s) => (s < 2.2 ? 0.55 : s < 8.8 ? 0.55 + (s - 2.2) * 1.277 : s < 12.3 ? 8.98 : 4.5);
    wall(CREAM, tower, 1.9, 13.6, 0, stair, 2.75, 3.1, [{ s: 6.3, y: 0.1, w: 2.1, h: 2.85, deep: 0.34 }, { s: 10.4, y: 0.1, w: 1.95, h: 2.85, deep: 0.34 }, { s: 10.4, y: 3.5, w: 1.95, h: 3.6, deep: 0.34 }], { breaks: [2.2, 8.8, 12.3, 12.301] });
    for (let j = 0; j < 30; j++) { const s = 1.9 + j * 0.205, y = (j + 1) * 0.253; face(CREAM, tower(s, y - 0.253, 1.65), tower(s, y - 0.253, 2.75), tower(s, y, 2.75), tower(s, y, 1.65), { low: 0.6, high: 0.65, to: tower(s - 5, y, 2.2) }); face(CREAM, tower(s, y, 1.65), tower(s, y, 2.75), tower(s + 0.205, y, 2.75), tower(s + 0.205, y, 1.65), { low: 0.85, high: 0.85 }); }
    block(CREAM, tower, 8, 12.3, 7.3, 7.6, 1.65, 2.75, { faces: 't' });
    face(CREAM, tower(13.6, 0, 1.65), tower(13.6, 0, 2.75), tower(13.6, 4.5, 2.75), tower(13.6, 4.5, 1.65), { from: tower(9, 2, 2) }); face(CREAM, tower(12.3, 4.5, 1.65), tower(12.3, 4.5, 2.75), tower(13.6, 4.5, 2.75), tower(13.6, 4.5, 1.65)); block(CREAM, tower, 12.1, 12.3, 4.5, 8.98, 1.65, 2.75, { faces: 'lrt' });
    footprint(tower, 0, 13.6, -0.2, 3.2);
    // The wide stair into the court beside the arc, its stepped wall, and the low round steps at the arc's foot
    const g = (s, y, d) => f(s, y, side * d), n = 23;
    for (let j = 0; j < n; j++) { const d = 12.4 - j * 0.3, y = -(j + 1) * 4.6 / (n + 1); face(ROUGH, g(28.6, y, d), g(32.6, y, d), g(32.6, y, d - 0.3), g(28.6, y, d - 0.3)); face(ROUGH, g(28.6, y - 0.2, d - 0.3), g(32.6, y - 0.2, d - 0.3), g(32.6, y, d - 0.3), g(28.6, y, d - 0.3), { low: 0.7, high: 0.75, to: g(30, y, 0) }); }
    for (let j = 0; j < 6; j++) block(CREAM, g, 28.1, 28.6, COURT, -0.05 - j * 0.72, 12.4 - (j + 1) * 1.15, 12.4 - j * 1.15, { faces: 'flrbt', walk: true });
    for (let j = 0; j < 4; j++) { pillar(ROUGH, g, 27, 2.4, COURT + j * 0.2, COURT + (j + 1) * 0.2, 3 - j * 0.4, 3 - j * 0.4, 14); blocks.pop(); }
  }
  // The court: its floor, its sides and the low wall round it. South part wide, north part narrow.
  const A = 12.4, B = 5.2, WIDE = 16.4, S0 = 2.2, SW = 23.9, S1 = 32.6, S2 = LONG; // as wide as the arcs south of them, narrower north of them
  PITS.push([x - WIDE, south + S0, x + WIDE, south + SW], [x - A, south + SW, x + A, south + S1], [x - B, south + S1, x + B, south + S2], [x - 2.9, south + 0.2, x + 2.9, south + S0]);
  face(PAVING, f(S0, COURT, -WIDE), f(S0, COURT, WIDE), f(SW, COURT, WIDE), f(SW, COURT, -WIDE)); face(PAVING, f(SW, COURT, -A), f(SW, COURT, A), f(S1, COURT, A), f(S1, COURT, -A)); face(PAVING, f(S1, COURT, -B), f(S1, COURT, B), f(S2, COURT, B), f(S2, COURT, -B)); face(PAVING, f(0.2, WELL, -2.9), f(0.2, WELL, 2.9), f(S0, WELL, 2.9), f(S0, WELL, -2.9));
  const heart = f(17, -2, 0), edge = (s0, d0, s1, d1, low = COURT) => { // one side of the court, seen from inside, and its parapet
    const l = Math.hypot(s1 - s0, d1 - d0), out = [(d1 - d0) / l, -(s1 - s0) / l], mid = [(s0 + s1) / 2, (d0 + d1) / 2], sg = (mid[0] - 17) * out[0] + mid[1] * out[1] > 0 ? 1 : -1, o = [out[0] * sg * 0.4, out[1] * sg * 0.4], P = 0.42;
    face(CREAM, f(s0, low, d0), f(s1, low, d1), f(s1, P, d1), f(s0, P, d0), { to: heart, stain: 0.8 });
    face(CREAM, f(s0 + o[0], 0, d0 + o[1]), f(s1 + o[0], 0, d1 + o[1]), f(s1 + o[0], P, d1 + o[1]), f(s0 + o[0], P, d0 + o[1]), { from: heart });
    face(CREAM, f(s0, P, d0), f(s1, P, d1), f(s1 + o[0], P, d1 + o[1]), f(s0 + o[0], P, d0 + o[1]));
    for (const [a, b] of [[s0, d0], [s1, d1]]) face(CREAM, f(a, 0, b), f(a + o[0], 0, b + o[1]), f(a + o[0], P, b + o[1]), f(a, P, b), { from: f(mid[0], 0, mid[1]) });
  };
  for (const e of [-1, 1]) {
    edge(S0, e * 2.9, S0, e * (WIDE + 0.4)); edge(S0, e * WIDE, 18.4, e * WIDE); edge(26.6, e * A, 28.1, e * A); edge(S1, e * (A + 0.4), S1, e * B); edge(S1 - 0.4, e * B, S2, e * B); edge(S2, e * (B + 0.4), S2, e * half);
    face(CREAM, f(SW, COURT, e * A), f(26.6, COURT, e * A), f(26.6, 0.04, e * A), f(SW, 0.04, e * A), { to: heart });
    for (let k = 0; k < 12; k++) { // the ground behind the arc's wall
      const q = (j) => { const c = j * 3.75 * RAD; return [Math.min(SW, sc + 15.15 * Math.sin(c) * Math.sin(LAT)), Math.max(A, half + 15.15 * Math.cos(c))]; }, [s, d] = q(k), [t, g] = q(k + 1);
      face(PAVING, f(s, 0.01, e * d), f(t, 0.01, e * g), f(SW, 0.01, e * g), f(SW, 0.01, e * d));
    } face(CREAM, f(S0, COURT, e * half), f(S0, COURT, e * 2.9), f(S0, 0.42, e * 2.9), f(S0, 0.42, e * half), { to: heart });
    face(CREAM, f(S0 - 0.02, WELL, e * W), f(S0 - 0.02, WELL, e * 2.9), f(S0 - 0.02, 0.42, e * 2.9), f(S0 - 0.02, 0.42, e * W), { from: heart }); face(RED, f(0.2, WELL, e * 2.9), f(S0, WELL, e * 2.9), f(S0, 0.04, e * 2.9), f(0.2, 0.04, e * 2.9), { to: f(1, 0, 0) });
    fence([[x + e * (B + 0.75), south + S1 + 0.8], [x + e * (B + 0.75), south + S2 - 0.2]]);
  }
  face(RED, f(0.2, WELL, -2.9), f(0.2, WELL, 2.9), f(0.2, 0.04, 2.9), f(0.2, 0.04, -2.9), { to: f(1, 0, 0) });
  footprint(f, -0.2, S1 + 0.4, -A - 0.4, A + 0.4); footprint(f, S0 - 0.4, SW - 4, -WIDE - 0.4, WIDE + 0.4); footprint(f, S1, S2 + 0.4, -B - 0.4, B + 0.4);
  // Railing round the door
  fence([[x - 3.2, south + 1.8], [x - 3.2, south - 0.1], [x + 3.2, south - 0.1], [x + 3.2, south + 1.8]]);
}

/* ---------- the Small Sundial, Laghu Samrat Yantra ---------- */
function smallSundial() {
  const [x, n] = at(1883, 2212.2), f = towards(x, n), up = 10.6, H0 = up * SLOPE, back = 5.5, half = 0.85;
  const west = (s, y, d) => f(up + back - s, y, -d), top = (s) => (s < back - 0.2 ? H0 - 0.75 - (back - s) * (H0 - 0.75) / back : Math.min(up, up + back - s) * SLOPE);
  wall(RED, west, 0.12, up + back, 0, top, -half, half, [{ s: 4.2, y: 0.02, w: 1.15, h: 2.45 }, { s: 8.5, y: 0.02, w: 1.15, h: 2.45 }], { cap: null, ends: '', breaks: [back - 0.201, back - 0.2, back, 12], trim: 0.24 });
  footprint(west, 0, 3.5, -half, half); footprint(west, 4.9, 7.8, -half, half); footprint(west, 9.2, up + back, -half, half);
  for (const e of [-1, 1]) {
    const a = e * (half + 0.03), b = e * (half - 0.26);
    const strip = (s, t, y, z) => { face(MARBLE, f(s, y, a), f(t, z, a), f(t, z, b), f(s, y, b), { tint: [0.86, 0.86, 0.86] }); face(MARBLE, f(s, y - 0.24, a), f(t, z - 0.24, a), f(t, z, a), f(s, y, a), { tint: [0.84, 0.84, 0.84], from: f(s, y, 0) }); face(MARBLE, f(s, y - 0.4, b), f(t, z - 0.4, b), f(t, z, b), f(s, y, b), { low: 0.8, high: 0.85, to: f(s, y, 0) }); };
    strip(0, 5, 0.03, 5 * SLOPE + 0.03); strip(5, up, 5 * SLOPE + 0.03, H0 + 0.03);
    strip(up, up + 0.2, H0 + 0.03, H0 + 0.03);
    face(MARBLE, f(up + 0.2, H0 - 0.8, b), f(up + 0.2, H0 - 0.8, a), f(up + 0.2, H0 + 0.03, a), f(up + 0.2, H0 + 0.03, b), { from: f(0, H0, 0) });
    strip(up + 0.2, up + back, H0 - 0.7, 0.05);
  }
  for (let k = 0; k * 0.2 / SLOPE < up; k++) { const s = k * 0.2 / SLOPE, y = k * 0.2, w = half - 0.26, r = 0.2 / SLOPE; face(ROUGH, f(s, y - 0.2, w), f(s, y - 0.2, -w), f(s, y, -w), f(s, y, w), { low: 0.7, high: 0.75, to: f(s - 5, y, 0) }); face(ROUGH, f(s, y, w), f(s, y, -w), f(s + r, y, -w), f(s + r, y, w)); }
  face(RED, f(up + 0.2, H0 - 0.8, 0.6), f(up + 0.2, H0 - 0.8, -0.6), f(up + 0.2, H0 - 0.05, -0.6), f(up + 0.2, H0 - 0.05, 0.6), { from: f(0, 0, 0) }); face(ROUGH, f(up, H0 - 0.05, 0.6), f(up, H0 - 0.05, -0.6), f(up + 0.2, H0 - 0.05, -0.6), f(up + 0.2, H0 - 0.05, 0.6));
  face(RED, f(up + 0.2, H0 - 0.75, 0.6), f(up + 0.2, H0 - 0.75, -0.6), f(up + back, 0, -0.6), f(up + back, 0, 0.6));
  const sc = 6.75, hc = sc * SLOPE;
  for (const side of [-1, 1]) {
    quarter(f, side, { sc, hc: hc + 0.03, half: half + 0.03, alt: LAT, R: 2.95, wide: 0.95, body: RED, steps: 14, lip: 0.14, foot: 0 });
    const g = (s, y, d) => f(sc + s, y, side * (half + d));
    // The blocks round it have pale corners and copings. The way up is of red stone with pale treads.
    const dressed = (s0, s1, h, d0, d1) => {
      block(RED, g, s0, s1, 0, h, d0, d1, { faces: 'flrb' }); block(PALEBLOCK, g, s0 - 0.05, s1 + 0.05, h, h + 0.14, d0 - 0.05, d1 + 0.05, { faces: 'flrbtu', walk: true, tint: BUFF });
      for (const [s, a] of [[s0, 1], [s1, -1]]) for (const [d, b] of [[d0, 1], [d1, -1]]) for (let y = 0, j = 0; y < h - 0.05; y += 0.3, j++) { const l = j % 2 ? 0.34 : 0.22, m = j % 2 ? 0.22 : 0.34; block(PALEBLOCK, g, Math.min(s - a * 0.02, s + a * l), Math.max(s - a * 0.02, s + a * l), y, Math.min(h, y + 0.29), Math.min(d - b * 0.02, d + b * m), Math.max(d - b * 0.02, d + b * m), { faces: 'flrb', walk: true, tint: BUFF }); }
    };
    dressed(-0.9, 1.75, 2.1, 2.97, 3.85); dressed(1.85, 3.2, 1.0, 0.7, 3.85);
    for (let k = 0; k < 7; k++) { const d = 1.0 + k * 0.29, y = 0.98 + k * 0.29; block(RED, g, 1.25, 2.3, 0, y + 0.17, d, 2.97, { faces: 'flrb', walk: true }); block(PALEBLOCK, g, 1.23, 2.33, y + 0.17, y + 0.29, d - 0.05, 2.97, { faces: 'flrbtu', walk: true, tint: BUFF }); }
    wall(RED, (s, y, d) => g(s, y, 4.6 + d), -3.4, -0.4, 0, (s) => 2.1 * (s + 3.4) / 3 + 0.05, -0.8, 0, [{ s: -1.15, y: 0, w: 0.6, h: 1.0, deep: 0.3, back: RED }], { cap: RED });
    footprint(g, -3.4, -0.4, 3.8, 4.6);
  }
}

/* ---------- the twelve zodiac sundials, Rashivalaya Yantra ---------- */
// Each edge points at the ecliptic's pole at the moment its sign comes to the meridian.
const SIGNS = { Aries: [1913.2, 2168.6], Taurus: [1914.7, 2159.0], Gemini: [1921.6, 2155.4], Cancer: [1906.1, 2156.9], Leo: [1889.4, 2164.4], Virgo: [1897.1, 2158.5], Libra: [1898.7, 2169.2], Scorpio: [1898.7, 2176.6], Sagittarius: [1890.6, 2175.3], Capricorn: [1905.7, 2175.7], Aquarius: [1921.5, 2165.5], Pisces: [1913.6, 2177.8] };
const ORDER = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
function aim(sign) {
  const e = 23.44 * RAD, l = ORDER.indexOf(sign) * 30 * RAD, sidereal = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), dec = Math.PI / 2 - e, hour = sidereal - 1.5 * Math.PI;
  const up = Math.asin(Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(hour));
  return { alt: up, az: Math.atan2(-Math.cos(dec) * Math.sin(hour), Math.sin(dec) * Math.cos(LAT) - Math.cos(dec) * Math.sin(LAT) * Math.cos(hour)) };
}
function zodiac() {
  for (const [sign, where] of Object.entries(SIGNS)) {
    const { alt, az } = aim(sign), [x, n] = at(...where), R = 1.45, half = 0.36, hc = 0.85 + R * Math.cos(alt), t = Math.tan(alt), f = towards(x, n, az);
    const s1 = Math.min(2.1, (4.3 - hc) / Math.max(t, 0.001)), s0 = -Math.min(2.3, (hc - 0.85) / Math.max(t, 0.001)), right = (s, y, d) => f(s, y, d);
    const RISE = 0.2, sunk = 0.3, w = half - 0.09;
    wall(WARM, right, s0, s1, 0, (s) => hc + s * t - sunk, -half, half, [{ s: Math.min(0.35, s1 - 0.75), y: 0.02, w: 0.75, h: Math.min(1.75, hc * 0.62) }], { cap: ROUGH });
    footprint(f, s0, s1, -half, half);
    for (const e of [-1, 1]) { // the two edges that throw the shadow, with the stairs between them
      const a = e * half, b = e * w, y0 = hc + s0 * t, y1 = hc + s1 * t;
      face(MARBLE, f(s0, y0, a), f(s1, y1, a), f(s1, y1, b), f(s0, y0, b), { tint: [0.76, 0.74, 0.7] });
      for (const d of [a, b]) face(WARM, f(s0, y0 - sunk, d), f(s1, y1 - sunk, d), f(s1, y1, d), f(s0, y0, d), { [d === a ? 'from' : 'to']: f(0, hc, 0) });
      for (const [s, y] of [[s0, y0], [s1, y1]]) face(WARM, f(s, y - sunk, a), f(s, y - sunk, b), f(s, y, b), f(s, y, a), { from: f(0, y, 0) });
    }
    for (let y = Math.ceil((hc + s0 * t) / RISE) * RISE; y < hc + s1 * t - 0.02 && t > 0.08; y += RISE) { const s = (y - hc) / t, r = Math.min(RISE / t, s1 - s); face(WARM, f(s, y - sunk, w), f(s, y - sunk, -w), f(s, y - 0.08, -w), f(s, y - 0.08, w), { low: 0.8, high: 0.85, to: f(s - 5, y, 0) }); face(ROUGH, f(s, y - 0.08, w), f(s, y - 0.08, -w), f(s + r, y - 0.08, -w), f(s + r, y - 0.08, w)); }
    block(WARM, f, s1, s1 + 0.45, 0, hc + s1 * t, -half, half, { top: ROUGH });
    for (const side of [-1, 1]) {
      quarter(f, side, { sc: 0, hc, half, alt, R, wide: 0.55, body: WARM, steps: 14, lip: 0.08, foot: 0 });
      const g = (s, y, d) => f(s, y, side * (half + d));
      wall(PALEBLOCK, (a, y, d) => g(a + 0.2, y, R + d), -0.42, 0.42, 0, (a) => hc + 0.16 - 0.62 * (0.35 * Math.abs(a) / 0.42 + 0.65 * (Math.abs(a) / 0.42) ** 2.6), 0, 0.24, [], { breaks: [-0.34, -0.22, -0.1, 0, 0.1, 0.22, 0.34], tint: BUFF });
      footprint(g, -0.25, 0.65, R, R + 0.24);
      block(WARM, g, 0.3, 1.9, 0, 0.83, 0.95, 3.1, { faces: 'flrb' }); block(RED, g, 0.27, 1.93, 0.83, 0.95, 0.95, 3.13, { walk: true });
      for (let k = 0; k < 2; k++) block(WARM, g, 0.5, 1.7, 0, 0.32 + k * 0.31, 0.25 + k * 0.35, 0.95, { faces: 'lrbt', top: ROUGH, walk: true });
    }
  }
}

/* ---------- bowls: Jai Prakash and Kapali ---------- */
const MARBLES = [[0.84, 0.84, 0.84], [0.8, 0.8, 0.79], [0.76, 0.77, 0.79], [0.86, 0.85, 0.82]];
// A hollow half ball sunk in a platform. part: 0 whole, 1 or 2 the strips one bowl has and the other leaves out.
function bowl(x, n, y, R, part) {
  const axis = [0, -Math.sin(LAT), -Math.cos(LAT)], e1 = [1, 0, 0], e2 = [0, -Math.cos(LAT), Math.sin(LAT)]; // where the pole's shadow falls, low on the south side ([x, y, n])
  const ball = (c, h, r = R) => { let v = [0, 1, 2].map((k) => Math.cos(c) * axis[k] + Math.sin(c) * (Math.cos(h) * e2[k] + Math.sin(h) * e1[k])); if (v[1] > 0) { const l = Math.hypot(v[0], v[2]) || 1; v = [v[0] / l, 0, v[2] / l]; } return [x + v[0] * r, y + Math.min(v[1] * r, r > R + 0.1 ? -0.09 : 0), -(n + v[2] * r)]; };
  const over = (c, h) => Math.cos(c) * axis[1] + Math.sin(c) * Math.cos(h) * e2[1] > 0.0;
  // The marble: a round plate about the pole, short stubs beyond it, a gap, then long strips two hours apart, each one hour
  // wide. The other bowl has its strips where this one has gaps. Between them red walls and steps go down.
  const NC = 24, NH = 48, ONEHOUR = 12 / Math.PI, DEEP = R + 0.72, LIP = R + 0.07, CLAY = [0.62, 0.42, 0.38];
  const whole = (i, j) => { j = (j + NH) % NH; return !part || i < 6 || (i !== 8 && ((j + 1) % 4 < 2) === (part === 1)); };
  const angle = (i, j) => [i / NC * Math.PI, j / NH * Math.PI * 2 - Math.PI];
  for (let i = 0; i < NC; i++) for (let j = 0; j < NH; j++) {
    const corners = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => angle(a, b)), on = whole(i, j);
    if (corners.every(([c, h]) => over(c, h))) continue;
    if (on) { face(ENGRAVED, ...corners.map(([c, h]) => ball(c, h)), { uv: corners.map(([c, h]) => [c * ONEHOUR, (h + Math.PI) * ONEHOUR]), tint: MARBLES[(Math.floor(i / 3) * 7 + Math.floor((j + 1) / 2) * 5) % 4], to: [x, y, -n] }); continue; }
    face(RED, ...corners.map(([c, h]) => ball(c, h, DEEP + 0.2)), { tint: CLAY, low: 0.4, high: 0.4, to: [x, y, -n] });
    if (((j + 1) % 4 === (part === 1 ? 2 : 0) || i === 8) && Math.abs(j - 23) < 9) { // a step as wide as the gap, near the bottom
      const wide = i === 8 ? 1 : 2, [c0, h0] = angle(i, j), [c1, h1] = angle(i + 1, j + wide), q = [[c0, h0], [c1, h0], [c1, h1], [c0, h1]].map(([c, h]) => ball(c, h, DEEP)), step = (a) => ball(angle(a + 0.5, 0)[0], (h0 + h1) / 2, DEEP)[1], Y0 = step(i), Y1 = step(i + 1), up = (v, h) => [v[0], h, v[2]];
      if (Y0 < y - 0.02) { face(RED, ...q.map((v) => up(v, Y0)), { tint: CLAY, low: 0.62, high: 0.62 }); face(RED, up(q[1], Math.min(Y0, Y1)), up(q[2], Math.min(Y0, Y1)), up(q[2], Math.max(Y0, Y1)), up(q[1], Math.max(Y0, Y1)), { tint: CLAY, low: 0.45, high: 0.5, to: up(ball(angle(Y0 < Y1 ? i : i + 2, 0)[0], (h0 + h1) / 2, DEEP), Math.max(Y0, Y1)) }); }
    }
    for (const [a, b, ii, jj] of [[0, 1, i, j - 1], [2, 3, i, j + 1], [3, 0, i - 1, j], [1, 2, i + 1, j]]) { // the marble's edge, and the wall that carries it
      if (ii < 0 || ii >= NC || !whole(ii, jj)) continue;
      const P = [R, LIP, DEEP + 0.25].map((q) => [ball(...corners[a], q), ball(...corners[b], q)]), to = ball((corners[0][0] + corners[1][0]) / 2, (corners[0][1] + corners[3][1]) / 2);
      face(MARBLE, P[1][0], P[1][1], P[0][1], P[0][0], { tint: [0.8, 0.78, 0.74], to }); face(RED, P[2][0], P[2][1], P[1][1], P[1][0], { tint: CLAY, low: 0.35, high: 0.85, to });
    }
  }
  for (let k = 0; k < 48; k++) { // the rim, with its scale
    const wide = R + (part ? 0.5 : 0.3), a = k / 48 * Math.PI * 2, b = (k + 1) / 48 * Math.PI * 2, q = (t, r, h) => [x + Math.cos(t) * r, h, -(n + Math.sin(t) * r)];
    face(MARBLE, q(a, R - 0.02, y + 0.06), q(b, R - 0.02, y + 0.06), q(b, wide, y + 0.06), q(a, wide, y + 0.06), { tint: [0.86, 0.86, 0.85] });
    face(SCALE, q(a, R + 0.03, y + 0.064), q(b, R + 0.03, y + 0.064), q(b, R + 0.17, y + 0.064), q(a, R + 0.17, y + 0.064), { uv: [[k * 0.25, 0], [k * 0.25 + 0.25, 0], [k * 0.25 + 0.25, 0.999], [k * 0.25, 0.999]], tint: [0.8, 0.8, 0.79] });
    face(MARBLE, q(a, wide, y - 0.02), q(b, wide, y - 0.02), q(b, wide, y + 0.06), q(a, wide, y + 0.06), { from: [x, y, -n] });
    face(MARBLE, q(a, R - 0.02, y - 0.12), q(b, R - 0.02, y - 0.12), q(b, R - 0.02, y + 0.06), q(a, R - 0.02, y + 0.06), { low: 0.8, to: [x, y, -n] });
  }
  // Two wires cross over it
  for (const [dx, dn] of [[1, 0], [0, 1]]) T.quad([x - dx * R, y + 0.07, -(n - dn * R)], [x + dx * R, y + 0.07, -(n + dn * R)], [x + dx * R, y + 0.085, -(n + dn * R)], [x - dx * R, y + 0.085, -(n - dn * R)], PLAIN, IRON);
}
// A platform's level top with round holes in it, one per cell along n or x
function holed(x0, x1, n0, n1, y, x, n, R, mat, tint) {
  const N = 40, rim = (k) => { const t = k / N * Math.PI * 2; return [x + Math.cos(t) * R, y, -(n + Math.sin(t) * R)]; };
  const edge = (k) => { const t = k / N * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), l = Math.min(c > 1e-6 ? (x1 - x) / c : c < -1e-6 ? (x0 - x) / c : 1e9, s > 1e-6 ? (n1 - n) / s : s < -1e-6 ? (n0 - n) / s : 1e9); return [x + c * l, y, -(n + s * l)]; };
  const corner = [[x1, n1], [x0, n1], [x0, n0], [x1, n0]].map(([a, b]) => ({ a: (Math.atan2(b - n, a - x) + Math.PI * 2) % (Math.PI * 2), q: [a, y, -b] }));
  for (let k = 0; k < N; k++) {
    face(mat, rim(k), rim(k + 1), edge(k + 1), edge(k), { tint });
    for (const c of corner) if (c.a > k / N * Math.PI * 2 && c.a < (k + 1) / N * Math.PI * 2) face(mat, edge(k), edge(k + 1), c.q, c.q, { tint });
  }
}
function bowls() {
  const level = towards(0, 0, Math.PI / 2); // s east, d south
  { // Jai Prakash: two bowls that complete each other
    const [x0, n0] = at(1902, 2188), [x1, n1] = at(1910.5, 2206.3), Y = 0.2, mid = (at(0, 2197.5)[1]);
    block(ROUGH, level, x0, x1, 0, Y, -n1, -n0, { faces: 'flrb', walk: true });
    for (const [b, part, a, c] of [[2201.9, 1, mid, n1], [2193.1, 2, n0, mid]]) { const [x, n] = at(1906.2, b); holed(x0, x1, a, c, Y, x, n, 3.12, PAVING, ONE); bowl(x, n, Y, 2.72, part); chain(x, n, 3.5, Y); blocks.push({ x, n, r: 3.3 }); }
    block(PALEBLOCK, level, x0 + 3, x1 - 3, 0, 0.1, -n0 - 0.02, -n0 + 0.35, { faces: 'flrt', walk: true, top: PAVING });
    PITS.push([x0 + 0.05, n0 + 0.05, x1 - 0.05, n1 - 0.05]);
  }
  { // Kapali: two smaller ones, with the Chakra rings between
    const [x0, n0] = at(1872.2, 2196.4), [x1, n1] = at(1884.9, 2201.4), Y = 0.4, xa = at(1876.6, 0)[0], xb = at(1880.5, 0)[0];
    block(ROUGH, level, x0, x1, 0, Y, -n1, -n0, { faces: 'flrb', walk: true });
    for (const [m, a, c] of [[1874.55, x0, xa], [1882.55, xb, x1]]) { const [x, n] = at(m, 2198.9); holed(a, c, n0, n1, Y, x, n, 1.9, CEMENT, ONE); bowl(x, n, Y, 1.7, 0); blocks.push({ x, n, r: 2.1 }); }
    face(CEMENT, level(xa, Y, -n0), level(xb, Y, -n0), level(xb, Y, -n1), level(xa, Y, -n1));
    PITS.push([x0 + 0.05, n0 + 0.05, x1 - 0.05, n1 - 0.05]);
    const n = at(0, 2198.9)[1];
    for (const m of [1876.75, 1878.55, 1880.35]) { const x = at(m, 0)[0], f = towards(x, n); block(RED, f, -0.16, 0.16, Y, Y + 2.3, -0.14, 0.14, { walk: true }); block(RED, f, -0.3, 0.3, Y, Y + 0.35, -0.13, 0.13, { walk: true }); }
    for (const m of [1877.65, 1879.45]) hoop([at(m, 0)[0], Y + 1.3, n], 0.72, 0.05, 90 * RAD, 0, true);
  }
}
// A metal hoop. turn: the compass way its plane faces, tip: how far it leans back.
function hoop([x, y, n], r, thick, turn, tip, spoke) {
  const N = 28, u = [Math.sin(turn), 0, Math.cos(turn)], v = [Math.cos(turn) * Math.sin(tip), Math.cos(tip), -Math.sin(turn) * Math.sin(tip)], w = [Math.cos(turn) * Math.cos(tip), -Math.sin(tip), -Math.sin(turn) * Math.cos(tip)];
  const p = (t, q, d) => { const a = t / N * Math.PI * 2, c = Math.cos(a) * q, s = Math.sin(a) * q; return [x + u[0] * c + v[0] * s + w[0] * d, y + u[1] * c + v[1] * s + w[1] * d, -(n + u[2] * c + v[2] * s + w[2] * d)]; };
  for (let k = 0; k < N; k++) {
    for (const d of [-thick / 2, thick / 2]) T.quad(p(k, r - thick, d), p(k + 1, r - thick, d), p(k + 1, r + thick, d), p(k, r + thick, d), PLAIN, IRON);
    for (const q of [r - thick, r + thick]) T.quad(p(k, q, -thick / 2), p(k + 1, q, -thick / 2), p(k + 1, q, thick / 2), p(k, q, thick / 2), PLAIN, IRON);
  }
  if (spoke) for (const a of spoke === true ? [N * 0.115] : [0, N / 4]) { const e = thick * 0.5, A = p(a, r, 0), B = p(a + N / 2, r, 0); T.quad([A[0], A[1] - e, A[2]], [B[0], B[1] - e, B[2]], [B[0], B[1] + e, B[2]], [A[0], A[1] + e, A[2]], PLAIN, IRON); T.quad([A[0] - e, A[1], A[2]], [B[0] - e, B[1], B[2]], [B[0] + e, B[1], B[2]], [A[0] + e, A[1], A[2]], PLAIN, IRON); }
}

/* ---------- the round dials, Nadivalaya ---------- */
function roundDials() {
  const [x, n] = at(1906.3, 2218.6), f = towards(x, n), hw = 2.15, tall = 2.95, lean = tall * Math.tan(LAT), deep = 2.3, foot = 0.55; // s north
  const side = (e) => [f(-deep / 2, foot, e * 1.28), f(deep / 2, foot, e * 1.28), f(deep / 2 - lean, foot + tall, e), f(-deep / 2 - lean, foot + tall, e)];
  const core = f(-lean / 2, foot + tall / 2, 0);
  for (const e of [-hw, hw]) face(WARM, ...side(e), { from: core });
  const L = side(-hw), R = side(hw);
  face(WARM, L[0], R[0], R[3], L[3], { low: 0.75, high: 0.9, from: core }); face(WARM, R[1], L[1], L[2], R[2], { from: core }); face(WARM, L[3], R[3], R[2], L[2]);
  block(WARM, f, -deep / 2 - lean - 0.7, deep / 2 + 0.9, 0, foot, -hw * 1.28 - 0.35, hw * 1.28 + 0.35, { top: ROUGH });
  // The block beside it, with the way up
  block(WARM, f, -deep / 2 - 1.2, deep / 2 + 0.6, 0, foot + 2.3, hw * 1.24, hw + 2.7); // east
  for (let k = 0; k < 8; k++) block(WARM, f, deep / 2 + 0.6 + k * 0.33, deep / 2 + 0.93 + k * 0.33, 0, 2.6 - k * 0.32, hw + 0.7, hw + 2.5, { faces: 'flrbt', top: ROUGH });
  const dial = (s, y, out) => { // out: -1 the south face, which leans over, 1 the north face
    const N = 40, r = 1.86, nn = [out * Math.cos(LAT), out * Math.sin(LAT)], up = [-Math.sin(LAT), Math.cos(LAT)], thick = 0.28;
    const p = (t, q, d) => { const c = Math.cos(t) * q * -out, v = Math.sin(t) * q; return f(s + up[0] * v + nn[0] * d, y + up[1] * v + nn[1] * d, c); };
    for (let k = 0; k < N; k++) {
      const a = k / N * Math.PI * 2, b = (k + 1) / N * Math.PI * 2, uv = (t, q) => [0.5 + Math.cos(t) * q * 0.49, 0.5 - Math.sin(t) * q * 0.49];
      face(DIAL, p(a, r * 0.5, thick), p(a, r, thick), p(b, r, thick), p(b, r * 0.5, thick), { uv: [uv(a, 0.5), uv(a, 1), uv(b, 1), uv(b, 0.5)], tint: [0.84, 0.84, 0.84], to: p(0, 0, 9) });
      face(DIAL, p(0, 0, thick), p(a, r * 0.5, thick), p(b, r * 0.5, thick), p(0, 0, thick), { uv: [[0.5, 0.5], uv(a, 0.5), uv(b, 0.5), [0.5, 0.5]], tint: [0.84, 0.84, 0.84], to: p(0, 0, 9) });
      face(CREAM, p(0, 0, -0.02), p(a, r, -0.02), p(b, r, -0.02), p(0, 0, -0.02), { to: p(0, 0, -9) });
      face(MARBLE, p(a, r, 0), p(b, r, 0), p(b, r, thick), p(a, r, thick), { low: 0.85, high: 0.95, from: p(0, 0, 0) });
    }
    const A = p(0, 0, thick), B = p(0, 0, thick + 0.3); for (const e of [[0.01, 0], [0, 0.01]]) T.quad([A[0] - e[0], A[1] - e[1], A[2]], [A[0] + e[0], A[1] + e[1], A[2]], [B[0] + e[0], B[1] + e[1], B[2]], [B[0] - e[0], B[1] - e[1], B[2]], PLAIN, IRON); // its pin, along the earth's axis
  };
  const up = 1.95, back = up * Math.tan(LAT); // the dials' middle, up the leaning faces. Their tops stand above the wall.
  dial(-deep / 2 - back, foot + up, -1); dial(deep / 2 - back, foot + up, 1);
  board(x - 3.4, n - 3.6, 0.4);
}

/* ---------- Rama Yantra: two rings of pillars that complete each other ---------- */
function rama(mx, my, turn) {
  const [x, n] = at(mx, my), N = 12, f0 = towards(x, n), y0 = 0.35, W = 0.94, r0 = 3.2, r1 = 4.05;
  pillar(ROUGH, f0, 0, 0, 0, y0, 4.75, 4.75, 32, { cap: false }); for (let k = 0; k < 32; k++) { const q = (j) => f0(Math.cos(j / 16 * Math.PI) * 4.75, y0, Math.sin(j / 16 * Math.PI) * 4.75); face(PALEBLOCK, f0(0, y0, 0), q(k), q(k + 1), f0(0, y0, 0), { tint: BUFF }); }
  blocks.pop(); blocks.push({ x, n, r: 4.6 });
  for (let k = 0; k < N; k++) {
    const az = (k + turn) / N * Math.PI * 2, f = towards(x, n, az); // s outwards
    block(PALEBLOCK, f, r0, r1 + 0.03, y0, 1.75, -W / 2 - 0.03, W / 2 + 0.03, { faces: 'flrbt', walk: true, tint: BUFF });
    block(ORANGE, f, r0 + 0.12, r1, 1.75, 5.45, -W / 2, W / 2, { faces: 'r', walk: true, tint: [0.86, 0.94, 0.98] }); block(ORANGE, f, r0 + 0.12, r1, 1.75, 5.45, -W / 2, W / 2, { faces: 'fb', walk: true, tint: [0.7, 0.56, 0.46] });
    face(MARBLE, f(r0 + 0.12, 1.75, -W / 2), f(r0 + 0.12, 1.75, W / 2), f(r0 + 0.12, 5.45, W / 2), f(r0 + 0.12, 5.45, -W / 2), { low: 0.95, to: f(0, 3, 0) }); // the scale faces the middle
    for (const y of [2.4, 3.2, 4]) for (const e of [-1, 1]) block(DARK, f, r0 + 0.3, r1 + 0.01, y, y + 0.05, e * W / 2 - 0.02, e * W / 2 + 0.02, { faces: 'flbr', tint: [0.2, 0.12, 0.08], walk: true });
    block(ORANGE, f, r0, r1 + 0.42, 5.45, 5.57, -W / 2 - 0.1, W / 2 + 0.1, { faces: 'flrbtu', walk: true });
    // The ring beam to the next pillar, and the slabs that carry the floor scale
    const a = az + Math.atan(W / 2 / r1), b = az + Math.PI * 2 / N - Math.atan(W / 2 / r1), g = (t, r, y) => [x + Math.sin(t) * r, y, -(n + Math.cos(t) * r)], m = (a + b) / 2;
    for (const [p, q] of [[a, m], [m, b]]) { const from = g((p + q) / 2, (r0 + r1) / 2, 5.25); face(ORANGE, g(q, r1 - 0.1, 5.1), g(p, r1 - 0.1, 5.1), g(p, r1 - 0.1, 5.4), g(q, r1 - 0.1, 5.4), { from }); face(ORANGE, g(p, r0 + 0.2, 5.1), g(q, r0 + 0.2, 5.1), g(q, r0 + 0.2, 5.4), g(p, r0 + 0.2, 5.4), { from }); face(ORANGE, g(p, r1 - 0.1, 5.4), g(q, r1 - 0.1, 5.4), g(q, r0 + 0.2, 5.4), g(p, r0 + 0.2, 5.4)); face(ORANGE, g(p, r0 + 0.2, 5.1), g(q, r0 + 0.2, 5.1), g(q, r1 - 0.1, 5.1), g(p, r1 - 0.1, 5.1), { low: 0.6, high: 0.6, from }); }
    // The slabs fill the gaps between the pillars, like slices of a cake, each on a post
    const h = Math.PI / N, s = h * 0.52, w = (t, r, y) => g(az + h + t, r, y), under = towards(x, n, az + h), top = 1.8, thick = 0.13, core = w(0, 2, top - 0.05), end = r1 - 0.35, SIDE = { from: core, tint: [0.62, 0.5, 0.42] };
    face(PALEBLOCK, w(-s, 0.32, top), w(s, 0.32, top), w(s, end, top), w(-s, end, top), { tint: [0.72, 0.6, 0.48] });
    for (const e of [-s, s]) face(ORANGE, w(e, end, top - thick), w(e, 0.32, top - thick), w(e, 0.32, top), w(e, end, top), SIDE);
    for (const q of [0.32, end]) face(ORANGE, w(-s, q, top - thick), w(s, q, top - thick), w(s, q, top), w(-s, q, top), SIDE); face(DARK, w(-s, 0.32, top - thick), w(s, 0.32, top - thick), w(s, end, top - thick), w(-s, end, top - thick), { tint: [0.24, 0.16, 0.11], under: true });
    block(PALEBLOCK, under, 2.75, 3.05, y0, top - thick, -0.2, 0.2, { faces: 'flrb', walk: true, tint: BUFF }); block(PALEBLOCK, under, 1.1, 1.3, y0, top - thick, -0.12, 0.12, { faces: 'flrb', walk: true, tint: BUFF });
  }
  post(T, f0, 0, 0, y0, 5.6, 0.045, 0.04, 8, IRON);
}
function ramaStair(mx, my, az) { // the arched stair that stands beside a ring
  const [x, n] = at(mx, my), f = towards(x, n, az), steps = 9, L = 3.7;
  wall(ORANGE, f, 0, L, 0, (s) => 5.2 - Math.floor(Math.min(steps - 1, s / L * steps + 1e-6)) * 0.55, -0.45, 0.45, [{ s: 1.15, y: 0, w: 1.5, h: 2.95 }], { breaks: Array.from({ length: steps * 2 }, (_, k) => (Math.floor(k / 2) + 1) * L / steps - (k % 2 ? 0 : 0.002)).filter((s) => s < L) });
  footprint(f, 0, L, -0.45, 0.45);
}

/* ---------- the other instruments ---------- */
function hangingDiscs() { // Yantra Raj and its plain twin
  const [x, n] = at(1898, 2226.3), f = towards(x, n, Math.PI / 2); // s east
  for (const [s, r, h] of [[-3.25, 0.62, 4.2], [0, 0.72, 4.9], [3.6, 0.85, 5]]) pillar(WARM, f, s, 0, 0, h, r, r, 18);
  for (const [a, b] of [[-3.25, 0], [0, 3.6]]) { block(WARM, f, a, b, 4.0, 4.3, -0.28, 0.28, { faces: 'fbtu' }); box(T, f, a + 0.5, b - 0.5, 3.45, 3.9, -0.12, 0.12, solid('#4E3426'), { faces: 'fbtu' }); }
  for (const [s, r, m] of [[-1.55, 1.02, BRONZE], [1.72, 1.12, BRONZE]]) for (const d of [-0.05, 0.05]) {
    const N = 36, y = 1.75, p = (k, q) => f(s + Math.cos(k / N * 2 * Math.PI) * q, y + Math.sin(k / N * 2 * Math.PI) * q, d), uv = (k, q) => [0.5 + Math.cos(k / N * 2 * Math.PI) * q * 0.47, 0.5 - Math.sin(k / N * 2 * Math.PI) * q * 0.47];
    for (let k = 0; k < N; k += 2) face(m, p(0, 0), p(k, r), p(k + 1, r), p(k + 2, r), { uv: [[0.5, 0.5], uv(k, 1), uv(k + 1, 1), uv(k + 2, 1)], tint: s < 0 ? [0.8, 0.62, 0.5] : ONE, from: f(s, y, 0) });
    for (const [w, up, q] of [[0, 0.16, 0.5], [-0.42, 0.02, 0.24], [0.42, 0.02, 0.24], [0, 0.5, 0.27], [0, 0.72, 0.13]]) for (let k = 0; k < 12; k += 2) { const c = (t) => f(s + w + Math.cos(t / 6 * Math.PI) * q, y + r + up - 0.1 + Math.sin(t / 6 * Math.PI) * q, d * 0.4); face(DARK, f(s + w, y + r + up - 0.1, d * 0.4), c(k), c(k + 1), c(k + 2), { tint: s < 0 ? [0.055, 0.03, 0.02] : [0.032, 0.026, 0.023], from: f(s, y, 0) }); }
  }
  fence([[x - 5, n - 2.2], [x + 5.2, n - 2.2], [x + 5.2, n + 2.2], [x - 5, n + 2.2], [x - 5, n - 2.2]]);
  board(x + 1.5, n - 3.2, 0);
}
function altitudeRing() { // Unnatamsa Yantra
  const [x, n] = at(1923.8, 2256.4), f = towards(x, n, Math.PI / 2);
  pillar(ORANGE, f, 0, 0, 0, 1.75, 3.05, 3.05, 28);
  for (let k = 0; k < 5; k++) block(ORANGE, f, -1.2, 1.2, 0, 1.75 - (k + 1) * 0.3, 2.6 + k * 0.36, 2.98 + k * 0.36, { faces: 'flrt' });
  for (const s of [-2.35, 2.35]) pillar(ORANGE, f, s, 0, 1.75, 6.4, 0.7, 0.64, 18);
  wall(ORANGE, f, -2.35, 2.35, 1.75, 6.05, -0.3, 0.3, [{ s: 0, y: 1.76, w: 3.4, h: 3.95 }], { ends: '' });
  hoop([x, 3.75, n], 1.55, 0.045, Math.PI / 2, 0, 'cross');
  board(x + 0.4, n - 5.2, 0);
}
function meridianWall() { // Dakshinottara Bhitti Yantra
  const [x, n] = at(1959.9, 2243.6), f = towards(x, n); // s north
  wall(WARM, f, -4.2, 4.2, 0, 5.4, -0.9, 0.9, [], {});
  footprint(f, -4.2, 4.2, -2, 0.9);
  for (let k = 0; k < 11; k++) block(WARM, f, -4 + k * 0.45, 4.2, 0, 0.42 + k * 0.42, -1.9, -0.9, { faces: 'flt', top: ROUGH });
  for (const [sgn, c] of [[1, -3.6], [-1, 3.6]]) for (let k = 0; k < 12; k++) { const q = (t, r) => f(c + sgn * Math.sin(t) * r, 5 - Math.cos(t) * r * 0.62, 0.93), a = k / 12 * Math.PI / 2, b = (k + 1) / 12 * Math.PI / 2; face(MARBLE, q(a, 6.4), q(b, 6.4), q(b, 6.95), q(a, 6.95), { tint: [0.86, 0.86, 0.85], from: f(0, 2, 0) }); }
}
function smaller() {
  { // Kranti Vritta: two hoops on a stone foot
    const [x, n] = at(1856.8, 2215.3), f = towards(x, n);
    block(RED, f, -1.6, 1.6, 0, 0.7, -1.6, 1.6, { top: PALEBLOCK }); block(RED, f, -0.35, 0.35, 0.7, 1.9, -0.9, 0.9);
    hoop([x, 2.3, n], 1.05, 0.05, Math.PI / 2, 63 * RAD, 'cross'); hoop([x, 2.45, n], 1.0, 0.045, Math.PI / 2, 40 * RAD, 'cross');
  }
  { // Dhruva Darshak Pattika: a slab whose top edge points at the pole star
    const [x, n] = at(1890.6, 2220.3), f = towards(x, n);
    wall(RED, f, -1, 1, 0, (s) => 1.35 + s * SLOPE, -0.28, 0.28, [], { cap: MARBLE });
    footprint(f, -1, 1, -0.3, 0.3);
  }
  { // The observer's room, the information centre and a shade roof
    const g = towards(0, 0, Math.PI / 2), house = (mx0, my0, mx1, my1, h, turn = 0) => { const [x, n] = at((mx0 + mx1) / 2, (my0 + my1) / 2), f = towards(x, n, Math.PI / 2 + turn), w = (mx1 - mx0) / 2, d = (my1 - my0) / 2; for (const [q, a, b] of [[(s, y, k) => f(s, y, k), w, d], [(s, y, k) => f(-s, y, -k), w, d], [(s, y, k) => f(-k, y, s), d, w], [(s, y, k) => f(k, y, -s), d, w]]) wall(CREAM, q, -a, a, 0, h, b - 0.3, b, Array.from({ length: Math.max(1, Math.floor(a / 1.6)) }, (_, k, l = Math.max(1, Math.floor(a / 1.6))) => ({ s: (k + 0.5 - l / 2) * 2 * a / l, y: 0.1, w: 1.2, h: Math.min(2.5, h - 0.9), deep: 0.25, back: DOOR && undefined })), { back: false, ends: '', cap: null }); face(ROUGH, f(-w, h, d), f(w, h, d), f(w, h, -d), f(-w, h, -d)); block(CREAM, f, -w - 0.4, w + 0.4, h - 0.35, h - 0.2, -d - 0.4, d + 0.4, { faces: 'flrbtu' }); footprint(f, -w, w, -d, d); };
    void g;
    house(1913.8, 2216.5, 1918.3, 2220.1, 3.6); house(2005.4, 2199, 2015.6, 2211, 4.2, 12 * RAD);
    const [x, n] = at(2008, 2237.6), f = towards(x, n, Math.PI / 2 + 13.5 * RAD);
    for (const s of [-5, 0, 5]) for (const d of [-2, 2]) pillar(CREAM, f, s, d, 0, 3, 0.18, 0.18, 8, { cap: false });
    block(CREAM, f, -5.6, 5.6, 3, 3.2, -2.6, 2.6, { faces: 'flrbtu', walk: true });
  }
}

/* ---------- railings, boards, benches ---------- */
function fence(line) {
  for (let k = 0; k < line.length - 1; k++) {
    const [a, b] = [line[k], line[k + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), f = towards(a[0], a[1], Math.atan2(b[0] - a[0], b[1] - a[1])), n = Math.max(1, Math.round(l / 2.2));
    for (let j = 0; j <= n; j++) { post(T, f, l * j / n, 0, 0, 1.12, 0.035, 0.035, 4, BLACK, { cap: false }); post(T, f, l * j / n, 0, 1.12, 1.2, 0.05, 0.02, 5, GOLD, { cap: false }); }
    for (const y of [0.12, 0.78, 1.05]) T.quad(f(0, y, 0), f(l, y, 0), f(l, y + 0.045, 0), f(0, y + 0.045, 0), PLAIN, BLACK);
    for (let s = 0.16; s < l; s += 0.16) T.quad(f(s - 0.012, 0.12, 0), f(s + 0.012, 0.12, 0), f(s + 0.012, 0.8, 0), f(s - 0.012, 0.8, 0), PLAIN, BLACK);
    footprint(f, 0, l, -0.12, 0.12);
  }
}
function chain(x, n, r, y) { // posts with a sagging chain round a bowl
  const N = 10, p = (t, h) => [x + Math.cos(t) * r, h, -(n + Math.sin(t) * r)], f = towards(0, 0);
  for (let k = 0; k < N; k++) {
    const a = k / N * Math.PI * 2, b = (k + 1) / N * Math.PI * 2, [px, , pz] = p(a, 0);
    post(T, f, -pz, px, y, y + 0.85, 0.03, 0.03, 4, BLACK, { cap: false }); post(T, f, -pz, px, y + 0.85, y + 0.93, 0.045, 0.015, 5, GOLD, { cap: false });
    for (let j = 0; j < 5; j++) { const t0 = j / 5, t1 = (j + 1) / 5, h = (t) => y + 0.78 - 0.28 * 4 * t * (1 - t) - 0.02, A = p(a, 0), B = p(b, 0), q = (t, d) => [A[0] + (B[0] - A[0]) * t, h(t) + d, A[2] + (B[2] - A[2]) * t]; T.quad(q(t0, 0), q(t1, 0), q(t1, 0.022), q(t0, 0.022), PLAIN, BLACK); }
  }
}
function board(x, n, az) { // the red stone boards that name each instrument. No text is drawn on them.
  const f = towards(x, n, az + Math.PI);
  block(RED, f, -0.12, 0.12, 0, 0.7, -0.33, 0.33); for (const d of [-0.33, 0.33]) face(RED, f(-0.12, 0.7, d), f(0.12, 0.7, d), f(0.12, 1.05, 0), f(-0.12, 1.05, 0), { from: f(0, 0.5, 0) });
  for (const s of [-0.12, 0.12]) face(RED, f(s, 0.7, -0.33), f(s, 0.7, 0.33), f(s, 1.05, 0), f(s, 1.05, 0), { from: f(0, 0.5, 0) });
  for (const s of [-0.13, 0.13]) { face(WHITE, f(s, 0.1, -0.26), f(s, 0.1, 0.26), f(s, 0.68, 0.26), f(s, 0.68, -0.26), { tint: [0.7, 0.7, 0.68], from: f(0, 0.4, 0) }); face(s < 0 ? WHITE : RED, f(s, 0.68, -0.26), f(s, 0.68, 0.26), f(s, 0.95, 0), f(s, 0.95, 0), { tint: s < 0 ? [0.7, 0.7, 0.68] : ONE, from: f(0, 0.4, 0) }); }
}
function bench(x, n, az) {
  const f = towards(x, n, az), G = solid('#1C6B60');
  box(T, f, -0.25, 0.25, 0.42, 0.47, -0.75, 0.75, G, { faces: 'flrbtu' }); box(T, f, -0.32, -0.26, 0.5, 0.95, -0.75, 0.75, G, { faces: 'flrbtu' });
  for (const d of [-0.7, 0.7]) box(T, f, -0.28, 0.24, 0, 0.62, d - 0.03, d + 0.03, G, { faces: 'flrb' });
  footprint(f, -0.3, 0.3, -0.8, 0.8);
}
// A visitor on foot, seen from close by. fine: rounder, for laptops.
const SKINS = ['#8A5A3C', '#9C6B4A', '#744A32', '#A87452', '#7F523A'].map(solid), KIT = ['#C9CDD2', '#E9E4DA', '#2C3A57', '#5F7FA3', '#7A2E35', '#4C5A46', '#D8C7A6', '#8A8F98', '#B7553F', '#33363D', '#E3D9C9', '#9DB3C4'].map(solid), SARI = ['#B3273A', '#D9822B', '#1F7A6D', '#8A2A6D', '#D45B8A', '#E0B12E', '#2F5B9C', '#B8462E'].map(solid), LOWER = ['#27304A', '#33363D', '#4A5A78', '#8B7D66', '#1F2126', '#5E6570'].map(solid), LOCKS = ['#1E1815', '#14100E', '#2B201A', '#6B6660'].map(solid), SHOE = ['#2A211C', '#D9D5CC', '#5A3B28'].map(solid);
function visitor(K, x, n, fine) {
  const any = (l) => l[Math.floor(rnd() * l.length)], f = frame(x, -n, 1, 0).sub(0, 0, rnd() * 6.3), woman = rnd() < 0.48, sari = woman && rnd() < 0.45, kurta = !sari && rnd() < (woman ? 0.6 : 0.2), T = (woman ? 0.94 : 1.01) * between(0.95, 1.05), wide = between(0.92, 1.14), h = (v) => 0.04 + v * T;
  const skin = any(SKINS), hair = any(LOCKS), top = any(woman ? [...SARI, ...KIT] : KIT), low = sari ? top : any(LOWER), blouse = sari ? any(SARI) : top, N = fine ? 9 : 6, M = fine ? 6 : 4, lean = between(-0.015, 0.03), walk = rnd() < 0.5 ? between(0.05, 0.16) : 0.02;
  if (sari) lathe(K, f, [[h(0.02), 0.2, 0.17], [h(0.35), 0.165, 0.145], [h(0.72), 0.17, 0.14], [h(0.95), 0.165 * wide, 0.125]], N, [low, low, low]);
  const shoe = any(SHOE);
  if (!sari) for (const e of [-1, 1]) { // legs, knees a little bent, and shoes
    lathe(K, f, [[h(0.05), 0.043, 0.05, 0, e * walk], [h(0.27), 0.055, 0.062, 0, e * walk * 0.65 - 0.01], [h(0.5), 0.057, 0.062, 0, e * walk * 0.45 + 0.015], [h(0.72), 0.075, 0.083, 0, e * walk * 0.2], [h(0.93), 0.088, 0.1]], M, [low, low, low, low], { s: e * 0.085 * wide });
    const z = e * walk; box(K, f, e * 0.085 * wide - 0.042, e * 0.085 * wide + 0.042, 0.045, 0.045 + 0.075, z - 0.07, z + 0.17, shoe, { faces: 'flrbt' });
  }
  const hem = kurta ? 0.52 : sari ? 0.92 : 0.86, skirt = kurta ? 0.19 : 0.16;
  lathe(K, f, [[h(hem), skirt * wide, 0.125 * wide], ...(kurta ? [[h(0.8), 0.17 * wide, 0.12 * wide]] : []), [h(1.0), (woman ? 0.135 : 0.15) * wide, 0.1 * wide], [h(1.2), 0.162 * wide, 0.115 * wide, 0, lean], [h(1.34), 0.178 * wide, 0.1, 0, lean], [h(1.41), 0.13, 0.075, 0, lean], [h(1.455), 0.06, 0.058, 0, lean]], N, Array(kurta ? 6 : 5).fill(blouse));
  const pose = rnd(); // both arms down, one hand raised to a phone, or arms folded in front
  for (const e of [-1, 1]) {
    const up = pose < 0.22 ? 1 : pose < 0.36 ? (e > 0 ? 1.4 : 0) : 0, sw = e * walk * 0.9, sx = e * 0.182 * wide, sleeve = sari || rnd() < 0.6 ? skin : blouse;
    const elbow = [h(1.08), sx + e * 0.045, sw * 0.4 + up * 0.05], hand = up ? [h(1.02 + up * 0.24), sx - e * 0.11, 0.3] : [h(0.8), sx + e * 0.045, 0.06 + sw];
    const limb = (a, b, ra, rb, tint) => { // a round piece between two points: [y, s, d]
      const v = b.map((q, k) => q - a[k]), l = Math.hypot(...v), t = v.map((q) => q / l), u = Math.abs(t[0]) > 0.9 ? [0, 1, 0] : [1, 0, 0], c = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], cl = Math.hypot(...c), A = c.map((q) => q / cl), B = [t[1] * A[2] - t[2] * A[1], t[2] * A[0] - t[0] * A[2], t[0] * A[1] - t[1] * A[0]], o = f(0, 0, 0);
      const p = (q, k, z) => { const w = k / M * Math.PI * 2, m = [0, 1, 2].map((i) => A[i] * Math.cos(w) + B[i] * Math.sin(w)), g = f(q[1] + m[1] * z, q[0] + m[0] * z, q[2] + m[2] * z), nn = f(m[1], m[0], m[2]); return [g, nn.map((i, j) => i - o[j])]; };
      for (let k = 0; k < M; k++) { const [q0, n0] = p(a, k, ra), [q1, n1] = p(a, k + 1, ra), [q2, n2] = p(b, k + 1, rb), [q3, n3] = p(b, k, rb); K.quad(q0, q1, q2, q3, PLAIN, tint, { area: [0.1, 0.1, 0.3, 0.9], normals: [n0, n1, n2, n3] }); }
    };
    const shoulder = [h(1.36), sx - e * 0.012, lean], mid = shoulder.map((q, k) => q + (elbow[k] - q) * 0.62);
    limb(shoulder, mid, 0.052, 0.046, blouse); limb(mid, elbow, 0.042, 0.038, sleeve); limb(elbow, hand, 0.037, 0.026, sleeve); limb(hand, hand.map((q, k) => q + (up ? [0.09, 0, 0.02] : [-0.13, 0, 0.02])[k]), 0.034, 0.022, skin);
    if (pose >= 0.22 && pose < 0.36 && e > 0) box(K, f, hand[1] - 0.04, hand[1] + 0.04, hand[0] + 0.06, hand[0] + 0.21, 0.32, 0.335, BLACK);
  }
  const hd = lean + 0.01; // neck, face, hair
  lathe(K, f, [[h(1.42), 0.05, 0.052, 0, lean], [h(1.5), 0.046, 0.05, 0, lean + 0.005], [h(1.525), 0.055, 0.066, 0, hd + 0.012], [h(1.57), 0.068, 0.083, 0, hd + 0.008], [h(1.63), 0.074, 0.09, 0, hd], [h(1.69), 0.066, 0.08, 0, hd]], N, [skin, skin, skin, skin, skin]);
  const veil = sari && rnd() < 0.35, cap = veil ? top : hair, back = -0.018;
  lathe(K, f, [[h(woman ? 1.44 : 1.565), woman ? 0.06 : 0.066, woman ? 0.045 : 0.07, 0, hd - (woman ? 0.062 : 0.034)], [h(1.61), 0.08, 0.082, 0, hd + back - 0.008], [h(1.675), 0.081, 0.09, 0, hd + back + 0.008], [h(1.725), 0.06, 0.068, 0, hd + back + 0.008], [h(1.75), 0.01, 0.01, 0, hd + back]], N, [cap, cap, cap, cap]);
  if (sari) { const q = (s, y, d) => f(s, h(y), d); K.quad(q(0.15, 0.93, 0.135), q(-0.02, 0.93, 0.15), q(-0.19, 1.38, 0.1), q(-0.09, 1.42, 0.115), PLAIN, top); K.quad(q(-0.09, 1.42, -0.1), q(-0.2, 1.38, -0.09), q(-0.22, 0.72, -0.17), q(-0.03, 0.72, -0.18), PLAIN, top); K.quad(q(-0.09, 1.42, 0.115), q(-0.2, 1.38, 0.1), q(-0.2, 1.38, -0.09), q(-0.09, 1.42, -0.1), PLAIN, top); }
  else if (rnd() < 0.3) lathe(K, f, [[h(0.95), 0.11, 0.05, 0, -0.17], [h(1.05), 0.14, 0.075, 0, -0.17], [h(1.28), 0.13, 0.07, 0, -0.165], [h(1.38), 0.08, 0.03, 0, -0.14]], M, [any(KIT), any(KIT), any(KIT)]);
  const patch = (k, q = 0.3) => f(Math.cos(k * Math.PI / 4) * q, 0.055, Math.sin(k * Math.PI / 4) * q * 0.85);
  for (let k = 0; k < 8; k += 2) K.quad(f(0, 0.055, 0), patch(k + 2), patch(k + 1), patch(k), PLAIN, solid('#5A4038'), { normal: [0, 1, 0] });
}
// A full, round tree: a dark heart that stops one seeing through it, and many small sprays of leaves around several lobes
function fullTree(x, z, size, fine) {
  const f = frame(x, z, 1, 0), bark = solid('#5A4838'), up = size * 0.3, lobes = [[0, size * 0.62, 0, size * 0.27]], DARKLEAF = solid('#2B3E17');
  post(T, f, 0, 0, 0, up * 1.3, size * 0.05, size * 0.03, 8, bark, { cap: false, low: 0.7 });
  for (let k = 0; k < 6; k++) { const a = k * 1.05 + x * 3, q = size * between(0.17, 0.24); lobes.push([Math.cos(a) * q, size * between(0.44, 0.62), Math.sin(a) * q, size * between(0.17, 0.23)]); }
  for (let k = 0; k < 3; k++) { const l = lobes[1 + k * 2], w = size * 0.016; for (const [p, q] of [[w, 0], [0, w]]) T.quad(f(-p, up, -q), f(p, up, q), f(l[0] + p, l[1], l[2] + q), f(l[0] - p, l[1], l[2] - q), PLAIN, bark); }
  for (const [s, y, d, R] of lobes) lathe(T, f, [[y - R * 0.45, R * 0.15, R * 0.15], [y - R * 0.22, R * 0.42, R * 0.42], [y + R * 0.1, R * 0.5, R * 0.5], [y + R * 0.36, R * 0.32, R * 0.32], [y + R * 0.5, 0.05, 0.05]], 7, [DARKLEAF, DARKLEAF, DARKLEAF, DARKLEAF], { s, d });
  const total = fine ? 400 : 170;
  for (let k = 0; k < total; k++) {
    const [ls, ly, ld, R] = lobes[k % lobes.length], a = k * 2.399 + x, y = Math.max(-0.75, 1 - ((k * 0.618) % 1) * 1.8), r = Math.sqrt(1 - y * y), dir = [Math.cos(a) * r, y, Math.sin(a) * r], out = R * between(0.6, 1.08), w = size * (fine ? between(0.055, 0.085) : between(0.08, 0.115));
    const c = [x + ls + dir[0] * out, ly + dir[1] * out * 0.92, z + ld + dir[2] * out], t = rnd() * 6.3, tip = between(-0.6, 0.6), e1 = [Math.cos(t) * w, tip * w * 0.5, Math.sin(t) * w], e2 = [-Math.sin(t) * w * tip, w, Math.cos(t) * w * tip], q = (i, j) => c.map((v, m) => v + e1[m] * i + e2[m] * j);
    const nn = [dir[0], dir[1] + 0.35, dir[2]], l = Math.hypot(...nn), lit = (0.62 + 0.38 * Math.max(0, (dir[1] + 0.6) / 1.6)) * between(0.85, 1), hue = between(0, 1), tint = [0.78 + hue * 0.22, 0.96, 0.52 + hue * 0.1];
    H.quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), CELLS.leaves, tint, { low: lit * 0.8, high: lit, normal: nn.map((v) => v / l) });
  }
}
// A clipped hedge, not quite even along its top and sides
const hedge = (ring, h = 0.75, w = 0.8) => { for (let k = 0; k < ring.length - 1; k++) {
  const [a, b] = [ring[k], ring[k + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), f = towards(a[0], a[1], Math.atan2(b[0] - a[0], b[1] - a[1])), m = Math.max(2, Math.round(l / 0.75)), cuts = Array.from({ length: m + 1 }, (_, j) => ({ s: -w / 2 + j * (l + w) / m, h: h + between(-0.07, 0.07), l: w / 2 + between(-0.05, 0.07), r: w / 2 + between(-0.05, 0.07) }));
  for (let j = 0; j < m; j++) {
    const p = cuts[j], q = cuts[j + 1], from = f((p.s + q.s) / 2, h * 0.4, 0), IN = 0.12;
    face(HEDGE, f(p.s, 0, p.r), f(q.s, 0, q.r), f(q.s, q.h - IN, q.r), f(p.s, p.h - IN, p.r), { from }); face(HEDGE, f(p.s, 0, -p.l), f(q.s, 0, -q.l), f(q.s, q.h - IN, -q.l), f(p.s, p.h - IN, -p.l), { from });
    face(HEDGE, f(p.s, p.h - IN, p.r), f(q.s, q.h - IN, q.r), f(q.s, q.h, q.r - IN), f(p.s, p.h, p.r - IN), { from }); face(HEDGE, f(p.s, p.h - IN, -p.l), f(q.s, q.h - IN, -q.l), f(q.s, q.h, IN - q.l), f(p.s, p.h, IN - p.l), { from });
    face(HEDGE, f(p.s, p.h, IN - p.l), f(p.s, p.h, p.r - IN), f(q.s, q.h, q.r - IN), f(q.s, q.h, IN - q.l), { from });
  }
  for (const c of [cuts[0], cuts[m]]) { const from = f(l / 2, h / 2, 0), y = c.h - 0.12; face(HEDGE, f(c.s, 0, -c.l), f(c.s, 0, c.r), f(c.s, y, c.r), f(c.s, y, -c.l), { from }); face(HEDGE, f(c.s, y, -c.l), f(c.s, y, c.r), f(c.s, c.h, c.r - 0.12), f(c.s, c.h, 0.12 - c.l), { from }); }
  footprint(f, -w / 2, l + w / 2, -w / 2, w / 2);
} };

/* ---------- the wall round the site ---------- */
const SITE = [[2025.6, 2240.8], [2024.9, 2237.8], [2019.1, 2211.8], [2015, 2193.8], [2000.9, 2131.1], [2000.4, 2129.2], [1820.6, 2171.5], [1837.5, 2247.6], [1871.7, 2240.2], [1895.5, 2235.1], [1900.6, 2234.7], [1905.1, 2236.7], [1907.9, 2240.1], [1909.1, 2245], [1910, 2248.6], [1912.7, 2263], [1914.2, 2265.7], [1916.5, 2266.5], [1919.2, 2266.2], [2025.6, 2240.8]].map((p) => at(...p));
function outerWall() {
  const GATES = [[...at(1910.6, 2251.8), 2.6], [...at(1872.6, 2240), 2.6]];
  for (let k = 0; k < SITE.length - 1; k++) {
    const a = SITE[k], b = SITE[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); // clockwise, so inside is on the right
    const f = towards(a[0], a[1], Math.atan2(b[0] - a[0], b[1] - a[1])), south = k === 5, tall = south ? 5.6 : k < 5 ? 4.6 : k === 6 ? 4.6 : 3.7, opens = [];
    const gate = GATES.map(([x, n, w]) => { const s = ((x - a[0]) * (b[0] - a[0]) + (n - a[1]) * (b[1] - a[1])) / l, off = Math.abs((x - a[0]) * (b[1] - a[1]) - (n - a[1]) * (b[0] - a[0])) / l; return s > w / 2 && s < l - w / 2 && off < 1.6 ? { s, y: 0, w, h: 3.3 } : null; }).find(Boolean);
    if (gate) opens.push(gate);
    if (l > 12 && (south || k === 6 || k < 5)) { const step = south ? 3.7 : 4.4, m = Math.floor((l - 1.5) / step); for (let j = 0; j < m; j++) opens.push({ s: (l - (m - 1) * step) / 2 + j * step, y: 0.12, w: south ? 1.75 : 1.6, h: south ? 3.7 : 2.9, deep: 0.55 }); }
    const bend = (p, q, t) => { const u = Math.atan2(q[0] - p[0], q[1] - p[1]) - Math.atan2(t[0] - q[0], t[1] - q[1]); return 0.35 * Math.min(1, Math.abs(Math.tan(Math.atan2(Math.sin(u), Math.cos(u)) / 2))); }, last = SITE.length - 1; // each length runs on far enough to close the corner
    wall(CREAM, f, -bend(SITE[(k + last - 1) % last], a, b), l + bend(a, b, SITE[(k + 2) % last]), 0, tall, -0.35, 0.35, opens, { tint: [0.8, 0.78, 0.74] });
    if (gate) { const x0 = gate.s - gate.w / 2, x1 = gate.s + gate.w / 2; footprint(f, 0, x0, -0.6, 0.6); footprint(f, x1, l, -0.6, 0.6); for (const s of [x0 - 0.5, x1 + 0.5]) block(CREAM, f, s - 0.45, s + 0.45, 0, tall + 0.9, -0.6, 0.6); } else footprint(f, 0, l, -0.6, 0.6);
    const m = Math.floor(l / 1.12); // the rounded teeth along the top
    for (let j = 0; j < m; j++) {
      const c = (j + 0.5) * l / m, w = 0.42;
      for (const d of [-0.14, 0.14]) { face(CREAM, f(c - w, tall, d), f(c + w, tall, d), f(c + w, tall + 0.42, d), f(c - w, tall + 0.42, d), { from: f(c, tall, 0) }); face(CREAM, f(c - w, tall + 0.42, d), f(c + w, tall + 0.42, d), f(c, tall + 0.86, d), f(c, tall + 0.86, d), { from: f(c, tall, 0) }); }
      for (const e of [-1, 1]) { const from = f(c, tall, 0), q = (w0, y, d) => f(c + e * w0, tall + y, d); face(CREAM, q(w, 0, -0.14), q(w, 0, 0.14), q(w, 0.42, 0.14), q(w, 0.42, -0.14), { from }); face(CREAM, q(w, 0.42, -0.14), q(w, 0.42, 0.14), q(0, 0.86, 0.14), q(0, 0.86, -0.14), { from }); }
    }
  }
}

/* ---------- ground ---------- */
const LAWNS = [ // OpenStreetMap's lawns, then the western ones, placed between the mapped paths
  [[1962.7, 2208.4], [1988.6, 2209.1], [1991.4, 2235], [1996.4, 2234.3], [1997.4, 2241.4], [1997.9, 2245.2], [1966, 2250], [1966.8, 2233.3], [1962.1, 2232.8]],
  [[1995, 2217.1], [2018, 2212.4], [2023.4, 2236.6], [2015, 2238.6], [1996.6, 2234.3]],
  [[1987.3, 2205.3], [1988.3, 2136], [1999.6, 2133], [2013.4, 2194], [2000.9, 2197.6], [2001.9, 2202.8]],
  [[1919.7, 2196.3], [1959, 2196.4], [1959, 2205.3], [1919.7, 2205.1]],
  [[1962.7, 2197.1], [1984.3, 2197.3], [1984.2, 2205.4], [1962.7, 2205.2]],
  [[1920.3, 2210], [1951.4, 2210.2], [1951.2, 2241.2], [1920.3, 2241.2]],
  [[1928.6, 2149.3], [1938.8, 2147.2], [1938.8, 2181], [1928.6, 2181]],
  [[1843, 2219.5], [1866, 2219.5], [1868, 2238.4], [1843, 2243.4]],
  [[1829, 2172.5], [1876.4, 2161.8], [1875.2, 2181.5], [1830.6, 2181.5]],
  [[1845, 2200], [1864.5, 2200], [1865.4, 2207.6], [1843, 2207.6]],
].map((r) => r.map((p) => at(...p)));
// A flat area as trapezoids between the levels where its outline or a hole has a corner
function area(ring, y, mat, holes = []) {
  const levels = [...new Set([...ring.map((p) => p[1]), ...holes.flatMap((h) => [h[1], h[3]])])].sort((a, b) => a - b);
  for (let k = 0; k < levels.length - 1; k++) {
    const n0 = levels[k], n1 = levels[k + 1], m = (n0 + n1) / 2;
    if (n1 - n0 < 1e-6) continue;
    const cross = [];
    ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; if ((a[1] > m) !== (b[1] > m)) { const g = (n) => a[0] + (b[0] - a[0]) * (n - a[1]) / (b[1] - a[1]); cross.push([g(m), g(n0), g(n1)]); } });
    cross.sort((a, b) => a[0] - b[0]);
    for (let j = 0; j + 1 < cross.length; j += 2) {
      let runs = [[cross[j].slice(1), cross[j + 1].slice(1)]];
      for (const h of holes) if (m > h[1] && m < h[3]) runs = runs.flatMap(([l, r]) => (h[0] >= Math.max(...l) - 0.01 && h[2] <= Math.min(...r) + 0.01 ? [[l, [h[0], h[0]]], [[h[2], h[2]], r]] : [[l, r]]));
      for (const [l, r] of runs) face(mat, [l[0], y, -n0], [r[0], y, -n0], [r[1], y, -n1], [l[1], y, -n1]);
    }
  }
}
function ground() {
  area(SITE.slice(0, -1), 0.04, PAVING, PITS); // red sandstone slabs
  area([[1884.5, 2156.8], [1927.5, 2147.2], [1927.6, 2182.6], [1884.8, 2182.2]].map((p) => at(...p)), 0.1, CEMENT); // the zodiac terrace, grey stone
  for (const [k, r] of LAWNS.entries()) {
    area(r, 0.12, GRASS);
    blocks.push({ ring: r });
    r.forEach((a, i) => { const b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), f = towards(a[0], a[1], Math.atan2(b[0] - a[0], b[1] - a[1])); block(PALEBLOCK, f, 0, l, 0, 0.17, -0.09, 0.09, { faces: 'fblrt', tint: [0.66, 0.62, 0.58] }); void k; });
  }
  const M = (list) => list.map((p) => at(...p));
  hedge(M([[1963.6, 2209.4], [1987.6, 2210]])); hedge(M([[1920.6, 2197.2], [1958.2, 2197.3]])); hedge(M([[1920.6, 2204.3], [1958.2, 2204.5]]));
  hedge(M([[1963.6, 2198], [1983.4, 2198.2]])); hedge(M([[1963.6, 2204.4], [1983.4, 2204.5]])); hedge(M([[1929.4, 2150], [1929.4, 2180.2], [1938, 2180.2]])); hedge(M([[1988.4, 2204], [1989.3, 2137]]));
  hedge(M([[1844, 2220.3], [1865.2, 2220.3], [1867, 2237.6]])); hedge(M([[1831.4, 2180.6], [1874.4, 2180.6]])); hedge(M([[1845.8, 2200.8], [1863.8, 2200.8]]));
  fence(M([[1919.9, 2241.6], [1951.7, 2241.8], [1951.9, 2209.8], [1920.1, 2209.6], [1919.9, 2241.6]]));
}
function green(fine) {
  seed = 4242;
  const list = [[1972, 2224, 9], [1981, 2239, 10], [1986, 2216, 8], [1971, 2243, 8.5], [2004, 2222, 9], [2014, 2230, 10], [2010, 2217.6, 8], [1996, 2145, 8.5], [1993, 2163, 7.5], [2002, 2180, 9], [1995.5, 2196, 7], [1850, 2234, 9.5], [1859, 2229, 8], [1848, 2223, 7.5], [1862, 2235, 8.5], [1839, 2175.5, 9], [1852, 2172.5, 8.5], [1866, 2169.5, 9], [1833, 2214, 9.5], [1832.5, 2226, 8.5], [1830, 2200, 9], [1928, 2234, 6.5], [1944, 2216, 6]];
  for (const [mx, my, size] of list) { const [x, n] = at(mx, my); fullTree(x, -n, size, fine); blocks.push({ x, n, r: 0.45 }); }
  for (const [mx, my, az] of [[1918.6, 2199.6, -90], [1960.2, 2221, 90], [1986.4, 2170, -90], [1986.4, 2182, -90], [1900.2, 2211.3, 0], [1912, 2211.4, 0], [1895, 2184.4, 180], [1880.6, 2184, 180], [1953.4, 2229, -90], [1953.4, 2217, -90]]) { const [x, n] = at(mx, my); bench(x, n, az * RAD); }
}

/* ---------- where one can walk ---------- */
const STEP = 0.5;
function walkable(home) {
  const xs = SITE.map((p) => p[0]), ns = SITE.map((p) => p[1]), x0 = Math.floor(Math.min(...xs)), n0 = Math.floor(Math.min(...ns)), w = Math.ceil((Math.max(...xs) - x0) / STEP), h = Math.ceil((Math.max(...ns) - n0) / STEP);
  const free = new Uint8Array(w * h), mid = (i) => (i + 0.5) * STEP;
  const fill = (ring, value, grow = 0) => {
    const cell = (v, from, most) => Math.min(most, Math.max(0, Math.floor((v - from) / STEP)));
    const rows = [Math.min(...ring.map((p) => p[1])), Math.max(...ring.map((p) => p[1]))];
    for (let j = cell(rows[0], n0, h - 1); j <= cell(rows[1], n0, h - 1); j++) { // inside
      const n = n0 + mid(j), cross = [];
      ring.forEach((a, k) => { const q = ring[(k + 1) % ring.length]; if ((a[1] > n) !== (q[1] > n)) cross.push(a[0] + (n - a[1]) / (q[1] - a[1]) * (q[0] - a[0])); });
      cross.sort((a, c) => a - c);
      for (let k = 0; k + 1 < cross.length; k += 2) for (let i = cell(cross[k] + STEP / 2, x0, w); i < cell(cross[k + 1] + STEP / 2, x0, w); i++) free[j * w + i] = value;
    }
    if (grow) ring.forEach((a, k) => { // and near its edge
      const q = ring[(k + 1) % ring.length], dx = q[0] - a[0], dn = q[1] - a[1], l2 = dx * dx + dn * dn || 1e-9;
      for (let j = cell(Math.min(a[1], q[1]) - grow, n0, h - 1); j <= cell(Math.max(a[1], q[1]) + grow, n0, h - 1); j++) for (let i = cell(Math.min(a[0], q[0]) - grow, x0, w - 1); i <= cell(Math.max(a[0], q[0]) + grow, x0, w - 1); i++) {
        const x = x0 + mid(i) - a[0], n = n0 + mid(j) - a[1], t = Math.min(1, Math.max(0, (x * dx + n * dn) / l2));
        if (Math.hypot(x - dx * t, n - dn * t) < grow) free[j * w + i] = value;
      }
    });
  };
  fill(SITE.slice(0, -1), 1);
  for (const b of blocks) if (b.ring) fill(b.ring, 0, 0.55); else fill(Array.from({ length: 12 }, (_, k) => [b.x + Math.cos(k * Math.PI / 6) * b.r, b.n + Math.sin(k * Math.PI / 6) * b.r]), 0, 0.55);
  // Only what can be reached on foot from the first stand counts. Every other cell then learns its nearest one.
  const start = Math.floor((home[1] - n0) / STEP) * w + Math.floor((home[0] - x0) / STEP), from = new Int32Array(w * h).fill(-1), queue = [start], around = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  if (!free[start]) throw new Error('The first stand is blocked');
  from[start] = start;
  for (let q = 0; q < queue.length; q++) { const c = queue[q], i = c % w, j = (c - i) / w; for (const [a, b] of around.slice(0, 4)) { const I = i + a, J = j + b, k = J * w + I; if (I >= 0 && J >= 0 && I < w && J < h && free[k] && from[k] < 0) { from[k] = k; queue.push(k); } } }
  const reached = queue.length;
  for (let q = 0; q < queue.length; q++) { const c = queue[q], i = c % w, j = (c - i) / w; for (const [a, b] of around) { const I = i + a, J = j + b, k = J * w + I; if (I >= 0 && J >= 0 && I < w && J < h && from[k] < 0) { from[k] = from[c]; queue.push(k); } } }
  return { x0, n0, w, h, cell: STEP, from, reached };
}

const STANDS = { // [map x, map y, looks at x, y, tilt]
  sundial: [1916.8, 2193, 1959, 2177, 97], bowls: [1906.2, 2205.95, 1906.2, 2199, 52], zodiac: [1908.5, 2183.6, 1906, 2164, 92],
  dials: [1905.2, 2211.6, 1906.1, 2217.4, 95], small: [1893.6, 2214.4, 1884, 2221, 96], rama: [1856.6, 2190.6, 1866, 2189.2, 97], foot: [1961.4, 2142.4, 1961.4, 2165, 103],
};

// Pointed shapes are drawn as four corners with two in one place. This drops the empty triangle each leaves behind.
function lean(part) {
  const { position: p, index } = part, same = (a, b) => p[a * 3] === p[b * 3] && p[a * 3 + 1] === p[b * 3 + 1] && p[a * 3 + 2] === p[b * 3 + 2];
  let n = 0;
  for (let k = 0; k < index.length; k += 3) { const [a, b, c] = [index[k], index[k + 1], index[k + 2]]; if (same(a, b) || same(b, c) || same(a, c)) continue; index[n++] = a; index[n++] = b; index[n++] = c; }
  return { ...part, index: index.slice(0, n) };
}

onmessage = ({ data } = {}) => {
  try {
    const t0 = performance.now(), fine = !data?.phone;
    greatSundial(); smallSundial(); zodiac(); bowls(); roundDials();
    rama(1842.4, 2190, 0.5); rama(1866.2, 2189.8, 0); ramaStair(1866.6, 2185.1, Math.PI);
    hangingDiscs(); altitudeRing(); meridianWall(); smaller(); outerWall(); ground(); green(fine);
    const stands = Object.fromEntries(Object.entries(STANDS).map(([k, [a, b, c, d, tilt]]) => { const p = at(a, b), q = at(c, d); return [k, { p, to: [q[0] - p[0], q[1] - p[1]], tilt }]; }));
    const map = walkable(stands.sundial.p);
    // Visitors, drawn last and sorted by how busy it must be for them to be there. Most stand about near an instrument.
    seed = 1734;
    const people = [], spots = [[1916, 2189], [1906, 2184], [1905, 2210], [1893, 2216], [1900, 2210], [1960, 2143], [1878, 2193], [1873, 2203], [1911, 2170], [1900, 2163], [1955, 2207], [1922, 2246], [1945, 2246], [1861, 2181.8], [1853, 2196], [1985.5, 2190]].map((p) => at(...p));
    for (let k = 0; people.length < (fine ? 70 : 48) && k < 4000; k++) {
      const c = spots[Math.floor(rnd() * spots.length)], r = 1 + rnd() * 7, t = rnd() * 6.3, x = c[0] + Math.cos(t) * r, n = c[1] + Math.sin(t) * r, i = Math.floor((x - map.x0) / STEP), j = Math.floor((n - map.n0) / STEP), g = j * map.w + i;
      if (map.from[g] !== g || Object.values(stands).some((s) => Math.hypot(s.p[0] - x, s.p[1] - n) < 2.4) || people.some((p) => Math.hypot(p[1] - x, p[2] - n) < 0.7)) continue;
      people.push([rnd() * 0.95, x, n]);
    }
    people.sort((a, b) => a[0] - b[0]);
    C.fixed = 0; C.steps = [];
    for (const [need, x, n] of people) { visitor(C, x, n, fine); C.steps.push(need, C.i.length); }
    const parts = { stone: lean(S.out()), solid: lean(T.out()), holes: H.out(), small: C.out() };
    const buffers = Object.values(parts).flatMap((p) => Object.values(p).filter(ArrayBuffer.isView).map((a) => a.buffer));
    postMessage({ parts, map, stands, site: SITE, pits: PITS, ms: performance.now() - t0 }, [...buffers, map.from.buffer]);
  } catch (error) { postMessage({ error: String(error.stack ?? error) }); }
};
