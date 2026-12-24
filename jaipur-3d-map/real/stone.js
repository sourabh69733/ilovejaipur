// Stone walls, arches, lawns' hedges, railings and trees for the workers that build a place from a sheet of stone pictures.
// A classic script, loaded with importScripts after kit.js. Its names are global in the worker. The worker says which number
// each finish has: WHITE (inside niches), HEDGE and PALEBLOCK (the band round an opening).
// Axes: metres, x east, y up, z south. n is metres north of the place's middle, so z = -n.
/* global CELLS, rnd, between, solid, BLACK, GOLD, Kit, frame, PLAIN, post, lathe, WHITE, HEDGE, PALEBLOCK */
/* eslint-disable no-unused-vars */
const S = new Kit(), T = new Kit(), H = new Kit(); // stone, coloured parts, parts with holes
const blocks = []; // what nobody can walk through: { ring } or { x, n, r }, in [x, n]
const ONE = [0.8, 0.8, 0.8]; // tint that leaves a picture as it is

// A stone face. Its picture is laid in metres: along the wall and down it, or east and south on level faces.
// Which side is the outside matters for shadows. A box or wall in a frame knows it from its corners' order. Other faces say it:
// from: a point behind the face, to: a point in front of it, under: it looks down. Level ones look up if nothing is said.
let flood = 1; // how much of the night's floodlight reaches what is built next
let mirrored = false; // building in a frame that is a mirror image, where corners run the other way round
const turned = (f) => { const o = f(0, 0, 0), [s, y, d] = [f(1, 0, 0), f(0, 1, 0), f(0, 0, 1)].map((q) => q.map((v, k) => v - o[k])); return (s[1] * y[2] - s[2] * y[1]) * d[0] + (s[2] * y[0] - s[0] * y[2]) * d[1] + (s[0] * y[1] - s[1] * y[0]) * d[2] < 0; };
function face(mat, a, b, c, d, { tint = ONE, low = 1, high = 1, uv, stain = 0, from, to, under, normals, lit = flood } = {}) { // stain: how weathered its top edge is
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
  S.quad(a, b, c, d, 0, tint, { uvs: uv.map(([p, q]) => [p / 256, q / 256]), low, high, lit, normal: n, normals });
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
// A frame whose s runs along compass angle az (0 north, clockwise) and d to the right of it
const towards = (x, n, az = 0) => { const s = Math.sin(az), c = Math.cos(az); return (a, y, d) => [x + s * a + c * d, y, -(n + c * a - s * d)]; };
function fence(line) {
  for (let k = 0; k < line.length - 1; k++) {
    const [a, b] = [line[k], line[k + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), f = towards(a[0], a[1], Math.atan2(b[0] - a[0], b[1] - a[1])), n = Math.max(1, Math.round(l / 2.2));
    for (let j = 0; j <= n; j++) { post(T, f, l * j / n, 0, 0, 1.12, 0.035, 0.035, 4, BLACK, { cap: false }); post(T, f, l * j / n, 0, 1.12, 1.2, 0.05, 0.02, 5, GOLD, { cap: false }); }
    for (const y of [0.12, 0.78, 1.05]) T.quad(f(0, y, 0), f(l, y, 0), f(l, y + 0.045, 0), f(0, y + 0.045, 0), PLAIN, BLACK);
    for (let s = 0.16; s < l; s += 0.16) T.quad(f(s - 0.012, 0.12, 0), f(s + 0.012, 0.12, 0), f(s + 0.012, 0.8, 0), f(s - 0.012, 0.8, 0), PLAIN, BLACK);
    footprint(f, 0, l, -0.12, 0.12);
  }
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
// Pointed shapes are drawn as four corners with two in one place. This drops the empty triangle each leaves behind.
function lean(part) {
  const { position: p, index } = part, same = (a, b) => p[a * 3] === p[b * 3] && p[a * 3 + 1] === p[b * 3 + 1] && p[a * 3 + 2] === p[b * 3 + 2];
  let n = 0;
  for (let k = 0; k < index.length; k += 3) { const [a, b, c] = [index[k], index[k + 1], index[k + 2]]; if (same(a, b) || same(b, c) || same(a, c)) continue; index[n++] = a; index[n++] = b; index[n++] = c; }
  return { ...part, index: index.slice(0, n) };
}
// For a phone: puts the triangles in order so that neighbours can be drawn together, in lists of at most `most`, and what is behind
// you can be left out. pieces: [first index, how many, x, y, z, radius, how many from afar] each, largest triangles first. The same for the shadows, without triangles under
// `least` square metres, which are smaller than a dot of the phone's shadow picture.
function cutUp(part, most = 7300, least = 0.1) {
  const { position: p, index } = part, n = index.length / 3, middles = new Float32Array(n * 3), areas = new Float32Array(n);
  for (let k = 0; k < n; k++) {
    const [a, b, c] = [index[k * 3] * 3, index[k * 3 + 1] * 3, index[k * 3 + 2] * 3], u = [0, 1, 2].map((e) => p[b + e] - p[a + e]), v = [0, 1, 2].map((e) => p[c + e] - p[a + e]);
    for (let e = 0; e < 3; e++) middles[k * 3 + e] = (p[a + e] + p[b + e] + p[c + e]) / 3;
    areas[k] = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
  }
  const order = (list) => {
    const out = new index.constructor(list.length * 3), pieces = [];
    let at = 0;
    const split = (some) => {
      const low = [1e9, 1e9, 1e9], high = [-1e9, -1e9, -1e9];
      for (const k of some) for (let q = 0; q < 3; q++) for (let e = 0; e < 3; e++) { const v = p[index[k * 3 + q] * 3 + e]; low[e] = Math.min(low[e], v); high[e] = Math.max(high[e], v); }
      if (some.length > most) {
        const e = high[0] - low[0] > high[2] - low[2] ? 0 : 2, half = some.length >> 1;
        some.sort((a, b) => middles[a * 3 + e] - middles[b * 3 + e]);
        split(some.slice(0, half)); split(some.slice(half));
        return;
      }
      some.sort((a, b) => areas[b] - areas[a]);
      pieces.push([at, some.length * 3, ...low.map((v, e) => (v + high[e]) / 2), Math.hypot(...low.map((v, e) => high[e] - v)) / 2, some.filter((k) => areas[k] >= 0.03).length * 3]);
      for (const k of some) for (let q = 0; q < 3; q++) out[at++] = index[k * 3 + q];
    };
    if (list.length) split(list);
    return [out, pieces];
  };
  const all = Uint32Array.from({ length: n }, (_, k) => k), [first, pieces] = order(all), [castIndex, castPieces] = order(all.filter((k) => areas[k] >= least));
  return { ...part, index: first, pieces, castIndex, castPieces };
}
