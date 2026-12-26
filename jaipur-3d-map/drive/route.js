// The way round for the auto you drive: up and down the Hawa Mahal road and Johari Bazaar, and round Badi Chaupar in between. A
// closed line with a point every metre, and how far to each side of it the auto can go. Only sums, so that Node can test it.
// A place on it is s, metres along, and d, metres to the right. The kerb is on the left, as traffic keeps left.
import { PARKED, STROLLS, smoothed } from '../real/lanes.js';

export const HALF = { long: 1.32, wide: 0.7 }; // the auto, from its middle
// Halfway between the divider and the people along the kerb, and between the pool and the corners of the square
const MIDDLE = [[-129, -5.8], [-44, -5.8], [-33.5, -7.2], [-21, -14.5], [-10.5, -23.2], [0, -25.6], [10.5, -23.2], [21, -14.5], [33.5, -7.2], [44, -5.9], [140, -5.9], [231, -5.9],
  [235.4, -1.7], [231, 2.4], [140, 2.8], [44, 3.1], [33.5, 4.6], [21, 14], [10.5, 23.2], [0, 25.6], [-10.5, 23.2], [-21, 14], [-33.5, 4.6], [-44, 3], [-129, 2.9], [-133.2, -1.5]];
export const CLEAR = 0.35, KERB = 0.3; // KERB: the stone of the pool and the divider begins up to 24 cm before what room() says
const WIDEST = 3.4;
// Where one can cross to the other side of the road: the divider is solid but for these. [from, to, where a constable stands on it], all u.
// The two wide ones are the open square on each side of the pool. across: where the way through each is measured
export const GAPS = [[-86, -80, -79.3], [-38, -11, -39.2], [11, 38, 39.2], [80, 86, 87.3], [128, 134, 135.3], [176, 182, 183.3]];
const ACROSS = [-83, -32, -22, 22, 32, 83, 131, 179];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const shortest = (a) => ((a % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI;

const segment = (u, v, [a, b, c, d]) => { const x = c - a, y = d - b, t = clamp(((u - a) * x + (v - b) * y) / (x * x + y * y), 0, 1); return Math.hypot(u - a - x * t, v - b - y * t); };
// Metres from a point to the nearest thing the auto must keep off: the divider, the pool, people at the kerb, parked autos, the ends
function room(u, v) {
  const divider = Math.min(...[[-128.5, -37], [37.5, 230.5]].map(([a, b]) => Math.hypot(Math.max(a - u, 0, u - b), Math.max(-2.4 - v, 0, v + 0.5))));
  return Math.min(divider, Math.hypot(u, v) - 20.3, u + 135.6, 238.6 - u, ...STROLLS.map((l) => segment(u, v, l) - 0.9), ...PARKED.map(([a, b]) => Math.hypot(u - a, v - b) - 1.5));
}

export function createRoute() {
  const middle = smoothed(MIDDLE), N = Math.round(middle.length), step = middle.length / N;
  const on = (path, s) => { // a point of a smoothed loop
    s = ((s % path.length) + path.length) % path.length;
    let a = 0, b = path.smooth.length;
    while (b - a > 1) { const m = (a + b) >> 1; if (path.at[m] <= s) a = m; else b = m; }
    const p = path.smooth[a], q = path.smooth[(a + 1) % path.smooth.length], t = (s - path.at[a]) / (path.at[a + 1] - path.at[a] || 1), c = path.way[a], e = path.way[(a + 1) % path.way.length], x = c[0] + (e[0] - c[0]) * t, y = c[1] + (e[1] - c[1]) * t;
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, Math.atan2(y, x)];
  };
  const points = Array.from({ length: N }, (_, k) => on(middle, k * step));
  const bend = points.map((_, k) => { let sum = 0; for (let e = -2; e <= 2; e++) sum += shortest(points[(k + e + 1 + N) % N][2] - points[(k + e - 1 + N) % N][2]) / 2 / step; return sum / 5; });
  const reach = (k, way) => { const [u, v, h] = points[k], most = Math.min(WIDEST, bend[k] * way > 0.05 ? 1 / Math.abs(bend[k]) - 2.8 : 9); let n = 0; // steps of 10 cm
    while (n / 10 < most) { const d = (n + 1) / 10, more = room(u - Math.sin(h) * way * d, v + Math.cos(h) * way * d) - HALF.wide - CLEAR; if (more <= 0) break; n += Math.max(1, Math.min(Math.floor(more * 10), Math.ceil(most * 10) - n)); } // nothing is nearer than the room there is, so that far can be skipped
    return n / 10;
  };
  const raw = points.map((_, k) => [reach(k, -1), reach(k, 1)]);
  const sides = raw.map((_, k) => [0, 1].map((e) => { let sum = 0; for (let j = -4; j <= 4; j++) { let least = 9; for (let i = -4; i <= 4; i++) least = Math.min(least, raw[(k + i + j + 2 * N) % N][e]); sum += least; } return sum / 9; })); // the least within 4 m, made smooth
  const wrap = (s) => ((s % middle.length) + middle.length) % middle.length;
  const mix = (list, s) => { const k = wrap(s) / step, i = Math.floor(k) % N, t = k - Math.floor(k); return [list[i], list[(i + 1) % N], t]; };
  const route = {
    length: middle.length, step, points, on, room,
    at(s, d = 0) { const [p, q, t] = mix(points, s), h = p[2] + shortest(q[2] - p[2]) * t; return [p[0] + (q[0] - p[0]) * t - Math.sin(h) * d, p[1] + (q[1] - p[1]) * t + Math.cos(h) * d, h]; },
    bend(s) { const [p, q, t] = mix(bend, s); return p + (q - p) * t; },
    sides(s) { const [p, q, t] = mix(sides, s); return [-(p[0] + (q[0] - p[0]) * t), p[1] + (q[1] - p[1]) * t]; }, // the farthest left, below 0, and right
    wrap,
    // Where a point is: { s, d }, looking only within so many metres of a place on the line
    find(u, v, near = null, within = 12) {
      let best = 0, least = Infinity;
      const look = (k) => { const [a, b] = points[k], q = (a - u) ** 2 + (b - v) ** 2; if (q < least) { least = q; best = k; } };
      if (near === null) for (let k = 0; k < N; k++) look(k);
      else { const m = Math.round(wrap(near) / step), w = Math.ceil(within / step); for (let k = -w; k <= w; k++) look((m + k + 2 * N) % N); }
      const [a, b, h] = points[best], along = (u - a) * Math.cos(h) + (v - b) * Math.sin(h), across = (v - b) * Math.cos(h) - (u - a) * Math.sin(h);
      return { s: best * step + along, d: across, off: Math.sqrt(least) };
    },
    ahead: (from, to) => { const d = wrap(to - from); return d > middle.length / 2 ? d - middle.length : d; }, // metres from one to the other, the shorter way
    // The same as it is driven at d to the side: less on the inside of a bend, more on the outside
    driven(from, to, d) { const m = route.ahead(from, to); return Math.abs(m) > 30 ? m : m * clamp(1 - route.bend(from + m / 2) * d, 0.4, 1.7); },
  };
  const ways = ACROSS.map((u) => { const [a, b] = [route.find(u, -5.8).s, route.find(u, 3).s], [p, q] = [route.at(a), route.at(b)]; return [a, b, Math.hypot(p[0] - q[0], p[1] - q[1])]; }).flatMap(([a, b, l]) => [[a, b, l], [b, a, l]]);
  route.gap = (u) => GAPS.findIndex(([a, b]) => u > a && u < b); // which gap this is at, or -1
  route.lane = (s) => (route.at(s)[1] < -1.5 ? 0 : 1); // the side of the divider
  route.shortest = (from, to) => ways.reduce((least, [a, b, l]) => Math.min(least, Math.abs(route.ahead(from, a)) + l + Math.abs(route.ahead(b, to))), Math.abs(route.ahead(from, to))); // metres either way along the road, and through any gap
  return route;
}
