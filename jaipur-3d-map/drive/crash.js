// What happens when the auto you drive hits something: in manual only, and not with data-crash="off". Boxes on the ground that push
// each other, no more than that. ride.js moves everything, this decides who is thrown where. Only sums, so that Node can test it.
//
// soft: for how much longer it is watched so that it is in no other vehicle. flee: it has been pushed for long enough and drives off.
// A vehicle that is hit is loose: it slides and turns until it stands (ku, kv: metres a second, spin: radians a second). Then its
// driver is angry for a moment, and then it drives on, crooked at first (shaken). You always keep your wheel and pedals, but for a
// moment after a hard one.
import { HALF, KERB, shortest } from './route.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), hypot = Math.hypot;
export const HARD = 5, LIGHT = 1.2, CLOSE = 0.6; // metres a second into something: from here a crash, from here a bump. And how near is a near miss
const AGAIN = 0.8; // seconds after you have your wheel back in which nothing is a crash again
const MASS = { scooter: 0.45, scooter2: 0.45, auto: 0.9, car: 1.35, car2: 1.35, rickshaw: 0.5 }, MINE = 1.1;
const ROUND = 0.72, SHAPE = [[0.61, 0, ROUND], [0, 0, ROUND], [-0.61, 0, ROUND], ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * 1.23, b * 0.61, 0.16])]; // what you are on the real ground: three circles in a row, and small ones for the corners
const GRIP = 6.5; // how quickly what is thrown comes to a stop
// How a vehicle heels over when it is hit: from this angle on it falls on its side, lies there, and is put up again. Whoever sits in the open never falls, they only wobble
const FALLS = { auto: 0.6, car: 0.85, car2: 0.85 }, WOBBLE = 0.4, SIDE = 1.45, LAID = 1.8;
const OVER = 1.35; // metres off the ground: so high you are over the others while you are thrown (tumble.js)

// Two boxes [u, v, heading, half length, half width]. Nothing if they do not touch, else how deep, the way out from a to b, and where
export function contact(a, b) {
  const du = b[0] - a[0], dv = b[1] - a[1];
  let deep = Infinity, n = null;
  for (const h of [a[2], a[2] + Math.PI / 2, b[2], b[2] + Math.PI / 2]) {
    const x = Math.cos(h), y = Math.sin(h), size = ([, , t, l, w]) => l * Math.abs(Math.cos(t) * x + Math.sin(t) * y) + w * Math.abs(Math.cos(t) * y - Math.sin(t) * x);
    const on = du * x + dv * y, d = size(a) + size(b) - Math.abs(on);
    if (d <= 0) return null;
    if (d < deep) { deep = d; n = on < 0 ? [-x, -y] : [x, y]; }
  }
  let u = 0, v = 0, count = 0; // the corners of each that are in the other
  for (const [p, q] of [[a, b], [b, a]]) for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const c = Math.cos(p[2]), s = Math.sin(p[2]), x = p[0] + c * p[3] * i - s * p[4] * j, y = p[1] + s * p[3] * i + c * p[4] * j, ox = x - q[0], oy = y - q[1], t = q[2];
    if (Math.abs(ox * Math.cos(t) + oy * Math.sin(t)) <= q[3] + 0.02 && Math.abs(oy * Math.cos(t) - ox * Math.sin(t)) <= q[4] + 0.02) { u += x; v += y; count++; }
  }
  return { deep, n, at: count ? [u / count, v / count] : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
}

