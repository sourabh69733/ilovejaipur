// A stand-in for the auto of drive/ride.js, for the test page and tools/3d-tiles/check-events.mjs: it goes along the route, brakes for
// boxes if it is careful, and stops dead when it touches one. The real one does all this in its own way.
import { HALF, shortest } from '../drive/route.js';
import { clamp, near, gapOf, mine, PASS } from './common.js';

// drop: metres along where the ride ends, counted on from 506
export function createStandIn({ route, stops = true, drop = 1003 }) {
  const FAR = { from: 506, pickup: 548, drop };
  const me = { s: FAR.from, d: 0, u: 0, v: 0, h: 0, speed: 0 };
  let along = FAR.from, waits = 0, got = !stops, done = false, against = 0, back = 0;
  const place = () => { const [u, v] = route.at(me.s, me.d); me.u = u; me.v = v; };
  const clear = (boxes) => boxes.every((b) => gapOf(mine(me), b) > 0);
  me.h = route.at(me.s)[2]; place();
  return {
    me, get done() { return done; }, get along() { return along; }, get waits() { return waits > 0; }, touched: false,
    // hand: { to: where across the road, fast, brake, careful }
    step(dt, hand, boxes) {
      this.touched = false;
      if (waits > 0) { waits -= dt; me.speed = 0; return; }
      const [a, b] = route.sides(me.s), d = near(me.d, clamp(hand.to, a, b), dt * Math.min(1.9, Math.abs(me.speed) * 0.45));
      let may = hand.brake ? 0 : hand.fast ? 10 : 8;
      for (let m = 0; m <= 20; m += 2) may = Math.min(may, Math.sqrt(4.4 / Math.max(Math.abs(route.bend(me.s + m)), 0.005) + 6 * m));
      const rest = (got ? FAR.drop : FAR.pickup) - along;
      if (stops) may = Math.min(may, Math.sqrt(5.4 * Math.max(0, rest)) + 0.12);
      if (hand.careful) for (const o of boxes) { // brakes for what is in its way
        const ahead = route.ahead(me.s, o.s), turn = o.h - route.at(o.s)[2], long = o.long * Math.abs(Math.cos(turn)) + o.wide * Math.abs(Math.sin(turn)), wide = o.wide * Math.abs(Math.cos(turn)) + o.long * Math.abs(Math.sin(turn));
        if (ahead < 0 || ahead > 40 || Math.abs(o.d - me.d) > wide + PASS) continue;
        const room = ahead - long - HALF.long - 1.1, pace = Math.max(0, o.speed ?? 0) * Math.cos(turn);
        may = Math.min(may, room < 0 ? Math.max(0, pace + room * 2) : Math.sqrt(pace * Math.abs(pace) + 8 * room));
      }
      if (against > 4) { against = 0; back = 0.9; }
      if (back > 0) { back -= dt; me.speed = -1.6; } // pressed against something for 4 s: back a little, as anybody would
      else me.speed = Math.max(0, me.speed + clamp(may - me.speed, -9 * dt, 2 * dt));
      const was = [me.s, me.d, me.u, me.v, me.h], go = me.speed * dt, free = clear(boxes);
      const h = route.at(me.s)[2] + Math.atan2((d - me.d) / dt, Math.max(me.speed, 3)) * 0.8;
      me.s = route.wrap(me.s + go / Math.max(0.4, 1 - route.bend(me.s) * me.d)); me.d = d; me.h += shortest(h - me.h) * Math.min(1, dt * 7); place();
      const before = { ...mine(me), u: was[2], v: was[3], h: was[4] }, into = () => { const now = mine(me); return boxes.some((o) => { const g = gapOf(now, o); return g <= 0 && g < gapOf(before, o); }); };
      if (into()) { // straight on beside it if that is free, else it stops dead
        const road = route.at(was[0])[2];
        me.d = was[1]; me.h = was[4] + shortest(road - was[4]) * Math.min(1, dt * 7); place();
        if (into()) me.h = was[4]; // without turning, as its tail may be what touches
        if (into()) { [me.s, me.d, me.u, me.v, me.h] = was; me.speed = 0; this.touched = free; }
      }
      against = Math.abs(me.speed) < 0.3 && !hand.careful && boxes.some((o) => gapOf(mine(me), o) < 0.15) ? against + dt : 0;
      along += route.ahead(was[0], me.s);
      if (stops && rest < 0.5 && me.speed < 0.7) { if (got) done = true; else { got = true; waits = 2.4; } }
    },
  };
}
