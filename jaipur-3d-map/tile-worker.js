// Downloads a tile, unpacks it and builds the 3D shapes, away from the main thread.
// The file format is described in tools/3d-tiles/README.md.
const UNIT = 0.2, FINE = 0.05;

const linear = (hex) => [1, 3, 5].map((i) => {
  const c = parseInt(hex.slice(i, i + 2), 16) / 255;
  return Math.round((c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) * 255);
});
// First six: inside the old city wall. Last six: outside it.
const WALLS = ['#E58F7B', '#E9A08A', '#DD8372', '#EDA893', '#E3957A', '#D98A78', '#F3D2AE', '#EBC79C', '#F0DCC0', '#E9B877', '#EFC9A8', '#F5E3CB'].map(linear);
const ROOFS = ['#F3CDB6', '#F6D9C4', '#EFC4AE', '#F8E0CC', '#F1CBB0', '#EDC3B0', '#FBEBD5', '#F7E3C6', '#FBF0E0', '#F3DAB2', '#F9E6D2', '#FDF3E6'].map(linear);
// The real look: terracotta along the bazaars, mixed plaster behind them, bare concrete and whitewash on the roofs.
const REAL = {
  bazaar: ['#CD8566', '#D28E6E', '#C67C60', '#D6977A', '#CB8672', '#D9A388'].map(linear),
  mixed: ['#CFC6B6', '#D9D2C4', '#BFB4A2', '#C99F82', '#D6BE98', '#C08468', '#B9B4AC', '#E0DACE', '#C9B08C', '#A9A299', '#CDA890', '#D8CDB4'].map(linear),
  roofs: ['#A9A196', '#B8B1A6', '#989087', '#C9C4BA', '#C29B86', '#8F8A84', '#B98E79', '#D6D2CA'].map(linear),
  roads: { wide: linear('#4D4D4D'), mid: linear('#67645F'), small: linear('#7C756B') }, tank: linear('#26272A'),
};
// Places with a model of their own: the plain buildings inside these outlines are left out. Map metres.
const OWN = [
  [[2025.6, 2240.8], [2015, 2193.8], [2000.4, 2129.2], [1820.6, 2171.5], [1837.5, 2247.6], [1905, 2236], [1912.7, 2263], [1919.2, 2266.2]],
  [[1385, 802], [1476, 783], [1452, 676], [1361, 695]], [[1518, 628], [1572, 618], [1561, 558], [1507, 568]]]; // Albert Hall with its offices, and Masala Chowk
const TURN = [0.969, 0.246]; // the old city's street grid against north
const ROADS = { wide: linear('#C7A090'), mid: linear('#D9B59A'), small: linear('#E2C5A3') };

onmessage = async ({ data: { id, url, cache, tx, ty, size, cell, real } }) => {
  try {
    const response = await fetch(url, { cache });
    if (!response.ok) throw new Error(`${response.status} for ${url}`);
    const blob = await response.blob();
    const buffer = await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const t = performance.now();
    const tile = build(new DataView(buffer), tx * 31 + ty * 17, real && { x: tx * size, y: ty * size, cell });
    tile.ms = performance.now() - t;
    tile.bytes = blob.size;
    const parts = [tile.buildings, tile.streets, tile.lamps];
    postMessage({ id, tile }, parts.flatMap((p) => Object.values(p).filter(ArrayBuffer.isView).map((a) => a.buffer)));
  } catch (error) {
    postMessage({ id, error: String(error) });
  }
};

