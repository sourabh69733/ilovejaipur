// The shapes of people, in metres, standing with their arms down and facing +z (so +x is their left). The vertex shader in
// draw.js bends them at the hip, knee, shoulder, elbow and neck.
// part, per corner: what moves it, which colour it takes, the extra it belongs to (0: always there), and its shade.
export const MOVES = { body: 0, head: 1, leg: 2, arm: 3, skirt: 4 };
export const SLOTS = { top: 0, low: 1, skin: 2, hair: 3, sleeve: 4, shoe: 5, accent: 6, white: 7, dark: 8 };
export const EXTRAS = { turban: 1, hat: 2, pack: 3, phone: 4, moustache: 5, scarf: 6, glasses: 7, bun: 8 };
export const KINDS = ['shirt', 'kurta', 'womanKurta', 'sari', 'womanShirt'];

const { top, low, skin, hair, sleeve, shoe, accent, white, dark } = SLOTS;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v, other) => { const l = Math.hypot(...v); return l > 1e-7 ? v.map((c) => c / l) : other; };

class Shape {
  p = []; n = []; t = []; i = [];
  // A net of points, rows of equal length. look(j): the colour of the band above row j, or null for a hole. round: rows close.
  net(rows, { move, look, extra = 0, shade = () => 1, round = true, flip = false }) {
    const w = rows[0].length, h = rows.length, get = (j, k) => rows[j][round ? (k + w) % w : Math.min(w - 1, Math.max(0, k))];
    const normals = rows.map((row, j) => row.map((_, k) => {
      const v = unit(cross(sub(get(Math.min(h - 1, j + 1), k), get(Math.max(0, j - 1), k)), sub(get(j, k + 1), get(j, k - 1))), [0, j > h / 2 ? 1 : -1, 0]);
      return flip ? v.map((c) => -c) : v;
    }));
    for (let j = 0; j < h - 1; j++) {
      const slot = look(j), o = this.p.length / 3;
      if (slot === null) continue;
      for (const r of [j, j + 1]) for (let k = 0; k < w; k++) {
        this.p.push(...rows[r][k]); this.n.push(...normals[r][k].map((c) => c * 127), 0);
        this.t.push(move, slot, extra, Math.min(255, Math.round(shade(rows[r][k], r) * 200)));
      }
      for (let k = 0; k < (round ? w : w - 1); k++) { const a = o + k, b = o + (k + 1) % w, c = a + w, d = b + w; this.i.push(a, c, b, b, c, d); }
    }
  }
  // Level rings from the bottom up: [height, half width, depth in front, depth behind, x, z, colour of the band above]
  rings(list, sides, { square = 1, ...rest }) {
    const bend = (c) => Math.sign(c) * Math.abs(c) ** square;
    const rows = list.map(([y, rx, rf, rb, x = 0, z = 0]) => Array.from({ length: sides }, (_, k) => { const a = k / sides * Math.PI * 2, c = bend(Math.cos(a)), s = bend(Math.sin(a)); return [x + c * rx, y, z + s * (s > 0 ? rf : rb)]; }));
    this.net(rows, { look: (j) => list[j][6] ?? list[0][6], ...rest, flip: false });
  }
  ball([x, y, z], [rx, ry, rz], sides, rows, options) {
    this.rings(Array.from({ length: rows + 1 }, (_, j) => { const a = (j / rows - 0.5) * Math.PI, r = Math.max(0.02, Math.cos(a)); return [y + Math.sin(a) * ry, rx * r, rz * r, rz * r, x, z, options.slot]; }), sides, options);
  }
  out() { return { position: new Float32Array(this.p), normal: Int8Array.from(this.n, Math.round), part: Uint8Array.from(this.t), index: new Uint16Array(this.i) }; }
}

