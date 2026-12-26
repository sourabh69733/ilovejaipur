// Who says what on a ride, and what they remember of it. The writing is in passengers.js, driver.js, street.js and painted.js,
// what each passenger wants in wishes.js, what depends on the ride so far in memory.js, two people talking in exchanges.js, and
// the lines a native speaker has to look at in unsure.js, and the women's lines in Devanagari, for the voice, in devanagari.js. tools/3d-tiles/check-lines.mjs checks them all.
//
//   const lines = createLines({ mode: 'full', rnd }); // one for the whole visit: the next ride has new lines, and they remember you
//   lines.begin();                                    // a ride: counts from nothing, and nobody is in the back yet
//   lines.react('pickup');                            // the driver, alone. 'start' does the same as long as nobody has got in
//   lines.board('aunty');                             // she gets in. Then 'start'. What you did on the way to her still counts
//   lines.begin('aunty');                             // the two at once, for a ride that begins with her in the back
//   lines.react('crash', { victim: car });            // [{ who, text, meaning, horn }], one or two, or none: nobody speaks
//                                                     // and devanagari, the same line in that script, if a woman says it
//   lines.react('wish');                              // what they want from this ride. Then 'good' and 'bad', and 'won' or 'lost'
//   lines.react('arriveBad', { fare: 180 });          // the end: what it came to, the fare, and the last word. Three
//   lines.ride                                        // the counts: hits, crashes, bumps, near, fruit, stalls, cows, swears, stood
//   lines.pick('nearMiss', 'aunty')                   // one line of one person, { text, meaning, horn }, or null
//   lines.pick('headline', 'wreck')                   // or 'clean'. And pick('any', 'slogans')
//   lines.mode = 'shareef';                           // clean from now on
//
// facts, all of them optional. victim: whoever was hit or nearly hit, anything that is the same thing the next time, or null if it
// was a kerb and there is nobody to shout. quiet: true if there is no room for a line now, so it is counted and nothing is said.
// seconds: how long you have stood since the last 'still'. what, for 'broke': what was knocked over. fare. bill: rupees of damage
// so far, from footpath/, with each of its moments and at the end. around: who of 'uncles'
// and 'constable' is near enough to speak. Leave it out if both are.
// 'won' and 'lost' are remembered: after 'lost' nobody says that the pickle is fine. The first of the two settles it, and after it
// all five are silent. If a crash settles it, call 'crash' with quiet and then 'won' or 'lost'. It is safe to call 'good' and 'bad'
// often: when a passenger has said what they have, they say nothing.
// 'convoy-gap' is what tells you to steer, so do not call it with quiet. The ends, 'arriveGood' and 'arriveBad', are all in memory.js,
// so there is nothing to pick for them.
// A moment is one of MOMENTS, or what drive/, events/ and footpath/ call it: 'near', 'broke', 'convoy', 'cow-horn', 'footpath-fruit'...
// With nobody in the back no passenger speaks, and nobody speaks to one.
//
// horn is [from, to] in the text, to not included: text.slice(from, to) is the word a horn may land on. Or null.
import { rider, aunty, office, student, groom, tourist } from './passengers.js';
import { driver } from './driver.js';
import { others, seller, constable, uncles } from './street.js';
import { slogans, headlines } from './painted.js';
import { memory, ending } from './memory.js';
import { wishes } from './wishes.js';
import { exchanges } from './exchanges.js';
import { footpath, OWNERS } from './footpath.js';
import { devanagari, WOMEN } from './devanagari.js';

export { WOMEN }; // whose lines have a spelling in Devanagari as well
export { OWNERS }; // the people of the footpath: { potter: 'Potter', ... }, who they are in an answer and what to call them

