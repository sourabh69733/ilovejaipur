// A cow in the lane. It never moves for you: you go round it, or you wait until it feels like leaving.
import { clamp, near, put, careful, stuck, boxOf, shortest, EDGE, PASS } from './common.js';

const LONG = 1.25, WIDE = 0.52, PACE = 1.15; // its box, a hand's width larger than the cow, and metres a second
const across = (turn) => LONG * Math.abs(Math.sin(turn)) + WIDE * Math.abs(Math.cos(turn));

export const cow = {
  kind: 'cow', lead: 48,
  fits: (route, s) => { const [a, b] = route.sides(s); return b - a > 2.9 && Math.abs(route.bend(s)) < 0.07; },
  make(w, s) {
    const { route, rnd } = w, [a, b] = route.sides(s), turn = (rnd() < 0.5 ? 0 : Math.PI) + (rnd() - 0.5) * 1.2, need = across(turn) + PASS + 0.3, side = rnd() < 0.5 ? -1 : 1;
    let d = (a + b) / 2 + (rnd() - 0.5) * 0.7; // in the middle, but one side stays wide enough to pass
    if (b - d < need && d - a < need) d = side > 0 ? b - need : a + need;
    const me = put(route, { what: 'cow', kind: 'cow', s, d, turn, y: 0, long: LONG, wide: WIDE, body: 0.36, lies: rnd() < 0.5 ? 1 : 0, pace: 0, step: 0, look: 0, chew: rnd() * 9, seed: rnd() });
    let state = 'stays', bored = 0, patience = 2.4 + rnd() * 1.6, way = 0, told = false, horns = 0;
    return {
      kind: 'cow', actors: [me], get s() { return me.s; }, first: me,
      boxes: () => [boxOf(me, 'cow', true)],
      horn() { if (route.ahead(w.me.s, me.s) < 25 && state === 'stays') { me.look = 0; horns = 2.5; w.say(me, 'cow-horn'); } },
      step(dt) {
        const ahead = route.ahead(w.me.s, me.s), waits = (ahead > 0 && ahead < 14) || stuck(w, me.s);
        me.chew += dt; horns = Math.max(0, horns - dt); me.pace = 0;
        // It looks at you, slowly. After a hoot it looks the other way
        const du = w.me.u - me.u, dv = w.me.v - me.v, to = Math.abs(ahead) < 20 ? clamp(shortest(Math.atan2(dv, du) - me.h), -1.1, 1.1) * (horns ? -0.8 : 1) : 0;
        me.look = near(me.look, to, dt * 0.9);
        if (state === 'stays') {
          if (waits && Math.abs(w.me.speed) < 2.5) { bored += dt; if (!told && bored > 0.8) { told = true; w.say(me, 'cow-wait'); w.hear('moo', me, 1); } }
          if (bored > patience) { state = 'leaves'; way = w.me.d > me.d ? -1 : 1; w.say(me, 'cow-leaves'); }
          return;
        }
        me.lies = near(me.lies, 0, dt / 0.9);
        if (me.lies > 0.02) return;
        const [a, b] = route.sides(me.s), goal = way < 0 ? a - EDGE - 0.9 : b + EDGE - WIDE - 0.05, rest = Math.abs(goal - me.d) < 0.05, want = rest ? (Math.cos(me.turn) > 0 ? 0 : Math.PI) : way * Math.min(1.15, Math.abs(goal - me.d) * 1.1 + 0.15); // straighter near the edge, so its nose stays on this side of it
        const turned = Math.abs(shortest(want - me.turn)) < 0.5, go = rest ? 0 : turned ? PACE : 0.35;
        const moved = (go || Math.abs(shortest(want - me.turn)) > 0.02) && (careful(w, me, (o) => { o.turn += clamp(shortest(want - o.turn), -2.2 * dt, 2.2 * dt); o.s += Math.cos(o.turn) * go * dt; o.d = near(o.d, goal, Math.abs(Math.sin(o.turn)) * go * dt); }, 0.15)
          || careful(w, me, (o) => { o.s += PACE * 1.7 * dt; o.d = near(o.d, goal, 0.7 * dt); }, 0.15)); // you stand too close for it to turn: on and aside first
        if (rest && way > 0 && stuck(w, me.s, 6)) way = -1; // by the divider it still takes half a lane: over to the footpath
        me.pace = moved ? Math.max(go, 0.5) : 0; me.step += me.pace * dt;
      },
    };
  },
};
