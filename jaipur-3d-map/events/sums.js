// What happens on the road during a ride, and when: spread over the length of the ride, no kind twice in a row, and
// not everything at once: three kinds in the first ride, one more in each ride after it. Only sums, so that Node can run hundreds of rides (tools/3d-tiles/check-events.mjs). events.js draws it.
import { clamp } from './common.js';
import { cow } from './cow.js';
import { baraat } from './baraat.js';
import { convoy } from './convoy.js';
import { pothole } from './pothole.js';
import { scooter } from './scooter.js';
import { erickshaw } from './erickshaw.js';
import { monkey } from './monkey.js';
import { cab } from './cab.js';

export const KINDS = { cow, baraat, pothole, convoy, scooter, erickshaw, monkey }; // in the order you get to know them
export const RARE = { cab }, ALL = { ...KINDS, ...RARE };
const FIRST = 3, ODDS = 0.1; // kinds in the first ride, and how often the rare one comes, from the third ride on
const BEFORE = 2.5; // seconds it is there, far off, before anybody notices
const STOPS = [548, 231]; // on the route: where somebody gets in and out (ride.js). Nothing stands there
const BEHIND = -14; // metres behind you: out of view

// keep: places on the route to leave free. rnd: random numbers. calm: gentle movements
export function createSums({ route, rnd, calm = false, keep = STOPS, only = null, odds = ODDS }) {
  const known = Object.keys(KINDS).filter((k) => !only || only.includes(k));
  let names = known, seconds = 80, fresh = null, rare = false;
  let active = [], bag = [], last = '', clock = 0, next = 0, waiting = null, tries = 0, boxes = null;
  const w = { route, rnd, calm, me: null, others: [], clock: 0, lift: 0, stood: 0, said: [], /* stood: for how long you have been standing, so there may be a queue: see stuck() in common.js */ heard: [], say(from, moment) { w.said.push({ from, moment }); }, hear(name, from, loud) { if (loud > 0.02) w.heard.push({ name, u: from.u, v: from.v, loud }); } };
  const gap = () => 4.2 + seconds * (0.1 + rnd() * 0.033); // 12 to 15 s in a ride of 80 s, 9 to 11 in one of 50
  const shuffled = (list) => { const l = [...list]; for (let k = l.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [l[k], l[j]] = [l[j], l[k]]; } return l; };

  // A free place for it, so far ahead of you, or a little farther. None if there is none
  function place(kind, from) {
    const K = ALL[kind], far = K.comes ? 6 : 16, long = kind === 'baraat' ? 15 : 0;
    if (K.alone && active.some((e) => route.ahead(w.me.s, e.s) > -6)) return null;
    for (let m = 0; m <= (K.lead ? 34 : 0); m += 2) {
      const s = route.wrap(from + m);
      if (!K.fits(route, s)) continue;
      if (kind === 'convoy' && keep.some((k) => route.ahead(s, k) > 0 && route.ahead(s, k) < 34)) continue; // not while somebody gets in or out: you could not take the gap
      if (kind !== 'scooter' && kind !== 'convoy' && keep.some((k) => route.ahead(s, k) > -far && route.ahead(s, k) < far + long)) continue;
      if (active.some((e) => Math.abs(route.ahead(s, e.s)) < (e.cars ? 12 : 30) + long || (e.cars && kind !== 'monkey' && !e.gone && route.ahead(s, e.cars.at(-1).s) < 12 && route.ahead(w.me.s, e.cars.at(-1).s) > -60))) continue;
      if (K.lead && w.others.some((o) => Math.abs(route.ahead(s, o.s)) < 4.5 + long / 2)) continue; // not on top of the traffic
      return s;
    }
    return null;
  }
  function start(kind, from = null) {
    const s = place(kind, from ?? w.me.s + ALL[kind].lead + (ALL[kind].alone ? 0 : Math.max(0, w.me.speed) * BEFORE)); // the convoy comes to where you are
    if (s === null) return null;
    const e = ALL[kind].make(w, s);
    e.age = 0; e.seen = !!ALL[kind].rare;
    active.push(e); boxes = null;
    return e;
  }
  function choose(early) {
    if (active.filter((e) => route.ahead(w.me.s, e.s) > -4).length > 2) return null;
    if (!bag.length) bag = names.map((k) => [rnd() * (/cow|pothole/.test(k) ? 0.55 : 1), k]).sort((a, b) => a[0] - b[0]).map(([, k]) => k); // these two sooner
    const list = [...(fresh && bag.includes(fresh) ? [fresh] : []), ...shuffled(bag.filter((k) => k === 'baraat' || k === 'convoy')), ...bag, ...shuffled(names.filter((k) => !bag.includes(k)))]; // these two need a straight road, so they go first where there is one
    for (const kind of list) {
      if ((kind === last && names.length > 1) || (kind === 'pothole' && active.some((e) => e.kind === 'cab'))) continue;
      if (early && !KINDS[kind].lead) { if (place(kind, w.me.s)) { waiting = kind; return null; } if (kind === fresh) return null; /* the new one: maybe there is room in a moment */ continue; }
      const e = start(kind);
      if (e) { bag = bag.filter((k) => k !== kind); return e; }
    }
    return null;
  }
  const notice = (e) => { e.seen = true; last = e.kind; w.say(e.first, e.kind); if (e.kind === 'cow') w.hear('moo', e.first, 0.6); next = clock + (e.kind === 'convoy' ? Math.max(13, gap()) : gap()); /* the convoy, its gap and the ambulance take their time */ waiting = null; tries = 0; };
  function rest() { active = []; boxes = null; bag = []; last = ''; clock = next = w.clock = w.lift = w.stood = 0; waiting = null; w.said = []; w.heard = []; }

  // Before each ride. ride: 1 for the first one of the visit. seconds: about how long it will take
  function begin({ ride = Infinity, seconds: long = 80 } = {}) {
    rest(); seconds = long; names = known.slice(0, FIRST - 1 + ride);
    fresh = ride > 1 && ride <= known.length - FIRST + 1 ? names.at(-1) : null; rare = ride >= 3 && rnd() < odds;
  }

  return {
    rest, begin, get kinds() { return names; }, get fresh() { return fresh; }, // fresh: the kind that is new in this ride
    get active() { return active; }, get said() { return w.said; }, get heard() { return w.heard; }, get clock() { return clock; },
    get actors() { return active.flatMap((e) => e.actors); },
    get boxes() { return boxes ??= active.flatMap((e) => e.boxes()); },
    get gravity() { return Math.min(1, ...active.map((e) => e.gravity ?? 1)); },
    get lift() { return w.lift; }, // metres you float above the road
    get clear() { return active.find((e) => e.clear)?.clear ?? null; }, // { side, from, to }: a row the traffic has to leave free
    get beat() { return clock / baraat.BEAT % 1; },
    horn() { for (const e of active) e.horn(); },
    // Now, whatever the time: for the test page
    start(kind, me) { w.me = me; const e = start(kind); if (e && !e.seen) notice(e); return e; },
    // others: the traffic, with s, so that nothing starts on top of it
    step(dt, me, others = []) {
      boxes = null; w.me = me; w.others = others; w.said = []; w.heard = [];
      clock += dt; w.clock = clock; w.stood = Math.abs(me.speed) < 0.4 ? w.stood + dt : Math.max(0, w.stood - dt);
      if (!next) next = seconds * (0.05 + rnd() * 0.03);
      if (rare && clock > seconds * 0.3 && active.length < 2 && !active.some((e) => /baraat|pothole|monkey/.test(e.kind)) && start('cab')) rare = false; // in between, and never next to one with the same faces
      let soon = active.find((e) => !e.seen);
      if (!soon && !waiting && clock > next - BEFORE && clock > tries) { soon = choose(true); tries = clock + 0.25; }
      if (clock >= next) { if (!soon) { if (waiting) { const kind = waiting; waiting = null; soon = start(kind); if (soon) bag = bag.filter((k) => k !== kind); } soon ??= choose(false); } if (soon && !soon.seen) notice(soon); }
      for (const e of active) { e.age += dt; e.step(dt); }
      w.lift = Math.max(0, ...active.map((e) => e.lift ?? 0));
      active = active.filter((e) => {
        if (e.gone !== undefined) return !e.gone;
        const ahead = route.ahead(me.s, e.s);
        return e.riding || !(ahead + (e.long || 0) < BEHIND || ahead > 125 || (e.kind === 'scooter' && ahead < BEHIND));
      });
    },
  };
}
export const grown = (e) => clamp(e.age / 0.5, 0, 1); // it is not there from one frame to the next
