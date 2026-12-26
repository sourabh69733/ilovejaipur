// What people say on the ride in the auto (jaipur-3d-map/lines/): enough lines for every moment, clean and not clean, none twice,
// no more than there were, no joke told too often, short enough to read at the wheel, each with its English. And that they remember the ride rightly.
//
//   node tools/3d-tiles/check-lines.mjs                 the check
//   node tools/3d-tiles/check-lines.mjs read aunty      somebody's lines, to read. shareef after it: the clean ones
//   node tools/3d-tiles/check-lines.mjs unsure          the lines a native speaker has to look at
import * as passengers from '../../jaipur-3d-map/lines/passengers.js';
import * as cab from '../../jaipur-3d-map/lines/driver.js';
import * as street from '../../jaipur-3d-map/lines/street.js';
import * as painted from '../../jaipur-3d-map/lines/painted.js';
import { devanagari } from '../../jaipur-3d-map/lines/devanagari.js';
import unsure from '../../jaipur-3d-map/lines/unsure.js';
import { memory, ending } from '../../jaipur-3d-map/lines/memory.js';
import { wishes } from '../../jaipur-3d-map/lines/wishes.js';
import { footpath } from '../../jaipur-3d-map/lines/footpath.js';
import { exchanges } from '../../jaipur-3d-map/lines/exchanges.js';
import { createLines, linesFor, filled, waysOf, swearsIn, COMMON, RARE, CONVOY, WISHES, FOOTPATH, ASIDE, STALLS, OWNERS, WOMEN, MOMENTS, PASSENGERS, WHO } from '../../jaipur-3d-map/lines/lines.js';

const LONGEST = 45, LONGEST_MEANING = 55, MODES = ['full', 'shareef'];
const MOST = 1200; // lines in all. A new one has to be better than an old one, which then goes
const EACH = { common: 5, rare: 3, convoy: 1, footpath: 1, wish: 2 }, TOURIST = { common: 3, rare: 2, convoy: 2, footpath: 1, wish: 2 }; // how many each passenger has for a moment. The tourist has only their own
// Swearing in both languages, for the clean lines. An insult counts, a mild 'uff' does not
const SWEARING = /ch[uo]d|chut(?!t|ney)|gaand|gand\b|bhosd|bhench|madarch|behen ke|\bla[uv]d|\blod[eua]\b|jhaa?n?t(?!k)|\btatt[eo]n?\b|\bhara+m|\bsaal[ae]\b|kamin[ea]|\bkutt[aei]\b|\bghanta\b|\bpel\b|\bphat[ia]?\b|bhaad mein|suhaagraat|fuck|shit|\barse|\bass\b|dick|cunt|bastard|\bsod\b|\bballs\b|\bhell\b|damn|screw|bitch|virgin|\bpubes?\b/i;
// What events/ says, all of it: see events.said. One of these that is not known stops the ride, so a new one goes in here as well
const EVENTS = 'cow cow-wait cow-horn cow-leaves baraat baraat-wait baraat-beat baraat-off baraat-open baraat-groom baraat-bolts convoy convoy-cars convoy-empty convoy-over convoy-gap convoy-cut ambulance ambulance-through ambulance-held pothole pothole-salute pothole-moon scooter scooter-past erickshaw erickshaw-stop erickshaw-go monkey monkey-on monkey-fare monkey-snack'.split(' ');
// And what footpath/ says, all of it: the moments in its stalls.js, sums.js, people.js and bikes.js. No line for the uncle who floats, on purpose
const STREETSIDE = 'chai fruit cloth sari crates hen pots last-pot sabzi panipuri mojris chappal quilts scooter dominoes pigeons cart cards balloons dive hang fist uncle'.split(' ').map((m) => `footpath-${m}`);
const PROTECTED = /bhidu|jhakaa?s/i; // catchphrases a court has protected