export const COMMON = ['start', 'nearMiss', 'bump', 'crash', 'fruit', 'wrongSide', 'still', 'speeding', 'arriveGood', 'arriveBad', 'headline'];
export const RARE = ['cow', 'baraat', 'vip', 'pothole', 'erickshaw', 'monkey', 'scooter', 'haggle', 'quit', 'dare'];
export const CONVOY = ['convoy-gap', 'ambulance', 'ambulance-through', 'ambulance-held']; // named as events/ says them
export const WISHES = ['wish', 'good', 'bad', 'won', 'lost'];
export const FOOTPATH = ['chai', 'cloth', 'crates', 'hen', 'pots', 'sabzi', 'panipuri', 'mojris', 'quilts', 'scooter', 'dominoes', 'pigeons', 'cart', 'cards', 'balloons'].map((m) => `footpath-${m}`); // and the fruit, which is 'fruit'
export const ASIDE = ['sari', 'last-pot', 'chappal', 'dive', 'hang', 'fist'].map((m) => `footpath-${m}`); // what comes with those, with fewer lines
export const STALLS = FOOTPATH.filter((m) => !/hen|dominoes|pigeons|balloons/.test(m)); // what is broken afterwards
export const MOMENTS = [...COMMON, ...RARE, ...CONVOY, ...WISHES, ...FOOTPATH, ...ASIDE, 'pickup'];
export const PASSENGERS = ['aunty', 'office', 'student', 'groom', 'tourist'];

// Whose lines they use, the first ones first. The tourist has only their own, and the aunty borrows nothing with swearing in it
const clean = (voice) => Object.fromEntries(Object.entries(voice).map(([moment, { both = [] }]) => [moment, { both }]));
const on = (who) => Object.fromEntries(Object.entries(footpath[who]).map(([moment, group]) => [`footpath-${moment}`, group])); // on the footpath
const all = { ...rider, ...on('rider') };
export const WHO = {
  aunty: [{ ...aunty, ...wishes.aunty, ...on('aunty') }, clean(all)], office: [{ ...office, ...wishes.office, ...on('office') }, all], student: [{ ...student, ...wishes.student, ...on('student') }, all],
  groom: [{ ...groom, ...wishes.groom, ...on('groom') }, all], tourist: [{ ...tourist, ...wishes.tourist, ...on('tourist') }],
  driver: [{ ...driver, ...on('driver') }], others: [{ ...others, ...on('others') }], seller: [seller], constable: [{ ...constable, ...on('constable') }], uncles: [{ ...uncles, ...on('uncles') }], slogans: [slogans],
  clean: [{ headline: headlines.clean }], wreck: [{ headline: headlines.wreck }],
  ...Object.fromEntries(Object.keys(OWNERS).map((who) => [who, [on(who)]])),
};

// Swearing, in Hindi: to count it
export const SWEARS = /bhenchod|madarchod|chuti(?:ya|ye)|bhosdi\w*|la[uv]d[aeu]\w*|\blod[eua]\b|gaand|jhaatu|chud\w*|\bchod\b|\bhara+m\w*|\bsaal[ae]\b|kamin[ea]|kutte ke|\bghanta\b|\bphat(?:i|\s)|\bpel diya/gi;
export const swearsIn = (text) => text.match(SWEARS)?.length ?? 0;

function read([marked, meaning, not = '']) {
  const from = marked.indexOf('['), to = marked.indexOf(']') - 1;
  return { text: marked.replace(/[[\]]/g, ''), meaning, horn: from < 0 ? null : [from, to], not: not.split(' ') };
}
const ready = new Map(); // a group as it is written, and its lines as they are said
function lines(group, mode) {
  if (!ready.has(group)) ready.set(group, { both: [], full: [], shareef: [], ...Object.fromEntries(Object.entries(group).map(([k, list]) => [k, list.map(read)])) });
  const g = ready.get(group);
  return [...g[mode], ...g.both];
}

// All that somebody can say at a moment: a list for each of the voices they use. ride: without what is 'not lost' if it is, and
// without what is 'not empty' if nobody sits in the back
export function linesFor(moment, who, mode = 'full', ride = null) {
  if (!Object.hasOwn(WHO, who)) throw new Error(`Nobody is called ${who}`);
  if (moment !== 'any' && !MOMENTS.includes(moment)) throw new Error(`No moment is called ${moment}`);
  if (mode !== 'full' && mode !== 'shareef') throw new Error(`No mode is called ${mode}`);
  return WHO[who].map((voice) => voice[moment] ?? voice.any).filter(Boolean).map((group) => lines(group, mode).filter((l) => !l.not.includes(who) && !(ride?.lost && l.not.includes('lost')) && !(ride && !ride.passenger && l.not.includes('empty')))).filter((list) => list.length);
}

