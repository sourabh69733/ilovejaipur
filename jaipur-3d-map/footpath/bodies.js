// How things fly, bounce, roll and come to rest on the footpath. Only sums. A body: u, v on the ground, y up (its middle), h round y,
// and tilt round a level line (axis). No body pushes another: with thirty oranges nobody can tell, and it stays cheap.
import { hypot, clamp } from '../events/common.js';
import { ROUND } from './stalls.js';

const DOWN = 9.8;
// How high its middle is when it lies on the ground as it is tilted now
export const low = (o) => (ROUND.has(o.look) ? o.half[1] : Math.abs(Math.cos(o.tilt)) * o.half[1] + Math.abs(Math.sin(o.tilt)) * Math.min(o.half[0], o.look === 'pole' ? 0.02 : 0.4));
// Off it goes: speeds in metres a second. It turns over in the direction it goes
export function throwIt(o, vu, vv, vy, turns = 0, spin = 0) {
  if (!o.up && Math.abs(Math.sin(o.tilt)) < 0.05 && !o.wing) o.axis = Math.atan2(vv, vu);
  Object.assign(o, { up: true, loose: true, vu, vv, vy, tumble: turns, spin });
}
export function move(o, dt, ground) {
  const { floats } = o, was = [o.u, o.v];
  o.vy -= (o.rises ? -1.6 : floats && o.vy < 1 ? 2.6 : DOWN) * dt; // light things go up like the rest and come down slowly
  if (o.rises) o.vy = Math.min(o.vy, 2.6);
  if (floats) { const k = Math.exp(-dt * floats); o.vu *= k; o.vv *= k; o.vy = Math.max(o.vy, -0.9 / Math.sqrt(floats)); if (o.vy < 0 && o.y > 0.3) o.tumble *= 1 - dt; }
  o.u += o.vu * dt; o.v += o.vv * dt; o.y += o.vy * dt; o.h += o.spin * dt; o.tilt += o.tumble * dt;
  const floor = low(o), v = hypot(o.vu, o.vv), rolls = ROUND.has(o.look) && !floats, down = o.y <= floor + 0.012;
  if (o.y < floor) { o.y = floor; if (o.vy < -1.1) { o.vy *= o.look === 'puri' ? -0.5 : o.half[1] > 0.3 ? -0.18 : -0.36; if (!rolls) o.tumble *= 0.6; } else o.vy = 0; }
  if (down) {
    const drag = (rolls ? 0.9 : o.wheels ? 1.1 : 6.5) * dt, k = v > drag ? 1 - drag / v : 0;
    o.vu *= k; o.vv *= k; o.spin *= Math.exp(-dt * (rolls ? 1.5 : 5));
    if (rolls) o.tumble = v / o.half[1]; else { const flat = Math.round(o.tilt / (Math.PI / 2)) * Math.PI / 2; o.tumble *= Math.exp(-dt * 6); o.tilt += (flat - o.tilt) * Math.min(1, dt * 9); }
  }
  // Walls, trunks and posts: back the way it came, a little slower
  if (v > 0.05 && o.y < 1.6) {
    const r = Math.min(0.24, Math.max(0.06, o.half[0]));
    if (ground.room(o.u, o.v) < r && ground.room(o.u, o.v) < ground.room(...was) + 1e-6) {
      const e = 0.12, nu = ground.room(o.u + e, o.v) - ground.room(o.u - e, o.v), nv = ground.room(o.u, o.v + e) - ground.room(o.u, o.v - e), l = hypot(nu, nv) || 1, into = (o.vu * nu + o.vv * nv) / l;
      [o.u, o.v] = was; if (into < 0) { o.vu -= nu / l * into * 1.35; o.vv -= nv / l * into * 1.35; } else { o.vu *= 0.5; o.vv *= 0.5; }
    }
  }
  if (down && hypot(o.vu, o.vv) < 0.07 && Math.abs(o.vy) < 0.3 && Math.abs(o.tumble) < 0.3) Object.assign(o, { up: false, vu: 0, vv: 0, vy: 0, spin: 0, tumble: 0 });
}
// Your auto drives into it: thrown ahead and to the side. How hard it was, 0 if it does not touch it
// A handful of things at once, up and out to both sides like a fountain, and as fast as you are, so that you see them over and beside
// your roof. road: on which side of you there is room, 1 right, -1 left: there go two of three
export function fountain(list, me, rnd, { up = [5, 7.6], out = [1.7, 4.3], ahead = [0.78, 0.97], road = 1, turns = 1 } = {}) {
  const c = Math.cos(me.h), e = Math.sin(me.h), n = list.length;
  list.forEach((o, k) => { const near = k % 3 === 2, t = n > 1 ? k / (n - 1) : 0.5, side = near ? -road : road, aside = side * (near ? 0.5 : 1) * (out[0] + (out[1] - out[0]) * ((k * 0.618) % 1)), go = me.speed * (ahead[0] + (ahead[1] - ahead[0]) * rnd()); throwIt(o, c * go - e * aside, e * go + c * aside, up[0] + (up[1] - up[0]) * ((t * 2.3 + rnd() * 0.3) % 1), (3 + rnd() * 6) * turns, (rnd() - 0.5) * 8); });
}
export function shove(o, me, rnd, HALF) {
  const x = o.u - me.u, y = o.v - me.v, c = Math.cos(me.h), e = Math.sin(me.h), on = x * c + y * e, off = y * c - x * e, r = Math.min(0.45, Math.max(o.half[0], o.half[2])) * 0.8;
  if (Math.abs(on) > HALF.long + r || Math.abs(off) > HALF.wide + r || o.y - low(o) > 1.75) return 0;
  const v = me.speed, fast = Math.abs(v), way = Math.sign(off) || (rnd() < 0.5 ? -1 : 1), heavy = o.heavy ?? 1;
  if (fast < 0.5) { if (o.loose && !o.heavy) { const by = HALF.wide + r - Math.abs(off); o.u -= e * by * way; o.v += c * by * way; } return 0; }
  if (o.up && hypot(o.vu, o.vv) > fast * 0.6 / heavy) return 0;
  const go = v * (0.8 + rnd() * 0.3) / heavy, aside = way * (0.22 + rnd() * 0.3) * fast / heavy; // up and to the side it is on, where you see it
  throwIt(o, c * go - e * aside, e * go + c * aside, o.wheels ? 0.6 : clamp((1.2 + fast * (0.22 + 0.25 * rnd())) / heavy, 0.4, 5.8), o.wheels ? 0 : (2 + rnd() * fast) / heavy, (rnd() - 0.5) * 9 / heavy);
  return fast;
}