const problems = [], wrong = (text) => problems.push(text);
const headline = (voice) => ({ headline: voice });
const VOICES = { ...passengers, ...cab, ...street, ...Object.fromEntries(Object.entries(footpath).map(([who, voice]) => [Object.hasOwn(OWNERS, who) ? who : `${who} on the footpath`, Object.fromEntries(Object.entries(voice).map(([m, g]) => [`footpath-${m}`, g]))])), slogans: painted.slogans, ...Object.fromEntries(Object.entries(wishes).map(([who, w]) => [`${who} wishes`, w])), clean: headline(painted.headlines.clean), wreck: headline(painted.headlines.wreck) };
const plain = (marked) => marked.replace(/[[\]]/g, '');
// What people say to each other, as [where, kind, the way of saying it]
const KINDS = ['both', ...MODES];
const spoken = [...memory.map((m, k) => [`memory.js, ${k + 1}: ${m.on}`, m]), ...ending.map((e) => [`ending, ${e.part}`, e]), ...Object.entries(exchanges).map(([m, g]) => [`exchanges.js, ${m}`, g])]
  .flatMap(([at, g]) => KINDS.flatMap((kind) => (g[kind] ?? []).map((way) => [at, kind, Array.isArray(way[0]) ? way : [way], g.with])));
const written = [...Object.values(VOICES).flatMap((v) => Object.values(v)).flatMap((g) => Object.values(g).flat()), ...spoken.flatMap(([, , way]) => way.map(([, ...line]) => line))]; // every line there is

const [what, name, how] = process.argv.slice(2);
if (what === 'read') {
  if (!VOICES[name]) { console.log(`Who? ${Object.keys(VOICES).join(', ')}`); process.exit(1); }
  for (const [moment, group] of Object.entries(VOICES[name])) {
    console.log(`\n${moment}`);
    for (const kind of [how === 'shareef' ? 'shareef' : 'full', 'both']) for (const [text, meaning] of group[kind] ?? []) console.log(`  ${text.padEnd(LONGEST + 4)}${meaning}`);
  }
  process.exit(0);
}
if (what === 'unsure') {
  const all = new Map(written.map(([t, m]) => [plain(t), m]));
  for (const [why, list] of Object.entries(unsure)) console.log(`\n${why}\n${list.map((t) => `  ${t.padEnd(LONGEST + 2)}${all.get(t)}`).join('\n')}`);
  process.exit(0);
}

