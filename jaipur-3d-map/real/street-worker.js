// Builds the detailed stretch: Hawa Mahal, its road, Badi Chaupar and the start of the bazaars. Runs in a worker.
// Wall lines and floors are measured (street.json). Hawa Mahal's front and many bazaar walls carry real photos (photos/LICENSE.txt). Shops, colours, trees, vehicles and people are invented to look typical.
// Axes: x to the right of Hawa Mahal road, y up, z down the road. One unit is a metre, from the middle of Badi Chaupar.
/* global CELLS, paintAtlas, paintNoise, seed, rnd, between, pick, linear, solid, WALLS, STONE, PALE, CONCRETE, IRON, GOLD, BLACK, CLOTH, PAINT, Kit, frame, PLAIN, box, post, lathe, dome, bangla, tree, slim, barricades, walkmap */
importScripts('paint.js', 'kit.js', 'walkmap.js');

const areas = {};
const area = (name) => (areas[name] ??= { solid: new Kit(), holes: new Kit(), small: new Kit(), bars: new Kit(), bikes: new Kit(), farBikes: new Kit(), rough: new Kit(), roughHoles: new Kit(), photo: new Kit() });
const things = []; // carts and goods that come and go: [x0, z0, x1, z1, half their width, how busy it must be, 'crowd' or 'open']
let walked = [];
const areaOf = (x, z) => (Math.abs(x) < 64 && Math.abs(z) < 62 ? 'middle' : z < -60 ? 'north' : z > 60 ? 'south' : x < 0 ? 'west' : 'east');

/* ---------- bazaar buildings ---------- */
// Real walls in photos/bazaar.webp, 2048 x 1024: metres wide, one strip per storey from the bottom up, and the colour around them.
const PHOTO = {
  faded: { wide: 7.6, rows: [[0, 256, 800, 512], [0, 0, 800, 256]], tint: linear('#B4775A') },
  green: { wide: 6.8, rows: [[800, 256, 1440, 512], [800, 0, 1440, 256]], tint: linear('#A9705A') },
  frames: { wide: 5.6, rows: [[1440, 256, 2048, 512], [1440, 0, 2048, 256]], tint: linear('#C28569') },
  stone: { wide: 7.4, rows: [[0, 768, 800, 1024], [0, 512, 800, 768]], tint: linear('#CF9076') },
};
const TIMBER = [800, 512, 1440, 1024], FRIEZE = [1440, 512, 2048, 576];
const cut = ([x0, y0, x1, y1], flip) => { const a = (x0 + 3) / 2048, b = (x1 - 3) / 2048, t = (y0 + 2) / 1024, l = (y1 - 2) / 1024, [p, q] = flip ? [b, a] : [a, b]; return [[p, l], [q, l], [q, t], [p, t]]; };
const SHOPS = ['cloth', 'cloth', 'shelves', 'bags', 'sweets', 'half', 'closed'];
const signArea = () => [pick([CELLS.signsA, CELLS.signsB]), Math.floor(rnd() * 4)];
function awning(kit, f, s0, s1, y, out, tint, drop = 1) {
  const striped = rnd() < 0.5, cell = striped ? CELLS.stripes : CELLS.tarps, q = Math.floor(rnd() * 4), a = striped ? [0.02, 0, 0.98, 1] : [(q % 2) * 0.5 + 0.03, (q >> 1) * 0.5 + 0.03, (q % 2) * 0.5 + 0.47, (q >> 1) * 0.5 + 0.47], sag = between(-0.15, 0.15);
  kit.quad(f(s0, y - drop + sag, out), f(s1, y - drop - sag, out), f(s1, y, 0.05), f(s0, y, 0.05), cell, tint, { area: a, low: 1, high: 0.8 });
  kit.quad(f(s0, y - drop + sag - 0.28, out + 0.02), f(s1, y - drop - sag - 0.28, out + 0.02), f(s1, y - drop - sag, out), f(s0, y - drop + sag, out), cell, tint, { area: [a[0], a[1], a[2], a[1] + 0.12], low: 0.8, high: 0.9 });
}
function jharokha(kit, f, s, y, w, h, tint, roofed) {
  const d = 0.75, e = 0.3;
  kit.quad(f(s - w / 2 + e, y, d), f(s + w / 2 - e, y, d), f(s + w / 2 - e, y + h, d), f(s - w / 2 + e, y + h, d), CELLS.hawaWide, tint, { area: [0.18, 0, 0.82, 1] });
  kit.quad(f(s - w / 2, y, 0), f(s - w / 2 + e, y, d), f(s - w / 2 + e, y + h, d), f(s - w / 2, y + h, 0), CELLS.hawaSlim, tint, { area: [0, 0, 0.5, 1], low: 0.85, high: 0.85 });
  kit.quad(f(s + w / 2 - e, y, d), f(s + w / 2, y, 0), f(s + w / 2, y + h, 0), f(s + w / 2 - e, y + h, d), CELLS.hawaSlim, tint, { area: [0.5, 0, 1, 1], low: 0.85, high: 0.85 });
  kit.quad(f(s - w / 2 + 0.2, y - 0.6, 0), f(s + w / 2 - 0.2, y - 0.6, 0), f(s + w / 2 - e, y, d), f(s - w / 2 + e, y, d), CELLS.bands, tint, { area: [0, 0, 1, 0.22], low: 0.5, high: 0.8 });
  box(kit, f, s - w / 2 - 0.1, s + w / 2 + 0.1, y + h, y + h + 0.1, 0, d + 0.35, PALE, { faces: 'fltru' });
  if (roofed) bangla(kit, f, s, 0, d + 0.1, y + h + 0.1, w, 0.95, tint);
}

