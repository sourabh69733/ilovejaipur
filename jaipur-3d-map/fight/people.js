// The shapes of the people in the fight. The bodies are the map's own (people/body.js), without what nobody here wears: no hats, no
// packs. Those who stand further back get a light one: fewer sides on arms and legs, and a head of our own that still has a face.
import { makeBody, MOVES, SLOTS, EXTRAS } from '../people/body.js';

export const KURTA = 9, LONG = 2 ** (KURTA - 1); // an extra of our own: the long skirt of a kurta. So shirt and kurta are one shape, one draw call
const WORN = ['turban', 'phone', 'moustache', 'glasses', 'bun'].map((k) => EXTRAS[k]);

const empty = () => ({ position: [], normal: [], part: [], index: [] });
// Adds the triangles of a body for which take(corner) is true. extra: what they then belong to
function add(to, b, take, extra) {
  const at = new Map();
  for (let k = 0; k < b.index.length; k += 3) {
    if (!take(b.index[k])) continue;
    for (let j = 0; j < 3; j++) {
      const c = b.index[k + j];
      if (!at.has(c)) { at.set(c, to.position.length / 3); for (let i = 0; i < 3; i++) to.position.push(b.position[c * 3 + i]); for (let i = 0; i < 4; i++) { to.normal.push(b.normal[c * 4 + i]); to.part.push(i === 2 && extra ? extra : b.part[c * 4 + i]); } }
      to.index.push(at.get(c));
    }
  }
  return to;
}
const done = (s) => ({ position: new Float32Array(s.position), normal: Int8Array.from(s.normal, Math.round), part: Uint8Array.from(s.part), index: new Uint16Array(s.index) });
const worn = (b, list) => (c) => { const e = b.part[c * 4 + 2]; return !e || list.includes(e) || (e === 16 && !list.includes(EXTRAS.bun)); }; // 16: the tail, for whoever has no bun

// One person close by, with only what they wear: outfit as in people/person.js
export function closeBody({ kind, extras }) { const b = makeBody(kind, 2); return done(add(empty(), b, worn(b, extras.map((e) => EXTRAS[e])))); }
// A few metres away: men in a shirt or a kurta, or women in a sari. The same as everywhere in the map
export function middleBody(woman) {
  const b = makeBody(woman ? 'sari' : 'shirt', 1), s = add(empty(), b, worn(b, WORN));
  if (!woman) { const k = makeBody('kurta', 1); add(s, k, (c) => k.part[c * 4] === MOVES.skirt, KURTA); }
  return done(s);
}
// Behind those
export function lightBody(woman) {
  const b = makeBody(woman ? 'sari' : 'shirt', 0), s = add(empty(), b, (c) => b.part[c * 4] !== MOVES.head || b.part[c * 4 + 2] === EXTRAS.turban);
  if (!woman) { const k = makeBody('kurta', 0); add(s, k, (c) => k.part[c * 4] === MOVES.skirt, KURTA); }
  head(s, woman);
  return done(s);
}

function head(s, woman) {
  const SIDES = 8, m = woman ? 0.94 : 1, ring = ([y, rx, front, back, z = 0]) => Array.from({ length: SIDES }, (_, k) => { const a = k / SIDES * Math.PI * 2, c = Math.sin(a); return [Math.cos(a) * rx, typeof y === 'function' ? y(c) : y, z + c * (c > 0 ? front : back)]; });
  const corner = (p, n, slot, extra, shade, move = MOVES.head) => { s.position.push(...p); s.normal.push(...n.map((v) => v * 127), 0); s.part.push(move, slot, extra, shade * 200); return s.position.length / 3 - 1; };
  const loft = (rows, slot, shade) => rows.slice(1).forEach((row, j) => { // each band has its own corners, as its shade may differ
    const ids = [rows[j], row].map((r) => r.map((p) => { const l = Math.hypot(p[0], p[2]) || 1; return corner(p, [p[0] / l, slot === SLOTS.hair && j ? 0.7 : 0, p[2] / l], slot, 0, shade(j)); }));
    for (let k = 0; k < SIDES; k++) { const q = (k + 1) % SIDES; s.index.push(ids[0][k], ids[1][k], ids[0][q], ids[0][q], ids[1][k], ids[1][q]); }
  });
  loft([[1.43, 0.055 * m, 0.048, 0.052, -0.014], [1.523, 0.056 * m, 0.091, 0.066], [1.6, 0.077 * m, 0.092, 0.097], [1.69, 0.064 * m, 0.072, 0.08]].map(ring), SLOTS.skin, (j) => (j ? 1 : 0.76));
  const low = (c) => (c > 0.25 ? 1.672 : c > -0.35 ? 1.6 : woman ? 1.5 : 1.55); // high over the forehead, low at the neck
  loft([[low, 0.084 * m, 0.09, 0.108], [1.69, 0.078 * m, 0.088, 0.1], [1.728, 0.012, 0.012, 0.012]].map(ring), SLOTS.hair, () => 1);
  // The front of the face is an edge: what lies on it is folded there
  const front = (x, y) => { const t = Math.min(1, Math.max(0, (y - 1.523) / 0.077)), up = Math.max(0, (y - 1.6) / 0.09), z = 0.091 + 0.001 * t - 0.02 * up, wide = (0.056 + 0.021 * t - 0.013 * up) * m; return z * (1 - (1 - Math.SQRT1_2) * Math.min(1, Math.abs(x) / (wide * Math.SQRT1_2))); };
  const patch = (x, y, w, h, slot, { lift = 0.004, extra = 0, shade = 1 } = {}) => { const ids = [[-w, -h], [w, -h], [w, h], [-w, h]].map(([a, b]) => corner([x + a, y + b, front(x + a, y + b) + lift], [Math.sign(x) * 0.35, 0, 0.93], slot, extra, shade)); s.index.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]); };
  for (const e of [-1, 1]) {
    patch(e * 0.031, 1.607, 0.0125, 0.0068, SLOTS.dark); patch(e * 0.032, 1.63, 0.018, 0.0036, SLOTS.hair);
    if (!woman) { patch(e * 0.031, 1.606, 0.0235, 0.0155, SLOTS.dark, { lift: 0.01, extra: EXTRAS.glasses }); patch(e * 0.0135, 1.555, 0.0135, 0.0062, SLOTS.hair, { lift: 0.007, extra: EXTRAS.moustache }); }
    patch(e * 0.009, 1.537, 0.009, 0.0045, SLOTS.skin, { shade: 0.62 });
  }
  if (!woman) { const x = -0.184, ids = [[-0.075, 0.655], [-0.005, 0.655], [-0.005, 0.79], [-0.075, 0.79]].map(([a, y]) => corner([x + a, y, 0.06], [0, 0, 1], SLOTS.dark, EXTRAS.phone, 1, MOVES.arm)); s.index.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]); }
}
