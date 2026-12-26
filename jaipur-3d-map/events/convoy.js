// A VIP comes through. A whistle, a constable with his arm up, everybody stands, and far too many white cars pass. The last is empty.
import { clamp, near, put, person, dodge, walk, boxOf, gapOf, mine, HALF, EDGE, PASS } from './common.js';

const CARS = 9, GAP = 7.3, FAST = 16, LONG = 2.3, WIDE = 0.92, BLOCKED = 7.4; // GAP: from one car to the next. BLOCKED: the longest you stand

export const convoy = {
  kind: 'convoy', lead: 0, comes: true, alone: true,
  fits: (route, s) => [12, 20, 28].every((m) => { const [a, b] = route.sides(s + m); return b - a > 3.5 && Math.abs(route.bend(s + m)) < 0.045; }),
  make(w) {
    const { route, me } = w, at = me.s + Math.max(20, 9 + me.speed * me.speed / 7 + me.speed * 0.6), [a, b] = route.sides(at);
    const police = person(w, 'police', at, a - EDGE - 0.5, Math.PI, { pose: 'halt' }), stop = { long: 0.45, wide: (b - a) / 2 + EDGE };
    let side = me.d > (a + b) / 2 + 0.4 ? -1 : 1, clock = 0, over = false, passed = 0, seen = false;
    const lane = (s) => { const [l, r] = route.sides(s); return side > 0 ? r + EDGE - WIDE - 0.08 : l - EDGE + WIDE + 0.08; };
    const cars = Array.from({ length: CARS }, (_, k) => { const s = me.s - 22 - k * GAP - (k === CARS - 1 ? 5 : 0); return put(route, { what: 'suv', kind: 'convoy', s, d: lane(s), turn: 0, y: 0, long: LONG, wide: WIDE, body: 0, speed: FAST, go: 0, look: k ? (k === CARS - 1 ? 1 : 0) : 2, seed: k }); }); // look 2: the one with the lights on its roof, 1: the empty one
    w.hear('whistle', police, 1);
    return {
      kind: 'convoy', actors: [police, ...cars], first: police, long: 0, get s() { return at; }, cars,
      get clear() { return over && route.ahead(me.s, cars.at(-1).s) > 60 ? null : { side, from: route.wrap(me.s - 40), to: route.wrap(at + 30) }; }, // traffic has to keep out of this row
      get gone() { return over && cars.every((c) => Math.abs(route.ahead(me.s, c.s)) > 95 || route.ahead(me.s, c.s) < -14) && Math.abs(route.ahead(me.s, police.s)) > 14; },
      boxes() {
        const list = cars.map((c) => boxOf(c, 'convoy', false));
        if (!over) { const d = (a + b) / 2, [u, v, h] = route.at(at, d); list.push({ u, v, h, s: route.wrap(at), d, ...stop, speed: 0, kind: 'police', soft: true, wait: true }); } else list.push(boxOf(police, 'police', true));
        return list;
      },
      horn() {},
      step(dt) {
        clock += dt;
        if (clock < 1.6 || (clock > 2.4 && clock < 3.4)) w.hear('whistle', police, 1);
        if (!dodge(w, police, dt)) walk(w, police, at, over ? a - EDGE - 0.7 : side > 0 ? a + 0.5 : b - 0.5, over ? 1.6 : 3, dt, over ? null : Math.PI);
        police.pose = over ? (Math.abs(police.pace) > 0.1 ? 'easy' : 'wave') : 'halt';
        if (cars[0].go === 0 && route.ahead(me.s, cars[0].s) < -9) { const [l, r] = route.sides(me.s); if (side > 0 && r + EDGE - 2 * WIDE - 0.1 - PASS < me.d && l - EDGE + 2 * WIDE + 0.1 + PASS < me.d) side = -1; } // on whichever side of you there is room
        cars.forEach((c, k) => {
          const ahead = route.ahead(c.s, me.s), over_ = Math.abs(me.d - c.d) < WIDE + HALF.wide + 0.12, room = ahead - LONG - HALF.long - 0.8, before = cars[k - 1];
          let to = c.by && route.ahead(at, c.s) > 0 ? FAST * 1.35 : FAST;
          if (over_ && ahead > 0 && ahead < 40) to = Math.min(to, room < 0 ? 0 : Math.sqrt(2 * 9 * room)); // you are in the way
          if (before) { const gap = route.ahead(c.s, before.s) - 2 * LONG - 0.9; to = Math.min(to, gap < 0 ? 0 : Math.sqrt(before.speed ** 2 + 2 * 8 * gap)); }
          c.speed += clamp(to - c.speed, -14 * dt, 5 * dt);
          const was = [c.s, c.d], held = Math.abs(ahead) < 8 ? gapOf(mine(me), c) : 9; c.s += c.speed * dt; c.jam = held < 0.4 ? Math.min(0.55, (c.jam ?? 0) + 0.4 * dt) : Math.max(0, (c.jam ?? 0) - 0.1 * dt); /* you are right beside it: a little farther over */ c.d = near(c.d, lane(c.s) + side * c.jam, dt * Math.max(c.speed / 9, c.jam ? 0.5 : 0)); if (before && route.ahead(c.s, before.s) < 2 * LONG + 0.3) { c.s = before.s - 2 * LONG - 0.3; c.speed = Math.min(c.speed, before.speed); } put(route, c); c.go += c.speed * dt;
          // Never into you: not sideways, and if that is not enough, not ahead either
          const into = () => { const now = gapOf(mine(me), c); return now < 0.01 && now < held - 1e-6; };
          if (held < 1 && into()) { c.d = was[1]; put(route, c); if (into()) { [c.s, c.d] = was; c.speed = 0; put(route, c); } }
          if (Math.abs(ahead) < 40) w.hear('siren', c, k ? 0.4 : 1);
          if (!c.by && route.ahead(me.s, c.s) > 0) { c.by = true; passed++; if (!seen) { seen = true; w.say(c, 'convoy-cars'); } if (c.look === 1) w.say(c, 'convoy-empty'); }
        });
        if (!over && ((clock > BLOCKED) || (passed === CARS && route.ahead(at, cars.at(-1).s) > 2) || route.ahead(at, me.s) > 1)) { over = true; w.say(police, 'convoy-over'); }
      },
    };
  },
};
