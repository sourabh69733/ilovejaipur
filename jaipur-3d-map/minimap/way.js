// The sums of the small map: where you are on the way round, which way it is to a place, and where a sign goes that is off the map.
// No screen here, so that Node can test it.
const EVERY = 3, BACK = 25; // metres between the points of the way. So far past a place the way goes back to it, as in drive/ride.js
export const shortest = (a) => ((a % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
export const NORTH = Math.atan2(-0.246, 0.969); // north as a heading in [u, v]: the old city's streets are turned against it

export function createWay(route) {
  const n = Math.round(route.length / EVERY), step = route.length / n, line = new Float64Array(n * 2);
  for (let k = 0; k < n; k++) { const [u, v] = route.at(k * step); line[k * 2] = u; line[k * 2 + 1] = v; }
  let s = null, looked = 0;
  return {
    line, step, n,
    // Metres along for a point anywhere, on the footpath and in the squares too. It stays on the side it is on until the other is clearly nearer
    along(u, v) {
      if (s !== null) { const near = route.find(u, v, s, 12); s = route.wrap(near.s); if (++looked % 20 && near.off < 14) return s; if (near.off < 3) return s; const all = route.find(u, v); if (all.off < near.off - 2) s = route.wrap(all.s); return s; }
      return (s = route.wrap(route.find(u, v).s));
    },
    // Metres to go from one place on the way to another, below 0 when you are just past it
    left(from, to) { const d = route.wrap(to - from); return d > route.length - BACK ? d - route.length : d; },
    forget() { s = null; looked = 0; },
  };
}

// A point as it is on the map, in pixels from you: right and down. up: the heading that is up on the map
export const onMap = (u, v, me, up, scale) => { const du = u - me.u, dv = v - me.v, c = Math.cos(up), s = Math.sin(up); return [(dv * c - du * s) * scale, -(du * c + dv * s) * scale]; };

// Kept inside a box round you, [left, top, right, bottom] in pixels from you: [x, y, whether it was outside]
export function kept(x, y, [l, t, r, b]) {
  if (x >= l && x <= r && y >= t && y <= b) return [x, y, false];
  const k = Math.min(x < 0 ? l / x : x > 0 ? r / x : Infinity, y < 0 ? t / y : y > 0 ? b / y : Infinity);
  return [x * k, y * k, true];
}
