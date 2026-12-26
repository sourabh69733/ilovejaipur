// Life on the footpath while you drive: stalls you can drive through, people who dive out of the way, and rows of parked scooters
// that fall like dominoes. What happens is in sums.js and bikes.js, how it looks in draw.js. It needs no pictures and stores nothing.
import { createSums } from './sums.js';
import { createDrawing } from './draw.js';
import { createBikes } from './bikes.js';
import { takeBikes } from './bike-shapes.js';
import { createDrawing as createOthers } from '../events/draw.js';
import { seenFrom } from '../events/common.js';

// ground: { room(u, v), height(u, v) } of the walking map. bikes: { meshes, standing } of real/stretch.js, for the scooters
// alone: draws its people itself. Otherwise hand guests to events.step(), and they cost no draw call of their own
export function createFootpath({ ground, rnd = Math.random, calm = false, phone = false, shared, bikes: given = null, alone = false, only, odds }) {
  const sums = createSums({ ground, rnd, calm, only, odds }), drawing = createDrawing({ shared, phone, calm }), others = alone ? createOthers({ shared, phone, calm }) : null;
  const shapes = given && takeBikes(given), bikes = createBikes({ list: shapes?.list ?? [], rnd, calm });
  if (others) drawing.group.add(others.group);
  const shades = new Map(), PEOPLE = phone ? 42 : 70; let said = [], heard = [], costs = [], on = false;
  const guests = { actors: [], calls: 1, triangles: 0 };
  return {
    group: drawing.group, ready: others?.people.ready ?? Promise.resolve(), sums, bikes, guests,
    // Before each ride. ride: 1 for the first of the visit, one more kind of stall comes with each
    begin(how) { sums.begin(how); drawing.build(sums.stalls); shades.clear(); for (const s of sums.stalls) if (!s.open || s.kind === 'cart') shades.set(s, { what: 'shade', u: s.u, v: s.v, h: s.h, long: s.deep * 0.62, wide: s.long * 0.6, dark: 0.42 }); bikes.reset(); shapes?.reset(); on = true; },
    get fresh() { return sums.fresh; }, get names() { return sums.names; },
    // One step, after the auto moved and before events.step(). me: u, v, h, speed
    step(dt, me, view) {
      if (!on) return;
      sums.step(dt, me); bikes.step(dt, me); shapes?.move(bikes.moving);
      said = [...sums.said, ...bikes.said]; heard = [...sums.heard, ...bikes.heard]; costs = [...sums.costs, ...bikes.costs];
      const near = (o) => { const [x] = seenFrom(me, o.u, o.v); return x > -11 && Math.hypot(o.u - me.u, o.v - me.v) < PEOPLE; };
      guests.actors = [...sums.people.filter(near), ...sums.stalls.filter((s) => s.awake && !s.hit && shades.has(s) && near(s)).map((s) => shades.get(s))];
      drawing.show(sums.stalls, me, dt, view); guests.triangles = drawing.triangles; guests.calls = guests.triangles ? 1 : 0;
      others?.show([], me, (a) => seenFrom(me, a.u, a.v)[0], dt, guests);
    },
    get boxes() { return sums.boxes; }, // { u, v, h, long, wide, kind, soft, through }: through means that it does not stop you
    get left() { return sums.left * bikes.left; }, // how much of your speed is left after this step
    get said() { return said; }, get heard() { return heard; }, get costs() { return costs; }, get bill() { return sums.bill + bikes.bill; }, // { name, kind, cost, u, v } each, and rupees so far
    get things() { return sums.things; },
    rest() { on = false; sums.rest(); drawing.rest(); others?.rest(); bikes.reset(); shapes?.reset(); guests.actors = []; guests.calls = 0; said = []; heard = []; costs = []; },
    get triangles() { return drawing.triangles; }, dispose() { shapes?.reset(); others?.dispose(); drawing.dispose(); },
  };
}
