// What happens on the road while you drive: a cow, a baraat, a VIP convoy, an astronaut at a pothole and more. What happens is in
// sums.js and one file for each kind, how it looks in draw.js. It draws and stores nothing by itself and needs no pictures.
import { createSums, KINDS } from './sums.js';
import { createDrawing } from './draw.js';

// route: drive/route.js. rnd: random numbers. calm: reduced motion. phone: less detail. shared: the map's uniforms (real/look.js), for the night
// keep: places on the route where nothing may stand, as somebody gets in or out there
export function createEvents({ route, rnd = Math.random, calm = false, phone = false, shared, keep }) {
  const sums = createSums({ route, rnd, calm, ...(keep && { keep }) }), drawing = createDrawing({ shared, phone, calm });
  return {
    group: drawing.group, // in the street's own frame, as what stretch.lend() gives
    ready: drawing.people.ready,
    // One step. me: s, d, u, v, h and speed, as in ride.js. others: the traffic, so that nothing starts on top of it
    step(dt, me, others) { sums.step(dt, me, others); drawing.show(sums.active, me, (a) => route.ahead(me.s, a.s), dt); },
    get boxes() { return sums.boxes; }, // { u, v, h, long, wide, kind, soft, s, d, speed, wait }
    get said() { return sums.said; }, // { from, moment }
    get heard() { return sums.heard; }, // { name, u, v, loud }
    get lift() { return sums.lift; }, get gravity() { return sums.gravity; }, // after the pothole: metres you float, and how much of your weight is left
    get clear() { return sums.clear; }, // { side, from, to }: the row the traffic leaves to the convoy, or null
    get beat() { return sums.beat; },
    horn() { sums.horn(); }, // you hoot
    start(kind, me) { return sums.start(kind, me); }, kinds: Object.keys(KINDS), // for the test page
    get active() { return sums.active; }, get triangles() { return drawing.triangles; },
    rest() { sums.rest(); drawing.rest(); },
    dispose() { sums.rest(); drawing.dispose(); },
  };
}
