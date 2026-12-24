// Masala Chowk: an illustration of an open-air food court, not a picture of the real one. A classic script for ram-niwas-worker.js.
// Its blocks, tables and paths stand where OpenStreetMap has them. The stalls, signs, food and people are made up to look typical:
// the signs name dishes, never a shop.
// c(s, y, d): s east, d south, from the middle of the court.
/* global S, T, H, solid, face, box, post, lathe, dome, slim, rnd, between, frame, footprint, tone, sub, fronts, plain, slab, fit, strip, screen, eave, FINE, GREY, bulbs, lampAt, BOTH, fullTree, hedge, CELLS, PLAIN, IRON, BLACK,
   BRICK, STALLS, SIGNS, POSTERS, SLATE, COAT, LAMP, CANVAS, TERRACE, REDBASE, GRASS, CREAM, EAVE */
/* eslint-disable no-unused-vars */
const WOOD = tone('#6B2F22').map((v) => v * 0.9), GRANITE = tone('#2A2B2D'), STEEL = solid('#C9CCCF'), WHITEWARE = solid('#EFEDE6'), PALEPOST = tone('#D8D6CF');
const eaters = []; // people who have a set place: [busy, s, d, turn, pose, y], turned like everybody: 0 south
const queue = []; // where people wait and choose: [s, d, looks at s, d]
let dishes = 0;

// Food on a table or a counter
function plate(f, s, y, d, r = 0.12) {
  const k = dishes++, food = ['#C8782B', '#E0B24A', '#9A3A22', '#E9D9B0', '#6F8A3A', '#D65F2C'].map(solid)[k % 6];
  lathe(T, f, [[y, r * 0.6, r * 0.6], [y + 0.025, r, r], [y + 0.018, r * 0.86, r * 0.86]], FINE ? 9 : 6, [WHITEWARE, WHITEWARE], { s, d });
  lathe(T, f, [[y + 0.018, r * 0.8, r * 0.8], [y + 0.05, r * 0.5, r * 0.5], [y + 0.06, 0.01, 0.01]], FINE ? 8 : 5, [food, food], { s, d });
}
const cup = (f, s, y, d, colour = '#E8B98A', h = 0.13) => { const c = solid(colour); lathe(T, f, [[y, 0.028, 0.028], [y + h, 0.04, 0.04], [y + h - 0.01, 0.001, 0.001]], 6, [c, WHITEWARE], { s, d }); };
function pan(f, s, y, d, r, food) { lathe(T, f, [[y, r * 0.45, r * 0.45], [y + r * 0.22, r * 0.9, r * 0.9], [y + r * 0.42, r, r], [y + r * 0.3, r * 0.86, r * 0.86], [y + r * 0.34, 0.01, 0.01]], FINE ? 12 : 8, [BLACK, BLACK, solid('#55585C'), solid(food)], { s, d }); }
function pot(f, s, y, d, r, h) { lathe(T, f, [[y, r * 0.92, r * 0.92], [y + h * 0.9, r, r], [y + h, r * 0.94, r * 0.94], [y + h * 1.06, r * 0.5, r * 0.5], [y + h * 1.14, 0.01, 0.01]], FINE ? 12 : 7, [STEEL, STEEL, solid('#A9ADB1'), solid('#DDE0E2')], { s, d }); }
function heap(f, s, y, d, r, colour, n = 7) { const c = solid(colour); for (let k = 0; k < n; k++) { const a = k * 2.4, e = r * Math.sqrt(k / n) * 0.8, z = 0.045 * (1 - k / n) * 2.2; lathe(T, f, [[y + z, 0.035, 0.035], [y + z + 0.035, 0.05, 0.05], [y + z + 0.075, 0.01, 0.01]], 5, [c, c], { s: s + Math.cos(a) * e, d: d + Math.sin(a) * e * 0.7 }); } }

