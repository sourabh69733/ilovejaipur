// The rows of parked scooters, for the auto you drive: they are no wall, they go down (footpath/bikes.js) and slow you a little. The
// walking map takes them for something in the way, so near one it is asked again, for what is taller than a scooter. Only sums.
import { createBikes } from '../footpath/bikes.js';

const LONG = 0.85, WIDE = 0.26, SAME = 0.12, FAR = 0.9, CELL = 0.25, TALL = 2; // half a scooter, how exact the map is, how far it sees, its squares, and a height above every scooter
// ground: { room(u, v), height(u, v), solid(u, v, y) }. list: { u, v, h } of each, as footpath/bike-shapes.js finds them
export function createParked({ ground, list, rnd, calm }) {
  const bikes = createBikes({ list, rnd, calm }), rows = list.map((b) => [b.u, b.v, Math.cos(b.h), Math.sin(b.h)]);
  function toBike(u, v) { // metres to the nearest one
    let least = 9;
    for (const [a, b, c, s] of rows) { const x = u - a, y = v - b; if (Math.abs(x) + Math.abs(y) < 3) least = Math.min(least, Math.hypot(Math.max(0, Math.abs(x * c + y * s) - LONG), Math.max(0, Math.abs(y * c - x * s) - WIDE))); }
    return least;
  }
  function tall(u, v) { // metres to the nearest thing that is taller
    let least = FAR; const a = Math.round(u / CELL), b = Math.round(v / CELL);
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const x = (a + i) * CELL, y = (b + j) * CELL, d = Math.hypot(x - u, y - v) - CELL / 2; if (d < least && ground.solid(x, y, TALL)) least = d; }
    return Math.max(0, least);
  }
  return {
    bikes,
    ground: { height: ground.height, room(u, v) {
      const d = ground.room(u, v); if (d >= 0.7) return d;
      const other = Math.min(1, Math.max(0, (toBike(u, v) - d - SAME) / 0.35)); // 0: it is the scooter that is in the way, 1: it is something else
      return other < 1 ? d + (Math.max(d, tall(u, v)) - d) * (1 - other) : d;
    } },
  };
}
