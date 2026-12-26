// A monkey that waits by the road, jumps onto your roof, takes the fare or the passenger's snack, and eats it on the kerb.
import { clamp, near, put, EDGE, shortest } from './common.js';

const ROOF = 1.8;

export const monkey = {
  kind: 'monkey', lead: 38,
  fits: (route, s) => Math.abs(route.bend(s)) < 0.05,
  make(w, s) {
    const { route, rnd } = w, takes = rnd() < 0.5 ? 'fare' : 'snack', out = (at) => route.sides(at)[0] - EDGE - 0.45;
    const it = put(route, { what: 'monkey', kind: 'monkey', s, d: out(s), turn: 1.2, y: 0.12, long: 0.35, wide: 0.25, body: 0, sits: 1, pace: 0, step: 0, has: '', seed: rnd() });
    let state = 'waits', clock = 0, from = null, to = null, done = false;
    const leap = (goal, seconds) => { const k = clamp(clock / seconds, 0, 1), arc = Math.sin(k * Math.PI) * (w.calm ? 0.35 : 0.8); it.u = from[0] + (goal[0] - from[0]) * k; it.v = from[1] + (goal[1] - from[1]) * k; it.y = from[2] + (goal[2] - from[2]) * k + arc; return k === 1; };
    const roof = () => [w.me.u - Math.cos(w.me.h) * 0.35, w.me.v - Math.sin(w.me.h) * 0.35, ROOF + (w.lift ?? 0)];
    const next = (name) => { state = name; clock = 0; from = [it.u, it.v, it.y]; };
    return {
      kind: 'monkey', actors: [it], first: it, get s() { return route.wrap(it.s); }, takes, long: 0,
      get riding() { return state === 'takes'; },
      boxes: () => [],
      horn() {},
      step(dt) {
        const { me } = w; clock += dt;
        if (state === 'waits') {
          if (route.ahead(me.s, it.s) < 7 && route.ahead(me.s, it.s) > -4) next('jumps');
        } else if (state === 'jumps') {
          it.sits = near(it.sits, 0, dt * 6); it.pace = 4; it.h = me.h - 1.2;
          if (leap(roof(), 0.65)) { next('takes'); w.say(it, 'monkey-on'); w.hear('chatter', it, 1); }
        } else if (state === 'takes') {
          [it.u, it.v, it.y] = roof(); it.h = me.h + Math.PI; it.pace = 0; it.sits = near(it.sits, 1, dt * 5);
          if (!done && clock > 1.1) { done = true; it.has = takes; w.say(it, `monkey-${takes}`); w.hear('chatter', it, 1); }
          if (clock > 2.1) { next('leaves'); const s1 = me.s + 5 + me.speed * 0.9, [u, v] = route.at(s1, out(s1)); to = [u, v, 0.12]; it.s = s1; it.d = out(s1); it.h = Math.atan2(v - it.v, u - it.u); }
        } else if (state === 'leaves') {
          it.sits = near(it.sits, 0, dt * 8); it.pace = 4;
          if (leap(to, 0.9)) { next('eats'); it.turn = shortest(it.h - route.at(it.s)[2]); }
        } else { it.pace = 0; it.sits = near(it.sits, 1, dt * 4); it.turn += shortest(1.4 - it.turn) * Math.min(1, dt * 4); put(route, it); }
        it.s = state === 'jumps' || state === 'takes' ? me.s : it.s; it.step += it.pace * dt;
      },
    };
  },
};