/* ---------- the ride ---------- */
const CALLED = { near: 'nearMiss', convoy: 'vip', 'convoy-dare': 'dare', 'convoy-cut': 'dare', 'erickshaw-stop': 'erickshaw', 'footpath-fruit': 'fruit' }; // what drive/ and events/ call it
const COUNTS = { crash: 'crashes', bump: 'bumps', nearMiss: 'near', fruit: 'fruit', cow: 'cows', ...Object.fromEntries(STALLS.map((m) => [m, 'stalls'])) };
// Who speaks if nobody remembers anything: more often the ones who are here twice
const TALKERS = {
  start: ['passenger', 'passenger', 'driver'], nearMiss: ['passenger', 'passenger', 'driver', 'others', 'others', 'uncles', 'constable'], bump: ['passenger', 'passenger', 'others', 'others', 'driver'],
  crash: ['passenger', 'passenger', 'others', 'others', 'driver', 'uncles', 'constable'], fruit: ['seller', 'seller', 'passenger', 'driver', 'uncles', 'constable'], wrongSide: ['passenger', 'others', 'driver', 'constable', 'uncles'],
  still: ['passenger', 'others', 'driver', 'uncles', 'constable'], speeding: ['passenger', 'passenger', 'driver', 'others', 'uncles', 'constable'], cow: ['passenger', 'driver', 'uncles', 'constable'], baraat: ['passenger', 'driver', 'others', 'uncles'],
  vip: ['constable', 'passenger', 'driver', 'others', 'uncles'], pothole: ['passenger', 'driver', 'others', 'uncles'], erickshaw: ['passenger', 'driver', 'others'], monkey: ['passenger', 'driver', 'uncles'], scooter: ['passenger', 'driver', 'constable'],
  haggle: ['passenger', 'driver'], quit: ['passenger'], dare: ['passenger', 'passenger', 'driver', 'constable', 'others', 'uncles'],
  'convoy-gap': ['passenger', 'driver'], ambulance: ['passenger', 'driver', 'others', 'constable'], 'ambulance-through': ['passenger', 'driver', 'others', 'constable', 'uncles'],
  'ambulance-held': ['others', 'others', 'passenger', 'constable', 'uncles', 'driver'],
  wish: ['passenger'], good: ['passenger'], bad: ['passenger'], won: ['passenger'], lost: ['passenger'], pickup: ['driver'],
  ...Object.fromEntries([...FOOTPATH, ...ASIDE].map((m) => [m, talkersOn(m)])),
};
function talkersOn(moment) { // whose stall it is three times, whoever is in the back twice, and everybody else who has something to say
  const has = (who) => !!footpath[who][moment.slice(9)], own = [...Object.keys(OWNERS), ...(/scooter|dominoes/.test(moment) ? ['others'] : moment === 'footpath-cards' ? ['uncles'] : [])].filter(has);
  return [...own, ...own, ...own, 'passenger', 'passenger', ...['others', 'constable', 'uncles', 'driver'].filter((who) => has(who) && !own.includes(who))];
}
const NUMBERS = 'zero ek do teen chaar paanch chhe saat aath nau das gyaarah baarah terah chaudah pandrah solah satrah atharah unnees bees'.split(' ');
const REMEMBER = 0.7, TALK = 0.4, STRONG = 0.85; // how often something remembered is said, and if not, how often two people talk. And how often a line with swearing goes first, if there is one

// {hits} and the like: a word in the line, a figure in the English and for the fare
export function filled(text, r, words) {
  const s = text.replace(/{(\w+)}/g, (_, k) => (words && k !== 'fare' && NUMBERS[r[k]]) || String(r[k]));
  return s[0].toUpperCase() + s.slice(1);
}
// What a woman says, for a Hindi voice, with the numbers as figures. Nothing for the others
const inHindi = (who, written, r) => (WOMEN.includes(who) && Object.hasOwn(devanagari, written) ? { devanagari: r ? filled(devanagari[written], r, false) : devanagari[written] } : {});
// The ways of saying a rule or an exchange, each a list of [who, line, meaning]
export const waysOf = (group, mode) => [...(group[mode] ?? []), ...(group.both ?? [])].map((way) => (Array.isArray(way[0]) ? way : [way]));