function building([u0, v0, u1, v1, floors, kind, luck]) {
  const x0 = v0 / 10, z0 = -u0 / 10, x1 = v1 / 10, z1 = -u1 / 10, L = Math.hypot(x1 - x0, z1 - z0), f = frame(x0, z0, (x1 - x0) / L, (z1 - z0) / L);
  const [mx, , mz] = f(L / 2, 0, 0), A = area(areaOf(mx, mz)), K = A.solid, R = A.rough, D = 11;
  seed = luck * 7919 + 13;
  const tint = [...WALLS[luck % WALLS.length]], bays = Math.max(1, Math.round(L / 3.5)), w = L / bays, shops = kind === 2 ? 4.9 : 4.3, storey = kind === 2 ? 3.9 : between(3, 3.3);
  const body = shops + floors * storey, top = body + 0.9, old = rnd() < 0.72, style = old ? [CELLS.jali, CELLS.shutters, CELLS.niches, CELLS.worn, CELLS.arches] : [CELLS.flatA, CELLS.shutters, CELLS.flatB, CELLS.worn];
  const main = pick(style), second = pick(style);
  // Three in four ordinary buildings get photo walls
  const real = kind !== 2 && L > 4 && luck % 4 ? PHOTO[['faded', 'stone', 'green', 'frames', 'stone'][(luck >> 2) % 5]] : null;
  if (real) tint.splice(0, 3, ...real.tint);

  // Ground floor
  const shut = (k) => 130 + ((luck * 9301 + k * 49297 + 7) % 233280) / 233280 * 118; // the share of shops open this one needs
  const shop = (k, d, y0, y1, open) => {
    const cell = CELLS[pick(SHOPS)];
    K.when = R.when = shut(k);
    K.quad(f(k * w, y0, d), f((k + 1) * w, y0, d), f((k + 1) * w, y1, d), f(k * w, y1, d), cell, tint, { low: 0.75, high: open ? 0.55 : 0.8, lit: rnd() < 0.85 ? 1 : 0.1 });
    R.quad(f(k * w, 0, 0), f((k + 1) * w, 0, 0), f((k + 1) * w, shops, 0), f(k * w, shops, 0), cell, tint, { low: 0.6, high: 0.5 });
    K.when = R.when = 255;
  };
  if (kind === 0) {
    const deep = 2.7;
    for (let k = 0; k < bays; k++) {
      shop(k, -deep, 0.35, 3.7, true);
      const [cell, row] = signArea(), a = [0.01, row / 4 + 0.01, 0.99, row / 4 + 0.24];
      K.quad(f(k * w, 3.3, 0.06), f((k + 1) * w, 3.3, 0.06), f((k + 1) * w, 4.15, 0.06), f(k * w, 4.15, 0.06), cell, tint, { area: a, lit: rnd() < 0.6 ? 1 : 0.15 });
      box(K, f, k * w - 0.24, k * w + 0.24, 0.35, 3.35, -0.45, 0.02, tint, { cell: CELLS.plaster, faces: 'flr', low: 0.65, high: 0.85 });
      A.small.when = shut(k);
      if (rnd() < 0.2) { box(A.small, f, (k + 0.3) * w, (k + 0.7) * w, 0.35, 1.2, -0.9, 0.3, pick(CLOTH), { faces: 'flrt' }); const [ax, , az] = f((k + 0.5) * w - 0.16, 0, -0.3), [bx, , bz] = f((k + 0.5) * w + 0.16, 0, -0.3); things.push([ax, az, bx, bz, 0.66, (A.small.when - 130) / 118, 'open']); }
      A.small.when = 255;
    }
    box(K, f, L - 0.24, L + 0.24, 0.35, 3.35, -0.45, 0.02, tint, { cell: CELLS.plaster, faces: 'flr', low: 0.65, high: 0.85 });
    box(K, f, 0, L, 0, 0.35, -deep, 0.25, STONE, { faces: 'ft', low: 0.7 });
    K.quad(f(0, 3.7, -deep), f(L, 3.7, -deep), f(L, 3.4, 0), f(0, 3.4, 0), CELLS.plaster, tint, { low: 0.3, high: 0.45 });
  } else {
    for (let k = 0; k < bays; k++) {
      shop(k, 0, 0.8, shops - 0.5, false);
      const g = between(0.02, 0.3), y = shops - between(0.75, 1.15);
      if (rnd() < 0.86) awning(K, f, k * w + g, (k + 1) * w - 0.05, y, between(2, 3), tint, between(0.6, 1.1));
      if (rnd() < 0.65) { const [cell, row] = signArea(); K.quad(f(k * w + 0.1, shops - 0.62, 0.14), f((k + 1) * w - 0.1, shops - 0.62, 0.14), f((k + 1) * w - 0.1, shops + 0.1, 0.14), f(k * w + 0.1, shops + 0.1, 0.14), cell, tint, { area: [0.01, row / 4 + 0.01, 0.99, row / 4 + 0.24], lit: rnd() < 0.5 ? 1 : 0.1 }); }
      A.small.when = shut(k);
      if (rnd() < 0.55) for (let j = 0; j < 4; j++) { const s = k * w + 0.4 + j * 0.75, c = pick(CLOTH); A.small.quad(f(s, 1.5, 1.6), f(s + 0.6, 1.5, 1.6), f(s + 0.6, 2.75, 1.6), f(s, 2.75, 1.6), PLAIN, c, { low: 0.85, high: 0.7 }); }
      A.small.when = 255;
    }
    K.quad(f(0, shops - 0.5, 0), f(L, shops - 0.5, 0), f(L, shops, 0), f(0, shops, 0), CELLS.plaster, tint, { area: [0, 0.4, 1, 0.5], low: 0.6, high: 0.7 });
    box(K, f, 0, L, 0, 0.8, 0, 1.35, STONE, { cell: CELLS.plaster, faces: 'flrt', low: 0.6, high: 0.9 });
    for (let k = 1; k < bays; k += 3) box(K, f, k * w, k * w + 1.1, 0, 0.4, 1.35, 1.75, STONE, { faces: 'flrt' });
  }
  box(K, f, -0.05, L + 0.05, shops, shops + 0.13, 0, 0.75, tint, { cell: CELLS.plaster, faces: 'fltru', high: 1 });

  // Upper floors
  const out = kind === 2 ? 0.85 : 0, special = bays > 2 ? 1 + Math.floor(rnd() * (bays - 2)) : -1;
  for (let n = 0; n < floors; n++) {
    const y0 = shops + 0.13 + n * storey, y1 = shops + (n + 1) * storey;
    for (let k = 0; k < (real ? 0 : bays); k++) {
      const cell = kind === 2 ? CELLS.gallery : k === special ? CELLS.arches : rnd() < 0.7 ? main : second, lit = rnd() < 0.35 ? 1 : 0.08;
      const o = { low: 0.82, high: n === floors - 1 ? 1 : 0.95, lit };
      K.quad(f(k * w, y0, out), f((k + 1) * w, y0, out), f((k + 1) * w, y1, out), f(k * w, y1, out), cell, tint, o);
      R.quad(f(k * w, y0, out), f((k + 1) * w, y0, out), f((k + 1) * w, y1, out), f(k * w, y1, out), cell, tint, o);
      if (kind !== 2 && old && (k === special || rnd() < 0.13)) jharokha(K, f, (k + 0.5) * w, y0 + 0.35, Math.min(w - 0.3, 3), storey - 0.95, tint, n === floors - 1 || rnd() < 0.3);
      if (!old && rnd() < 0.3) { box(K, f, k * w + 0.2, (k + 1) * w - 0.2, y0, y0 + 0.12, 0, 1.1, CONCRETE, { faces: 'fltru' }); A.holes.quad(f(k * w + 0.2, y0 + 0.1, 1.05), f((k + 1) * w - 0.2, y0 + 0.1, 1.05), f((k + 1) * w - 0.2, y0 + 1.1, 1.05), f(k * w + 0.2, y0 + 1.1, 1.05), CELLS.rails, tint, { area: [0, 0.02, 1, 0.48] }); }
    }
    if (kind !== 2) box(K, f, 0, L, y1 - 0.06, y1 + 0.07, 0, n === floors - 1 ? 0.5 : 0.28, tint, { cell: CELLS.plaster, faces: 'ftu' });
  }
  if (real) {
    const count = Math.max(1, Math.round(L / real.wide)), m = L / count, shade = between(0.88, 1.06), tone = [shade, shade * between(0.96, 1.02), shade * between(0.92, 1.02)].map((v) => Math.min(1, v * 0.94));
    const timber = floors > 1 && L > 9 && luck % 3 === 0 ? Math.floor(rnd() * count) : -1;
    for (let k = 0; k < count; k++) {
      const flip = (k + luck) % 2 === 1, s0 = k * m, s1 = s0 + m;
      for (let n = 0; n < floors; n++) {
        if (k === timber && n < 2) continue;
        const y0 = shops + 0.13 + n * storey, y1 = shops + (n + 1) * storey;
        A.photo.quad(f(s0, y0, 0), f(s1, y0, 0), f(s1, y1, 0), f(s0, y1, 0), PLAIN, tone, { uvs: cut(real.rows[n % 2], flip), low: 0.92, high: 1, lit: rnd() < 0.4 ? 1 : 0.06 });
      }
      if (k === timber) {
        const y0 = shops + 0.45, y1 = shops + 2 * storey - 0.35, uvs = cut(TIMBER), wood = [0.95, 0.95, 0.95];
        A.photo.quad(f(s0 + 0.2, y0, 0.8), f(s1 - 0.2, y0, 0.8), f(s1 - 0.2, y1, 0.8), f(s0 + 0.2, y1, 0.8), PLAIN, wood, { uvs, lit: 0.6 });
        for (const [s, a, b, u] of [[s0 + 0.2, 0, 0.8, [0.405, 0.43]], [s1 - 0.2, 0.8, 0, [0.67, 0.695]]]) A.photo.quad(f(s, y0, a), f(s, y0, b), f(s, y1, b), f(s, y1, a), PLAIN, wood, { uvs: [[u[0], 0.99], [u[1], 0.99], [u[1], 0.51], [u[0], 0.51]], low: 0.7, high: 0.8, lit: 0 });
        K.quad(f(s0, y0 - 0.45, 0), f(s1, y0 - 0.45, 0), f(s1 - 0.2, y0, 0.8), f(s0 + 0.2, y0, 0.8), CELLS.plaster, tint, { low: 0.5, high: 0.6 });
        K.quad(f(s0, y1 + 0.35, 0), f(s1, y1 + 0.35, 0), f(s1, shops, 0), f(s0, shops, 0), CELLS.plaster, tint, { low: 0.7, high: 0.6 });
        box(K, f, s0, s1, y1, y1 + 0.12, 0, 1.1, CONCRETE, { faces: 'fltru' });
      }
    }
    if (kind === 0) { // the painted band over the arcade
      const n = Math.max(1, Math.round(L / 3)), w3 = L / n;
      for (let k = 0; k < n; k++) A.photo.quad(f(k * w3, shops + 0.13, 0.72), f((k + 1) * w3, shops + 0.13, 0.72), f((k + 1) * w3, shops + 0.78, 0.72), f(k * w3, shops + 0.78, 0.72), PLAIN, [0.95, 0.95, 0.95], { uvs: cut(FRIEZE, k % 2), lit: 0 });
      K.quad(f(0, shops + 0.78, 0.72), f(L, shops + 0.78, 0.72), f(L, shops + 0.78, 0.55), f(0, shops + 0.78, 0.55), CELLS.plaster, tint);
    }
  }
  if (kind === 2) {
    box(K, f, 0, L, shops, shops + 0.35, 0, out, tint, { cell: CELLS.bands, faces: 'flru', area: [0, 0, 1, 0.2] });
    for (let s = 0.5; s < L; s += 1.17) box(K, f, s, s + 0.22, shops - 0.55, shops, 0, 0.7, tint, { cell: CELLS.plaster, faces: 'flr', low: 0.6 });
    box(K, f, 0, L, body, body + 0.12, 0, out + 0.35, PALE, { faces: 'ftu' });
  }
  // Parapet, roof, the plain sides and back
  const toothed = kind === 2 || (old && rnd() < 0.35);
  for (const [kit, holes] of [[K, A.holes], [R, A.roughHoles]]) {
    if (toothed) for (let k = 0; k < bays; k++) holes.quad(f(k * w, body + 0.06, out), f((k + 1) * w, body + 0.06, out), f((k + 1) * w, top + 0.15, out), f(k * w, top + 0.15, out), CELLS.teeth, tint, { area: [0, 0.02, 1, 0.48] });
    else kit.quad(f(0, body, 0), f(L, body, 0), f(L, top, 0), f(0, top, 0), CELLS.plaster, tint, { area: [0, 0, 1, 0.3], low: 0.8 });
    kit.quad(f(0, body, 0), f(L, body, 0), f(L, body, -D), f(0, body, -D), CELLS.roof, linear(pick(['#B3AA9E', '#A39A8F', '#C2BBB0'])), { area: [0, 0, 1, 1] });
    const side = WALLS[(luck + 3) % WALLS.length], back = linear('#CFC6B8');
    kit.quad(f(0, 0, -D), f(0, 0, 0), f(0, top, 0), f(0, top, -D), CELLS.plaster, side, { low: 0.5 });
    kit.quad(f(L, 0, 0), f(L, 0, -D), f(L, top, -D), f(L, top, 0), CELLS.plaster, side, { low: 0.5 });
    kit.quad(f(L, 0, -D), f(0, 0, -D), f(0, top, -D), f(L, top, -D), CELLS.plaster, back, { low: 0.5 });
  }
  if (out) K.quad(f(0, body, out), f(L, body, out), f(L, body, 0), f(0, body, 0), CELLS.roof, tint);
  if (kind === 2) return;
  // On the roof
  if (rnd() < 0.7) { const s = between(1, Math.max(1.2, L - 4)); box(K, f, s, s + 2.8, body, body + 2.4, -8.5, -5, linear(pick(['#CFC6B8', '#C98765', '#B9B1A6'])), { cell: CELLS.plaster, faces: 'flrbt' }); box(K, f, s + 0.9, s + 1.8, body, body + 1.9, -5, -4.97, solid('#4A3A30'), { faces: 'f' }); }
  for (let k = Math.floor(rnd() * 3); k > 0; k--) { const s = between(1, L - 1), d = -between(4, 9.5), y = body + 0.5; box(K, f, s - 0.6, s + 0.6, body, y, d - 0.6, d + 0.6, CONCRETE, { faces: 'flr' }); post(K, f, s, d, y, y + 1.25, 0.6, 0.55, 8, BLACK); }
  if (old && rnd() < 0.3) { const s = L / 2; box(K, f, s - 1.3, s + 1.3, body, body + 0.5, -1.7, 0.1, tint, { cell: CELLS.plaster, faces: 'flrbt' }); for (const [a, d] of [[-1.1, -1.5], [1.1, -1.5], [1.1, -0.1], [-1.1, -0.1]]) box(K, f, s + a - 0.12, s + a + 0.12, body + 0.5, body + 2.2, d - 0.12, d + 0.12, tint, { faces: 'flrb' }); box(K, f, s - 1.6, s + 1.6, body + 2.2, body + 2.35, -2, 0.4, PALE, { faces: 'flrbtu' }); dome(K, f, s, -0.8, body + 2.35, 1.2, tint); }
}