// A row of n stalls. g: along the front of the raised walk, a to the right, b out to the court. sign: the first sign's number.
function stalls(g, n, w, sign, deep = 6.7) {
  const L = n * w, WALL = -2.05, TOP = 1.06, HEAD = 2.34, FLOOR = 0.16;
  slab(SLATE, g, 0, L, 0, FLOOR, WALL - 0.3, 0, 'flrt'); slab(COAT, g, -0.02, L + 0.02, 0.02, FLOOR + 0.005, -0.12, 0.02, 'flrt', GRANITE);
  for (let k = 0; k < n; k++) {
    const a = k * w, m = a + w / 2, l = a + 0.32, r = a + w - 0.32, kind = (k + sign) % 4, no = (sign + k) % 16;
    face(BRICK, g(a, FLOOR, WALL), g(a + w, FLOOR, WALL), g(a + w, TOP, WALL), g(a, TOP, WALL), { from: g(m, 0.5, WALL - 1) });
    for (const [p, q] of [[a, l], [r, a + w]]) { face(BRICK, g(p, TOP, WALL), g(q, TOP, WALL), g(q, HEAD, WALL), g(p, HEAD, WALL), { from: g(m, 0.5, WALL - 1) }); }
    // the opening: a dark red frame, a granite counter and the room behind it
    for (const e of [l, r]) slab(COAT, g, e - 0.05, e + 0.05, TOP, HEAD, WALL - 0.12, WALL + 0.06, 'flr', WOOD);
    slab(COAT, g, l, r, HEAD - 0.08, HEAD, WALL - 0.12, WALL + 0.06, 'fu', WOOD);
    slab(COAT, g, l - 0.1, r + 0.1, TOP, TOP + 0.05, WALL - 0.5, WALL + 0.34, 'flrtu', GRANITE);
    const back = WALL - 1.9, lit = { lit: 1 };
    fit(STALLS[kind], g(l - 0.2, 0.62, back), g(r + 0.2, 0.62, back), g(r + 0.2, 2.75, back), g(l - 0.2, 2.75, back), [0, 0, 1, 0.8], { ...lit, from: g(m, 1, back - 1) });
    for (const [e, way] of [[l - 0.2, 1], [r + 0.2, -1]]) face(CREAM, g(e, 0.6, back), g(e, 0.6, WALL), g(e, 2.75, WALL), g(e, 2.75, back), { ...lit, from: g(e - way, 1, back) });
    face(CREAM, g(l - 0.2, 2.75, back), g(r + 0.2, 2.75, back), g(r + 0.2, 2.75, WALL), g(l - 0.2, 2.75, WALL), { ...lit, under: true });
    slab(LAMP, g, m - 0.75, m + 0.75, 2.66, 2.72, WALL - 0.8, WALL - 0.74, 'fbu');
    slab(COAT, g, l - 0.2, r + 0.2, 0.86, 0.92, back, back + 0.62, 'ft', [0.42, 0.43, 0.44]);
    fit(STALLS[kind], g(l + 0.05, 0.3 + FLOOR, WALL + 0.02), g(r - 0.05, 0.3 + FLOOR, WALL + 0.02), g(r - 0.05, TOP - 0.02, WALL + 0.02), g(l + 0.05, TOP - 0.02, WALL + 0.02), [0, 0.845, 1, 1], { from: g(m, 0.5, WALL - 1), lit: 0.8 }); // the glass front with trays behind it
    slab(COAT, g, l, r, 0.3 + FLOOR - 0.04, 0.3 + FLOOR + 0.02, WALL, WALL + 0.05, 'ftu', [0.5, 0.5, 0.5]);
    // the sign, tilted a little down, and the wall over it
    const cell = SIGNS[no >> 3], v = no % 8;
    fit(cell, g(a + 0.1, HEAD + 0.02, WALL + 0.16), g(a + w - 0.1, HEAD + 0.02, WALL + 0.16), g(a + w - 0.1, HEAD + 0.47, WALL + 0.24), g(a + 0.1, HEAD + 0.47, WALL + 0.24), [0.003, v / 8 + 0.002, 0.997, (v + 1) / 8 - 0.002], { from: g(m, 2, WALL - 1), lit: 1 });
    slab(COAT, g, a + 0.08, a + w - 0.08, HEAD, HEAD + 0.5, WALL, WALL + 0.14, 'lrtu', [0.3, 0.28, 0.24]);
    face(BRICK, g(a, HEAD, WALL), g(a + w, HEAD, WALL), g(a + w, 3.35, WALL), g(a, 3.35, WALL), { from: g(m, 0.5, WALL - 1) });
    // a picture board on every other pier, a tube light under the eave
    { const p = (no * 5) % 6, x = p % 3, y = p > 2 ? 1 : 0; fit(POSTERS, g(a - 0.27, 1.12, WALL + 0.07), g(a + 0.27, 1.12, WALL + 0.07), g(a + 0.27, 2.02, WALL + 0.07), g(a - 0.27, 2.02, WALL + 0.07), [x / 3 + 0.004, y / 2 + 0.004, (x + 1) / 3 - 0.004, (y + 1) / 2 - 0.004], { from: g(a, 1, WALL - 1), lit: 0.7 }); }
    slab(LAMP, g, m - 0.62, m + 0.62, 2.95, 3.0, -0.52, -0.46, 'fbu'); lampAt(g, m, 2.92, -0.5, 0.55); lampAt(g, m, 2.5, WALL - 0.7, 0.8);
    // on the counter
    const y = TOP + 0.05, z = WALL + 0.02;
    if (kind === 0) { pan(g, l + 0.55, y + 0.06, z - 0.05, 0.34, '#D28A2E'); heap(g, l + 1.25, y, z + 0.05, 0.2, '#D9973F', FINE ? 9 : 5); plate(g, r - 0.75, y, z + 0.12); plate(g, r - 0.42, y, z + 0.1); }
    if (kind === 1) { pot(g, l + 0.42, y, z - 0.1, 0.2, 0.34); pot(g, l + 0.92, y, z - 0.14, 0.17, 0.26); heap(g, r - 0.8, y, z + 0.04, 0.24, '#E8C46A', FINE ? 11 : 6); plate(g, r - 0.32, y, z + 0.1); }
    if (kind === 2) { for (let q = 0; q < 5; q++) cup(g, l + 0.35 + q * 0.17, y, z + 0.1, ['#F2D7B4', '#E79A3C', '#D9627E', '#F0E6CE', '#8FB04A'][q], 0.17); lathe(T, g, [[y, 0.13, 0.13], [y + 0.32, 0.17, 0.17], [y + 0.34, 0.1, 0.1]], 9, [solid('#B8643A'), solid('#D8C9A8')], { s: r - 0.5, d: z }); heap(g, r - 1.05, y, z, 0.16, '#E8902C', 7); }
    if (kind === 3) { lathe(T, g, [[y, 0.42, 0.42], [y + 0.07, 0.44, 0.44], [y + 0.075, 0.01, 0.01]], FINE ? 16 : 9, [BLACK, solid('#34363A')], { s: l + 0.62, d: z - 0.04 }); lathe(T, g, [[y + 0.078, 0.3, 0.3], [y + 0.084, 0.01, 0.01]], FINE ? 14 : 8, [solid('#E3BE78')], { s: l + 0.62, d: z - 0.04 }); plate(g, r - 0.85, y, z + 0.1); plate(g, r - 0.45, y, z + 0.08); pot(g, l + 1.42, y, z - 0.12, 0.15, 0.24); }
    for (let q = 0; q < 3; q++) cup(g, r - 0.12 - q * 0.09, y, z + 0.22, q % 2 ? '#C4412E' : '#D9A92E', 0.16); // sauces
    if (k % 3 === 1) { box(T, g, a + 0.5, a + 1.3, 2.98, 3.24, WALL, WALL + 0.22, WHITEWARE, { faces: 'flrbu' }); for (let q = 0; q < 4; q++) box(T, g, a + 0.54, a + 1.0, 3.02 + q * 0.05, 3.035 + q * 0.05, WALL + 0.22, WALL + 0.225, IRON, { faces: 'f' }); }
    eaters.push([0.08 + ((k * 7 + sign) % 9) * 0.05, ...cook(g, m + (k % 2 ? 0.45 : -0.4), WALL - 0.72)]);
    queue.push(...[[m - 0.5, WALL + 0.95], [m + 0.45, WALL + 1.1], [m + 0.1, WALL + 2.9]].map(([p, q]) => { const A = g(p, 0, q), B = g(m, 0, WALL); return [A[0], A[2], B[0], B[2]]; }));
  }
  // ends, back and the roof with its painted board
  for (const [e, way] of [[0, 1], [L, -1]]) { face(BRICK, g(e, 0, -deep), g(e, 0, WALL), g(e, 3.3, WALL), g(e, 3.3, -deep), { from: g(e + way, 1, -3) }); }
  face(BRICK, g(0, 0, -deep), g(L, 0, -deep), g(L, 3.1, -deep), g(0, 3.1, -deep), { from: g(L / 2, 1, -1) });
  const rise = (b) => 3.02 + (0.55 - b) * 0.17, P = [[0.55, rise(0.55)], [-deep / 2, rise(-deep / 2)], [-deep - 0.3, 3.05]];
  for (let k = 0; k < 2; k++) { const [[b0, y0], [b1, y1]] = [P[k], P[k + 1]]; face(EAVE, g(-0.3, y0 + 0.1, b0), g(L + 0.3, y0 + 0.1, b0), g(L + 0.3, y1 + 0.1, b1), g(-0.3, y1 + 0.1, b1), { from: g(L / 2, 0, (b0 + b1) / 2), tint: [0.95, 0.6, 0.5] }); }
  face(COAT, g(-0.3, P[0][1], 0.55), g(L + 0.3, P[0][1], 0.55), g(L + 0.3, rise(WALL), WALL), g(-0.3, rise(WALL), WALL), { under: true, tint: [0.55, 0.5, 0.45] });
  strip(g, 2, -0.3, L + 0.3, P[0][1] - 0.16, P[0][1] + 0.14, 0.56, { lit: 0.5, from: g(L / 2, 3, -3) });
  for (const [e, way] of [[-0.3, 1], [L + 0.3, -1]]) { face(COAT, g(e, 2.95, 0.55), g(e, 3.05, -deep - 0.3), g(e, P[1][1] + 0.1, -deep / 2), g(e, P[0][1] + 0.12, 0.55), { from: g(e + way, 3, -2), tint: tone('#B8546B').map((v) => v * 0.8) }); }
  for (let k = 0; k <= n; k++) { const a = Math.min(L - 0.06, Math.max(0.06, k * w)); slim(S, () => slab(COAT, g, a - 0.045, a + 0.045, FLOOR, rise(-0.12), -0.165, -0.075, 'flrb', PALEPOST)); if (k < n && k % 2) flower(g, a + w / 2, -0.4); }
  footprint(g, 0, L, -deep, WALL + 0.1);
}
const cook = (g, a, b) => { const p = g(a, 0, b), q = g(a, 0, b + 1); return [p[0], p[2], Math.atan2(q[0] - p[0], q[2] - p[2]), 'cook', 0.12]; };
function flower(g, a, b) { // a clay pot hung under the eave
  slim(T, () => post(T, g, a, b, 2.72, 2.98, 0.006, 0.006, 4, BLACK, { cap: false }));
  lathe(T, g, [[2.46, 0.07, 0.07], [2.62, 0.13, 0.13], [2.63, 0.1, 0.1]], 8, [solid('#A8532F'), solid('#5A3A28')], { s: a, d: b });
  for (let k = 0; k < (FINE ? 5 : 3); k++) { const t = k * 1.3 + a, x = Math.cos(t) * 0.16, z = Math.sin(t) * 0.16; H.quad(g(a + x - 0.14, 2.5, b + z), g(a + x + 0.14, 2.5, b + z), g(a + x + 0.14, 2.78, b + z), g(a + x - 0.14, 2.78, b + z), CELLS.leaves, solid('#CFE0A0')); }
}

