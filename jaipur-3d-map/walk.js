// The ground of a detailed place under your feet: how close the walls are, how high the ground is and the way round things.
// It reads the map a worker made with real/walkmap.js. You are a circle that slides along whatever it touches.
const STEP = 0.1;

// plane, back: from the page's x, z to the map's own and the other way, without stretching.
export function createGround(map, plane, back) {
  const { x0, z0, w, h, cell, low, body, dist, floor, solid } = map, FREE = Math.round(body * 200);
  let things = [], stalls = [], life = { crowd: 1, open: 1 }, spots = null;
  const mix = (grid, x, z) => {
    const p = (x - x0) / cell, q = (z - z0) / cell, i = Math.floor(p), j = Math.floor(q);
    if (i < 0 || j < 0 || i >= w - 1 || j >= h - 1) return 0;
    const k = j * w + i, s = p - i, t = q - j;
    return ((grid[k] * (1 - s) + grid[k + 1] * s) * (1 - t) + (grid[k + w] * (1 - s) + grid[k + w + 1] * s) * t) / 200;
  };
  // Metres to the nearest thing in the way, from 0 to 0.9
  const bare = (x, z) => past(things, x, z, mix(dist, x, z)), room = (x, z) => past(stalls, x, z, bare(x, z)); // bare: without the stalls of a ride, which an auto goes through
  function past(list, x, z, d) {
    for (const t of list) { // carts and goods that are only there while the street is busy
      if (Math.abs(x - t.x) > 3 || Math.abs(z - t.z) > 3 || life[t.kind] < t.need) continue;
      const dx = t.b[0] - t.a[0], dz = t.b[1] - t.a[1], k = Math.min(1, Math.max(0, ((x - t.a[0]) * dx + (z - t.a[1]) * dz) / (dx * dx + dz * dz || 1e-9)));
      d = Math.min(d, Math.hypot(x - t.a[0] - dx * k, z - t.a[1] - dz * k) - t.r);
    }
    return d;
  }
  // Whether a point is on ground one can get to: some corner of its square is. Slivers behind a wall have none.
  const real = (x, z) => { const i = Math.floor((x - x0) / cell), j = Math.floor((z - z0) / cell); return free(i, j) || free(i + 1, j) || free(i, j + 1) || free(i + 1, j + 1); };
  function clear(x, z) { // moved away from what is too close, as little as needed
    for (let n = 0; n < 6; n++) {
      const d = room(x, z);
      if (d >= body - 0.003) return [x, z, real(x, z)];
      const e = 0.09, gx = room(x + e, z) - room(x - e, z), gz = room(x, z + e) - room(x, z - e), l = Math.hypot(gx, gz);
      if (l < 1e-4) break;
      x += gx / l * (body - d + 0.001); z += gz / l * (body - d + 0.001);
    }
    return [x, z, room(x, z) >= body - 0.02 && real(x, z)];
  }
  function slide(x, z, nx, nz) {
    let [px, pz] = plane(x, z);
    if (room(px, pz) < 0.05 && !clear(px, pz)[2]) { const out = nearest(x, z); if (out.off < 6) return [out.x, out.z]; } // a cart came to where you stand: beside it
    const [qx, qz] = plane(nx, nz), n = Math.max(1, Math.ceil(Math.hypot(qx - px, qz - pz) / STEP)), dx = (qx - px) / n, dz = (qz - pz) / n;
    for (let k = 0; k < n; k++) {
      const [sx, sz, ok] = clear(px + dx, pz + dz);
      if (!ok && room(px, pz) >= body - 0.02) break;
      if (!ok && room(sx, sz) <= room(px, pz)) break;
      if (Math.hypot(sx - px, sz - pz) > STEP * 4 && ok && room(px, pz) >= body - 0.02) break; // never to the far side of something
      px = sx; pz = sz;
    }
    return back(px, pz);
  }
  const free = (i, j) => i >= 0 && j >= 0 && i < w && j < h && dist[j * w + i] >= FREE;
  // The nearest open ground, however far
  function nearest(x, z) {
    let [px, pz] = plane(x, z);
    if (room(px, pz) >= body - 0.01 && real(px, pz)) return { x, z, off: 0 };
    const [cx, cz, ok] = clear(px, pz);
    if (ok) { [x, z] = back(cx, cz); return { x, z, off: Math.hypot(cx - px, cz - pz) }; }
    const i0 = Math.round((px - x0) / cell), j0 = Math.round((pz - z0) / cell);
    let best = null, most = Infinity;
    const look = (i, j) => { const X = x0 + i * cell, Z = z0 + j * cell, d = Math.hypot(X - px, Z - pz); if (d < most && free(i, j) && room(X, Z) >= body - 0.01) { most = d; best = [X, Z]; } };
    for (let r = 1; r < 14 && most > (r - 1) * cell; r++) for (let e = -r; e <= r; e++) { look(i0 + e, j0 - r); look(i0 + e, j0 + r); look(i0 - r, j0 + e); look(i0 + r, j0 + e); }
    if (!best) {
      if (!spots) { spots = []; for (let j = 4; j < h; j += 8) for (let i = 4; i < w; i += 8) { let done = false; for (let b = -4; b < 4 && !done; b++) for (let a = -4; a < 4 && !done; a++) if (free(i + a, j + b)) { spots.push(i + a, j + b); done = true; } } }
      for (let k = 0; k < spots.length; k += 2) look(spots[k], spots[k + 1]);
    }
    if (!best) return { x, z, off: 1e9 };
    const at = back(...best);
    return { x: at[0], z: at[1], off: most };
  }
  const straight = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.15); for (let k = 1; k < n; k++) if (room(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) < body - 0.02) return false; return true; };
  // The shortest way on foot, over every second point of the map (A*), then straightened. [[x, z], ...], or null if there is none.
  function route(a, b, most = 30000) {
    a = plane(...a); b = plane(...b);
    if (straight(a, b)) return [back(...a), back(...b)];
    const at = (k) => [x0 + (k % w) * cell, z0 + Math.floor(k / w) * cell], open = (i, j) => free(i, j) && dist[j * w + i] > FREE + 3;
    const start = (p) => { const i = Math.round((p[0] - x0) / cell / 2) * 2, j = Math.round((p[1] - z0) / cell / 2) * 2; let best = -1, most = 1e9; for (let r = 0; r <= 8 && best < 0; r += 2) for (let e = -r; e <= r; e += 2) for (const [I, J] of [[i + e, j - r], [i + e, j + r], [i - r, j + e], [i + r, j + e]]) if (open(I, J)) { const q = at(J * w + I), d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < most && straight(p, q)) { most = d; best = J * w + I; } } return best; };
    const from = start(a), goal = start(b);
    if (from < 0 || goal < 0) return null;
    const gi = goal % w, gj = Math.floor(goal / w), cost = new Map([[from, 0]]), came = new Map(), heap = [[0, from]], done = new Set();
    const left = (i, j) => { const x = Math.abs(i - gi), y = Math.abs(j - gj); return Math.max(x, y) + 0.414 * Math.min(x, y); };
    const push = (e) => { let i = heap.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= e[0]) break; heap[i] = heap[p]; i = p; } heap[i] = e; };
    const pop = () => { const top = heap[0], e = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= e[0]) break; heap[i] = heap[c]; i = c; } heap[i] = e; } return top; };
    while (heap.length) {
      const [, k] = pop();
      if (k === goal) break;
      if (done.has(k)) continue;
      done.add(k);
      if (done.size > most) return null;
      const i = k % w, j = Math.floor(k / w);
      for (let dj = -2; dj <= 2; dj += 2) for (let di = -2; di <= 2; di += 2) {
        if ((!di && !dj) || !open(i + di, j + dj) || (di && dj && (!open(i + di, j) || !open(i, j + dj)))) continue;
        const q = (j + dj) * w + i + di, c = cost.get(k) + (di && dj ? 2.83 : 2);
        if (c < (cost.get(q) ?? 1e9)) { cost.set(q, c); came.set(q, k); push([c + left(i + di, j + dj), q]); }
      }
    }
    if (from !== goal && !came.has(goal)) return null;
    const cells = [b, at(goal)];
    for (let k = came.get(goal); k !== undefined; k = came.get(k)) cells.push(at(k));
    cells.push(a);
    cells.reverse();
    const line = [cells[0]];
    for (let i = 0; i < cells.length - 1;) { let j = cells.length - 1; while (j > i + 1 && !straight(cells[i], cells[j])) j -= Math.max(1, Math.floor((j - i) / 10)); line.push(cells[j]); i = j; }
    return line.map((p) => back(...p));
  }
  const thing = ([ax, az, bx, bz, r, need, kind]) => ({ a: [ax, az], b: [bx, bz], x: (ax + bx) / 2, z: (az + bz) / 2, r, need, kind });
  return {
    map, slide, nearest, route,
    room: (x, z) => room(...plane(x, z)), bare: (x, z) => bare(...plane(x, z)),
    height: (x, z) => low + mix(floor, ...plane(x, z)),
    setThings(list) { things = list.map(thing); }, setStalls(list) { stalls = list.map(thing); }, // [x, z, x, z, half the width, need, kind] each
    setLife(next) { life = next; },
    get things() { return things.map((t) => ({ ...t, at: back(t.x, t.z), ends: [back(...t.a), back(...t.b)], on: life[t.kind] >= t.need })); },
    solid(x, y, z) { const [p, q] = plane(x, z), i = Math.round((p - x0) / cell), j = Math.round((q - z0) / cell); return i >= 0 && j >= 0 && i < w && j < h && y < (map.tall ?? 5) && !!(solid[j * w + i] & (y < 1.55 ? 1 : y < 3 ? 2 : 4)); },
    get bytes() { return dist.byteLength + floor.byteLength + solid.byteLength; },
  };
}
// Points of a route with the metres so far, for whoever follows it
export const measured = (line) => { const out = []; for (const p of line) { const l = out.at(-1); out.push([p[0], p[1], l ? l[2] + Math.hypot(p[0] - l[0], p[1] - l[1]) : 0]); } if (out.length === 1) out.push([...out[0]]); return out; };
