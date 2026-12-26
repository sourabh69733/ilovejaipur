// The people of the footpath, and how they get away from you: a dive to the side, a jump up onto the shop's step, or, with no way
// left, straight up to hang from the awning while you go through below. Always in time. Only sums.
// Somebody: { u, v, y, h, role, pose, pace, limbs, sink, arms, body }, as events/folk.js draws them.
import { HALF, gapTo, seenFrom, hypot, shortest } from '../events/common.js';

const BODY = 0.24, LOOK = 1.05, LATE = 0.5, DIVE = 5.6; // half a person, how many seconds ahead they see you coming, the last moment to go up, and metres a second of a dive
const OVER = 2.05, SAFE = HALF.wide + BODY + 0.45; // feet above your roof, and how far from your middle line is safe
export const someone = (rnd, more) => ({ what: 'person', y: 0, pace: 0, pose: 'easy', state: 'calm', t: 0, seed: rnd(), body: BODY, limbs: null, sink: 0, arms: null, ...more, home: { u: more.u, v: more.v, h: more.h } });

const WHOLE = { dive: [-1.2, 0.25, -1.05, 0.5, 2.85, 0.15, 2.7, 0.2, 1.3, 0, 0, -0.5], lie: [-1.35, 0.15, -1.3, 0.3, 2.5, 1.2, 2.4, 1.3, 1.42, 0, 0.5, -0.4], hang: [0.95, 1.5, 0.7, 1.7, 2.95, 0.1, 2.95, 0.1, 0.08, 0, 0, 0.35], leap: [0.9, 1.3, -0.5, 0.9, 2.6, 0.3, 2.4, 0.5, 0.2, 0, 0, -0.1] };

