// Who stands where in the fight, and how they move. Only sums: how it looks is in draw.js. Places are u and v as on the road,
// h is where somebody looks, y how high something is. What happens comes from bout.js.
import { HALF, shortest } from '../drive/route.js';
import { FLY, SLAP, FREEZE } from './bout.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, hypot = Math.hypot;
const APART = 0.95, ROWS = [2.75, 3.5, 4.25, 5, 5.75]; // metres from the middle: the two of you, and the rows of the crowd. The last three only where there is no room in the others
const slapped = (bout) => bout.state === 'end' && bout.closing.how === 'slap', frozen = (bout) => slapped(bout) && bout.time >= SLAP && bout.time < SLAP + FREEZE; // the chappal on your cheek, and nobody moves
export const FRONT = 3; // so many of the crowd are drawn in full on a phone too

const reach = (b, x, y) => b.long * Math.abs(Math.cos(b.h) * x + Math.sin(b.h) * y) + b.wide * Math.abs(Math.cos(b.h) * y - Math.sin(b.h) * x); // of a box, along a direction
const inside = (b, u, v, more) => { const x = u - b.u, y = v - b.v, c = Math.cos(b.h), s = Math.sin(b.h); return Math.abs(x * c + y * s) < b.long + more && Math.abs(y * c - x * s) < b.wide + more; };