/* ---------- every line ---------- */
const seen = new Map();
let count = 0, horns = 0, talk = 0;
const alive = new Set(), tothem = new Set(); // what nobody says any more when they have lost, and what is said to a passenger
const borrowed = new Set([...Object.values(passengers.rider).flatMap((g) => g.full ?? []), ...spoken.flatMap(([, , way]) => way).filter(([who, t]) => who === 'passenger' && swearsIn(t)).map(([, t]) => [t])].map(([t]) => plain(t))); // the swearing of the others, which is not for the aunty
// Seconds a line takes when it is spoken at the usual speed, as sound/speech.js counts it, held against 1,150 lines spoken by the voice of a Mac: right to 0.2 s.
// A voice goes 1.3 times as fast at most and is cut after 2.3 s, so 3.2 is about where a line loses its end, and the end is the joke
const saying = (text) => 0.13 + 0.056 * text.length + 0.29 * (text.match(/[.,!?]+ /g)?.length ?? 0), SPOKEN = 3.2, WORDS = 9;
function look(at, kind, marked, meaning) { // what holds for every line, whoever says it
  const text = plain(marked);
  count++;
  if (!meaning?.trim()) wrong(`${at}: "${text}" has no meaning`);
  if (text.length > LONGEST) wrong(`${at}: "${text}" is ${text.length} long`);
  if (!at.startsWith('slogans') && (saying(text) > SPOKEN || text.split(' ').length > WORDS)) wrong(`${at}: "${text}" takes too long to say: ${saying(text).toFixed(1)} s, ${text.split(' ').length} words`);
  if (meaning?.length > LONGEST_MEANING) wrong(`${at}: the meaning of "${text}" is ${meaning.length} long`);
  if (/[^\x20-\x7e]/.test(marked + meaning)) wrong(`${at}: "${text}" has a letter or a dash that is not on a plain keyboard`);
  if (/ -{1,2} /.test(marked + meaning)) wrong(`${at}: "${text}" has a dash`);
  if (marked !== text) { horns++; if (!/^[^[\]]*\[[^[\]\s][^[\]]*\][^[\]]*$/.test(marked)) wrong(`${at}: the horn in "${marked}" is not one [word]`); }
  if (kind !== 'full' && SWEARING.test(`${text} ${meaning}`)) wrong(`${at}: "${text}" swears where it is clean`);
  if (PROTECTED.test(text)) wrong(`${at}: "${text}" has somebody's catchphrase`);
}
const keyOf = (text) => plain(text).toLowerCase().replace(/[^a-z0-9{}]+/g, ' ').trim();
for (const [who, voice] of Object.entries(VOICES)) for (const [moment, group] of Object.entries(voice)) {
  const at = `${who}, ${moment}`;
  if (moment !== 'any' && !MOMENTS.includes(moment)) wrong(`${at}: no such moment`);
  for (const [kind, list] of Object.entries(group)) {
    if (!['both', ...MODES].includes(kind)) wrong(`${at}: no such kind as ${kind}`);
    for (const line of list) {
      const [marked, meaning, not] = line, text = plain(marked), key = keyOf(marked);
      look(at, kind, marked, meaning);
      if (line.length > 3 || not !== undefined && not !== 'not lost' && not !== 'not empty' && !(who === 'rider' && /^not( (aunty|office|student|groom))+$/.test(not))) wrong(`${at}: "${text}" has a third part that is not 'not somebody', 'not lost' or 'not empty'`);
      if (not === 'not lost') alive.add(text);
      if (not === 'not empty') tothem.add(text);
      if (seen.has(key)) wrong(`${at}: "${text}" is also said by ${seen.get(key)}`);
      seen.set(key, at);
      if (who.startsWith('tourist') && kind !== 'both') wrong(`${at}: the tourist does not swear`);
    }
  }
}
const LONG = { hits: 14, cows: 14, swears: 14, swore: 14, near: 14, fare: 1200, bill: 2920 }; // chaudah is the longest number
for (const [at, kind, way, only] of spoken) {
  if (way.length > 2) wrong(`${at}: ${way.length} lines, and nobody waits for a third`);
  for (const [who, marked, meaning] of way) {
    if (!Object.hasOwn(WHO, who) && who !== 'passenger') wrong(`${at}: nobody is called ${who}`);
    if (only && PASSENGERS.includes(who) && who !== only) wrong(`${at}: ${who} speaks on the ride of ${only}`);
    look(at, kind, filled(marked, LONG, true), filled(meaning ?? '?', LONG, false));
    if (/undefined/.test(filled(marked + meaning, LONG, true))) wrong(`${at}: "${marked}" has a number nobody counts`);
  }
  const key = keyOf(way[0][1]) + (way.length > 1 ? ` / ${keyOf(way[1][1])}` : '');
  if (seen.has(key)) wrong(`${at}: "${plain(way[0][1])}" is also said by ${seen.get(key)}`);
  seen.set(key, at);
}
for (const m of memory) for (const on of [m.on].flat()) if (!MOMENTS.includes(on) && !/^(chair|barricade|(cow|baraat|convoy|pothole|scooter|erickshaw|monkey)-[a-z]+)$/.test(on)) wrong(`memory.js: no such moment as ${on}`);
for (const who of Object.keys(footpath)) for (const m of Object.keys(footpath[who])) if (!STREETSIDE.includes(`footpath-${m}`)) wrong(`footpath.js, ${who}: footpath/ never says ${m}`);
for (const m of STREETSIDE) if (m !== 'footpath-fruit' && m !== 'footpath-uncle' && !MOMENTS.includes(m)) wrong(`${m} is not a moment`);

/* ---------- no joke too often ---------- */
const OFTEN = { // a shape, and how many lines may have it
  '"X hai ya Y?"': [/\b(hai|hoon|ho|tha|the),? (\w+, )?ya\b.*\?/i, 9], gaand: [/gaand/i, 20], 'standing up, that pun': [/\bkhada\b/i, 3], licence: [/license/i, 3], '"maa chud gayi"': [/\bmaa\b.*\bch[uo]d/i, 7],
  putty: [/putty/i, 2], '"samjha hai"': [/samjha hai/i, 2], '"X nahi, Y hai"': [/^\w+ (\w+ )?nahi, .*hai/i, 6], pickle: [/achaar/i, 24], 'eleven years': [/gyaarah saal/i, 6],
};
for (const [shape, [find, most]] of Object.entries(OFTEN)) { const n = written.filter(([t]) => find.test(plain(t))).length; if (n > most) wrong(`${shape}: in ${n} lines, not more than ${most}`); }
const openings = new Map();
for (const t of new Set(written.map(([t]) => keyOf(t)))) { const two = t.split(' ').slice(0, 2).join(' '); openings.set(two, (openings.get(two) ?? 0) + 1); }
for (const [two, n] of openings) if (n > ({ 'main gaali': 8, 'gyaarah saal': 6 }[two] ?? 4)) wrong(`${n} lines begin with "${two}"`); // two that are meant to come back

