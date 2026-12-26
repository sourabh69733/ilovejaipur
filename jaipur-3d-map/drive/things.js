// What can be knocked over in manual. Nothing stands in the lane without a reason: barricades and bricks where the road is dug up, and
// crates and fruit that fall off a vehicle when you hit it. Where it is and how it flies, bounces and rolls. Only sums; wreck.js draws it. u, v as on the road, y up, all to the middle of the thing.
import { HALF } from './route.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), hypot = Math.hypot;
const WOOD = ['#A9773F', '#8E6232', '#BC8A4E'], FRUIT = [['#E8821E', 'orange'], ['#C8372D', 'tomato'], ['#E9B429', 'mango'], ['#5E8F3A', 'guava']], BRICK = ['#A5482F', '#B55A3A', '#94402B'];
const DUG = [113, 150, 604, 642], LOADS = 8, SHED = { wheel: 4, panel: 8, bumper: 5, mirror: 4, glass: 18 }; // metres along the route, all round Badi Chaupar
export const CARRIES = ['rickshaw', 'auto', 'scooter2'];
// Half sizes [along, up, across], and its boxes: [x, y, z, half sizes, colour]. Without boxes it is one box, or a ball if round
export const LOOKS = {
  slat: { half: [0.24, 0.05, 0.016] }, floor: { half: [0.24, 0.016, 0.2] },
  basket: { half: [0.27, 0.13, 0.27], round: true }, fruit: { half: [0.062, 0.062, 0.062], round: true },
  brick: { half: [0.11, 0.035, 0.055] }, hole: { half: [1.15, 0.008, 0.62] }, earth: { half: [0.42, 0.3, 0.42], round: true },
  wheel: { half: [0.19, 0.19, 0.06], round: true }, panel: { half: [0.3, 0.012, 0.2] }, bumper: { half: [0.04, 0.05, 0.55] }, mirror: { half: [0.05, 0.08, 0.1] }, glass: { half: [0.05, 0.008, 0.035] }, // what comes off a vehicle
  chair: { half: [0.22, 0.42, 0.22], boxes: [[0, 0, 0, 0.22, 0.025, 0.22], [-0.2, 0.22, 0, 0.022, 0.2, 0.21], ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => [x * 0.18, -0.22, z * 0.18, 0.022, 0.2, 0.022]), [0, 0.17, 0.21, 0.18, 0.018, 0.02], [0, 0.17, -0.21, 0.18, 0.018, 0.02]] },
  barricade: { half: [0.2, 0.55, 0.75], boxes: [[0, 0.38, 0, 0.03, 0.15, 0.75, '#E3B22A'], [0, -0.02, 0, 0.03, 0.12, 0.75, '#B7322B'], ...[1, -1].flatMap((z) => [[0, 0, z * 0.62, 0.03, 0.55, 0.03, '#5B5B5B'], [0, -0.52, z * 0.62, 0.2, 0.03, 0.03, '#5B5B5B']])] },
};
const HEAVY = { barricade: 0.82, chair: 0.95, basket: 0.96, slat: 0.985, brick: 0.985 }; // how much of your speed is left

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
  // Where the road is dug up, at the edge of the square and out of the traffic's way: a hole, the earth and the bricks from it, a barricade before and behind
  const holes = [];
  for (const s of DUG) {
    const at = route.wrap(s), d = route.sides(at)[0] - 0.35;
    if (clear.some((c) => Math.abs(route.ahead(c, at)) < 14)) continue;
    const [u, v, h] = route.at(at, d); holes.push({ s: at, d, u, v, h, long: 1.15, wide: 0.62, over: false });
    add('hole', at, d, 0.008, { fixed: true, color: '#4A3626' });
    for (const [along, aside, size] of [[1.75, -0.3, 1], [1.95, 0.25, 0.7]]) add('earth', at + along, d + aside, 0.05, { fixed: true, color: '#7A5A3C', half: [0.42 * size, 0.3 * size, 0.42 * size] });
    for (let k = 0; k < 14; k++) add('brick', at - 1.75 + (k % 3) * 0.24 - 0.24, d - 0.3 + (Math.floor(k / 3) % 2) * 0.13, 0.035 + Math.floor(k / 6) * 0.07, { color: BRICK[k % 3], turn: (rnd() - 0.5) * 0.2 });
    add('barricade', at - 2.5, d, 0.55, { turn: (rnd() - 0.5) * 0.25 }); add('barricade', at + 2.9, d, 0.55, { turn: (rnd() - 0.5) * 0.25 });
  }
  // What the vehicles carry: it is nowhere until you hit one hard, then it falls off
  const loads = Array.from({ length: LOADS }, (_, k) => { const from = list.length; if (k % 2) crate(0, 0, 0, 0); else basket(0, 0); const load = list.slice(from); for (const o of load) Object.assign(o, { gone: true, at: [o.u - load[0].u, o.y, o.v - load[0].v] }); return load; });
  // What comes off you and off them in a hard crash. It stays on the road for the ride. If all of a kind lie about, the oldest is taken
  const shed = Object.fromEntries(Object.entries(SHED).map(([kind, n]) => [kind, Array.from({ length: n }, () => Object.assign(add(kind, 0, 0, 0, { color: '#333', part: { hit: true } }), { gone: true }))]));
  const low = (o) => { const [x, y, z] = o.half; return LOOKS[o.kind].round ? y : Math.abs(Math.cos(o.roll)) * y + Math.abs(Math.sin(o.roll)) * (o.kind === 'chair' || o.kind === 'barricade' ? x : z); };

  let pull = 9.8;
  function step(o, dt) {
    const floor = low(o), down = o.y <= floor + 0.01;
    o.vy -= pull * dt;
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
    list, holes,
    // A load falls off a vehicle that was hit: thrown on with what it was going. What fell, or nothing if there is none left
    spill({ u, v, h, ku, kv }) {
      const load = loads.shift(); if (!load) return null;
      for (const o of load) { const [x, y, z] = o.at, c = Math.cos(h), e = Math.sin(h); Object.assign(o, { gone: false, up: true, moved: true, hit: true, s: route.find(u, v).s, u: u + c * x - e * z, v: v + e * x + c * z, y: 1.1 + y, h: h + rnd(), vu: ku * (0.7 + rnd() * 0.5) + (rnd() - 0.5) * 2, vv: kv * (0.7 + rnd() * 0.5) + (rnd() - 0.5) * 2, vy: 1.5 + rnd() * 2.5, spin: (rnd() - 0.5) * 8, tumble: (rnd() - 0.5) * 10 }); }
      return load[0];
    },
    // kinds: what comes off, [kind, colour] each. go: [u, v] how fast what it comes off goes
    shed({ u, v }, kinds, go) {
      for (const [kind, color] of kinds) {
        const o = shed[kind].shift(); shed[kind].push(o); const a = rnd() * 6.28, out = 1 + rnd() * 3.5;
        Object.assign(o, { gone: false, up: true, moved: true, hit: true, color, s: route.find(u, v).s, u: u + Math.cos(a) * 0.6, v: v + Math.sin(a) * 0.6, y: 0.5 + rnd() * 0.7, h: rnd() * 6.28, roll: 0, vu: go[0] * (0.4 + rnd() * 0.8) + Math.cos(a) * out, vv: go[1] * (0.4 + rnd() * 0.8) + Math.sin(a) * out, vy: 2 + rnd() * 3.5, spin: (rnd() - 0.5) * 12, tumble: (rnd() - 0.5) * 16 });
      }
    },
    reset() { for (const o of list) { [o.u, o.v, o.y, o.h] = o.home; Object.assign(o, { roll: 0, vu: 0, vv: 0, vy: 0, spin: 0, tumble: 0, up: false, hit: false, moved: false }); if (o.part) o.part.hit = false; } },
    // movers: [box, speed u, speed v, whether it is you, whether it was hit and slides]. hit(o): you knocked it over, once for each. gravity: 1, or less on the moon. How much of your speed is left
    step(dt, me, movers, hit, gravity = 1) {
      pull = 9.8 * gravity;
      let left = 1;
      const rough = movers.filter((m) => m[3] || m[4]); // you, and what slides. The rest of the traffic only meets what already lies about
      for (const o of list) {
        if (o.gone || o.fixed) continue;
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
  things.shake = (o) => { for (const q of list) if (!q.up && !q.gone && !q.fixed && q !== o && Math.abs(q.u - o.u) + Math.abs(q.v - o.v) < 0.55 && q.y > 0.15) Object.assign(q, { up: true, moved: true, vu: o.vu * (0.3 + rnd() * 0.5), vv: o.vv * (0.3 + rnd() * 0.5), vy: 0.6 + rnd() * 2, spin: (rnd() - 0.5) * 7, tumble: (rnd() - 0.5) * 8 }); };
  return things;
}