// Brick table with a black granite top and four brick seats. People sit on the seats.
function table(f, busy) {
  slab(COAT, f, -0.78, 0.78, 0.68, 0.75, -0.46, 0.46, 'flrbtu', GRANITE);
  bricks(f, -0.5, 0.5, 0, 0.68, -0.28, 0.28);
  for (const a of BOTH) for (const b of BOTH) {
    const s = a * 0.42, d = b * 0.86;
    bricks(f, s - 0.22, s + 0.22, 0, 0.4, d - 0.19, d + 0.19); slab(COAT, f, s - 0.25, s + 0.25, 0.4, 0.45, d - 0.22, d + 0.22, 'flrbt', GRANITE);
    const need = busy + rnd() * 0.5, p = f(s, 0, d + b * 0.04), q = f(s, 0, 0);
    if (rnd() < 0.72) { eaters.push([need, p[0], p[2], Math.atan2(q[0] - p[0], q[2] - p[2]), 'sit', 0]); const o = [f, a * 0.42, 0.75, b * 0.24]; if (rnd() < 0.8) plate(...o); else cup(...o); if (rnd() < 0.5) cup(f, a * 0.62, 0.75, b * 0.3, rnd() < 0.5 ? '#E9C9A2' : '#D98A3A'); }
  }
}
const bricks = (f, s0, s1, y0, y1, d0, d1) => { for (const [g, w] of Object.values(fronts(f, s0, s1, d0, d1))) face(BRICK, g(0, y0, 0.002), g(w, y0, 0.002), g(w, y1, 0.002), g(0, y1, 0.002), { from: g(w / 2, y0, -0.2) }); };

