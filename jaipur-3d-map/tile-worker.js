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
const ROADS = { wide: linear('#C7A090'), mid: linear('#D9B59A'), small: linear('#E2C5A3') };

onmessage = async ({ data: { id, url, tx, ty } }) => {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${response.status} for ${url}`);
    const blob = await response.blob();
    const buffer = await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const t = performance.now();
    const tile = build(new DataView(buffer), tx * 31 + ty * 17);
    tile.ms = performance.now() - t;
    tile.bytes = blob.size;
    const parts = [tile.buildings, tile.streets, tile.lamps];
    postMessage({ id, tile }, parts.flatMap((p) => Object.values(p).filter(ArrayBuffer.isView).map((a) => a.buffer)));
  } catch (error) {
    postMessage({ id, error: String(error) });
  }
};

function build(view, seed) {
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
    list.push({ rings, height, colour, n, roof });
    corners += n; roofTriangles += roof ? roof.length / 3 : n - 2; highest = Math.max(highest, height);
  }

  // Four corners for each wall and one for each roof point, 24 bytes a corner.
  const total = corners * 5;
  const position = new Int16Array(total * 4), normal = new Int8Array(total * 4), tint = new Uint8Array(total * 4), wall = new Uint16Array(total * 4);
  const index = new (total > 65535 ? Uint32Array : Uint16Array)(corners * 6 + roofTriangles * 3);
  const ends = [0, 0, 0, 0];
  let v = 0, i = 0;
  const corner = (x, y, z, nx, ny, nz, c, s, u, w, len, h) => {
    const o = v * 4;
    position[o] = x; position[o + 1] = y; position[o + 2] = z;
    normal[o] = nx; normal[o + 1] = ny; normal[o + 2] = nz;
    tint[o] = c[0]; tint[o + 1] = c[1]; tint[o + 2] = c[2]; tint[o + 3] = s;
    wall[o] = u; wall[o + 1] = w; wall[o + 2] = len; wall[o + 3] = h;
    return v++;
  };
  list.forEach(({ rings, height, colour, roof }, b) => {
    const s = (b * 73 + seed * 29) & 255, body = WALLS[colour], top = ROOFS[colour], tall = height * 2; // 0.1 m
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
    for (const p of rings) for (let k = 0; k < p.length; k += 2) corner(p[k], height, -p[k + 1], 0, 127, 0, top, s, 0, 0, 0, tall);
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

  const sp = [], st = [], si = [], lamps = [];
  for (let r = 0; r < nStreets; r++) {
    const width = u8() / 2, n = u8(), p = points(n), c = width >= 7 ? ROADS.wide : width >= 3.5 ? ROADS.mid : ROADS.small;
    const half = width / 2, q = Array.from({ length: n }, (_, k) => [p[k * 2] * UNIT, p[k * 2 + 1] * UNIT]);
    const dirs = q.slice(1).map((b, k) => { const x = b[0] - q[k][0], y = b[1] - q[k][1], l = Math.hypot(x, y) || 1; return [x / l, y / l, l]; });
    if (width >= 7) for (const [x, y] of [q[0], q[n - 1]]) { // round ends close the gaps where wide streets meet
      const o = sp.length / 4;
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; sp.push(Math.round((x + Math.cos(a) * half) / FINE), 0, Math.round(-(y + Math.sin(a) * half) / FINE), 0); st.push(...c, 255); }
      for (let k = 1; k < 7; k++) si.push(o, o + k, o + k + 1);
    }
    let walked = 14;
    for (let k = 0; k < n; k++) {
      const a = dirs[Math.max(0, k - 1)], b = dirs[Math.min(n - 2, k)];
      let mx = -(a[1] + b[1]), my = a[0] + b[0];
      const l = Math.hypot(mx, my) || 1; mx /= l; my /= l;
      const reach = half / Math.max(0.7, mx * -b[1] + my * b[0]);
      for (const side of [1, -1]) { sp.push(Math.round((q[k][0] + mx * reach * side) / FINE), 0, Math.round(-(q[k][1] + my * reach * side) / FINE), 0); st.push(...c, width >= 7 ? 255 : 90); }
      if (k) { const o = sp.length / 4 - 4; si.push(o, o + 1, o + 3, o, o + 3, o + 2); }
      if (k < n - 1 && width >= 7) {
        for (; walked < b[2]; walked += 28) lamps.push(q[k][0] + b[0] * walked - b[1] * (half + 1), 6, -(q[k][1] + b[1] * walked + b[0] * (half + 1)));
        walked -= b[2];
      }
    }
  }
  return {
    buildings: { position, normal, tint, wall, index }, ends, count: nBuildings, highest: highest * UNIT,
    streets: { position: new Int16Array(sp), tint: new Uint8Array(st), index: new Uint16Array(si) },
    lamps: { position: new Float32Array(lamps) },
  };
}
