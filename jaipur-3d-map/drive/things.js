// What stands by the road to be knocked over in manual: crates, baskets of fruit, plastic chairs, barricades. Where it stands and
// how it flies, bounces and rolls. Only sums; wreck.js draws it. u, v as on the road, y up, all to the middle of the thing.
import { HALF } from './route.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), hypot = Math.hypot;
const WOOD = ['#A9773F', '#8E6232', '#BC8A4E'], FRUIT = [['#E8821E', 'orange'], ['#C8372D', 'tomato'], ['#E9B429', 'mango'], ['#5E8F3A', 'guava']], CHAIR = ['#C23B3B', '#2C6FA8', '#E9E4D8', '#3C8A5A'];
// Half sizes [along, up, across], and its boxes: [x, y, z, half sizes, colour]. Without boxes it is one box, or a ball if round
export const LOOKS = {
  slat: { half: [0.24, 0.05, 0.016] }, floor: { half: [0.24, 0.016, 0.2] },
  basket: { half: [0.27, 0.13, 0.27], round: true }, fruit: { half: [0.062, 0.062, 0.062], round: true },
  chair: { half: [0.22, 0.42, 0.22], boxes: [[0, 0, 0, 0.22, 0.025, 0.22], [-0.2, 0.22, 0, 0.022, 0.2, 0.21], ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => [x * 0.18, -0.22, z * 0.18, 0.022, 0.2, 0.022]), [0, 0.17, 0.21, 0.18, 0.018, 0.02], [0, 0.17, -0.21, 0.18, 0.018, 0.02]] },
  barricade: { half: [0.2, 0.55, 0.75], boxes: [[0, 0.38, 0, 0.03, 0.15, 0.75, '#E3B22A'], [0, -0.02, 0, 0.03, 0.12, 0.75, '#B7322B'], ...[1, -1].flatMap((z) => [[0, 0, z * 0.62, 0.03, 0.55, 0.03, '#5B5B5B'], [0, -0.52, z * 0.62, 0.2, 0.03, 0.03, '#5B5B5B']])] },
};
const HEAVY = { barricade: 0.82, chair: 0.95, basket: 0.96, slat: 0.985 }; // how much of your speed is left