// A large square umbrella on a white pole, the cloth hanging a little between its ribs
function umbrella(f, half = 2.75) {
  const y = 2.72, top = 3.62, N = 8;
  bricks(f, -0.4, 0.4, 0, 0.45, -0.4, 0.4); slab(COAT, f, -0.44, 0.44, 0.45, 0.5, -0.44, 0.44, 'flrbt', GRANITE); footprint(f, -0.42, 0.42, -0.42, 0.42);
  slim(T, () => post(T, f, 0, 0, 0.5, top, 0.055, 0.045, 8, WHITEWARE, { cap: false }));
  const rim = (k) => { const a = k / N * Math.PI * 2 + Math.PI / 4, e = k % 2 ? 1 : Math.SQRT2; return [Math.cos(a) * half * e, y, Math.sin(a) * half * e]; }; // corners, and the middles of the sides
  const mid = (k, t, sag) => { const r = rim(k); return f(r[0] * t, y + (top - y) * (1 - t) - sag, r[2] * t); };
  for (let k = 0; k < N; k++) {
    const from = f(0, 0, 0), a = rim(k), b = rim(k + 1), shade = 0.86 + 0.14 * (k % 3) / 2;
    face(CANVAS, mid(k, 0.55, 0.05), mid(k + 1, 0.55, 0.05), f(0, top, 0), f(0, top, 0), { from, low: shade, high: shade });
    face(CANVAS, f(...a), f(...b), mid(k + 1, 0.55, 0.05), mid(k, 0.55, 0.05), { from, low: shade, high: shade });
    face(CANVAS, f(a[0], y - 0.26, a[2]), f(b[0], y - 0.26, b[2]), f(...b), f(...a), { from, low: shade * 0.92, high: shade * 0.96 });
    if (FINE) { const q = mid(k, 0.62, 0.09); slim(T, () => T.quad(f(0, top - 0.78, 0), f(0, top - 0.75, 0), [q[0], q[1] + 0.02, q[2]], q, PLAIN, STEEL)); }
  }
  for (const a of BOTH) table(sub(f, a * 1.5, (rnd() - 0.5) * 0.3, Math.PI / 2 + a * 0.06), 0.05 + rnd() * 0.3);
}

