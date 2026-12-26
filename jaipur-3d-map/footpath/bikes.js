// The parked scooters that go down like dominoes. Only sums. Each: { u, v, h: where its nose points, tilt: how far it has gone over,
// way: 1 to its right, -1 to its left }. Its neighbour goes when it leans on it.
import { HALF, seenFrom } from '../events/common.js';

const TALL = 0.95, REACH = 1.25, FLAT = 1.42, LEAN = 1.12, COST = [200, 50]; // rupees for the first and for each one after it; how high the handlebar is, how near a neighbour is, and how far over they end: on the ground, or on the next one

export function createBikes({ list, rnd = Math.random, calm = false }) {
  const bikes = list.map((b, k) => ({ ...b, k, home: [b.u, b.v], tilt: 0, rate: 0, way: 0, down: false, rests: FLAT, row: 0 }));
  let said = [], heard = [], costs = [], moving = [], left = 1, bill = 0, row = 0, clock = 0;
  const next = (b, way) => { const x = -Math.sin(b.h) * way, y = Math.cos(b.h) * way; let best = null, least = REACH; for (const o of bikes) { if (o === b) continue; const du = o.u - b.u, dv = o.v - b.v, on = du * x + dv * y; if (on > 0.3 && on < least && Math.abs(du * y - dv * x) < 0.7) { least = on; best = o; } } return best && { o: best, far: least }; };
  function topple(b, way, rate) {
    if (b.way) return;
    const n = next(b, way);
    b.way = way; b.rate = rate; b.next = n && !n.o.way ? n : null; b.rests = n ? Math.min(FLAT, LEAN + rnd() * 0.12) : FLAT; b.at = clock;
    moving.push(b); row++; const cost = COST[row > 1 ? 1 : 0]; bill += cost; costs.push({ name: 'scooter', kind: 'scooter', cost, u: b.u, v: b.v });
    if (row === 1) { said.push({ from: b, moment: 'footpath-scooter' }); } else if (row === 4) said.push({ from: b, moment: 'footpath-dominoes' });
    heard.push({ name: 'steel', u: b.u, v: b.v, loud: Math.max(0.35, 0.9 - row * 0.06) });
  }
  return {
    bikes, get moving() { return moving; }, get left() { return left; }, get bill() { return bill; }, get said() { return said; }, get heard() { return heard; }, get costs() { return costs; },
    reset() { for (const b of bikes) { [b.u, b.v] = b.home; Object.assign(b, { tilt: 0, rate: 0, way: 0, down: false }); } moving = []; bill = 0; row = 0; left = 1; said = []; heard = []; costs = []; },
    step(dt, me) {
      said = []; heard = []; costs = []; left = 1; clock += dt; moving = moving.filter((b) => !b.down);
      const fast = Math.abs(me.speed), c = Math.cos(me.h), e = Math.sin(me.h);
      for (const b of bikes) {
        if (Math.abs(b.u - me.u) + Math.abs(b.v - me.v) > 5) continue;
        const [x, y] = seenFrom(me, b.u, b.v), turn = b.h - me.h, long = 0.8 * Math.abs(Math.cos(turn)) + 0.25 * Math.abs(Math.sin(turn)), wide = 0.8 * Math.abs(Math.sin(turn)) + 0.25 * Math.abs(Math.cos(turn)), in_ = HALF.wide + wide - Math.abs(y);
        if (Math.abs(x) > HALF.long + long || in_ < 0 || fast < 0.3) continue;
        const go = Math.sign(me.speed), side = -Math.sin(b.h) * c * go + Math.cos(b.h) * e * go; // which of its sides you push it to
        if (!b.way) { topple(b, (Math.abs(side) > 0.25 ? Math.sign(side) : Math.sign(y) || 1), 1.5 + fast * 0.35); left *= 0.93; }
        // and out from under your wheels, to the side it is on
        const by = Math.min(in_, (1.5 + fast * 0.5) * dt) * (Math.sign(y) || 1); b.u -= e * by; b.v += c * by; if (!moving.includes(b)) moving.push(b);
      }
      for (const b of moving) {
        if (!b.way || b.tilt >= b.rests) { b.down = b.tilt >= b.rests; continue; }
        b.rate += (2.2 + 9 * Math.sin(b.tilt)) * dt * (calm ? 0.6 : 1); b.tilt = Math.min(b.rests, b.tilt + b.rate * dt);
        if (b.next && Math.sin(b.tilt) * TALL > b.next.far - 0.42) { topple(b.next.o, Math.cos(b.next.o.h - b.h) > 0 ? b.way : -b.way, 1 + b.rate * 0.3); b.next = null; }
      }
      if (row && !moving.some((b) => !b.down)) row = 0;
    },
  };
}
