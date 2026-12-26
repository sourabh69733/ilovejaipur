// Who and what is with you on a ride: what people say (lines/), what you hear (sound/), what happens on the street (events/),
// the small map (minimap/) and whoever gets out after a crash (fight/, through quarrel.js).
// Everything that joins them to the ride is here, so drive.js knows none of them. If one of them fails, the ride goes on without it.
import { createLines } from '../lines/lines.js';
import { createSound } from '../sound/sound.js';
import { createEvents } from '../events/events.js';
import { shared } from '../real/look.js';
import { outside } from './outside.js';
import { createQuarrel } from './quarrel.js';

const rnd = Math.random, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const NAMES = { driver: 'You', others: 'Other driver', seller: 'Fruit seller', constable: 'Constable', uncles: 'Chai uncles', aunty: 'Aunty', student: 'Student', groom: 'Groom', tourist: 'Tourist', office: 'Office man' };
const CALLED = { moo: 'cow', chatter: 'monkey', horn: 'horn-car' }, AGAIN = { whistle: 0.9, cow: 2.5, monkey: 1.4, splash: 1, 'horn-car': 0.5, 'horn-scooter': 0.5 }; // events/ against sound/, and seconds before it is heard again
const MARKS = new Set(['cow', 'baraat', 'convoy', 'pothole']); // what of the street is on the small map
const HORNS = { auto: 'horn-scooter', scooter: 'horn-scooter', scooter2: 'horn-scooter', rickshaw: 'horn-bulb', erickshaw: 'horn-bulb' };
const NOBODY = { panel: null, holds: false, due: false, crashed: () => false, take: () => null, aim: (camera, to) => to }; // no fight: the same questions, and no to all of them
let talk = null, sound = null, rides = 0; // for the whole visit: they remember what you did, and nothing is stored

