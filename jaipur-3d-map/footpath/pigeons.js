// The pigeons of a square. They walk about and peck at the grain. When you come, all of them are up at once, the nearest first, round over
// the roofs, and down again to their grain when you are far off. You never get one. Only sums.
import { hypot, seenFrom, gapTo, shortest } from '../events/common.js';

const SIZE = 0.28; // half a pigeon, with a little room
export function createPigeons({ ground, rnd, calm }) {
  const any = (a, b) => a + rnd() * (b - a);
  return {
    // s: the stall that is a flock. Says whether they went up in this step
    step(s, me, dt) {
      const list = s.birds, fast = Math.abs(me.speed), far = hypot(s.u - me.u, s.v - me.v);
      let went = false;
      if (!s.hit) {
        const way = me.speed < 0 ? -1 : 1;
        for (const o of list) { const [x, y] = seenFrom(me, o.u, o.v), on = x * way - 1.3, soon = fast > 0.5 && on > -2.6 && Math.abs(y) < 2.3 + Math.max(0, on) * 0.12 && on / fast < 0.56; if (soon || gapTo(me, o.u, o.v) < 0.9) { went = true; break; } }
        if (went) { s.hit = true; s.t = 0; s.home = false; for (const o of list) { o.sky = -(Math.min(0.32, Math.max(0, gapTo(me, o.u, o.v) - 1) * 0.04) + rnd() * 0.05); o.turnsBy = any(0, 6.28); o.high = any(6.5, 11); o.wide = any(4, 8); o.round = any(0.8, 1.15); } }
      } else s.t += dt;
      let down = 0;
      for (const o of list) {
        if (o.sky === undefined) this.walk(o, s, dt);
        else {
          const was = o.sky; o.sky += dt;
          if (o.sky < 0) { if (gapTo(me, o.u, o.v) < 0.7) o.sky = 0; else { o.tilt *= 0.8; continue; } }
          if (was <= 0) { // off: away from you, up, and a little with you, so that you drive in the middle of them
            const [, y] = seenFrom(me, o.u, o.v), side = (Math.sign(y) || 1) * any(1.6, 5), c = Math.cos(me.h), e = Math.sin(me.h), go = me.speed * any(0.2, 0.85);
            Object.assign(o, { vu: c * go - e * side, vv: e * go + c * side, vy: any(4.6, 7.4), flap: 1 });
          }
          if (o.sky > 0.55) {
            const back = s.home, a = o.turnsBy + s.t * o.round * (calm ? 0.6 : 1), u = back ? o.home[0] : s.u + Math.cos(a) * o.wide, v = back ? o.home[1] : s.v + Math.sin(a) * o.wide, y = back ? (hypot(u - o.u, v - o.v) > 2 ? 2.4 : 0) : o.high, k = Math.min(1, dt * 2.4), top = back ? 5.5 : 9;
            let du = (u - o.u) * 1.6, dv = (v - o.v) * 1.6; const l = hypot(du, dv); if (l > top) { du *= top / l; dv *= top / l; }
            o.vu += (du - o.vu) * k; o.vv += (dv - o.vv) * k; o.vy += (Math.max(-2.6, Math.min(5, (y - o.y) * 1.8)) - o.vy) * k * 1.4;
          }
          o.u += o.vu * dt; o.v += o.vv * dt; o.y += o.vy * dt;
          const v = hypot(o.vu, o.vv); if (v > 0.4) o.h += shortest(Math.atan2(o.vv, o.vu) - o.h) * Math.min(1, dt * 9);
          o.axis = o.h; o.tilt = -Math.min(0.85, Math.max(-0.4, Math.atan2(o.vy, Math.max(2, v))));
          if (s.home && o.y < 0.16 && hypot(o.u - o.home[0], o.v - o.home[1]) < 0.7) { o.y = o.half[1] + 0.03; o.flap = 0; o.tilt = 0; o.sky = undefined; o.wait = any(0.2, 1); }
        }
        if (o.sky === undefined) down++; else if (o.y < 0.12) { o.y = 0.12; o.vy = Math.max(0, o.vy); }
        this.clear(o, me);
      }
      if (s.hit && !s.home && s.t > 9 && far > 26) s.home = true;
      if (s.hit && down === list.length) { s.hit = false; s.home = false; }
      return went;
    },
    // A step or two, a look round, and three pecks. The head goes as pigeons' heads do
    walk(o, s, dt) {
      o.wait = (o.wait ?? any(0, 2)) - dt; o.pick = (o.pick ?? any(0, 6)) + dt; o.axis = o.h;
      if (o.wait <= 0) { o.wait = any(0.7, 2.4); o.goes = rnd() < 0.55; const back = Math.atan2(o.home[1] - o.v, o.home[0] - o.u); o.to = hypot(o.u - o.home[0], o.v - o.home[1]) > 0.7 ? back : any(-3.1, 3.1); }
      if (o.goes) { o.h += shortest(o.to - o.h) * Math.min(1, dt * 6); const u = o.u + Math.cos(o.h) * 0.42 * dt, v = o.v + Math.sin(o.h) * 0.42 * dt; if (ground.room(u, v) > 0.3) { o.u = u; o.v = v; } o.tilt = Math.sin(o.pick * 15) * 0.07; } else o.tilt = Math.max(0, Math.sin(o.pick * 7)) * 0.75;
    },
    clear(o, me) { // whatever you do
      if (o.y > 1.95) return;
      const [x, y] = seenFrom(me, o.u, o.v), in_ = 0.7 + SIZE - Math.abs(y);
      if (in_ <= 0 || Math.abs(x) > 1.32 + SIZE) return;
      const way = Math.sign(y) || 1; o.u -= Math.sin(me.h) * way * in_; o.v += Math.cos(me.h) * way * in_; if (o.sky !== undefined) o.vy = Math.max(o.vy ?? 0, 6);
    },
  };
}
