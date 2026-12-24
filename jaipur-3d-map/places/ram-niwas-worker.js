// Builds Albert Hall, the paths of Ram Niwas Garden round it, and Masala Chowk, as one area to walk in. Runs in a worker.
// Axes: metres, x east, y up, z south, from the map point MIDDLE on the ground. n is metres north of it, so z = -n.
// Outlines, roads, paths and lawns are OpenStreetMap's. The hall's sizes are read from photos (ram-niwas/hall.js). Masala Chowk
// is an illustration (ram-niwas/chowk.js). What stands in the garden, and its edges, are drawn to look typical.
/* global cutUp, seed:writable, rnd, between, solid, BLACK, IRON, Kit, frame, box, post, lathe, barricades, walkmap, S, T, H, J, blocks, face, area, footprint, towards, fence, fullTree, hedge, lean,
   FINE:writable, GREY, sub, plain, slab, fit, strip, screen, eave, rail, column, cheek, hall, chowk, lampPost, bulbs, lampAt, eaters, queue, BOTH, tone, fronts, steps, CARVED,
   BARRED, BLOCKS, BRICK, MARBLE, PLAZA, TERRACE, REDBASE, GRASS, PATH, COAT, CREAM, LAMP, TILES, EAVE, SOFFIT, SLATE, WHITEDOME, PLAIN, flood:writable */
importScripts('../real/paint.js', '../real/kit.js', 'ram-niwas/shapes.js', '../real/stone.js', '../real/walkmap.js', 'ram-niwas/hall.js', 'ram-niwas/chowk.js');

const MIDDLE = [1480, 690], GROUND = 0.04, UP = 1.1; // UP: how high the hall's terrace is
const at = (mx, my) => [mx - MIDDLE[0], my - MIDDLE[1]]; // map metres to [x, n]
const lift = (f, y) => (s, h, d) => { const q = f(s, h, d); q[1] += y; return q; };
// The hall: s to the viewer's right as one faces its front, d out of the front, which looks a little east of north
const HALL = lift(frame(1434.67 - MIDDLE[0], -(749.68 - MIDDLE[1]), -0.97851, -0.2062), GROUND + UP);
const CHOWK = lift(frame(1543.7 - MIDDLE[0], -(598 - MIDDLE[1]), 0.9826, 0.186), GROUND); // s east, d south
const flat = (f, s, d) => { const [x, , z] = f(s, 0, d); return [x, -z]; }, inHall = (s, d) => flat(HALL, s, d), inChowk = (s, d) => flat(CHOWK, s, d);

// The ring road's middle line, clockwise from the north-west, then the lines beside it
const ROAD = [[1394.1, 817.6], [1418.7, 826.4], [1434.4, 828.5], [1450.2, 828], [1470.7, 820], [1484.2, 810.5], [1494.9, 798.1], [1503, 781.3], [1506.7, 762.2], [1505.9, 742.2], [1499.6, 709.8], [1475.6, 601.4], [1474.1, 594.4], [1472.1, 585.5]].map((p) => at(...p));
function beside(line, off) { // positive: to the right of the way it runs, here the garden's side
  return line.map((p, k) => {
    const a = line[Math.max(0, k - 1)], b = line[Math.min(line.length - 1, k + 1)], u = (q, r) => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; return [(r[0] - q[0]) / l, (r[1] - q[1]) / l]; }, d1 = k ? u(a, p) : u(p, b), d2 = k < line.length - 1 ? u(p, b) : u(a, p), m = [d1[0] + d2[0], d1[1] + d2[1]], l = Math.hypot(...m), n = [m[1] / l, -m[0] / l], q = off / Math.max(0.5, n[0] * d1[1] - n[1] * d1[0]);
    return [p[0] + n[0] * q, p[1] + n[1] * q];
  });
}
const KERB = beside(ROAD, 5.4), CROSS = at(1474.1, 594.4), along = (t, w) => [CROSS[0] + 0.979 * t + 0.203 * w, CROSS[1] - 0.203 * t + 0.979 * w]; // t: metres east of the ring road, w: north of the lane to Masala Chowk
const LAST = 11; // the kerb's point by the south-east lawn's end; from there the walk runs beside the road to the crossing
const kerbRun = KERB.slice(1, 12), gardenRun = beside(ROAD.slice(10, 13), 18.7);
// The edge of what one can walk, clockwise from the hall's north-west corner
const OUTLINE = [
  inHall(42.4, 60.5), ...kerbRun, along(-5.6, 5.1), along(5.6, 5.1), inChowk(-19.1, 13), inChowk(-19.1, -20.6), inChowk(21.6, -20.6), inChowk(21.6, 22.6), inChowk(-19.1, 22.6), along(5.6, -4.9), along(-19.4, -4.6), gardenRun[1], gardenRun[0], inHall(-45.6, -27.9), inHall(-42.4, -27.9), inHall(-42.4, -33.5), inHall(42.4, -33.5),
];