/* ---------- enough of them ---------- */
const table = {};
for (const moment of MOMENTS) {
  if (moment.startsWith('arrive')) continue; // the ends are in memory.js
  const least = COMMON.includes(moment) ? 8 : CONVOY.includes(moment) || FOOTPATH.includes(moment) || moment === 'pickup' ? 6 : 4;
  table[moment] = {};
  for (const mode of MODES) {
    const all = new Set(Object.keys(WHO).filter((who) => who !== 'slogans').flatMap((who) => linesFor(moment, who, mode).flat()));
    table[moment][mode] = all.size;
    if (all.size < least) wrong(`${moment}, ${mode}: ${all.size} lines, not ${least}`);
    if (moment !== 'headline' && moment !== 'pickup' && !ASIDE.includes(moment)) for (const who of PASSENGERS) {
      const n = linesFor(moment, who, mode).flat().length, enough = (who === 'tourist' ? TOURIST : EACH)[WISHES.includes(moment) ? 'wish' : RARE.includes(moment) ? 'rare' : CONVOY.includes(moment) ? 'convoy' : FOOTPATH.includes(moment) ? 'footpath' : 'common'];
      if (n < enough) wrong(`${moment}, ${mode}: ${who} has ${n} lines, not ${enough}`);
    }
  }
}
for (const mode of MODES) {
  for (const who of ['clean', 'wreck']) { const n = linesFor('headline', who, mode).flat().length; if (n < 8) wrong(`headline, ${mode}: ${n} for ${who}, not 8`); }
  const n = linesFor('any', 'slogans', mode).flat().length; if (n < 8) wrong(`slogans, ${mode}: ${n}, not 8`);
}

// The gap in the convoy is behind you and shut again in two seconds: the line has to say so, at a glance
for (const mode of MODES) for (const who of Object.keys(WHO)) for (const { text, meaning } of linesFor('convoy-gap', who, mode).flat()) if (who !== 'slogans' && (!/^(\S+ ){1,4}\S+$/.test(text) || text.length > 26 || !/peeche|behind/i.test(text) || who !== 'tourist' && !/behind/i.test(meaning))) wrong(`convoy-gap: "${text}" does not say at a glance that it is behind you`);
if (count > MOST) wrong(`${count} lines, not more than ${MOST}`);

/* ---------- the list for a native speaker ---------- */
const texts = new Set(written.map(([t]) => plain(t)));
const open = Object.values(unsure).flat();
for (const t of open) if (!texts.has(t)) wrong(`unsure.js: nobody says "${t}"`);
if (new Set(open).size < open.length) wrong('unsure.js: a line is in it twice');

/* ---------- the women's lines in Devanagari, for the voice ---------- */
const hers = new Set(); // every line a woman can say: her own, what anybody says in the back, and what she says to the driver
for (const mode of MODES) for (const who of WOMEN) for (const moment of [...MOMENTS, 'any']) for (const l of linesFor(moment, who, mode).flat()) hers.add(l.text);
for (const [, kind, way, only] of spoken) for (const [who, marked] of way) if (WOMEN.includes(who) || who === 'passenger' && (!only || only === 'aunty') && !(kind !== 'shareef' && swearsIn(plain(marked)))) hers.add(plain(marked)); // somebody else's swearing is not for her
for (const t of hers) {
  const d = Object.hasOwn(devanagari, t) ? devanagari[t] : null;
  if (!d) { wrong(`devanagari.js: "${t}" is missing`); continue; }
  const said = d.replace('{swore}', '3');
  if (!/^[\u0900-\u097f0-9 .,!?]+$/.test(said) || !/[\u0904-\u0939]/.test(said)) wrong(`devanagari.js: "${d}" has something in it that is not Devanagari`);
  if (/{swore}/.test(t) !== /{swore}/.test(d)) wrong(`devanagari.js: "${t}" has lost its number`);
  const words = (x) => x.replace(/[^\u0900-\u097f{}A-Za-z0-9 ]/g, '').trim().split(/ +/).length, marks = (x) => (x.match(/[!?]/g) ?? []).join('');
  if (words(d) !== words(t.replace('kis se', 'kisse'))) wrong(`devanagari.js: "${t}" has ${words(t)} words, "${d}" has ${words(d)}`);
  if (marks(d) !== marks(t)) wrong(`devanagari.js: "${d}" does not ask and shout as "${t}" does`);
}
for (const t of Object.keys(devanagari)) if (!hers.has(t)) wrong(`devanagari.js: no woman says "${t}"`);
if (new Set(Object.values(devanagari)).size < Object.keys(devanagari).length) wrong('devanagari.js: two lines are spelled the same');

