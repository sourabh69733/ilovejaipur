// The levels of the ride: the rupees you earn over the rides are the points, and each rank opens something that is there already:
// a passenger (fares.js), a kind of street event (events/) and somebody who gets out to fight (fight/).
// Only sums, so that Node can test them (tools/3d-tiles/drive-rides.mjs levels).
//
//   import { levels } from './levels.js';            // the one of this visit
//   levels.level, levels.name                        // 1 to 5, 'Naya Driver'
//   levels.rides(who), levels.fights(kind)           // whether this passenger gets in yet, and whether the driver of such a vehicle gets out
//   levels.next                                      // { name, left, part }: rupees to the next rank and how far you are, 0 to 1. null at the top
//   levels.earn(230)                                 // after a ride: { earned, up, level, name, opens: ['Groom rides with you', ...] }
//
// events.begin({ ride }) takes the level as it is: three kinds of event at level 1 and one more with each.

// from: rupees in all. who: gets in from here on. event: what is new on the street, in the order of KINDS in events/sums.js.
// fighter: who of WHO in fight/words.js gets out from here on. says: what the card tells about each of them
export const LEVELS = [
  { name: 'Naya Driver', meaning: 'New driver', from: 0, who: ['student', 'aunty'], event: ['cow', 'baraat', 'pothole'], fighter: ['car', 'scooter', 'auto'], says: [] },
  { name: 'Chalu', meaning: 'Street-smart', from: 250, who: ['groom'], event: ['convoy'], fighter: ['aunty'], says: ['The Groom rides with you', 'VIP convoys on the road', 'Aunty on her scooty fights back'] },
  { name: 'Ustaad', meaning: 'Master', from: 800, who: ['tourist'], event: ['scooter'], fighter: ['rickshaw'], says: ['The Tourist rides with you', 'A scooter with a fridge comes the wrong way', 'The rickshaw-wala fights back'] },
  { name: 'Johari Bazaar ka Sher', meaning: 'Lion of Johari Bazaar', from: 1600, who: ['office'], event: ['erickshaw'], fighter: [], says: ['The Office man rides with you', 'E-rickshaws stop where they like'] },
  { name: 'Badi Chaupar ka Badshah', meaning: 'Emperor of Badi Chaupar', from: 2800, who: [], event: ['monkey'], fighter: [], says: ['Monkeys. All of Jaipur is on your road now'] },
];
// What the ride calls a vehicle, and who gets out of it (WHO in fight/words.js)
const DRIVER = { car: 'car', car2: 'car', suv: 'car', scooter: 'scooter', scooter2: 'aunty', auto: 'auto', erickshaw: 'erickshaw', rickshaw: 'rickshaw' };

// THE ONE PLACE that knows where the rupees are kept: here, in a variable, so for this visit only. Nothing is stored: a rule of the site.
// If that is ever decided otherwise, change these two and nothing else.
let purse = 0;
const VISIT = { read: () => purse, write: (rupees) => { purse = rupees; } };

export function createLevels({ read, write } = VISIT) {
  const at = (rupees) => LEVELS.findLastIndex((l) => rupees >= l.from);
  const upTo = (key, k = at(read())) => LEVELS.slice(0, k + 1).flatMap((l) => l[key]);
  return {
    get rupees() { return read(); },
    get level() { return at(read()) + 1; }, get name() { return LEVELS[at(read())].name; }, get meaning() { return LEVELS[at(read())].meaning; },
    get next() { const k = at(read()), to = LEVELS[k + 1]; return to ? { name: to.name, left: to.from - read(), part: (read() - LEVELS[k].from) / (to.from - LEVELS[k].from) } : null; },
    rides: (who) => upTo('who').includes(who),
    fights: (kind) => upTo('fighter').includes(DRIVER[kind]),
    get events() { return upTo('event'); },
    // After a ride. A ride that cost more than it brought in takes nothing away: a rank is never lost
    earn(rupees) {
      const before = at(read()), earned = Math.max(0, Math.round(rupees) || 0);
      write(read() + earned);
      const now = at(read());
      return { earned, up: now > before, level: now + 1, name: LEVELS[now].name, opens: LEVELS.slice(before + 1, now + 1).flatMap((l) => l.says) };
    },
  };
}
export const levels = createLevels();