/* ---------- Hawa Mahal ---------- */
// The front is one photo laid over a relief. Where each bay sits was read off the straightened photo (64 px to a metre, across
// from -0.5 m), and how far it stands out was measured in a point cloud made from 550 public photos (MegaScenes).
const WIDE = [240, 684, 1017, 1347, 1795], SLIM = [93, 397, 517, 850, 1182, 1515, 1637, 1947], AXIS = 1017;
const DEPTHS = [ // metres up, then metres out: the wall, the wide bays, the narrow bays
  [0.4, -0.75, -0.2, -0.2], [1.5, -0.78, -0.26, -0.26], [3.5, -0.65, -0.28, -0.2], [4, -0.5, -0.05, 0.06], [4.6, -0.45, -0.05, -0.1], [5.5, -0.4, -0.15, -0.15],
  [5.75, 0.05, 0.3, 0.3], [5.95, 0, 0.3, 0.3], [6.15, -0.3, 0.1, 0.08], [6.9, -0.38, 0.28, 0.28], [7.1, -0.38, 0.22, 0.22], [8.8, -0.38, 0.22, 0.22], [9, -0.3, 0.25, 0.45], [9.2, -0.28, 0.3, 0.25],
  [9.7, -0.25, 0.47, 0.2], [10.3, -0.22, 0.3, 0], [11, -0.35, 0, -0.06], [11.5, -0.45, -0.1, -0.15], [12, -0.5, 0.16, 0.14], [12.2, -0.5, 0.1, 0.1], [14.1, -0.5, 0.1, 0.1], [14.3, -0.4, 0.14, 0.33],
  [14.5, -0.35, 0.2, 0.14], [14.9, -0.3, 0.36, 0.1], [15.6, -0.3, 0.15, -0.06], [16.2, -0.4, -0.1, -0.16], [16.9, -0.52, 0.02, -0.02], [17.15, -0.52, -0.02, -0.04], [19.2, -0.5, 0, -0.02], [19.45, -0.4, 0.05, 0.2],
  [19.65, -0.34, 0.12, 0.02], [20, -0.3, 0.25, -0.05], [20.8, -0.25, 0.1, -0.15], [21.6, -0.2, -0.1, -0.16], [22, 0.02, 0.06, 0.06], [22.25, -0.1, -0.08, -0.08], [30, -0.12, -0.1, -0.1],
];
const TOPS = [ // the top storey, left half: middle, half width, foot, shoulder, peak, metres out
  [1017, 86, 22.2, 25.4, 27.4, 0.34], [838, 42, 22.8, 25.2, 26.6, 0.18], [893, 22, 22, 26.1, 26.9, 0.3], [775, 22, 22, 25.6, 26.5, 0.3], [665, 92, 22.1, 25.2, 26.2, 0.34],
  [555, 24, 21, 24.7, 25.5, 0.3], [495, 45, 21.1, 23.5, 24.6, 0.2], [435, 24, 20, 22.9, 23.7, 0.3], [372, 44, 20, 22, 23.2, 0.2], [312, 24, 19.6, 21.7, 22.3, 0.3],
];
const OUTLINE = [[112, 28.4], [205, 27.7], [465, 27.3], [520, 26], [605, 25.5], [665, 24], [735, 23.8], [885, 21.5], [1000, 20.4]]; // px from the middle, height of the highest spike
const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function relief(px, y) {
  const off = Math.abs(px - AXIS), z = y + (y > 16 ? 0.75 * step(540, 800, off) * step(16, 16.8, y) : 0); // the outer bays of the third row sit lower
  let k = 1;
  while (k < DEPTHS.length - 1 && DEPTHS[k][0] < z) k++;
  const a = DEPTHS[k - 1], b = DEPTHS[k], t = Math.min(1, Math.max(0, (z - a[0]) / (b[0] - a[0]))), [, wall, wide, slim] = a.map((v, i) => v + (b[i] - v) * t);
  const across = (c, half, flat) => { const e = Math.abs(px - c) / half; return e <= flat ? 1 : e <= 1 ? 1 - 0.62 * (e - flat) / (1 - flat) : 0; };
  let d = wall;
  if (y < 22) {
    for (const c of WIDE) d = Math.max(d, wall + (wide - wall) * across(c, 88, 0.55));
    for (const c of SLIM) d = Math.max(d, wall + (slim - wall) * across(c, 47, 0.35));
  }
  if (y > 19.5) for (const [c, half, foot, shoulder, peak, out] of TOPS) if (y >= foot) d = Math.max(d, -0.12 + out * across(px < AXIS ? c : 2 * AXIS - c, half, 0.45) * (1 - step(shoulder, peak + 0.4, y) * 0.7));
  return d;
}
function hawaMahal(u0, u1) {
  seed = 4242;
  const f = frame(-22.5, -u0, 0, -1), K = new Kit(), H = new Kit(), R = new Kit(), P = new Kit(), Q = new Kit(), W = u1 - u0, mid = W / 2, pink = linear('#B97357'), deep = linear('#BC7C62'), BACK = -2.9, WHITE = [1, 1, 1];
  const metres = (px) => px / 64 - 0.5, uv = (px, y) => [px / 2048, 1 - y * 64 / 1812], tall = (px) => (OUTLINE.find(([o]) => Math.abs(px - AXIS) <= o) ?? [0, 0])[1];
  const sheet = (xs, ys) => {
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
      const a = xs[i], b = xs[i + 1], y0 = ys[j], y1 = ys[j + 1];
      if (y0 > Math.max(tall(a), tall(b))) break;
      const q = (px, y) => f(metres(px), y, relief(px, y));
      P.quad(q(a, y0), q(b, y0), q(b, y1), q(a, y1), PLAIN, WHITE, { uvs: [uv(a, y0), uv(b, y0), uv(b, y1), uv(a, y1)] });
    }
  };
  const edges = (c, half, flat) => [c - half - 4, c - half, c - half * flat, c + half * flat, c + half, c + half + 4], tidy = (list) => [...new Set([30, ...list, 2008])].filter((v) => v >= 30 && v <= 2008).sort((a, b) => a - b).filter((v, i, all) => !i || v - all[i - 1] > 2.5);
  const low = [...WIDE.flatMap((c) => edges(c, 88, 0.55)), ...SLIM.flatMap((c) => edges(c, 47, 0.35))];
  sheet(tidy(low), DEPTHS.map((v) => v[0]).filter((y) => y <= 19.45));
  sheet(tidy([...low, ...TOPS.flatMap(([c, half]) => [...edges(c, half, 0.45), ...edges(2 * AXIS - c, half, 0.45)])].filter((px) => px > 100 && px < 1934)), [19.45, 19.7, 20, 20.4, 20.8, 21.2, 21.6, 22, 22.25, 22.8, 23.4, 24, 24.6, 25.2, 25.7, 26.2, 26.7, 27.4, 28.2]);
  for (const [a, b] of [[30, 106], [1928, 2008]]) sheet([a, (a + b) / 2, b], [19.45, 20.4]);
  Q.quad(f(metres(30), 0.4, 0), f(metres(2008), 0.4, 0), f(metres(2008), 28.2, 0), f(metres(30), 28.2, 0), PLAIN, WHITE, { uvs: [uv(30, 0.4), uv(2008, 0.4), uv(2008, 28.2), uv(30, 28.2)] });
  // The thin building behind the front: follows the outline a little lower
  const steps = [[0.2, 17.6], [2.1, 19.2], [4.5, 21.2], [6.4, 22.4], [8.5, 24.2], [11.6, 24.8], [14.2, 25.6]];
  for (const kit of [K, R]) steps.forEach(([s0, y], k) => {
    const s1 = steps[k + 1]?.[0] ?? mid, below = steps[k - 1]?.[1] ?? 0, front = y > 20 ? -0.3 : -0.85, back = y > 20 ? -1.7 : BACK;
    for (const e of [0, 1]) {
      const a = e ? W - s1 : s0, b = e ? W - s0 : s1, g = e ? b : a;
      kit.quad(f(a, 0, front), f(b, 0, front), f(b, y, front), f(a, y, front), CELLS.plaster, pink, { low: 0.6, high: 0.8 });
      kit.quad(f(b, 0, back), f(a, 0, back), f(a, y, back), f(b, y, back), CELLS.tower, pink);
      kit.quad(f(a, y, front), f(b, y, front), f(b, y, back), f(a, y, back), CELLS.roof, pink);
      kit.quad(...(e ? [f(g, below, front), f(g, below, back), f(g, y, back), f(g, y, front)] : [f(g, below, back), f(g, below, front), f(g, y, front), f(g, y, back)]), CELLS.plaster, pink);
    }
  });
  // Platform with its steps and railing
  box(K, f, -1, W + 1, 0, 0.6, 0, 5.4, STONE, { cell: CELLS.plaster, faces: 'flrt', low: 0.75 });
  for (let k = 0; k < 3; k++) box(K, f, mid - 4, mid + 4, 0, 0.45 - k * 0.15, 5.4 + k * 0.35, 5.75 + k * 0.35, STONE, { faces: 'flrt' });
  for (let s = -1; s < W + 1; s += 2.56) if (Math.abs(s + 1.28 - mid) > 4) H.quad(f(s, 0.6, 5.3), f(s + 2.56, 0.6, 5.3), f(s + 2.56, 1.7, 5.3), f(s, 1.7, 5.3), CELLS.rails, pink, { area: [0, 0.02, 1, 0.48] });
  for (const s of [-1, W + 1]) for (let d = 0; d < 5; d += 2.56) H.quad(f(s, 0.6, d), f(s, 0.6, d + 2.56), f(s, 1.7, d + 2.56), f(s, 1.7, d), CELLS.rails, pink, { area: [0, 0.02, 1, 0.48] });
  // The wings' roof behind the front, and the tall plain blocks on both sides
  for (const kit of [K, R]) {
    box(kit, f, 0, W, 0, 8.6, -11, BACK, pink, { cell: CELLS.tower, faces: 'lrbt' });
    for (const [s0, s1, d0, h] of [[-21, 0.1, -2.6, 18.6], [W - 0.1, W + 12.5, -2.4, 20.2]]) {
      const n = Math.round((s1 - s0) / 5), m = Math.round(h / 5.2);
      for (let a = 0; a < n; a++) for (let b = 0; b < m; b++) { const x = (k) => s0 + (s1 - s0) * k / n, y = (k) => h * k / m; kit.quad(f(x(a), y(b), d0), f(x(a + 1), y(b), d0), f(x(a + 1), y(b + 1), d0), f(x(a), y(b + 1), d0), (a * 2 + b * 3) % 5 < 2 ? CELLS.tower : CELLS.plaster, deep); }
      box(kit, f, s0, s1, 0, h, -11, d0, deep, { cell: CELLS.tower, faces: 'lrbt' });
      box(kit, f, s0 - 0.2, s1 + 0.2, h - 0.1, h + 0.1, d0 - 0.1, d0 + 0.45, PALE, { faces: 'ftu' });
      for (let s = s0; s < s1 - 0.5; s += 2.5) H.quad(f(s, h + 0.05, d0 + 0.3), f(Math.min(s1, s + 2.5), h + 0.05, d0 + 0.3), f(Math.min(s1, s + 2.5), h + 1.25, d0 + 0.3), f(s, h + 1.25, d0 + 0.3), CELLS.teeth, PALE, { area: [0, 0.52, 1, 0.99] });
    }
  }
  const chhatri = (s, d, y, r) => { box(K, f, s - r, s + r, y, y + 0.4, d - r, d + r, pink, { faces: 'flrbt' }); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(K, f, s + a * r * 0.85 - 0.14, s + a * r * 0.85 + 0.14, y + 0.4, y + 2.3, d + b * r * 0.85 - 0.14, d + b * r * 0.85 + 0.14, pink, { faces: 'flrb' }); box(K, f, s - r * 1.3, s + r * 1.3, y + 2.3, y + 2.44, d - r * 1.3, d + r * 1.3, PALE, { faces: 'flrbtu' }); dome(K, f, s, d, y + 2.44, r * 1.02, pink); };
  chhatri(-18.8, -5, 18.6, 1.5); chhatri(W + 2.6, -5, 20.2, 1.7);
  return { solid: K, holes: H, rough: R, photo: P, roughPhoto: Q };
}