// calm: with reduced motion you are hardly turned round. emit(what, more): something happened
// ground: the real street, { room(u, v), height(u, v) }: with it you can go wherever there is room, and only the traffic is held on the road
export function createCrash({ route, me, cars, box, calm, emit, ground = null }) {
  Object.assign(me, { ku: 0, kv: 0, spin: 0, stun: 0, mass: MINE });
  for (const o of cars) Object.assign(o, { mass: MASS[o.kind], loose: false, shaken: false, angry: 0, ku: 0, kv: 0, spin: 0, slid: 0, flee: 0, soft: 0, hitAt: -9 });
  const marks = new Map(); let before = 0; // for how long somebody has stood before you
  let clock = 0, looked = 0, until = 0, stopped = -9; // until: before that nothing throws you again
  const near = (a, b) => Math.abs(a.u - b.u) + Math.abs(a.v - b.v) < 9;
  const long = (o) => o.long ?? HALF.long, wide = (o) => o.wide ?? HALF.wide;
  const speedOf = (o) => (o.loose ? [o.ku, o.kv] : [Math.cos(o.h) * (o.came ?? o.speed) + (o.ku ?? 0), Math.sin(o.h) * (o.came ?? o.speed) + (o.kv ?? 0)]);
  const onRoute = (o) => { const p = route.find(o.u, o.v, o.s, 8), [u, v, h] = route.at(p.s, p.d); o.s = route.wrap(p.s + ((o.u - u) * Math.cos(h) + (o.v - v) * Math.sin(h)) / Math.max(0.4, 1 - route.bend(p.s) * p.d)); o.d = p.d; o.drift = shortest(o.h - route.at(o.s)[2]); o.soft = 2; if (Math.abs(o.drift) > 0.06) o.shaken = true; };

  // A dent stays for the ride: [how much shorter, how much narrower, and to which side]. It also stands a little crooked from then on
  function wound(o, at, n, fast) {
    const c = Math.cos(o.h), e = Math.sin(o.h), on = ((at[0] - o.u) * c + (at[1] - o.v) * e) / o.long, off = ((at[1] - o.v) * c - (at[0] - o.u) * e) / o.wide, by = clamp(fast * 0.011, 0.05, 0.17), d = o.dent ??= { long: 0, wide: 0, on: 0, off: 0, lean: 0 };
    if (Math.abs(on) >= Math.abs(off)) { d.long = Math.min(0.24, d.long + by); d.on = Math.sign(on); } else { d.wide = Math.min(0.24, d.wide + by); d.off = Math.sign(off); }
    d.lean = clamp(d.lean + (off < 0 ? 1 : -1) * by * 0.35, -0.08, 0.08);
    if (!calm) o.heels = (o.heels ?? 0) + (n[1] * c - n[0] * e) * fast * 0.34 / o.mass ** 0.5 + (Math.abs(n[1] * c - n[0] * e) < 0.4 ? (off < 0 ? 1 : -1) * fast * 0.12 : 0);
  }
  function heel(o, dt) { // o.heel: how far it is over, to its right above 0. heels: how fast
    if (!o.heel && !o.heels) return;
    const falls = FALLS[o.kind]; let a = o.heel ?? 0;
    if (o.laid > 0) { if ((o.laid -= dt) <= 0) o.laid = -1; o.angry = Math.max(o.angry, 0.4); return; }
    if (o.laid < 0) { a -= Math.sign(a) * 2.4 * dt * Math.min(1, 0.3 + Math.abs(a)); if (Math.abs(a) < 0.04) { a = 0; o.laid = 0; } o.heel = a; o.heels = 0; o.angry = Math.max(o.angry, 0.3); return; }
    const s = Math.sign(a) || Math.sign(o.heels), over = Math.abs(a), was = a;
    o.heels += s * (falls && over > falls ? 9 : -9 * Math.min(1, 0.35 + over)) * dt; a += o.heels * dt;
    if (!falls && Math.abs(a) > WOBBLE) { a = WOBBLE * Math.sign(a); o.heels *= -0.2; }
    if (falls && Math.abs(a) > SIDE) { a = SIDE * Math.sign(a); o.heels = 0; o.laid = LAID; emit('falls', { o, at: [o.u, o.v] }); }
    if (was && was * a <= 0) { a = 0; o.heels = Math.abs(o.heels) > 1.2 ? o.heels * 0.25 : 0; if (!o.heels) a = 0; }
    o.heel = a;
  }
  function throwIt(o, u, v, spin) { // a vehicle of the traffic
    o.loose = true; o.shaken = true; o.slid = 0; o.speed = 0; o.came = null;
    o.ku = u; o.kv = v; o.spin = clamp(o.spin + spin, -6, 6);
  }
  function give(u, v, spin) { // you: what goes your way stays your speed, the rest throws you
    const x = Math.cos(me.h), y = Math.sin(me.h), on = u * x + v * y;
    me.speed = on * me.speed > 0 ? Math.sign(on) * Math.min(Math.abs(on), Math.abs(me.speed)) : 0;
    me.ku = u - x * me.speed; me.kv = v - y * me.speed;
    me.spin = clamp(me.spin + spin * (calm ? 0.2 : 1), -4, 4);
  }
  // a runs into b at c. held: a does not give way. How fast they met
  function knock(a, b, c, held = false) {
    const [nx, ny] = c.n, [au, av] = speedOf(a), [bu, bv] = speedOf(b), fast = (au - bu) * nx + (av - bv) * ny;
    if (fast <= 0.05) return 0;
    const back = fast > HARD ? 0.45 : 0.15, j = (1 + back) * fast / ((held ? 0 : 1 / a.mass) + 1 / b.mass), turn = (o, way) => { const x = c.at[0] - o.u, y = c.at[1] - o.v; return clamp((x * ny - y * nx) * way * j / o.mass / (long(o) ** 2 + 0.6), -3, 3); };
    const more = fast > HARD ? 1.3 : 1, bump = Math.min(11, j / b.mass * more);
    if (bump > 0.5 && b !== me && !(b.flee > 0 && fast < HARD)) { throwIt(b, bu + nx * bump, bv + ny * bump, turn(b, 1) * (fast > HARD ? 1.3 : 0.7)); if (fast > LIGHT) b.angry = Math.max(b.angry, fast > HARD ? 1.5 : 0.7); }
    if (!held) { const u = au - nx * j / a.mass, v = av - ny * j / a.mass; if (a === me) give(u, v, turn(a, -1) * 0.6); else if (!(a.flee > 0 && fast < HARD)) throwIt(a, u, v, turn(a, -1)); }
    return fast;
  }
  // The edge of the road, for a box that may stand across it. Puts it back and says how fast it came: below 0 on the left
  function fence(o) {
    const p = route.find(o.u, o.v, o.s, 8), [a, b] = route.sides(p.s), h = route.at(p.s)[2], off = o.h - h, most = Math.abs(route.bend(p.s)) * 0.9, e = long(o) * Math.abs(Math.sin(off)) + wide(o) * Math.abs(Math.cos(off)) + most * Math.abs(Math.cos(off));
    let lo = a - HALF.wide - 0.03 + e, hi = b + HALF.wide - KERB + 0.05 - e;
    if (lo > hi) lo = hi = (lo + hi) / 2;
    if (p.d >= lo && p.d <= hi) return 0;
    const side = p.d < lo ? -1 : 1, x = -Math.sin(h) * side, y = Math.cos(h) * side, [u, v] = speedOf(o), out = u * x + v * y;
    { const by = (side < 0 ? lo : hi) - p.d; o.u -= Math.sin(h) * by; o.v += Math.cos(h) * by; } // straight to the side, or the inside of a sharp bend would hold you
    if (out > 0) {
      const u1 = u - x * out * 1.3, v1 = v - y * out * 1.3;
      if (o === me) give(u1, v1, 0); else if (o.loose) { o.ku = u1; o.kv = v1; }
    }
    return side * Math.max(out, 0.01);
  }
  // What stands there on the real ground, for you alone: shops, trees, posts, the divider, the pool. You are the circles of SHAPE.
  // Pushes you out of it, and says how fast you came and which way it is. { fast, n }, or nothing
  let free = null; // the last place where nothing touched you
  function walls() {
    let hit = null;
    for (let k = 0; k < 7; k++) {
      let deep = 0.02, at = null;
      for (const [x, y, r] of SHAPE) { const u = me.u + Math.cos(me.h) * x - Math.sin(me.h) * y, v = me.v + Math.sin(me.h) * x + Math.cos(me.h) * y, d = r - ground.room(u, v); if (d > deep) { deep = d; at = [u, v]; } }
      if (!at) { free = [me.u, me.v, me.h]; return hit; }
      const [u, v] = at, e = 0.12, x = ground.room(u - e, v) - ground.room(u + e, v), y = ground.room(u, v - e) - ground.room(u, v + e), l = hypot(x, y);
      if (l < 0.02) break;
      const n = [x / l, y / l], [a, b] = speedOf(me), on = a * n[0] + b * n[1];
      me.u -= n[0] * deep; me.v -= n[1] * deep;
      if (on > 0) give(a - n[0] * on * 1.3, b - n[1] * on * 1.3, 0);
      if (!hit || on > hit.fast) hit = { fast: Math.max(on, 0.01), n };
    }
    if (free) { [me.u, me.v, me.h] = free; me.speed = me.ku = me.kv = me.spin = 0; } // wedged between two things: back to where it still fitted
    return hit;
  }
  const slow = (o, dt) => { const v = hypot(o.ku, o.kv), k = v > GRIP * dt ? 1 - GRIP * dt / v : 0; o.ku *= k; o.kv *= k; o.spin *= Math.exp(-dt * 3.2); };

  return {
    contact, fence,
    get time() { return clock; },
    // The vehicles that were hit: they slide, push others, and stand. safe: you are not driving in manual, so you are not moved
    tumble(dt, safe, others = []) {
      clock += dt;
      if (!safe && (looked += dt) > 0.25) { looked = 0; for (const [i, o] of cars.entries()) for (let j = i + 1; j < cars.length; j++) if (near(o, cars[j]) && !(o.soft && cars[j].soft) && contact(box(o), box(cars[j]))) o.soft = cars[j].soft = 2; }
      for (const o of cars) {
        heel(o, dt);
        o.flee = Math.max(0, o.flee - dt); o.pushed = Math.max(0, (o.pushed ?? 0) - dt / 2);
        if (o.loose) {
          o.u += o.ku * dt; o.v += o.kv * dt; o.h += o.spin * dt; o.slid += dt;
          slow(o, dt);
          if (hypot(o.ku, o.kv) < 0.15 && Math.abs(o.spin) < 0.3) { o.loose = false; o.ku = o.kv = o.spin = o.speed = 0; }
        }
        o.soft = Math.max(0, o.soft - dt);
        if (!o.shaken && !o.soft) { if (!safe && near(o, me)) { const [a, b] = route.sides(o.s); if ((o.d < a - 0.45 || o.d > b + 0.45) && fence(o)) onRoute(o); } continue; }
        let moved = o.loose;
        for (const q of cars) {
          if (q === o || !near(o, q)) continue;
          const c = contact(box(o), box(q));
          if (!c) continue;
          if (o.loose) knock(o, q, c);
          moved = true;
          const k = o.mass / (o.mass + q.mass), [nx, ny] = c.n; // apart, the lighter one more
          o.u -= nx * c.deep * (1 - k); o.v -= ny * c.deep * (1 - k); q.u += nx * c.deep * k; q.v += ny * c.deep * k;
          if (c.deep > 0.08) { const h = route.at(o.s)[2], way = (route.ahead(o.s, q.s) >= 0 ? 1 : -1) * (c.deep > 0.3 ? 3.5 : 1.2) * dt, x = Math.cos(h) * way, y = Math.sin(h) * way; q.u += x; q.v += y; o.u -= x; o.v -= y; } // no room side by side: one behind the other
          fence(q); onRoute(q);
        }
        if (safe && near(o, me)) { const c = contact(box(me, 0.02), box(o)); if (c) { moved = true; o.u += c.n[0] * c.deep; o.v += c.n[1] * c.deep; const [u, v] = speedOf(o), on = u * c.n[0] + v * c.n[1]; if (o.loose && on < 0) { o.ku -= c.n[0] * on * 1.2; o.kv -= c.n[1] * on * 1.2; } } }
        for (const q of others) { const c = Math.abs(o.u - q.u) + Math.abs(o.v - q.v) < 9 + q.long && contact(box(q), box(o)); if (c) { moved = true; o.u += c.n[0] * c.deep; o.v += c.n[1] * c.deep; const on = o.ku * c.n[0] + o.kv * c.n[1]; if (o.loose && on < 0) { o.ku -= c.n[0] * on; o.kv -= c.n[1] * on; } } }
        if (fence(o) || moved) onRoute(o);
      }
    },
    get quiet() { return !cars.some((o) => o.loose || o.shaken || o.soft || o.heel); }, // everybody drives on as before
    // You have moved. shove: you have been held up for a while, so everything gives way. slip: that did not help either, so for a moment nothing is in your way. Whoever is on foot is in ride.js
    // others: what is on the road from outside and gives way to nobody
    mine(dt, shove, backing, slip, others = []) {
      if (shove) { const off = shortest(me.h - route.at(me.s)[2]), left = shortest((Math.abs(off) > Math.PI / 2 ? Math.PI : 0) - off); if (Math.abs(left) > 0.3) me.h += Math.sign(left) * 1.8 * dt; } // and it turns to where there is room
      for (let n = 0; n < 4; n++) {
        let calmNow = true;
        if (!slip) for (const o of cars) {
          if (!near(me, o) || (me.wreck && me.wreck.low > OVER)) continue; // you fly over it
          const c = contact(box(me), box(o));
          if (!c) continue;
          calmNow = false;
          const fast = n || (shove && Math.abs(me.speed) < 2.5) ? 0 : knock(me, o, c, clock < until && !me.wreck), k = shove ? 0 : n ? 1 : o.mass / (o.mass + me.mass), [nx, ny] = c.n;
          me.u -= nx * c.deep * k; me.v -= ny * c.deep * k; o.u += nx * c.deep * (1 - k); o.v += ny * c.deep * (1 - k);
          if (!n) o.pushed = (o.pushed ?? 0) + dt; // you push it along: soon it has had enough and drives off, however it stands
          if (o.pushed > 0.8 || (shove && !o.flee)) { o.pushed = 0; o.flee = 2.5; o.angry = 0; if (o.loose && fast < LIGHT) { o.loose = false; o.ku = o.kv = o.spin = 0; } }
          if (n > 1 && c.deep > 0.05) { const h = route.at(o.s)[2], way = (route.ahead(me.s, o.s) >= 0 ? 1 : -1) * (c.deep > 0.3 ? 3.5 : 1.5) * dt; o.u += Math.cos(h) * way; o.v += Math.sin(h) * way; } // no room side by side
          if (shove) { const h = route.at(o.s)[2], way = (o.d >= me.d ? 1 : -1) * dt; o.u -= Math.sin(h) * way * 1.5; o.v += Math.cos(h) * way * 1.5; me.u += Math.sin(h) * way; me.v -= Math.cos(h) * way; } // past each other
          fence(o); onRoute(o);
          o.near = -1; // no near miss any more
          if (fast > LIGHT && (clock > until || me.wreck) && clock - o.hitAt > 0.7) {
            o.hitAt = clock; o.hop = fast > HARD ? Math.min(0.55, fast * 0.045 / o.mass ** 0.6) : 0;
            me.stun = Math.max(me.stun, fast > HARD ? Math.min(1.2, 0.6 + (fast - HARD) * 0.09) : fast > HARD / 2 ? 0.3 : 0);
            if (fast > HARD) { until = clock + me.stun + AGAIN; wound(o, c.at, c.n, fast); }
            emit(fast > HARD ? 'crash' : 'bump', { o, fast, at: c.at, n: c.n });
          } else if (!n) emit('scrape', { o, at: c.at, n: c.n });
        }
        for (const o of others) {
          if (Math.abs(me.u - o.u) + Math.abs(me.v - o.v) > 9 + o.long || (slip && o.wheels)) continue;
          const c = contact(box(me), box(o));
          if (!c) continue;
          calmNow = false;
          const [nx, ny] = c.n, [u, v] = speedOf(me), fast = (u - Math.cos(o.h) * o.speed) * nx + (v - Math.sin(o.h) * o.speed) * ny;
          me.u -= nx * c.deep; me.v -= ny * c.deep;
          if (n || fast <= 0) continue;
          const back = (o.soft ? 1 : 1.3) * fast;
          give(u - nx * back, v - ny * back, 0);
          if (o.soft) { if (clock - stopped > 2) emit('stopped', { box: o, fast, at: c.at, n: c.n }); stopped = clock; } // you stand in front of it, no more
          else if (fast > LIGHT && clock > until && clock - stopped > 0.7) { stopped = clock; if (fast > HARD) { me.stun = 0.6; until = clock + me.stun + AGAIN; } emit(fast > HARD ? 'crash' : 'bump', { o, fast, at: c.at, n: c.n }); }
        }
        const w = ground && walls(), f = ground ? w?.fast : fence(me);
        if (f) {
          const side = Math.sign(f), fast = Math.abs(f), h = w ? Math.atan2(-w.n[0], w.n[1]) : route.at(me.s)[2], x = -Math.sin(h) * side, y = Math.cos(h) * side, at = [me.u + x * HALF.wide, me.v + y * HALF.wide];
          if (!n) {
            if (fast > 2.2 && clock > until) { if (fast > HARD + 1) { me.stun = 0.5; until = clock + me.stun + AGAIN; } emit(fast > HARD + 1 ? 'crash' : 'bump', { fast, at, n: [x, y] }); } else emit('scrape', { at, n: [x, y] });
            // It turns along the edge, whichever way it is nearer to, or where you steer: so you can turn round on a narrow road
            const off = shortest(me.h - h), left = shortest((Math.abs(off) > Math.PI / 2 ? Math.PI : 0) - off);
            if (Math.sin(off) * side * (backing || me.speed < 0 ? -1 : 1) > 0) me.h += Math.sign(Math.abs(off) > 1 && Math.abs(me.steer) > 0.5 ? me.steer * (backing ? -1 : 1) : left) * Math.min(Math.abs(left) + (Math.abs(off) > 1 ? 1 : 0), 3.6 * dt);
            if (Math.abs(me.speed) > 1.5) me.speed -= Math.sign(me.speed) * 2.5 * dt;
          }
        }
        if (calmNow) break;
      }
      for (const o of others) if (o.soft && Math.abs(me.u - o.u) + Math.abs(me.v - o.v) < 9 + o.long && !(slip && o.wheels)) { const c = contact(box(me), box(o)); if (c) { me.u -= c.n[0] * c.deep; me.v -= c.n[1] * c.deep; } } // and never into something alive, whoever pushes you
    },
    // Nobody on foot is ever touched: they step aside (people/crowd.js), and if they cannot, you are pushed off
    // Whoever stands on in front of you while you want to go: past them, slowly, to the side with more room
    // was: where you stood a moment ago, for when there is somebody on every side
    spare(people, dt = 0, asks = false, was = null) {
      let stands = null;
      const close = people.filter(([u, v]) => Math.abs(u - me.u) + Math.abs(v - me.v) < 5), touch = ([u, v]) => contact(box(me), [u, v, me.h, 0.36, 0.36]);
      function off() { // whether you had to give way to anybody
        let any = false;
        for (const p of close) {
          const c = touch(p); if (!c) continue;
          const [nx, ny] = c.n, [x, y] = speedOf(me), on = x * nx + y * ny; stands = p; any = true;
          me.u -= nx * (c.deep + 1e-3); me.v -= ny * (c.deep + 1e-3);
          if (on > 0) give(x - nx * on, y - ny * on, 0);
        }
        return any;
      }
      off();
      before = Math.max(0, before + (stands && asks && Math.abs(me.speed) < 0.6 ? dt : -dt));
      if (before > 0.8 && stands) { const h = route.at(me.s)[2], [a, b] = route.sides(me.s), way = (me.d < (a + b) / 2 ? 1 : -1) * 0.9 * dt; me.u -= Math.sin(h) * way; me.v += Math.cos(h) * way; }
      let n = 0; while (n < 6 && off()) n++;
      if (n === 6 && was) { [me.u, me.v, me.h] = was; me.speed = 0; this.still(); }
    },
    // The last word: no vehicle ends in something alive on the road, whoever pushed it there
    apart(others) {
      for (const q of others) if (q.soft) for (const o of cars) {
        if (Math.abs(o.u - q.u) + Math.abs(o.v - q.v) > 9 + q.long) continue;
        const c = contact(box(q), box(o)); if (!c || c.deep < 0.04) continue;
        o.u += c.n[0] * c.deep; o.v += c.n[1] * c.deep; onRoute(o);
      }
    },
    // You gave the wheel back while it stood crooked: it turns along the road where it is, and whoever is close makes room. Whether it is done
    settle(dt, others = []) {
      const v = me.speed, h = route.at(me.s)[2], off = shortest(me.h - h), [a, b] = route.sides(me.s), over = clamp(me.d, a + 0.05, b - KERB - 0.05) - me.d, by = clamp(over, -0.7 * dt, 0.7 * dt); // off the kerb too
      me.u -= Math.sin(h) * by; me.v += Math.cos(h) * by;
      me.h -= Math.sign(off) * Math.min(Math.abs(off), 1.4 * dt);
      for (let n = 0; n < 2; n++) {
        fence(me);
        for (const o of cars) { const c = near(me, o) && contact(box(me, 0.3), box(o)); if (c) { o.u += c.n[0] * c.deep; o.v += c.n[1] * c.deep; if (o.loose) o.ku = o.kv = 0; fence(o); onRoute(o); } }
        for (const o of others) { const c = contact(box(me, 0.05), box(o)); if (c) { me.u -= c.n[0] * c.deep; me.v -= c.n[1] * c.deep; } }
      }
      me.speed = v; this.still();
      return Math.abs(off) < 0.12 && Math.abs(over) < 0.05 && !cars.some((o) => near(me, o) && contact(box(me, 0.2), box(o)));
    },
    // How you slide after a hit
    slide(dt) { me.u += me.ku * dt; me.v += me.kv * dt; me.h += me.spin * dt; slow(me, dt); me.spin *= Math.exp(-dt); me.stun = Math.max(0, me.stun - dt); },
    // Past somebody at speed, closer than an arm's length, and nobody touched: once for each time you pass
    // others: from outside, new boxes at every step, so what is known of each is kept here, by its key
    passing(ahead, others = []) {
      for (const [key] of marks) if (!others.some((o) => o.key === key)) marks.delete(key);
      for (const box_ of [...cars, ...others]) {
        const o = box_.key ? marks.get(box_.key) ?? marks.set(box_.key, {}).get(box_.key) : box_;
        if (o !== box_) Object.assign(o, box_);
        const on = ahead(o), beside = Math.abs(on) < long(o) + HALF.long;
        if (beside) {
          if (o.near === -1) continue;
          const c = near(me, o) ? hypot(...speedOf(me).map((x, i) => x - speedOf(o)[i])) : 0, gap = Math.abs(me.d - o.d) - o.wide - HALF.wide;
          o.near = Math.min(o.near ?? 9, gap); o.rush = Math.max(o.rush ?? 0, Math.abs(me.speed) > 5.5 ? c : 0);
        } else if (o.near !== undefined) {
          if (o.near > -0.3 && o.near < CLOSE && o.rush > 2.5) emit('near', { o, gap: o.near, oncoming: Math.cos(o.h - me.h) < 0 });
          o.near = o.rush = undefined;
        }
      }
    },
    pause(seconds) { until = clock + seconds; }, // nothing is a crash for so long
    still() { me.ku = me.kv = me.spin = me.stun = 0; },
  };
}
