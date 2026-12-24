// Albert Hall. A classic script for ram-niwas-worker.js, loaded after shapes.js.
// The front is measured from three photos at once, by day, by night and from the 1880s: one set of sizes fits all three within a
// few pixels. The sides follow the oldest photo. The back and the two courtyards are simpler, after two recent photos.
// f(s, y, d): s to the right as one faces the front, from the middle; y above the terrace; d towards the front lawns.
/* global S, T, face, box, post, lathe, area, footprint, tone, sub, fronts, plain, slab, fit, strip, screen, column, eave, rail, ribbed, kiosk, FINE, GREY,
   BLOCKS, MARBLE, BARRED, TIMBER, CARVED, DOOR, TERRACE, TILES, REDBASE, EAVE, WHITEDOME, CREAM, COAT, LAMP, SOFFIT, GOLDEN, BLACK, GOLD, solid */
/* eslint-disable no-unused-vars */
const F0 = 1.6; // the hall's floor above the terrace
const YELLOW = tone('#C9A466').map((v) => v * 0.55), CREAMY = [0.8, 0.8, 0.8], DARKROOM = [0.05, 0.045, 0.04], TEAL = tone('#3B4A45').map((v) => v * 0.6);
const bulbs = []; // lamps: [x, y, z, brightness]
const lampAt = (f, s, y, d, k = 1) => { const p = f(s, y, d); bulbs.push([p[0], p[1], p[2], k]); };
const BOTH = [-1, 1];

// A flat marble pier laid against a wall
const pier = (f, s0, s1, y0, y1, d, out = 0.08) => { face(MARBLE, f(s0, y0, d + out), f(s1, y0, d + out), f(s1, y1, d + out), f(s0, y1, d + out), { from: f((s0 + s1) / 2, y0, d - 1) }); for (const s of [s0, s1]) face(MARBLE, f(s, y0, d), f(s, y0, d + out), f(s, y1, d + out), f(s, y1, d), { from: f((s0 + s1) / 2, y0, d) }); };
// A round carved stone
const medal = (f, s, y, d, r) => { const n = FINE ? 14 : 8; for (let k = 0; k < n; k++) { const q = (j, e) => { const a = j / n * Math.PI * 2; return f(s + Math.cos(a) * e, y + Math.sin(a) * e, d + (e > r * 0.8 ? 0.03 : 0.07)); }; face(MARBLE, q(k, r * 0.72), q(k, r), q(k + 1, r), q(k + 1, r * 0.72), { from: f(s, y, d - 1) }); face(CARVED, f(s, y, d + 0.07), q(k, r * 0.72), q(k + 1, r * 0.72), f(s, y, d + 0.07), { from: f(s, y, d - 1) }); } };
// A barred window in a marble frame, with its stone shelf and hood, as on the sides and the back
function hooded(g, s, y, w = 1.15, h = 1.75, hood = true) {
  const W = w / 2 + 0.3;
  screen(MARBLE, g, s - W, s + W, y - 0.05, y + h + 0.45, 0, 0.09, [{ s, w, y, spring: y + h * 0.68, tip: y + h, fill: { mat: BARRED, b: 0.01, lit: 0.25 } }], { back: null, cap: true });
  slab(SOFFIT, g, s - W - 0.12, s + W + 0.12, y - 0.17, y - 0.05, 0, 0.36, 'flrtu');
  if (hood) eave(g, s - W - 0.12, s + W + 0.12, -0.4, 0, y + h + 0.5, 0.85, { drop: 0.16, thick: 0.05, on: 'f', gap: W * 2 + 0.2, deep: 0.5, high: 0.42 });
}
// A row of steps going down towards the viewer from y1 to y0
function steps(kind, f, s0, s1, y0, y1, d, tread, n) { for (let k = 0; k < n; k++) { const top = y1 - (y1 - y0) * (k + 1) / (n + 1); slab(kind, f, s0, s1, y0, top, d + tread * k, d + tread * (k + 1), 'flrt'); } face(kind, f(s0, y1 - (y1 - y0) / (n + 1), d), f(s1, y1 - (y1 - y0) / (n + 1), d), f(s1, y1, d), f(s0, y1, d), { from: f((s0 + s1) / 2, y0, d - 1) }); }

