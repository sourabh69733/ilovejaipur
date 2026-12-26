// How the auto drives, how the traffic makes room for it, and one ride from start to end. Only sums, so that Node can drive it
// hundreds of times (tools/3d-tiles/drive-rides.mjs). Places are s, metres along the route, and d, metres to its right (route.js).
//
// You steer against the road: with your hands off, the auto follows it. The nearer you are to an edge or to a vehicle beside you,
// the less it lets you turn that way, and it brakes by itself for whatever is ahead. The checks at the end of each step are only
// there for what these miss: nothing moves into you, and you move into nothing.
//
// In manual you have gas, brake and a wheel, and it does not follow the road. Only at the last moment it brakes for what is ahead,
// and a kerb, the divider or a vehicle beside you pushes the front wheel back, so you scrape along and are never held.
//
// With crash on, manual has none of that help: it is faster, and you hit things (crash.js) and knock them over (things.js).
import { HALF, CLEAR, KERB, GAPS, shortest } from './route.js';
import { weight, settle } from './sway.js';
import { createCrash } from './crash.js';
import { createThings, CARRIES } from './things.js';
import { createTumble, thrown } from './tumble.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), hypot = Math.hypot;
export const CRUISE = 8, FAST = 10; // metres a second: 29 and 36 km/h
const START = 506, SHORT = 680, PICKUP = 548, DROP = 1003; // on the route: beside the stand, some shops on, and before Hawa Mahal on the way back
const OUT = 3.8, BACK = 1.8, SIDE = 5; // how quickly it turns to where you steer and back along the road, and the most force to the side
export const FINE = 200; // rupees, if a constable sees you go through a gap in the divider
const UNSEEN = 0.75, WHISTLE = 1.1; // how often nobody sees it, away from the gap where one stands, and seconds until the whistle
const RUN = 7; // metres a second: a passenger you drove past
const COAST = 1.5, BACKWARDS = 1.8, TIGHTEST = 3.4, ASKEW = 1.15; // manual: how it rolls out, how fast it goes back, metres of its smallest turn, and how far across the road it may stand
const KERB_AT = 0.07; // metres above the road: here a wheel is on the kerb
export const BAY = { along: 3.5, aside: 1.3, before: 25 }; // manual: the box on the road, and how far before it you may stop as well. With crashes anywhere across the road will do
const BIG = 9, WALL = 9, RARE = 9; // metres a second into a vehicle and into a wall: from here you are thrown (tumble.js). Not again for so many seconds after it
const PAY = { pile: 25, near: 10, oncoming: 20, thing: 5, most: 5, row: 5 }; // rupees for a near miss, one coming at you, a thing knocked over. Near misses in a row count twice, three times and so on, up to most. The row ends after so many seconds. A thing keeps it going and does not add to it, or scraping along the kerb would pay best
const WILD = { top: 14.5, gain: 5.5, brake: 10, back: 3.2, grip: 6.5 }; // manual with crashes: 52 km/h, and how hard it pulls, brakes and corners
const GAIN = 2.6, BRAKE = 6.5, HARD = 9;
const LEFT = -1.45, RIGHT = 1.5; // the two rows of traffic
export const KINDS = { // half the length and width, metres a second, and how many of a hundred
  scooter: { long: 0.95, wide: 0.36, pace: 6.4, share: 24 }, scooter2: { long: 0.95, wide: 0.36, pace: 6, share: 22 }, auto: { long: 1.32, wide: 0.7, pace: 5.6, share: 26 },
  car: { long: 1.96, wide: 0.85, pace: 6, share: 12 }, car2: { long: 1.96, wide: 0.85, pace: 5.8, share: 8 }, rickshaw: { long: 1.35, wide: 0.5, pace: 4.4, share: 8 },
};

// Two boxes on the ground, [u, v, heading, half length, half width]: the widest gap between them along any of their sides. Below 0 they touch.
export function gapOf(a, b) {
  const du = b[0] - a[0], dv = b[1] - a[1];
  let most = -Infinity;
  for (const h of [a[2], a[2] + Math.PI / 2, b[2], b[2] + Math.PI / 2]) {
    const x = Math.cos(h), y = Math.sin(h), size = ([, , t, l, w]) => l * Math.abs(Math.cos(t) * x + Math.sin(t) * y) + w * Math.abs(Math.cos(t) * y - Math.sin(t) * x);
    most = Math.max(most, Math.abs(du * x + dv * y) - size(a) - size(b));
  }
  return most;
}

// The same for two boxes that may be far apart: then it does not work it out
const far = (a, b) => (Math.abs(a.u - b.u) + Math.abs(a.v - b.v) > 9);

