// A VIP comes through. A whistle, a constable with his arm up, everybody stands, and far too many white cars pass. The last is empty.
// One of the drivers is asleep, so there is a gap: steer into it and you are through, and that has a price. An ambulance comes behind.
import { clamp, near, put, person, dodge, stuck, clearOff, walk, boxOf, gapOf, mine, HALF, EDGE, PASS } from './common.js';

const CARS = 7, SLEEPS = 3, HOLE = 48, GAP = 7.3, FAST = 16, LONG = 2.3, WIDE = 0.92, BLOCKED = 7.4; // GAP: from one car to the next, HOLE: before the one that sleeps. BLOCKED: the longest you stand

export const convoy = {
  kind: 'convoy', lead: 0, comes: true, alone: true,
  fits: (route, s) => [0, 12, 20, 28, 36].every((m) => { const [a, b] = route.sides(s + m); return b - a > 3.3 && Math.abs(route.bend(s + m)) < 0.065; }),
  make(w) {
    const { route, me } = w, at = me.s + Math.max(20, 9 + me.speed * me.speed / 7 + me.speed * 0.6), [a, b] = route.sides(at);
    const police = person(w, 'police', at, a - EDGE - 0.5, Math.PI, { pose: 'halt' }), stop = { long: 0.45, wide: (b - a) / 2 + EDGE };
    let side = me.d > (a + b) / 2 + 0.4 ? -1 : 1, clock = 0, over = false, passed = 0, seen = false, line = at, from = null, cut = 0, held = 0, on = 0, ran = false;
    const lane = (s, side_ = side) => { const [l, r] = route.sides(s); return side_ > 0 ? r + EDGE - WIDE - 0.08 : l - EDGE + WIDE + 0.08; };
    const cars = Array.from({ length: CARS + 1 }, (_, k) => { const s = me.s - 20 - k * GAP - (k >= SLEEPS ? HOLE - GAP : 0) - (k >= CARS - 1 ? 5 : 0) - (k === CARS ? 8 : 0); return put(route, { what: 'suv', kind: k < CARS ? 'convoy' : 'ambulance', s, d: lane(s), turn: 0, y: 0, long: LONG, wide: WIDE, body: 0, speed: FAST, go: 0, look: { 0: 2, [CARS - 1]: 1, [CARS]: 3 }[k] ?? 0, seed: k }); }), last = cars[CARS - 1], help = cars[CARS]; // look 2: the one with the lights on its roof, 1: the empty one, 3: the ambulance
    // The gap is beside you: the car before it has passed, and the one that slept is not here yet
    const open = () => !over && route.ahead(me.s, cars[SLEEPS - 1].s) > LONG + HALF.long + 0.2 && route.ahead(cars[SLEEPS].s, me.s) > LONG + HALF.long + 7;
    // The ambulance: heard, then past you if its row is free. Stay in that row and you hold up all of them, until they try the other side
    let told = 0, holds = false;
    function help_(ahead, dt) {
      if (help.by) return;
      if (!told && ahead > 0 && ahead < 45) { told = 1; w.say(help, 'ambulance'); }
      if (holds) held += dt;
      if (told === 1 && held > 2) { told = 2; w.say(help, 'ambulance-held'); for (const c of cars) if (!c.by) c.side = -side; }
      if (route.ahead(me.s, help.s) > 0) { help.by = true; if (told === 1) w.say(help, 'ambulance-through'); }
    }
    w.hear('whistle', police, 1);
    return {
      kind: 'convoy', actors: [police, ...cars], first: police, long: 0, get s() { return at; }, cars, get open() { return open() ? side : 0; }, // open: the side to steer to, while the gap is there
      get clear() { return over && route.ahead(me.s, cars.at(-1).s) > 60 ? null : { side, from: route.wrap(me.s - 40), to: route.wrap(at + 30) }; }, // traffic has to keep out of this row
      get gone() { return over && cars.every((c) => Math.abs(route.ahead(me.s, c.s)) > 95 || route.ahead(me.s, c.s) < -14) && Math.abs(route.ahead(me.s, police.s)) > 14; },
      boxes() {
        const list = cars.map((c) => boxOf(c, c.kind, c === help)); // nobody crashes into an ambulance
        if (!over) { const d = (a + b) / 2, [u, v, h] = route.at(line, d); list.push({ u, v, h, s: route.wrap(line), d, ...stop, speed: 0, kind: 'police', soft: true, wait: true }); } else list.push(boxOf(police, 'police', true));
        return list;
      },
      horn() {},
      step(dt) {
        clock += dt;
        if (clock < 1.6 || (clock > 2.4 && clock < 3.4) || (cut && clock - cut < 1.8)) w.hear('whistle', police, 1);
        // He looks after the cars and steps on a little, so there is room to steer. Whoever does is through, and everybody has seen it
        if (open() && route.ahead(me.s, at) < 18) {
          if (from === null) { from = me.d; line = at + 2.6; w.say(police, 'convoy-gap'); }
          if ((me.d - from) * side > 0.3 && route.ahead(me.s, line) < HALF.long + 4) { over = true; cut = clock; w.say(police, 'convoy-cut'); w.hear('horn', cars[SLEEPS], 1); }
        }
        if (over && stuck(w, police.s)) clearOff(w, police, police.d > me.d ? 1 : -1, dt); else if (!dodge(w, police, dt)) walk(w, police, at + on, over ? a - EDGE - 0.7 : side > 0 ? a + 0.5 : b - 0.5, over ? 1.6 : 3, dt, over ? null : Math.PI);
        if (over && !police.pace && Math.abs(police.d - a + EDGE + 0.7) > 0.3) on = Math.min(6, on + 2 * dt); // you are between him and the kerb: on along the road first
        police.pose = over && !(cut && clock - cut < 2.5) ? (Math.abs(police.pace) > 0.1 ? 'easy' : 'wave') : 'halt';
        if (cars[0].go === 0 && route.ahead(me.s, cars[0].s) < -9) { const [l, r] = route.sides(me.s); if (side > 0 && r + EDGE - 2 * WIDE - 0.1 - PASS < me.d && l - EDGE + 2 * WIDE + 0.1 + PASS < me.d) side = -1; } // on whichever side of you there is room
        holds = over && Math.abs(me.d - lane(me.s)) < WIDE + HALF.wide + 0.12 && cars.some((c) => { const back = route.ahead(c.s, me.s); return !c.by && back > 0 && back < 13 && c.speed < me.speed + 4; });
        cars.forEach((c, k) => {
          const ahead = route.ahead(c.s, me.s), over_ = Math.abs(me.d - c.d) < WIDE + HALF.wide + 0.12, room = ahead - LONG - HALF.long - 0.8, before = cars[k - 1];
          let to = c.by && route.ahead(at, c.s) > 0 ? FAST * 1.8 : Math.max(c === help ? FAST * 1.2 : FAST, over ? me.speed + 11 : 0);
          if ((clock > 20 || ran) && ahead > 0) to = 2; // you never let them by, or drove on past the constable: they give up
          if (over_ && ahead > 0 && ahead < 40) to = Math.min(to, room < 0 ? 0 : Math.sqrt(2 * 9 * room)); // you are in the way
          if (before) { const gap = route.ahead(c.s, before.s) - 2 * LONG - 0.9; to = Math.min(to, gap < 0 ? 0 : Math.sqrt(before.speed ** 2 + 2 * 8 * gap)); }
          c.speed += clamp(to - c.speed, -14 * dt, (c.by ? 9 : 5) * dt);
          const was = [c.s, c.d], held = Math.abs(ahead) < 8 ? gapOf(mine(me), c) : 9; c.s += c.speed * dt; c.jam = held < 0.4 ? Math.min(1.5, (c.jam ?? 0) + 0.4 * dt) : Math.max(0, (c.jam ?? 0) - 0.1 * dt); /* you are right beside it: a little farther over */ c.d = near(c.d, lane(c.s, c.side) + (c.side ?? side) * c.jam, dt * Math.max(c.speed / 9, c.jam ? 0.5 : 0)); if (before && route.ahead(c.s, before.s) < 2 * LONG + 0.3) { c.s = before.s - 2 * LONG - 0.3; c.speed = Math.min(c.speed, before.speed); } put(route, c); c.go += c.speed * dt;
          // Never into you: not sideways, and if that is not enough, not ahead either
          const into = () => { const now = gapOf(mine(me), c); return now < 0.01 && now < held - 1e-6; };
          if (held < 1 && into()) { c.d = was[1]; put(route, c); if (into()) { [c.s, c.d] = was; c.speed = 0; put(route, c); } }
          if (Math.abs(ahead) < 40) w.hear('siren', c, c === help ? 1 : k ? 0.4 : 0.8);
          if (c === help) { help_(ahead, dt); return; }
          if (!c.by && route.ahead(me.s, c.s) > 0) { c.by = true; passed++; if (!seen) { seen = true; w.say(c, 'convoy-cars'); } if (c.look === 1) w.say(c, 'convoy-empty'); }
        });
        if (!over && ((clock > BLOCKED) || (passed === CARS && route.ahead(at, last.s) > 2) || route.ahead(line, me.s) > 1)) { over = true; ran = passed < CARS && route.ahead(line, me.s) > 1; w.say(police, 'convoy-over'); }
      },
    };
  },
};