/* ---------- the forecourt ---------- */
function forecourt() {
  const f = HALL, g = lift(HALL, -UP), W = 6.7, D0 = 44.3, D1 = 46.8;
  // the terrace the hall stands on
  for (const [a, b, c, d] of [[-42, 42, -33, D0], [-42, -W, D0, D1], [W, 42, D0, D1]]) face(TERRACE, f(a, 0, d), f(b, 0, d), f(b, 0, c), f(a, 0, c), { lit: 0.35 });
  const E0 = -27.2, E1 = -21.6; // the way down on the garden side, where the mapped path runs
  flood = 0.06;
  steps(TERRACE, f, -W, W, -UP, 0, D0, 0.42, 6);
  steps(TERRACE, sub(f, -42, 0, -Math.PI / 2), E0, E1, -UP, 0, 0, 0.4, 6);
  for (const s of [E0 - 0.17, E1 + 0.17]) cheek(REDBASE, sub(f, -42, 0, -Math.PI / 2), s, 0.06, 2.4, -UP, 0);
  for (const q of BOTH) {
    const [a, b] = q > 0 ? [W, 42] : [-42, -W];
    face(REDBASE, g(a, 0, D1), g(b, 0, D1), g(b, UP - 0.1, D1), g(a, UP - 0.1, D1), { from: g(0, 0, 0) }); slab(TERRACE, g, a, b, UP - 0.12, UP + 0.02, D1 - 0.35, D1 + 0.08, 'ft');
    rail(f, q > 0 ? [[W + 1.4, D1 - 0.16], [41.9, D1 - 0.16]] : [[-41.9, D1 - 0.16], [-W - 1.4, D1 - 0.16]], 0.02, 0.85);
    // the cheeks of the steps, and a carved post with five globes on each
    slab(MARBLE, g, q * (W + 0.7) - 0.7, q * (W + 0.7) + 0.7, 0, UP + 0.14, D0 - 0.2, D1 + 0.35, 'flrbt', GREY, 0.04);
    footprint(g, q * (W + 0.7) - 0.7, q * (W + 0.7) + 0.7, D0 - 0.2, D1 + 0.35);
    rail(f, [[q * (W + 0.12), D1 - 0.1], [q * (W + 0.12), D0 - 0.08], [q * (W + 1.32), D0 - 0.08], [q * (W + 1.32), D1 - 0.16]], 0.14, 0.78, { gap: 1.3 });
    const p = sub(f, q * 7.4, D1 - 0.55), Y = 0.14;
    slab(MARBLE, p, -0.42, 0.42, Y, Y + 0.7, -0.42, 0.42, 'flrbt', GREY, 0.3); for (const [e] of Object.values(fronts(p, -0.42, 0.42, -0.42, 0.42))) face(CARVED, e(0.08, Y + 0.08, 0.01), e(0.76, Y + 0.08, 0.01), e(0.76, Y + 0.62, 0.01), e(0.08, Y + 0.62, 0.01), { from: e(0.4, 1, -1), lit: 0.3 });
    plain(WHITEDOME, () => lathe(S, p, [[Y + 0.7, 0.4, 0.4], [Y + 0.78, 0.36, 0.36], [Y + 0.85, 0.27, 0.27], [Y + 1.2, 0.3, 0.3], [Y + 1.26, 0.34, 0.34], [Y + 1.32, 0.27, 0.27], [Y + 1.7, 0.27, 0.27], [Y + 1.76, 0.33, 0.33], [Y + 1.82, 0.26, 0.26], [Y + 2.2, 0.26, 0.26], [Y + 2.28, 0.34, 0.34], [Y + 2.42, 0.36, 0.36], [Y + 2.5, 0.46, 0.46], [Y + 2.62, 0.48, 0.48], [Y + 2.63, 0.01, 0.01]], 8, Array(14).fill([0.66, 0.57, 0.45])), 0.35);
    post(T, p, 0, 0, Y + 2.6, Y + 3.82, 0.09, 0.05, 6, BLACK, { cap: false });
    for (let k = 0; k < 5; k++) {
      const a5 = k * Math.PI / 2 + 0.4, r = k < 4 ? 0.72 : 0, y = Y + (k < 4 ? 3.42 : 4.06), s = Math.cos(a5) * r, d = Math.sin(a5) * r, R = 0.26;
      if (k < 4) { const h = sub(p, 0, 0, -a5); for (const [x0, x1, y0, y1] of [[0.02, 0.42, Y + 3.02, Y + 2.78], [0.42, 0.72, Y + 2.78, Y + 3.18], [0.02, 0.3, Y + 2.7, Y + 2.96], [0.3, 0.6, Y + 2.96, Y + 2.86]]) T.quad(h(x0, y0 - 0.03, 0), h(x1, y1 - 0.03, 0), h(x1, y1 + 0.04, 0), h(x0, y0 + 0.04, 0), PLAIN, BLACK); }
      plain(LAMP, () => lathe(S, p, [[y - R, 0.05, 0.05], [y - R * 0.6, R * 0.8, R * 0.8], [y, R, R], [y + R * 0.6, R * 0.8, R * 0.8], [y + R, 0.01, 0.01]], FINE ? 10 : 7, Array(4).fill(GREY), { s, d })); lampAt(p, s, y, d, 0.8);
    }
  }
  // the terrace's other edges
  for (const [e, l, gapAt] of [[sub(f, 42, D1, Math.PI / 2), D1 + 33, null], [sub(f, -42, -33, -Math.PI / 2), D1 + 33, [E0 + 33, E1 + 33]]]) {
    face(REDBASE, e(0, -UP, 0), e(l, -UP, 0), e(l, -0.1, 0), e(0, -0.1, 0), { from: e(l / 2, 0, -2) }); slab(TERRACE, e, 0, l, -0.12, 0.02, -0.35, 0.06, 'ft');
    for (const [a, b] of gapAt ? [[0.1, gapAt[0]], [gapAt[1], l - 0.1]] : [[0.1, l - 0.1]]) rail(e, [[a, -0.16], [b, -0.16]], 0.02, 0.85);
  }
  // and its back, on each side of the hall
  for (const q of BOTH) {
    const e = sub(f, 0, -33, Math.PI), [a, b] = q > 0 ? [-42, -33.2] : [33.2, 42];
    face(REDBASE, e(a, -UP, 0), e(b, -UP, 0), e(b, -0.1, 0), e(a, -0.1, 0), { from: e((a + b) / 2, 0, -2) }); slab(TERRACE, e, a, b, -0.12, 0.02, -0.35, 0.06, 'ft'); rail(e, [[a + 0.16, -0.16], [b, -0.16]], 0.02, 0.85);
  }
  flood = 1;
  // lawns on the terrace, with clipped hedges along the front and the walls
  for (const q of BOTH) {
    lawn([[13.6, 22.6], [38, 22.6], [38, 42.4], [13.6, 42.4]].map(([s, d]) => inHall(q * s, d)), GROUND + UP + 0.05);
    raised(UP, () => { hedge([[13.4, 42.9], [38.4, 42.9]].map(([s, d]) => inHall(q * s, d)), 0.62, 0.7); hedge([[13.2, 22], [19, 22]].map(([s, d]) => inHall(q * s, d)), 0.55, 0.6); hedge([[22.4, 22], [38.4, 22]].map(([s, d]) => inHall(q * s, d)), 0.55, 0.6); });
  }
  // the black iron fence on the forecourt. Its middle gate is shut, as in the photo, and the two side gates stand open.
  const D = 50.7, Hh = 1.82, rows = (e, l, h = Hh) => { for (const y of [0.12, 0.62, h - 0.12]) box(T, e, 0, l, y, y + 0.05, -0.02, 0.02, BLACK, { faces: 'fbt' }); for (let s = 0.07; s < l; s += FINE ? 0.135 : 0.2) T.quad(e(s - 0.013, 0.05, 0), e(s + 0.013, 0.05, 0), e(s + 0.013, h, 0), e(s - 0.013, h, 0), PLAIN, BLACK); for (let s = 0.03; s < l; s += 0.135) if (FINE && s < l) T.quad(e(s - 0.01, 0.1, 0.01), e(s + 0.01, 0.1, 0.01), e(s + 0.01, 0.62, 0.01), e(s - 0.01, 0.62, 0.01), PLAIN, BLACK); footprint(e, 0, l, -0.05, 0.05); };
  const stake = (s, r = 0.07) => { box(T, g, s - r, s + r, 0, Hh + 0.22, D - r, D + r, BLACK); footprint(g, s - r, s + r, D - r, D + r); };
  for (const [a, b] of [[-41.9, -34], [-34, -26], [-26, -17.6], [-13.2, -9], [-9, -6.2], [-6.2, 0], [0, 6.2], [6.2, 9], [9, 13.2], [17.6, 26], [26, 34], [34, 41.9]]) rows(sub(g, a, D), b - a);
  for (const s of [-41.9, -34, -26, -17.6, -13.2, -9, -6.2, 0, 6.2, 9, 13.2, 17.6, 26, 34, 41.9]) stake(s, Math.abs(s) > 6 && Math.abs(s) < 18 ? 0.09 : 0.05);
  for (const q of BOTH) rows(sub(g, q > 0 ? 17.8 : -22, D - 0.3), 4.2); // the open leaves, folded back
  rows(sub(g, 41.9, 60, Math.PI / 2), 60 - D1); rows(sub(g, -41.9, D, Math.PI / 2), D - D1 - 0.1);
}
// Draws at another height
function raised(y, draw) { const a = S.p.length; draw(); for (let k = a + 1; k < S.p.length; k += 3) S.p[k] += y; }
function lawn(ring, y) {
  area(ring, y, GRASS);
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), f = towards(a[0], a[1], Math.atan2(b[0] - a[0], b[1] - a[1])); slab(TERRACE, f, 0, l, y - 0.1, y + 0.05, -0.08, 0.08, 'flrt', [0.7, 0.66, 0.6]); });
}