/* ---------- the picker ---------- */
const seeded = (n) => () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const throws = (f) => { try { f(); return false; } catch { return true; } };
for (const mode of MODES) for (const who of Object.keys(WHO)) for (const moment of [...MOMENTS, 'any']) {
  const lists = linesFor(moment, who, mode), all = lists.flat(), lines = createLines({ mode, rnd: seeded(7) }), at = `pick(${moment}, ${who}), ${mode}`;
  if (!all.length) { if (lines.pick(moment, who) !== null) wrong(`${at}: says something from nowhere`); continue; }
  const first = all.map(() => lines.pick(moment, who));
  if (new Set(first.map((l) => l.text)).size < all.length) wrong(`${at}: says a line twice before the others`);
  if (first.slice(0, lists[0].length).some((l) => !lists[0].some((o) => o.text === l.text))) wrong(`${at}: their own lines do not come first`);
  const again = lines.pick(moment, who);
  if (!again) wrong(`${at}: has nothing to say when all is said`);
  if (all.length > 1 && again.text === first.at(-1).text) wrong(`${at}: says the same line twice running`);
  for (const { text, meaning, horn } of first) {
    if (/[[\]]/.test(text) || !meaning) wrong(`${at}: "${text}" is not ready to be shown`);
    if (horn && !(horn.length === 2 && horn.every(Number.isInteger) && horn[0] >= 0 && horn[0] < horn[1] && horn[1] <= text.length && /^\S.*\S$|^\S$/.test(text.slice(...horn)))) wrong(`${at}: the horn in "${text}" is at ${horn}`);
  }
}
{ // one ride with everybody in it, and the switch thrown half way
  const lines = createLines({ rnd: seeded(3) }), said = [];
  for (let k = 0; k < 6; k++) for (const [moment, who] of [['nearMiss', 'aunty'], ['crash', 'uncles'], ['bump', 'others'], ['crash', 'driver']]) { if (k === 3) lines.mode = 'shareef'; said.push(lines.pick(moment, who).text); }
  if (new Set(said).size < said.length) wrong('a ride: a line came twice');
  if (said.slice(12).some((t) => SWEARING.test(t))) wrong('a ride: swearing after the switch to clean');
  const [a, b] = [0, 0].map(() => { const l = createLines({ rnd: seeded(11) }); return MOMENTS.map((m) => l.pick(m, 'driver')?.text).join(); });
  if (a !== b) wrong('the same random numbers give other lines');
}
if (!throws(() => createLines().pick('crsh', 'aunty')) || !throws(() => createLines().pick('crash', 'anty')) || !throws(() => createLines({ mode: 'fulll' }).pick('crash', 'aunty'))) wrong('a wrong name goes unnoticed');