/* ---------- things on the street ---------- */
const facing = (f, e) => f(0, 0, e).map((v, k) => v - f(0, 0, 0)[k]);
const wheel = (K, f, s, d, r, t) => {
  const p = (k, D, R = r) => f(s + Math.cos(k * Math.PI / 4 + 0.39) * R, r + Math.sin(k * Math.PI / 4 + 0.39) * R, D);
  for (const e of [-1, 1]) {
    const D = d + e * t, o = { normal: facing(f, e) };
    for (const [a, b, c, g] of [[0, 1, 2, 3], [0, 3, 4, 7], [4, 5, 6, 7]]) K.quad(p(a, D), p(b, D), p(c, D), p(g, D), PLAIN, BLACK, o);
    if (r < 0.34) K.quad(p(0, D + e * 0.01, r * 0.5), p(2, D + e * 0.01, r * 0.5), p(4, D + e * 0.01, r * 0.5), p(6, D + e * 0.01, r * 0.5), PLAIN, HUB, o);
  }
  for (let k = 0; k < 8; k++) K.quad(p(k, d - t), p(k + 1, d - t), p(k + 1, d + t), p(k, d + t), PLAIN, BLACK);
};
const HUB = solid('#5C5E61');
// Side outline pushed out to a width. Points run clockwise seen from the driver's right, bottom left first.
function hull(K, f, outline, d0, d1, tint, glass = []) {
  const mx = outline.reduce((t, p) => t + p[0], 0) / outline.length, my = outline.reduce((t, p) => t + p[1], 0) / outline.length;
  outline.forEach((a, k) => {
    const b = outline[(k + 1) % outline.length], c = glass.includes(k) ? solid('#20282E') : tint;
    K.quad(f(a[0], a[1], d1), f(a[0], a[1], d0), f(b[0], b[1], d0), f(b[0], b[1], d1), PLAIN, c);
    if (k % 2 === 0) { const e = outline[(k + 2) % outline.length]; for (const [d, flip] of [[d1, 1], [d0, 0]]) { const q = [[mx, my], a, b, e].map(([x, y]) => f(x, y, d)); K.quad(...(flip ? q : [q[0], q[3], q[2], q[1]]), PLAIN, tint, { normal: f(0, 0, flip ? 1 : -1).map((v, j) => v - f(0, 0, 0)[j]) }); } }
  });
}
const under = []; // what stands on wheels: [x, z, x ahead, z ahead, half length, half width], for the soft patch below it (soft.js)
let parked = []; // those of them that are always there
const underneath = (f, l, w) => { const o = f(0, 0, 0), a = f(1, 0, 0); under.push([o[0], o[2], a[0] - o[0], a[2] - o[2], l, w]); };
// A parked scooter as seen from far off
function farScooter(K, f, paint) {
  underneath(f, 0.85, 0.26); for (const s of [-0.62, 0.64]) box(K, f, s - 0.2, s + 0.2, 0.04, 0.46, -0.05, 0.05, BLACK, { faces: 'flrb' });
  hull(K, f, [[-0.88, 0.5], [-0.78, 0.74], [-0.05, 0.72], [0.02, 0.36]], -0.16, 0.16, paint); box(K, f, -0.75, 0.02, 0.74, 0.84, -0.13, 0.13, BLACK, { faces: 'flrbt' });
  hull(K, f, [[0.38, 0.3], [0.32, 1.08], [0.44, 1.06], [0.54, 0.34]], -0.16, 0.16, paint); box(K, f, 0.34, 0.38, 1.0, 1.06, -0.33, 0.33, BLACK, { faces: 'flrbt' });
}
// A scooter in rounded parts, about 380 triangles. A parked one leans on its stand.
function scooter(K, f, paint, rider) {
  const o = f(0, 0, 0), lean = rider ? 0 : 0.09, g = (s, y, d) => f(s, y, d + y * lean), long = (s, y, d) => g(y, -s, d); // long: a lathe lying along the scooter
  const grey = solid('#8F9296'), all = (n, c) => Array(n).fill(c);
  underneath(f, 0.85, 0.26);
  for (const s of [-0.62, 0.66]) { // tyre and hub
    const side = (x, y, z) => g(s + x, 0.25 + z, y);
    lathe(K, side, [[-0.05, 0.15, 0.15], [-0.045, 0.23, 0.23], [0, 0.25, 0.25], [0.045, 0.23, 0.23], [0.05, 0.15, 0.15]], 8, all(4, BLACK));
    for (const e of [-1, 1]) K.quad(...[0, 1, 2, 3].map((k) => { const t = Math.PI / 4 + e * k * Math.PI / 2; return g(s + Math.cos(t) * 0.21, 0.25 + Math.sin(t) * 0.21, e * 0.04); }), PLAIN, HUB, { normal: g(0, 0, e).map((v, j) => v - o[j]) });
  }
  lathe(K, long, [[-0.93, 0.03, 0.05, -0.66], [-0.84, 0.13, 0.12, -0.62], [-0.4, 0.21, 0.175, -0.55], [0.02, 0.1, 0.12, -0.5]], 8, all(3, paint)); // the body over the engine
  lathe(K, long, [[-0.82, 0.01, 0.05, -0.78], [-0.68, 0.065, 0.14, -0.785], [-0.06, 0.055, 0.12, -0.755], [0.04, 0.01, 0.05, -0.73]], 6, all(3, BLACK)); // the seat
  box(K, g, -0.04, 0.42, 0.27, 0.34, -0.15, 0.15, BLACK, { faces: 'fbt' });
  lathe(K, g, [[0.27, 0.05, 0.12, 0.45], [0.45, 0.07, 0.19, 0.47], [0.75, 0.065, 0.18, 0.43], [0.93, 0.06, 0.1, 0.39]], 8, all(3, paint)); // the shield before the knees
  lathe(K, g, [[0.92, 0.07, 0.09, 0.38], [1.0, 0.1, 0.15, 0.39], [1.08, 0.07, 0.12, 0.37], [1.1, 0.01, 0.03, 0.36]], 6, all(3, paint)); // the head
  lathe(K, long, [[0.47, 0.055, 0.075, -1.0], [0.515, 0.002, 0.002, -1.0]], 6, [PALE]); // its lamp
  lathe(K, g, [[0.42, 0.24, 0.075, 0.65], [0.5, 0.17, 0.07, 0.63], [0.54, 0.03, 0.03, 0.62]], 6, all(2, paint)); // over the front wheel
  box(K, g, 0.34, 0.38, 1.01, 1.05, -0.33, 0.33, BLACK, { faces: 'flrbt' });
  for (const e of [-1, 1]) { box(K, g, 0.35, 0.36, 1.05, 1.17, e * 0.2 - 0.008, e * 0.2 + 0.008, BLACK, { faces: 'lr' }); box(K, g, 0.345, 0.365, 1.15, 1.23, e * 0.24 - 0.05, e * 0.24 + 0.05, BLACK, { faces: 'lr' }); }
  box(K, g, -0.95, -0.9, 0.62, 0.7, -0.06, 0.06, solid('#A3201E'), { faces: 'ltfb' }); box(K, g, -0.94, -0.93, 0.44, 0.54, -0.1, 0.1, PALE, { faces: 'l' });
  lathe(K, long, [[-0.86, 0.045, 0.045, -0.27], [-0.25, 0.03, 0.03, -0.24]], 4, [grey], { d: 0.16 });
  if (!rider) return;
  const c = pick(CLOTH), helmet = pick(PAINT), legs = [pick([CLOTH[11], CLOTH[4]]), pick([CLOTH[11], CLOTH[4]])][0], skin = solid('#8A5A3C');
  lathe(K, f, [[0.82, 0.13, 0.17, -0.3], [1.0, 0.12, 0.16, -0.28], [1.25, 0.12, 0.2, -0.24], [1.38, 0.09, 0.18, -0.21], [1.45, 0.05, 0.06, -0.19]], 8, all(4, c));
  lathe(K, f, [[1.42, 0.05, 0.05, -0.18], [1.5, 0.09, 0.08, -0.16], [1.56, 0.13, 0.12, -0.17]], 8, [skin, skin]);
  lathe(K, f, [[1.55, 0.135, 0.12, -0.17], [1.66, 0.14, 0.125, -0.18], [1.75, 0.09, 0.085, -0.18], [1.78, 0.01, 0.01, -0.18]], 8, all(3, helmet));
  const limb = (from, to, r0, r1, tint) => { const l = Math.hypot(to[0] - from[0], to[1] - from[1]), cs = (to[1] - from[1]) / l, sn = (to[0] - from[0]) / l; lathe(K, (s, y, d) => f(from[0] + s * cs + y * sn, from[1] - s * sn + y * cs, from[2] + d + (to[2] - from[2]) * y / l), [[0, r0, r0], [l, r1, r1]], 6, [tint]); };
  for (const e of [-1, 1]) {
    limb([-0.28, 0.86, e * 0.1], [0.16, 0.8, e * 0.17], 0.09, 0.07, legs); limb([0.16, 0.84, e * 0.17], [0.1, 0.36, e * 0.13], 0.07, 0.05, legs); box(K, f, 0.04, 0.27, 0.34, 0.41, e * 0.13 - 0.045, e * 0.13 + 0.045, BLACK, { faces: 'flrbt' });
    limb([-0.21, 1.36, e * 0.19], [-0.02, 1.12, e * 0.27], 0.055, 0.045, c); limb([-0.02, 1.13, e * 0.27], [0.33, 1.05, e * 0.28], 0.045, 0.035, skin);
  }
}
function auto(K, f) {
  const green = solid('#2E6B43'), yellow = solid('#E0B62C'); underneath(f, 1.35, 0.7);
  wheel(K, f, -0.8, 0.58, 0.24, 0.07); wheel(K, f, -0.8, -0.58, 0.24, 0.07); wheel(K, f, 1.12, 0, 0.24, 0.06);
  hull(K, f, [[-1.32, 0.35], [-1.34, 0.95], [0.35, 0.85], [0.5, 0.35]], -0.66, 0.66, green); hull(K, f, [[0.5, 0.35], [0.72, 1.02], [1.16, 0.98], [1.36, 0.45]], -0.46, 0.46, green);
  hull(K, f, [[-1.36, 1.55], [-1.2, 1.78], [0.55, 1.8], [0.78, 1.62]], -0.7, 0.7, yellow); hull(K, f, [[-1.34, 0.95], [-1.36, 1.55], [-0.75, 1.6], [-0.6, 0.95]], -0.68, 0.68, yellow);
  K.quad(f(0.72, 1.02, 0.6), f(0.72, 1.02, -0.6), f(0.76, 1.64, -0.66), f(0.76, 1.64, 0.66), PLAIN, solid('#27313A')); box(K, f, -0.6, 0.5, 0.85, 1.6, -0.5, 0.5, BLACK, { faces: 'fb' });
}
function car(K, f, paint) {
  underneath(f, 1.95, 0.85); for (const s of [-1.2, 1.22]) for (const e of [-0.74, 0.74]) wheel(K, f, s, e, 0.3, 0.08);
  hull(K, f, [[-1.9, 0.32], [-1.94, 0.78], [-1.7, 0.95], [1.1, 0.95], [1.85, 0.78], [1.92, 0.32]], -0.8, 0.8, paint); hull(K, f, [[-1.6, 0.95], [-1.2, 1.46], [0.35, 1.48], [1.08, 0.95]], -0.71, 0.71, solid('#1E262C'));
  box(K, f, -1.16, 0.32, 1.46, 1.5, -0.7, 0.7, paint, { faces: 'flrbt' }); box(K, f, 1.86, 1.94, 0.6, 0.72, -0.68, 0.68, PALE, { faces: 'r' }); box(K, f, -1.96, -1.9, 0.64, 0.78, -0.7, 0.7, solid('#8E1B1B'), { faces: 'l' });
}
function rickshaw(K, f, rider) {
  const red = solid(pick(['#A32C2C', '#B5472D', '#274B8F'])); underneath(f, 1.2, 0.4); wheel(K, f, -0.6, 0.46, 0.36, 0.03); wheel(K, f, -0.6, -0.46, 0.36, 0.03); wheel(K, f, 1.1, 0, 0.34, 0.03);
  box(K, f, -0.9, -0.2, 0.75, 0.92, -0.42, 0.42, red, { faces: 'flrbt' }); box(K, f, -0.98, -0.86, 0.9, 1.4, -0.42, 0.42, red, { faces: 'flrbt' }); hull(K, f, [[-1.02, 1.4], [-0.9, 1.95], [-0.3, 2.0], [-0.1, 1.86]], -0.46, 0.46, red);
  box(K, f, -0.3, 1.1, 0.55, 0.61, -0.03, 0.03, IRON, { faces: 'fbt' }); box(K, f, 0.35, 0.6, 0.95, 1.0, -0.1, 0.1, BLACK, { faces: 'flrbt' }); if (rider) { post(K, f, 0.45, 0, 1, 1.55, 0.18, 0.2, 5, pick(CLOTH)); post(K, f, 0.5, 0, 1.58, 1.82, 0.1, 0.1, 5, solid('#8A5A3C')); box(K, f, 0.4, 0.7, 0.6, 1.0, -0.16, 0.16, CLOTH[11], { faces: 'flrbt' }); }
}
function cart(K, f) {
  for (const s of [-0.7, 0.7]) for (const e of [-0.45, 0.45]) wheel(K, f, s, e, 0.3, 0.03);
  box(K, f, -1.1, 1.1, 0.72, 0.86, -0.6, 0.6, solid('#7A5A3C'), { faces: 'flrbtu' }); underneath(f, 1, 0.5);
  for (let k = 0; k < 5; k++) { const s = -0.85 + k * 0.42, c = solid(pick(['#E08A1E', '#F0C23A', '#5F8F3A', '#C23B2E', '#E9DFC8', '#B4552A'])); hull(K, f, [[s - 0.2, 0.86], [s - 0.1, 1.06], [s + 0.1, 1.06], [s + 0.2, 0.86]], -0.5, 0.5, c); }
  if (rnd() < 0.6) { const c = pick(CLOTH); post(K, f, 0.9, 0.3, 0.86, 2.3, 0.03, 0.03, 4, IRON); for (let k = 0; k < 8; k++) { const q = (j, r, y) => f(0.4 + Math.cos(j * Math.PI / 4) * r, y, 0.1 + Math.sin(j * Math.PI / 4) * r); K.quad(q(k + 1, 1.5, 2.2), q(k, 1.5, 2.2), q(k, 0.02, 2.7), q(k + 1, 0.02, 2.7), PLAIN, k % 2 ? c : PALE); } }
}
// The table of somebody you can talk to (talk/who.js): scarves, bangles and shoes. s runs to the right as you face it, d towards you.
let STALL = null;
function stall(K, f) {
  const wood = solid('#6B4A33'), red = solid('#8A2B36'), cream = CLOTH[9], blue = CLOTH[4], gold = GOLD, dyes = [0, 2, 3, 8, 4, 1].map((k) => CLOTH[k]);
  box(K, f, -1.05, 1.05, 0, 0.74, -0.27, 0.27, red, { faces: 'flr', low: 0.6 });
  box(K, f, -1.1, 1.1, 0.74, 0.79, -0.31, 0.31, cream, { faces: 'flrbt' });
  for (const y of [0.12, 0.6]) K.quad(f(-1.05, y, 0.275), f(1.05, y, 0.275), f(1.05, y + 0.05, 0.275), f(-1.05, y + 0.05, 0.275), PLAIN, gold);
  // Scarves: a folded pile, and one laid out over the edge with rows of printed flowers
  for (let k = 0; k < 5; k++) box(K, f, -0.8 + (k % 2) * 0.02, -0.52 + (k % 2) * 0.015, 0.79 + k * 0.035, 0.822 + k * 0.035, -0.22, 0.02, dyes[k], { faces: 'flrbt', low: 0.8 });
  const sheet = (s0, s1, y0, y1, d0, d1, c, o) => K.quad(f(s0, y0, d1), f(s1, y0, d1), f(s1, y1, d0), f(s0, y1, d0), PLAIN, c, o);
  sheet(-0.46, -0.14, 0.797, 0.797, -0.24, 0.318, blue); sheet(-0.46, -0.14, 0.34, 0.797, 0.32, 0.33, blue, { low: 0.8 });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) { const s = -0.41 + i * 0.11, y = 0.42 + j * 0.08; for (const [a, b, c] of [[0.026, 0.009, cream], [0.009, 0.026, cream], [0.009, 0.009, CLOTH[1]]]) K.quad(f(s - a, y - b, 0.336 + (c === cream ? 0 : 0.002)), f(s + a, y - b, 0.336 + (c === cream ? 0 : 0.002)), f(s + a, y + b, 0.334 + (c === cream ? 0 : 0.002)), f(s - a, y + b, 0.334 + (c === cream ? 0 : 0.002)), PLAIN, c); }
  sheet(-0.46, -0.14, 0.345, 0.375, 0.334, 0.334, gold);
  // Bangles: sets on three stands
  for (let k = 0; k < 3; k++) {
    const s = 0 + k * 0.12, d = k === 1 ? -0.1 : 0.06, n = 9 + (k === 1 ? 3 : 0);
    post(K, f, s, d, 0.79, 0.83 + n * 0.02, 0.022, 0.018, 6, wood);
    for (let j = 0; j < n; j++) { const y = 0.8 + j * 0.02; lathe(K, f, [[y, 0.034, 0.034], [y + 0.008, 0.043, 0.043], [y + 0.016, 0.034, 0.034]], 9, j % 3 === 2 ? [gold, gold] : [dyes[(k * 2 + j) % 6], dyes[(k * 2 + j) % 6]], { s, d }); }
  }
  // Mojari: two pairs with curled toes, turned to you
  for (const [s, c, trim] of [[0.4, CLOTH[0], gold], [0.51, CLOTH[0], gold], [0.68, solid('#8A5A2E'), cream], [0.79, solid('#8A5A2E'), cream]]) {
    const g = f.sub(s, 0, -Math.PI / 2), G = (x, y, d) => g(x, 0.79 + y, d); // the toe points to you
    lathe(K, (a, y, b) => G(y, -a, b), [[-0.15, 0.012, 0.018, -0.03], [-0.12, 0.03, 0.034, -0.032], [-0.04, 0.03, 0.036, -0.032], [0.05, 0.024, 0.042, -0.026], [0.12, 0.016, 0.03, -0.018], [0.165, 0.008, 0.012, -0.03], [0.17, 0.006, 0.006, -0.055], [0.15, 0.002, 0.002, -0.07]], 8, [c, c, c, trim, c, trim, trim]);
    K.quad(G(-0.13, 0.064, 0.022), G(0.015, 0.06, 0.026), G(0.015, 0.06, -0.026), G(-0.13, 0.064, -0.022), PLAIN, solid('#2B1D16'), { normal: [0, 1, 0] }); // where the foot goes in
  }
  // More scarves on a rail to the left
  for (const s of [-2.35, -1.3]) post(K, f, s, 0, 0, 1.72, 0.025, 0.025, 5, wood);
  box(K, f, -2.4, -1.25, 1.7, 1.74, -0.02, 0.02, wood, { faces: 'flrbt' });
  for (let k = 0; k < 6; k++) { const s = -2.3 + k * 0.165, y = 0.55 + (k * 37 % 5) * 0.05, c = dyes[k], e = 0.03 + (k % 2) * 0.02; for (const [d, flip] of [[e, 0], [-e, 1]]) K.quad(...(flip ? [f(s + 0.15, y, d), f(s, y, d), f(s, 1.75, -0.021), f(s + 0.15, 1.75, -0.021)] : [f(s, y, d), f(s + 0.15, y, d), f(s + 0.15, 1.75, 0.021), f(s, 1.75, 0.021)]), PLAIN, c, { low: 0.75 }); K.quad(f(s, y + 0.06, e + 0.004), f(s + 0.15, y + 0.06, e + 0.004), f(s + 0.15, y + 0.11, e + 0.003), f(s, y + 0.11, e + 0.003), PLAIN, k % 2 ? gold : cream); }
}
/* ---------- the ground ---------- */
const paved = { p: [], t: [], c: [], i: [] };
const ASPHALT = linear('#474747'), SLAB = linear('#9A8E80'), ROUGH = linear('#7F776D'), MARK = linear('#C9C5B8');
function ground(corners, tone, kind, pics, shade = [1, 1, 1, 1]) { // corners as [u, v]
  const o = paved.p.length / 3;
  corners.forEach(([u, v], k) => { paved.p.push(v, 0, -u); paved.t.push(...(pics ? pics[k] : [v, u])); paved.c.push(...tone.map((c) => Math.round(Math.min(1, c * shade[k]) * 255)), kind); });
  for (let k = 1; k < corners.length - 1; k++) {
    const [a, b, c] = [corners[0], corners[k], corners[k + 1]], up = -(b[0] - a[0]) * (c[1] - a[1]) + (b[1] - a[1]) * (c[0] - a[0]);
    paved.i.push(o, ...(up > 0 ? [o + k, o + k + 1] : [o + k + 1, o + k]));
  }
}
// A carriageway between two points, [u, v]; half is half its width.
function carriageway(a, b, half) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L], q = (p, e) => [p[0] + n[0] * e, p[1] + n[1] * e], at = (t) => [a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L];
  for (const [e0, e1] of [[-half, 0], [0, half]]) ground([q(a, e0), q(b, e0), q(b, e1), q(a, e1)], ASPHALT, 1, [[e0, 0], [e0, L], [e1, L], [e1, 0]]);
  return { L, q, at, n };
}
function roads(A) {
  ground([[-56, -62], [56, -62], [56, 53], [-56, 53]], ROUGH, 4); ground([[50, -23.5], [245, -21.4], [245, 11.8], [50, 17]], SLAB, 3); ground([[-140, -17], [-50, -18], [-50, 13.5], [-140, 15.6]], SLAB, 3);
  ground([[-18, -55], [12, -55], [7, -150], [-21, -150]], SLAB, 3); ground([[-15.2, 44], [17.2, 44], [20.2, 150], [-14.2, 150]], SLAB, 3);
  for (const [u, v, du, dv] of [[130.9, -26, 2.2, 5], [163.5, 17.5, 1.7, 5]]) ground([[u - du, v - dv], [u + du, v - dv], [u + du, v + dv], [u - du, v + dv]], SLAB, 3); // the lanes between the houses
  for (const [u, v] of [[-22, -106], [-18, 81.5]]) ground([[u - 5, v - 2.2], [u + 5, v - 2.2], [u + 5, v + 2.2], [u - 5, v + 2.2]], SLAB, 3);
  const disc = (r, tone, kind, n = 32) => { const c = Array.from({ length: n }, (_, k) => [Math.cos(k / n * 6.2832) * r, Math.sin(k / n * 6.2832) * r]); for (let k = 0; k < n; k++) { const a = c[k], b = c[(k + 1) % n]; ground([[0, 0], a, b], tone, kind, kind === 1 ? [[0, 20], [0, 20], [0, 20]] : undefined); } };
  const lanes = [[[27, -6.6], [245, -6.9]], [[27, 4], [245, 2.6]], [[-27, -6.4], [-140, -6.6]], [[-27, 3.7], [-140, 3.6]], [[2.6, -27], [-1.9, -150]], [[-6.8, -27], [-11, -150]], [[5.2, 27], [6.2, 150]], [[-5.4, 27], [-5, 150]]].map(([a, b]) => carriageway(a, b, Math.abs(b[0]) > 100 ? 4.35 : 3.9));
  disc(34, ASPHALT, 1);
  const stroke = (lane, t0, t1, e, w) => { const a = lane.at(t0), b = lane.at(t1), m = (p, d) => [p[0] + lane.n[0] * d, p[1] + lane.n[1] * d]; ground([m(a, e - w), m(b, e - w), m(b, e + w), m(a, e + w)], MARK, 2); };
  for (const lane of lanes) {
    for (let t = 24; t < lane.L - 4; t += 9) stroke(lane, t, t + 3, 0, 0.07);
    for (const e of [-3.2, 3.2]) stroke(lane, 22, lane.L, e, 0.05);
    for (let e = -3.4; e < 3.5; e += 1) stroke(lane, 12, 15.5, e, 0.26); // zebra crossing
    stroke(lane, 17.5, 17.9, 0, 3.4);
  }
  // Middle of Badi Chaupar, kerbs and the dividers with their railing
  const f = frame(0, 0, 1, 0), M = area('middle'), K = M.solid;
  disc(20.5, SLAB, 3);
  for (let k = 0; k < 32; k++) { const q = (j, r, y) => { const a = j / 32 * 6.2832; return [Math.sin(a) * r, y, -Math.cos(a) * r]; }; K.quad(q(k + 1, 20.5, 0), q(k, 20.5, 0), q(k, 20.5, 0.22), q(k + 1, 20.5, 0.22), PLAIN, STONE); K.quad(q(k + 1, 20.5, 0.22), q(k, 20.5, 0.22), q(k, 20, 0.22), q(k + 1, 20, 0.22), PLAIN, STONE); if (k % 8 !== 0) M.holes.quad(q(k + 1, 18.5, 0.1), q(k, 18.5, 0.1), q(k, 18.5, 1.15), q(k + 1, 18.5, 1.15), CELLS.rails, STONE, { area: [0, 0.52, 1, 0.99] }); }
  const pool = f.sub(0, 0, 0.08); for (let k = 0; k < 3; k++) { const r = 10 - k * 1.1, h = 0.55 - k * 0.12; for (const turn of [0, 1, 2, 3]) box(K, pool.sub(0, 0, turn * Math.PI / 2), -r, r, 0, h, r - 1.1, r, STONE, { cell: CELLS.plaster, faces: 'ftb', low: 0.8 }); }
  K.quad(pool(-7, 0.2, 7), pool(7, 0.2, 7), pool(7, 0.2, -7), pool(-7, 0.2, -7), PLAIN, solid('#2F4A4A')); post(K, pool, 0, 0, 0.2, 1.4, 1.2, 0.8, 8, STONE); post(K, pool, 0, 0, 1.4, 1.6, 1.7, 1.8, 8, STONE);
  const divider = (a, b) => { // [u, v] points
    const X = a[1], Z = -a[0], L = Math.hypot(b[1] - a[1], b[0] - a[0]), g = frame(X, Z, (b[1] - a[1]) / L, -(b[0] - a[0]) / L), [cx, , cz] = g(L / 2, 0, 0), T = area(areaOf(cx, cz));
    box(T.solid, g, 0, L, 0, 0.28, -0.7, 0.7, STONE, { cell: CELLS.plaster, faces: 'flrbt', low: 0.75, area: [0, 0.4, 1, 0.5] });
    for (let s = 0; s < L - 3; s += 3.5) { box(T.solid, g, s, s + 0.34, 0.28, 1.4, -0.17, 0.17, solid('#BE7A60'), { faces: 'flrbt' }); T.holes.quad(g(s + 0.34, 0.3, 0), g(s + 3.5, 0.3, 0), g(s + 3.5, 1.3, 0), g(s + 0.34, 1.3, 0), CELLS.rails, STONE, { area: [0, 0.02, 1, 0.48] }); }
    for (let s = 13; s < L; s += 26) lampPost(T, g, s);
  };
  for (const [a, b] of [[[38, -1.3], [230, -2]], [[-38, -1.3], [-128, -1.5]], [[-2.2, -39], [-6, -138]], [[0, 39], [0.55, 138]]]) { // with a gap to cross by every 48 m
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (s) => [a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L];
    for (let s = 0; s < L; s += 48) { const last = L - s < 60; divider(at(s), at(last ? L : s + 43.5)); if (last) break; }
  }
  // Kerbs along the footpaths
  for (const [a, b] of [[[32, -11.1], [245, -11.4]], [[32, 8.5], [245, 7.1]], [[-32, -10.9], [-140, -11.1]], [[-32, 8.2], [-140, 8.1]], [[6.6, -33], [2.1, -150]], [[-10.8, -33], [-15, -150]], [[9.2, 33], [10.2, 150]], [[-9.4, 33], [-9, 150]]]) { const L = Math.hypot(b[1] - a[1], b[0] - a[0]), g = frame(a[1], -a[0], (b[1] - a[1]) / L, -(b[0] - a[0]) / L), [cx, , cz] = g(L / 2, 0, 0); box(area(areaOf(cx, cz)).solid, g, 0, L, 0, 0.17, -0.14, 0.14, CONCRETE, { faces: 'fbt', low: 0.7 }); }
}
const lamps = [];
function lampPost(A, g, s) {
  slim(A.solid, () => post(A.solid, g, s, 0, 0.28, 8.2, 0.11, 0.06, 6, IRON, { cap: false }));
  for (const e of [-1, 1]) { A.solid.quad(g(s - 0.05, 8.1, 0), g(s + 0.05, 8.1, 0), g(s + 0.05, 8.7, e * 1.9), g(s - 0.05, 8.7, e * 1.9), PLAIN, IRON); box(A.solid, g, s - 0.14, s + 0.14, 8.62, 8.74, Math.min(e * 1.7, e * 2.4), Math.max(e * 1.7, e * 2.4), PALE, { faces: 'flrbtu' }); lamps.push(...g(s, 8.5, e * 2.05)); }
}

