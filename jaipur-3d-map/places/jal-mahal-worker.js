// Builds Jal Mahal and the promenade on the west shore of Man Sagar. Runs in a worker.
// Axes: metres, x east, y up, z south, from the middle of the palace at the water's surface.
// The outline is OpenStreetMap's. Heights are read from the two photos (LICENSE.txt), which show about 10 m of wall above the
// water: treat them as good to about a metre. Domes, pavilions, trees, the railing and people are drawn to look typical.
/* global CELLS, seed, rnd, between, pick, linear, solid, STONE, PALE, CLOTH, IRON, Kit, frame, PLAIN, box, post, dome, bangla, tree, slim, barricades, walkmap */
importScripts('../real/paint.js', '../real/kit.js', '../real/walkmap.js');

const MIDDLE = [4049.46, 5392.94]; // map metres, the middle of the palace
const E1 = [0.12187, -0.99255], E2 = [-0.99255, -0.12187]; // the palace's own axes on the ground: along its length (about north), across (about west)
const P = (px, y, py) => [px * E1[0] + py * E2[0], y, px * E1[1] + py * E2[1]];
const fromMap = (mx, my) => [mx - MIDDLE[0], -(my - MIDDLE[1])];

const TOP = 10.1, ROOF = 9.4; // parapet and roof, metres above the water
// The outline anticlockwise, from the north-east corner: [along, across]. It includes the bays that stand out on the north and west.
const OUTLINE = [[27.1, -28.9], [27.1, -5.3], [29.5, -5.3], [29.5, 4.6], [27.1, 4.6], [27.1, 26.1], [4.1, 26.1], [4.1, 31.0], [-7.2, 31.0], [-7.2, 26.1], [-31.4, 26.1], [-31.4, -28.9]];
const TOWERS = [[27.7, 27.1], [-32.3, 27.5], [-31.8, -30.1], [26.6, -30.4]];
const CREAM = solid('#EBDDBA'), OCHRE = solid('#D9A85E'), GARDEN = solid('#6F7048');

// Where a point of wall falls in the picture: the west front (top half) faces the promenade, the other fronts share one photo.
function photoAt(px, py, y, n) {
  const [nx, ny] = n;
  let u, row;
  if (ny > 0.7) { u = (31.3 - px) / 67.2; row = 0; } else if (ny < -0.7) { u = (px + 35.9) / 67.2; row = 1; } else if (nx > 0) { u = (py + 33.7) / 64.4; row = 1; } else { u = (30.9 - py) / 64.6; row = 1; }
  const v = row === 0 ? Math.min(0.998, Math.max(0.002, (TOP - y) / TOP)) * 0.5 : 0.5 + Math.min(0.998, Math.max(0.002, (TOP - y) / 8)) * 0.5;
  return [Math.min(0.999, Math.max(0.001, u)), v];
}
// A wall from a to b ([along, across], left to right seen from outside), with the photo on it
function wall(K, a, b, y0, y1) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L];
  const corners = [[a, y0], [b, y0], [b, y1], [a, y1]];
  K.quad(...corners.map(([p, y]) => P(p[0], y, p[1])), 0, [0.97, 0.97, 0.97], { uvs: corners.map(([p, y]) => photoAt(p[0], p[1], y, n)) });
}

