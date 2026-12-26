// A stand-in for the auto once it may leave the road, for the test page and the check: gas, brake and a wheel, and walls stop it.
// The real one is drive/ride.js. Scooters are no wall to it: they fall.
import { HALF, clamp, hypot } from '../events/common.js';

export function createStandIn({ ground, bikes = [] }) {
  const me = { u: 0, v: 0, h: 0, speed: 0, s: 0, d: 0 }, near = (u, v) => bikes.some((b) => hypot(b.home[0] - u, b.home[1] - v) < 1.9);
  const free = (u, v, h) => [-0.75, 0, 0.75].every((x) => { const a = u + Math.cos(h) * x, b = v + Math.sin(h) * x; return ground.room(a, b) > HALF.wide - 0.05 || near(a, b); });
  return {
    me, touched: false, free,
    put(u, v, h, speed = 0) { Object.assign(me, { u, v, h, speed }); },
    // hand: { gas 0 to 1, brake, wheel -1 to 1, top }
    step(dt, hand, left = 1) {
      me.speed *= left;
      const top = hand.top ?? 11; me.speed = hand.brake ? Math.max(-3, me.speed - 10 * dt) : clamp(me.speed + (hand.gas ?? 1) * 5 * (1.1 - me.speed / top) * dt, -3, top);
      const v = me.speed, h = me.h + clamp(hand.wheel ?? 0, -1, 1) * Math.min(2.2, 6.5 / Math.max(2, Math.abs(v))) * Math.sign(v) * Math.min(1, Math.abs(v) / 2) * dt, u1 = me.u + Math.cos(h) * v * dt, v1 = me.v + Math.sin(h) * v * dt;
      this.touched = !free(u1, v1, h) && free(me.u, me.v, me.h);
      if (free(u1, v1, h) || !free(me.u, me.v, me.h)) Object.assign(me, { u: u1, v: v1, h }); else me.speed *= -0.25;
    },
  };
}
