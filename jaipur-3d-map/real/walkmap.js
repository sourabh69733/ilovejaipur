// Where one can walk, read from the very shapes a worker has built, so what looks open is open and what stops you is something
// you can see. A classic script, loaded with importScripts after kit.js. The page reads the result with walk.js.
// Every quarter metre it notes how far the nearest thing in the way is, how high the ground is, and what a camera would hit.
/* eslint-disable no-unused-vars */
const STEPUP = 0.38, TALL = 1.45, BODY = 0.3, REACH = 0.9; // the highest step, what one ducks under, half a person's width, how far away walls are noted

// kits: shapes to read, each { p, i, thin }, thin being the stretches of i too slim to hold up a camera. floors: more shapes, for the
// ground only. rings: outlines that stay shut, as [x, z] points. houses: the same,
// but as tall as a camera is high, for the city's own buildings. outline: the edge of the place, as [x, z] points. barrier(a, b) is
// asked to put something there wherever one could walk out over that edge. low: the lowest ground, base: the usual ground.
// high: how far above base the ground can go, and highAt(x, z) the same for one spot, so a table under a roof is not taken for a floor.
function walkmap({ kits, floors = [], rings = [], houses = [], outline, home, barrier, base = 0, low = base - 0.2, cell = 0.25, camera = true, high = 0.95, highAt = () => high }) {
  const xs = outline.map((p) => p[0]), zs = outline.map((p) => p[1]), x0 = Math.floor(Math.min(...xs)) - 1, z0 = Math.floor(Math.min(...zs)) - 1;
  const w = Math.ceil((Math.max(...xs) + 1 - x0) / cell) + 1, h = Math.ceil((Math.max(...zs) + 1 - z0) / cell) + 1, near = (v, from, most) => Math.min(most, Math.max(0, v - from) / cell);
  const floor = new Float32Array(w * h).fill(NaN), dist = new Float32Array(w * h).fill(REACH), solid = new Uint8Array(w * h);
  const each = (list, f) => {
    for (const { p, i } of list) for (let k = 0; k < i.length; k += 3) {
      const a = i[k] * 3, b = i[k + 1] * 3, c = i[k + 2] * 3, y0 = Math.min(p[a + 1], p[b + 1], p[c + 1]);
      if (y0 > base + 4.05 + high || Math.max(p[a], p[b], p[c]) < x0 || Math.min(p[a], p[b], p[c]) > x0 + w * cell || Math.max(p[a + 2], p[b + 2], p[c + 2]) < z0 || Math.min(p[a + 2], p[b + 2], p[c + 2]) > z0 + h * cell) continue;
      f([p[a], p[a + 1], p[a + 2]], [p[b], p[b + 1], p[b + 2]], [p[c], p[c + 1], p[c + 2]], y0, Math.max(p[a + 1], p[b + 1], p[c + 1]), k);
    }
  };
  const normal = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); return l > 1e-7 ? n.map((k) => k / l) : null; };

  // The ground: the highest level thing low enough to stand on
  each([...floors, ...kits], (a, b, c, y0, y1) => {
    if (y1 > base + high || y0 < low - 0.05) return;
    const n = normal(a, b, c);
    if (!n || Math.abs(n[1]) < 0.75) return;
    const den = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
    for (let j = Math.ceil(near(Math.min(a[2], b[2], c[2]), z0, h - 1)); j <= near(Math.max(a[2], b[2], c[2]), z0, h - 1); j++) for (let i = Math.ceil(near(Math.min(a[0], b[0], c[0]), x0, w - 1)); i <= near(Math.max(a[0], b[0], c[0]), x0, w - 1); i++) {
      const x = x0 + i * cell, z = z0 + j * cell, s = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / den, t = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / den;
      if (s < -1e-4 || t < -1e-4 || s + t > 1.0001) continue;
      const y = s * a[1] + t * b[1] + (1 - s - t) * c[1], k = j * w + i;
      if (y > base + highAt(x, z)) continue;
      if (!(floor[k] >= y)) floor[k] = y;
    }
  });
  const floorAt = (x, z) => { const i = Math.round((x - x0) / cell), j = Math.round((z - z0) / cell); return i < 0 || j < 0 || i >= w || j >= h ? NaN : floor[j * w + i]; };

  // What is in the way, as lines on the ground
  const seen = new Set();
  function line(ax, az, bx, bz) {
    const parts = Math.ceil(Math.hypot(bx - ax, bz - az) / 3) || 1;
    for (let q = 0; q < parts; q++) {
      const px = ax + (bx - ax) * q / parts, pz = az + (bz - az) * q / parts, dx = (bx - ax) / parts, dz = (bz - az) / parts, l2 = dx * dx + dz * dz || 1e-9;
      const i1 = near(Math.max(px, px + dx) + REACH, x0, w - 1), j1 = near(Math.max(pz, pz + dz) + REACH, z0, h - 1);
      for (let j = Math.ceil(near(Math.min(pz, pz + dz) - REACH, z0, h - 1)); j <= j1; j++) for (let i = Math.ceil(near(Math.min(px, px + dx) - REACH, x0, w - 1)); i <= i1; i++) {
        const x = x0 + i * cell - px, z = z0 + j * cell - pz, t = Math.min(1, Math.max(0, (x * dx + z * dz) / l2)), d = Math.hypot(x - dx * t, z - dz * t), k = j * w + i;
        if (d < dist[k]) dist[k] = d;
      }
    }
  }
  // Only the stretches that stand higher than a step over the lower side
  function edge(a, b, bottom, top) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), parts = Math.max(1, Math.ceil(l / 0.25)), nx = l ? -(b[1] - a[1]) / l * 0.3 : 0.3, nz = l ? (b[0] - a[0]) / l * 0.3 : 0;
    let from = -1;
    for (let q = 0; q <= parts; q++) {
      let on = false;
      if (q < parts) {
        const t = (q + 0.5) / parts, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, s = floorAt(x + nx, z + nz), r = floorAt(x - nx, z - nz), f = s < r || r !== r ? s : r;
        on = f === f && top > f + STEPUP && bottom < f + TALL;
      }
      if (on && from < 0) from = q;
      if (!on && from >= 0) {
        const p = [a[0] + (b[0] - a[0]) * from / parts, a[1] + (b[1] - a[1]) * from / parts], e = [a[0] + (b[0] - a[0]) * q / parts, a[1] + (b[1] - a[1]) * q / parts], key = [...p, ...e].map((v) => Math.round(v * 50)).join();
        if (!seen.has(key)) { seen.add(key); line(...p, ...e); }
        from = -1;
      }
    }
  }
  each(kits, (a, b, c, y0, y1) => {
    if (y1 < low + STEPUP || y0 > base + high + TALL) return;
    const n = normal(a, b, c);
    if (!n || Math.abs(n[1]) > 0.94) return;
    const flat = Math.hypot(n[0], n[2]);
    if (Math.abs(n[1]) < 0.25) { // upright: one line
      const tx = -n[2] / flat, tz = n[0] / flat, along = [a, b, c].map((p) => p[0] * tx + p[2] * tz), lo = along.indexOf(Math.min(...along)), hi = along.indexOf(Math.max(...along)), P = [a, b, c];
      edge([P[lo][0], P[lo][2]], [P[hi][0], P[hi][2]], y0, y1);
      return;
    }
    let ring = [a, b, c]; // leaning: the outline of the part between the knees and the head
    for (const [y, way] of [[Math.max(low + STEPUP, y0), 1], [Math.min(base + high + TALL, y1), -1]]) ring = ring.flatMap((p, k) => { const q = ring[(k + 1) % ring.length], s = (p[1] - y) * way, t = (q[1] - y) * way, cut = s * t < 0 ? [p.map((v, e) => v + (q[e] - v) * s / (s - t))] : []; return s >= 0 ? [p, ...cut] : cut; });
    ring.forEach((p, k) => { const q = ring[(k + 1) % ring.length]; edge([p[0], p[2]], [q[0], q[2]], Math.min(p[1], q[1]), Math.max(p[1], q[1]) + 0.01); });
  });
  for (const ring of [...rings, ...houses]) ring.forEach((p, k) => line(...p, ...ring[(k + 1) % ring.length]));
  // Holes in the ground stop you as walls do
  for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const k = j * w + i; if (floor[k] !== floor[k] && (floor[k - 1] === floor[k - 1] || floor[k + 1] === floor[k + 1] || floor[k - w] === floor[k - w] || floor[k + w] === floor[k + w])) line(x0 + i * cell, z0 + j * cell, x0 + i * cell, z0 + j * cell); }

  // Inside the edge of the place
  const inside = new Uint8Array(w * h);
  const crossings = (z) => outline.flatMap((a, k) => { const b = outline[(k + 1) % outline.length]; return (a[1] > z) !== (b[1] > z) ? [a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])] : []; }).sort((p, q) => p - q);
  for (let j = 0; j < h; j++) { const cross = crossings(z0 + j * cell); for (let k = 0; k + 1 < cross.length; k += 2) for (let i = Math.ceil((cross[k] - x0) / cell); i <= (cross[k + 1] - x0) / cell; i++) inside[j * w + i] = 1; }
  // Everything one can get to from the first stand
  let reached = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  function flood() {
    reached = new Uint8Array(w * h);
    const start = Math.round((home[1] - z0) / cell) * w + Math.round((home[0] - x0) / cell), open = (k) => inside[k] && dist[k] >= BODY && floor[k] === floor[k];
    if (!open(start)) throw new Error('The first stand is blocked');
    let end = 1;
    queue[0] = start; reached[start] = 1;
    for (let q = 0; q < end; q++) { const k = queue[q]; for (const e of [k - 1, k + 1, k - w, k + w]) if (!reached[e] && open(e) && Math.abs(floor[e] - floor[k]) <= STEPUP) { reached[e] = 1; queue[end++] = e; } }
    return end;
  }
  flood();
  // Something to see wherever the way out would be open
  const gaps = [];
  outline.forEach((a, k) => {
    const b = outline[(k + 1) % outline.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 0.25), tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l;
    const open = (t) => [1, -1].some((e) => { const i = Math.floor((a[0] + tx * l * t - tz * 0.4 * e - x0) / cell), j = Math.floor((a[1] + tz * l * t + tx * 0.4 * e - z0) / cell), q = j * w + i; return reached[q] || reached[q + 1] || reached[q + w] || reached[q + w + 1]; });
    let from = -1;
    for (let q = 0; q <= n + 1; q++) {
      const on = q <= n && open(q / n);
      if (on && from < 0) from = q;
      if (!on && from >= 0) { const s = Math.max(0, from / n * l - 0.3), e = Math.min(l, (q - 1) / n * l + 0.3); gaps.push([[a[0] + tx * s, a[1] + tz * s], [a[0] + tx * e, a[1] + tz * e]]); from = -1; }
    }
    line(...a, ...b);
  });
  for (const [a, b] of gaps) barrier(a, b);
  const count = flood();
  for (let k = 0; k < dist.length; k++) if (!reached[k] && dist[k] >= BODY) dist[k] = 0; // no way in: rooms, courtyards, behind things

  if (camera) for (const kit of kits) {
    let q = 0;
    const thin = kit.thin ?? [];
    each([kit], (a, b, c, y0, y1, k) => {
      while (q < thin.length && k >= thin[q][1]) q++;
      if (y1 < base + 0.5 || (q < thin.length && k >= thin[q][0])) return;
      const u = [0, 1, 2].map((e) => b[e] - a[e]), v = [0, 1, 2].map((e) => c[e] - a[e]), nu = Math.ceil(Math.hypot(...u) / 0.22), nv = Math.ceil(Math.hypot(...v) / 0.22);
      for (let r = 0; r <= nu; r++) for (let s = 0; s <= nv * (1 - r / nu) + 0.01; s++) {
        const y = a[1] + u[1] * r / nu + v[1] * s / nv - base;
        if (y < 0.5 || y > 4.05 + high) continue;
        const i = Math.round((a[0] + u[0] * r / nu + v[0] * s / nv - x0) / cell), j = Math.round((a[2] + u[2] * r / nu + v[2] * s / nv - z0) / cell);
        if (i >= 0 && j >= 0 && i < w && j < h) solid[j * w + i] |= y < 1.55 ? 1 : y < 3 ? 2 : 4;
      }
    });
  }
  for (const ring of houses) ring.forEach((p, k) => { const q = ring[(k + 1) % ring.length], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.2); for (let e = 0; e <= n; e++) { const i = Math.round((p[0] + (q[0] - p[0]) * e / n - x0) / cell), j = Math.round((p[1] + (q[1] - p[1]) * e / n - z0) / cell); if (i >= 0 && j >= 0 && i < w && j < h) solid[j * w + i] = 7; } });
  const Level = high > 0.95 ? Uint16Array : Uint8Array, top = high > 0.95 ? 65535 : 255; // half centimetres above low
  return { x0, z0, w, h, cell, low, tall: 4.05 + high, body: BODY, count, gaps, dist: Uint8Array.from(dist, (v, k) => (reached[k] ? Math.floor(v * 200 + 0.001) : Math.min(BODY * 200 - 1, Math.floor(v * 200)))), floor: Level.from(floor, (v) => (v === v ? Math.min(top, Math.max(0, Math.round((v - low) * 200))) : 0)), solid };
}
