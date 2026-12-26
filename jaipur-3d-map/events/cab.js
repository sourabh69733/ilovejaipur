// The rare one, and nobody says a word about it: an e-rickshaw comes the wrong way along the kerb. A monkey drives. The astronaut stands
// in the back with his head out through the roof, and salutes. No moment goes out for it, on purpose: whoever sees it may wonder.
import { clamp, near, put, careful, boxOf, EDGE, PASS } from './common.js';

const LONG = 1.42, WIDE = 0.56, PACE = 2.6;

export const cab = {
  kind: 'cab', lead: 72, rare: true,
  fits: (route, s) => [0, 8, 16, 24, 32, 40, 48, 56, 64, 72].every((back) => { const [a, b] = route.sides(s - back); return b - a > 3.2 && Math.abs(route.bend(s - back)) < 0.07; }), // all the way to you: in a narrow bend nobody gets past anybody
  make(w, s) {
    let up = 0; // metres it is over the kerb, to get past you
    const { route, rnd } = w, side = w.me.d > 0 ? -1 : 1, kerb = (at) => route.sides(at)[side < 0 ? 0 : 1] + side * (EDGE - WIDE - 0.12 + up);
    const it = put(route, { what: 'erickshaw', kind: 'cab', s, d: kerb(s), turn: Math.PI, y: 0, long: LONG, wide: WIDE, body: 0, speed: PACE, go: 0, brakes: 0, seed: rnd() });
    const on = (what, m, y, more) => ({ what, m, up: y, y, s, d: 0, u: 0, v: 0, h: 0, pace: 0, step: 0, long: 0, wide: 0, body: 0, riding: true, seed: rnd(), ...more });
    const crew = [on('monkey', 0.3, 0.66, { sits: 1, has: null }), on('astronaut', -0.62, 0.4, { hop: 0, salute: 0 })];
    const seat = () => { for (const p of crew) Object.assign(p, { y: p.up + it.y, s: it.s, d: it.d, h: it.h, u: it.u + Math.cos(it.h) * p.m, v: it.v + Math.sin(it.h) * p.m }); };
    seat();
    return {
      kind: 'cab', actors: [it, ...crew], first: it, get s() { return it.s; }, long: 0,
      boxes: () => [boxOf(it, 'cab', true, { speed: -it.speed })],
      horn() {},
      step(dt) {
        const ahead = route.ahead(w.me.s, it.s), near_ = ahead > -3 && ahead < 9 && Math.abs(w.me.d - it.d) < WIDE + PASS + 0.25;
        up = near(up, near_ ? 1.3 : 0, (near_ || ahead < -4 || ahead > 9 ? 1.1 : 0) * dt); it.y = near(it.y, up > 0.25 ? 0.14 : 0, dt * 0.8);
        it.speed += clamp(PACE - it.speed, -6 * dt, 2 * dt);
        if (!careful(w, it, (o) => { o.s -= o.speed * dt; o.d = kerb(o.s); }, 0.15)) { it.speed = 0; careful(w, it, (o) => { o.d = kerb(o.s); }, 0.02); } // you stand in its way: it waits
        it.brakes = it.speed ? 0 : 1; it.go += it.speed * dt;
        crew[1].salute = clamp(crew[1].salute + (ahead < 30 ? 1 : -1) * 2.5 * dt, 0, 1);
        if (Math.abs(ahead) < 12) w.hear('chatter', it, 0.5);
        seat();
      },
    };
  },
};