function life() {
  seed = 991;
  const at = (u, v, turn) => frame(v, -u, Math.cos(turn), Math.sin(turn)), small = (u, v) => area(areaOf(v, -u)).small;
  // Rows of parked two-wheelers, nose to the kerb
  for (const [u0, u1, v0, v1, face] of [[116, 240, -13, -12.9, 0], [58, 238, 10.2, 8.8, Math.PI], [-134, -60, -12.8, -12.8, 0], [-134, -58, 9.9, 9.8, Math.PI]]) for (let u = u0; u < u1; u += 0.95) { if ((u > 126 && u < 136 && v0 < 0) || rnd() < 0.5 + 0.35 * Math.sin(u * 0.13)) continue; const A = STALL && v0 > 0 && Math.abs(u - STALL[0]) < 4 ? { bikes: new Kit(), farBikes: new Kit() } /* room before the stall */ : area(`${areaOf(v0, -u)} ${Math.floor(u / 62)}`) /* 62 m at a time, so only the near ones are drawn finely */, f = at(u, v0 + (v1 - v0) * (u - u0) / (u1 - u0), face + between(-0.2, 0.2)), paint = pick(PAINT); scooter(A.bikes, f, paint, false); under.pop(); farScooter(A.farBikes, f, paint); if (!A.solid) under.pop(); }
  for (const [u, v, t] of [[150, 9.8, 1.55], [158, 9.8, 1.6], [205, -13.6, 1.57], [-95, 10.2, 1.57], [-118, -13.1, 1.6], [8.5, 12 + 60, 0], [-13.4, 92, 0.02], [9, -98, -0.05], [40, 34, 0.8], [-44, 34, 2.3]]) car(small(u, v), at(u, v, t), pick(PAINT));
  for (const [u, v, t] of [[38, -40, 0.4], [40, -44, 0.6], [36, -47, 0.2], [-37, -44, 1], [42, 44, 2], [-24, 40, 2]]) rickshaw(small(u, v), at(u, v, t), false);
  if (STALL) { stall(small(...STALL), frame(STALL[1], -STALL[0], 0, 1)); under.push([STALL[1], -STALL[0], 0, 1, 1.05, 0.24]); }
  parked = [...under]; // without the carts below, which come and go: soft.js finds them in the list of things
  // Carts are drawn last in their area, sorted by how busy the street must be for them to be there, so the page shows fewer of
  // them at night by drawing less of the list. People are only placed here: the main thread draws them.
  const crowd = [], people = [];
  for (let k = 0; k < 22; k++) { const [a, b] = pick([[1, 1], [1, -1], [-1, 1], [-1, -1]]), u = a * between(36, 48), v = b * between(34, 44) - (b < 0 ? 6 : 0), t = rnd() * 6.3; crowd.push([0.15 + rnd() * 0.85, small(u, v), () => { cart(small(u, v), at(u, v, t)); }]); { const c = at(u, v, t), [ax, , az] = c(-0.55, 0, 0), [bx, , bz] = c(0.55, 0, 0); things.push([ax, az, bx, bz, 0.6, crowd.at(-1)[0], 'crowd']); } const [x, , z] = at(u, v, 0)(1.2, 0, 0.9); people.push([crowd.at(-1)[0], x, z]); }
  for (let k = 0; k < 210; k++) {
    const [u, v] = pick([() => [between(56, 240), between(9.5, 14) - 0.01 * 100], () => [between(116, 240), -between(14.5, 19)], () => [between(74, 114), -between(12.5, 16.5)], () => [between(-135, -56), between(9.6, 12.2)], () => [between(-135, -56), -between(13, 16.5)], () => [between(34, 52), between(22, 48)], () => [-between(34, 50), between(16, 44)], () => [between(30, 52), -between(28, 58)], () => [between(7.5, 10), -between(60, 145)], () => [between(11, 15), between(54, 145)]])();
    people.push([rnd(), v, -u]);
  }
  for (const [u, v, s] of [[66, 12.4, 10], [128, 11.8, 11], [139, 11.4, 9], [171, 10.8, 10.5], [188, 10.6, 9], [214, 10.2, 11], [232, 9.8, 9.5], [68, -15.8, 8], [121, -15.4, 9.5], [147, -15.2, 11.5], [160, -15, 10], [174, -15.2, 11], [190, -15, 12], [206, -14.8, 10.5], [222, -14.8, 11.5], [238, -14.6, 10], [46, -50, 12], [38, -56, 10], [47, 40, 11], [-46, 37, 12.5], [-38, 42, 10], [-47, -48, 11], [-76, 10.6, 7], [-110, 10.8, 7.5], [-92, -13.6, 7], [10.6, -80, 7.5], [13.6, 84, 8], [13.8, 120, 8], [9.2, -120, 7]]) tree(area(areaOf(v, -u)), v, -u, s);
  seed = 4242;
  // What is always there, for the walking map. Goods and carts come and go, so they are in the list of things instead.
  walked = Object.values(areas).flatMap(({ solid, holes, small, photo, bikes }) => [solid, holes, photo, { p: bikes.p, i: bikes.i, thin: [[0, 1e9]] }, { p: [...small.p], i: small.i.filter((_, k) => small.c[small.i[k - k % 3] * 4 + 3] === 255), thin: [[0, 1e9]] }]);
  crowd.sort((a, b) => a[0] - b[0]);
  for (const [, K] of crowd) K.fixed ??= K.i.length;
  for (const [need, K, draw] of crowd) { draw(); (K.steps ??= []).push(need, K.i.length); }
  return people;
}

