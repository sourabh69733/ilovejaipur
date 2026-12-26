// The ground of the small map: roads, paving and roofs, read once from the shapes the 3D map holds already, so nothing is downloaded.
// Everything is in the street's own [u, v], as in drive/route.js: u along the Hawa Mahal road, v to the right of it.
export const BOX = { u0: -330, u1: 430, v0: -260, v1: 260 }; // what is drawn, in metres. Nobody can drive to where its edge would show
const SHARP = 2; // pixels to a metre: the closest the map ever shows it on a sharp screen

// city, streets: the meshes of the loaded tiles. stretch: those of the street by Hawa Mahal. local(x, z) gives [u, v].
// Gives lists of triangles seen from above, [u, v, u, v, u, v, ...]
export function readGround({ city = [], streets = [], stretch = [], local }) {
  const [o, x, z] = [local(0, 0), local(1, 0), local(0, 1)], [xu, xv, zu, zv] = [x[0] - o[0], x[1] - o[1], z[0] - o[0], z[1] - o[1]];
  const out = { far: [], roads: [], paved: [], roofs: [], hawa: [] };
  // keep(k): whether a triangle counts, from its first corner
  function read(mesh, to, keep) {
    const { position, normal, tint } = mesh.geometry.attributes, index = mesh.geometry.index?.array, p = position?.array;
    if (!p || !index) return;
    if (mesh.updateWorldMatrix) mesh.updateWorldMatrix(true, false);
    const e = mesh.matrixWorld.elements, n = position.itemSize, au = xu * e[0] + zu * e[2], av = xv * e[0] + zv * e[2], bu = xu * e[8] + zu * e[10], bv = xv * e[8] + zv * e[10], cu = o[0] + xu * e[12] + zu * e[14], cv = o[1] + xv * e[12] + zv * e[14];
    const list = out[to], U = (k) => p[k * n] * au + p[k * n + 2] * bu + cu, V = (k) => p[k * n] * av + p[k * n + 2] * bv + cv;
    for (let k = 0; k < index.length; k += 3) {
      const a = index[k];
      if (keep && !keep(a, p, n, normal, tint)) continue;
      const b = index[k + 1], c = index[k + 2], u = U(a), v = V(a), q = U(b), r = V(b), s = U(c), t = V(c);
      if (Math.max(u, q, s) < BOX.u0 || Math.min(u, q, s) > BOX.u1 || Math.max(v, r, t) < BOX.v0 || Math.min(v, r, t) > BOX.v1) continue;
      const area = (q - u) * (t - v) - (r - v) * (s - u); // all the same way round, or two that overlap would leave a hole
      if (Math.abs(area) < 1e-3) continue;
      if (area > 0) list.push(u, v, q, r, s, t); else list.push(u, v, s, t, q, r);
    }
  }
  const up = (a, normal, least) => normal && normal.array[a * normal.itemSize + 1] > least;
  for (const m of streets) read(m, 'far');
  for (const m of city) read(m, 'roofs', (a, p, n, normal) => up(a, normal, 100));
  for (const m of stretch) {
    const { layer, name } = m.userData ?? {};
    if (name === 'hawa') { if (layer === 'rough') read(m, 'hawa'); } else if (layer === 'rough') read(m, 'roofs', (a, p, n, normal) => up(a, normal, 120) && p[a * n + 1] > 4.6);
    else if (!layer && !m.isInstancedMesh && m.geometry?.attributes.tint) { read(m, 'paved', (a, p, n, normal, tint) => tint.array[a * 4 + 3] !== 1); read(m, 'roads', (a, p, n, normal, tint) => tint.array[a * 4 + 3] === 1); } // real/street-worker.js marks asphalt with 1
  }
  return out;
}

// Paints it on a canvas of its own, north-ish up. Without shapes only the way round is there, as one broad road.
export function paintGround(ground, route, colours, make = () => document.createElement('canvas')) {
  const { u0, u1, v0, v1 } = BOX, canvas = make(), g = canvas.getContext('2d');
  canvas.width = (v1 - v0) * SHARP; canvas.height = (u1 - u0) * SHARP;
  g.fillStyle = colours.land; g.fillRect(0, 0, canvas.width, canvas.height);
  g.setTransform(SHARP, 0, 0, SHARP, -v0 * SHARP, u1 * SHARP); // from here on x is v, y is -u
  const fill = (list, colour) => {
    if (!list?.length) return;
    g.fillStyle = colour;
    for (let from = 0; from < list.length; from += 240) { // 40 triangles at a time: all in one go take fifty times as long, one by one they leave hairlines
      g.beginPath();
      for (let k = from; k < Math.min(list.length, from + 240); k += 6) { g.moveTo(list[k + 1], -list[k]); g.lineTo(list[k + 3], -list[k + 2]); g.lineTo(list[k + 5], -list[k + 4]); g.closePath(); }
      g.fill();
    }
  };
  if (ground?.roads.length) {
    fill(ground.far, colours.far); fill(ground.roofs, colours.roofs); fill(ground.paved, colours.paved); fill(ground.roads, colours.roads);
    g.fillStyle = colours.paved; g.beginPath(); g.arc(0, 0, 20.5, 0, 7); g.fill(); // the middle of the square lies on the asphalt
    fill(ground.hawa, colours.hawa);
  } else {
    g.strokeStyle = colours.roads; g.lineWidth = 8.5; g.lineJoin = 'round';
    g.beginPath(); for (const [u, v] of route.points) g.lineTo(v, -u); g.closePath(); g.stroke();
  }
  g.fillStyle = colours.water; g.save(); g.rotate(-0.08); g.fillRect(-8, -8, 16, 16); g.restore(); // the pool, turned as in the street
  return { canvas, box: { u1, v0, wide: v1 - v0, high: u1 - u0 } };
}
