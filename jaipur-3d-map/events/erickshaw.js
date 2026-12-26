// An e-rickshaw that dawdles in the middle, stops dead for a passenger, talks about the fare, and dawdles on.
import { clamp, near, put, person, dodge, walk, careful, stuck, boxOf, EDGE, HALF, PASS } from './common.js';

const LONG = 1.42, WIDE = 0.56, ON = 13; // ON: metres it goes before it stops

export const erickshaw = {
  kind: 'erickshaw', lead: 46,
  fits: (route, s) => [0, ON, ON + 14, ON + 30].every((m) => { const [a, b] = route.sides(s + m); return b - a > 3 && Math.abs(route.bend(s + m)) < 0.06; }),
  make(w, s) {
    const { route, rnd } = w, stopAt = s + ON, [a, b] = route.sides(stopAt), d = clamp((a + b) / 2 + 0.1, a, b);
    const it = put(route, { what: 'erickshaw', kind: 'erickshaw', s, d, turn: 0, y: 0, long: LONG, wide: WIDE, body: 0, speed: 2.4, go: 0, brakes: 0, seed: rnd() });
    const seat = (role, m, x, more) => ({ what: 'person', role, m, x, pose: 'sit', y: 0.24, s, d, u: 0, v: 0, h: 0, turn: 0, pace: 0, long: 0, wide: 0, body: 0, seed: rnd(), fled: 0, ...more });
    const inside = [seat('driver', 0.42, 0, { pose: 'steer' }), seat('rider', -0.62, -0.22)], fare = person(w, 'fare', stopAt + 0.2, a - EDGE - 0.45, Math.PI / 2, { pose: 'hail' });
    let state = 'dawdles', clock = 0, aboard = false, side = -1, held = 0;
    const kerb = () => route.sides(it.s)[side < 0 ? 0 : 1] + side * 0.35;
    const sit = () => { for (const p of aboard ? [...inside, fare] : inside) Object.assign(p, { s: it.s, d: it.d, h: it.h, u: it.u + Math.cos(it.h) * p.m - Math.sin(it.h) * p.x, v: it.v + Math.sin(it.h) * p.m + Math.cos(it.h) * p.x }); };
    sit();
    return {
      kind: 'erickshaw', actors: [it, ...inside, fare], first: it, get s() { return it.s; }, long: 0,
      boxes: () => [boxOf(it, 'erickshaw', false), ...(aboard ? [] : [boxOf(fare, 'fare', true)])],
      horn() {},
      step(dt) {
        const { me } = w, ahead = route.ahead(me.s, it.s), left = route.ahead(it.s, stopAt);
        clock += dt;
        let to = 2.4;
        held = ahead > 0 && ahead < 9 && Math.abs(me.speed) < 3.6 && Math.abs(me.d - it.d) < WIDE + PASS ? held + dt : 0; // you still wait behind it
        if (state === 'goes' && (clock < 0.1 || held > 1.2)) { side = me.d > it.d ? -1 : 1; if (held > 1.2) { clock = 1; held = -1.5; } }
        if (state === 'dawdles' && (left < 0.6 || (ahead > 0 && ahead < 11))) { state = 'stands'; clock = 0; w.say(it, 'erickshaw-stop'); w.hear('horn', it, 0.6); }
        if (state === 'stands') { to = 0; if (aboard ? clock > 1 : clock > 4.6) { state = 'goes'; clock = 0; w.say(it, 'erickshaw-go'); } }
        if (state === 'goes') to = clock < 3.5 ? 7 : Math.abs(it.d - kerb()) < 0.15 ? (stuck(w, it.s) ? 5 : 0) : 3.5; // on, and then to the side, so you get by
        it.brakes = to < it.speed - 0.1 || state === 'stands' ? 1 : 0;
        it.speed += clamp(to - it.speed, (state === 'stands' ? -11 : -4) * dt, 3 * dt);
        const goal = state === 'goes' && clock > 1.6 ? kerb() : it.d, was = it.d;
        if (!careful(w, it, (o) => { o.s += o.speed * dt; o.d = near(o.d, goal, dt * Math.min(1.1, o.speed * 0.35)); o.turn = Math.atan2((o.d - was) / dt, Math.max(o.speed, 3)); }, 0.1) && !careful(w, it, (o) => { o.s += o.speed * dt; }, 0.05)
          && !careful(w, it, (o) => { o.d += Math.sign(o.d - me.d) * 0.5 * dt; o.turn = near(o.turn, 0, dt); }, 0.02)) it.speed = 0; // or a little away from you
        it.go += it.speed * dt;
        if (!aboard) {
          if (!dodge(w, fare, dt)) {
            const blocked = ahead > HALF.long && ahead < 14 && Math.abs(me.speed) > 1.5 && me.d < it.d; // you come between them: not now
            if (state === 'stands' && !blocked) {
              fare.pose = 'easy';
              if (walk(w, fare, it.s - 0.6, it.d - WIDE - 0.42, 2.4, dt) < 0.12) { aboard = true; clock = 0; Object.assign(fare, { pose: 'sit', m: -0.62, x: 0.22, y: 0.24, turn: 0, pace: 0, long: 0, wide: 0, body: 0 }); }
            } else if (state === 'goes') { fare.pose = 'hail'; walk(w, fare, fare.s, a - EDGE - 0.45, 1.8, dt, Math.PI / 2); } else fare.pace = 0;
          }
        }
        sit();
      },
    };
  },
};
