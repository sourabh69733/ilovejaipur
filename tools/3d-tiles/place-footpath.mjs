// Finds where stalls can stand and writes jaipur-3d-map/footpath/places.js: against a wall, on open ground, never on the road, and with room
// for an auto to get past in front of each. Run it again when the street changes:  node tools/3d-tiles/place-footpath.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { streetOf } from './ground.mjs';
import { createRoute } from '../../jaipur-3d-map/drive/route.js';

export const LANE = 2.1; // metres left free in front of each
// The kerbs: how far inside the footpath a point is, below 0 on the road. As roads() in street-worker.js draws them
const KERBS = [[[32, -11.1], [245, -11.4], -1], [[32, 8.5], [245, 7.1], 1], [[-32, -10.9], [-140, -11.1], -1], [[-32, 8.2], [-140, 8.1], 1]];
export function inside(u, v) {
  const r = Math.hypot(u, v) - 38; if (Math.abs(u) < 32) return Math.min(r, u > 0 ? Math.min(...(v < 0 ? [u - 7] : [u - 9.8])) : v < 0 ? -11.3 - u : -9.6 - u);
  const [a, b, way] = KERBS[(u < 0 ? 2 : 0) + (v < 0 ? 0 : 1)]; return Math.min((v - (a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]))) * way, Math.abs(u) < 56 ? r : 99);
}
export function free({ room }, u, v, h, deep, long) { // the ground of a stall, and what is in front of it
  const c = Math.cos(h), e = Math.sin(h), at = (x, z) => [u + c * x - e * z, v + e * x + c * z];
  for (let x = -deep / 2 + 0.25; x <= deep / 2 + 0.01; x += 0.25) for (let z = -long / 2; z <= long / 2 + 0.01; z += 0.25) { const p = at(x, z); if (room(...p) < Math.min(0.28, x + deep / 2) || inside(...p) < 0.3) return false; }
  return true;
}
export function passable({ room }, u, v, h, deep, long) {
  const c = Math.cos(h), e = Math.sin(h);
  for (let x = deep / 2 + 0.3; x <= deep / 2 + LANE - 0.29; x += 0.25) for (let z = -long / 2 - 1; z <= long / 2 + 1; z += 0.25) if (room(u + c * x - e * z, v + e * x + c * z) < 0.28) return false;
  return true;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { ground, standing } = await streetOf(), route = createRoute(), found = [], { room, height } = ground;
  let k = 11; const rnd = () => { k = (k * 1664525 + 1013904223) >>> 0; return k / 4294967296; };
  for (const [deep, long] of [[2.3, 4.2], [1.9, 3], [1.5, 3.4], [1.4, 2.6], [1.2, 2.6]]) for (let u = -131; u < 237; u += 0.5) for (const h of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const c = Math.cos(h), e = Math.sin(h);
    for (let v = -52; v < 50; v += 0.25) {
      if (Math.abs(u) > 58 && Math.abs(v) > 24) continue;
      const wall = (z) => room(u - c * (deep / 2 + 0.3) - e * z, v - e * (deep / 2 + 0.3) + c * z) < 0.16;
      if (inside(u, v) < 1 || ![-0.4, -0.2, 0, 0.2, 0.4].every((t) => wall(t * long)) || !free(ground, u, v, h, deep, long) || !passable(ground, u, v, h, deep, long)) continue;
      if (standing.some(([x, z]) => Math.hypot(u - c * (deep / 2 + 0.6) + z, v - e * (deep / 2 + 0.6) - x) < 1.9)) continue; // that is no wall but a scooter
      const p = route.find(u, v); if (p.off > 34) continue;
      let ledge = 0, back = deep / 2 + 0.1; // a step with room to stand on, along the whole stall
      { const spots = [-0.5, -0.25, 0, 0.25, 0.5].map((t) => [u - c * (back + 0.55) - e * long * t, v - e * (back + 0.55) + c * long * t]), ys = spots.map((q) => height(...q)); if (Math.min(...ys) > 0.28 && Math.max(...ys) < 0.95 && spots.every((q) => !ground.solid(...q, 2))) ledge = Math.min(...ys); }
      const hawa = v < 0 && u > 72 && u < 116;
      found.push({ u, v, h, deep, long, s: route.wrap(p.s), ledge: +ledge.toFixed(2), back: +back.toFixed(2), rank: (hawa ? 2 : 0) + rnd() });
    }
  }
  // The biggest first, and then a little chance; none within 13 m of another, 7 m in front of Hawa Mahal
  found.sort((a, b) => b.deep * b.long - a.deep * a.long || a.rank - b.rank);
  const keep = [[81.25, 13.35, 6]], chosen = []; // before Madan ji's table
  for (const f of found) if (keep.every(([a, b, r]) => Math.hypot(a - f.u, b - f.v) > r) && chosen.every((g) => Math.hypot(g.u - f.u, g.v - f.v) > 12.5)) chosen.push(f);
  chosen.sort((a, b) => route.wrap(a.s - 506) - route.wrap(b.s - 506)); // in the order a ride comes by
  const n = (x) => +x.toFixed(3);
  writeFileSync(fileURLToPath(new URL('../../jaipur-3d-map/footpath/places.js', import.meta.url)), `// Where stalls can stand, in the order a ride comes by. Written by tools/3d-tiles/place-footpath.mjs from the street's own ground.\n// u, v: the middle, h: where it looks, deep and long: the room there is, s: where on the route. ledge: how high the shop's step behind it is, back: metres to it\nexport const PLACES = [\n${chosen.map((f) => `  { u: ${n(f.u)}, v: ${n(f.v)}, h: ${n(f.h)}, deep: ${f.deep}, long: ${f.long}, s: ${n(f.s)}, ledge: ${f.ledge}, back: ${f.back} },`).join('\n')}\n];\n`);
  console.log(`${chosen.length} places of ${found.length}`); for (const f of chosen) console.log(f.u, f.v, f.h.toFixed(1), f.deep, f.long, f.s.toFixed(0), f.ledge);
}