function tower(f, s, d, up) {
  const g = sub(f, s, d, 0, up), B = 3.4, H = 2.23;
  slab(BLOCKS, g, -2.75, 2.75, up ? 3.4 : 6.2, 7.35, -2.75, 2.75, 'flrb');
  if (!up) for (const [e, w] of Object.values(fronts(g, -2.75, 2.75, -2.75, 2.75))) strip(e, 3, 0, w, 6.75, 7.2, 0.03);
  eave(g, -2.75, 2.75, -2.75, 2.75, 8.2, B - 2.75, { drop: 0.02, thick: 0.05, gap: 0.8, deep: 0.55, high: 0.85 });
  slab(TERRACE, g, -B, B, 8.24, 8.45, -B, B);
  rail(g, [[-B + 0.1, -B + 0.1], [B - 0.1, -B + 0.1], [B - 0.1, B - 0.1], [-B + 0.1, B - 0.1], [-B + 0.1, -B + 0.1]], 8.45, 0.74, { gap: 1.35 });
  // The pavilion: three scalloped arches a side under a curved Bengal eave
  const top = (a) => 13.0 - 1.45 * Math.abs(a / 3.05) ** 2.1, K = FINE ? 10 : 6, OUT = 0.95;
  for (const [e, w] of Object.values(fronts(g, -H, H, -H, H))) {
    const m = w / 2;
    screen(WHITEDOME, e, 0, w, 8.45, (a) => top(a - m) + 0.1, -0.3, 0, [-1, 0, 1].map((q) => ({ s: m + q * 1.2, w: 1.02, spring: 10.72, tip: 11.6, cusp: 0.09, free: true })), { gap: [0.42, w - 0.42, 10.72], ends: '', innerTint: [0.5, 0.47, 0.42] });
    strip(e, 3, 0.2, w - 0.2, 11.72, 11.9, 0.02);
    face(CARVED, e(1.0, 11.98, 0.02), e(w - 1.0, 11.98, 0.02), e(w - 1.55, 12.5, 0.02), e(1.55, 12.5, 0.02), { from: e(m, 11, -1) });
    for (const q of [-0.6, 0.6]) column(e, m + q, -0.15, 8.45, 10.74, 0.12);
    const y = (k) => top(-3.1 + 6.2 * k / K), a = (k) => m - 3.1 + 6.2 * k / K, i = (k) => m + (-H - 0.02 + (H * 2 + 0.04) * k / K); // the eave: its rim outside, its root on the wall
    for (let k = 0; k < K; k++) {
      const rim = (j, h) => e(a(j), y(j) + h, OUT * (1 - 0.12 * Math.abs(j / K * 2 - 1))), root = (j, h) => e(i(j), y(j) + 0.42 + h, 0);
      face(WHITEDOME, rim(k, 0.1), rim(k + 1, 0.1), root(k + 1, 0.12), root(k, 0.12), { from: e(m, 5, 0), low: 0.8 });
      face(SOFFIT, rim(k, 0), rim(k + 1, 0), root(k + 1, 0), root(k, 0), { to: e(m, 5, 0) });
      face(WHITEDOME, rim(k, 0), rim(k + 1, 0), rim(k + 1, 0.1), rim(k, 0.1), { from: e(m, y(k), -1), low: 0.7, high: 0.8 });
      const ring = (j) => { const t = (-1 + 2 * j / K) * Math.PI / 4, R = 2.28; return e(m + Math.sin(t) * R, 13.72, Math.cos(t) * R - H); }; // from the eave up to the round neck
      face(WHITEDOME, root(k, 0.12), root(k + 1, 0.12), ring(k + 1), ring(k), { from: g(0, 12, 0), low: 0.8 });
    }
  }
  plain(WHITEDOME, () => lathe(S, g, [[13.68, 2.3, 2.3], [13.86, 2.42, 2.42], [13.95, 2.24, 2.24], [14.34, 2.16, 2.16]], FINE ? 28 : 14, [GREY, GREY, GREY]));
  ribbed(g, 0, 0, 14.3, 2.24, { ribs: FINE ? 24 : 16, spike: 1.9, tall: 0.9 });
  lampAt(g, 0, 9.2, 0, 0.5);
}

