// The people of the footpath, and how they get away from you: a leap to the side, behind a tree, up onto the shop's step, or, with no
// way left, straight up, running in the air while you go through below. Always in time, each in his own way (poses.js), and within a
// second they are up or sitting and let you know what they think. Only sums.
// Somebody: { u, v, y, h, role, pose, pace, limbs, sink, arms, body }, as events/folk.js draws them.
import { HALF, gapTo, seenFrom, hypot, shortest } from '../events/common.js';
import { FLIGHT, LANDED, CALM, SEAT, RUN, fist, behind, blend, sinkOf } from './poses.js';

const BODY = 0.24, LATE = 0.5, LEAP = 6.4; // half a person, the last moment to go up, and metres a second of a leap
const OVER = 2.05, SAFE = HALF.wide + BODY + 0.45; // feet above your roof, and how far from your middle line is safe
const WAYS = ['tuck', 'bum', 'run', 'spin'];
// k: which one of the stall. Neighbours never get away in the same style
export const someone = (rnd, more, k = 0, first = 0) => { const seed = rnd(); return { what: 'person', y: 0, pace: 0, pose: 'easy', state: 'calm', t: 0, seed, quick: 0.66 + 0.42 * ((k * 0.618 + seed * 0.3) % 1), style: more.holds ? 'hold' : WAYS[(first + k) % WAYS.length], body: BODY, limbs: null, q: null, sink: 0, arms: null, ...more, home: { u: more.u, v: more.v, h: more.h } }; };