// fine: 2 close by, 1 a few metres away, 0 far away
export function makeBody(kind, fine) {
  const S = new Shape(), woman = kind !== 'shirt' && kind !== 'kurta', sari = kind === 'sari', long = kind === 'kurta' || kind === 'womanKurta';
  const N = [5, 9, 18][fine], M = [3, 5, 10][fine], H = [5, 8, 16][fine];
  const of = (list) => (fine === 2 ? list : list.filter((r) => (r[7] ?? 0) <= fine)); // the eighth number: the least detail that shows the ring
  const folds = (p) => (fine < 2 ? 1 : 1 + 0.045 * Math.sin(p[1] * 41 + p[0] * 17) + 0.03 * Math.sin(p[0] * 61 + p[1] * 13));

  /* ---------- legs and feet ---------- */
  for (const e of [-1, 1]) {
    const x = e * 0.088, wide = kind === 'womanShirt' ? 0.86 : long ? 0.92 : 1, bare = long || kind === 'womanShirt' ? 0.1 : 0.055;
    if (!sari) S.rings(of([
      [bare, 0.052 * wide, 0.062 * wide, 0.058 * wide, x, 0.005, low], [0.115, 0.053 * wide, 0.063 * wide, 0.06 * wide, x, 0, low, 2], [0.3, 0.056 * wide, 0.059 * wide, 0.066 * wide, x, -0.006, low, 1],
      [0.42, 0.054 * wide, 0.06 * wide, 0.058 * wide, x, 0, low, 2], [0.49, 0.06 * wide, 0.068 * wide, 0.057 * wide, x, 0.004, low], [0.56, 0.063 * wide, 0.069 * wide, 0.064 * wide, x, 0.002, low, 2], [0.72, 0.076 * wide, 0.082 * wide, 0.086 * wide, x, 0, low, 1], [0.85, 0.08, 0.09, 0.106, x * 0.94, -0.004, low], [0.93, 0.066, 0.08, 0.09, x * 0.92, -0.004, low],
    ]), M, { move: MOVES.leg, shade: (p) => folds(p) * (0.82 + 0.18 * Math.min(1, p[1] / 0.35)) });
    if (fine) S.rings([[0.05, 0.034, 0.04, 0.042, x, -0.012, skin], [0.13, 0.036, 0.04, 0.045, x, -0.01, skin]], Math.max(5, M - 2), { move: MOVES.leg });
    // A foot: rows from heel to toe
    const foot = [[-0.085, 0.022, 0.05], [-0.06, 0.038, 0.082], [0.0, 0.04, 0.088], [0.07, 0.047, 0.062], [0.13, 0.044, 0.045], [0.172, 0.02, 0.03]].filter((_, j) => fine === 2 || (fine ? j !== 1 && j !== 4 : j === 1 || j === 5)), q = [3, 5, 8][fine];
    S.net(foot.map(([z, w, h]) => Array.from({ length: q }, (_, k) => { const a = k / q * Math.PI * 2; return [x * 1.05 + e * z * 0.09 + Math.cos(a) * w, 0.006 + h / 2 - Math.sin(a) * h / 2, z]; })), { move: MOVES.leg, look: () => shoe, shade: (p) => (p[1] < 0.02 ? 0.55 : 1) });
  }

  /* ---------- body ---------- */
  const W = woman ? [0.172, 0.128, 0.148, 0.152, 0.118] : [0.158, 0.146, 0.168, 0.183, 0.142], chest = woman ? 0.132 : 0.112; // half widths of hip, waist, chest, shoulders, collar
  const trunk = [
    [0.93, W[0], 0.108, 0.13, 0, -0.005, top], [1.0, W[0] * 0.93, 0.1, 0.108, 0, 0, top, 1], [1.09, W[1], 0.094, 0.09, 0, 0, top], [1.18, (W[1] + W[2]) / 2, (chest + 0.094) / 2, 0.094, 0, 0, top, 2],
    [1.265, W[2], chest, 0.1, 0, 0, top], [1.345, W[3], chest * 0.86, 0.102, 0, 0, top], [1.405, W[3] * 0.93, 0.074, 0.087, 0, -0.006, top], [1.438, W[4] * 0.8, 0.057, 0.069, 0, -0.012, top, 1], [1.462, 0.062, 0.05, 0.056, 0, -0.012, top],
  ];
  const under = (p) => folds(p) * (sari ? 0.8 + 0.2 * Math.min(1, Math.max(0, (p[1] - 0.9) / 0.22)) : 0.95) * (Math.abs(p[0]) > W[2] * 0.86 && p[1] < 1.33 ? 0.82 : 1);
  if (!sari) {
    if (long) { // down to the knee, a little wider at the hem
      const wide = woman ? 0.225 : 0.205;
      S.rings(of([[0.5, wide, 0.158, 0.165, 0, 0, accent], [0.525, wide * 0.995, 0.156, 0.163, 0, 0, top], [0.66, wide * 0.95, 0.142, 0.155, 0, 0, top, 1], [0.8, wide * 0.89, 0.128, 0.146, 0, 0, top], [0.93, W[0] * 1.02, 0.111, 0.133, 0, -0.005, top], [1.01, W[0] * 0.9, 0.096, 0.103, 0, 0, top, 1]]), N + (fine ? 2 : 0), { move: MOVES.skirt, square: 0.92, shade: (p) => (fine < 2 ? 0.95 : 0.93 + 0.08 * Math.sin(Math.atan2(p[2], p[0]) * 9)) });
    } else S.rings(of([[0.825, W[0] * 1.14, 0.127, 0.145, 0, -0.005, top], [0.93, W[0] * 1.02, 0.111, 0.132, 0, -0.005, top], [1.01, W[0] * 0.9, 0.096, 0.103, 0, 0, top, 1]]), N, { move: MOVES.body, square: 0.9, shade: () => 0.92 });
    S.rings(of(trunk), N, { move: MOVES.body, square: 0.88, shade: under });
    if (fine) { // the opening of the collar, and buttons
      S.net([[[-0.028, 1.462, 0.041], [0, 1.466, 0.046], [0.028, 1.462, 0.041]], [[-0.008, 1.385, 0.0885], [0, 1.375, 0.0925], [0.008, 1.385, 0.0885]]], { move: MOVES.body, look: () => skin, round: false, shade: () => 0.92 });
      if (fine === 2 && !woman) for (let k = 0; k < (long ? 2 : 5); k++) { const y = 1.34 - k * 0.075, z = y > 1.265 ? 0.112 : 0.112 - (1.265 - y) * 0.1; S.ball([0, y, z + 0.001], [0.006, 0.006, 0.004], 5, 2, { move: MOVES.body, slot: long ? accent : white }); }
    }
  } else {
    const R = fine === 2 ? 26 : fine ? N + 2 : 6, pleat = (rows) => (fine < 2 ? rows : rows.map((row) => row.map(([x, y, z]) => { const a = Math.atan2(z, x), front = Math.max(0, Math.sin(a)) ** 4 * Math.min(1, (1.02 - y) * 2.4); return [x, y, z + Math.sin(a * 26) * 0.011 * front]; })));
    const ring = ([y, rx, rf, rb]) => Array.from({ length: R }, (_, k) => { const a = k / R * Math.PI * 2; return [Math.cos(a) * rx, y, Math.sin(a) * (Math.sin(a) > 0 ? rf : rb)]; });
    S.net(pleat([[0.03, 0.2, 0.182, 0.17], [0.085, 0.197, 0.177, 0.167], [0.35, 0.182, 0.152, 0.158], [0.65, 0.18, 0.136, 0.155], [0.86, 0.184, 0.124, 0.15], [0.96, 0.176, 0.116, 0.138], [1.02, 0.164, 0.11, 0.12]].filter((_, j) => fine || (j !== 3 && j !== 5)).map(ring)), { move: MOVES.skirt, look: (j) => (j ? low : accent), shade: (p) => 0.9 + (fine === 2 ? 0.09 * Math.sin(Math.atan2(p[2], p[0]) * 26) * (p[2] > 0 ? 1 : 0.2) : 0) });
    S.rings(of(trunk.map((r, j) => (j === 0 ? [0.96, 0.166, 0.1, 0.12, 0, 0, skin] : j < 3 ? [...r.slice(0, 6), skin, r[7]] : r))), N, { move: MOVES.body, square: 0.9, shade: under });
    drape(S, trunk, [[1.0, -0.1, 0.18], [1.12, 0.35, 0.17], [1.25, 0.9, 0.15], [1.36, 1.12, 0.125], [1.41, 0.9, 0.1], [1.434, 0.45, 0.085], [1.436, -0.1, 0.08], [1.42, -0.6, 0.09], [1.36, -0.92, 0.11], [1.25, -1.0, 0.13], [1.05, -1.05, 0.15], [0.82, -1.1, 0.16]], fine, { slot: low, edge: accent });
  }
  if (long && woman) { // a scarf over the chest, its ends behind
    for (const e of [-1, 1]) drape(S, trunk, [[1.3, 1.56, 0.1], [1.36, 1.56 - e * 0.5, 0.1], [1.42, e > 0 ? 0.7 : 2.44, 0.08], [1.436, e > 0 ? 0 : Math.PI, 0.07], [1.4, e > 0 ? -0.9 : Math.PI + 0.9, 0.08], [1.2, e > 0 ? -1.05 : Math.PI + 1.05, 0.1], [0.95, e > 0 ? -1.1 : Math.PI + 1.1, 0.11]], fine, { slot: accent, edge: accent, extra: EXTRAS.scarf });
  }

  /* ---------- arms ---------- */
  for (const e of [-1, 1]) {
    const sx = woman ? 0.156 : 0.184, k = woman ? 0.82 : 0.96, at = (t) => e * (sx + t);
    S.rings(of([
      [0.862, 0.021, 0.025, 0.024, at(0.052), 0.022, sleeve], [0.96, 0.029 * k, 0.03, 0.03, at(0.047), 0.014, sleeve, 2], [1.05, 0.036 * k, 0.037, 0.037, at(0.038), 0.006, sleeve, 1], [1.11, 0.037 * k, 0.037, 0.039, at(0.031), 0, sleeve],
      [1.17, 0.041 * k, 0.041, 0.041, at(0.024), 0, sleeve, 2], [1.2, 0.05 * k, 0.05, 0.05, at(0.02), 0, top, 1], [1.3, 0.052 * k, 0.054, 0.054, at(0.008), 0, top], [1.355, 0.05 * k, 0.055, 0.058, at(-0.008), -0.003, top, 1], [1.393, 0.044 * k, 0.047, 0.05, at(-0.024), -0.005, top], [1.418, 0.02, 0.022, 0.022, at(-0.05), -0.007, top, 2],
    ]), M, { move: MOVES.arm, shade: (p) => folds(p) * (e * p[0] < sx - 0.01 && p[1] < 1.32 ? 0.8 : 1) });
    // A hand: the palm towards the body, fingers a little curled, and a thumb in front
    S.rings(of([[0.692, 0.008, 0.02, 0.014, at(0.036), 0.036, skin], [0.72, 0.012, 0.031, 0.022, at(0.043), 0.03, skin, 1], [0.775, 0.015, 0.038, 0.032, at(0.052), 0.024, skin, 1], [0.83, 0.017, 0.033, 0.028, at(0.054), 0.022, skin, 1], [0.872, 0.018, 0.022, 0.021, at(0.052), 0.022, skin]]), Math.max(4, M - 2), { move: MOVES.arm, shade: (p) => (p[1] < 0.74 ? 0.9 : 1) });
    if (fine === 2) S.rings([[0.752, 0.006, 0.008, 0.008, at(0.036), 0.066, skin], [0.785, 0.01, 0.011, 0.011, at(0.041), 0.06, skin], [0.822, 0.011, 0.014, 0.012, at(0.047), 0.042, skin]], 6, { move: MOVES.arm });
    if (fine === 2 && woman) S.rings([[0.872, 0.028, 0.03, 0.029, at(0.052), 0.02, accent], [0.892, 0.028, 0.03, 0.029, at(0.051), 0.02, accent]], 12, { move: MOVES.arm });
  }
  if (fine) S.net([[0.655, 0.05], [0.655, 0.064], [0.79, 0.064], [0.79, 0.05]].map(([y, z]) => [[-(woman ? 0.156 : 0.184) - 0.075, y, z], [-(woman ? 0.156 : 0.184) - 0.005, y, z]]), { move: MOVES.arm, look: () => dark, round: false, extra: EXTRAS.phone });

  /* ---------- neck, head and face ---------- */
  const m = woman ? 0.94 : 1, skull = [
    [1.43, 0.055 * m, 0.048, 0.052, 0, -0.014, skin], [1.485, 0.049 * m, 0.047, 0.05, 0, -0.008, skin, 1], [1.497, 0.05 * m, 0.066, 0.056, 0, 0, skin, 1], [1.507, 0.045 * m, 0.086, 0.06, 0, 0, skin, 2], [1.523, 0.056 * m, 0.091, 0.068, 0, 0, skin],
    [1.55, 0.066 * m, 0.09, 0.081, 0, 0, skin, 2], [1.578, 0.071 * m, 0.09, 0.09, 0, 0, skin, 1], [1.6, 0.074 * m, 0.087, 0.095, 0, 0, skin, 2], [1.63, 0.076 * m, 0.09, 0.096, 0, 0, skin, 1], [1.665, 0.073 * m, 0.084, 0.09, 0, 0, skin], [1.692, 0.058 * m, 0.064, 0.072, 0, 0, skin, 1], [1.71, 0.03, 0.03, 0.036, 0, 0, skin], [1.713, 0.004, 0.004, 0.004, 0, 0, skin, 1],
  ];
  S.rings(of(skull), H, { move: MOVES.head, square: 0.94, shade: (p) => (p[1] < 1.5 ? 0.74 : p[1] < 1.52 ? 0.9 : 1) });
  if (fine) {
    S.net([[[-0.006, 1.61, 0.0865], [0, 1.612, 0.093], [0.006, 1.61, 0.0865]], [[-0.011, 1.578, 0.0885], [0, 1.578, 0.106], [0.011, 1.578, 0.0885]], [[-0.017, 1.563, 0.0885], [0, 1.563, 0.112], [0.017, 1.563, 0.0885]], [[-0.012, 1.557, 0.0885], [0, 1.557, 0.098], [0.012, 1.557, 0.0885]]], { move: MOVES.head, look: () => skin, round: false, shade: (p, r) => (r === 3 ? 0.68 : 1.02) });
    const face = (x, y) => { // the front of the skull at a point
      const j = skull.findIndex((r) => r[0] >= y), a = skull[j - 1], b = skull[j], t = (y - a[0]) / (b[0] - a[0]), rx = a[1] + (b[1] - a[1]) * t, rf = a[2] + (b[2] - a[2]) * t;
      return rf * Math.max(0, 1 - Math.abs(x / rx) ** (2 / 0.94)) ** 0.47;
    };
    const patch = (x, y, w, h, slot, lift, extra = 0, shade = 1, corner = 0.6, curl = 0) => { // a small rounded piece on the face
      const n = fine === 2 ? 5 : 3;
      S.net([0, 1, 2].map((j) => Array.from({ length: n }, (_, k) => { const u = k / (n - 1) * 2 - 1, q = x + u * w, r = y + (j - 1) * h * (1 - corner * u * u) + curl * u * u; return [q, r, face(q, r) + lift]; })), { move: MOVES.head, look: () => slot, round: false, extra, shade: () => shade, flip: false });
    };
    for (const e of [-1, 1]) {
      patch(e * 0.031 * m, 1.608, 0.0142, 0.006, white, 0.0012, 0, 0.92, 1);
      patch(e * 0.031 * m, 1.608, 0.0064, 0.0066, dark, 0.0024, 0, 1, 0.6);
      patch(e * 0.031 * m, 1.6148, 0.0168, 0.0022, dark, 0.0022, 0, 1, 0.3, -0.0035);
      patch(e * 0.032 * m, 1.6315, 0.0185, woman ? 0.0024 : 0.0038, hair, 0.002, 0, 1, 0.5, -0.0045);
      patch(e * 0.031 * m, 1.606, 0.025, 0.0165, dark, 0.009, EXTRAS.glasses, 1, 0.35);
      patch(e * 0.013, 1.5525, 0.0165, 0.0058, hair, 0.0045, EXTRAS.moustache, 1, 0.7);
      S.ball([e * 0.0755 * m, 1.592, -0.006], [0.009, 0.029, 0.018], 6, fine === 2 ? 5 : 3, { move: MOVES.head, slot: skin, shade: () => 0.92 });
    }
    patch(0, 1.5365, 0.0235, 0.0065, skin, 0.0022, 0, 0.72, 0.75, 0.0032);
    if (fine === 2) { patch(0, 1.5367, 0.021, 0.0008, dark, 0.0034, 0, 1, 0, 0.0036); if (woman) patch(0, 1.632, 0.0042, 0.0042, accent, 0.0018, 0, 1, 1); }
    S.net([[[-0.066, 1.607, 0.052], [-0.066, 1.611, 0.052]], [[-0.079, 1.607, -0.01], [-0.079, 1.611, -0.01]]], { move: MOVES.head, look: () => dark, round: false, extra: EXTRAS.glasses });
    S.net([[[0.066, 1.607, 0.052], [0.066, 1.611, 0.052]], [[0.079, 1.607, -0.01], [0.079, 1.611, -0.01]]], { move: MOVES.head, look: () => dark, round: false, extra: EXTRAS.glasses });
  }
  // Hair: a shell over the skull. Its lower edge is high over the forehead, passes the ears and is low at the neck.
  const line = (a) => { const s = Math.sin(a); return s > 0.25 ? 1.678 - 0.012 * Math.cos(a * 2) : s > -0.35 ? 1.678 - (0.25 - s) / 0.6 * (woman ? 0.1 : 0.075) : (woman ? 1.5 : 1.545); };
  const rows = [3, 5, 9][fine], at = (y) => { const j = Math.max(1, skull.findIndex((r) => r[0] >= y)), a = skull[j - 1], b = skull[j] ?? a, t = Math.min(1, (y - a[0]) / (b[0] - a[0] || 1)); return [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * t); };
  S.net(Array.from({ length: rows }, (_, j) => Array.from({ length: H }, (_, k) => {
    const a = k / H * Math.PI * 2, t = j / (rows - 1), y = line(a) + (1.709 - line(a)) * Math.sin(t * Math.PI / 2), [rx, rf, rb] = at(Math.max(1.56, y)), s = Math.sin(a), thick = (j === 0 ? 0.002 : 0.011) + (woman ? 0.004 : 0.002) + (fine ? 0 : 0.012);
    const pull = j === rows - 1 ? 0.05 : 1;
    return [Math.cos(a) * (rx + thick) * pull, y + (t > 0.35 ? 0.014 * t : 0), s * ((s > 0 ? rf : rb) + thick) * pull];
  })), { move: MOVES.head, look: () => hair, shade: (p) => (fine < 2 ? 1 : 1 + 0.12 * Math.sin(p[0] * 210)) });
  if (woman && fine) {
    S.ball([0, 1.565, -0.118], [0.044, 0.042, 0.034], fine === 2 ? 10 : 6, fine === 2 ? 6 : 4, { move: MOVES.head, slot: hair, extra: EXTRAS.bun });
    S.rings([[1.2, 0.01, 0.01, 0.01, 0, -0.128, hair], [1.25, 0.024, 0.018, 0.018, 0, -0.127, hair], [1.38, 0.034, 0.022, 0.022, 0, -0.118, hair], [1.5, 0.042, 0.024, 0.028, 0, -0.092, hair], [1.57, 0.045, 0.03, 0.03, 0, -0.082, hair]], Math.max(6, M - 2), { move: MOVES.head, extra: EXTRAS.bun + 8 }); // the tail shows when there is no bun
  }
  /* ---------- things worn and carried ---------- */
  if (!woman) { // a Rajasthani turban: slanting folds and a tail
    const T = [5, 8, 18][fine];
    for (let c = 0; c < [0, 2, 4][fine]; c++) {
      const step = fine === 2 ? 0.021 : 0.04, tall = fine === 2 ? 0.02 : 0.034, r0 = 0.094 - c * (fine === 2 ? 0.006 : 0.014), y0 = 1.65 + c * step, slope = (c % 2 ? -1 : 1) * 0.016;
      S.net([[0, -0.8], [0.8, -0.35], [1, 0.25], [0.35, 1], [-0.6, 1]].map(([o, u]) => Array.from({ length: T }, (_, k) => { const a = k / T * Math.PI * 2; return [Math.cos(a) * (r0 + o * 0.022), y0 + u * tall + Math.cos(a) * slope, Math.sin(a) * (r0 * 1.12 + o * 0.022) - 0.004]; })), { move: MOVES.head, look: () => accent, extra: EXTRAS.turban, shade: (p, r) => [0.7, 0.92, 1.05, 1.08, 0.8][r] });
    }
    S.ball([0, fine ? 1.705 : 1.695, -0.004], fine ? [0.072, 0.052, 0.084] : [0.108, 0.06, 0.12], fine ? T : 5, fine + 2, { move: MOVES.head, slot: accent, extra: EXTRAS.turban });
    if (fine) S.net([[1.65, -0.098], [1.55, -0.112], [1.42, -0.112], [1.3, -0.122]].map(([y, z], j) => [[-0.028 - j * 0.006, y, z], [0.028 + j * 0.006, y, z]]), { move: MOVES.head, look: () => accent, extra: EXTRAS.turban, round: false });
  }
  if (!fine) return S.out();
  const B = fine === 2 ? 20 : 9; // a sun hat
  S.net([[0.165, 1.652], [0.158, 1.66], [0.092, 1.668], [0.09, 1.7], [0.078, 1.742], [0.04, 1.755], [0.002, 1.756]].filter((_, j) => fine === 2 || (j !== 1 && j !== 5)).map(([r, y]) => Array.from({ length: B }, (_, k) => { const a = k / B * Math.PI * 2; return [Math.cos(a) * r, y - (r > 0.12 ? 0.012 * Math.cos(a * 2) : 0), Math.sin(a) * r * 1.1 - 0.004]; })), { move: MOVES.head, look: (j) => (fine === 2 && j === 2 ? dark : accent), extra: EXTRAS.hat });
  S.rings(of([[0.98, 0.115, 0.03, 0.05, 0, -0.145, accent], [1.0, 0.13, 0.04, 0.085, 0, -0.145, accent, 2], [1.13, 0.138, 0.045, 0.1, 0, -0.145, accent], [1.3, 0.128, 0.045, 0.08, 0, -0.14, accent], [1.4, 0.098, 0.035, 0.045, 0, -0.13, accent, 2], [1.42, 0.03, 0.02, 0.02, 0, -0.125, accent]]), fine === 2 ? 16 : 7, { move: MOVES.body, square: 0.7, extra: EXTRAS.pack, shade: (p) => (p[1] < 1.02 ? 0.75 : 1) });
  const strap = [[1.06, -0.5, 0.04], [1.1, 0.25, 0.04], [1.2, 0.8, 0.042], [1.32, 1.05, 0.045], [1.41, 0.85, 0.045], [1.437, 0.1, 0.045], [1.4, -0.9, 0.045]];
  for (const flip of [false, true]) drape(S, trunk, strap.map(([y, a, w]) => [y, flip ? Math.PI - a : a, w]), fine === 2 ? 2 : 1, { slot: dark, edge: dark, extra: EXTRAS.pack });
  return S.out();
}