// rnd: random numbers. many: how many vehicles there are on the whole loop
// crash: whether manual can crash. calm: with reduced motion
// aboard: the passenger is in it from the start, and it starts nearer to Hawa Mahal, so there is no pick-up and a ride takes about a minute
export function createRide({ route, rnd, many, crash: crashes = false, calm = false, aboard = false, ground = null }) {
  const begins = aboard ? SHORT : START, me = { s: begins, d: 0, u: 0, v: 0, h: 0, speed: 0, steer: 0, turning: 0, force: 0, slowing: 0, braked: false, y: 0, tip: 0, air: false, away: 0 }; // y: metres above the road, tip: nose up, away: metres off the road
  const wheel = weight(), pedal = weight(); // the steering, and the gas in manual
  let manual = false, wild = false, pressed = 0; // pressed: for how long you have held the brake while standing
  let stage = aboard ? 'ride' : 'pickup', time = 0, waited = 0, held = 0, stood = 0, backing = false, shy = 0, wedged = 0, said = [], quiet = 0, sums = 0;
  const L = route.length, box = (o, grow = 0) => [o.u, o.v, o.h, (o.long ?? HALF.long) + grow, (o.wide ?? HALF.wide) + grow];
  const place = (o) => { const [u, v, h] = route.at(o.s, o.d); o.u = u; o.v = v; o.h = h + (o.drift ?? 0); };

  let others = []; // what else is on the road just now, from outside: a cow, a procession. Everybody waits for it
  let row = null, gravity = 1; // row: { side, from, to } on the route, which the traffic leaves free for somebody. gravity: how much there is of it
  let bulk = []; // the same, as much of the road as each takes: long and wide along and across it

  /* ---------- traffic ---------- */
  const cars = [], bag = Object.entries(KINDS).flatMap(([kind, k]) => Array(k.share).fill(kind));
  for (let k = 0; k < many; k++) {
    const kind = bag[Math.floor(rnd() * bag.length)], { long, wide, pace } = KINDS[kind], row = kind !== 'rickshaw' && (wide > 0.8 || k % 2) ? 1 : -1; // rickshaws by the kerb, so the other side is never stuck behind one
    const o = { kind, long, wide, row, s: 0, d: 0, u: 0, v: 0, h: 0, drift: 0, speed: pace * 0.8, pace: pace * (0.92 + rnd() * 0.16) * (row > 0 ? 1.12 : 0.97), side: (rnd() - 0.5) * 0.3, give: 0, behind: 0, out: 0 };
    for (let n = 0; n < 60; n++) { // somewhere with room round it, and none just where you start
      o.s = (k + rnd() * 0.8 + n * 0.37) / many * L;
      if ([begins - 12, begins, begins + 14].every((s) => Math.abs(route.ahead(s, o.s)) > 14) && cars.every((q) => q.row !== row || Math.abs(route.ahead(q.s, o.s)) > q.long + long + 2.5)) { cars.push(o); break; }
    }
    o.d = keep(o);
    place(o);
  }
  function lane(o) { return (o.row > 0 ? RIGHT : LEFT) + o.side; } // its own row
  function inRow(o) { return !!row && route.ahead(row.from, o.s) >= 0 && route.ahead(row.to, o.s) <= 0; }
  function keep(o) { // where across the road it wants to be
    const [a, b] = route.sides(o.s), extra = o.wide - HALF.wide;
    if (o.aside != null) return o.aside;
    if (inRow(o)) return row.side > 0 ? a + extra : b - extra; // to the other edge
    return clamp(lane(o) + o.out, a + extra, b - extra);
  }
  // Round you, on the side with more room for it: metres from its own row. Nothing if there is no room or it is not in the way
  function round(o, ahead) {
    const wide = o.wide + HALF.wide + 0.45, extra = o.wide - HALF.wide, [a, b] = route.sides(me.s);
    if (Math.abs(me.speed) > 0.4 || ahead < -3 || ahead > 18 || Math.abs(me.d - lane(o)) > wide) return null;
    const right = b - extra - me.d - wide, left = me.d - wide - a - extra;
    return Math.max(right, left) < -0.25 ? null : me.d + (right > left ? wide : -wide) - lane(o);
  }
  // Behind you, where nobody sees it, and in a row that has to be free: it goes on somewhere else
  function elsewhere(o) {
    for (let n = 0; n < 12; n++) {
      const s = route.wrap(me.s + 150 + rnd() * (L - 300));
      if (cars.some((q) => q !== o && Math.abs(route.ahead(q.s, s)) < q.long + o.long + 2) || others.some((q) => Math.abs(route.ahead(q.s, s)) < q.long + o.long + 6)) continue;
      Object.assign(o, { s, drift: 0, out: 0, near: undefined, rush: undefined }); o.d = keep(o); place(o); return;
    }
  }
  // Past what stands or comes along on the road from outside: where across the road there is room for this width, the nearest to d. Null if nothing is in the way, or no room
  function past(s, d, wide, lo, hi, speed) {
    const first = bulk.filter((q) => { const on = route.ahead(s, q.s); return !q.wait && on > -q.long - 1 && on < 8 + Math.max(0, speed - q.speed) * 2.2 && Math.abs(q.d - d) < q.wide + wide + 0.3; }).sort((p, q) => route.ahead(s, p.s) - route.ahead(s, q.s))[0];
    if (!first || first.speed > 2) return null;
    const all = bulk.filter((q) => !q.wait && Math.abs(route.ahead(first.s, q.s)) < 5 + q.long); let best = null;
    for (let x = lo; x <= hi + 0.01; x += 0.15) if ((best === null || Math.abs(x - d) < Math.abs(best - d)) && all.every((q) => Math.abs(q.d - x) >= q.wide + wide + 0.3)) best = x;
    return best;
  }
  function moveCars(dt) {
    if (bulk.length) for (const o of cars) { const [a, b] = route.sides(o.s), extra = o.wide - HALF.wide; o.aside = past(o.s, o.d, o.wide, a + extra - 0.4, b - extra + 0.4, o.speed) ?? (o.aside != null && bulk.some((q) => { const on = route.ahead(o.s, q.s); return on > -q.long - o.long - 0.5 && on < 14; }) ? o.aside : null); } else for (const o of cars) o.aside = null;
    if (row) for (const o of cars) if (!o.loose && inRow(o)) { const on = route.ahead(me.s, o.s); if ((on < -9 || on > 85) && (o.d - me.d) * row.side > -0.5 - o.wide) elsewhere(o); }
    const all = bulk.length ? [...cars, ...bulk] : cars;
    const mine = box(me), wideOf = (q) => (q.shaken ? q.long * Math.abs(Math.sin(q.drift)) + q.wide * Math.abs(Math.cos(q.drift)) : q.wide), longOf = (q) => (q.shaken ? q.long * Math.abs(Math.cos(q.drift)) + q.wide * Math.abs(Math.sin(q.drift)) : q.long), mySpeed = wild ? me.speed * Math.cos(me.off ?? 0) : me.speed;
    stood = Math.abs(me.speed) < 0.4 && /pickup|ride/.test(stage) ? stood + dt : 0;
    for (const o of cars) {
      o.came = null;
      if (o.loose) continue; // it was hit and slides
      o.give = Math.max(0, o.give - dt);
      const bend = Math.abs(route.bend(o.s + 3)), before = [o.s, o.d, o.u, o.v, o.h, o.drift], was = far(me, o) ? 9 : gapOf(mine, box(o));
      let to = Math.min(o.pace * (o.flee ? 1.4 : o.give ? 0.6 : 1), Math.sqrt(2.6 / Math.max(bend, 0.01)));
      const follow = (gap, speed, room) => { to = Math.min(to, gap < room ? speed * Math.max(0, gap / room) : Math.sqrt(speed * speed + 6 * (gap - room))); };
      for (const q of all) {
        if (q === o || Math.abs(q.d - o.d) > wideOf(q) + wideOf(o) + 0.15) continue;
        const ahead = route.driven(o.s, q.s, o.d);
        if (ahead > 0 && ahead < 30) follow(ahead - longOf(q) - longOf(o), Math.max(0, q.speed), 1.3);
      }
      const ahead = route.driven(o.s, me.s, o.d), soon = me.d + clamp(me.slowing ? 0 : me.speed * Math.sin(me.off ?? 0) * 0.7, -1.5, 1.5);
      const near = Math.min(Math.abs(me.d - o.d), Math.abs(soon - o.d)) < o.wide + HALF.wide + 0.3;
      if (ahead > 0 && ahead < 30 && near) follow(ahead - o.long - HALF.long, Math.max(0, mySpeed), stood > 2 ? 1.6 : 4.2); // and the camera behind you has room. If you stand there it comes up and goes round
      // You come backwards at it, or the one ahead of it has to go back for you: it goes back too, if there is room
      const gapToYou = ahead - o.long - HALF.long, room = (q, x) => Math.abs(q.d - o.d) < q.wide + o.wide + 0.15 && x > 0;
      o.back = Math.max(0, (o.back ?? 0) - dt);
      if (backing && near && ahead > 0 && gapToYou < 1.8) o.back = 0.4;
      else if (ahead > 0 && ahead < 40 && cars.some((q) => { const x = route.ahead(o.s, q.s); return q.back > 0.1 && x < 9 && room(q, x) && x - q.long - o.long < 1; })) o.back = 0.25;
      if (o.back) to = cars.some((q) => { const x = route.ahead(q.s, o.s); return q !== o && x < 9 && room(q, x) && x - q.long - o.long < 0.4; }) ? 0 : -0.9;
      if (o.angry > 0) { o.angry -= dt; to = 0; } else if (o.shaken) to = Math.min(to, o.flee ? 7 : Math.abs(o.drift) > 0.4 ? 1.8 : 4);
      o.speed += clamp(to - o.speed, -7 * dt, 1.8 * dt);
      // You wait behind it: it moves over and slows down, so that you can pass
      const over = round(o, ahead); // you have stopped
      const beside = Math.abs(ahead) < o.long + HALF.long + 1 && Math.abs(me.d - o.d) - o.wide - HALF.wide < 0.4, away = o.d < me.d ? -1 : 1;
      o.out += clamp((over !== null && (!beside || (lane(o) + over - o.d) * away > 0) ? over : beside ? away * (wild ? 0.4 : 1.2) : o.give ? (o.row > 0 ? 0.9 : -0.9) : 0) - o.out, -1.2 * dt, 1.2 * dt);
      let quick = o.aside != null || inRow(o) ? 2.2 : 0.9;
      const tight = bulk.find((q) => !q.wait && Math.abs(q.d - o.d) < q.wide + o.wide + 0.05 && Math.abs(route.ahead(o.s, q.s)) < q.long + o.long + 0.1); // it squeezes past: out of its way, quickly
      if (tight) { const [a, b] = route.sides(o.s), extra = o.wide - HALF.wide; quick = 3.5; o.aside = clamp(tight.d + (o.d < tight.d ? -1 : 1) * (tight.wide + o.wide + 0.1), a + extra - 0.4, b - extra + 0.4); }
      let side = clamp(keep(o) - o.d, -quick * dt, quick * dt) * Math.max(tight ? 1 : o.aside != null ? 0.4 : 0, stood > 2 && (over !== null || (keep(o) - o.d) * (o.d - me.d) > 0) ? 0.45 : 0, Math.min(1, Math.abs(o.speed) / 1.5));
      if (side && all.some((q) => q !== o && (q.d - o.d) * side > 0 && Math.abs(q.d - o.d) < q.wide + o.wide + 0.2 && Math.abs(route.driven(o.s, q.s, o.d)) < q.long + o.long + 0.12)) side = 0; // somebody is there
      if (beside && side * away < 0) side = 0; // never towards you, even if the road gets narrower
      o.s = route.wrap(o.s + o.speed * dt / Math.max(0.4, 1 - route.bend(o.s) * o.d));
      o.d += side;
      o.drift += (clamp(Math.atan2(side / dt, Math.max(o.speed, 2)), -0.45, 0.45) - o.drift) * Math.min(1, dt * (o.shaken ? 1.8 * Math.min(1, Math.abs(o.speed)) : 5)); // after a hit it has to drive to turn back
      if (o.shaken && Math.abs(o.drift) < 0.12) o.shaken = false;
      place(o);
      const now = far(me, o) ? 9 : gapOf(mine, box(o));
      if (now < 0.06 && now < was && !(wild && o.flee)) { [o.s, o.d, o.u, o.v, o.h, o.drift] = before; o.came = o.speed; o.speed = 0; }
      if (wedged > 0.8 && was < 0.6) { // the two of you hold each other up: it makes the room, slowly, whichever way there is some
        const { s, d } = o, [a, b] = route.sides(s), go = 0.8 * dt, aside = d + away * go;
        const best = [[ahead < 0 ? -go : go, d], ...(aside > a - 0.9 && aside < b + 0.9 ? [[0, aside]] : [])].map(([x, y]) => { o.s = route.wrap(s + x); o.d = y; place(o); return [gapOf(mine, box(o)), o.s, o.d]; }).sort((x, y) => y[0] - x[0])[0];
        [, o.s, o.d] = best[0] > was - 0.004 ? best : [0, s, d]; place(o);
      }
    }
    if (wild) rough = true; else if (rough && crash.quiet) rough = false; // in automatic the traffic is left alone, once it has sorted itself out
    if (rough) { crash.tumble(dt, !wild || !/pickup|ride/.test(stage), others); if (others.length) crash.apart(others); }
  }
  const events = [], score = { near: 0, row: 0, best: 0, times: 0, points: 0, crashes: 0, bumps: 0, broken: {} }; // points: rupees. row: how many in a row, best: the longest
  let jammed = 0, settling = false, rough = false, idle = 0, against = 0, held_up = 0, shove = 0, slip = 0, from = [0, 0, 0], goes = 0; // goes: until when the row can go on
  function emit(what, more = {}) { // what happened, for drive.js to show and say
    const pays = what === 'near' ? (more.oncoming ? PAY.oncoming : PAY.near) : more.thing ? PAY.thing : 0;
    if (pays) {
      score.row = (crash.time < goes ? score.row : 0) + (what === 'near' ? 1 : 0); goes = crash.time + PAY.row;
      score.best = Math.max(score.best, score.row); score.times = clamp(score.row, 1, PAY.most);
      more.times = score.times; more.points = pays * score.times; score.points += more.points;
    }
    if (me.wreck && more.o?.pace && /crash|bump/.test(what) && !me.wreck.struck.has(more.o)) { me.wreck.struck.add(more.o); score.points += PAY.pile; comesOff(more, false); events.push({ what: 'pile', many: me.wreck.struck.size, points: PAY.pile, at: more.at }); }
    if (what === 'crash' && wild && !calm && !me.wreck && crash.time > again && more.fast > (more.o ? BIG : WALL) && more.n && more.o?.soft !== true) flung = more; // at the end of this step
    if (what === 'near') score.near++; else if (what === 'crash') score.crashes++; else if (what === 'bump') score.bumps++;
    if (more.o && /crash|bump/.test(what)) score.row = score.times = goes = 0; // you hit a vehicle: it starts again
    if (events.length < 40) events.push({ what, ...more });
    if (what === 'crash' && more.o?.pace && !more.o.empty && CARRIES.includes(more.o.kind)) { more.o.empty = true; const fell = things.spill(more.o); if (fell) knocked(fell); }
  }
  const crash = crashes ? createCrash({ route, me, cars, box, calm, emit, ground }) : null;
  const things = crashes ? createThings({ route, clear: [begins, PICKUP, DROP % L] }) : null;
  const knocked = (o) => { score.broken[o.name] = (score.broken[o.name] ?? 0) + 1; if (o.kind !== 'fruit' && o.kind !== 'brick') emit(o.kind === 'basket' ? 'fruit' : 'knock', { thing: o, at: [o.u, o.v] }); };
  // What breaks off: of yours only when you are thrown
  const PAINT = { car: '#E4E1DA', car2: '#B3261E', auto: '#2A7A4B', rickshaw: '#2458A6', scooter: '#3A3A3C', scooter2: '#8A1F2B' }, GLASS = '#CFE4E6';
  function comesOff({ o, at }, mine) {
    const go = [me.ku * 0.7, me.kv * 0.7], glass = Array(4).fill(['glass', GLASS]);
    if (mine) things.shed({ u: me.u, v: me.v }, [['panel', '#E2B93B'], ['mirror', '#2A2A2C'], ['bumper', '#8C8F92'], ['panel', '#2A7A4B'], ...glass], go);
    if (o?.pace) things.shed({ u: at[0], v: at[1] }, [['panel', PAINT[o.kind]], ...(o.wide > 0.6 ? [['bumper', o.kind === 'auto' ? '#8C8F92' : '#38393B'], ['wheel', '#1D1D1F']] : [['mirror', '#2A2A2C']]), ...glass], [o.ku * 0.6, o.kv * 0.6]);
  }
  const say = (o, text) => { if (quiet > 0) return; quiet = 3.2; said.push({ from: o, text }); };

  /* ---------- you ---------- */
  place(me);
  me.d = route.sides(begins)[0] + 0.4;
  place(me);
  let drop = DROP, late = false, runner = null, still = 0, boarding = 2.4; // late: you are past the stop, so it is wherever you stand still now. runner: where the passenger is who runs after you, in metres on the route. boarding: seconds until they sit
  const goal = () => (stage === 'pickup' ? PICKUP : stage === 'ride' ? drop : null);
  let along = begins; // metres since the start of the route, not wrapped
  // Metres to where you have to stop. Below 0 you are past it. Nobody has to go all the way round for that
  const left = () => goal() - along;
  // You went on to s, so many metres. What is left is the way round. Through a gap in the divider (GAPS, it is solid everywhere else)
  // there can be much less: that is a shortcut, once a ride, and a constable may have seen it. From then on you know the gaps, so what
  // is left is the shortest way through any of them. Whatever you do, it never grows by more than you have driven, and falls at once only with that shortcut
  const guard = Math.floor(rnd() * 4); // the gap where a constable stands, one of the four you come near
  let known = false, whistle = 0;
  function onward(s, moved, jumped) {
    if (!ground || goal() === null || left() < 0) { along += jumped ? 0 : route.ahead(me.s, s); return; }
    const round = ((goal() - s + 40) % L + L) % L - 40, gap = wild && jumped && route.lane(s) !== route.lane(me.s) ? route.gap(me.u) : -1;
    let cut = !wild;
    if (gap >= 0 && !known && stage === 'ride') {
      known = true; const saved = left() - round;
      if (saved > 30) { cut = true; score.shortcut = { saved: Math.round(saved), fine: 0 }; emit('shortcut', { saved: Math.round(saved), at: [me.u, me.v] }); if (gap === guard || rnd() > UNSEEN) whistle = WHISTLE; }
    }
    const to = known && wild && round > 0 ? Math.min(round, route.shortest(s, goal())) : round;
    along = goal() - clamp(to, cut ? -99 : left() - moved * 3, left() + moved);
  }
  const askew = (room) => Math.asin(clamp((room + CLEAR) / HALF.long, 0.12, 0.92)); // how far it can stand across the road before a corner is over the edge
  // hand: { steer: -1 left to 1 right, brake, fast }, or in manual { manual: true, steer, gas, brake, halt }, where halt brakes and does not go back. people: [u, v] of whoever is near
  // The pedals in manual. may: as fast as it lets you, for what is ahead. behind: the same going back, below 0
  function drive(dt, hand, v0, may, behind) {
    const gas = settle(pedal, hand.gas && !hand.brake && !hand.halt ? 1 : 0, hand.gas ? 7 : 16, dt), stops = hand.brake || hand.halt;
    pressed = hand.brake && Math.abs(v0) < 0.05 ? pressed + dt : v0 < 0 && hand.brake ? 1 : 0;
    backing = pressed > 0.35;
    let v = v0;
    if (stops && v0 > 0) v = Math.max(0, v0 - (wild ? WILD.brake : BRAKE) * dt);
    else if (pressed > 0.35) v = Math.max(v0 - (wild ? 3 : 1.4) * dt, wild ? -WILD.back : -BACKWARDS);
    else if (v0 < 0) v = Math.min(0, v0 + (hand.gas || hand.halt ? 5 : 3) * dt);
    else if (gas > 0.02) v = wild ? Math.min(WILD.top, v0 + WILD.gain * (1.1 - v0 / WILD.top) * gas * dt) : v0 + GAIN * (1 - 0.45 * v0 / CRUISE) * gas * dt;
    if (gas <= 0.02 && !stops && v0 > 0) v = Math.max(0, v0 - COAST * dt);
    if (v > may) v = Math.min(v, Math.max(may, v0 - (v0 - may > 1 ? HARD : BRAKE) * dt));
    me.speed = v < 0 ? Math.min(0, Math.max(v, behind)) : v;
  }
  // How fast it turns in manual, by the wheel alone, and what pushes back near an edge: the way it may stand to the road gets less with
  // the room on that side, and for its rear corner with the room on the other
  function steered(v0, lo, hi, off, bend, steer) {
    const v = me.speed, fast = Math.max(Math.abs(v), 0.3), asked = steer * Math.min(1 / TIGHTEST, SIDE * 0.75 / (v * v || 1)) * v, along = bend * v / Math.max(0.5, 1 - bend * me.d);
    const lean = (room) => (room > 0 ? Math.min(Math.asin(clamp(room * 2.4 / fast, 0, 0.92)), Math.acos(clamp(1 - room / 3, -1, 1))) /* it cannot turn away tighter than that */ : -Math.asin(clamp(-room * 1.6 / fast, 0, 0.35))), left = me.d - lo, right = hi - me.d, [l, r] = v < 0 ? [right, left] : [left, right];
    const turned = Math.min(ASKEW, askew(l), askew(r)), most = Math.min(turned, lean(r)), least = -Math.min(turned, lean(l));
    const rate = clamp(asked, along + (least - off) * 6, along + (Math.max(most, least) - off) * 6), limit = Math.abs(v) / 2.3;
    me.pushed = Math.abs(rate - asked) > 0.12 && Math.abs(v) > 0.5; // the kerb steers, not you
    return clamp(rate, -limit, limit);
  }
  // Thrown (tumble.js): until it stands again the wheel and the pedals only push it, more so in the slow motion of drive.js (more.push)
  let flung = null, again = 0;
  const WIDE = 0.95; // lying on its side it takes more room
  function fling({ fast, n, o, at }) {
    const { up: high, turn } = thrown(n, fast, me.spin), carry = o ? fast * 0.18 : 0, u = Math.cos(me.h) * me.speed + me.ku + n[0] * carry, v = Math.sin(me.h) * me.speed + me.kv + n[1] * carry;
    const body = createTumble({ height: ground ? (a, b) => clamp(ground.height(a, b), 0, 0.5) : () => 0, u: me.u, v: me.v, y: me.y, h: me.h, go: [u, high, v], turn });
    me.wreck = Object.assign(body, { struck: new Set(o?.pace ? [o] : []), came: me.h, from: [me.u, me.v], fast });
    Object.assign(me, { speed: 0, turning: 0, ku: u, kv: v, wide: WIDE, tip: 0, air: false }); up = 0; veer = null;
    comesOff({ o, at }, true); score.big = (score.big ?? 0) + 1; emit('big', { fast, n, at, thrower: o ?? null });
  }
  function stand() { // on its wheels again
    if (!me.wreck) return;
    me.h = me.wreck.heading; me.wreck = null; delete me.wide; me.y = 0; me.stun = 0; me.speed = me.turning = 0; crash.still(); crash.pause(1); again = crash.time + RARE; pocket = [me.u, me.v, 0]; held_up = 0; from = [me.u, me.v, 0];
  }
  function tumbling(dt, hand, people, push) {
    const b = me.wreck, pose = [me.u, me.v, me.h], fast = hypot(b.speed[0], b.speed[2]), way = fast > 0.5 ? Math.atan2(b.speed[2], b.speed[0]) : b.came, side = clamp(hand.steer, -1, 1) * 8 * push, on = hand.gas ? 2.5 * push : 0;
    const was = b.phase, hit = b.step(dt, [Math.cos(way) * on - Math.sin(way) * side, Math.sin(way) * on + Math.cos(way) * side]);
    if (hit > 1.6) emit('thud', { fast: hit, at: [b.at[0], b.at[2]] });
    [me.u, , me.v] = b.at; me.ku = b.speed[0]; me.kv = b.speed[2]; me.spin = 0; me.speed = 0; me.h = b.heading; me.y = 0; me.stun = 0.2;
    if (b.phase === 'fly') { const u = me.ku, v = me.kv; crash.mine(dt, false, false, false, others); const du = me.ku - u, dv = me.kv - v; me.h = b.heading; b.speed[0] = me.ku; b.speed[2] = me.kv; b.spin[1] -= clamp(me.spin, -2, 2); if (hypot(du, dv) > 2) { b.spin[0] -= dv * 0.35; b.spin[2] += du * 0.35; } } else crash.mine(dt, false, false, false, others);
    crash.spare(people, dt, false, pose); if (others.length) crash.apart(others);
    b.at[0] = me.u; b.at[2] = me.v; if (b.phase === 'fly') { b.speed[0] = me.ku; b.speed[2] = me.kv; }
    if (was !== 'lie' && b.phase === 'lie') { const road = route.at(me.s)[2], turned = Math.cos(b.came - road) < 0 ? road + Math.PI : road; if (me.away < 1.5) b.aim(turned); emit('lies', { at: [me.u, me.v], far: hypot(me.u - b.from[0], me.v - b.from[1]) }); }
    if (b.phase === 'done') { const { struck, fast: f } = b; stand(); emit('up', { many: struck.size, points: struck.size * PAY.pile, fast: f }); }
    held_up = 0; from = [me.u, me.v, 0]; pocket = [me.u, me.v, 0]; wedged = 0;
  }
  // Up and down with the real ground. The kerb throws you up if you come fast
  let up = 0, onKerb = false, hopped = -9;
  function rise(dt) {
    const c = Math.cos(me.h), e = Math.sin(me.h), at = (x) => clamp(ground.height(me.u + c * x, me.v + e * x), 0, 0.5), front = at(0.95), back = at(-0.85), floor = (front + back) / 2, fast = Math.abs(me.speed), on = Math.max(front, back) > KERB_AT;
    if (on && !onKerb && !me.air && fast > 1 && crash.time - hopped > 0.5) {
      hopped = crash.time; emit('kerb', { fast, at: [me.u + c, me.v + e] });
      if (!calm && fast > 3) { up = Math.min(3.4, 0.7 + fast * 0.24); me.air = true; }
    }
    onKerb = on;
    if (me.air) {
      up -= 9.8 * gravity * dt; me.y += up * dt; me.tip += (clamp(up * 0.07, -0.16, 0.2) - me.tip) * Math.min(1, dt * 9);
      if (me.y <= floor && up < 0) { me.air = false; me.y = floor; if (up < -1.6) emit('land', { fast: -up, at: [me.u, me.v] }); up = 0; }
    } else { me.y += (floor - me.y) * Math.min(1, dt * 22); me.tip += (clamp((front - back) / 1.8, -0.2, 0.2) - me.tip) * Math.min(1, dt * 20); }
  }
  // Its nose is against something on the footpath and you still give gas: it goes back a little and turns to where there is room, the least way round
  let veer = null, pocket = [0, 0, 0]; // pocket: where you are and for how long you have tried to get out of there
  function wayOut() {
    const open = (h) => { let m = 0; while (m < 5 && ground.room(me.u + Math.cos(h) * m, me.v + Math.sin(h) * m) > 0.76) m += 0.4; return m; }, h0 = me.h;
    let best = null, most = 0;
    for (let k = 1; k <= 7; k++) for (const e of me.steer < 0 ? [-1, 1] : [1, -1]) { const h = h0 + e * k * 0.42, far = open(h) - k * 0.25; if (far > most + 0.6) { most = far; best = h; } }
    return best;
  }
  function backOut(dt) {
    const turn = shortest(veer.h - me.h);
    if ((veer.left -= dt) < 0 || Math.abs(turn) < 0.08) { veer = null; return; }
    me.h += clamp(turn, -2.4 * dt, 2.4 * dt); me.speed = -1.1;
  }
  // Back on the road, where nobody is: when you gave the wheel back somewhere off it, or there was no way out. Whether there is room for it
  function home(people) {
    for (const x of [0, 3, 6, 9, 12, 15]) for (const k of [0, 0.5, 1]) { // never further from the drop. k: to the side you are on, the middle, the other side
      const s = route.wrap(me.s + x), [a, b] = route.sides(s), l = a + 0.3, r = b - KERB - 0.3, d = me.d < (l + r) / 2 ? l + (r - l) * k : r - (r - l) * k, [u, v, h] = route.at(s, d), now = [u, v, h, HALF.long + 0.6, HALF.wide + 0.3];
      if ([...cars, ...others].some((o) => Math.abs(o.u - u) + Math.abs(o.v - v) < 9 + o.long && gapOf(now, box(o)) < 0) || people.some(([p, q]) => Math.hypot(p - u, q - v) < 2.2)) continue;
      Object.assign(me, { s, d, u, v, h, speed: 0, turning: 0, ku: 0, kv: 0, spin: 0, y: 0, tip: 0, away: 0, air: false }); up = 0; onKerb = false; return true;
    }
    return false;
  }
  // Manual with crashes: the wheel and the pedals do what you ask, and what you hit is hit
  function steering(dt, hand, people) {
    const pose = [me.u, me.v, me.h], [u0, w0] = pose, driving = me.stun ? { steer: 0 } : hand, asks = !me.stun && (hand.gas || backing);
    drive(dt, driving, me.speed, WILD.top, -WILD.back);
    const v = me.speed, rate = clamp(me.stun || me.air ? 0 : me.steer * Math.min(1 / (Math.abs(v) < 3.5 ? 2.3 : TIGHTEST), WILD.grip / (v * v || 1)) * v, -Math.abs(v) / 2.2, Math.abs(v) / 2.2);
    me.turning += (rate - me.turning) * Math.min(1, dt * 14);
    me.h += me.turning * dt; me.u += Math.cos(me.h) * v * dt; me.v += Math.sin(me.h) * v * dt;
    crash.slide(dt);
    if (ground && held_up > 0.5 && !backing && !cars.some((o) => !far(me, o) && gapOf(box(me), box(o)) < 0.15)) { const h = wayOut(); if (h !== null) { veer = { h, left: 1.4 }; held_up = 0; } }
    if (veer) { if (!asks || backing) veer = null; else backOut(dt); }
    if (held_up > 0.6) { held_up = 0; shove = 1.5; } // nobody waits longer than that
    shove = Math.max(0, shove - dt);
    if (hypot(me.u - from[0], me.v - from[1]) > 0.5 || !asks) from = [me.u, me.v, 0]; else if ((from[2] += dt) > 2) { slip = 0.7; from[2] = 0; }
    slip = Math.max(0, slip - dt);
    if (shove && !veer && asks && Math.abs(me.speed) < 1.8) me.speed = backing ? -1.8 : 1.8;
    crash.mine(dt, shove > 0, backing, slip > 0, others);
    crash.spare(people, dt, asks, pose); if (others.length) crash.apart(others); // also what you have just pushed
    wedged = 0;
    held_up = asks && hypot(me.u - u0, me.v - w0) < 0.6 * dt ? held_up + dt : Math.max(0, held_up - dt * 3);
    if (ground) {
      rise(dt);
      if (hypot(me.u - pocket[0], me.v - pocket[1]) > 2) pocket = [me.u, me.v, 0]; else if (hand.gas || hand.brake) pocket[2] += dt;
      const held = pocket[2] > 2.8 && [...cars, ...others].some((o) => Math.abs(o.u - me.u) + Math.abs(o.v - me.v) < 9 + o.long && gapOf(box(me), box(o)) < 0.4); // by somebody who may still move on
      if (pocket[2] > (!held ? 2.8 : me.away > 0.5 ? 5 : 10) && home(people)) { pocket[2] = 0; emit('home'); } // no way out: back on the road
    }
  }
  function wildly(dt, hand, people, push) {
    if (me.wreck) tumbling(dt, hand, people, push); else steering(dt, hand, people);
    if (flung) { const f = flung; flung = null; if (!me.wreck && /pickup|ride/.test(stage)) fling(f); }
    if (!me.wreck) crash.passing((o) => route.driven(me.s, o.s, me.d), others.filter((o) => o.key));
    const movers = [[box(me), Math.cos(me.h) * me.speed + me.ku, Math.sin(me.h) * me.speed + me.kv, true], ...cars.filter((o) => Math.abs(o.u - me.u) + Math.abs(o.v - me.v) < 45).map((o) => [box(o), o.loose ? o.ku : Math.cos(o.h) * o.speed, o.loose ? o.kv : Math.sin(o.h) * o.speed, false, o.loose])];
    me.speed *= things.step(dt, me, movers, (o) => { things.shake(o); knocked(o); }, gravity);
    for (const o of things.holes) { // one wheel in the hole
      const x = me.u - o.u, y = me.v - o.v, c = Math.cos(o.h), e = Math.sin(o.h), over = Math.abs(x * c + y * e) < o.long + 0.6 && Math.abs(y * c - x * e) < o.wide + 0.5;
      if (over && !o.over && Math.abs(me.speed) > 2) { emit('hole', { fast: Math.abs(me.speed), at: [o.u, o.v] }); me.speed *= 0.75; }
      o.over = over;
    }
    idle = Math.abs(me.speed) < 0.3 && stage === 'ride' && left() > 6 ? idle + dt : 0;
    if (idle > 6) { idle = -8; emit('still'); }
    against = Math.cos(shortest(me.h - route.at(me.s)[2])) < -0.2 && me.speed > 2 && me.away < 1 || against < 0 ? against + dt : 0;
    if (against > 1.2) { against = -9; emit('wrong'); }
  }
  // boxes: whatever else is on the road, { u, v, h, long, wide, kind, soft, speed, wait, wheels, key }. soft: alive, so you only stop at it. outside.js makes them
  // more: clear, a row the traffic leaves free, { side, from, to }, and gravity, 1 or less
  function step(dt, hand, people = [], boxes = [], more = {}) {
    if (hand.manual && crash && dt > 0.03) { step(dt / 2, hand, people, boxes, more); const before = said; step(dt / 2, hand, people, boxes, more); said = [...before, ...said]; return; }
    sums++;
    said = [];
    manual = !!hand.manual; backing &&= manual;
    if (wild && !(manual && crash)) { stand(); crash.still(); settling = true; }
    wild = manual && !!crash;
    if (!wild && me.away > 0.5 && !home(people)) { me.speed = 0; moveCars(dt); return; } // no room there yet
    quiet = Math.max(0, quiet - dt);
    row = more.clear ?? null; gravity = more.gravity ?? 1;
    others = boxes.map((o) => ({ ...o, ...(o.s === undefined && route.find(o.u, o.v)), speed: o.speed ?? 0 }));
    bulk = others.map((o) => { const h = o.h - route.at(o.s)[2], c = Math.abs(Math.cos(h)), e = Math.abs(Math.sin(h)); return { ...o, long: o.long * c + o.wide * e, wide: o.long * e + o.wide * c, speed: o.speed * Math.cos(h) }; });
    moveCars(dt);
    if (stage === 'ride') time += dt;
    if (whistle > 0 && (whistle -= dt) <= 0) { score.shortcut.fine = FINE; score.points -= FINE; emit('caught', { fine: FINE }); }
    if (runner !== null) runner = Math.max(along - 13, Math.min(along - 1, runner + RUN * dt)); // they keep up, just out of your sight
    if (stage === 'board' || stage === 'leave') { waited += dt; me.speed = me.steer = wheel.at = wheel.go = pedal.at = pedal.go = me.slowing = me.turning = me.force = 0; if (waited > (stage === 'board' ? boarding : wild ? 0.9 : 2.4)) { if (stage === 'board' && drop - along < 120) drop += L; stage = stage === 'board' ? 'ride' : 'done'; waited = 0; late = false; runner = null; } return; }
    if (stage === 'done') { me.speed = me.force = me.turning = 0; return; }
    // The steering has weight: a key turns it smoothly, and a thumb that shakes does not shake it. It comes back slower than it goes
    const turned = clamp(hand.steer, -1, 1);
    me.steer = settle(wheel, turned, turned * wheel.at < 0 || Math.abs(turned) > Math.abs(wheel.at) ? 14 : manual ? 8 : 5, dt);
    const v0 = me.speed, bend = route.bend(me.s), [u0, w0, h0] = [me.u, me.v, me.h], road = route.at(me.s)[2], off = shortest(me.h - road), rest = left(), stops = hand.brake || hand.halt;

    let now;
    if (wild) wildly(dt, hand, people, more.push ?? 1); else {
    // How far you can go to either side: the edges, a little ahead too, and whoever is beside you
    const [a0, b0] = route.sides(me.s), [a1, b1] = route.sides(me.s + 2 + v0 * 0.5), extra = Math.abs(bend) * 0.9;
    let lo = Math.max(a0, a1), hi = Math.min(b0, b1) - KERB, may = hand.fast || manual ? FAST : CRUISE, first = null, free = may, behind = -BACKWARDS;
    const across = manual ? HALF.long * Math.abs(Math.sin(off)) + HALF.wide * Math.cos(off) : HALF.wide, near = manual ? 0.6 : 1.1, firm = manual ? 5.5 : 4.2; // in manual it brakes for you later, and it may stand across the road
    for (const o of bulk.length ? [...cars, ...bulk] : cars) {
      const ahead = route.driven(me.s, o.s, me.d);
      if (Math.abs(ahead) > 32) continue;
      const long = o.long + HALF.long, wide = o.wide + across + 0.22 + extra, apart = Math.abs(o.d - me.d);
      if (Math.abs(ahead) < long + 0.7 && apart > wide - 0.45) {
        if (o.d < me.d) lo = Math.max(lo, o.d + wide); else hi = Math.min(hi, o.d - wide);
        if (lo > hi && ahead > -1) free = Math.min(free, o.speed * 0.7 + 0.3); // no room for both: it goes first
      } else if (ahead > 0 && apart < wide) {
        const gap = ahead - long - near, cap = gap < 0 ? Math.max(0, o.speed + gap * 2) : Math.sqrt(o.speed ** 2 + 2 * firm * gap);
        if (cap < free) { free = cap; first = o; }
      } else if (Math.abs(ahead) < long + 3 && apart > wide - 0.45) { // not beside you yet, or not any more: it narrows your way little by little
        const loose = ((Math.abs(ahead) - long - 0.7) / 2.3) * 2.5;
        if (o.d < me.d) lo = Math.max(lo, o.d + wide - loose); else hi = Math.min(hi, o.d - wide + loose);
      }
      if (manual && ahead < 0 && apart < wide) behind = Math.max(behind, Math.min(0, (ahead + long + 0.5) * 1.5));
    }
    may = Math.min(may, free);
    // Hoot when you come up fast, and wave you on when you have followed for a while
    if (first && free < v0 - 1.2 && v0 > 4) say(first, 'Beep beep!');
    held = first && free < CRUISE - 1 && !stops && (!manual || hand.gas) ? held + dt : Math.max(0, held - dt * 2);
    if (held > 1.8) { held = 0; if (first.pace) { first.give = 6; quiet = 0; say(first, 'Go ahead'); } }
    // Slow into bends, and to a stop where somebody waits or gets out. In manual only as much as the bend needs, and the stop is up to you
    for (let m = 0; m <= 20; m += 2) { const b = Math.abs(route.bend(me.s + m)); may = Math.min(may, Math.sqrt(4.4 / Math.max(b, 0.005) + 2 * (manual ? 5 : 3) * m)); }
    if (manual && me.pushed) may = Math.min(may, Math.max(4.5, v0 - 3 * dt)); // it scrapes along the kerb
    if (!manual && Math.abs(off) > 0.62) may = Math.min(may, 2.5); // it takes over from you while you stand across the road
    if (!manual) may = Math.min(may, Math.sqrt(2 * 2.7 * Math.max(0, rest)) + 0.12);
    let person = false;
    const berth = shy > 1.5 ? (manual ? 0.05 : 0.4) : 0.75; // somebody stands close beside the way and does not move on: past them, slowly
    if (shy > 1.5) may = Math.min(may, 1.6);
    for (const [pu, pv] of people) {
      if (Math.abs(pu - u0) + Math.abs(pv - w0) > 24) continue;
      const q = route.find(pu, pv, me.s, 22), on = route.driven(me.s, q.s, me.d), by = Math.abs(q.d - me.d - 0.4 * on * clamp(off, -0.5, 0.5)) - across; // along the road, so not whoever stands on the outside of a bend
      if (manual && on < 0 && on > -5 && by < 0.35) behind = Math.max(behind, Math.min(0, (on + HALF.long + 0.7) * 1.5));
      if (on > 0 && on < 18 && by < 0.75) { person = true; if (by < berth) may = Math.min(may, Math.sqrt(2 * (manual ? 5.5 : 3.6) * Math.max(0, on - HALF.long - (manual ? 0.8 : 1.5)))); }
    }
    shy = !person ? 0 : v0 < 0.3 || shy > 1.5 ? shy + dt : shy;
    let go_round = null;
    if (!manual && bulk.length) { const [a, b] = route.sides(me.s + 4); go_round = past(me.s, me.d, HALF.wide, a, b - KERB, me.speed); if (go_round !== null && !person && first && first.pace === undefined) may = Math.max(may, 0.9); } // past what stands there it creeps, and stops only if it would touch
    wedged = clamp(wedged + (Math.abs(v0) < 0.15 && (backing || (!stops && (!manual || hand.gas))) ? dt : 0) - Math.abs(v0) * dt * 2, 0, 2); // inching along together is no way out either
    if (manual) drive(dt, hand, v0, may, behind); else {
    const to = hand.brake ? 0 : may, change = to - v0, hard = hand.brake && v0 > may ? HARD : v0 - may > 1 ? HARD : hand.brake ? BRAKE : 4.5;
    me.speed = v0 < 0 ? Math.min(0, v0 + 4 * dt) : Math.max(0, v0 + clamp(change, -hard * dt, GAIN * (1 - 0.45 * v0 / CRUISE) * dt));
    }
    me.slowing = v0 > 0.3 && me.speed < v0 - 0.4 * dt ? (v0 - me.speed) / dt : 0;

    // Steering: an angle to the road, less of it the less room there is on that side
    const v = Math.max(me.speed, 1.5), most = 0.55 - 0.17 * clamp(v / CRUISE, 0, 1), limit = (room) => (room > 0 ? Math.asin(clamp(room * 2.1 / v, 0, 0.5)) : -Math.asin(clamp(-room * 1.4 / v, 0, 0.35)));
    let want = me.steer * most - bend * me.speed * me.speed * 0.016; // in a bend it drifts out a little until you steer in
    if (go_round !== null && Math.abs(me.steer) < 0.3) want = clamp((go_round - me.d) * 0.5, -0.45, 0.45); // round it by itself
    if (rest < 26 && !manual) { const k = clamp((26 - rest) / 12, 0, 1); want += (clamp((a0 - me.d) * 0.22, -0.3, 0.3) - want) * k; } // to the kerb by itself
    if (lo > hi) lo = hi = (lo + hi) / 2;
    const asked = want; want = clamp(want, -limit(me.d - lo), limit(hi - me.d));
    const rate = manual ? steered(v0, lo, hi, off, bend, me.steer) : Math.abs(off) > 0.6 ? steered(v0, lo, hi, off, bend, -Math.sign(off)) : clamp(bend * me.speed / Math.max(0.5, 1 - bend * me.d) + clamp((want - off) * (want === asked && Math.abs(want) < Math.abs(off) && want * off >= 0 ? BACK : OUT), -SIDE / v, SIDE / v), -me.speed / 2.3, me.speed / 2.3);
    me.turning += (rate - me.turning) * Math.min(1, dt * 14);
    me.h += me.turning * dt;
    me.u += Math.cos(me.h) * me.speed * dt; me.v += Math.sin(me.h) * me.speed * dt;

    // Nothing is ever driven into. Turning back out of it is always allowed.
    now = box(me);
    const was = [u0, w0, h0, HALF.long, HALF.wide], touch = [...cars, ...others].some((o) => { if (Math.abs(o.u - me.u) + Math.abs(o.v - me.v) > 9 + o.long) return false; const g = gapOf(now, box(o)); return g < 0.12 && g < gapOf(was, box(o)); })
      , body = !touch && people.find(([pu, pv]) => { const p = [pu, pv, 0, 0.2, 0.2], g = gapOf(now, p); return g < 0.1 && g < gapOf(was, p); });
    if (touch || body) { me.u = u0; me.v = w0; me.h = h0; me.speed = me.turning = 0; }
    if (body) { // somebody stands so close that you cannot get by: over to the other side, a hand's width
      const way = (body[1] - w0) * Math.cos(h0) - (body[0] - u0) * Math.sin(h0) > 0 ? -0.35 * dt : 0.35 * dt;
      me.u -= Math.sin(h0) * way; me.v += Math.cos(h0) * way;
      if (cars.some((o) => !far(me, o) && gapOf(box(me), box(o)) < 0.1)) { me.u = u0; me.v = w0; }
    }
    // It cannot turn without rolling, and it cannot roll because something is too close: it edges out, sideways, straightens, or goes back a little
    jammed = manual || Math.abs(me.speed) > 0.12 || rest < 1 ? 0 : jammed + (stops || person ? 0 : dt); // a tap on the brake does not start it again
    if (jammed > 2.5 && !stops && !person) {
      const round = [...cars, ...others].filter((o) => Math.abs(o.u - me.u) + Math.abs(o.v - me.v) < 6 + o.long).map(box), at = [me.u, me.v, me.h], room = () => Math.min(0.5, ...round.map((o) => gapOf(box(me), o)), ...people.map(([pu, pv]) => (Math.abs(pu - me.u) + Math.abs(pv - me.v) < 4 ? gapOf(box(me), [pu, pv, 0, 0.2, 0.2]) : 9))), was = room(), [a, b] = route.sides(me.s), side = Math.sign((go_round ?? clamp(me.d, Math.min(lo, hi), hi)) - me.d); // side: where there is a way round
      let best = was + 1e-4, to = at;
      for (const x of [0, -0.4]) for (const y of [0, 0.4, -0.4]) for (const h of [0, 0.5]) {
        if ((y < 0 && me.d < a) || (y > 0 && me.d > b - KERB)) continue;
        me.u = at[0] + (Math.cos(road) * x - Math.sin(road) * y) * dt; me.v = at[1] + (Math.sin(road) * x + Math.cos(road) * y) * dt; me.h = at[2] - clamp(off, -h * dt, h * dt);
        const free = room(), now = free + (h ? 5e-4 : 0) - (x ? 5e-4 : 0) + (y * side > 0 && free > Math.min(0.1, was - 1e-6) ? 0.03 : 0); if (now > best) { best = now; to = [me.u, me.v, me.h]; }
      }
      [me.u, me.v, me.h] = to;
    }
    if (settling) settling = !crash.settle(dt, others); // it stood across the road when you gave it back
    me.braked = !stops && (person || !!first) && v0 - me.speed > 3 * dt;
    }
    let at = route.find(me.u, me.v, me.s, 6), jumped = false;
    if (wild && ground && Math.abs(at.d) > 4.5) { const best = route.find(me.u, me.v); if (best.off < at.off - 1.5) { at = best; jumped = true; } } // across a square: you are at another part of the way round now
    const [a, b] = route.sides(at.s);
    if (!wild && (at.d < a - 0.15 || at.d > b + 0.15 - KERB)) { // the last word on the edges
      const s = route.wrap(me.s + (me.speed < 0 ? Math.min : Math.max)(route.ahead(me.s, at.s), me.speed * dt * 0.6)), d = clamp(at.d, a - 0.15, b + 0.15 - KERB); // always on along it, or the inside of a sharp bend would hold you
      const [u, w] = route.at(s, d), back = [u, w, me.h, HALF.long, HALF.wide];
      if (!cars.some((o) => !far(me, o) && gapOf(back, box(o)) < Math.min(0.05, gapOf(now, box(o))))) { me.u = u; me.v = w; at.s = s; at.d = d; }
    }
    onward(at.s, hypot(me.u - u0, me.v - w0), jumped);
    me.s = route.wrap(at.s); me.d = at.d; me.away = wild && ground ? Math.max(0, a - me.d, me.d - b) : 0;
    me.off = shortest(me.h - route.at(me.s)[2]);
    me.force = me.turning * me.speed; // sideways, for how it leans
    
    const d0 = me.d - route.sides(me.s)[0], to_go = left();
    if (!late && to_go < -BAY.along) { late = true; if (stage === 'pickup') runner = PICKUP; }
    if (late && to_go > -BAY.along) { late = false; runner = null; } // you went back
    me.inBay = wild ? to_go < BAY.before && to_go > -BAY.along : Math.abs(to_go) < BAY.along && d0 < BAY.aside && Math.abs(me.off) < 0.4;
    if (Math.abs(me.speed) >= 0.12) still = 0;
    if (manual ? (me.inBay || late) && Math.abs(me.speed) < 0.12 && !hand.gas && !(hand.brake && me.speed < 0) && !me.stun && (still += dt) > (Math.abs(to_go) < BAY.along || late ? 0.1 : 0.5) : to_go < 0.45 && Math.abs(me.speed) < 0.7) { me.speed = 0; waited = still = 0; boarding = 2.4 + (runner === null ? 0 : Math.max(0, along - runner - 3) / RUN); stage = stage === 'pickup' ? 'board' : 'leave'; }
  }
  // You hoot: whoever is right ahead of you makes room
  function hoot() {
    const o = cars.filter((q) => !q.loose && Math.abs(q.d - me.d) < q.wide + 0.9 && route.ahead(me.s, q.s) > 0 && route.ahead(me.s, q.s) < 16).sort((p, q) => route.ahead(me.s, p.s) - route.ahead(me.s, q.s))[0];
    if (o) o.give = 5;
  }
  return {
    me, cars, step, hoot, box, events, score, things, get now() { return crash?.time ?? 0; },
    guard: ground ? GAPS[guard][2] : null, // where on the divider the constable stands, u
    get stage() { return stage; }, get time() { return time; }, get waited() { return waited; }, get said() { return said; }, get steps() { return sums; },
    get late() { return late; }, get runner() { return runner; }, get boarding() { return boarding; },
    get rest() { return goal() === null ? 0 : manual ? left() : Math.max(0, left()); }, // metres to go. In manual below 0 when you are past it, and then you stop anywhere
    stops: { pickup: PICKUP % L, drop: DROP % L }, keep: [PICKUP % L, DROP % L],
  };
}
