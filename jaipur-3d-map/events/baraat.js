// A wedding procession over most of the road: dancing guests, a groom on a white mare who is late for his own wedding, lights and a
// brass band. At first there is no way through. Hoot on the beat three times and they dance you through, or wait: they open by themselves.
import { letBy, clamp, near, put, person, dodge, walk, boxOf, seenFrom, HALF, EDGE, gapOf, mine } from './common.js';

const BEAT = 0.6, OPEN = 1.5, PACE = 0.4, WAITS = 4.6; // seconds a beat, half the way they make for you, metres a second, and seconds until they open anyway
const GUESTS = [[0, -0.86], [0.3, -0.3], [0, 0.3], [0.5, 0.84], [2.1, -0.6], [2.5, 0.05], [5.2, -0.5], [6.6, 0.1]]; // metres on, and across: -1 left edge to 1 right
const BAND = [['drum', 9, -0.45], ['drum', 9, 0.4], ['horn', 10.6, -0.7], ['horn', 10.6, 0], ['horn', 10.6, 0.65], ['drum', 12.2, 0]];
const LAMPS = [[1.6, -1], [6, -1], [6.4, 1], [11, -1], [11.4, 1]];

export const baraat = {
  kind: 'baraat', lead: 52, BEAT,
  fits: (route, s) => [-6, 0, 8, 16, 24].every((m) => { const [a, b] = route.sides(s + m); return b - a > 3.8 && Math.abs(route.bend(s + m)) < 0.012; }),
  make(w, s) {
    const { route, rnd } = w, wide = (at) => { const [a, b] = route.sides(at); return [a - EDGE + 0.45, b + EDGE - 0.45]; }, over = (at, x) => { const [l, r] = wide(at); return (l + r) / 2 + x * (r - l) / 2; };
    const make = (role, m, x, more) => person(w, role, s + m, over(s + m, x), 0, { on: m, across: x, dance: Math.floor(rnd() * 4), ...more });
    const guests = GUESTS.map(([m, x], k) => make(k % 3 === 1 ? 'aunt' : 'guest', m, x)), band = BAND.map(([plays, m, x]) => make('band', m, x, { plays })), lamps = LAMPS.map(([m, x]) => make('lamp', m, x, { carries: 'lamp' }));
    const mare = put(route, { what: 'mare', kind: 'baraat', s: s + 4.4, d: 0, turn: 0, y: 0, long: 1.35, wide: 0.55, body: 0.4, pace: PACE, step: 0, on: 4.4, look: 0, seed: rnd() });
    let side = w.me.d > 0.6 ? -1 : 1, stuck = 0, after = 0, trail = 0, apart = OPEN, bolts = false; // the mare keeps to the side where you are not
    const hers = (at) => (bolts ? route.sides(at)[0] - EDGE - 1 : route.sides(at)[side < 0 ? 0 : 1] + side * 0.42);
    mare.d = hers(mare.s); put(route, mare);
    const groom = { what: 'person', role: 'groom', pose: 'ride', on: 4.4, s, d: 0, u: 0, v: 0, h: 0, turn: 0, y: 1.02, pace: 0, seed: 0.5, long: 0, wide: 0, body: 0, fled: 0 };
    const people = [...guests, ...band, ...lamps];
    let on = 0, open = 0, opened = false, waited = 0, hits = 0, last = -9, middle = 0, greeted = false, held = false, clock = 0;
    const lead = { u: 0, v: 0, kind: 'baraat', s, d: 0 }; // where the noise comes from
    const event = {
      kind: 'baraat', actors: [...people, mare, groom], first: lead, get s() { return s + on; }, get open() { return opened; }, get hits() { return hits; }, long: 13,
      boxes() {
        const list = [boxOf(mare, 'baraat', true), ...people.map((p) => boxOf(p, 'baraat', true))];
        if (!opened) { const [l, r] = wide(s + on), [u, v, h] = route.at(s + on, (l + r) / 2); list.push({ u, v, h, s: s + on, d: (l + r) / 2, long: 0.5, wide: (r - l) / 2 + 0.45, speed: PACE, kind: 'baraat', soft: true, wait: true }); }
        return list;
      },
      // A hoot counts if it is on the beat
      horn() {
        const ahead = route.ahead(w.me.s, s + on);
        if (opened || ahead < 0 || ahead > 30) return;
        const off = Math.abs(((w.clock / BEAT + 0.5) % 1) - 0.5) * BEAT;
        if (w.clock - last < BEAT * 0.5) return;
        last = w.clock;
        if (off < 0.14) { hits++; w.say(lead, 'baraat-beat'); } else { hits = Math.max(0, hits - 1); w.say(lead, 'baraat-off'); }
      },
      step(dt) {
        const { me } = w, ahead = route.ahead(me.s, s + on), passing = ahead < 3 && ahead > -16;
        clock += dt;
        if (!(passing && !opened)) on += PACE * (stuck > 0.6 || stuck < 0 ? 3 : 1) * dt; // quicker if you are right behind her
        put(route, Object.assign(lead, { s: s + on + 6, d: 0, turn: 0 }));
        w.hear('band', lead, clamp(1.15 - Math.abs(route.ahead(me.s, lead.s)) / 75, 0, 1));
        if (!opened && ahead > 0 && (ahead < 15 || (ahead < 45 && Math.abs(me.speed) < 0.5))) { // also when you stand in the queue behind it
          waited += dt; if (!held && Math.abs(me.speed) < 1.5) { held = true; w.say(lead, 'baraat-wait'); } }
        if (!opened && (hits >= 3 || waited > WAITS || ahead <= 0)) { opened = true; w.say(lead, 'baraat-open'); }
        if (opened && ahead > -3 && ahead < 45 && Math.abs(me.speed) < 1.6) trail += dt; // you, and all the traffic, crawl along behind them
        if (trail > 9) apart = near(apart, 5, dt * 2); // so everybody goes to the sides of the road, and the way is free for all
        open = near(open, opened ? 1 : 0, dt / 0.9);
        const [a, b] = route.sides(s + on + 4), to = side > 0 ? clamp(me.d, a + 0.1, b - 1.15) : clamp(me.d, a + 1.15, b - 0.1); // where they let you through: where you are, but not where the mare is
        middle = opened ? near(middle, apart > OPEN ? (a + b) / 2 : to, dt * 0.9) : to;
        const beat = w.clock / BEAT * Math.PI, calm = w.calm;
        for (const p of people) {
          const at = s + on + p.on; let d = over(at, p.across);
          const off = d - middle;
          if (open && apart > OPEN) { const [q, r] = route.sides(at); d = off < 0 ? Math.max(q - EDGE - 0.4 - 0.5 * p.seed, middle - apart) : Math.min(r + EDGE + 0.45, middle + apart); }
          else if (open && Math.abs(off) < OPEN + 0.25) { // aside, to the nearer side with room
            const [l, r] = wide(at), way = off < 0 ? (middle - OPEN > l - 0.5 ? -1 : 1) : (middle + OPEN < r + 0.3 ? 1 : -1);
            d += (middle + way * (OPEN + 0.25 * ((p.seed * 7) % 1)) - d) * open;
          }
          p.beat = beat; p.calm = calm;
          if (dodge(w, p, dt)) { p.open = 1; continue; }
          const [x] = seenFrom(me, p.u, p.v), close = Math.abs(x) < 6 && opened, sway = p.role === 'guest' || p.role === 'aunt' ? (calm ? 0.05 : 0.22) * Math.sin(beat / 2 + p.seed * 6) : 0;
          p.open = close ? 1 : 0; // they wave you on
          const face = close ? Math.sign(middle - p.d) * 1.3 : p.role === 'band' || p.role === 'lamp' ? 0 : (p.seed - 0.5) * 5 + (calm ? 0 : Math.sin(beat / 4 + p.seed * 9) * 0.9);
          walk(w, p, at + sway * 0.5, d + sway, open && !p.fled ? 2.2 : 1.3, dt, face); letBy(w, p, dt);
        }
        const to_her = route.ahead(me.s, mare.s), behind = Math.abs(me.d - mare.d) < mare.wide + HALF.wide + 0.2;
        if (ahead > 26) side = me.d > 0.6 ? -1 : 1;
        stuck = opened && to_her > 0 && to_her < 6 && behind ? stuck + dt : 0;
        if (stuck > 1.2) { side = me.d > mare.d ? -1 : me.d < mare.d ? 1 : -side; stuck = -4; } // you will not go round her, so she goes round you
        // Still behind her after a while: he is late, so off she goes, and waits on the pavement farther on
        after = opened && to_her > 0 && to_her < 7 ? after + dt : after;
        if ((after > 7 || trail > 9) && !bolts) { bolts = true; w.say(groom, 'baraat-bolts'); }
        const run = bolts && mare.on < 34 ? 8 : 0; mare.on += run * dt;
        const was = [mare.s, mare.d], held_ = gapOf(mine(me), mare); mare.s = s + on + mare.on; mare.d = near(mare.d, hers(mare.s), dt * (run ? 2.4 : 1.1)); put(route, mare);
        mare.pace = PACE + run;
        if (Math.abs(to_her) < 3 && Math.abs(me.d - mare.d) < mare.wide + HALF.wide + 0.1) { // never into you
          if (Math.abs(me.d - mare.d) < Math.abs(me.d - was[1])) mare.d = was[1];
          if (to_her < 0) { mare.s = was[0]; mare.pace = 0; on -= PACE * dt; }
          put(route, mare);
        }
        const now = gapOf(mine(me), mare); if (now < 0.05 && now < held_ - 1e-6 && mare.d !== was[1]) { mare.d = was[1]; put(route, mare); }
        mare.step += mare.pace * dt;
        Object.assign(groom, { s: mare.s, d: mare.d, u: mare.u, v: mare.v, h: mare.h, beat });
        if (!greeted && Math.abs(route.ahead(me.s, mare.s)) < 3.5) { greeted = true; w.say(groom, 'baraat-groom'); }
      },
    };
    return event;
  },
};
