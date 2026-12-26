// A pothole as big as a pond, with a man in an astronaut suit beside it, who salutes. Drive through it and gravity is low for a moment.
// After a protest on a road in Jaipur in August 2026.
import { clamp, near, put, person, dodge, stuck, clearOff, across, boxOf, seenFrom, EDGE, HALF } from './common.js';

const LONG = 1.9, WIDE = 1.25, MOON = 2.4, G = 1.62; // half of the hole, seconds of low gravity, and how low

export const pothole = {
  kind: 'pothole', lead: 48,
  fits: (route, s) => { const [a, b] = route.sides(s); return b - a > 3.2 && Math.abs(route.bend(s)) < 0.05; },
  make(w, s) {
    const { route, rnd } = w, [a, b] = route.sides(s), side = rnd() < 0.5 ? -1 : 1, d = clamp((a + b) / 2 - side * 0.35, a + 0.4, b - 0.4);
    const hole = put(route, { what: 'hole', kind: 'pothole', s, d, turn: rnd() * 0.3, y: 0, long: LONG, wide: WIDE, body: 0, seed: rnd(), stir: 0 });
    const home = side > 0 ? Math.min(b + EDGE - 0.45, d + WIDE + 0.75) : Math.max(a - EDGE + 0.45, d - WIDE - 0.75);
    const man = person(w, 'astronaut', s + 0.9, home, Math.PI, { what: 'astronaut', long: 0.36, wide: 0.4, body: 0.3, salute: 0, hop: 0 });
    const drops = Array.from({ length: 18 }, () => ({ what: 'drop', u: 0, v: 0, y: -9, h: 0, s, d, vu: 0, vv: 0, vy: 0, body: 0, long: 0, wide: 0 }));
    let through = false, saluted = false, off = false, moon = 0, up = 0, rise = 0;
    return {
      kind: 'pothole', actors: [hole, man, ...drops], first: man, get s() { return hole.s; }, long: 0,
      get gravity() { return moon > 0 ? 0.17 : 1; }, get lift() { return up; },
      get gone() { return through && moon <= 0 && route.ahead(w.me.s, hole.s) < -14; },
      boxes: () => [boxOf(man, 'astronaut', true)],
      horn() {},
      step(dt) {
        const { me, calm } = w, ahead = route.ahead(me.s, s), [x, y] = seenFrom(me, hole.u, hole.v);
        hole.stir = Math.max(0, hole.stir - dt * 0.4);
        // He walks as on the moon
        man.hop += dt * (calm ? 0.35 : 0.8);
        const fled = dodge(w, man, dt);
        off ||= stuck(w, man.s); // he is why nobody gets by
        if (off && !fled) clearOff(w, man, side, dt);
        if (!fled) { if (!off) across(w, man, home, 0.7, dt); man.turn += (Math.PI + (ahead < 0 ? Math.PI : 0) - man.turn) * Math.min(1, dt * 2); put(route, man); }
        man.y = Math.max(0, Math.sin(man.hop * Math.PI)) * (calm ? 0.05 : man.fled ? 0.5 : ahead < 24 ? 0 : 0.35);
        const salutes = ahead < 24 && ahead > -10 && !fled;
        man.salute = near(man.salute, salutes ? 1 : 0, dt * 2.5);
        if (salutes && !saluted) { saluted = true; w.say(man, 'pothole-salute'); }
        if (!through && Math.abs(x) < LONG + 0.5 && Math.abs(y) < WIDE + 0.35 && Math.abs(me.speed) > 1.2) {
          through = true; moon = MOON; rise = clamp(Math.abs(me.speed) * 0.21, 0.5, 1.75) * (calm ? 0.35 : 1); hole.stir = 1;
          w.say(man, 'pothole-moon'); w.hear('splash', hole, 1);
          for (const q of drops) { const turn = rnd() * Math.PI * 2, out = 0.5 + rnd() * 1.5; Object.assign(q, { u: hole.u + Math.cos(turn) * 0.9, v: hole.v + Math.sin(turn) * 0.9, y: 0.05, vu: Math.cos(turn) * out + Math.cos(me.h) * me.speed * 0.45, vv: Math.sin(turn) * out + Math.sin(me.h) * me.speed * 0.45, vy: (1 + rnd() * 1.4) * (calm ? 0.4 : 1) }); }
        }
        moon = Math.max(0, moon - dt);
        if (moon || up > 0) { up = Math.max(0, up + rise * dt); rise -= G * dt; if (!up && rise < 0) rise = moon > 0.7 ? -rise * 0.45 : 0; if (moon <= 0) up = near(up, 0, dt * 3); }
        for (const q of drops) if (q.y > -1) { q.u += q.vu * dt; q.v += q.vv * dt; q.y += q.vy * dt; q.vy -= G * dt; if (q.y < 0) q.y = -9; }
        if (!through && ahead < -HALF.long - LONG) { through = true; moon = 0; } // you went round it
      },
    };
  },
};