function palace() {
  const F = new Kit(), K = new Kit(), H = new Kit(), T = new Kit(); // photo walls, solid parts, parts with holes, trees
  OUTLINE.forEach((a, k) => wall(F, a, OUTLINE[(k + 1) % OUTLINE.length], -0.05, TOP)); // from the water up: below it, the reflection
  for (const [cx, cy] of TOWERS) {
    const n = 10, r = 3.6, at = (k) => [cx + Math.cos(k / n * Math.PI * 2) * r, cy + Math.sin(k / n * Math.PI * 2) * r];
    for (let k = 0; k < n; k++) wall(F, at(k), at(k + 1), -0.05, TOP + 0.3);
    // The open pavilion on top: pillars, a deep cornice and a ribbed dome
    const [x, , z] = P(cx, 0, cy), f = frame(x, z, 1, 0);
    post(K, f, 0, 0, TOP + 0.3, TOP + 0.6, 3.9, 3.9, n, OCHRE);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; post(K, f, Math.cos(a) * 2.7, Math.sin(a) * 2.7, TOP + 0.6, TOP + 2.9, 0.2, 0.17, 6, CREAM, { cap: false }); }
    post(K, f, 0, 0, TOP + 2.9, TOP + 3.35, 3.4, 3.7, 10, CREAM);
    dome(K, f, 0, 0, TOP + 3.35, 2.75, CREAM, { n: 12, tall: 1.12 });
  }
  // Roof garden, and the low wall round it
  K.quad(P(27.1, ROOF, -28.9), P(27.1, ROOF, 26.1), P(-31.4, ROOF, 26.1), P(-31.4, ROOF, -28.9), PLAIN, GARDEN, { normal: [0, 1, 0], low: 0.8, high: 0.9 });
  K.quad(P(4.1, ROOF, 31), P(-7.2, ROOF, 31), P(-7.2, ROOF, 26.1), P(4.1, ROOF, 26.1), PLAIN, OCHRE, { normal: [0, 1, 0] });
  K.quad(P(29.5, ROOF, -5.3), P(29.5, ROOF, 4.6), P(27.1, ROOF, 4.6), P(27.1, ROOF, -5.3), PLAIN, OCHRE, { normal: [0, 1, 0] });
  // Over the west bay: a pavilion with a curved Bengal roof, facing the promenade
  {
    const [x, , z] = P(-1.55, 0, 28.6), f = frame(x, z, -E1[0], -E1[1]);
    box(K, f, -4.3, 4.3, TOP, TOP + 0.35, -2.6, 2.6, OCHRE, { faces: 'flrbt' });
    for (const s of [-3.8, -1.3, 1.3, 3.8]) for (const d of [-2.1, 2.1]) post(K, f, s, d, TOP + 0.35, TOP + 2.7, 0.2, 0.17, 6, CREAM, { cap: false });
    box(K, f, -4.3, 4.3, TOP + 2.7, TOP + 3.0, -2.5, 2.5, CREAM, { faces: 'flrbtu' });
    bangla(K, f, 0, -2.5, 2.5, TOP + 3.0, 8.6, 1.7, CREAM, 8);
  }
  // A smaller domed pavilion over the north bay
  {
    const [x, , z] = P(28.0, 0, -0.35), f = frame(x, z, 1, 0);
    post(K, f, 0, 0, TOP, TOP + 0.3, 2.6, 2.6, 8, OCHRE);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; post(K, f, Math.cos(a) * 1.9, Math.sin(a) * 1.9, TOP + 0.3, TOP + 2.4, 0.16, 0.14, 6, CREAM, { cap: false }); }
    post(K, f, 0, 0, TOP + 2.4, TOP + 2.75, 2.4, 2.6, 8, CREAM);
    dome(K, f, 0, 0, TOP + 2.75, 1.95, CREAM, { n: 10, tall: 1.1 });
  }
  // Trees in the roof garden, as in the photos
  seed = 515;
  const fake = { solid: T, holes: H };
  for (const [px, py, size] of [[14, 14, 10], [-14, 12, 9.5], [-20, -12, 10.5], [10, -16, 9], [-2, -4, 8], [20, -2, 8.5]]) { const [x, , z] = P(px, 0, py); tree(fake, x, z, size); }
  for (const kit of [T, H]) for (let i = 1; i < kit.p.length; i += 3) kit.p[i] += ROOF;
  // Leaves go with the other parts that have holes. Trunks join the solid parts.
  const body = new Kit();
  for (const kit of [K, T]) { const o = body.p.length / 3; body.p.push(...kit.p); body.n.push(...kit.n); body.t.push(...kit.t); body.c.push(...kit.c); body.i.push(...kit.i.map((v) => v + o)); }
  return { front: F, body, holes: H };
}