/* ---------- the garden ---------- */
const posts = []; // its lamp posts, [x, z]
const sign = (f) => { // the board by the lane, with the place's own name in plain letters of brick, so as to read from the path
  const L = { M: ['10001', '11011', '10101', '10001', '10001'], A: ['01110', '10001', '11111', '10001', '10001'], S: ['01111', '10000', '01110', '00001', '11110'], L: ['10000', '10000', '10000', '10000', '11111'], C: ['01111', '10000', '10000', '10000', '01111'], H: ['10001', '10001', '11111', '10001', '10001'], O: ['01110', '10001', '10001', '10001', '01110'], W: ['10001', '10001', '10101', '11011', '10001'], K: ['10001', '10010', '11100', '10010', '10001'] };
  for (const s of [-2.3, 2.3]) box(T, f, s - 0.05, s + 0.05, 0, 3.5, -0.05, 0.05, solid('#1F3B2A'));
  box(T, f, -2.75, 2.75, 2.3, 3.4, -0.06, 0.06, solid('#5A1C1E')); box(T, f, -2.68, 2.68, 2.36, 3.34, 0.06, 0.065, solid('#7C2426'), { faces: 'f' });
  const text = 'MASALA CHOWK', p = 0.066; let s = -(text.length * 6 - 1) * p / 2;
  for (const ch of text) { (L[ch] ?? []).forEach((row, j) => [...row].forEach((on, i) => { if (on === '1') box(T, f, s + i * p, s + (i + 0.96) * p, 3.02 - (j + 1) * p * 1.25 + 0.05, 3.02 - j * p * 1.25 + 0.05, 0.066, 0.08, solid('#F2E6CC'), { faces: 'f' }); })); s += 6 * p; }
  footprint(f, -2.35, -2.25, -0.06, 0.06); footprint(f, 2.25, 2.35, -0.06, 0.06);
};
function seat(x, n, az) { // a stone bench
  const f = towards(x, n, az);
  slab(TERRACE, f, -0.8, 0.8, 0.38, 0.46, -0.22, 0.22, 'flrbtu'); for (const s of [-0.55, 0.55]) slab(REDBASE, f, s - 0.1, s + 0.1, 0, 0.38, -0.18, 0.18, 'flrb'); footprint(f, -0.8, 0.8, -0.22, 0.22);
}
function garden() {
  // paving: the forecourt, then the walk round the hall's garden side and down beside the road
  const front = [inHall(42, 60.5), ...KERB.slice(1, 8), inHall(-42, 24), inHall(-42, 46.8), inHall(42, 46.8)];
  area(front, GROUND, PLAZA);
  const east = [inHall(-42, 24), ...KERB.slice(7, 12), along(-5.6, 5.1), along(-5.6, -4.9), along(-20, -4.9), gardenRun[1], gardenRun[0], inHall(-45.6, -28.4), inHall(-42, -28.4)];
  area(east, GROUND + 0.005, PATH);
  area([along(-5.6, -5), along(-5.6, 5.1), along(5.6, 5.1), along(5.6, -5)], GROUND + 0.012, COAT); // the crossing, with its white bars
  for (let k = -4; k <= 4; k++) area([along(k * 1.15 - 0.32, -1.9), along(k * 1.15 - 0.32, 1.9), along(k * 1.15 + 0.32, 1.9), along(k * 1.15 + 0.32, -1.9)], GROUND + 0.022, WHITEDOME);
  area([along(5.6, -4.9), along(5.6, 5.1), inChowk(-19, 13), inChowk(-19, 22.6)], GROUND + 0.006, PATH);
  // the rest of the garden inside the ring road: seen, not walked in
  const west = beside([[1386.9, 536.5], [1371.2, 541.1], [1357.5, 549.4], [1345.3, 561.6], [1336.3, 577.6], [1332.2, 592.8], [1332.3, 611.4], [1333.9, 629.9], [1357.9, 739.8], [1365, 772.2], [1371, 789.9], [1380.9, 806.3], [1394.1, 817.6]].map((p) => at(...p)), 7);
  const from = S.c.length;
  area([...west, inHall(42.4, 60.5), inHall(42.4, -33.5), inHall(-42.4, -33.5), inHall(-42.4, -28.4), inHall(-45.6, -28.4), gardenRun[0], gardenRun[1], along(-20, -4.9), along(-6, -5), ...[[1461, 566], [1440, 549], [1412, 541], [1392, 542]].map((p) => at(...p))], GROUND - 0.02, GRASS);
  for (let k = from; k < S.c.length; k += 4) { S.c[k] *= 1.18; S.c[k + 1] *= 0.92; S.c[k + 2] *= 0.8; } // drier than the lawns
  const track = (list, wide) => { const q = list.map((p) => at(...p)), l = beside(q, -wide / 2), r = beside(q, wide / 2); for (let k = 0; k < q.length - 1; k++) area([l[k], l[k + 1], r[k + 1], r[k]], GROUND - 0.005, PATH); };
  track([[1451, 602.5], [1445.2, 592.3], [1445.7, 586.1], [1437.1, 580], [1428.8, 567.3], [1419.1, 563.1], [1407.3, 555.3], [1391.1, 556.5], [1375.3, 558.3], [1373, 568], [1362.3, 582.8], [1359.5, 598.3], [1356.1, 611.4], [1351.7, 620.3], [1349, 630]], 2.6);
  track([[1387, 593], [1407.9, 583], [1431.3, 590.9], [1448.3, 603.3]], 2.6); track([[1399.1, 762.7], [1385.3, 700.4], [1402.7, 677.9], [1389.7, 606.7]], 2.6);
  // lawns as mapped on the garden side, and the strip beside the road
  const M = (list) => list.map((p) => at(...p)), y = GROUND + 0.07;
  lawn(M([[1469.9, 719.6], [1490.2, 714.8], [1494.5, 735.7], [1476.6, 739.9]]), y); lawn(M([[1481.2, 746.2], [1496.4, 742.9], [1497.6, 752.3], [1497.6, 759.2], [1495.6, 775.1], [1491, 785.6], [1488.6, 786.2]]), y);
  const a = beside(ROAD.slice(10, 13), 9.6), b = beside(ROAD.slice(10, 13), 18.4), mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  for (const [t0, t1] of [[0.05, 0.3], [0.34, 0.62], [0.66, 0.93]]) lawn([mix(a[0], a[1], t0), mix(a[0], a[1], t1), mix(b[0], b[1], t1), mix(b[0], b[1], t0)], y);
  raised(GROUND, () => {
    hedge([inHall(-44.9, -27.6), gardenRun[0], mix(b[0], b[1], 0.01), b[1], along(-19.3, -3.6)], 0.95, 0.9); hedge([along(-19.2, -3.7), along(-7, -3.7)], 0.95, 0.8);
  });
  // the edge along the ring road: a low railing with openings nowhere but at the crossing, where barricades stand across the road
  const run = [inHall(41.4, 60), ...beside(ROAD, 6).slice(1, 11), along(-6.1, 9), along(-6.1, 4.4)];
  fence(run);
  // trees, benches and lamps
  seed = 4242;
  const trees = [[1484, 730, 8.5], [1489.6, 718.6, 7.5], [1476, 724, 7], [1490, 752, 9], [1494.6, 766, 8], [1490.4, 778, 8.5], [1486, 748.6, 6.5]].map(([mx, my, size]) => [...at(mx, my), size]);
  for (const [t, w, size] of [[0.1, 0.55, 8.5], [0.24, 0.75, 9.5], [0.4, 0.45, 8], [0.55, 0.8, 9.5], [0.72, 0.55, 8.5], [0.88, 0.7, 9]]) trees.push([...mix(mix(a[0], a[1], t), mix(b[0], b[1], t), w), size]);
  for (const [x, n, size] of trees) { fullTree(x, -n, size, FINE); blocks.push({ x, n, r: size * 0.055 }); }
  const more = [[[1386, 752], 9.5], [[1379, 745], 8.5], [[1384, 778], 9], [[1391, 794], 9.5], [[1375, 762], 8], [[1444, 672], 10], [[1452, 655], 9], [[1440, 640], 10], [[1448, 622], 9.5], [[1437, 604], 9], [[1512, 602], 7.5], [[1518, 612], 7], [[1509, 616], 7.5], [[1516, 624], 8], [[1568, 598], 8.5], [[1572, 588], 8], [[1571, 612], 9], [[1548, 623], 8.5], [[1534, 623.6], 8], [[1560, 573], 8], [[1540, 566], 8.5], [[1520, 574], 7.5], ...[[[1368, 735], 8.5], [[1404, 690], 9], [[1418, 660], 10], [[1394, 640], 9.5], [[1420, 622], 9], [[1376, 650], 9], [[1398, 572], 9], [[1424, 580], 8.5], [[1378, 690], 9.5], [[1404, 612], 8.5], [[1454, 576], 9], [[1364, 604], 8.5], [[1352, 672], 9], [[1388, 812], 8]].slice(0, FINE ? 14 : 6)];
  for (const [p, size] of FINE ? more : more.filter((_, k) => k % 3)) { const [x, n] = at(...p); fullTree(x, -n, size, false); }
  for (const t of [0.17, 0.48, 0.8]) { const p = mix(a[0], a[1], t); seat(p[0] + 0.7, p[1], 0.22); }
  for (const [mx, my, az] of [[1478.6, 744, 1.36], [1488, 741.4, 1.36]]) seat(...at(mx, my), az);
  for (const t of [0.02, 0.32, 0.64, 0.95]) { const p = mix(a[0], a[1], t); posts.push([p[0], -p[1]]); lampPost(lift(frame(p[0], -p[1], 1, 0), GROUND), 0, 0, 4.2); }
  for (const w of [14, 28]) { const p = along(w, -3.2); posts.push([p[0], -p[1]]); lampPost(lift(frame(p[0], -p[1], 1, 0), GROUND), 0, 0, 4.2); }
  offices();
  if (FINE) pigeons();
}
// The lane from the ring road to Masala Chowk
function lane() {
  const F = (p) => [p[0], -p[1]];
  barricades(T, F(along(-5.4, 4.6)), F(along(5.4, 4.6)), GROUND); barricades(T, F(along(5.4, -4.2)), F(along(-5.4, -4.2)), GROUND);
  // the lane: a low red wall with a green railing on the north, a hedge on the south
  const wallOn = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), f = lift(towards(p[0], p[1], Math.atan2(q[0] - p[0], q[1] - p[1])), GROUND), green = solid('#2C5A3C'); slab(REDBASE, f, 0, l, 0, 0.5, -0.14, 0.14, 'flrbt', GREY, 0.1); for (const h of [0.62, 1.45]) box(T, f, 0, l, h, h + 0.04, -0.015, 0.015, green, { faces: 'fbt' }); for (let s = 0.1; s < l; s += 0.16) T.quad(f(s - 0.011, 0.5, 0), f(s + 0.011, 0.5, 0), f(s + 0.011, 1.62, 0), f(s - 0.011, 1.62, 0), PLAIN, green); footprint(f, 0, l, -0.15, 0.15); };
  wallOn(along(5.6, 4.6), inChowk(-19.1, 13.4)); raised(GROUND, () => hedge([along(6, -4.3), inChowk(-19, 22.1)], 1.05, 0.8));
  if (WITHOUT !== 'masala-chowk') sign(lift(towards(...along(20, 5.6), Math.atan2(0.979, -0.203)), GROUND));
}
// The office building behind the hall, on its mapped outline, plain but not blank
function offices() {
  const f = sub(HALL, 0, 0), w0 = -32.6, w1 = 37;
  flood = 0.12;
  for (const [y0, y1] of [[0, 4.3], [4.3, 8.6]]) screen(COAT, f, w0, w1, y0, y1, -33.4, -33, Array.from({ length: 17 }, (_, k) => k * 4.1 + w0 + 2).filter((s) => Math.abs(s - 0.6) > 3.9 || y0 > 0).map((s) => ({ s, w: 1.5, y: y0 + 1.1, spring: y0 + 2.6, tip: y0 + 3.1, fill: { mat: BARRED, b: -33.2 } })), { back: null, tint: tone('#D0B88C'), ends: '' });
  for (const y of [4.15, 8.45]) eave(f, w0, w1, -34, -33, y, 0.9, { on: 'f', drop: 0.12, thick: 0.08, gap: 4.1, high: 0.4 });
  for (const [s, k] of [[w0, -1], [w1, 1]]) face(COAT, f(s, -UP, -33), f(s, -UP, -50), f(s, 8.7, -50), f(s, 8.7, -33), { from: f(s - k, 1, -40), tint: tone('#C6AE85') });
  const back = sub(f, 0, -50, Math.PI), pane = (e, s) => { for (const y of [1.0, 5.3]) { fit(BARRED, e(s - 0.75, y, 0.02), e(s + 0.75, y, 0.02), e(s + 0.75, y + 2, 0.02), e(s - 0.75, y + 2, 0.02), [0, 0, 1, 1], { from: e(s, y, -1) }); slab(SOFFIT, e, s - 1, s + 1, y + 2.15, y + 2.25, 0, 0.5, 'ftu'); } };
  for (let s = w0 + 2.2; s < w1; s += 4.1) pane(back, -s);
  for (const e of [sub(f, w1, -33, Math.PI / 2), sub(f, w0, -50, -Math.PI / 2)]) for (const s of [2.6, 6.5, 10.4, 14.3]) pane(e, s);
  slab(COAT, f, w0, w1, 8.6, 9.3, -33.2, -33, 'fbt', tone('#D0B88C')); face(EAVE, f(w0, 8.7, -33), f(w1, 8.7, -33), f(w1, 8.7, -50), f(w0, 8.7, -50));
  face(COAT, f(w1, -UP, -50), f(w0, -UP, -50), f(w0, 8.7, -50), f(w1, 8.7, -50), { from: f(0, 1, -40), tint: tone('#C6AE85') });
  flood = 1;
}
function pigeons() { // they gather on the forecourt every morning
  seed = 991;
  const g = lift(HALL, -UP), greys = ['#6E747C', '#585E68', '#7D828A', '#4B4F57'].map(solid);
  for (let k = 0; k < 90; k++) {
    const c = [[-17, 62], [14, 58], [-27, 58], [20, 64]][k % 4], a = rnd() * 6.3, r = Math.sqrt(rnd()) * 5.5, p = sub(g, c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r * 0.6, rnd() * 6.3), c1 = greys[k % 4], eats = rnd() < 0.4 ? -0.07 : 0;
    B.when = 255;
    lathe(B, (s, y, d) => p(s, y, d), [[0.05, 0.02, 0.06], [0.09, 0.055, 0.12], [0.14, 0.05, 0.1, 0, 0.02], [0.17, 0.02, 0.03, 0, 0.05]], 6, [c1, c1, c1]);
    lathe(B, p, [[0.14 + eats, 0.03, 0.03, 0, 0.1], [0.2 + eats, 0.026, 0.028, 0, 0.12 - eats * 0.4], [0.235 + eats, 0.004, 0.004, 0, 0.125 - eats * 0.4]], 5, [solid('#3E5A58'), solid('#4A4E58')]);
    B.quad(p(-0.035, 0.1, -0.1), p(0.035, 0.1, -0.1), p(0.028, 0.085, -0.22), p(-0.028, 0.085, -0.22), PLAIN, greys[3]);
  }
}
const B = new Kit(); // birds: nobody bumps into them