export function createPeople({ ground, calm, say }) {
  const told = new WeakSet(), lively = calm ? 0.35 : 1;
  // When you are here, in seconds, and how far they are off your line. null if you are not coming this way
  function threat(p, me, look) {
    const fast = Math.abs(me.speed), way = me.speed < 0 ? -1 : 1, [x0, y] = seenFrom(me, p.u, p.v), x = x0 * way, in_ = (x - HALF.long - BODY) / Math.max(fast, 0.1);
    if (x < -HALF.long - 0.25 || fast < 0.3) return null;
    const wide = SAFE - 0.12 + Math.max(0, x - 2) * 0.13; // you may still steer
    return in_ < look && Math.abs(y) < wide ? { in: Math.max(0, in_), y } : null;
  }
  const open = (u, v, a, b) => { if (ground.room(a, b) < 0.3) return false; for (const t of [0.2, 0.4, 0.6, 0.8]) if (ground.room(u + (a - u) * t, v + (b - v) * t) < 0.1) return false; return true; };
  function flee(p, me, late, s) {
    const side = Math.sign(late.y) || (p.seed < 0.5 ? -1 : 1), go = Math.sign(me.speed) || 1, c = Math.cos(me.h), e = Math.sin(me.h), ways = [], others = s.people.filter((o) => o !== p);
    const taken = (u, v) => others.some((o) => { const at = o.state === 'fly' ? o.to : o; return hypot(at.u - u, at.v - v) < 1.15; });
    for (const way of [side, -side]) {
      let found = null;
      for (const more of p.seed < 0.6 ? [1.7, 1.1, 0.5, 0] : [0.9, 0.4, 0]) for (const on of [(p.quick - 0.66) * 2.6, 0]) { // each a little further on than the next
        if (found) continue;
        const by = Math.max(0.5, SAFE - way * side * Math.abs(late.y) + more), u = p.u - e * way * by + c * on * go, v = p.v + c * way * by + e * on * go, takes = Math.max(0.36, hypot(by, on) / LEAP);
        if (takes * 0.8 < late.in + 0.04 && !taken(u, v) && open(p.u, p.v, u, v)) found = { u, v, y: 0, takes, how: 'side', rank: 0.4 + (way === side ? 0 : 0.3) };
      }
      if (found) ways.push(found);
    }
    if (s.ledge) {
      const [u, v] = s.ledge.at(p), far = hypot(u - p.u, v - p.v), takes = Math.max(0.36, far / LEAP), [, y] = seenFrom(me, u, v);
      if (far < 2.8 && takes < late.in && Math.abs(y) > HALF.wide * 0.4 && !taken(u, v)) ways.push({ u, v, y: s.ledge.y, takes, how: 'step', rank: 0.2 });
    }
    if (s.trunk && !others.some((o) => o.to?.how === 'tree' && o.state !== 'calm')) { // the tree between you and him
      const [a, b, r] = s.trunk, [, y] = seenFrom(me, a, b), way = Math.sign(y) || side, u = a - e * way * (r + 0.36), v = b + c * way * (r + 0.36), far = hypot(u - p.u, v - p.v), takes = Math.max(0.36, far / 7.5), mid = [(p.u + a) / 2 + (u - a) * 0.5 + c * go * 0.4, (p.v + b) / 2 + (v - b) * 0.5 + e * go * 0.4];
      if (far < 4.2 && Math.abs(y) > SAFE && takes < late.in && ground.room(u, v) > 0.25 && open(p.u, p.v, ...mid)) ways.push({ u, v, y: 0, takes, how: 'tree', rank: 0, mid });
    }
    return ways.sort((a, b) => a.rank - b.rank)[0] ?? null;
  }
  const go = (p, state) => { p.state = state; p.t = 0; };
  const set = (p, limbs, dt, air = false, fast = 20) => { p.q = p.q ? blend(p.q, limbs, 1 - Math.exp(-dt * fast)) : [...limbs]; p.limbs = p.q; p.sink = air ? p.sink * Math.exp(-dt * 12) : sinkOf(p.q); };
  // Never in you, whatever happened: out by the shortest way there is
  function keepOut(p, me) {
    if (p.y > 1.82) return;
    const [x, y] = seenFrom(me, p.u, p.v), long = HALF.long + BODY + 0.02, wide = HALF.wide + BODY + 0.02;
    if (Math.abs(x) >= long || Math.abs(y) >= wide) return;
    const c = Math.cos(me.h), e = Math.sin(me.h), ways = [[wide - y, 0, 1], [wide + y, 0, -1], [long - x, 1, 0], [long + x, -1, 0]].sort((a, b) => a[0] - b[0]), to = ([by, i, j]) => [p.u + (c * i - e * j) * by, p.v + (e * i + c * j) * by];
    const best = ways.find((w) => ground.room(...to(w)) > 0.15) ?? ways.sort((a, b) => ground.room(...to(b)) - ground.room(...to(a)))[0]; [p.u, p.v] = to(best);
    if (!['up', 'drop', 'float', 'lift'].includes(p.state)) go(p, 'up');
  }
  function step(p, me, dt, s) {
    moves(p, me, dt, s); keepOut(p, me);
    for (let k = 0; k < 4 && p.state !== 'calm' && p.state !== 'fly' && p.y < 0.2 && ground.room(p.u, p.v) < 0.16; k++) { const e = 0.12, x = ground.room(p.u + e, p.v) - ground.room(p.u - e, p.v), y = ground.room(p.u, p.v + e) - ground.room(p.u, p.v - e), l = hypot(x, y); if (l > 1e-4) { p.u += x / l * 0.12; p.v += y / l * 0.12; } } // not in a wall
  }
  function moves(p, me, dt, s) {
    p.t += dt; p.arms = null; p.limbs = null; p.pace = 0; p.clock = (p.clock ?? p.seed * 20) + dt;
    const gap = gapTo(me, p.u, p.v) - BODY, danger = p.y < 0.35 || p.state === 'fly' ? threat(p, me, p.state === 'calm' ? p.quick : 1.05) : null, n = p.seed * 6, a = lively;
    if (p.cool && danger && p.state === 'calm') { if (danger.in < 0.4) { go(p, 'float'); say(p, 'footpath-uncle'); } } // he has seen worse
    else if (p.lifts && danger && p.state === 'calm') { if (danger.in < 0.6) { go(p, 'lift'); say(p, 'footpath-balloons'); } }
    else if (danger && !['fly', 'up', 'float', 'lift'].includes(p.state)) {
      const way = flee(p, me, danger, s);
      if (way) { if (p.state === 'calm') say(p, 'footpath-dive'); go(p, 'fly'); const h = Math.atan2(way.v - p.v, way.u - p.u); Object.assign(p, { from: [p.u, p.v, p.y], to: way, h: p.style === 'bum' && way.how === 'side' ? h + Math.PI : h, way: h }); } else if (danger.in < LATE) { if (p.state === 'calm') say(p, 'footpath-hang'); go(p, 'up'); }
    } else if (p.state === 'fly' && gap < 0.3 && p.y < 1.8 && danger && danger.in < 0.22 && Math.abs(danger.y) < HALF.wide + BODY + 0.1) { go(p, 'up'); } // you steered after them
    const style = p.to?.how === 'step' && p.style === 'bum' ? 'tuck' : p.style;
    switch (p.state) {
      case 'calm': if (p.rest) { set(p, CALM[p.rest](p.clock, a, p.seed), dt); if (p.rest === 'stool') p.sink = SEAT; } return;
      case 'fly': {
        const { from, to } = p, t = Math.min(1, p.t / to.takes), m = to.mid, at = (i, b) => (m ? (1 - t) ** 2 * from[i] + 2 * t * (1 - t) * m[i] + t * t * b : from[i] + (b - from[i]) * t);
        p.u = at(0, to.u); p.v = at(1, to.v); p.y = from[2] + (to.y - from[2]) * t + Math.sin(t * Math.PI) * (0.5 + p.seed * 0.35);
        if (style === 'spin') p.h += 15 * dt * a;
        set(p, FLIGHT[style](p.t, a, n), dt, true, 30);
        if (t >= 1) { p.y = to.y; go(p, to.how === 'tree' ? 'tree' : 'land'); }
        return;
      }
      case 'land': { // half a second in which they find their feet
        const slow = Math.max(0, 1 - p.t / 0.6);
        if (style === 'run' && p.y === 0 && p.to.how === 'side') { const u = p.u + Math.cos(p.way) * 3 * slow * dt, v = p.v + Math.sin(p.way) * 3 * slow * dt; if (ground.room(u, v) > 0.3) { p.u = u; p.v = v; } }
        if (style === 'spin') p.h += 9 * slow * dt * a;
        set(p, LANDED[style](p.t, a, n), dt);
        if (p.t > 0.48) go(p, 'fist');
        break;
      }
      case 'tree': {
        const [u, v] = s.trunk; p.h += shortest(Math.atan2(v - p.v, u - p.u) - p.h) * Math.min(1, dt * 12); set(p, behind(p.t, a, n), dt);
        if (p.t > 0.6) tell(p);
        if (p.t > 2.4) go(p, 'fist');
        break;
      }
      case 'up': { // runs in the air until you are through
        p.pose = 'easy'; set(p, FLIGHT.up(p.t, a, n), dt, true); p.y = Math.min(OVER, p.y + 9 * dt);
        if (p.t > 0.5 && gap > 0.7) go(p, 'drop');
        return;
      }
      case 'lift': { // his balloons carry him over you, and down again behind you
        set(p, FLIGHT.lift(p.t, a, n), dt, true, 14); p.y = p.t < 0.9 || gap < 1.2 ? Math.min(2.7, p.y + 6 * dt) : Math.max(0, p.y - 1.5 * dt);
        if (p.y < 1.9 && p.t > 0.9 && gap < 0.45) p.t = 0; else if (p.t > 0.9 && p.y <= 0) go(p, 'fist');
        return;
      }
      case 'float': { p.y = p.t < 0.5 || gap < 0.7 ? Math.min(OVER - 0.1, p.y + 7.5 * dt) : Math.max(0, p.y - 2.2 * dt); set(p, CALM.stool(p.clock, a, p.seed), dt); p.sink = SEAT; if (p.t > 0.5 && p.y <= 0) go(p, 'calm'); return; }
      case 'drop': p.y = Math.max(0, p.y - (3 + p.t * 9) * dt); set(p, FLIGHT.up(p.t, a, n), dt, true); if (gap < 0.45 && p.y < 1.9) go(p, 'up'); else if (p.y <= 0) go(p, 'fist'); return;
      case 'fist': { // looks after you and lets you know
        p.h += shortest(Math.atan2(me.v - p.v, me.u - p.u) - p.h) * Math.min(1, dt * 9); set(p, fist(style, p.t, a, n), dt, false, 16);
        if (p.t > 0.15) tell(p);
        if (p.chases && p.t > 0.7 && !p.chased && p.y === 0 && p.chases.loose) { p.chased = true; go(p, 'chase'); } else if (p.t > 4 && gap > 9) go(p, 'back');
        break;
      }
      case 'chase': { // his cart goes without him
        const o = p.chases, x = o.u - p.u, y = o.v - p.v, far = hypot(x, y), u = p.u + x / far * 4 * dt, v = p.v + y / far * 4 * dt;
        set(p, RUN(p.t), dt); p.h += shortest(Math.atan2(y, x) - p.h) * Math.min(1, dt * 10);
        if (far > 1.3 && p.t < 6 && ground.room(u, v) > 0.3 && gapTo(me, u, v) > 1) { p.u = u; p.v = v; } else go(p, 'fist');
        break;
      }
      default: { // back to what is left of the stall, hands on the head
        const x = p.home.u - p.u, y = p.home.v - p.v, far = hypot(x, y); p.pose = 'easy'; p.q = null; p.sink = 0;
        if (p.y > 0 && ground.room(p.u, p.v) > 0.2) p.y = Math.max(0, p.y - 3.5 * dt); // down from the step once he is over its edge
        if (far > 0.25 && p.t < 6) { const u = p.u + x / far * 1.2 * dt, v = p.v + y / far * 1.2 * dt; if (p.y > 0 || ground.room(u, v) > 0.22 || ground.room(u, v) > ground.room(p.u, p.v)) { p.pace = 1.2; p.u = u; p.v = v; } else p.t = 6; p.h += shortest(Math.atan2(y, x) - p.h) * Math.min(1, dt * 7); } else p.arms = p.holds ? [2.55, 2.1, 0.75, 1.05] : [2.55, 2.1, 2.55, 2.1];
      }
    }
    // You creep up on somebody: a step back
    const near = gapTo(me, p.u, p.v) - BODY;
    if (near < 0.25 && p.y < 1.8) { const [, y] = seenFrom(me, p.u, p.v), way = Math.sign(y) || 1, by = Math.min(0.25 - near, (1.5 + Math.abs(me.speed)) * dt), u = p.u - Math.sin(me.h) * way * by, v = p.v + Math.cos(me.h) * way * by; if (ground.room(u, v) > 0.25) { p.u = u; p.v = v; } else go(p, 'up'); }
  }
  function tell(p) { if (!told.has(p)) { told.add(p); say(p, 'footpath-fist'); } }
  return { step };
}