/* ---------- what they remember ---------- */
const until = (lines, moment, facts, find, n = 1) => { for (let k = 0; k < n; k++) { const l = lines.react(moment, facts); if (l.some((x) => find.test(x.text))) return true; } return false; };
const expect = (what, ok) => { if (!ok) wrong(`memory: ${what}`); };
for (let seed = 1; seed <= 40; seed++) {
  const lines = createLines({ rnd: seeded(seed) }), car = {}, other = {};
  lines.begin('office');
  lines.react('crash', { victim: other }); lines.react('crash', { victim: car });
  expect('the third crash is not a hat-trick', until(lines, 'crash', { victim: {} }, /Hat-trick|Match ball/));
  expect('the same car twice is not noticed', until(lines, 'near', { victim: car }, /^(Tu phir|Phir tu)/));
  expect('the same car three times is not noticed', until(lines, 'bump', { victim: car }, /Teesri baar/));
  lines.react('broke', { what: 'mango' });
  expect('the fruit seller does not know you the second time', until(lines, 'broke', { what: 'orange' }, /^Abhi/));
  expect('a chair is not fruit', until(lines, 'broke', { what: 'chair' }, /kursi/) && lines.ride.fruit === 2);
  expect('nobody notices how long you stand', until(lines, 'still', { seconds: 13 }, /yahin rehta/));
  expect('quiet is not quiet', !lines.react('bump', { quiet: true }).length && lines.ride.bumps === 2);
  const { crashes, bumps, near, fruit, hits } = lines.ride;
  expect(`it counts wrongly: ${JSON.stringify(lines.ride)}`, crashes === 3 && bumps === 2 && near === 1 && fruit === 2 && hits === 7);
  const end = lines.react('arriveBad', { fare: 180 });
  expect('the end is not the sum, the fare and a last word', end.length === 3 && /^Saat takkar/.test(end[0].text) && /180/.test(end[1].text) && end[2].who === 'office');
  expect('the headline does not know that you crashed', lines.react('headline')[0].who === 'wreck');
  lines.begin('office');
  expect('a new ride does not begin at nothing', lines.ride.hits === 0 && lines.ride.swears === 0);
  expect('the office man does not know you the second time', until(lines, 'start', {}, /doosra daant/));
  expect('the fruit seller forgets you between two rides', until(lines, 'fruit', {}, /photo (laga )?hai|photo laga|jagah bhi badli/));
  expect('a clean ride has a bad headline', (lines.begin('groom'), lines.react('headline')[0].who === 'clean'));
}
for (const mode of MODES) for (const passenger of PASSENGERS) { // what they want, and whether they got it
  const lines = createLines({ mode, rnd: seeded(5) }), end = (how, hit) => { lines.begin(passenger); if (hit) lines.react('crash', { quiet: true }); if (how) lines.react(how); return lines.react(hit ? 'arriveBad' : 'arriveGood')[2]?.text ?? wrong(`${passenger}, ${mode}: no last word after ${how}`); };
  const at = `${passenger}, ${mode}`, ask = (m, facts) => { const l = lines.react(m, facts); if (l.length && l[0].who !== passenger) wrong(`${at}: ${l[0].who} speaks first at ${m}`); return l.length; };
  lines.begin(passenger);
  expect(`${at}: no wish`, ask('wish'));
  for (const m of ['good', 'bad']) { expect(`${at}: nothing at ${m}`, ask(m)); for (let k = 0; k < 5; k++) ask(m); expect(`${at}: still talks at the seventh ${m}`, !ask(m)); }
  expect(`${at}: nothing at lost`, ask('lost'));
  for (const m of WISHES) expect(`${at}: ${m} when it is all over`, !ask(m));
  lines.begin(passenger);
  expect(`${at}: a new ride is still lost`, ask('good') && ask('won') && !ask('lost'));
  lines.begin(passenger); lines.react('won', { quiet: true });
  expect(`${at}: a quiet win is not remembered`, !ask('lost'));
  if (passenger === 'office' || passenger === 'student' || passenger === 'groom') for (const hit of [true, false]) expect(`${at}: the last word is the same, lost or not`, end('lost', hit) !== end('won', hit));
}
for (const mode of MODES) for (const passenger of [null, ...PASSENGERS]) for (let seed = 1; seed <= 20; seed++) for (const around of [undefined, []]) { // whatever events/ says
  const lines = createLines({ mode, rnd: seeded(seed) }), at = `${passenger}, ${mode}`;
  lines.begin(passenger);
  for (const m of EVENTS) {
    let l = [];
    try { l = lines.react(m, { around }); } catch (e) { wrong(`${at}: ${m} from events/: ${e.message}`); continue; }
    if (passenger && !l.length && (CONVOY.includes(m) || m === 'convoy-cut')) wrong(`${at}: nobody speaks at ${m}`);
    if (m === 'convoy-gap' && (l.length > 1 || l.some((x) => x.who !== passenger && x.who !== 'driver'))) wrong(`${at}: ${l.map((x) => x.who)} at the gap`);
    if (m === 'convoy-cut' && l.length && !linesFor('dare', l[0].who, mode).flat().some((x) => x.text === l[0].text)) wrong(`${at}: "${l[0].text}" is not for a gap that you took`);
  }
}
for (const mode of MODES) for (const passenger of [null, ...PASSENGERS]) for (let seed = 1; seed <= 20; seed++) { // whatever footpath/ says
  const lines = createLines({ mode, rnd: seeded(seed) }), at = `${passenger}, ${mode}`;
  lines.begin(passenger);
  for (const m of STREETSIDE) {
    let l = [];
    try { l = lines.react(m, { bill: 500 }); } catch (e) { wrong(`${at}: ${m} from footpath/: ${e.message}`); continue; }
    if (!l.length !== (m === 'footpath-uncle')) wrong(`${at}: ${l.length} lines at ${m}`);
  }
  if (lines.ride.stalls !== STALLS.length || lines.ride.fruit !== 1 || lines.ride.hits !== STALLS.length + 1) wrong(`${at}: the stalls are counted wrongly: ${JSON.stringify(lines.ride)}`);
}
const NEEDS = /^(headline|arrive.*|wish|good|bad|won|lost|quit|haggle)$/; // what only comes with somebody in the back
for (const mode of MODES) { // on the way to the first passenger
  const at = `nobody in the back, ${mode}`, different = {};
  for (let ride = 0; ride < 200; ride++) {
    const lines = createLines({ mode, rnd: seeded(ride) });
    lines.begin();
    for (const m of [...MOMENTS.filter((x) => !NEEDS.test(x)), ...EVENTS, 'footpath-fruit']) {
      const l = lines.react(m);
      if (!l.length) wrong(`${at}: silence at ${m}`);
      for (const x of l) { (different[m] ??= new Set()).add(x.text); if (PASSENGERS.includes(x.who)) wrong(`${at}: ${x.who} speaks at ${m}`); if (tothem.has(x.text)) wrong(`${at}: "${x.text}", and to whom?`); }
    }
  }
  for (const m of ['pickup', 'nearMiss', 'bump', 'crash', 'fruit', 'wrongSide', 'still', 'speeding']) if (different[m].size < 6) wrong(`${at}: only ${different[m].size} different lines at ${m}`);
}
for (const mode of MODES) for (const m of MOMENTS) for (const l of linesFor(m, 'driver', mode, { passenger: null }).flat()) if (tothem.has(l.text)) wrong(`nobody in the back, ${mode}, ${m}: "${l.text}", and to whom?`);
for (let seed = 1; seed <= 20; seed++) { // and then they get in
  const lines = createLines({ rnd: seeded(seed) });
  lines.begin();
  expect('start with nobody there is not said by the driver, alone', ((first) => linesFor('pickup', 'driver').flat().some((l) => l.text === first))(lines.react('start')[0].text));
  lines.react('footpath-chai', { bill: 400 });
  expect('no tea, and the uncles give marks', lines.react('crash')[0].text === 'Chai nahi, toh number bhi nahi.');
  lines.board('student');
  expect('what happened on the way to them is forgotten', lines.ride.hits === 2 && lines.ride.passenger === 'student');
  expect('they get in without a word about it', /^(Practice|Fitness)\.$/.test(lines.react('start')[1]?.text));
  expect('nobody asks about the bill', until(lines, 'footpath-pots', { bill: 1450 }, /1450/, 2));
  const end = lines.react('arriveBad', { fare: 200, bill: 2350 });
  expect('the bill is not in the end', end.length === 3 && /2350/.test(end[1].text) && end[2].who === 'student');
  lines.begin(); lines.board('student');
  expect('the bill and the stalls go on into the next ride', lines.ride.stalls === 0 && !/2350/.test(lines.react('arriveGood', { fare: 200 })[1].text));
  const again = []; for (let k = 0; k < 5; k++) { lines.begin(); again.push(...lines.react('near'), ...lines.react('footpath-pots'), ...lines.react('footpath-cloth'), ...lines.react('footpath-sabzi')); }
  for (const find of [/^Khaali jaa/, /^Teen dukaan/]) expect(`${find} in every ride`, again.filter((l) => find.test(l.text)).length <= 1);
  lines.begin();
  expect('the chaiwala forgets his kettle', /NAYA/.test(lines.react('footpath-chai')[0].text));
}
if (!throws(() => createLines().board('anty'))) wrong('a wrong name gets in');
{ const lines = createLines({ rnd: seeded(1) }); lines.begin(); expect('nobody in the back, and they want something', WISHES.every((m) => !lines.react(m).length)); }
for (const mode of MODES) for (const passenger of PASSENGERS) { // many rides, whatever happens
  const at = `${passenger}, ${mode}`, lines = createLines({ mode, rnd: seeded(passenger.length * 7 + mode.length) }), dice = seeded(99), cars = [{}, {}, {}, {}];
  const things = ['nearMiss', 'nearMiss', 'bump', 'crash', 'fruit', 'wrongSide', 'still', 'speeding', 'cow', 'cow-horn', 'baraat', 'baraat-groom', 'convoy', 'convoy-empty', 'pothole', 'pothole-moon', 'erickshaw', 'monkey', 'monkey-fare', 'scooter', 'haggle', 'convoy-cut', 'convoy-gap', 'ambulance', 'ambulance-through', 'ambulance-held'].filter((m) => !throws(() => createLines().react(m)));
  let sayings = 0, catches = 0, sworn = 0;
  for (let ride = 0; ride < 60; ride++) {
    lines.begin(passenger);
    const all = [lines.react('start'), lines.react('wish')], shuffled = [...[...things, 'good', 'bad', 'good', 'bad'].sort(() => dice() - 0.5).slice(0, 14), ...[...STREETSIDE].sort(() => dice() - 0.5).slice(0, 5)].sort(() => dice() - 0.5), over = dice() < 0.5 ? 'won' : 'lost';
    shuffled.splice(Math.floor(dice() * 17), 0, over);
    let lostAt = Infinity;
    for (const m of shuffled) { if (m === 'lost') lostAt = all.length; const near = dice() < 0.5, l = lines.react(m, { victim: dice() < 0.2 ? null : cars[Math.floor(dice() * 4)], seconds: 5, around: near ? undefined : [] }); all.push(l); if (l.length > 2) wrong(`${at}: ${l.length} lines at ${m}`); if (!near && l.some((x) => x.who === 'constable' || x.who === 'uncles' && !/chai|cards/.test(m))) wrong(`${at}: somebody speaks who is not there, at ${m}`); }
    all.push(lines.react(dice() < 0.5 ? 'arriveGood' : 'arriveBad', { fare: 150 }));
    for (const l of all.slice(lostAt).flat()) if (alive.has(l.text)) wrong(`${at}: "${l.text}" after it was lost`);
    const flat = all.flat(), texts = flat.map((l) => l.text);
    sayings += flat.length;
    if (all.at(-1).length !== 3 || all.at(-1)[2].who !== passenger) wrong(`${at}: the end has ${all.at(-1).length} lines`);
    if (new Set(texts).size < texts.length) wrong(`${at}: "${texts.find((t, k) => texts.indexOf(t) < k)}" twice in one ride`);
    for (const l of flat) {
      if (!Object.hasOwn(WHO, l.who) || PASSENGERS.includes(l.who) && l.who !== passenger) wrong(`${at}: ${l.who} speaks`);
      if (/[[\]{}]|undefined|NaN/.test(l.text + l.meaning + (l.devanagari ?? '')) || !l.meaning) wrong(`${at}: "${l.text}" is not ready to be shown`);
      if (WOMEN.includes(l.who) !== !!l.devanagari) wrong(`${at}: ${l.who} says "${l.text}" ${l.devanagari ? 'with' : 'without'} Devanagari`);
      if (l.horn && !l.text.slice(...l.horn).trim()) wrong(`${at}: the horn in "${l.text}" is at ${l.horn}`);
      if (mode === 'shareef' && SWEARING.test(`${l.text} ${l.meaning}`)) wrong(`${at}: "${l.text}" swears where it is clean`);
      if (passenger === 'aunty' && l.who === 'aunty' && borrowed.has(l.text)) wrong(`${at}: she says "${l.text}", which is not hers`);
    }
    if (mode === 'shareef' && lines.ride.swears) wrong(`${at}: ${lines.ride.swears} swear words were counted`);
    sworn += lines.ride.swears;
    if (texts.some((t) => /aali nahi deti|aapko nahi/.test(t))) catches++;
  }
  if ((passenger === 'aunty' || passenger === 'office') && catches < 54) wrong(`${at}: the catchphrase comes in ${catches} of 60 rides`);
  if (mode === 'full' && sworn / 60 < (passenger === 'tourist' ? 2.5 : 4)) wrong(`${at}: only ${(sworn / 60).toFixed(1)} swear words in a ride`);
  talk += sayings;
}
for (const [t] of written) if (swearsIn(plain(t)) && !SWEARING.test(plain(t))) wrong(`"${plain(t)}": counted as swearing, but not found by the check`);
if (!throws(() => createLines().react('crsh')) || !throws(() => createLines().begin('anty'))) wrong('a wrong name goes unnoticed');

console.log(`${count} lines, ${horns} with a horn, ${open.length} for a native speaker to look at. ${Math.round(talk / 600)} said in a ride`);
for (const [moment, n] of Object.entries(table)) console.log(`  ${moment.padEnd(18)} full ${String(n.full).padStart(3)}   shareef ${String(n.shareef).padStart(3)}`);
for (const p of problems) console.log(`WRONG  ${p}`);
console.log(problems.length ? `${problems.length} problems` : 'All good');
process.exit(problems.length ? 1 : 0);