function hall(f) {
  const F = F0, up = sub(f, 0, 0);
  /* the middle: the front verandah behind its arcade */
  slab(TILES, f, -11.16, 11.16, 0, F, 18, 33.8, 't');
  face(CREAM, f(-10.85, 5.6, 17.9), f(10.85, 5.6, 17.9), f(10.85, 5.6, 24.8), f(-10.85, 5.6, 24.8), { under: true, low: 0.8, high: 0.8 });
  screen(CREAM, f, -10.85, 10.85, F, 5.7, 17.75, 18.15, [{ s: 0, w: 2.3, spring: F + 2.1, tip: F + 3.0, fill: { mat: DOOR, b: 17.85 } }, ...BOTH.flatMap((q) => [{ s: q * 4.2, w: 1.7, spring: F + 1.9, tip: F + 2.6, fill: { mat: DOOR, b: 17.85 } }, { s: q * 8.4, w: 1.7, spring: F + 1.9, tip: F + 2.6, fill: { mat: BARRED, b: 17.9 }, y: F + 0.7 }])], { back: null, ends: '', mould: 0.24 });
  for (const q of BOTH) {
    const arches = [[4.24, 1.78], [6.365, 1.71], [8.44, 1.78]].map(([s, w]) => ({ s: s * q, w, spring: 3.78, tip: 4.72, free: true })), at = (a, b) => (q > 0 ? [a, b] : [-b, -a]);
    screen(BLOCKS, f, ...at(3.05, 10.85), F, 5.98, 24.55, 25, arches, { back: CREAM, gap: [...at(3.1, 9.5), 3.78], mould: 0.2, inner: MARBLE, ends: q > 0 ? 'r' : 'l' });
    pier(f, ...at(9.52, 10.85), 0, 5.98, 25, 0.1);
    face(MARBLE, f(q * 10.93, 0, 23.9), f(q * 10.93, 0, 25.1), f(q * 10.93, 5.98, 25.1), f(q * 10.93, 5.98, 23.9), { from: f(0, 2, 24) });
    for (const s of [3.24, 5.32, 7.385, 9.42]) column(f, q * s, 24.78, F, 3.8, 0.19);
    // the short side walls of the verandah
    const side = q > 0 ? sub(f, 10.85, 24.9, Math.PI / 2) : sub(f, -10.85, 17.7, -Math.PI / 2);
    screen(BLOCKS, side, 0, 7.2, 0, 5.98, -0.4, 0, [{ s: 3.6, w: 1.9, y: F, spring: 3.7, tip: 4.7, fill: { mat: BARRED, b: -0.2 } }], { back: CREAM, ends: '', mould: 0.2 });
    for (const s of [4.1, 7.6]) lampAt(f, q * s, 4.5, 22, 0.9);
    for (const s of [4.1, 7.6]) { slab(COAT, f, q * s - 0.012, q * s + 0.012, 4.62, 5.6, 21.99, 22.01, 'fb', DARKROOM, 0); plain(LAMP, () => lathe(S, f, [[4.36, 0.02, 0.02], [4.42, 0.1, 0.1], [4.54, 0.13, 0.13], [4.64, 0.06, 0.06]], 7, [GREY, GREY, GREY], { s: q * s, d: 22 })); }
  }
  /* the portal */
  screen(MARBLE, f, -3.1, 3.1, F, 6.7, 24.6, 26, [{ s: 0, w: 2.5, spring: 3.9, tip: 5.16 }, ...BOTH.map((q) => ({ s: q * 2.1, w: 0.62, spring: 3.72, tip: 4.24 }))], { back: CREAM });
  screen(CARVED, f, -1.72, 1.72, 3.9, 6.12, 25.98, 26.06, [{ s: 0, w: 2.72, spring: 3.9, tip: 5.3, free: true }], { back: null, gap: [-1.36, 1.36, 3.9] });
  strip(f, 0, -1.4, 1.4, 5.98, 6.3, 26.09); strip(f, 3, -3.1, 3.1, 6.3, 6.66, 26.03);
  for (const q of BOTH) {
    medal(f, q * 2.1, 5.42, 26, 0.36);
    strip(f, 3, q * 2.1 - 0.45, q * 2.1 + 0.45, 4.5, 4.78, 26.03);
    for (const s of [1.52, 2.68]) column(f, q * s, 26.05, F, 5.95, 0.085, { n: FINE ? 6 : 4 });
    slab(MARBLE, f, q * 2.98 - 0.14, q * 2.98 + 0.14, F, 6.4, 25.9, 26.14, 'flr');
  }
  eave(f, -3.1, 3.1, 24, 26, 6.3, 1.75, { on: 'frl', drop: 0.42, gap: 0.78, deep: 1.1, high: 1.0 });
  lampAt(f, 0, 5.3, 24, 1.1);
  eave(f, -10.85, 10.85, 17.7, 25, 5.72, 1.35, { on: 'frl', gap: 0.95 });
  slab(TERRACE, f, -11, 11, 6.15, 6.28, 16, 25.2, 't');
  rail(f, [[-10.7, 17.8], [-10.7, 25], [-3.6, 25]], 6.28, 0.78); rail(f, [[3.6, 25], [10.7, 25], [10.7, 17.8]], 6.28, 0.78);
  /* the balcony room over the portal */
  slab(TERRACE, f, -3.55, 3.55, 7.24, 7.45, 23.5, 27.3, 'flrtu');
  strip(f, 1, -3.55, 3.55, 7.02, 7.34, 27.31);
  for (let k = 0; k < 7; k++) { const s = -3.2 + k * 6.4 / 6; plain(SOFFIT, () => box(S, f, s - 0.08, s + 0.08, 6.86, 7.24, 25.6, 27.05, GREY, { faces: 'flru' })); }
  rail(f, [[-3.45, 24], [-3.45, 27.2], [3.45, 27.2], [3.45, 24]], 7.45, 0.72, { gap: 1.15, lit: 0.4, tint: GREY });
  const open = (s, w, fill) => ({ s, w, y: 7.5, spring: 9.06, tip: 9.71, free: !fill, fill, cusp: 0 });
  screen(MARBLE, f, -2.97, 2.97, 7.45, 10.3, 25.7, 26, [...BOTH.map((q) => open(q * 2.2, 1.02, { mat: COAT, b: 25.9, tint: YELLOW })), ...[-1, 0, 1].map((q) => open(q, 0.86))], { back: CREAM, gap: [-1.45, 1.45, 9.06], mould: 0.1 });
  for (const s of [-1.5, -0.5, 0.5, 1.5]) column(f, s, 25.86, 7.45, 9.08, 0.08);
  slab(CREAM, f, -2.8, 2.8, 7.45, 10.3, 23.4, 23.6, 'f', TEAL);
  for (const q of BOTH) screen(MARBLE, q > 0 ? sub(f, 2.97, 26, Math.PI / 2) : sub(f, -2.97, 23.5, -Math.PI / 2), 0, 2.5, 7.45, 10.3, -0.25, 0, [{ s: 1.25, w: 1.1, y: 7.5, spring: 9.06, tip: 9.71, fill: { mat: COAT, b: -0.1, tint: YELLOW } }], { back: CREAM, ends: '' });
  strip(f, 3, -2.97, 2.97, 9.86, 10.2, 26.03);
  lampAt(f, 0, 9.3, 24.8, 0.7);
  eave(f, -2.97, 2.97, 22, 26, 10.35, 1.25, { on: 'frl', drop: 0.35, gap: 0.8, deep: 0.8 });
  slab(TERRACE, f, -3, 3, 10.7, 10.86, 22.5, 26.1);
  rail(f, [[-2.85, 23.4], [-2.85, 26], [2.85, 26], [2.85, 23.4]], 10.86, 0.76, { gap: 1.1, lit: 0.3, tint: GREY });
  /* the first floor: a narrower block forward, the wide one behind */
  screen(BLOCKS, f, -6.2, 6.2, 6.2, 9.9, 23.1, 23.5, BOTH.map((q) => ({ s: q * 4.4, w: 1.0, y: 7.1, spring: 8.4, tip: 9.0, fill: { mat: TIMBER, b: 23.35 } })), { back: null, mould: 0.12 });
  for (const q of BOTH) {
    pier(f, ...(q > 0 ? [5.35, 6.2] : [-6.2, -5.35]), 6.2, 9.9, 23.5);
    screen(BLOCKS, q > 0 ? sub(f, 6.2, 23.5, Math.PI / 2) : sub(f, -6.2, 16, -Math.PI / 2), 0, 7.5, 6.2, 9.9, -0.4, 0, [{ s: 3.75, w: 1.5, y: 7, spring: 8.3, tip: 9.1, fill: { mat: TIMBER, b: -0.2 } }], { back: null, ends: '', mould: 0.14 });
  }
  eave(f, -6.2, 6.2, 16, 23.5, 9.7, 1.65, { on: 'frl', drop: 0.42 });
  slab(TERRACE, f, -6.4, 6.4, 10.1, 10.32, 15, 23.7);
  rail(f, [[-6.25, 14.6], [-6.25, 23.5], [6.25, 23.5], [6.25, 14.6]], 10.32, 0.72);
  screen(BLOCKS, f, -14.9, 14.9, 6.2, 10.7, 15.6, 16, BOTH.flatMap((q) => [{ s: q * 12.62, w: 1.8, y: 7, spring: 8.5, tip: 9.4, fill: { mat: TIMBER, b: 15.8 } }, { s: q * 11.35, w: 0.42, y: 7.5, spring: 8.5, tip: 8.85, fill: { mat: COAT, b: 15.7, tint: DARKROOM } }, { s: q * 13.95, w: 0.42, y: 7.5, spring: 8.5, tip: 8.85, fill: { mat: COAT, b: 15.7, tint: DARKROOM } }, { s: q * 8.45, w: 1.15, y: 7, spring: 8.2, tip: 8.95, fill: { mat: TIMBER, b: 15.8 } }]), { back: null, mould: 0.14 });
  for (const q of BOTH) {
    for (const [a, b] of [[14.25, 14.9], [10.05, 11.0], [6.4, 7.5]]) pier(f, ...(q > 0 ? [a, b] : [-b, -a]), 6.2, 10.5, 16);
    const long = q > 0 ? sub(f, 14.9, 16, Math.PI / 2) : sub(f, -14.9, -17, -Math.PI / 2);
    screen(MARBLE, long, 0, 33, 6.2, 10.7, -0.4, 0, [4, 7, 10, 13, 20, 24, 29].map((a) => ({ s: q > 0 ? a : 33 - a, w: 1.5, y: 7, spring: 8.5, tip: 9.4, fill: { mat: TIMBER, b: -0.2 } })), { back: null, ends: '', mould: 0.14, tint: [0.8, 0.74, 0.62] });
  }
  eave(f, -14.9, 14.9, -17, 16, 10.4, 1.25, { on: 'frl', drop: 0.4, gap: 1.2 });
  slab(TERRACE, f, -15.1, 15.1, 10.8, 10.95, -17, 16.2);
  rail(f, [[-15, -16.5], [-15, 16.1], [-6.3, 16.1]], 10.95, 0.62); rail(f, [[6.3, 16.1], [15, 16.1], [15, -16.5]], 10.95, 0.62);
  /* the second floor */
  for (const [k, [g, w]] of Object.entries(fronts(f, -10.6, 10.6, -13, 13))) {
    const list = k === 'f' || k === 'b' ? [2.4, 4.6, 6.6, 8.6, w / 2, w - 8.6, w - 6.6, w - 4.6, w - 2.4] : [4, 7, 10, 13, 16, 19, 22];
    screen(BLOCKS, g, 0, w, 10.8, 14.95, -0.4, 0, list.map((s) => ({ s, w: 1.05, y: 11.6, spring: 12.75, tip: 13.4, fill: { mat: TIMBER, b: -0.2 } })), { back: null, ends: '', mould: 0.12 });
    pier(g, 0, 1.24, 10.8, 14.9, 0); pier(g, w - 1.24, w, 10.8, 14.9, 0);
  }
  eave(f, -10.6, 10.6, -13, 13, 14.5, 1.75, { drop: 0.42 });
  slab(TERRACE, f, -10.8, 10.8, 14.9, 15.08, -13.2, 13.2);
  rail(f, [[-10.7, -13.1], [10.7, -13.1], [10.7, 13.1], [-10.7, 13.1], [-10.7, -13.1]], 15.08, 0.72);
  for (const a of BOTH) for (const b of BOTH) { slab(WHITEDOME, f, a * 9.85 - 0.75, a * 9.85 + 0.75, 14.95, 15.75, b * 12.25 - 0.75, b * 12.25 + 0.75); kiosk(f, a * 9.85, b * 12.25, 15.75, 0.46, 1.25, 0.58, { spike: 0.55, arches: false }); }
  /* the third floor, with its middle pushed forward */
  for (const [k, [g, w]] of Object.entries(fronts(f, -5.7, 5.7, -6, 6))) screen(CREAM, g, 0, w, 14.95, 18.95, -0.35, 0, Array.from({ length: 7 }, (_, q) => ({ s: w / 2 + (q - 3) * 1.5, w: 0.95, y: 15.6, spring: 16.8, tip: 17.4, fill: { mat: TIMBER, b: -0.15 } })), { back: null, ends: '', mould: 0.12 });
  eave(f, -5.7, 5.7, -6, 6, 18.3, 0.8, { drop: 0.3, gap: 0.9 });
  for (const b of BOTH) {
    const g = b > 0 ? sub(f, 0, 6) : sub(f, 0, -6, Math.PI);
    screen(MARBLE, g, -2.5, 2.5, 14.95, 19, 0.7, 1.1, [-1.5, 0, 1.5].map((s) => ({ s, w: 1.1, y: 15.5, spring: 16.9, tip: 17.6, fill: { mat: TIMBER, b: 0.9 } })), { back: null, mould: 0.12 });
    eave(g, -2.5, 2.5, 0, 1.1, 18.3, 0.8, { on: 'frl', drop: 0.3, gap: 0.8 });
    slab(TERRACE, g, -2.6, 2.6, 18.95, 19.2, 0, 1.25);
    rail(g, [[-2.5, 0.2], [-2.5, 1.15], [2.5, 1.15], [2.5, 0.2]], 19.2, 0.85, { gap: 1.2, tint: GREY });
  }
  slab(TERRACE, f, -6.4, 6.4, 18.75, 19.2, -6.6, 6.6);
  for (const b of BOTH) for (const a of BOTH) rail(f, [[a * 2.6, b * 6.45], [a * 6.3, b * 6.45], [a * 6.3, 0]], 19.2, 0.9, { gap: 1.4, tint: GREY });
  /* the crown: four small domed pavilions round the great one */
  slab(MARBLE, f, -3.7, 3.7, 19.2, 20.1, -3.7, 3.7);
  for (const [g, w] of Object.values(fronts(f, -2.35, 2.35, -2.35, 2.35))) {
    screen(CREAM, g, 0, w, 20.1, 23.5, -0.25, 0, [-1.3, 0, 1.3].map((q) => ({ s: w / 2 + q, w: 1.0, spring: 21.9, tip: 22.5, free: true })), { gap: [w / 2 - 1.8, w / 2 + 1.8, 21.9], ends: '' });
    for (const q of [-0.65, 0.65]) column(g, w / 2 + q, -0.12, 20.1, 21.92, 0.09);
  }
  slab(CREAM, f, -1.2, 1.2, 20.1, 23.5, -1.2, 1.2, 'flrb', TEAL);
  eave(f, -2.35, 2.35, -2.35, 2.35, 22.65, 1.0, { drop: 0.3, gap: 0.9, high: 0.4 });
  for (const a of BOTH) for (const b of BOTH) kiosk(f, a * 2.75, b * 2.75, 20.1, 0.74, 3.3, 0.86, { spike: 1.0 });
  for (const a of BOTH) for (const b of BOTH) slab(WHITEDOME, f, a * 2.75 - 0.85, a * 2.75 + 0.85, 21.55, 21.68, b * 2.75 - 0.85, b * 2.75 + 0.85, 'flrbtu');
  slab(WHITEDOME, f, -2.3, 2.3, 23.4, 23.62, -2.3, 2.3);
  plain(WHITEDOME, () => lathe(S, f, [[23.6, 2.05, 2.05], [23.9, 2.0, 2.0]], FINE ? 24 : 12, [GREY]));
  ribbed(f, 0, 0, 23.85, 2.15, { ribs: FINE ? 24 : 16, spike: 2.4, tall: 1.18 });
  slim(T, () => post(T, f, 0.35, 26.2, 10.8, 18.2, 0.035, 0.025, 6, solid('#D9D6CC'))); // the flagpole
  /* the wings, with a corridor behind their arcades */
  for (const q of BOTH) {
    const at = (a, b) => (q > 0 ? [a, b] : [-b, -a]), W = (s) => q * s;
    slab(TILES, f, ...at(10.9, 27.4), 0, F, 12.6, 17.7, 't');
    face(CREAM, f(W(11), 5.55, 12.8), f(W(27.3), 5.55, 12.8), f(W(27.3), 5.55, 17.4), f(W(11), 5.55, 17.4), { under: true, low: 0.8, high: 0.8, tint: [0.62, 0.74, 0.7] });
    const small = [[17.37, 1.02], [18.73, 1.02], [22.51, 1.06], [23.86, 0.95], [25.19, 1.04]].map(([s, w]) => ({ s: W(s), w, spring: 3.62, tip: 4.26, free: true }));
    screen(BLOCKS, f, ...at(16.72, 27.35), F, 5.95, 17.35, 17.7, [...small, { s: W(20.63), w: 2.16, spring: 3.7, tip: 4.96, free: true }], { back: CREAM, gap: [...at(16.84, 25.74), 3.62], mould: 0.17, inner: MARBLE, ends: '' });
    screen(BLOCKS, f, ...at(10.85, 13.5), F, 5.95, 17.35, 17.7, [{ s: W(12.4), w: 1.3, y: F + 0.1, spring: 3.6, tip: 4.4, fill: { mat: DOOR, b: 17.5 } }], { back: CREAM, ends: '', mould: 0.16 });
    screen(MARBLE, f, ...at(13.5, 16.72), F, 5.95, 17.35, 17.74, [], { back: CREAM, ends: '' });
    pier(f, ...at(25.92, 27.34), F, 5.95, 17.7);
    for (const s of [18.05, 19.4, 21.85, 23.18, 24.52, 25.78, 16.8]) column(f, W(s), 17.52, F, 3.64, 0.13);
    for (const s of [18.05, 22.5, 24.6]) medal(f, W(s), 4.95, 17.7, 0.2);
    eave(f, ...at(10.85, 27.35), 13, 17.7, 5.72, 1.3, { on: 'f', gap: 1.0 });
    slab(TERRACE, f, ...at(10.9, 33.2), 6.1, 6.28, 12.8, 17.7, 'fbt');
    rail(f, [[W(16), 17.6], [W(27), 17.6]].sort((a, b) => a[0] - b[0]), 6.28, 0.76);
    steps(TERRACE, f, W(20.63) - 1.5, W(20.63) + 1.5, 0, F, 17.7, 0.3, 8);
    for (const e of BOTH) cheek(REDBASE, f, W(20.63) + e * 1.65, 17.72, 2.4, 0, F);
    for (const [a, b] of [[16.93, 17.92], [18.18, 19.27], [21.98, 23.05], [23.31, 24.39], [24.65, 25.65]]) rail(f, [[W(a), 17.52], [W(b), 17.52]].sort((p, r) => p[0] - r[0]), F, 0.8, { gap: 2, ends: false }); // between the columns
    /* the courtyard */
    screen(MARBLE, f, ...at(15, 26.95), F, 6.1, 12.6, 13, [16.7, 18.85, 21, 23.15, 25.3].map((s) => ({ s: W(s), w: 1.82, spring: 3.75, tip: 4.75, free: true })), { back: CREAM, gap: [...at(15.75, 26.25), 3.75], ends: '', mould: 0.2, inner: MARBLE, tint: [0.8, 0.76, 0.68] });
    const back = sub(f, 0, 12.6, Math.PI); // the same arcade seen from the court
    strip(back, 1, ...(q > 0 ? [-26.95, -15] : [15, 26.95]), 5.55, 5.95, 0.04);
    for (const s of [16.7, 18.85, 21, 23.15, 25.3]) { const g = sub(f, W(s), 12.6, Math.PI); screen(MARBLE, g, -1.07, 1.07, 3.75, 5.2, 0, 0.02, [{ s: 0, w: 1.84, spring: 3.75, tip: 4.76, free: true }], { back: null, ends: '', mould: 0.18, tint: [0.8, 0.76, 0.68], gap: [-1.07, 1.07, 3.75] }); }
    for (const s of [15.75, 17.78, 19.93, 22.08, 24.23, 26.27]) column(f, W(s), 12.8, F, 3.77, 0.17);
    slab(TILES, f, ...at(15, 27), 0, F, 1.4, 12.7, 't');
    const court = { ends: '', back: null, mould: 0.2, tint: [0.8, 0.76, 0.68] }, doors = (list, y = F) => list.map((s, k) => ({ s, w: 1.7, y, spring: y + 2.15, tip: y + 3.1, fill: { mat: y > F || k % 2 ? TIMBER : DOOR, b: -0.25 } }));
    screen(MARBLE, sub(f, q > 0 ? 15 : -27, 1.5, 0), 0, 12, F, 10.75, -0.5, 0, [...doors([1.8, 4.6, 7.4, 10.2]), ...doors([1.8, 4.6, 7.4, 10.2], 7).map((o) => ({ ...o, spring: 8.5, tip: 9.4 }))], court);
    screen(MARBLE, q > 0 ? sub(f, 15, 1.5, Math.PI / 2) : sub(f, -15, 1.5, -Math.PI / 2), ...(q > 0 ? [-11.2, 0] : [0, 11.2]), F, 6.2, -0.4, 0, doors(q > 0 ? [-9.2, -5.6, -2] : [2, 5.6, 9.2]), court);
    screen(MARBLE, q > 0 ? sub(f, 27, 1.5, -Math.PI / 2) : sub(f, -27, 12.7, Math.PI / 2), 0, 11.2, F, 6.2, -0.4, 0, doors([2, 5.6, 9.2]), court);
    eave(f, ...at(15, 27), 0.9, 1.5, 5.75, 0.8, { on: 'f', drop: 0.25, gap: 1.4, drops: true });
    rail(f, [[W(15.2), 2.2], [W(26.8), 2.2]].sort((a, b) => a[0] - b[0]), 6.2, 0.75, { lit: 0.3 });
    rail(f, [[W(15.2), 12.9], [W(26.8), 12.9]].sort((a, b) => a[0] - b[0]), 6.28, 0.75, { lit: 0.3 }); rail(f, [[W(26.9), 1.6], [W(26.9), 12.9]], 6.28, 0.75, { lit: 0.3 });
    eave(f, ...at(15, 27), 0.9, 1.5, 10.35, 1.0, { on: 'f', drop: 0.35 });
    plain(TERRACE, () => lathe(S, f, [[F, 1.95, 1.95], [F + 0.12, 1.95, 1.95], [F + 0.14, 1.7, 1.7], [F + 0.42, 1.62, 1.62], [F + 0.55, 1.78, 1.78], [F + 0.55, 1.5, 1.5], [F + 0.2, 1.42, 1.42], [F + 0.18, 0.02, 0.02]], 16, Array(7).fill([0.72, 0.68, 0.6]), { s: W(21), d: 6.8 }));
    column(f, W(21), 6.8, F + 0.15, F + 1.05, 0.13); footprint(f, W(21) - 1.7, W(21) + 1.7, 5.1, 8.5);
    // the ends of the corridor
    screen(CREAM, q > 0 ? sub(f, 15, 13, Math.PI / 2) : sub(f, -15, 13, -Math.PI / 2), ...(q > 0 ? [-4.4, 0] : [0, 4.4]), F, 5.6, -0.3, 0, [{ s: q > 0 ? -2.2 : 2.2, w: 1.4, spring: 3.7, tip: 4.4, fill: { mat: DOOR, b: -0.12 } }], { back: null, ends: '', mould: 0.18 });
    screen(CREAM, q > 0 ? sub(f, 27.3, 13, -Math.PI / 2) : sub(f, -27.3, 17.4, Math.PI / 2), 0, 4.4, F, 5.6, -0.3, 0, [{ s: 2.2, w: 1.4, spring: 3.7, tip: 4.4, fill: { mat: DOOR, b: -0.12 } }], { back: null, ends: '', mould: 0.18 });
    for (const s of [18.7, 22.6]) { lampAt(f, W(s), 4.6, 15.2, 0.8); plain(LAMP, () => lathe(S, f, [[4.4, 0.03, 0.03], [4.5, 0.12, 0.12], [4.66, 0.05, 0.05]], 6, [GREY, GREY], { s: W(s), d: 15.2 })); slab(COAT, f, W(s) - 0.012, W(s) + 0.012, 4.66, 5.55, 15.19, 15.21, 'fb', DARKROOM, 0); }
    /* the front corner towers */
    const box4 = fronts(f, ...at(27.35, 32.1), 15.6, 20.8);
    for (const k of ['f', q > 0 ? 'l' : 'r', q > 0 ? 'r' : 'l']) {
      const [g, w] = box4[k], m = w / 2;
      screen(BLOCKS, g, 0, w, 0, 6.3, -0.4, 0, [], { back: null, ends: '' });
      pier(g, 0.03, 0.88, 0, 6.05, 0); pier(g, w - 0.88, w - 0.03, 0, 6.05, 0);
      if (k !== 'f' && k === (q > 0 ? 'l' : 'r')) continue; // most of this side is hidden by the wing
      slab(MARBLE, g, m - 0.68, m + 0.68, 1.95, 2.2, 0, 0.42, 'flrtu'); // the little balcony window
      screen(MARBLE, g, m - 0.62, m + 0.62, 2.2, 4.25, 0.25, 0.36, [{ s: m, w: 0.72, y: 2.65, spring: 3.45, tip: 3.9, fill: { mat: COAT, b: 0.05, tint: DARKROOM, lit: 0.6 } }], { back: null, mould: 0.08, cap: true });
      slab(MARBLE, g, m - 0.62, m + 0.62, 2.2, 4.25, 0, 0.26, 'lr');
      for (const e of BOTH) column(g, m + e * 0.52, 0.42, 2.2, 3.9, 0.06, { n: 5 });
      eave(g, m - 0.62, m + 0.62, -0.1, 0.36, 4.2, 0.28, { on: 'frl', drop: 0.1, thick: 0.05, gap: 0.6, high: 0.2 });
      plain(WHITEDOME, () => lathe(S, g, [[4.35, 0.6, 0.34], [4.55, 0.5, 0.3], [4.75, 0.24, 0.16], [4.98, 0.01, 0.01]], 8, [GREY, GREY, GREY], { s: m, d: 0.1 }));
    }
    eave(f, ...at(27.35, 32.1), 15.6, 20.8, 5.95, 1.4, { on: q > 0 ? 'flr' : 'frl', drop: 0.35, gap: 0.95 });
    slab(TERRACE, f, ...at(27.2, 32.3), 6.2, 6.3, 15.6, 21, 't');
    tower(f, W(29.72), 18.2, 0);
    /* the long side: an arcade of three, one and three, then rooms on two floors */
    const D = (d) => (q > 0 ? 16.8 - d : d + 17), e = q > 0 ? sub(f, 33.2, 16.8, Math.PI / 2) : sub(f, -33.2, -17, -Math.PI / 2), span = (a, b) => [D(a), D(b)].sort((x, y) => x - y), dim = 0.6, was = flood;
    flood = dim;
    const row = [[12.75, 0.95], [11.55, 0.95], [10.65 + 0.0, 0]].slice(0, 2).concat([[7.55, 0.95], [6.35, 0.95]]).map(([d, w]) => ({ s: D(d), w, spring: 3.7, tip: 4.3, free: true, fill: { mat: COAT, b: -1.2, tint: DARKROOM, lit: 0.3 } }));
    screen(BLOCKS, e, 0, 33.8, 0, 6.05, -0.4, 0, [...row, { s: D(9.6), w: 2.0, y: F, spring: 3.8, tip: 5.1, fill: { mat: DOOR, b: -1.0 } }].map((o) => ({ ...o, y: F, free: false })), { back: null, ends: '', mould: 0.15, inner: MARBLE });
    for (const [a, b] of [[16.75, 14.7], [5.4, 4.5], [2.8, 2.1], [-3.4, -4.1], [-10.4, -11.1], [-16.2, -17]]) pier(e, ...span(a, b), 0, 6.05, 0);
    for (const d of [3.6, 0.9, -1.8, -6, -8.6, -13.6]) hooded(e, D(d), 2.6);
    const g2 = [D(4.4), D(-17)].sort((x, y) => x - y);
    screen(BLOCKS, e, ...g2, 6.05, 10.7, -0.4, 0, [], { back: null });
    for (const [a, b] of [[4.4, 3.7], [-3.4, -4.1], [-10.4, -11.1], [-16.2, -17]]) pier(e, ...span(a, b), 6.2, 10.7, 0);
    for (const d of [2, 0.2, -1.7, -6, -8.6, -13.6]) hooded(e, D(d), 7.2, 1.05, 1.6);
    eave(f, ...at(27, 33.2), -17, 16.8, 5.75, 1.2, { on: q > 0 ? 'r' : 'l', gap: 1.3 });
    slab(TERRACE, f, ...at(27, 33.4), 6.12, 6.28, 1.5, 17, 't');
    rail(f, [[W(33.1), 4.6], [W(33.1), 15.4]], 6.28, 0.76);
    slab(BLOCKS, f, ...at(27, 33.2), 6.1, 10.7, 1.4, 4.4, 'f');
    eave(f, ...at(27, 33.2), -17, 4.4, 10.35, 1.2, { on: q > 0 ? 'fr' : 'fl', gap: 1.3 });
    slab(TERRACE, f, ...at(14.9, 33.3), 10.72, 10.9, -17, 4.5);
    rail(f, [[W(33.2), -16.9], [W(33.2), 4.4], [W(27.1), 4.4], [W(27.1), 1.5], [W(15.2), 1.5]], 10.9, 0.7);
    flood = was;
    tower(f, W(29.4), -13.2, 2.7);
    // red painted foot
    for (const [a, b, d] of [[10.95, 27.3, 17.8], [27.25, 32.2, 20.9]]) face(REDBASE, f(at(a, b)[0], 0, d), f(at(a, b)[1], 0, d), f(at(a, b)[1], F - 0.1, d), f(at(a, b)[0], F - 0.1, d), { from: f(0, 0, 0), lit: 0.9 });
    face(REDBASE, f(W(33.32), 0, 16.9), f(W(33.32), 0, -17.1), f(W(33.32), F - 0.1, -17.1), f(W(33.32), F - 0.1, 16.9), { from: f(0, 0, 0), lit: 0.5 });
    face(REDBASE, f(W(32.2), 0, 20.9), f(W(32.2), 0, 16.8), f(W(32.2), F - 0.1, 16.8), f(W(32.2), F - 0.1, 20.9), { from: f(0, 0, 0), lit: 0.5 }); face(BLOCKS, f(W(32), 0, 16.8), f(W(33.3), 0, 16.8), f(W(33.3), 6.2, 16.8), f(W(32), 6.2, 16.8), { from: f(0, 0, 0) });
    face(REDBASE, f(W(27.25), 0, 17.7), f(W(27.25), 0, 20.9), f(W(27.25), F - 0.1, 20.9), f(W(27.25), F - 0.1, 17.7), { to: f(0, 0, 19) });
    slab(BLOCKS, f, W(29.7) - 3.6, W(29.7) + 3.6, 6.1, 6.2, 15, 15.1, 't');
    footprint(f, ...at(27, 33.3), -17, 16.8); footprint(f, ...at(27.35, 32.1), 15, 20.8);
  }
  /* the back */
  const b = sub(f, 0, -17, Math.PI);
  flood = 0.4;
  screen(BLOCKS, b, -33.2, 33.2, 0, 10.7, -0.4, 0, [], { back: null });
  for (const s of [30, 26.4, 22.8, 19.2, 13, 9.4, 5.8]) for (const q of BOTH) { if (s > 5 || q > 0) hooded(b, q * s, 2.6, 1.25, 1.9); hooded(b, q * s, 7.2, 1.1, 1.6); }
  for (const s of [32.8, 28.2, 16.1, 11.2]) for (const q of BOTH) pier(b, q * s - 0.42, q * s + 0.42, 0, 10.6, 0);
  eave(b, -33.2, 33.2, -3, 0, 5.75, 1.2, { on: 'f', gap: 1.4 });
  eave(b, -33.2, 33.2, -3, 0, 10.35, 1.2, { on: 'f', gap: 1.4 });
  rail(b, [[-33, 0.1], [33, 0.1]], 10.9, 0.7);
  face(REDBASE, b(-33.3, 0, 0.1), b(33.3, 0, 0.1), b(33.3, F - 0.1, 0.1), b(-33.3, F - 0.1, 0.1), { from: b(0, 0, -3) });
  /* the bridge to the offices behind, which the garden path goes under */
  for (const [g, w] of [[sub(f, 3.95, -17, Math.PI / 2), 16], [sub(f, -2.75, -33, -Math.PI / 2), 16]]) { const m = g(0, 0, 0)[0] === f(3.95, 0, -17)[0] ? 7 : 9; screen(CREAM, g, 0, w, 0, 4.6, -0.35, 0, [{ s: m, w: 3.6, spring: 2.4, tip: 3.5 }, ...[1.8, 13.6].map((s) => ({ s, w: 1.1, y: 1.2, spring: 2.4, tip: 2.9, fill: { mat: BARRED, b: -0.15 } }))], { back: CREAM, ends: '' }); eave(g, 0, w, -1, 0, 4.4, 0.6, { on: 'f', drop: 0.15, thick: 0.06, gap: 1.6, high: 0.3 }); }
  slab(TERRACE, f, -2.9, 4.1, 4.55, 4.7, -33, -17, 'tu');
  for (const d of [-22.1, -25.9]) slab(CREAM, f, -2.4, 3.6, 0, 4.55, d - 0.1, d + 0.1, 'fb');
  flood = 1;
  /* the plinth in front, its railing and the wide stairs */
  for (const q of BOTH) {
    const at = (a, c) => (q > 0 ? [a, c] : [-c, -a]);
    face(REDBASE, f(at(4.0, 11.16)[0], 0, 33.8), f(at(4.0, 11.16)[1], 0, 33.8), f(at(4.0, 11.16)[1], F - 0.06, 33.8), f(at(4.0, 11.16)[0], F - 0.06, 33.8), { from: f(0, 0, 20), lit: 0.1 });
    face(REDBASE, f(q * 11.16, 0, 17.7), f(q * 11.16, 0, 33.8), f(q * 11.16, F - 0.06, 33.8), f(q * 11.16, F - 0.06, 17.7), { from: f(0, 0, 20), lit: 0.15 });
    slab(TERRACE, f, ...at(3.85, 11.22), F - 0.08, F + 0.02, 33.5, 33.88, 'ft', GREY, 0.2);
    rail(f, [[q * 4.0, 33.6], [q * 11.02, 33.6], [q * 11.02, 25.2]], F, 0.9, { gap: 1.45, lit: 0.05 });
    slab(REDBASE, f, ...at(3.88, 4.6), 0, 1.15, 33.8, 36.2, 'flr', GREY, 0.1); slab(TERRACE, f, ...at(3.83, 4.65), 1.15, 1.27, 33.8, 36.26, 'flrt', GREY, 0.2); rail(f, [[q * 4.24, 33.95], [q * 4.24, 36.1]], 1.27, 0.8, { gap: 2, lit: 0.1 });
  }
  steps(TERRACE, f, -3.88, 3.88, 0, F, 33.8, 0.32, 8);
}