/* ---------- the promenade ---------- */
// Its edge along the water, from OpenStreetMap (map metres, south to north). The walk is 12 m wide and 3 m above the water.
const SHORE = [[3693.8, 5385.1], [3735.5, 5546.8], [3781.7, 5685.1], [3805.7, 5754.3], [3850.8, 5860.8], [3885.2, 5935.3]].map(([x, y]) => fromMap(x, y));
const WIDE = 12, DECK = 3, FAR = WIDE + 26; // FAR: the low wall on the far side of the road
const paved = { p: [], t: [], c: [], i: [] }, lamps = [];
const SLAB = linear('#B9A08A');
// A point so far inland from a corner of the edge, so the strips along both sides of the corner meet
const corner = (k, d) => {
  const way = (i) => { const a = SHORE[i], b = SHORE[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
  const p = way(Math.max(0, k - 1)), q = way(Math.min(SHORE.length - 2, k)), m = [p[0] + q[0], p[1] + q[1]], e = 2 / (m[0] ** 2 + m[1] ** 2) * d;
  return [SHORE[k][0] + m[0] * e, SHORE[k][1] + m[1] * e];
};
const things = [];
function promenade(K, H, S) {
  const L = [0];
  for (let k = 1; k < SHORE.length; k++) L.push(L[k - 1] + Math.hypot(SHORE[k][0] - SHORE[k - 1][0], SHORE[k][1] - SHORE[k - 1][1]));
  SHORE.forEach((a, k) => {
    if (k === SHORE.length - 1) return;
    const b = SHORE[k + 1], len = L[k + 1] - L[k], t = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    const f = frame(a[0], a[1], t[0], t[1]); // s along the shore, d positive towards the water
    const o = paved.p.length / 3;
    for (const [s, d] of [[0, 0], [len, 0], [len, WIDE], [0, WIDE]]) { const [x, z] = corner(s ? k + 1 : k, d); paved.p.push(x, DECK, z); paved.t.push(d, L[k] + s); paved.c.push(...SLAB.map((c) => Math.round(c * 255)), 3); }
    paved.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
    // The road behind it: a verge, two lanes and the far verge, a little lower than the walk
    const ROAD = [[WIDE, WIDE + 3, '#7C7258', 4], [WIDE + 3, WIDE + 14, '#4A4744', 1], [WIDE + 14, WIDE + 34, '#80745A', 4]];
    for (const [d0, d1, colour, kind] of ROAD) {
      const o2 = paved.p.length / 3, c = linear(colour);
      for (const [s, d] of [[0, d0], [len, d0], [len, d1], [0, d1]]) { const [x, z] = corner(s ? k + 1 : k, d); paved.p.push(x, DECK - 0.15, z); paved.t.push(kind === 1 ? d - WIDE - 8.5 : d, L[k] + s); paved.c.push(...c.map((v) => Math.round(v * 255)), kind); }
      paved.i.push(o2, o2 + 1, o2 + 2, o2, o2 + 2, o2 + 3);
    }
    // The wall down to the water, the railing of red sandstone along it, and the kerb on the road side
    K.quad(f(0, -2, 0), f(len, -2, 0), f(len, DECK, 0), f(0, DECK, 0), CELLS.plaster, STONE, { area: [0, 0.3, 1, 0.7], low: 0.55, high: 0.8 });
    for (let s = 0; s < len - 0.5; s += 3) {
      box(K, f, s, s + 0.36, DECK, DECK + 1.1, -0.36, 0, solid('#A8755A'), { faces: 'flrbt' });
      const e = Math.min(s + 3, len);
      H.quad(f(s + 0.36, DECK + 0.08, -0.18), f(e, DECK + 0.08, -0.18), f(e, DECK + 0.98, -0.18), f(s + 0.36, DECK + 0.98, -0.18), CELLS.rails, solid('#B0805F'), { area: [0, 0.52, 1, 0.99] });
    }
    box(K, f, 0, len, DECK - 1.6, DECK + 0.15, -WIDE - 0.3, -WIDE, STONE, { faces: 'fbt', low: 0.7 });
    { // the low wall beyond the road
      const c = corner(k, FAR), e = corner(k + 1, FAR), l = Math.hypot(e[0] - c[0], e[1] - c[1]), g = frame(c[0], c[1], (e[0] - c[0]) / l, (e[1] - c[1]) / l);
      box(K, g, -0.1, l + 0.1, DECK - 0.2, DECK + 0.75, -0.18, 0.18, STONE, { cell: CELLS.plaster, faces: 'flrb', low: 0.6, high: 0.9 }); box(K, g, -0.12, l + 0.12, DECK + 0.75, DECK + 0.85, -0.24, 0.24, solid('#A8755A'), { faces: 'flrbt' });
    }
    for (let s = (13 - L[k] % 26 + 26) % 26; s < len; s += 26) { slim(K, () => post(K, f, s, -WIDE + 0.6, DECK, DECK + 6.5, 0.1, 0.06, 6, IRON, { cap: false })); box(K, f, s - 0.2, s + 0.2, DECK + 6.4, DECK + 6.65, -WIDE + 0.4, -WIDE + 1.6, PALE, { faces: 'flrbtu' }); lamps.push(...f(s, DECK + 6.5, -WIDE + 1.2)); }
  });
  // Where people stroll and stand (the main thread draws them), and a few carts, drawn last and sorted by how busy it must be for them to be there
  seed = 2027;
  const crowd = [], people = [];
  for (let n = 0; n < 84; n++) {
    const k = Math.floor(rnd() * (SHORE.length - 1)), a = SHORE[k], b = SHORE[k + 1], len = L[k + 1] - L[k], s = rnd() * len, t = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], f = frame(a[0], a[1], t[0], t[1]);
    const d = n % 6 === 0 ? -1.2 : -between(2, WIDE - 1.5);
    const sells = n < 46 && n % 9 === 0, need = sells ? 0.2 + rnd() * 0.8 : rnd(), [x, , z] = sells ? f(s + 1.2, 0, d - 0.2) : f(s, 0, d);
    people.push([need, x, z, sells ? undefined : n % 6 === 0 ? Math.atan2(-t[1], t[0]) : undefined, sells]);
    if (sells) { const c = f.sub(s, d - 0.8, 0.1), [ax, , az] = c(-0.55, 0, 0), [bx, , bz] = c(0.55, 0, 0); crowd.push([need, () => cart(S, c)]); things.push([ax, az, bx, bz, 0.6, need, 'crowd']); }
  }
  crowd.sort((x, y) => x[0] - y[0]);
  S.fixed = S.i.length;
  S.steps = [];
  for (const [need, draw] of crowd) { draw(); S.steps.push(need, S.i.length); }
  return [L.at(-1), people];
}
// A food cart on the deck
function cart(S, f) {
  box(S, f, -1.1, 1.1, DECK + 0.72, DECK + 0.9, -0.6, 0.6, solid('#7A5A3C'), { faces: 'flrbtu' });
  for (const s of [-0.8, 0.8]) for (const d of [-0.5, 0.5]) post(S, f, s, d, DECK, DECK + 0.72, 0.05, 0.05, 4, IRON, { cap: false });
  for (let k = 0; k < 4; k++) { const c = solid(pick(['#E08A1E', '#F0C23A', '#5F8F3A', '#C23B2E', '#E9DFC8'])); box(S, f, -0.9 + k * 0.48, -0.5 + k * 0.48, DECK + 0.9, DECK + 1.1, -0.45, 0.45, c, { faces: 'flrbt' }); }
}

onmessage = ({ data }) => {
  try {
    const t0 = performance.now(), { front, body, holes } = palace(), S = new Kit(), K = new Kit(), H = new Kit();
    // The promenade's own pieces join the palace's
    const [length, people] = promenade(K, H, S);
    const last = SHORE.length - 1, side = (d) => SHORE.map((_, k) => corner(k, d)), a = SHORE[0], b = SHORE[1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const along = (list, k, way) => { const p = list[k], q = list[k + way], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) / l, p[1] + (q[1] - p[1]) / l]; }; // a metre in from the end
    const ends = (list) => [along(list, 0, 1), ...list.slice(1, -1), along(list, last, -1)];
    const map = walkmap({
      kits: [K, H], floors: [paved], base: DECK, low: DECK - 0.25, outline: [...ends(side(-0.3)), ...ends(side(FAR + 0.3)).reverse()],
      home: [a[0] + (b[0] - a[0]) / len * 40 + (b[1] - a[1]) / len * 4, a[1] + (b[1] - a[1]) / len * 40 - (b[0] - a[0]) / len * 4], barrier: (p, q) => barricades(K, p, q, DECK - 0.1),
    });
    const join = (into, kit) => { const o = into.p.length / 3; into.p.push(...kit.p); into.n.push(...kit.n); into.t.push(...kit.t); into.c.push(...kit.c); into.i.push(...kit.i.map((v) => v + o)); };
    join(body, K); join(holes, H);
    // Trees round the lake, not mirrored in it
    seed = 99;
    const trunks = new Kit(), leaves = new Kit();
    for (const [x, y, z, size] of data.trees ?? []) {
      const from = [trunks.p.length, leaves.p.length];
      tree({ solid: trunks, holes: leaves }, x, z, size);
      [trunks, leaves].forEach((kit, n) => { for (let i = from[n] + 1; i < kit.p.length; i += 3) kit.p[i] += y; });
    }
    const parts = { trunks: trunks.out(), leaves: leaves.out(), front: front.out(), solid: body.out(), holes: holes.out(), small: S.out() };
    const flat = { position: new Float32Array(paved.p), pic: new Float32Array(paved.t), tint: new Uint8Array(paved.c), index: new Uint16Array(paved.i) }, bulbs = new Float32Array(lamps);
    const buffers = [...Object.values(parts), flat].flatMap((p) => Object.values(p).filter(ArrayBuffer.isView).map((a) => a.buffer));
    postMessage({ parts, flat, bulbs, shore: SHORE, length, wide: WIDE, deck: DECK, far: FAR, people, map, things, ms: performance.now() - t0 }, [...buffers, bulbs.buffer, map.dist.buffer, map.floor.buffer, map.solid.buffer]);
  } catch (error) { postMessage({ error: String(error.stack ?? error) }); }
};