function build(view, seed, real) {
  let at = 0;
  const u8 = () => view.getUint8(at++);
  const u16 = () => { const v = view.getUint16(at, true); at += 2; return v; };
  const points = (n) => {
    const p = new Int16Array(n * 2);
    let x = 0, y = 0;
    for (let i = 0; i < n; i++) {
      x += view.getInt16(at, true); y += view.getInt16(at + 2, true); at += 4;
      p[i * 2] = x; p[i * 2 + 1] = y;
    }
    return p;
  };

  const nBuildings = u16(), nStreets = u16(), bySize = [u16(), u16(), u16(), nBuildings];
  const list = [];
  let corners = 0, roofTriangles = 0, highest = 0;
  for (let b = 0; b < nBuildings; b++) {
    const head = u8(), height = u8(), colour = u8(), rings = [];
    let n = 0;
    for (let r = 0; r < (head & 127); r++) { const k = u8(); rings.push(points(k)); n += k; }
    let roof = null;
    if (head & 128) { const k = u8() * 3; roof = new Uint8Array(view.buffer, at, k); at += k; }
    // Colour byte: 16 marks what only the real look draws, 32 what only the old look draws.
    if (colour & (real ? 32 : 16)) continue;
    list.push({ rings, height, colour: colour & 15, n, roof });
  }
  const streets = [];
  for (let r = 0; r < nStreets; r++) { const width = u8() / 2, n = u8(); streets.push({ width, n, p: points(n) }); }
  if (real) {
    // Blocks the outlines miss, read from the height raster: grid squares, stored column by column.
    const n = u16(), i0 = u16(), j0 = u16(), column = (k) => view.getUint8(at + k), [c, s] = TURN, inset = 0.4;
    for (let k = 0; k < n; k++) {
      const i = i0 + column(k), j = j0 + column(n + k), shape = column(2 * n + k), w = shape & 15, d = shape >> 4, h = column(3 * n + k), odd = (k * 37 + seed) % 7;
      const corner = (a, b) => { const e = a * real.cell - 1000, g = b * real.cell - 1000; return [Math.round((e * c + g * s - real.x) / UNIT), Math.round((g * c - e * s - real.y) / UNIT)]; };
      const t = inset * (odd % 3) / real.cell, ring = [corner(i + t, j), corner(i + w, j + t / 2), corner(i + w - t / 2, j + d), corner(i, j + d - t)];
      list.push({ rings: [Int16Array.from(ring.flat())], height: Math.max(13, h + odd - 3), colour: (i * 5 + j * 3 + odd) % 12, n: 4, roof: null });
    }
    // A building goes if its middle stands inside a place that has its own model
    const own = OWN.filter((ring) => ring.some(([x, y]) => x > real.x - 250 && x < real.x + 750 && y > real.y - 250 && y < real.y + 750));
    if (own.length) for (let k = list.length - 1; k >= 0; k--) {
      const p = list[k].rings[0], m = p.length / 2;
      let x = 0, y = 0;
      for (let i = 0; i < p.length; i += 2) { x += p[i] / m; y += p[i + 1] / m; }
      x = real.x + x * UNIT; y = real.y + y * UNIT;
      if (own.some((ring) => ring.reduce((inside, a, i) => { const b = ring[(i + 1) % ring.length]; return (a[1] > y) !== (b[1] > y) && x < a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0]) ? !inside : inside; }, false))) list.splice(k, 1);
    }
    const size = (b) => { const p = b.rings[0]; let a = 0; for (let k = 0, l = p.length - 2; k < p.length; l = k, k += 2) a += p[l] * p[k + 1] - p[k] * p[l + 1]; return a * UNIT * UNIT / 2; };
    for (const b of list) b.size = size(b);
    list.sort((a, b) => b.size - a.size);
    [200, 80, 35].forEach((least, k) => { bySize[k] = list.filter((b) => b.size >= least).length; });
    // Buildings near a main road belong to the bazaar.
    const wide = streets.filter((q) => q.width >= 7).flatMap(({ p }) => Array.from({ length: p.length / 2 - 1 }, (_, k) => [p[k * 2], p[k * 2 + 1], p[k * 2 + 2], p[k * 2 + 3]]));
    for (const b of list) {
      const x = b.rings[0][0], y = b.rings[0][1];
      b.bazaar = b.colour < 6 && wide.some(([ax, ay, bx, by]) => { const dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(ax + dx * t - x, ay + dy * t - y) < 34 / UNIT; });
      // Stair rooms and water tanks, left off small and low roofs.
      b.extra = b.size > 45 && b.height > 18 && !b.roof ? (x * 7 + y * 13 & 3) : 0;
    }
  }
  for (const b of list) { corners += b.n; roofTriangles += b.roof ? b.roof.length / 3 : b.n - 2; highest = Math.max(highest, b.height); }
  const boxes = real ? list.reduce((t, b) => t + (b.extra & 1) + (b.extra >> 1), 0) : 0;

  // Four corners for each wall and one for each roof point, 24 bytes a corner.
  const total = corners * 5 + boxes * 20;
  const position = new Int16Array(total * 4), normal = new Int8Array(total * 4), tint = new Uint8Array(total * 4), wall = new Uint16Array(total * 4);
  const index = new (total > 65535 ? Uint32Array : Uint16Array)(corners * 6 + roofTriangles * 3 + boxes * 30);
  const ends = [0, 0, 0, 0, 0];
  let v = 0, i = 0;
  const corner = (x, y, z, nx, ny, nz, c, s, u, w, len, h) => {
    const o = v * 4;
    position[o] = x; position[o + 1] = y; position[o + 2] = z;
    normal[o] = nx; normal[o + 1] = ny; normal[o + 2] = nz;
    tint[o] = c[0]; tint[o + 1] = c[1]; tint[o + 2] = c[2]; tint[o + 3] = s;
    wall[o] = u; wall[o + 1] = w; wall[o + 2] = len; wall[o + 3] = h;
    return v++;
  };
  list.forEach(({ rings, height, colour, roof, bazaar }, b) => {
    const luck = (b * 73 + seed * 29) & 255, s = real ? (luck & 254) | (bazaar ? 1 : 0) : luck, tall = height * 2; // 0.1 m
    const body = !real ? WALLS[colour] : bazaar ? REAL.bazaar[colour % 6] : REAL.mixed[(colour * 5 + luck) % 12], top = real ? REAL.roofs[(colour + luck) % 8] : ROOFS[colour];
    const deck = real && height > 16 ? height - 4 : height; // a parapet stands 0.8 m above the roof
    for (const p of rings) {
      const n = p.length / 2;
      for (let k = 0; k < n; k++) {
        const j = (k + 1) % n, ax = p[k * 2], ay = p[k * 2 + 1], bx = p[j * 2], by = p[j * 2 + 1];
        const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1, along = Math.round(len * 2);
        const nx = Math.round(dy / len * 127), nz = Math.round(dx / len * 127);
        const a = corner(ax, 0, -ay, nx, 0, nz, body, s, 0, 0, along, tall);
        corner(bx, 0, -by, nx, 0, nz, body, s, along, 0, along, tall);
        corner(bx, height, -by, nx, 0, nz, body, s, along, tall, along, tall);
        corner(ax, height, -ay, nx, 0, nz, body, s, 0, tall, along, tall);
        index[i++] = a; index[i++] = a + 1; index[i++] = a + 2; index[i++] = a; index[i++] = a + 2; index[i++] = a + 3;
      }
    }
    const first = v;
    for (const p of rings) for (let k = 0; k < p.length; k += 2) corner(p[k], deck, -p[k + 1], 0, 127, 0, top, s, 0, 0, 0, tall);
    if (roof) {
      for (let k = 0; k < roof.length; k += 3) {
        const [a, m, c] = [roof[k] + first, roof[k + 1] + first, roof[k + 2] + first];
        const A = a * 4, M = m * 4, C = c * 4;
        const up = (position[M + 2] - position[A + 2]) * (position[C] - position[A]) - (position[M] - position[A]) * (position[C + 2] - position[A + 2]);
        index[i++] = a; index[i++] = up > 0 ? m : c; index[i++] = up > 0 ? c : m;
      }
    } else for (let k = first + 1; k < v - 1; k++) { index[i++] = first; index[i++] = k; index[i++] = k + 1; }
    for (let k = 0; k < 4; k++) if (b < bySize[k]) ends[k] = i;
  });
  ends[3] = i;
  const block = (x, y, from, w, d, h, c, plain) => {
    const [ca, sa] = TURN, at = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([a, b]) => [Math.round(x + (a * ca + b * sa) / 2), Math.round(y + (b * ca - a * sa) / 2)]);
    for (let k = 0; k < 4; k++) {
      const [ax, ay] = at[k], [bx, by] = at[(k + 1) % 4], l = Math.hypot(bx - ax, by - ay), nx = Math.round((by - ay) / l * 127), nz = Math.round((bx - ax) / l * 127);
      const a = corner(ax, from, -ay, nx, 0, nz, c, plain, 0, 20, 10, 20);
      corner(bx, from, -by, nx, 0, nz, c, plain, 10, 20, 10, 20); corner(bx, from + h, -by, nx, 0, nz, c, plain, 10, 20, 10, 20); corner(ax, from + h, -ay, nx, 0, nz, c, plain, 0, 20, 10, 20);
      index[i++] = a; index[i++] = a + 1; index[i++] = a + 2; index[i++] = a; index[i++] = a + 2; index[i++] = a + 3;
    }
    const a = v;
    for (const [px, py] of at) corner(px, from + h, -py, 0, 127, 0, c, plain, 0, 0, 0, 0);
    index[i++] = a; index[i++] = a + 1; index[i++] = a + 2; index[i++] = a; index[i++] = a + 2; index[i++] = a + 3;
  };
  if (real) for (const { rings: [p], height, colour, extra, n } of list) {
    if (!extra) continue;
    let mx = 0, my = 0;
    for (let k = 0; k < n; k++) { mx += p[k * 2] / n; my += p[k * 2 + 1] / n; }
    const near = (k, t) => [p[k * 2] + (mx - p[k * 2]) * t, p[k * 2 + 1] + (my - p[k * 2 + 1]) * t];
    if (extra & 1) block(...near(colour % n, 0.5), height - 4, 14, 18, 13, REAL.mixed[(colour * 3) % 12], 0);
    if (extra >> 1) block(...near((colour + 2) % n, 0.45), height - 2, 6, 6, 6, REAL.tank, 0);
  }
  ends[4] = i;

  const sp = [], st = [], si = [], lamps = [];
  const tones = real ? REAL.roads : ROADS;
  // The stretch has its own lamps.
  const ours = (x, y) => { if (!real) return false; const e = real.x + x - 2158, g = real.y + y - 2004, up = e * 0.246 + g * 0.969, right = e * 0.969 - g * 0.246; return (Math.abs(right) < 60 && up > -142 && up < 247) || (Math.abs(right) < 152 && Math.abs(up) < 60); };
  for (const { width, n, p } of streets) {
    const c = width >= 7 ? tones.wide : width >= 3.5 ? tones.mid : tones.small;
    const half = width / 2, q = Array.from({ length: n }, (_, k) => [p[k * 2] * UNIT, p[k * 2 + 1] * UNIT]);
    const dirs = q.slice(1).map((b, k) => { const x = b[0] - q[k][0], y = b[1] - q[k][1], l = Math.hypot(x, y) || 1; return [x / l, y / l, l]; });
    if (width >= 7) for (const [x, y] of [q[0], q[n - 1]]) { // round ends close the gaps where wide streets meet
      const o = sp.length / 4;
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; sp.push(Math.round((x + Math.cos(a) * half) / FINE), 0, Math.round(-(y + Math.sin(a) * half) / FINE), 0); st.push(...c, 255); }
      for (let k = 1; k < 7; k++) si.push(o, o + k, o + k + 1);
    }
    let walked = 14, metres = 0; // metres: along the street so far, kept as the height of its corners for the lamps' light
    for (let k = 0; k < n; k++) {
      const a = dirs[Math.max(0, k - 1)], b = dirs[Math.min(n - 2, k)];
      let mx = -(a[1] + b[1]), my = a[0] + b[0];
      const l = Math.hypot(mx, my) || 1; mx /= l; my /= l;
      const reach = half / Math.max(0.7, mx * -b[1] + my * b[0]);
      if (real && k && width >= 7) metres += dirs[k - 1][2];
      for (const side of [1, -1]) { sp.push(Math.round((q[k][0] + mx * reach * side) / FINE), Math.round(Math.min(metres, 1600) / FINE), Math.round(-(q[k][1] + my * reach * side) / FINE), 0); st.push(...c, width < 7 ? 90 : real && side < 0 ? 254 : 255); }
      if (k) { const o = sp.length / 4 - 4; si.push(o, o + 1, o + 3, o, o + 3, o + 2); }
      if (k < n - 1 && width >= 7) {
        for (; walked < b[2]; walked += 28) if (!ours(q[k][0] + b[0] * walked, q[k][1] + b[1] * walked)) lamps.push(q[k][0] + b[0] * walked - b[1] * (half + 1), 6, -(q[k][1] + b[1] * walked + b[0] * (half + 1)));
        walked -= b[2];
      }
    }
  }
  return {
    buildings: { position, normal, tint, wall, index }, ends, count: list.length, highest: highest * UNIT,
    streets: { position: new Int16Array(sp), tint: new Uint8Array(st), index: new Uint16Array(si) },
    lamps: { position: new Float32Array(lamps) },
  };
}
