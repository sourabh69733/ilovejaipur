// What all events share: places on the road, how somebody steps out of your way, and boxes. Only sums, so that Node can test it.
// Places are s, metres along the route, and d, metres to its right, as in drive/ride.js. turn is measured from the road.
import { HALF, CLEAR, shortest } from '../drive/route.js';

export { HALF, shortest };
export const EDGE = HALF.wide + CLEAR; // from what route.sides() says to the edge of the asphalt
export const PASS = HALF.wide + 0.12; // the least you need on each side of your middle
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), hypot = Math.hypot;
export const near = (now, to, step) => now + clamp(to - now, -step, step);

export function put(route, a) {
  a.s = route.wrap(a.s);
  const [u, v, h] = route.at(a.s, a.d);
  a.u = u; a.v = v; a.h = h + a.turn;
  return a;
}
// A point as you see it: metres ahead of your middle, and to your right
export const seenFrom = (me, u, v) => { const x = u - me.u, y = v - me.v, c = Math.cos(me.h), e = Math.sin(me.h); return [x * c + y * e, y * c - x * e]; };
// Metres from a point to the side of your auto, 0 inside it
export const gapTo = (me, u, v) => { const [x, y] = seenFrom(me, u, v); return hypot(Math.max(0, Math.abs(x) - HALF.long), Math.max(0, Math.abs(y) - HALF.wide)); };

// Two boxes with u, v, h, long, wide: the widest gap along any of their sides, below 0 if they touch
export function gapOf(a, b) {
  const du = b.u - a.u, dv = b.v - a.v;
  if (Math.abs(du) + Math.abs(dv) > 12) return 9; // far apart: not worked out
  let most = -Infinity;
  for (const h of [a.h, a.h + Math.PI / 2, b.h, b.h + Math.PI / 2]) {
    const x = Math.cos(h), y = Math.sin(h), size = (o) => o.long * Math.abs(Math.cos(o.h) * x + Math.sin(o.h) * y) + o.wide * Math.abs(Math.cos(o.h) * y - Math.sin(o.h) * x);
    most = Math.max(most, Math.abs(du * x + dv * y) - size(a) - size(b));
  }
  return most;
}
export const mine = (me) => ({ u: me.u, v: me.v, h: me.h, long: HALF.long, wide: HALF.wide });

// Moves something and takes it back if it would come into you. room: metres it keeps. Says whether it moved
export function careful(w, a, change, room = 0.12) {
  const { s, d, turn, u, v, h } = a, me = mine(w.me), was = gapOf(me, a);
  change(a); put(w.route, a);
  const now = gapOf(me, a);
  if (now >= room || now >= was - 1e-6) return true;
  Object.assign(a, { s, d, turn, u, v, h });
  return false;
}

/* ---------- people ---------- */
const FAR = 3.7, SOON = 1.35, APART = HALF.wide + 0.5; // metres a second they jump, how many seconds before, and how far from your middle is safe
export const person = (w, role, s, d, turn = 0, more = {}) => put(w.route, { what: 'person', role, s, d, turn, y: 0, long: 0.3, wide: 0.3, body: 0.2, pace: 0, pose: 'easy', fled: 0, seed: w.rnd(), ...more });
// Out of your way, in time, to the side they are on already. You cannot leave the road, so there is always room. Says whether they are at it
export function dodge(w, p, dt) {
  const { me, route } = w, fast = Math.abs(me.speed), x = seenFrom(me, p.u, p.v)[0] * (me.speed < 0 ? -1 : 1), soon = (x - HALF.long) / Math.max(fast, 0.1);
  p.fled = Math.max(0, p.fled - dt);
  if (fast < 0.1 || x < -HALF.long - 0.4 || (soon > SOON && (x > HALF.long + 0.9 || fast < 0.3))) return false;
  const y = p.d - me.d - Math.sin(shortest(me.h - route.at(me.s)[2])) * me.speed * clamp(soon, 0, 0.4);
  if (Math.abs(y) > APART + 0.35) return false;
  const [a, b] = route.sides(p.s), way = p.fled && p.way ? p.way : Math.sign(y) || 1; // once on their way they do not turn round
  p.d = clamp(p.d + way * FAR * dt, a - EDGE - 1.6, b + EDGE + 0.6); p.pace = FAR; p.fled = 0.7; p.way = way;
  put(route, p);
  return true;
}
// You stand, and this is not far ahead of you: maybe it holds up the whole queue, so it makes room
export const stuck = (w, s, after = 3) => { const ahead = w.route.ahead(w.me.s, s); return w.stood > after && ahead > -2 && ahead < 85; };
// Off the road, to the side they are on
export function clearOff(w, p, side, dt) {
  const [a, b] = w.route.sides(p.s);
  across(w, p, side < 0 ? a - EDGE - 0.75 : b + EDGE + 0.45, 1.6, dt);
}
// To a place across the road, but not into you
export function across(w, p, d, speed, dt) {
  const was = p.d;
  p.d = near(p.d, d, speed * dt);
  if (gapTo(w.me, ...w.route.at(p.s, p.d)) < 0.5 && Math.abs(p.d - w.me.d) < Math.abs(was - w.me.d)) p.d = was;
  p.pace = p.d === was ? 0 : speed; put(w.route, p);
}
// And out of the way of the traffic (w.others), which comes slowly: to the side they are on already
export function letBy(w, p, dt) {
  for (const o of w.others) {
    const on = w.route.ahead(o.s, p.s), y = p.d - o.d;
    if (on < -o.long - 0.5 || on > o.long + 1.7 || Math.abs(y) > o.wide + 0.42) continue;
    const [a, b] = w.route.sides(p.s), was = p.d; p.d = clamp(p.d + (Math.sign(y) || 1) * 2.4 * dt, a - EDGE - 1.6, b + EDGE + 0.6);
    if (gapTo(w.me, ...w.route.at(p.s, p.d)) < 0.45) p.d = was; else put(w.route, p);
  }
}
// Walks to a place, not through you. Says how far it still is
export function walk(w, p, s, d, speed, dt, face = null) {
  const x = w.route.ahead(p.s, s), y = d - p.d, far = hypot(x, y), go = Math.min(far, speed * dt), was = [p.s, p.d], gap = gapTo(w.me, p.u, p.v);
  p.pace = far > 0.04 ? speed : 0;
  if (far > 0.004) {
    for (const [i, j] of [[1, 1], [1, 0], [0, 1], [0, 0]]) { // straight there, or only along the road or across it, or a step back from you
      p.s = was[0] + x / far * go * i; p.d = was[1] + y / far * go * j; put(w.route, p);
      const now = gapTo(w.me, p.u, p.v);
      if (i + j === 0) { p.pace = 0; if (gap < 0.45) { const [a, b] = w.route.sides(p.s); p.d = clamp(p.d + (Math.sign(p.d - w.me.d) || 1) * 0.8 * dt, a - EDGE - 1.6, b + EDGE + 0.6); put(w.route, p); } } else if (now >= 0.45 || now >= gap - 1e-9) break;
    }
  }
  const to = face ?? (far > 0.15 ? Math.atan2(y, x) : p.turn);
  p.turn += shortest(to - p.turn) * Math.min(1, dt * 8);
  put(w.route, p);
  return far;
}
// kind: what the ride and the lines call it. soft: alive, or somebody on it. You stop at it, it is never knocked over
export const boxOf = (a, kind, soft, more = {}) => ({ u: a.u, v: a.v, h: a.h, long: a.long, wide: a.wide, s: a.s, d: a.d, speed: a.speed ?? 0, kind, soft, wait: false, ...more });