// ledge: the shop's step behind them, { y, at(p): [u, v] }, or null. say(from, moment)
export function createPeople({ ground, rnd, calm, say }) {
  const seen = new WeakMap();
  // When you are here, in seconds, and how far they are off your line. null if you are not coming this way
  function threat(p, me) {
    const fast = Math.abs(me.speed), way = me.speed < 0 ? -1 : 1, [x0, y] = seenFrom(me, p.u, p.v), x = x0 * way, in_ = (x - HALF.long - BODY) / Math.max(fast, 0.1);
    if (x < -HALF.long - 0.25 || fast < 0.3) return null;
    const wide = SAFE - 0.12 + Math.max(0, x - 2) * 0.13; // you may still steer
    return in_ < LOOK && Math.abs(y) < wide ? { in: Math.max(0, in_), y } : null;
  }
  const open = (u, v, a, b) => { if (ground.room(a, b) < 0.3) return false; for (const t of [0.2, 0.4, 0.6, 0.8]) if (ground.room(u + (a - u) * t, v + (b - v) * t) < 0.1) return false; return true; };
  function flee(p, me, late, ledge) {
    const side = Math.sign(late.y) || (p.seed < 0.5 ? -1 : 1), ways = [];
    for (const way of [side, -side]) for (const more of [0.35, 0]) {
      const by = Math.max(0.5, SAFE - way * side * Math.abs(late.y) + more), u = p.u - Math.sin(me.h) * way * by, v = p.v + Math.cos(me.h) * way * by, takes = by / DIVE;
      if (takes * 0.8 < late.in + 0.04 && open(p.u, p.v, u, v)) { ways.push({ u, v, y: 0, takes, how: 'dive', rank: takes + (way === side ? 0 : 0.3) }); break; }
    }
    if (ledge) {
      const [u, v] = ledge.at(p), far = hypot(u - p.u, v - p.v), takes = Math.max(0.3, far / DIVE), [, y] = seenFrom(me, u, v);
      if (far < 2.8 && takes < late.in && Math.abs(y) > HALF.wide * 0.4) ways.push({ u, v, y: ledge.y, takes, how: 'leap', rank: takes - 0.25 });
    }
    ways.sort((a, b) => a.rank - b.rank);
    return ways[0] ?? null;
  }
  const go = (p, state) => { p.state = state; p.t = 0; };
  // Never in you, whatever happened: out by the shortest way there is
  function keepOut(p, me) {
    if (p.y > 1.82) return;
    const [x, y] = seenFrom(me, p.u, p.v), long = HALF.long + BODY + 0.02, wide = HALF.wide + BODY + 0.02;
    if (Math.abs(x) >= long || Math.abs(y) >= wide) return;
    const c = Math.cos(me.h), e = Math.sin(me.h), ways = [[wide - y, 0, 1], [wide + y, 0, -1], [long - x, 1, 0], [long + x, -1, 0]].sort((a, b) => a[0] - b[0]), to = ([by, i, j]) => [p.u + (c * i - e * j) * by, p.v + (e * i + c * j) * by];
    const best = ways.find((w) => ground.room(...to(w)) > 0.15) ?? ways.sort((a, b) => ground.room(...to(b)) - ground.room(...to(a)))[0]; [p.u, p.v] = to(best);
    if (p.state === 'calm' || p.state === 'fist' || p.state === 'back' || p.state === 'lie') go(p, 'up');
    if (p.state === 'fly') { go(p, 'up'); }
  }
  function step(p, me, dt, ledge) {
    moves(p, me, dt, ledge); keepOut(p, me);
    for (let k = 0; k < 4 && p.state !== 'calm' && p.state !== 'fly' && p.y < 0.2 && ground.room(p.u, p.v) < 0.16; k++) { const e = 0.12, x = ground.room(p.u + e, p.v) - ground.room(p.u - e, p.v), y = ground.room(p.u, p.v + e) - ground.room(p.u, p.v - e), l = hypot(x, y); if (l > 1e-4) { p.u += x / l * 0.12; p.v += y / l * 0.12; } } // not in a wall
  }
  function moves(p, me, dt, ledge) {
    p.t += dt; p.arms = null; p.limbs = null; p.sink = 0; p.pace = 0;
    const gap = gapTo(me, p.u, p.v) - BODY, danger = p.y < 0.35 || p.state === 'fly' ? threat(p, me) : null;
    if (p.cool && danger && p.state === 'calm') { if (danger.in < 0.4) { go(p, 'float'); say(p, 'footpath-uncle'); } } // he has seen worse
    else if (danger && !['fly', 'up', 'float'].includes(p.state)) {
      const way = flee(p, me, danger, ledge);
      if (way) { if (p.state === 'calm') say(p, 'footpath-dive'); go(p, 'fly'); Object.assign(p, { from: [p.u, p.v, p.y], to: way, h: Math.atan2(way.v - p.v, way.u - p.u) }); } else if (danger.in < LATE) { if (p.state === 'calm') say(p, 'footpath-hang'); go(p, 'up'); p.v0 = 0; }
    } else if (p.state === 'fly' && gap < 0.3 && p.y < 1.8 && danger && danger.in < 0.22 && Math.abs(danger.y) < HALF.wide + BODY + 0.1) { go(p, 'up'); } // you steered after them
    switch (p.state) {
      case 'calm': return;
      case 'fly': {
        const { from, to } = p, t = Math.min(1, p.t / to.takes);
        p.u = from[0] + (to.u - from[0]) * t; p.v = from[1] + (to.v - from[1]) * t; p.y = from[2] + (to.y - from[2]) * t + Math.sin(t * Math.PI) * (to.how === 'leap' ? 0.55 : 0.5);
        p.pose = 'easy'; p.limbs = WHOLE[to.how]; p.sink = to.how === 'dive' ? -0.3 * t : 0;
        if (t >= 1) { p.y = to.y; go(p, to.how === 'dive' ? 'lie' : 'fist'); }
        return;
      }
      case 'up': { // hangs there until you are through
        p.pose = 'easy'; p.limbs = WHOLE.hang; p.y = Math.min(OVER, p.y + 9 * dt);
        if (p.t > 0.5 && gap > 0.7) go(p, 'drop');
        return;
      }
      case 'float': { p.y = p.t < 0.5 || gap < 0.7 ? Math.min(OVER - 0.1, p.y + 7.5 * dt) : Math.max(0, p.y - 2.2 * dt); if (p.t > 0.5 && p.y <= 0) go(p, 'calm'); return; }
      case 'drop': p.y = Math.max(0, p.y - (3 + p.t * 9) * dt); p.limbs = WHOLE.hang; if (gap < 0.45 && p.y < 1.9) go(p, 'up'); else if (p.y <= 0) go(p, 'fist'); return;
      case 'lie': p.limbs = WHOLE.lie; p.sink = -0.78; if (p.t > 0.55 + p.seed * 0.4) go(p, 'fist'); return;
      case 'fist': { // looks after you and lets you know
        p.pose = 'easy'; p.h += shortest(Math.atan2(me.v - p.v, me.u - p.u) - p.h) * Math.min(1, dt * 7);
        const a = calm ? 0.2 : 1, s = Math.sin(p.t * 13 + p.seed * 6); p.arms = [0.35, 1.5, 2.2 + s * 0.35 * a, 0.95 - s * 0.5 * a];
        if (!seen.has(p) && p.t > 0.35) { seen.set(p, true); say(p, 'footpath-fist'); }
        if (p.t > 4 && gap > 9) go(p, 'back');
        break;
      }
      default: { // back to what is left of the stall, hands on the head
        const x = p.home.u - p.u, y = p.home.v - p.v, far = hypot(x, y);
        if (p.y > 0 && ground.room(p.u, p.v) > 0.2) p.y = Math.max(0, p.y - 3.5 * dt); // down from the step once he is over its edge
        if (far > 0.25 && p.t < 6) { const u = p.u + x / far * 1.2 * dt, v = p.v + y / far * 1.2 * dt; if (p.y > 0 || ground.room(u, v) > 0.22 || ground.room(u, v) > ground.room(p.u, p.v)) { p.pace = 1.2; p.u = u; p.v = v; } else p.t = 6; p.h += shortest(Math.atan2(y, x) - p.h) * Math.min(1, dt * 7); } else p.arms = [2.55, 2.1, 2.55, 2.1];
      }
    }
    // You creep up on somebody: a step back
    const near = gapTo(me, p.u, p.v) - BODY;
    if (near < 0.25 && p.y < 1.8) { const [, y] = seenFrom(me, p.u, p.v), way = Math.sign(y) || 1, by = Math.min(0.25 - near, (1.5 + Math.abs(me.speed)) * dt), u = p.u - Math.sin(me.h) * way * by, v = p.v + Math.cos(me.h) * way * by; if (ground.room(u, v) > 0.25) { p.u = u; p.v = v; } else go(p, 'up'); }
  }
  return { step };
}
