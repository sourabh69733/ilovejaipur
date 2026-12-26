// Picks what somebody says on a ride. The writing is in passengers.js, driver.js, street.js and painted.js, the lines a native
// speaker has to look at in unsure.js, and tools/3d-tiles/check-lines.mjs checks them all.
//
//   const lines = createLines({ mode: 'full', rnd });
//   lines.pick('nearMiss', 'aunty')  // { text, meaning, horn }, or null if they have nothing to say to that
//   lines.pick('headline', 'wreck')  // or 'clean'
//   lines.pick('any', 'slogans')     // a slogan goes with any moment
//   lines.mode = 'shareef';          // clean from now on
//
// horn is [from, to] in the text, to not included: text.slice(from, to) is the word a horn may land on. Or null.
// One createLines for the whole visit: then the next ride has new lines too. Nothing is said twice until a group runs out.
import { rider, aunty, office, student, groom, tourist } from './passengers.js';
import { driver } from './driver.js';
import { others, seller, constable, uncles } from './street.js';
import { slogans, headlines } from './painted.js';

export const COMMON = ['start', 'nearMiss', 'bump', 'crash', 'fruit', 'wrongSide', 'still', 'speeding', 'arriveGood', 'arriveBad', 'headline'];
export const RARE = ['cow', 'baraat', 'vip', 'pothole', 'erickshaw', 'haggle', 'quit'];
export const MOMENTS = [...COMMON, ...RARE];
export const PASSENGERS = ['aunty', 'office', 'student', 'groom', 'tourist'];

// Whose lines they use, the first ones first. The tourist has only their own
export const WHO = {
  aunty: [aunty, rider], office: [office, rider], student: [student, rider], groom: [groom, rider], tourist: [tourist],
  driver: [driver], others: [others], seller: [seller], constable: [constable], uncles: [uncles], slogans: [slogans],
  clean: [{ headline: headlines.clean }], wreck: [{ headline: headlines.wreck }],
};

function read([marked, meaning]) {
  const from = marked.indexOf('['), to = marked.indexOf(']') - 1;
  return { text: marked.replace(/[[\]]/g, ''), meaning, horn: from < 0 ? null : [from, to] };
}
const ready = new Map(); // a group as it is written, and its lines as they are said
function lines(group, mode) {
  if (!ready.has(group)) ready.set(group, { both: [], full: [], shareef: [], ...Object.fromEntries(Object.entries(group).map(([k, list]) => [k, list.map(read)])) });
  const g = ready.get(group);
  return [...g[mode], ...g.both];
}

// All that somebody can say at a moment: a list for each of the voices they use
export function linesFor(moment, who, mode = 'full') {
  if (!Object.hasOwn(WHO, who)) throw new Error(`Nobody is called ${who}`);
  if (moment !== 'any' && !MOMENTS.includes(moment)) throw new Error(`No moment is called ${moment}`);
  if (mode !== 'full' && mode !== 'shareef') throw new Error(`No mode is called ${mode}`);
  return WHO[who].map((voice) => voice[moment] ?? voice.any).filter(Boolean).map((group) => lines(group, mode)).filter((list) => list.length);
}

export function createLines({ mode = 'full', rnd = Math.random } = {}) {
  const said = new Set();
  return {
    mode,
    pick(moment, who) {
      const lists = linesFor(moment, who, this.mode);
      if (!lists.length) return null;
      let fresh = lists.map((list) => list.filter((l) => !said.has(l))).find((list) => list.length);
      if (!fresh) { // all said: from the start again, but not with the one they said last
        const all = lists.flat(), last = [...said].findLast((l) => all.includes(l));
        for (const l of all) said.delete(l);
        fresh = lists[0].filter((l) => l !== last);
        if (!fresh.length) fresh = lists[0];
      }
      const line = fresh[Math.floor(rnd() * fresh.length)];
      said.add(line);
      return { ...line };
    },
  };
}