export function createLines({ mode = 'full', rnd = Math.random } = {}) {
  const said = new Set(), times = new Map(), met = {}, before = { fruit: 0, crashes: 0, chai: 0 }; // said, times: in the whole visit. before: on the rides before this one
  let r = null, done = new Set(), now = new Set(), victims = new Map(), lastSteps = '', lastWho = '';
  const any = (list) => list[Math.floor(rnd() * list.length)];
  const count = (who, text) => { if (!r || ['slogans', 'clean', 'wreck', 'tourist'].includes(who)) return; const n = swearsIn(text); r.swears += n; if (n && who === r.passenger) r.swore += n; };

  const known = (passenger) => { if (!PASSENGERS.includes(passenger)) throw new Error(`No passenger is called ${passenger}`); };
  function begin(passenger = null) {
    if (passenger !== null) known(passenger);
    if (r) { before.fruit += r.fruit; before.crashes += r.crashes; before.chai += r.chai; }
    r = { passenger: null, met: 0, before, stalls: 0, chai: 0, bill: 0, hits: 0, crashes: 0, bumps: 0, near: 0, fruit: 0, cows: 0, stood: 0, same: 0, swears: 0, swore: 0, told: 0, fare: 200, shareef: false, won: false, lost: false };
    done = new Set(); now = new Set(); victims = new Map(); lastSteps = lastWho = '';
    if (passenger) board(passenger);
  }
  // They get in: the same ride, so what you did on the way to them still counts
  function board(passenger) {
    known(passenger);
    if (!r) begin();
    r.passenger = passenger; r.met = met[passenger] = (met[passenger] ?? 0) + 1;
  }

  function pick(moment, who) {
    const lists = linesFor(moment, who, api.mode, r);
    if (!lists.length) return null;
    let fresh = lists.map((list) => list.filter((l) => !said.has(l))).find((list) => list.length);
    if (!fresh) { // all said: from the start again, but not with the one they said last
      const all = lists.flat(), last = [...said].findLast((l) => all.includes(l));
      for (const l of all) said.delete(l);
      fresh = lists[0].filter((l) => l !== last);
      if (!fresh.length) fresh = lists[0];
    }
    const strong = api.mode === 'full' ? fresh.filter((l) => swearsIn(l.text)) : [];
    const line = any(strong.length && rnd() < STRONG ? strong : fresh), { text, meaning, horn } = line;
    said.add(line); now.add(line);
    count(who, text);
    return { text, meaning, horn: horn && [...horn], ...inHindi(who, text) };
  }

  // The ways in which these people can say it: 'passenger' is not the tourist, and a passenger who is not here says nothing
  const here = (who, around) => (who === 'passenger' ? !!r.passenger && r.passenger !== 'tourist' : PASSENGERS.includes(who) ? who === r.passenger : !['uncles', 'constable', 'others'].includes(who) || around.includes(who));
  const ways = (group, around) => waysOf(group, api.mode).filter((way) => way.every(([who, text]) => here(who, around) && !(who === 'passenger' && r.passenger === 'aunty' && swearsIn(text)))); // her swearing is her own
  function say(list) { // the one that was said least
    const least = Math.min(...list.map((way) => times.get(way[0][1]) ?? 0)), way = any(list.filter((w) => (times.get(w[0][1]) ?? 0) === least));
    times.set(way[0][1], least + 1);
    const counts = { ...r }; // from before these are said
    return way.map(([role, marked, meaning]) => {
      const who = role === 'passenger' ? r.passenger : role, line = read([filled(marked, counts, true), filled(meaning, counts, false)]);
      count(who, line.text);
      lastWho = who;
      return { who, text: line.text, meaning: line.meaning, horn: line.horn, ...inHindi(who, marked.replace(/[[\]]/g, ''), counts) };
    });
  }

  // What somebody remembers: first what is sure, then any of the others
  function remembered(moment, around) {
    const open = [], stories = new Set();
    for (const rule of memory) {
      if (done.has(rule) || !(rule.on === moment || Array.isArray(rule.on) && rule.on.includes(moment)) || rule.with && rule.with !== r.passenger || rule.steps && (stories.has(rule.steps) || rule.steps === lastSteps)) continue;
      if (rule.at && !rule.at(r)) continue;
      const list = ways(rule, around).filter((way) => !(rule.once && times.has(way[0][1])));
      if (!list.length) continue;
      if (rule.steps) stories.add(rule.steps);
      open.push({ rule, list });
      if (rule.steps === r.passenger) open.push({ rule, list }); // the story of whoever is in the back is the one to follow
    }
    const sure = open.find((o) => o.rule.sure), plain = !MOMENTS.includes(moment); // 'cow-horn': there is nothing else to say
    const one = sure ?? (open.length && (plain || rnd() < REMEMBER) ? any(open) : null);
    if (!one) return null;
    done.add(one.rule);
    lastSteps = one.rule.steps ?? '';
    if (lastSteps && lastSteps === r.passenger) r.told++;
    return say(one.list);
  }

  function react(moment, facts = {}) {
    if (!r) begin();
    linesFor('any', 'driver', api.mode); // a wrong mode is noticed here
    let what = CALLED[moment] ?? moment;
    if (what === 'broke') what = facts.what === 'chair' || facts.what === 'barricade' ? facts.what : 'fruit';
    if (what === 'start' && !r.passenger) what = 'pickup'; // nobody to say hello to yet
    if (what === 'footpath-uncle') return []; // he floats over the auto and sits down again, and nobody says a word
    if (!MOMENTS.includes(what) && !memory.some((m) => m.on === what) && !/^(cow|baraat|convoy|pothole|scooter|erickshaw|monkey)-/.test(what)) throw new Error(`No moment is called ${moment}`);
    r.shareef = api.mode === 'shareef';
    if (COUNTS[what]) r[COUNTS[what]]++;
    if (what === 'footpath-chai') r.chai++;
    r.hits = r.crashes + r.bumps + r.fruit + r.stalls;
    if (facts.bill !== undefined) r.bill = facts.bill;
    if (WISHES.includes(what) && (r.won || r.lost)) return []; // settled
    if (what === 'won' || what === 'lost') r[what] = true;
    if (what === 'still') r.stood += facts.seconds ?? 0;
    if (facts.fare !== undefined) r.fare = facts.fare;
    r.same = 0;
    if (facts.victim !== undefined && facts.victim !== null) { r.same = (victims.get(facts.victim) ?? 0) + 1; victims.set(facts.victim, r.same); }
    if (facts.quiet) return [];
    const around = [...(facts.around ?? ['uncles', 'constable']), ...(facts.victim === null ? [] : ['others']), ...(what === 'footpath-chai' || what === 'footpath-cards' ? ['uncles'] : [])]; // it is where they sit

    if (what === 'headline') { const who = r.hits ? 'wreck' : 'clean'; return [{ who, ...pick('headline', who) }]; }
    if (what === 'arriveGood' || what === 'arriveBad') {
      const counts = { ...r }, lines = [];
      for (const part of ['sum', 'fare', 'last']) {
        const open = ending.filter((e) => e.part === part && (!e.with || e.with === r.passenger) && e.at(counts)), sure = open.filter((e) => e.sure), list = (sure.length ? sure : open).flatMap((e) => ways(e, around));
        if (list.length) lines.push(...say(list));
      }
      return lines;
    }
    const memoryOf = remembered(what, around);
    if (memoryOf) return memoryOf;
    lastSteps = '';
    if (!MOMENTS.includes(what)) return [];
    const talk = exchanges[what] ? ways(exchanges[what], around).filter((way) => !times.has(way[0][1])) : [];
    if (talk.length && rnd() < TALK) return say(talk);
    if (WISHES.includes(what) && (!r.passenger || linesFor(what, r.passenger, api.mode, r).flat().every((l) => now.has(l)))) return []; // they have said what they have
    const able = TALKERS[what].filter((who) => (who === 'passenger' ? r.passenger : here(who, around))).map((who) => (who === 'passenger' ? r.passenger : who)).filter((who) => linesFor(what, who, api.mode, r).length);
    if (!able.length) return [];
    const fresh = able.filter((who) => linesFor(what, who, api.mode, r).flat().some((l) => !said.has(l))), from = fresh.length ? fresh : able, others = from.filter((who) => who !== lastWho); // somebody with something new to say, and not the last one again
    lastWho = any(others.length ? others : from);
    return [{ who: lastWho, ...pick(what, lastWho) }];
  }

  const api = { mode, begin, board, react, pick, get ride() { if (!r) return null; const { passenger, hits, crashes, bumps, near, fruit, stalls, cows, swears, swore, stood } = r; return { passenger, hits, crashes, bumps, near, fruit, stalls, cows, swears, swore, stood }; } };
  return api;
}
