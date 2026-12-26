// Draws what sums.js says is on the road. Everything is in copies: one draw call for each shape, however many there are.
import { Group } from '../vendor/three-0.187.0.c1c8ac9e.min.js';
import { createSkin, createCopies, createShade, lent } from './skin.js';
import { createPeople } from './folk.js';
import { makeCow, makeMare, makeMonkey, makeAstronaut } from './animals.js';
import { makeSuv, makeScooter, makeErickshaw } from './vehicles.js';
import { makeCarried, makeHole, makeDrop, CARRIED } from './things.js';
import { grown } from './sums.js';

const linear = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
const COATS = ['#E6DECF', '#D9C3A0', '#A8784E', '#F0EBE2', '#B4AEA4'].map(linear), PAINTS = { scooter: ['#2F6FB3', '#B3273A', '#E9E4D8'].map(linear), erickshaw: ['#C8372D', '#2F8F5B', '#2C5FA8'].map(linear) };
const TRIANGLES = 24800, CALLS = 10, SHADES = 80; // for the events and the footpath together, on a phone: never more, whoever is there
const FAR = 105, BACK = -11; // metres ahead and behind you that are drawn: the camera is 7 m behind you and looks ahead

export function createDrawing({ shared: given, phone = false, calm = false }) {
  const group = new Group(), shared = lent(given), clock = { value: 0 }, skin = createSkin(shared, clock), fine = phone ? 0 : 1;
  const copies = {
    cow: createCopies(makeCow(fine), skin, 3), mare: createCopies(makeMare(fine), skin, 2), monkey: createCopies(makeMonkey(fine), skin, 2), astronaut: createCopies(makeAstronaut(fine), skin, 2), suv: createCopies(makeSuv(fine), skin, 9),
    scooter: createCopies(makeScooter(fine), skin, 2), erickshaw: createCopies(makeErickshaw(fine), skin, 2), hole: createCopies(makeHole(), skin, 2), drop: createCopies(makeDrop(), skin, 36), carried: createCopies(makeCarried(fine), skin, 16),
  };
  const shade = createShade(SHADES), people = createPeople({ shared, phone, calm, most: 40 });
  for (const c of [...Object.values(copies), shade]) group.add(c.mesh);
  group.add(people.group);
  group.visible = false;
  let triangles = 0, missing = null;
  const size = (c) => c.mesh.geometry.index.count / 3, carries = (a) => (a.role === 'band' ? CARRIED[a.plays] : a.role === 'lamp' ? CARRIED.lamp : a.role === 'police' && a.pose === 'halt' ? CARRIED.stop : null);
  const none = [1, 1, 1], under = (a, long, wide, dark = 0.6, y = 0) => shade.add(a, 0.035 + y, [long, wide, dark, 0], [0, 0, 0, 0]);

  const DRAW = {
    cow(a, g) { copies.cow.add(a, 0, [a.step * 5, a.look, 0.1 + 0.08 * Math.sin(a.chew * 0.7) + Math.max(0, Math.sin(a.chew * 5)) * 0.02, a.lies], [...COATS[Math.floor(a.seed * COATS.length)], 0], g); under(a, 1.25, a.lies > 0.5 ? 0.75 : 0.55, 0.62); },
    mare(a, g) { const bob = calm ? 0 : Math.abs(Math.sin(a.step * 3)) * 0.03; copies.mare.add(a, bob, [a.step * 4, Math.sin(clock.value * 0.7) * 0.25, Math.sin(clock.value * 2.6) * 0.12, 0], [...none, 0], g); copies.carried.add(a, bob, [0, 0, 0, 0], [...none, CARRIED.parasol], g); under(a, 1.4, 0.7, 0.62); },
    monkey(a, g) { copies.monkey.add(a, a.y + (a.pace ? Math.abs(Math.sin(a.step * 6)) * 0.08 : 0), [a.step * 7, 0, 0, a.sits], [...none, { fare: 1, snack: 2 }[a.has] ?? 0], g * 1.25); if (a.y < 0.5) under(a, 0.45, 0.32, 0.5, a.y); },
    astronaut(a, g) { copies.astronaut.add(a, a.y, [a.hop * 1.6 * (1 - a.salute), 0, 0, a.salute], [...none, 0], g * 1.06); if (!a.riding) under(a, 0.6, 0.6, 0.55 - a.y * 0.4); },
    shade(a) { under(a, a.long, a.wide, a.dark); },
    suv(a) { copies.suv.add(a, 0, [a.go / 0.37, 0, a.speed < 4 ? 1 : 0.12, 0], [...none, a.look]); under(a, 2.7, 1.35, 0.75); },
    scooter(a) { copies.scooter.add(a, a.y, [a.go / 0.25, 0, a.speed < 3 ? 1 : 0.1, 0], [...PAINTS.scooter[Math.floor(a.seed * 3)], a.load === 'fridge' ? 0 : 1], 1, a.lean); under(a, 1.4, a.load === 'fridge' ? 0.55 : 0.85, 0.65, a.y); },
    erickshaw(a) { copies.erickshaw.add(a, a.y, [a.go / 0.25, 0, a.brakes ? 1 : 0.1, 0], [...PAINTS.erickshaw[Math.floor(a.seed * 3)], 0]); under(a, 1.75, 0.85, 0.7); },
    hole(a, g) { copies.hole.add(a, 0, [0, 0, 0, 0], [...none, 0], g); },
    drop(a) { if (a.y > 0) copies.drop.add(a, a.y, [0, 0, 0, 0], [...none, 0], 0.6 + ((a.vu * 7) % 1 + 1) % 1 * 0.8); },
  };
  return {
    group, copies, people,
    get triangles() { return triangles; },
    get missing() { return missing; }, // how far off the nearest one is that there were no triangles for, or null
    // guests: others to draw along, so that they cost no calls of their own: { actors, calls: what they draw themselves }
    show(active, me, ahead, dt, guests = null) {
      clock.value += dt * (calm ? 0.5 : 1);
      const all = guests?.actors.length ? [...active, { age: 9, actors: guests.actors }] : active;
      group.visible = all.length > 0;
      if (!group.visible) { triangles = 0; return; }
      for (const c of [...Object.values(copies), shade]) c.begin();
      people.begin(dt);
      const folk = [], things = [];
      for (const e of all) for (const a of e.actors) {
        const on = ahead(a);
        if (on < BACK || on > FAR) continue;
        if (a.what === 'person') folk.push([Math.abs(on + 5), a, e]); else things.push([Math.abs(on + 5), a, e]);
      }
      // Every triangle is counted before it is drawn. What stands in the way comes first, then the people, the nearest first
      let room = phone ? TRIANGLES - (guests?.triangles ?? 0) - SHADES * 2 : Infinity; missing = null;
      const nearest = (x, y) => x[0] - y[0], without = (far) => { missing = Math.min(missing ?? Infinity, far); };
      for (const [far, a, e] of phone ? things.sort(nearest) : things) {
        const cost = (copies[a.what] ? size(copies[a.what]) : 0) + (a.what === 'mare' ? size(copies.carried) : 0);
        if (cost > room) { without(far); continue; }
        room -= cost; DRAW[a.what](a, grown(e));
      }
      // The nearest people in more detail
      let close = phone ? 5 : 9, best = phone ? 0 : 3;
      // On a phone each shape of people in detail is one more draw call: only as many as there is room for
      const shapes = Object.values(copies).filter((c) => c.count).length + 1 + (copies.carried.count ? 0 : 1), detailed = new Set(), allowed = (kind) => !phone || detailed.has(kind) || (shapes + 3 + detailed.size + (guests?.calls ?? 0) < CALLS && !!detailed.add(kind));
      // and only as fine as there are triangles for, with what they carry. Who is far off stays away first
      folk.sort(nearest);
      const least = folk.map(([, a]) => (phone ? people.cost(a, 0) + (carries(a) === null ? 0 : size(copies.carried)) : 0)); let rest = least.reduce((sum, n) => sum + n, 0);
      for (const [k, [far, a]] of folk.entries()) {
        let fineness = best-- > 0 && far < 13 ? 2 : close-- > 0 && far < 26 ? 1 : 0;
        if (phone) {
          const more = (n) => people.cost(a, n) - people.cost(a, 0); rest -= least[k];
          while (fineness && room - least[k] - more(fineness) < rest) fineness--;
          if (room < least[k]) { without(far); continue; }
          room -= least[k] + more(fineness);
        }
        people.add(a, dt, fineness, allowed);
        if (a.y < 0.3 || a.role === 'groom') { if (a.role !== 'groom' && !/sit|steer|hold/.test(a.pose)) under(a, 0.42, 0.42, 0.5, a.y); }
        const has = carries(a);
        if (has !== null) copies.carried.add(a, a.y, [0, 0, 0, 0], [...none, has]);
      }
      triangles = people.end() + shade.end() + Object.values(copies).reduce((sum, c) => sum + c.end(), 0);
    },
    rest() { group.visible = false; triangles = 0; people.rest(); },
    dispose() { group.removeFromParent(); for (const c of [...Object.values(copies), shade]) c.dispose(); skin.dispose(); shade.mesh.material.dispose(); people.dispose(); },
  };
}
