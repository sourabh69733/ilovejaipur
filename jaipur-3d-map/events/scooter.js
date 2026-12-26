// A scooter on the wrong side of the road, straight at you, with four grown-ups and a fridge or a mattress on it. It always gets past.
import { clamp, near, put, boxOf, gapOf, mine, HALF, EDGE, PASS } from './common.js';

const PACE = 6.5, LONG = 1.12;

export const scooter = {
  kind: 'scooter', lead: 88, comes: true,
  fits: (route, s) => { const [a, b] = route.sides(s); return b - a > 2.6; },
  make(w, s) {
    const { route, rnd } = w, load = rnd() < 0.5 ? 'fridge' : 'mattress', WIDE = load === 'fridge' ? 0.5 : 0.66;
    const it = put(route, { what: 'scooter', kind: 'scooter', load, s, d: 0.2, turn: Math.PI, y: 0, long: LONG, wide: WIDE, body: 0.4, speed: PACE, go: 0, lean: 0, seed: rnd() });
    const riders = [0, 1, 2, 3].map((k) => ({ what: 'person', role: 'rider', k, pose: k ? (load === 'mattress' ? 'hold' : 'sit') : 'steer', y: 0.38, s, d: 0, u: 0, v: 0, h: 0, turn: 0, pace: 0, long: 0, wide: 0, body: 0, seed: (k * 0.23 + it.seed) % 1, fled: 0 }));
    let side = 0, hooted = false, past = false, jam = 0;
    const seat = () => riders.forEach((p, k) => { const m = 0.2 - k * 0.3; Object.assign(p, { y: 0.38 + it.y, s: it.s, d: it.d, h: it.h, u: it.u + Math.cos(it.h) * m, v: it.v + Math.sin(it.h) * m, lean: it.lean }); });
    seat();
    return {
      kind: 'scooter', actors: [it, ...riders], first: it, get s() { return it.s; }, long: 0,
      boxes: () => [boxOf(it, 'scooter', true, { speed: -it.speed })],
      horn() {},
      step(dt) {
        const { me } = w, ahead = route.ahead(me.s, it.s), room = ahead - LONG - HALF.long, need = WIDE + PASS + 0.1 + Math.min(jam, 2) * 0.35, [a, b] = route.sides(it.s), lo = a - EDGE - 0.9, hi = b + EDGE - WIDE - 0.1;
        const free = (way) => (way > 0 ? hi - (me.d + need) : me.d - need - lo); // metres left over on that side of you
        if (room > 0 && room < 30 && (!side || free(side) < -0.05)) side = Math.abs(free(1) - free(-1)) < 0.6 && it.d !== me.d ? (it.d > me.d ? 1 : -1) : free(1) > free(-1) ? 1 : -1;
        if (!hooted && ahead < 55) { hooted = true; w.hear('horn', it, 1); }
        if (ahead < 30 && ahead > 0) w.hear('horn', it, 0.8);
        const goal = side && ahead > -3 ? clamp(me.d + side * need, lo, hi) : clamp(0.2 + (w.calm ? 0 : Math.sin(it.go * 0.35) * 0.35), lo, hi), apart = Math.abs(it.d - me.d) >= WIDE + PASS - 0.05;
        const to = apart || room < -1 ? (Math.abs(room) < 12 ? 4.5 : PACE) : room < 0.5 ? 0 : Math.min(PACE, Math.sqrt(2 * 4 * (room - 0.5)));
        it.speed += clamp(to - it.speed, -9 * dt, 3 * dt);
        const was = [it.s, it.d], { turn } = it, held = gapOf(mine(me), it), beside = room < 0.1 && ahead > -LONG - HALF.long - 0.1, d = near(it.d, goal, dt * (side ? 2.1 : 0.5));
        jam = it.speed < 0.2 && ahead > -LONG ? jam + dt : Math.max(0, jam - dt * 2);
        it.s -= jam > 1 ? -1.3 * dt : it.speed * dt; /* nose to nose: feet on the ground, and back a little */ it.d = beside && Math.abs(d - me.d) < Math.abs(it.d - me.d) ? it.d : d;
        const over = Math.abs(it.d - me.d) < WIDE + HALF.wide + 0.04;
        if (over && route.ahead(me.s, it.s) < LONG + HALF.long + 0.12 && route.ahead(me.s, it.s) > 0) { it.s = was[0]; it.speed = 0; }
        it.lean = near(it.lean, clamp((it.d - was[1]) / dt * 0.09, -0.2, 0.2), dt * 0.8); it.go += it.speed * dt;
        it.turn = Math.PI - clamp((it.d - was[1]) / dt / Math.max(it.speed, 3), -0.35, 0.35);
        put(route, it);
        const into = () => { const now = gapOf(mine(me), it); return now < 0.04 && now < held - 1e-6; }; // never into you: straight to the side then, or not at all
        if (into()) { const { d: aside } = it; Object.assign(it, { s: was[0], d: aside, turn: Math.PI, speed: 0 }); put(route, it); if (into()) { [it.s, it.d] = was; it.turn = turn; put(route, it); } }
        it.y = near(it.y, it.d < a - EDGE + 0.1 ? 0.14 : 0, dt * 0.8); // over the kerb if there is no other way
        seat();
        if (!past && ahead < -2) { past = true; w.say(it, 'scooter-past'); }
      },
    };
  },
};
