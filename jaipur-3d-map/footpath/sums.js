// The footpath during a ride: which stall stands where, what happens when you drive through one, who dives out of the way and what it
// costs. Only sums, so that Node can drive over it hundreds of times (tools/3d-tiles/check-footpath.mjs). footpath.js draws it.
// ground: { room(u, v): metres to the nearest wall, trunk or post, height(u, v) }, as walk.js has it
import { HALF, hypot, seenFrom, gapOf, mine } from '../events/common.js';
import { STALLS, ORDER, FIRST } from './stalls.js';
import { PLACES } from './places.js';
import { throwIt, move, shove } from './bodies.js';
import { createPeople, someone } from './people.js';

const NEAR = 55, ODDS = 0.1; // metres within which anything moves, and how often somebody stays seated, from the third ride on
export const spot = (o, x, z) => { const c = Math.cos(o.h), e = Math.sin(o.h); return [o.u + c * x - e * z, o.v + e * x + c * z]; }; // from a stall's own metres to the road's

export function createSums({ ground, rnd = Math.random, calm = false, places = PLACES, only = null, odds = ODDS }) {
  let stalls = [], names = ORDER, fresh = null, said = [], heard = [], costs = [], bill = 0, left = 1, clock = 0, boxes = null, quiet = 0;
  const say = (from, moment) => { if (/dive|hang|fist/.test(moment)) { if (quiet > 0) return; quiet = 1.6; } said.push({ from, moment }); }, hear = (name, from, loud = 0.8) => heard.push({ name, u: from.u, v: from.v, loud });
  const folk = createPeople({ ground, rnd, calm, say }), turns = calm ? 0.35 : 1, any = (a, b) => a + rnd() * (b - a);

  function build(kind, place) {
    const S = STALLS[kind], s = { kind, place, u: place.u, v: place.v, h: place.h, long: S.long, deep: S.deep, hit: false, t: 0, version: 0, awake: false };
    s.parts = S.parts().map((q) => { const [u, v] = spot(s, q.x, q.z); return { ...q, u, v, h: s.h + q.turn, tilt: q.tilt ?? 0, axis: s.h + q.turn, vu: 0, vv: 0, vy: 0, spin: 0, tumble: 0, up: false, loose: false, hide: !!q.later, wait: 0, stall: s }; });
    // The step of the shop behind them, to jump up on
    const ledge = place.ledge ? { y: place.ledge, at: (p) => { const [x, y] = [p.u - s.u, p.v - s.v], along = -x * Math.sin(s.h) + y * Math.cos(s.h); return spot(s, -place.back - 0.55, along); } } : null;
    s.ledge = ledge;
    s.people = S.people.map((q) => { let [u, v] = spot(s, q.x, q.z); for (let x = q.x; ground.room(u, v) < 0.25 && x < q.x + 0.6;) [u, v] = spot(s, x += 0.1, q.z); /* not in the wall */ return someone(rnd, { role: q.role, u, v, h: s.h + q.turn, pose: q.sits ? 'sit' : q.cook ? 'cook' : 'easy', throws: q.throws, sat: q.sits }); });
    return s;
  }
  // Before each ride. ride: 1 for the first of the visit
  function begin({ ride = Infinity } = {}) {
    const known = ORDER.filter((k) => !only || only.includes(k)); names = known.slice(0, FIRST - 1 + ride); fresh = ride > 1 && ride <= known.length - FIRST + 1 ? names.at(-1) : null;
    rest(); let bag = [], last = '', debut = 0;
    for (const place of places) {
      const fits = (k) => STALLS[k].deep <= place.deep + 0.01 && STALLS[k].long <= place.long + 0.01, own = names.filter(fits);
      if (!own.length) continue;
      let kind = fresh && fits(fresh) && debut % 4 === 0 && last !== fresh ? fresh : null; // the new one early on, and at every fourth place
      if (fresh && fits(fresh)) debut = kind ? 1 : debut + 1;
      if (!kind) { if (!bag.some((k) => own.includes(k) && k !== last)) bag.push(...names.map((k) => [rnd(), k]).sort((a, b) => a[0] - b[0]).map((e) => e[1])); kind = bag.find((k) => own.includes(k) && k !== last) ?? own[0]; bag.splice(bag.indexOf(kind), 1); }
      last = kind; stalls.push(build(kind, place));
    }
    if (ride >= 3 && rnd() < odds) { const chai = stalls.filter((s) => s.kind === 'chai'), s = chai[Math.floor(rnd() * chai.length)], p = s?.people.find((q) => q.sat); if (p) p.cool = true; } // nobody announces him
  }
  function rest() { stalls = []; said = []; heard = []; costs = []; bill = 0; left = 1; boxes = null; quiet = 0; clock = 0; }

  const pay = (o, s) => { if (o.paid || !o.cost) return; o.paid = true; bill += o.cost; costs.push({ name: o.look, kind: s.kind, cost: o.cost, u: o.u, v: o.v }); };
  const parts = (s, look) => s.parts.filter((o) => o.look === look);
  function burst(s, look, me, { ahead = [0.4, 1.1], up = [2, 5], wide = 1.6, from = null, most = 99 }) { // what was a heap flies
    let n = 0; const c = Math.cos(me.h), e = Math.sin(me.h);
    for (const o of parts(s, look)) if (o.hide && n++ < most) {
      o.hide = false; if (from) { o.u = from.u + any(-0.12, 0.12); o.v = from.v + any(-0.12, 0.12); o.y = Math.max(0.1, from.y); }
      const go = me.speed * any(...ahead), aside = any(-1, 1) * wide; throwIt(o, c * go - e * aside, e * go + c * aside, any(...up), any(4, 14) * turns, any(-6, 6));
    }
    s.version++;
  }
  function crack(s, o, me) { if (o.hide) return; o.hide = true; o.up = false; pay(o, s); burst(s, 'shard', me, { ahead: [0.05, 0.4], up: [0.8, 2.6], wide: 1.3, from: o, most: 3 }); if (o.last) say(o, 'footpath-last-pot'); hear('pots', o, o.last ? 0.9 : 0.6); }

  // What each stall does, once, when you hit it. The rest of it only falls over
  const GAG = {
    chai(s, me) { const k = parts(s, 'kettle')[0]; throwIt(k, Math.cos(me.h) * me.speed * 0.45, Math.sin(me.h) * me.speed * 0.45, 8.2, 15 * turns, 3); s.fold = 0; hear('steel', k); },
    fruit(s, me) { burst(s, 'orange', me, { ahead: [0.35, 1.25], up: [1, 4], wide: 2.2 }); const cart = parts(s, 'cart')[0]; if (!cart.loose) throwIt(cart, Math.cos(me.h) * me.speed * 0.4, Math.sin(me.h) * me.speed * 0.4, 0.6, 0, any(-1.5, 1.5)); },
    cloth(s, me) { const d = parts(s, 'drape')[0], taken = parts(s, 'sari').sort((a, b) => hypot(a.u - me.u, a.v - me.v) - hypot(b.u - me.u, b.v - me.v))[0]; taken.hide = true; pay(taken, s); d.dye = taken.dye; d.hide = false; d.on = 1.9; s.redye = true; say(d, 'footpath-sari'); },
    crates() {},
    pots() {},
    sabzi(s, me) { burst(s, 'veg', me, { ahead: [0.3, 1], up: [3.5, 7.5], wide: 1.8 }); burst(s, 'gourd', me, { ahead: [0.3, 1], up: [3, 6.5], wide: 1.5 }); },
    panipuri(s, me) { burst(s, 'puri', me, { ahead: [0.55, 1.15], up: [3, 8], wide: 1.7 }); burst(s, 'drop', me, { ahead: [0.6, 1.2], up: [2, 5], wide: 1.2 }); },
    mojris(s, me) { burst(s, 'shoe', me, { ahead: [0.3, 1.05], up: [2.5, 6.5], wide: 1.7, most: 18 }); },
    quilts(s, me) { burst(s, 'puff', me, { ahead: [0.2, 0.9], up: [1.5, 3.6], wide: 1.6 }); },
  };
  function strike(s, me) {
    s.hit = true; s.t = 0; s.version++; boxes = null;
    for (const o of s.parts) { if (o.gone) { o.hide = true; pay(o, s); } else if (!o.loose && !o.stays && !o.later && !o.last) o.wait = 0.04 + rnd() * 0.45 + (o.y < 0.45 ? 0.3 : 0); }
    const S = STALLS[s.kind]; say(s, S.moment); hear(S.sound, s, 0.9); GAG[s.kind](s, me);
  }
  function stallStep(s, me, dt) {
    const c = Math.cos(me.h), e = Math.sin(me.h);
    if (hypot(s.u - me.u, s.v - me.v) < 5 + s.long) for (const o of s.parts) if (!o.hide && !o.on && !o.floats) {
      const fast = shove(o, me, rnd, HALF);
      if (!fast) continue;
      if (o.later) continue;
      if (!o.paid) left *= o.heavy ? 0.84 : 0.985;
      if (o.breaks !== undefined) crack(s, o, me); else pay(o, s);
      if (!s.hit) strike(s, me);
      if (o.tumble) o.tumble *= turns;
    }
    if (!s.hit) return;
    s.t += dt;
    for (const o of s.parts) {
      if (o.wait > 0 && !o.loose && (o.wait -= dt) <= 0 && !o.hide) { if (o.breaks !== undefined) { if (o.breaks < 9) o.wait = 0; } else { throwIt(o, c * me.speed * any(0, 0.22) + any(-0.5, 0.5), e * me.speed * any(0, 0.22) + any(-0.5, 0.5), any(0.2, 1.4), any(-4, 4) * turns, any(-2, 2)); pay(o, s); } }
      if (o.breaks !== undefined && !o.hide && s.t > (o.last ? 1.9 : o.breaks)) { if (o.last && s.t < 3.1) { o.tilt = Math.sin(s.t * 9) * 0.14 * (s.t - 1.9); o.axis = s.h; } else crack(s, o, me); } // one is left, it wobbles, and then it goes too
      if (o.wing && s.fold !== undefined && !o.loose) { const t = Math.min(1, s.t / 0.32); o.tilt = 0.32 + 1.2 * t * t; if (s.t > 0.38) { o.loose = true; throwIt(o, c * me.speed * 0.2, e * me.speed * 0.2, 0.4, 0, any(-1, 1)); pay(o, s); } } // the awning shuts like a book
      if (o.on > 0) { // the cloth over your windscreen
        o.on -= dt; o.u = me.u + c * 0.05; o.v = me.v + e * 0.05; o.y = 1.84; o.h = me.h; o.tilt = 0;
        if (o.on <= 0) { o.on = 0; o.floats = true; throwIt(o, c * me.speed * 0.35 + any(-1, 1), e * me.speed * 0.35 + any(-1, 1), 1.6, 0, 1); }
        continue;
      }
      if (o.thrown) { // his own chappal, after you
        const p = s.people.find((q) => q.throws);
        if (s.t > 1.5 && o.hide && !o.done && hypot(me.u - p.u, me.v - p.v) < 26) { Object.assign(o, { hide: false, done: true, u: p.u, v: p.v, y: p.y + 1.6 }); s.version++; const T = 0.75, u = me.u + c * me.speed * T, v = me.v + e * me.speed * T; throwIt(o, (u - o.u) / T, (v - o.v) / T, (1.7 - o.y) / T + 4.9 * T, 16 * turns, 4); o.flies = T; say(p, 'footpath-chappal'); } else if (o.flies > 0 && (o.flies -= dt) <= 0) { hear('steel', o, 0.7); o.vu *= -0.2; o.vv *= -0.2; o.vy = 2.2; }
      }
      if (o.up && !o.hide) move(o, dt, ground);
    }
  }

  begin();
  return {
    begin, rest, STALLS, get names() { return names; }, get fresh() { return fresh; }, get stalls() { return stalls; },
    get said() { return said; }, get heard() { return heard; }, get costs() { return costs; }, get bill() { return bill; }, get left() { return left; }, get clock() { return clock; },
    get people() { return stalls.flatMap((s) => (s.awake ? s.people : [])); },
    // What stands there still. through: you drive through it, it does not stop you
    get boxes() { return boxes ??= stalls.filter((s) => !s.hit).map((s) => ({ u: s.u, v: s.v, h: s.h, long: s.deep / 2, wide: s.long / 2, kind: s.kind, soft: false, through: true, speed: 0 })); },
    // Which part of the footpath each takes, as walk.js takes it: [u, v, u, v, half the width]. For whoever walks there
    get things() { return stalls.map((s) => { const a = spot(s, 0, -s.long / 2 + s.deep / 2), b = spot(s, 0, s.long / 2 - s.deep / 2); return [...a, ...b, s.deep / 2]; }); },
    step(dt, me) {
      said = []; heard = []; costs = []; left = 1; clock += dt; quiet = Math.max(0, quiet - dt);
      for (const s of stalls) {
        const far = hypot(s.u - me.u, s.v - me.v); s.awake = far < NEAR;
        if (!s.awake) continue;
        for (const p of s.people) if (far < 24 || p.state !== 'calm') folk.step(p, me, dt, s.ledge); // before anything is thrown about
        stallStep(s, me, dt);
      }
    },
  };
}
export { gapOf, mine, seenFrom };