/* ---------- where one can walk ---------- */
const flip = ([x, n]) => [x, -n];
function walkable(home) {
  const [a, b, c, d] = [inHall(-45.5, 48), inHall(43, 48), inHall(43, -34), inHall(-45.5, -34)].map(flip), side = (p, q, x, z) => (q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]), way = Math.sign(side(a, b, c[0], c[1]));
  const onTerrace = (x, z) => [[a, b], [b, c], [c, d], [d, a]].every(([p, q]) => side(p, q, x, z) * way > 0);
  const inside = [inHall(-34, 38), inHall(34, 38), inHall(34, -18), inHall(-34, -18)].map(flip), deep = (x, z) => inside.every((p, k) => side(p, inside[(k + 1) % 4], x, z) * way > 0);
  return walkmap({
    kits: [S, { p: T.p, i: T.i, thin: [[0, 1e9]] }, { p: J.p, i: J.i, thin: [[0, 1e9]] }], base: GROUND, outline: OUTLINE.map(flip), home: flip(home), high: UP + 1.72, highAt: (x, z) => (deep(x, z) ? UP + 1.72 : onTerrace(x, z) ? UP + 0.3 : 0.5),
    rings: blocks.map((q) => (q.ring ?? Array.from({ length: 14 }, (_, k) => [q.x + Math.cos(k * Math.PI / 7) * q.r, q.n + Math.sin(k * Math.PI / 7) * q.r])).map(flip)),
    barrier(p, q) {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]), base = heightNear(p, q), f = lift(frame(p[0], p[1], (q[0] - p[0]) / l, (q[1] - p[1]) / l), base);
      for (const y of [0.1, 0.8, 1.5]) box(T, f, 0, l, y, y + 0.05, -0.02, 0.02, BLACK, { faces: 'fbtu' });
      for (let s = 0.07; s < l; s += 0.14) box(T, f, s - 0.01, s + 0.01, 0.05, 1.7, -0.01, 0.01, BLACK, { faces: 'fb' });
      for (const s of [0.03, l / 2, l - 0.03]) box(T, f, s - 0.04, s + 0.04, 0, 1.8, -0.04, 0.04, BLACK, { faces: 'flrbt' });
      made.push([p, q].map((v) => v.map((e) => +e.toFixed(1))));
    },
  });
  function heightNear(p, q) { const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; return onTerrace(m[0], m[1]) ? GROUND + UP : GROUND; }
}
const RED = [ // the open parts, shown from high up
  [inHall(41, 48.5), inHall(41, 60), inHall(-31, 60), inHall(-41, 48.5)], [inHall(-43.5, 48), inHall(-52, 44), inHall(-58, 10), inHall(-44, 10)],
  [inHall(-44, 10), inHall(-58, 10), KERB[10], gardenRun[0]], [gardenRun[0], KERB[10], along(-5.6, 5), along(-19.4, -4.6)], [along(-19.4, -4.6), along(-5.6, 5), inChowk(-19.1, 13), inChowk(-19.1, 22.6)],
  [inChowk(-19.1, 13.6), inChowk(-12, 13.6), inChowk(21.6, 13.6), inChowk(21.6, 22.6), inChowk(-19.1, 22.6)], [inChowk(-10.2, -11.6), inChowk(11.8, -11.6), inChowk(11.8, 13.6), inChowk(-10.2, 13.6)],
];
const made = []; // gates that had to be added
let WITHOUT = null; // one of the two places, when it is switched off: its ground stays, bare