// The edge of the place, a little behind the shop fronts, as [u, v]. Barricades stand wherever a road or lane runs out over it.
const EDGE = [[241, -25.5], [59, -27.2], [59, -65], [14.6, -65], [10.8, -146], [-24, -146], [-21, -60], [-59, -60], [-59, -21.5], [-138, -20.5], [-138, 19], [-56, 17], [-56, 50], [-18.5, 50], [-18, 146], [24, 146], [20.7, 56], [56, 56], [56, 20.5], [241, 15.5]];
function walkable(palace) {
  return walkmap({ kits: [...walked, palace.solid, palace.holes, palace.photo], floors: [paved], outline: EDGE.map(([u, v]) => [v, -u]), home: [6, -95], barrier: (a, b) => barricades(area(areaOf((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)).bars, a, b) });
}

function vehicles() {
  return [['scooter', (K, f) => scooter(K, f, solid('#B9BCBF'), true)], ['scooter2', (K, f) => scooter(K, f, solid('#6E2024'), true)], ['auto', (K, f) => { auto(K, f); post(K, f, 0.45, 0, 0.9, 1.5, 0.2, 0.2, 5, CLOTH[9]); }], ['parked', auto], ['car', (K, f) => car(K, f, PAINT[0])], ['car2', (K, f) => car(K, f, PAINT[2])], ['rickshaw', (K, f) => rickshaw(K, f, true)]].map(([name, draw], k) => { seed = 977 * (k + 3) * (k + 5); const K = new Kit(); draw(K, frame(0, 0, 1, 0)); return [name, K.out()]; });
}

onmessage = async ({ data: { url, stall: open } }) => {
  try {
    if (open) STALL = [81.25, 13.35];
    if (!url) { const pictures = paintAtlas(), noise = paintNoise(); postMessage({ pictures, noise }, [...pictures, noise.buffer]); return; } // the rest of the city needs them too
    const t0 = performance.now(), street = fetch(url).then((r) => { if (!r.ok) throw new Error(`${r.status} for ${url}`); return r.json(); });
    const pictures = paintAtlas(), noise = paintNoise(), { units, hawa } = await street, t1 = performance.now();
    ['north', 'south', 'east', 'west', 'middle'].forEach(area);
    roads();
    for (const u of units) building(u);
    // Shade where the ground meets the walls
    for (const [u0, v0, u1, v1] of [...units, [hawa[0] * 10, -225, hawa[1] * 10, -225]]) { const a = [u0 / 10, v0 / 10], b = [u1 / 10, v1 / 10], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L], q = (p, d) => [p[0] + n[0] * d, p[1] + n[1] * d]; ground([a, b, q(b, 3), q(a, 3)], SLAB, 3, undefined, [0.45, 0.45, 1, 1]); }
    const palace = hawaMahal(...hawa);
    const people = life();
    const t2 = performance.now(), map = walkable(palace), t3 = performance.now();
    const parts = Object.entries(areas).flatMap(([name, kits]) => Object.entries(kits).filter(([, k]) => k.i.length).map(([layer, k]) => ({ name, layer, ...k.out() })));
    for (const [layer, k] of Object.entries(palace)) parts.push({ name: 'hawa', layer, ...k.out() });
    const flat = { position: new Float32Array(paved.p), pic: new Float32Array(paved.t), tint: new Uint8Array(paved.c), index: new Uint16Array(paved.i) }, moving = vehicles(), bulbs = new Float32Array(lamps);
    const buffers = [...parts, flat, ...moving.map((m) => m[1])].flatMap((p) => Object.values(p).filter(ArrayBuffer.isView).map((a) => a.buffer));
    postMessage({ pictures, noise, parts, flat, moving, bulbs, people, map, things, parked, ms: [t1 - t0, performance.now() - t1, t3 - t2] }, [map.dist.buffer, map.floor.buffer, map.solid.buffer, ...pictures, noise.buffer, bulbs.buffer, ...buffers]);
  } catch (error) { postMessage({ error: String(error.stack ?? error) }); }
};