// clear: places on the route to keep free, as somebody gets in or out there
export function createThings({ route, clear, seed = 20260 }) {
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const list = [], pick = (l) => l[Math.floor(rnd() * l.length)];
  const add = (kind, s, d, y, more = {}) => { const [u, v, h] = route.at(s, d), o = { kind, half: LOOKS[kind].half, s, u, v, y, h: h + (more.turn ?? 0), roll: 0, vu: 0, vv: 0, vy: 0, spin: 0, tumble: 0, up: false, hit: false, name: kind, part: null, ...more }; o.home = [o.u, o.v, o.y, o.h]; list.push(o); return o; };
  const crate = (s, d, y, turn) => { // four sides of two slats and a floor, which come apart
    const color = pick(WOOD), part = {}, c = Math.cos(turn), e = Math.sin(turn), piece = (kind, x, up, z, t) => add(kind, s + x * c - z * e, d + x * e + z * c, y + up, { turn: turn + t, color, name: 'crate', part });
    piece('floor', 0, 0.03, 0, 0);
    for (const up of [0.1, 0.23]) { piece('slat', 0, up, 0.2, 0); piece('slat', 0, up, -0.2, 0); piece('slat', 0.23, up, 0, Math.PI / 2); piece('slat', -0.23, up, 0, Math.PI / 2); }
  };
  const basket = (s, d) => {
    const [color, name] = pick(FRUIT);
    add('basket', s, d, 0.13, { color: pick(WOOD), name: 'basket' });
    for (let k = 0; k < 9; k++) { const a = k * 2.4, r = k ? 0.05 + 0.045 * Math.sqrt(k) : 0; add('fruit', s + Math.cos(a) * r, d + Math.sin(a) * r, 0.27 + (k < 3 ? 0.07 : 0), { color, name }); }
  };
  const free = (s) => clear.every((c) => Math.abs(route.ahead(c, s)) > 11);
  let kind = 0;
  for (let s = 6; s < route.length; s += 11 + rnd() * 7) {
    const [a, b] = route.sides(s);
    if (!free(s) || Math.abs(route.bend(s)) > 0.12) continue;
    if (Math.min(-a, b) > 3) { add('barricade', s, rnd() < 0.5 ? a - 0.1 : b + 0.1, 0.55, { turn: (rnd() - 0.5) * 0.3 }); continue; }
    if (a > -1.9) continue; // the traffic needs all of it
    const d = (more = 0) => a - 0.3 - more - rnd() * 0.12;
    if (kind % 3 === 0) { basket(s, d()); basket(s + 0.75, d(0.1)); if (rnd() < 0.6) basket(s + 1.5, d()); } else if (kind % 3 === 1) { crate(s, d(), 0, rnd() * 0.3); crate(s + 0.7, d(0.1), 0, rnd() * 0.4); crate(s + 0.3, d(0.1), 0.29, rnd() * 0.5); } else for (let k = 0; k < 3; k++) add('chair', s + k * 0.85, d(0.05), 0.42, { color: pick(CHAIR), turn: rnd() * 6.3 });
    kind++;
  }
  const low = (o) => { const [x, y, z] = o.half; return LOOKS[o.kind].round ? y : Math.abs(Math.cos(o.roll)) * y + Math.abs(Math.sin(o.roll)) * (o.kind === 'chair' || o.kind === 'barricade' ? x : z); };

  function step(o, dt) {
    const floor = low(o), down = o.y <= floor + 0.01;
    o.vy -= 9.8 * dt;
    o.u += o.vu * dt; o.v += o.vv * dt; o.y += o.vy * dt; o.h += o.spin * dt; o.roll += o.tumble * dt;
    const now = low(o), v = hypot(o.vu, o.vv);
    if (o.y < now) { o.y = now; o.vy = o.vy < -1 ? -o.vy * 0.35 : 0; o.tumble *= o.kind === 'fruit' ? 1 : 0.6; }
    const drag = down ? (o.kind === 'fruit' ? 1.1 : 6) : 0, k = v > drag * dt ? 1 - drag * dt / v : 0;
    o.vu *= k; o.vv *= k;
    if (down) { o.spin *= Math.exp(-dt * 4); if (o.kind === 'fruit') o.tumble = v / o.half[0]; else { const flat = Math.round(o.roll / (Math.PI / 2)) * Math.PI / 2; o.tumble *= Math.exp(-dt * 6); o.roll += (flat - o.roll) * Math.min(1, dt * 9); } } // it comes to lie on a side
    // Not to where people walk
    const p = route.find(o.u, o.v, o.s, 12), [a, b] = route.sides(p.s), lo = a - HALF.wide - 0.2, hi = b + HALF.wide;
    if (p.d < lo || p.d > hi) { const h = route.at(p.s)[2], x = -Math.sin(h), y = Math.cos(h), out = o.vu * x + o.vv * y; [o.u, o.v] = route.at(p.s, clamp(p.d, lo, hi)); if (out * p.d > 0) { o.vu -= x * out * 1.4; o.vv -= y * out * 1.4; } }
    o.s = p.s;
    if (down && v < 0.06 && Math.abs(o.vy) < 0.3 && Math.abs(o.tumble) < 0.2) { o.up = false; o.vu = o.vv = o.vy = o.spin = o.tumble = 0; }
  }
  const things = {
    list,
    reset() { for (const o of list) { [o.u, o.v, o.y, o.h] = o.home; Object.assign(o, { roll: 0, vu: 0, vv: 0, vy: 0, spin: 0, tumble: 0, up: false, hit: false, moved: false }); if (o.part) o.part.hit = false; } },
    // movers: [box, speed u, speed v, whether it is you, whether it was hit and slides]. hit(o): you knocked it over, once for each. How much of your speed is left
    step(dt, me, movers, hit) {
      let left = 1;
      const rough = movers.filter((m) => m[3] || m[4]); // you, and what slides. The rest of the traffic only meets what already lies about
      for (const o of list) {
        if (Math.abs(o.u - me.u) + Math.abs(o.v - me.v) > 70) { if (o.up) step(o, dt); continue; }
        for (const [b, vu, vv, mine] of o.hit || o.up || o.moved ? movers : rough) {
          const x = o.u - b[0], y = o.v - b[1];
          if (Math.abs(x) + Math.abs(y) > 4 || o.y > 1.5) continue;
          const c = Math.cos(b[2]), e = Math.sin(b[2]), on = x * c + y * e, off = y * c - x * e, r = o.kind === 'barricade' ? 0.45 : Math.max(o.half[0], o.half[2]), v = hypot(vu, vv);
          if (Math.abs(on) > b[3] + r * 0.8 || Math.abs(off) > b[4] + r * 0.8) continue;
          if (v < 0.4) { const e2 = (b[4] + r * 0.8 - Math.abs(off)) * Math.sign(off || 1); if (o.up || o.hit) { o.u -= e * e2; o.v += c * e2; } continue; }
          const aside = Math.sign(off || rnd() - 0.5) * (0.12 + rnd() * 0.35) * v, k = 0.75 + rnd() * 0.55, light = o.kind === 'fruit' ? 1.25 : 1;
          if (!o.up || hypot(o.vu, o.vv) < v * 0.6) Object.assign(o, { up: true, moved: true, vu: vu * k - e * aside, vv: vv * k + c * aside, vy: Math.min(5.2, (0.8 + v * 0.3 * rnd() + 0.12 * v) * light), spin: (rnd() - 0.5) * 9, tumble: (rnd() < 0.5 ? -1 : 1) * (2 + rnd() * v) });
          if (mine && !o.hit) { o.hit = true; left *= HEAVY[o.kind] ?? 1; if (!o.part) hit(o); else if (!o.part.hit) { o.part.hit = true; hit(o); } }
        }
        if (o.up) step(o, dt);
      }
      return left;
    },
  };
  // What lies on or leans against something that was hit falls too
  things.shake = (o) => { for (const q of list) if (!q.up && q !== o && Math.abs(q.u - o.u) + Math.abs(q.v - o.v) < 0.55 && q.y > 0.15) Object.assign(q, { up: true, moved: true, vu: o.vu * (0.3 + rnd() * 0.5), vv: o.vv * (0.3 + rnd() * 0.5), vy: 0.6 + rnd() * 2, spin: (rnd() - 0.5) * 7, tumble: (rnd() - 0.5) * 8 }); };
  return things;
}