const STANDS = { // where to stand [x, n], what to look at [x, n], tilt
  front: [inHall(-1.5, 61), inHall(0, 26), 97], verandah: [inHall(-6.4, 30.5), inHall(1, 24), 96], court: [inHall(-21, 10.6), inHall(-20.2, 2), 95], side: [inHall(-46, 30), inHall(-26, 10), 98],
  garden: [at(1487.6, 690), at(1477, 640), 93], food: [inChowk(-3.6, 15.4), inChowk(2.4, -8), 92], stalls: [inChowk(-10, 3.5), inChowk(-10.2, -9), 92], tables: [inChowk(3, 1.4), inChowk(6, -6), 91],
};

onmessage = ({ data } = {}) => {
  try {
    const t0 = performance.now();
    FINE = !data?.phone; WITHOUT = data?.without;
    if (WITHOUT !== 'albert-hall') hall(HALL); const t1 = performance.now(), done = () => [S, J, T, H].map((k) => k.i.length / 3), a = done();
    forecourt(); garden(); const b = done();
    const halves = [S, T, H].map((k) => [k.p.length / 3, k.i.length]);
    flood = 0.35; lane(); if (WITHOUT !== 'masala-chowk') chowk(CHOWK); flood = 1; const c = done(), t2 = performance.now();
    const stands = Object.fromEntries(Object.entries(STANDS).map(([k, [p, q, tilt]]) => [k, { p, to: [q[0] - p[0], q[1] - p[1]], tilt }]));
    const map = walkable(stands.front.p), open = (x, n) => { const i = Math.round((x - map.x0) / map.cell), j = Math.round((-n - map.z0) / map.cell); return i >= 0 && j >= 0 && i < map.w && j < map.h && map.dist[j * map.w + i] > 66; };
    // Visitors to the hall and its garden, each near something and facing it. The main thread draws them and walks them about.
    seed = 1734;
    const place = (spots, most) => {
      const list = [];
      for (let k = 0; list.length < most && k < 5000; k++) {
        const [p, q, spread] = spots[Math.floor(rnd() * spots.length)], r = 0.6 + rnd() * (spread ?? 5), t = rnd() * 6.3, x = p[0] + Math.cos(t) * r, n = p[1] + Math.sin(t) * r;
        if (!open(x, n) || Object.values(stands).some((s) => Math.hypot(s.p[0] - x, s.p[1] - n) < 2.6) || list.some((e) => Math.hypot(e[1] - x, e[2] - n) < 0.75)) continue;
        list.push([rnd() * 0.95, x, n, Math.atan2(q[0] - x, n - q[1]) + between(-0.5, 0.5)]);
      }
      return list;
    };
    const P = (s, d) => inHall(s, d), visitors = place([[P(-10, 60), P(0, 26), 8], [P(11, 60), P(0, 26), 8], [P(0, 40), P(0, 26), 7], [P(-9, 40), P(-12, 20)], [P(9, 40), P(12, 20)], [P(0, 30), P(0, 50), 4], [P(-6, 21.5), P(-6, 30), 4], [P(6, 21.5), P(6, 17), 4], [P(-21, 15), P(-21, 5), 3], [P(-21, 7), P(-21, 14), 4.5], [P(21, 7), P(21, 14), 4.5], [P(21, 15), P(21, 5), 3], [P(-47, 30), P(-20, 20), 4], [P(-40, 0), P(-30, 0), 3], [at(1487, 700), at(1480, 740), 5], [at(1476, 650), at(1474, 600), 4], [at(1469, 612), at(1474, 594), 4]], FINE ? 96 : 60);
    const guests = place([...queue.map(([x, z, tx, tz]) => [[x, -z], [tx, -tz], 0.5]), ...queue.map(([x, z, tx, tz]) => [[x, -z], [tx, -tz], 0.7]), [inChowk(-8, 17), inChowk(0, 0), 3], [inChowk(3, 17), inChowk(0, 0), 3], [along(25, 0), along(40, 0), 4]], FINE ? 62 : 32);
    const seated = eaters.map(([need, x, z, turn, pose, up]) => [need, x, -z, turn, { pose, y: GROUND + 0.1 + (pose === 'cook' ? 0.16 : up) }]);
    const cut = (kit, v0, v1, i0, i1) => Object.assign(new Kit(), { p: kit.p.slice(v0 * 3, v1 * 3), n: kit.n.slice(v0 * 4, v1 * 4), t: kit.t.slice(v0 * 4, v1 * 4), c: kit.c.slice(v0 * 4, v1 * 4), i: kit.i.slice(i0, i1).map((v) => v - v0) }).out();
    const both = (kit, [v, i]) => [cut(kit, 0, v, 0, i), cut(kit, v, kit.p.length / 3, i, kit.i.length)], [stone, solidOnes, holes] = [S, T, H].map((k, q) => both(k, halves[q])); // the hall with its garden, and the food court, so what is out of view is not drawn
    const parts = { stone: lean(stone[0]), stone2: lean(stone[1]), rails: J.out(), solid: lean(solidOnes[0]), solid2: lean(solidOnes[1]), holes: holes[0], holes2: holes[1], birds: lean(B.out()) };
    if (!FINE) for (const [name, part] of Object.entries(parts)) if (name !== 'birds' && name !== 'rails') parts[name] = cutUp(part);
    const buffers = Object.values(parts).flatMap((p) => Object.values(p).filter(ArrayBuffer.isView).map((v) => v.buffer)), lamps = new Float32Array(bulbs.flat());
    postMessage({ parts, map, stands, outline: OUTLINE, red: RED, people: visitors, guests: [...seated, ...guests], lamps, posts, gates: made, counts: { hall: a, garden: b, chowk: c }, ms: performance.now() - t0, split: [t1 - t0, t2 - t1] }, [...buffers, map.dist.buffer, map.floor.buffer, map.solid.buffer, lamps.buffer]);
  } catch (error) { postMessage({ error: String(error.stack ?? error) }); }
};