// Cloth lying on the body: a band along a line of [height, angle round the body, width]
function drape(S, trunk, line, fine, { slot, edge, extra = 0 }) {
  const on = (y, a, lift) => {
    const h = Math.min(1.4619, Math.max(0.931, y)), j = Math.max(1, trunk.findIndex((r) => r[0] >= h)), p = trunk[j - 1], q = trunk[j], t = (h - p[0]) / (q[0] - p[0]), [rx, rf, rb] = [1, 2, 3].map((k) => p[k] + (q[k] - p[k]) * t), s = Math.sin(a);
    const out = lift + Math.max(0, 0.931 - y) * 0.12;
    return [Math.cos(a) * (rx + out), y + (h > 1.4 ? 0.012 : 0), s * ((s > 0 ? rf : rb) + out)];
  };
  const steps = fine === 2 ? 4 : fine ? 2 : 1, n = fine === 2 ? 7 : 3, rows = [];
  for (let j = 0; j < line.length - 1; j++) for (let k = 0; k < steps + (j === line.length - 2 ? 1 : 0); k++) { const t = k / steps; rows.push(line[j].map((v, i) => v + (line[j + 1][i] - v) * t)); }
  const point = ([y, a, w], j, u) => {
    const next = rows[Math.min(rows.length - 1, j + 1)], last = rows[Math.max(0, j - 1)], dy = next[0] - last[0], da = (next[1] - last[1]) * 0.15, l = Math.hypot(dy, da) || 1; // across the line, on the unrolled body
    return on(y + da / l * u * w / 2, a - dy / l * u * w / 2 / 0.15, 0.011 + (fine === 2 ? 0.004 * Math.sin(u * 9 + j * 0.4) : 0));
  };
  S.net(rows.map((r, j) => Array.from({ length: n }, (_, k) => point(r, j, k / (n - 1) * 2 - 1))), { move: MOVES.body, look: () => slot, extra, round: false, shade: (p) => 0.95 + (fine === 2 ? 0.1 * Math.sin(p[0] * 90 + p[1] * 40) : 0) });
  if (fine && edge !== slot) for (const e of [-1, 1]) S.net(rows.map((r, j) => [0.86, 1.04].map((u) => { const [x, y, z] = point(r, j, e * u); return [x * 1.012, y, z * 1.02]; })), { move: MOVES.body, look: () => edge, extra, round: false });
}
