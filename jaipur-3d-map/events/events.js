// What happens on the road while you drive: a cow, a baraat, a VIP convoy, an astronaut at a pothole and more. What happens is in
// sums.js and one file for each kind, how it looks in draw.js. It draws and stores nothing by itself and needs no pictures.
import { createSums, ALL } from './sums.js';
import { createDrawing } from './draw.js';
import { seenFrom } from './common.js';

// route: drive/route.js. rnd: random numbers. calm: reduced motion. phone: less detail. shared: the map's uniforms (real/look.js), for the night
// odds: how often the rare one comes, 0 to 1, for tests
// keep: places on the route where nothing may stand, as somebody gets in or out there
export function createEvents({ route, rnd = Math.random, calm = false, phone = false, shared, keep, odds }) {
  const sums = createSums({ route, rnd, calm, ...(keep && { keep }), odds }), drawing = createDrawing({ shared, phone, calm });
  return {
    group: drawing.group, // in the street's own frame, as what stretch.lend() gives
    ready: drawing.people.ready,
    // Before each ride. ride: 1 for the first of the visit, more kinds come with each. seconds: about how long it takes, for the pacing
    begin(how) { sums.begin(how); drawing.rest(); }, get fresh() { return sums.fresh; }, // the kind that is new in this ride, or null
    // One step. me: s, d, u, v, h and speed, as in ride.js. others: the traffic, so that nothing starts on top of it.
    // guests: more people to draw along, in the same draw calls (footpath/footpath.js)
    step(dt, me, others, guests) { sums.step(dt, me, others); drawing.show(sums.active, me, (a) => (a.s === undefined ? seenFrom(me, a.u, a.v)[0] : route.ahead(me.s, a.s)), dt, guests); },
    get boxes() { return sums.boxes; }, // { u, v, h, long, wide, kind, soft, s, d, speed, wait }
    get said() { return sums.said; }, // { from, moment }
    get heard() { return sums.heard; }, // { name, u, v, loud }
    get lift() { return sums.lift; }, get gravity() { return sums.gravity; }, // after the pothole: metres you float, and how much of your weight is left
    get clear() { return sums.clear; }, // { side, from, to }: the row the traffic leaves to the convoy, or null
    get beat() { return sums.beat; },
    horn() { sums.horn(); }, // you hoot
    start(kind, me) { return sums.start(kind, me); }, kinds: Object.keys(ALL), // for the test page
    get active() { return sums.active; }, get triangles() { return drawing.triangles; }, get missing() { return drawing.missing; },
    rest() { sums.rest(); drawing.rest(); },
    dispose() { sums.rest(); drawing.dispose(); },
  };
}
