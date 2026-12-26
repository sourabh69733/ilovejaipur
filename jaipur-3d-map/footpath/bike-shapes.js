// Lets the scooters of the street fall. The street draws a row of them as one shape (real/street-worker.js), each with the same number
// of corners, one after the other. So the corners of one are turned where they are: no new shape and not one more draw call.
const FINE = 780, FAR = 136; // corners of one scooter, near and far. takeBikes looks for itself whether that still holds

// meshes: the street's meshes whose layer is 'bikes' or 'farBikes'. standing: what stands there, [x, z, cos, sin, half long, half wide]
export function takeBikes({ meshes, standing }) {
  const list = [], at = new Map();
  for (const mesh of meshes) {
    const { layer } = mesh.userData, each = layer === 'bikes' ? FINE : FAR, p = mesh.geometry.attributes.position, n = p.count / each;
    if (!Number.isInteger(n)) { console.warn(`footpath: ${layer} have another shape now`); return null; }
    for (let k = 0; k < n; k++) {
      let x = 0, z = 0; for (let i = k * each; i < (k + 1) * each; i++) { x += p.array[i * 3] / each; z += p.array[i * 3 + 2] / each; }
      let best = null, least = 1; for (const s of standing) { if (s[4] !== 0.85) continue; const d = Math.hypot(s[0] - x, s[1] - z); if (d < least) { least = d; best = s; } }
      if (!best) continue;
      if (!at.has(best)) { const b = { u: -best[1], v: best[0], h: Math.atan2(best[2], -best[3]), pieces: [] }; b.home = [b.u, b.v]; at.set(best, b); list.push(b); }
      at.get(best).pieces.push({ mesh, from: k * each, count: each, places: null, ways: null });
    }
  }
  const touched = new Set();
  function turn(b, tilt, way, du, dv) {
    const c = Math.cos(tilt), s = Math.sin(tilt), rx = Math.cos(b.h) * way, rz = Math.sin(b.h) * way; // to its right on the ground: v grows with cos h, z = -u with sin h
    for (const q of b.pieces) {
      const P = q.mesh.geometry.attributes.position, N = q.mesh.geometry.attributes.normal, a = q.from * 3, e = q.from * 4;
      if (!q.places) { q.places = P.array.slice(a, a + q.count * 3); q.ways = N.array.slice(e, e + q.count * 4); }
      const ox = b.home[1], oz = -b.home[0];
      for (let i = 0; i < q.count; i++) {
        const x = q.places[i * 3] - ox, y = q.places[i * 3 + 1], z = q.places[i * 3 + 2] - oz, r = x * rx + z * rz, to = r * c + y * s - r, up = Math.max(0.015, y * c - r * s + s * 0.13);
        P.array[a + i * 3] = ox + dv + x + rx * to; P.array[a + i * 3 + 1] = tilt ? up : y; P.array[a + i * 3 + 2] = oz - du + z + rz * to;
        const nx = q.ways[i * 4], ny = q.ways[i * 4 + 1], nz = q.ways[i * 4 + 2], m = nx * rx + nz * rz, more = m * c + ny * s - m;
        N.array[e + i * 4] = nx + rx * more; N.array[e + i * 4 + 1] = ny * c - m * s; N.array[e + i * 4 + 2] = nz + rz * more;
      }
      for (const A of [P, N]) if (A.updateRanges.length > 60) A.clearUpdateRanges(); // not on screen: all of it goes over later
      P.addUpdateRange(a, q.count * 3); N.addUpdateRange(e, q.count * 4); P.needsUpdate = N.needsUpdate = true;
    }
  }
  return {
    list,
    move(moving) { for (const b of moving) { b.pieces.length && turn(b, b.tilt, b.way || 1, b.u - b.home[0], b.v - b.home[1]); touched.add(b); } },
    reset() { for (const b of touched) turn(b, 0, 1, 0, 0); touched.clear(); },
  };
}