// street: whether there are events, lines and fights, or only the sound and the map. group: the street's own frame. hour(): 0 to 24. busy: how much traffic, 0 to 1. keep: where somebody gets in and out
// site: the street itself (world, local, wall, walk). ground(): the shapes for the small map, { city, streets, stretch }. fights(kind): whether the driver of such a vehicle gets out yet
export async function createCompany({ street, route, group, phone, calm, hour, busy, keep, site, ground, fights }) {
  sound ??= createSound();
  if (street) talk ??= createLines();
  let events = null, failed = false, me = null, last = {}, honk = null, again = {}, clock = 0;
  const attempt = (f, other) => { try { return f(); } catch (error) { if (!failed) console.error(error); failed = true; return other; } };
  if (street) try { events = createEvents({ route, phone, calm, shared, keep }); await events.ready; group.add(events.group); } catch (error) { console.error(error); events = null; }
  const where = (u, v) => { const x = u - me.u, y = v - me.v, d = Math.hypot(x, y); return { side: clamp((y * Math.cos(me.h) - x * Math.sin(me.h)) / 9, -0.9, 0.9), near: 1 / (1 + (d / 16) ** 2) }; };
  const play = (name, how) => attempt(() => sound.play(name, how), null);
  // A line, spoken by a voice of the device (sound/speech.js). Gives a handle: on is false at once if nobody can say it
  const speak = ({ who, text, devanagari }) => attempt(() => sound.say({ who, text, devanagari, lang: who === 'tourist' ? 'en' : 'hi', loud: who === 'others' || who === 'uncles' ? 0.8 : 1 }), null);
  // The small map: the roads and roofs are read now, from what is loaded, and nothing is downloaded
  let map = null;
  try { const [{ createMinimap }, { readGround }] = await Promise.all([import('../minimap/minimap.js'), import('../minimap/ground.js')]); map = createMinimap({ route, buildings: ground ? readGround({ ...ground(), local: (x, z) => site.local(x, z) }) : null, calm }); } catch (error) { console.error(error); map = null; }
  // Whoever gets out after a hard crash. Its sounds come from where they stand
  const quarrel = street ? await createQuarrel({ group, phone, calm, shared, site, open: fights, mode: talk.mode, say: speak, hear: ({ name, u, v, loud = 1, chars }) => { if (!me) return; const { side, near } = where(u, v); play(name, { side, loud: loud * (0.45 + 0.55 * near), chars }); } }) : null;

  const company = {
    names: NAMES,
    // who: whoever sits in the back from the start, or null if you fetch them first. level: 1 and up, how much of the street there is (levels.js)
    begin(who, level = ++rides) { again = {}; if (street) attempt(() => talk.begin(who)); attempt(() => events?.begin({ ride: level, seconds: 62 })); quarrel?.begin(); show(); },
    board(who) { if (street) attempt(() => talk.board(who)); }, // they get in. What you did on the way to them still counts

    /* ---------- lines ---------- */
    // [{ who, name, text, meaning }], or none. Of the street, there is always something to say: if nobody has a line for this very part of it, then one about the whole
    react(moment, facts = {}) { return street ? attempt(() => { const all = talk.react(moment, facts); if (all.length || facts.quiet || !/^(baraat|cow|pothole|convoy)-/.test(moment)) return all; const who = !talk.ride?.passenger || rnd() < 0.5 ? 'driver' : 'uncles', one = talk.pick(moment.startsWith('convoy') ? 'vip' : moment.split('-')[0], who); return one ? [{ who, ...one }] : []; }, []).map((l) => ({ ...l, name: NAMES[l.who] ?? '' })) : []; },
    get clean() { return talk?.mode === 'shareef'; }, set clean(on) { if (talk) talk.mode = on ? 'shareef' : 'full'; if (quarrel) quarrel.mode = on ? 'shareef' : 'full'; },
    voice(line) { return speak(line); }, // { who, text, devanagari }. If its on is false nobody says it, so leave the bubble longer

    /* ---------- the street ---------- */
    // One step of it. What ride.step() needs: { boxes, more }
    step(dt, you, cars) {
      me = you; clock += dt;
      if (!events) return { boxes: [], more: {} };
      return attempt(() => { events.step(dt, me, cars); company.said.push(...events.said); listen(); return outside(route, me, events); }, { boxes: [], more: {} });
    },
    said: [], // what happened there since you last looked: { from, moment }
    get lift() { return events?.lift ?? 0; }, get triangles() { return (events?.group.visible ? events.triangles : 0) + (quarrel?.triangles ?? 0); }, get events() { return events; },

    /* ---------- the fight ---------- */
    get fight() { return quarrel ?? NOBODY; },
    // Every frame, after the ride's own step. While it holds, what is on the street is not drawn: the fight needs its triangles
    fighting(dt, you, stage) { if (!quarrel) return; me = you; quarrel.step(dt, you, stage); show(); },

    /* ---------- the small map ---------- */
    get map() { return map?.el ?? null; }, get minimap() { return map; }, // first in the box, or what lies beside it makes no room
    // Every frame. goal: { u, v, kind: 'pickup' or 'drop', name, far }, or null if there is nowhere to go
    chart(you, goal) { if (map) try { map.step(you, { goal, marks: events ? events.boxes.filter((b) => MARKS.has(b.kind)) : [] }); } catch (error) { console.error(error); map.el.remove(); map = null; } },

    /* ---------- sound ---------- */
    get loud() { return sound.on; }, set loud(on) { sound.set(on); },
    unlock() { sound.unlock(); },
    // Every frame of the ride. gas: 0 to 1
    drive(speed, gas) { attempt(() => { sound.engine(speed, gas); sound.street(hour(), busy); }); },
    horn(on) { honk?.stop(); honk = null; if (on) { honk = play('horn', { hold: true }); attempt(() => events?.horn()); } },
    toot(from) { if (me && from) { const { side, near } = where(from.u, from.v); play(HORNS[from.kind] ?? 'horn-car', { side, loud: 0.2 + 0.6 * near }); } },
    // What the ride noticed, as a sound. fast: metres a second
    hear(what, { fast = 0, side = 0, name, times = 1 } = {}) {
      const k = clamp(fast / 12, 0, 1);
      if (what === 'near') { play('near', { side, loud: 0.8 }); if (times > 1) play('coins', { loud: 0.25 + 0.1 * times }); }
      else if (what === 'crash') play('crash', { side: side * 0.5, loud: 0.6 + 0.4 * k });
      else if (what === 'bump') play(name === 'kerb' ? 'kerb' : 'crash', { side: side * 0.5, loud: name === 'kerb' ? 0.4 + 0.6 * k : 0.2 + 0.4 * k });
      else if (what === 'broke') play(name === 'basket' ? 'fruit' : name === 'barricade' ? 'railing' : 'crate', { side, loud: 0.8 });
      else if (what === 'scrape' || what === 'tyres') play(what, { side, loud: 0.3 + 0.6 * k });
      else play(what, { side });
    },
    // The ride is over: the street is empty, and the last sounds end by themselves
    over() { company.horn(false); attempt(() => events?.rest()); attempt(() => map?.rest()); quarrel?.rest(); show(); },
    rest() { company.horn(false); attempt(() => sound.rest()); }, // silence
    leave() { company.rest(); attempt(() => map?.rest()); quarrel?.dispose(); if (events) { events.group.removeFromParent(); attempt(() => events.dispose()); events = null; } },
  };
  function show() { if (events) events.group.visible = !quarrel?.holds; }
  function listen() { // what is heard on the street, from where it is
    for (const { name, u, v, loud } of events.heard) {
      if (name === 'siren') continue; // there is none, on purpose: nobody should look for a real one
      const { side, near } = where(u, v), called = CALLED[name] ?? name;
      if (name === 'band') { play('band', { side, loud, beat: events.beat }); continue; }
      if (clock - (again[called] ?? -9) < (AGAIN[called] ?? 0.5)) continue;
      again[called] = clock; play(called, { side, loud: loud * (0.25 + 0.75 * near) });
    }
  }
  return company;
}