function lampPost(f, s, d, h = 4.4) {
  slim(T, () => { post(T, f, s, d, 0, 0.9, 0.09, 0.06, 8, BLACK, { cap: false }); post(T, f, s, d, 0.9, h, 0.045, 0.035, 6, BLACK, { cap: false }); });
  box(T, f, s - 0.5, s + 0.5, h - 0.1, h - 0.06, d - 0.02, d + 0.02, BLACK);
  for (const e of BOTH) { plain(LAMP, () => lathe(S, f, [[h - 0.4, 0.05, 0.05], [h - 0.32, 0.13, 0.13], [h - 0.18, 0.13, 0.13], [h - 0.1, 0.04, 0.04]], 8, [GREY, GREY, GREY], { s: s + e * 0.46, d })); lampAt(f, s + e * 0.46, h - 0.25, d, 0.9); }
  footprint(f, s - 0.06, s + 0.06, d - 0.06, d + 0.06);
}
function bin(f, s, d, colour) { const c = solid(colour); lathe(T, f, [[0.12, 0.24, 0.2], [0.85, 0.29, 0.25], [1.0, 0.24, 0.2], [1.06, 0.02, 0.02]], 9, [c, c, solid('#22301F')], { s, d }); for (const e of BOTH) box(T, f, s + e * 0.31 - 0.02, s + e * 0.31 + 0.02, 0, 0.95, d - 0.02, d + 0.02, BLACK); footprint(f, s - 0.3, s + 0.3, d - 0.24, d + 0.24); }
function planter(f, s, d, size) { // a small tree in a brick bed
  bricks(f, s - 0.7, s + 0.7, 0, 0.5, d - 0.7, d + 0.7); slab(COAT, f, s - 0.74, s + 0.74, 0.5, 0.55, d - 0.74, d + 0.74, 'flrb', GRANITE); slab(GRASS, f, s - 0.7, s + 0.7, 0.5, 0.53, d - 0.7, d + 0.7, 't'); footprint(f, s - 0.72, s + 0.72, d - 0.72, d + 0.72);
  const p = f(s, 0, d); fullTree(p[0], p[2], size, false);
}
function board(f, s, d, p) { // a picture board on legs
  const g = sub(f, s, d), x = p % 3, y = p > 2 ? 1 : 0;
  for (const e of BOTH) box(T, g, e * 0.32 - 0.02, e * 0.32 + 0.02, 0, 1.5, -0.03, 0.01, BLACK);
  fit(POSTERS, g(-0.3, 0.45, 0.02), g(0.3, 0.45, 0.02), g(0.3, 1.45, 0.02), g(-0.3, 1.45, 0.02), [x / 3 + 0.004, y / 2 + 0.004, (x + 1) / 3 - 0.004, (y + 1) / 2 - 0.004], { from: g(0, 1, -1) });
  box(T, g, -0.3, 0.3, 0.45, 1.45, -0.03, 0.0, BLACK, { faces: 'blrt' }); footprint(g, -0.34, 0.34, -0.06, 0.06);
}