// free(u, v): whether somebody can stand there. people: how many come to watch
export function createScene({ rnd = Math.random, calm = false, people = 14, free = () => true } = {}) {
  let actors = [], flies = [], stage = null, them = null, you = null, mine = null, last = '', clock = 0;

  const actor = (role, u, v, h, more = {}) => { const a = { role, u, v, h, y: 0, pace: 0, seed: rnd(), goal: [u, v], face: h, wait: 0, fast: 1.6, ...more }; actors.push(a); return a; };
  // Towards their goal, and then they look where they should
  function walk(a, dt) {
    a.wait -= dt;
    const x = a.goal[0] - a.u, y = a.goal[1] - a.v, far = hypot(x, y), go = a.wait > 0 ? 0 : Math.min(far, a.fast * dt);
    a.pace = go > 1e-4 && far > 0.05 ? a.fast : 0;
    if (go) { a.u += x / far * go; a.v += y / far * go; }
    a.h += shortest((far > 0.3 && !a.back ? Math.atan2(y, x) : a.face) - a.h) * Math.min(1, dt * 9);
    return far;
  }
  const point = (along, aside) => [stage.u + stage.a[0] * along + stage.r[0] * aside, stage.v + stage.a[1] * along + stage.r[1] * aside];

  // Where the crowd can stand: rings round the middle, the nearest to it first
  function places() {
    const spots = [];
    ROWS.forEach((far, row) => { for (let k = -7; k <= 7; k++) { const t = (k + row / 2) * 0.62 / far; if (Math.abs(t) > 1.75) continue; const p = point(Math.cos(t) * far, Math.sin(t) * far); if (free(...p) && !stage.boxes.some((b) => inside(b, ...p, 0.3))) spots.push({ p, t, row, rank: Math.abs(t) + [0, 0.34, 3, 4, 5][row] }); } });
    return spots;
  }
  function start(at, me, who) {
    actors = []; flies = []; last = ''; clock = 0;
    mine = { u: me.u, v: me.v, h: me.h, long: HALF.long, wide: HALF.wide };
    const other = { long: 1.9, wide: 0.85, h: me.h, ...at }, d = hypot(other.u - me.u, other.v - me.v), a = d > 0.1 ? [(other.u - me.u) / d, (other.v - me.v) / d] : [Math.cos(me.h), Math.sin(me.h)];
    // Beside the two vehicles, on the side with more room. The same on both: your right, where the middle of the road is
    const mid = [(other.u + me.u) / 2, (other.v + me.v) / 2], right = Math.cos(me.h) * a[0] + Math.sin(me.h) * a[1] >= 0 ? 1 : -1, off = Math.max(reach(mine, -a[1], a[0]), reach(other, -a[1], a[0])) + 0.95;
    const lay = (side) => {
      stage = { a, r: [-a[1] * side, a[0] * side], u: mid[0] - a[1] * side * off, v: mid[1] + a[0] * side * off, boxes: [mine, other] };
      return [[-3.5, 0.9], [-1, 0], [1, 0]].filter(([x, y]) => free(...point(x, y))).length * 4 + Math.min(people, places().length);
    };
    const one = lay(right); if (lay(-right) <= one + 2) lay(right);
    const h = Math.atan2(a[1], a[0]), door = (box, k) => { const [x, y] = [stage.r[0], stage.r[1]], far = reach(box, x, y) + 0.3; return [box.u + x * far + a[0] * k, box.v + y * far + a[1] * k]; };
    you = actor('you', ...door(mine, 0.2), h, { goal: point(-APART, 0), fast: 2 });
    them = actor('them', ...door(other, -0.2), h + Math.PI, { goal: point(APART, 0), fast: 1.9, who, chappal: true, face: h + Math.PI });
    // The crowd: half a ring behind them, the middle first. A place in a vehicle or a wall is left out
    places().sort((p, q) => p.rank - q.rank).slice(0, people).forEach(({ p, t, row }, k) => {
      const role = { 1: 'film', 2: 'uncle', 4: 'uncle', 7: 'aunt' }[k] ?? (k > 9 && k % 5 === 0 ? 'film' : k % 4 === 3 ? 'aunt' : 'other'), out = 3.4 + rnd() * 2.4, to = [Math.cos(t), Math.sin(t)], from = point(to[0] * (ROWS[row] + out), to[1] * (ROWS[row] + out) + (rnd() - 0.5)), wide = [(rnd() - 0.5) * 0.16, (rnd() - 0.5) * 0.16];
      const goal = [p[0] + wide[0], p[1] + wide[1]], begin = calm ? goal : from;
      actor(role, ...begin, 0, { goal, row, t, near: k < FRONT, fast: 3.1 + rnd() * 1.1, wait: 0.05 + rnd() * 0.5, face: Math.atan2(stage.v - p[1], stage.u - p[0]) });
    });
  }

  // Something in the air: from a place to a place in so many seconds, with a bow in between
  const fly = (what, from, to, seconds, high = 0.3, more = {}) => flies.push({ what, from, to, seconds, high, age: 0, spin: rnd() * 6, u: from[0], v: from[1], y: from[2], seed: rnd(), ...more });
  const head = (a) => [a.u, a.v, 1.55];
  function notes(from, to, n) { for (let k = 0; k < n; k++) fly('note', [from[0] + (rnd() - 0.5) * 0.3, from[1] + (rnd() - 0.5) * 0.3, from[2]], [to[0] + (rnd() - 0.5) * 1.1, to[1] + (rnd() - 0.5) * 1.1, 0.03], 0.9 + rnd() * 0.6, 0.8, { wait: k * 0.06, stays: 9 }); }

  const beside = (far) => [you.u + stage.a[0] * 0.25 + stage.r[0] * far, you.v + stage.a[1] * 0.25 + stage.r[1] * far]; // next to you as the camera sees it, so that neither hides the other
  // Once, when something new begins
  function enter(bout) {
    const { state, answered, closing } = bout;
    if (state === 'ask') { them.goal = point(APART, 0); them.back = you.back = false; }
    if (state === 'react') {
      if (answered.good) { them.back = true; them.fast = 1.5; them.goal = point(APART + 0.3 * bout.won, 0); you.goal = point(-APART + 0.12 * bout.won, 0); } else { them.throws = true; you.back = true; you.goal = point(-APART - 0.1 * bout.lost, 0); }
    }
    if (state === 'end') {
      if (closing.how === 'slap') { them.chappal = true; them.back = false; them.fast = 4.2; them.goal = beside(0.84); you.goal = [you.u, you.v]; you.face = Math.atan2(stage.r[1], stage.r[0]); them.face = you.face + Math.PI; } else {
        them.chappal = false;
        if (closing.how === 'pays') { them.fast = 2; them.back = false; them.goal = beside(0.85); you.face = Math.atan2(stage.r[1], stage.r[0]); them.face = you.face + Math.PI; notes([...point(0.1, 0), 1.2], point(-0.5, 0.1), calm ? 3 : 7); }
        if (closing.how === 'leaves') { them.wait = 0.7; them.fast = 1.7; them.back = false; them.goal = point(APART + 0.7, -1.6); notes([...point(2.4, 0.4), 1.8], point(-0.3, 0.2), calm ? 3 : 8); }
        if (closing.how === 'laughs') notes([...point(2.4, -0.3), 1.8], point(-0.3, 0), calm ? 3 : 8);
      }
    }
    if (state === 'over' || state === 'chase') for (const a of actors) {
      if (a === you) continue;
      a.back = false;
      if (state === 'chase' && (a === them || (a.role === 'other' && a.row === 0 && a.seed > 0.4))) { a.runs = 2.4 + a.seed * 0.8; a.fast = a === them ? 5.8 : 4.6 + a.seed; continue; }
      const [x, y] = [a.u - stage.u, a.v - stage.v], far = hypot(x, y) || 1; // they walk off, each their own way
      a.wait = 0.4 + rnd() * 1.6; a.fast = 1.2 + rnd() * 0.4; a.goal = [a.u + x / far * 9, a.v + y / far * 9];
    }
    if (state === 'over' || state === 'chase') actors = actors.filter((a) => a !== you); // back in your seat
  }

  function step(dt, bout, me) {
    if (bout.state === 'idle') { actors = []; flies = []; last = ''; return; }
    if (frozen(bout)) dt *= 0.03;
    clock += dt;
    if (bout.state === 'ask' && bout.since > 0.7) them.chappal = true; // the other one, if the first has been thrown
    const key = `${bout.state}${bout.round}`;
    if (key !== last) { last = key; enter(bout); }
    const moves = Math.abs(me.speed ?? 0) > 0.2, box = { u: me.u, v: me.v, h: me.h, long: HALF.long, wide: HALF.wide };
    for (const a of actors) {
      if (a.runs > 0) { // after you, but never into you
        a.runs -= dt;
        const c = Math.cos(me.h), s = Math.sin(me.h); a.way ||= Math.sign((a.v - me.v) * c - (a.u - me.u) * s) || 1;
        const back = a === them ? 0.6 : 1.6 + a.seed * 1.6, side = a.way * (a === them ? 1.45 : 1.5 + a.seed); // beside you, where you see them
        a.goal = [me.u - c * back - s * side, me.v - s * back + c * side];
        if (a.runs <= 0) { a.goal = [a.u, a.v]; a.stands = true; if (a === them && them.chappal) { them.chappal = false; const d = clamp(hypot(me.u - a.u, me.v - a.v), 1, 7), k = Math.atan2(me.v - a.v, me.u - a.u); fly('chappal', [a.u, a.v, 1.9], [a.u + Math.cos(k) * d, a.v + Math.sin(k) * d, 0.05], 0.7, 1, { stays: 4 }); } }
      }
      walk(a, dt);
      if (a.stands) a.h += shortest(Math.atan2(me.v - a.v, me.u - a.u) - a.h) * Math.min(1, dt * 8);
      if (moves || a.runs) { // out of the way of the auto, to the side they are on
        const x = a.u - me.u, y = a.v - me.v, c = Math.cos(me.h), s = Math.sin(me.h), on = (x * c + y * s) * (me.speed < 0 ? -1 : 1), side = y * c - x * s, wide = HALF.wide + 0.55;
        if (on > -HALF.long - 0.3 && on < HALF.long + 0.5 + Math.abs(me.speed) * 1.1 && Math.abs(side) < wide) { const way = Math.sign(side) || 1, go = Math.min(4.6 * dt, wide - Math.abs(side)); a.u += -s * way * go; a.v += c * way * go; a.dives = 0.35; a.goal = [a.goal[0] - s * way * go, a.goal[1] + c * way * go]; }
        if (inside(box, a.u, a.v, 0.22)) { const way = Math.sign(side) || 1, go = HALF.wide + 0.23 - Math.abs(side); a.u += -s * way * go; a.v += c * way * go; }
      }
      a.dives = Math.max(0, (a.dives ?? 0) - dt);
    }
    if (bout.state === 'react' && them?.throws && bout.time > FLY.from) { them.throws = them.chappal = false; const [u, v, y] = head(you), [x, z] = stage.a; if (calm) fly('chappal', [u + x * 0.3, v + z * 0.3, 0.03], [u + x * 0.3, v + z * 0.3, 0.03], 0.1, 0, { stays: 1.5 }); else { fly('chappal', [them.u - x * 0.3, them.v - z * 0.3, 1.85], [u + x * 0.16, v + z * 0.16, y], FLY.for, 0.12); fly('chappal', [u + x * 0.16, v + z * 0.16, y], [u + x * 0.5 + stage.r[0] * 0.8, v + z * 0.5 + stage.r[1] * 0.8, 0.03], 0.55, 0.9, { wait: FLY.for, stays: 1.2 }); } }
    for (const f of flies) {
      if (f.wait > 0) { f.wait -= dt; continue; }
      f.age += dt;
      const t = clamp(f.age / f.seconds, 0, 1);
      f.u = f.from[0] + (f.to[0] - f.from[0]) * t; f.v = f.from[1] + (f.to[1] - f.from[1]) * t; f.y = f.from[2] + (f.to[2] - f.from[2]) * t + Math.sin(t * Math.PI) * f.high;
      f.lies = t >= 1;
    }
    flies = flies.filter((f) => f.age < f.seconds + (f.stays ?? 0));
    // Whoever walked off is gone once you are far away
    if (bout.state === 'over' || bout.state === 'chase') actors = actors.filter((a) => hypot(a.u - me.u, a.v - me.v) < 30);
  }

  return {
    start, step, get actors() { return actors; }, get flies() { return flies; }, get stage() { return stage; }, get clock() { return clock; }, get them() { return them; }, get you() { return you; },
    // The time as you see it: it stands still when the chappal lands
    time: (bout) => (slapped(bout) ? Math.min(bout.time, SLAP) + Math.max(0, bout.time - SLAP - FREEZE) : bout.time), frozen,
    // Where to look from: over your shoulder, a little nearer with each round. tall: a phone held upright. [u, v, height] each
    view(aspect, bout) {
      if (!stage) return null;
      const tall = aspect < 0.8, near = calm ? 0 : smooth((bout.round - 1 + smooth(bout.time)) / 3) * 0.35, slap = slapped(bout) && !calm && bout.time > SLAP ? Math.exp(-(bout.time - SLAP) * 7) * Math.sin(bout.time * 60) * 0.05 : 0;
      const aside = bout.state === 'end' && !calm && /slap|pays/.test(bout.closing.how) ? smooth(bout.time / 0.4) * (bout.closing.how === 'slap' ? -0.58 : -0.1) : 0; // the two side by side in the middle
      const eye = tall ? [-3.9 + near, 1.2, 2.1] : [-3.5 + near, 1.25, 1.8], at = tall ? [1.2, aside, 0.85 + slap] : [1.1, 0.1 + aside, 1.2 + slap];
      const wide = { eye: [...point(eye[0], eye[1]), eye[2]], at: [...point(at[0], at[1]), at[2]], fov: tall ? 56 : 40 }, close = slapped(bout) && !calm ? smooth((bout.time - SLAP + 0.24) / 0.2) * (1 - smooth((bout.time - SLAP - FREEZE) / 0.25)) : 0;
      if (!close) return wide;
      // Up to the two of them for the moment it lands
      const far = tall ? 2.75 : 2.05, mid = [you.u + stage.r[0] * 0.38, you.v + stage.r[1] * 0.38], by = { eye: [mid[0] - stage.a[0] * far - stage.r[0] * 0.25, mid[1] - stage.a[1] * far - stage.r[1] * 0.25, 1.5], at: [...mid, (tall ? 1.38 : 1.44) + slap] }, mix = (p, q) => p.map((v, k) => v + (q[k] - v) * close);
      return { eye: mix(wide.eye, by.eye), at: mix(wide.at, by.at), fov: wide.fov };
    },
  };
}