function chowk(c) {
  dishes = 0;
  // the floor of the court and its three blocks of stalls, as mapped
  face(SLATE, c(-19, 0.1, 21.8), c(21.2, 0.1, 21.8), c(21.2, 0.1, -20.5), c(-19, 0.1, -20.5));
  const N = sub(c, -11.2, -13.6), E = sub(c, 13.75, -12.4, -Math.PI / 2);
  stalls(sub(N, 0, 0, 0, 0.1), 7, 24.1 / 7, 0); stalls(sub(sub(c, -12.2, 14.6, Math.PI / 2), 0, 0, 0, 0.1), 8, 27.4 / 8, 7); stalls(sub(E, 0, 0, 0, 0.1), 7, 25.3 / 7, 15);
  const g = sub(c, 0, 0, 0, 0.1);
  // eight umbrellas over the mapped tables
  for (const [mx, my, turn] of [[1538.7, 606.8, 0.55], [1537, 598.5, 0], [1546.3, 605.2, 0.08], [1553.7, 603.6, 0.08], [1552.1, 595.2, -0.15], [1550.4, 587.1, 0], [1543, 588.6, 0], [1535.5, 590, 0]]) { const [x, n] = [mx - 1543.7, my - 598], s = x * 0.9826 - n * 0.186, d = -(x * 0.186 + n * 0.9826); umbrella(sub(g, s, d, turn), 2.6); }
  planter(g, 0.6, -0.4, 4.6); planter(g, -9.6, 12.6, 4.2); planter(g, 11.4, 9.0, 4.2); planter(g, -4.6, -11.0, 4.0);
  lampPost(g, -7.6, 4.3); lampPost(g, 5.2, 4.6); lampPost(g, 2.4, -9.7); lampPost(g, -10.2, -10.4); lampPost(g, 1.6, 16.2); lampPost(g, -14.5, 21);
  for (const [s, d, k] of [[-10.4, 14.4, '#2E7D3C'], [-9.7, 14.4, '#2A5FA5'], [12, 13.2, '#2E7D3C'], [12.7, 13.2, '#2A5FA5'], [11.9, -11.6, '#2E7D3C']]) bin(g, s, d, k);
  board(sub(g, -7.9, 14.9, 0.2), 0, 0, 0); board(sub(g, 8.4, 14.2, -0.25), 0, 0, 3); board(sub(g, 11.6, -6, -1.4), 0, 0, 1);
  // two small square kiosks at the way in, drawn plain: what they are is not known
  for (const [s, d] of [[10.35, 25.2], [-7.5, 24.9]]) {
    const k = sub(g, s, d);
    for (const [e, w] of Object.values(fronts(k, -3.3, 3.3, -3.3, 3.3))) { face(BRICK, e(0, 0, 0), e(w, 0, 0), e(w, 1.0, 0), e(0, 1.0, 0), { from: e(w / 2, 1, -1) }); screen(CREAM, e, 0, w, 1.0, 3.1, -0.2, 0, [1.3, 3.3, 5.3].map((q) => ({ s: q, w: 1.3, y: 1.25, spring: 2.1, tip: 2.6, fill: { mat: 2, b: -0.1, lit: 0.7 } })), { back: null, ends: '', mould: 0.1 }); strip(e, 2, -0.6, w + 0.6, 2.95, 3.2, 0.62, { lit: 0.4, from: e(w / 2, 3, -1) }); face(EAVE, e(-0.62, 3.2, 0.62), e(w + 0.62, 3.2, 0.62), e(w / 2, 4.9, -w / 2), e(w / 2, 4.9, -w / 2), { from: e(w / 2, 0, -1), tint: [0.95, 0.6, 0.5] }); face(COAT, e(-0.62, 2.96, 0.62), e(w + 0.62, 2.96, 0.62), e(w, 3.1, 0), e(0, 3.1, 0), { under: true, tint: [0.5, 0.45, 0.4] }); }
    footprint(k, -3.3, 3.3, -3.3, 3.3);
  }
  // brick walls with planting close the corners
  for (const [a, b] of [[[-14.3, -12.7], [-11.2, -15.7]], [[12.9, -15.7], [15.8, -12.4]], [[21.1, 13.2], [21.1, 21.6]], [[13.9, 21.9], [21.1, 21.6]], [[-3.9, 21.9], [7, 21.9]], [[-19, 21.9], [-10.9, 21.9]]]) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), e = sub(g, a[0], a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0]));
    bricks(e, 0, l, 0, 1.5, -0.14, 0.14); slab(COAT, e, -0.05, l + 0.05, 1.5, 1.58, -0.19, 0.19, 'flrbt', GRANITE); footprint(e, 0, l, -0.15, 0.15);
  }
}
