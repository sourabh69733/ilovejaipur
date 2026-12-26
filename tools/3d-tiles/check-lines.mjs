// What people say on the ride in the auto (jaipur-3d-map/lines/): enough lines for every moment, clean and not clean, none twice,
// short enough to read at the wheel, each with its English, and the picker keeps its word.
//
//   node tools/3d-tiles/check-lines.mjs                 the check
//   node tools/3d-tiles/check-lines.mjs read aunty      somebody's lines, to read. shareef after it: the clean ones
//   node tools/3d-tiles/check-lines.mjs unsure          the lines a native speaker has to look at
import * as passengers from '../../jaipur-3d-map/lines/passengers.js';
import * as cab from '../../jaipur-3d-map/lines/driver.js';
import * as street from '../../jaipur-3d-map/lines/street.js';
import * as painted from '../../jaipur-3d-map/lines/painted.js';
import unsure from '../../jaipur-3d-map/lines/unsure.js';
import { createLines, linesFor, COMMON, RARE, MOMENTS, PASSENGERS, WHO } from '../../jaipur-3d-map/lines/lines.js';

const LONGEST = 45, LONGEST_MEANING = 55, MODES = ['full', 'shareef'];
const TOURIST = { common: 4, rare: 2 }; // the tourist has only their own lines, so fewer
// Swearing in both languages, for the clean lines. An insult counts, a mild 'uff' does not
const SWEARING = /ch[uo]d|chut(?!t|ney)|gaand|gand\b|bhosd|bhench|madarch|behen ke|\bla[uv]d|\blod[eua]\b|jhaa?n?t(?!k)|\btatt[eo]n?\b|har+aa?m|\bsaal[ae]\b|kamin[ea]|\bkutt[aei]\b|\bghanta\b|\bpel\b|\bphat[ia]?\b|bhaad mein|suhaagraat|fuck|shit|\barse|\bass\b|dick|cunt|bastard|\bsod\b|\bballs\b|\bhell\b|damn|screw|bitch|virgin|\bpubes?\b/i;
const PROTECTED = /bhidu|jhakaa?s/i; // catchphrases a court has protected

const problems = [], wrong = (text) => problems.push(text);
const headline = (voice) => ({ headline: voice });
const VOICES = { ...passengers, ...cab, ...street, slogans: painted.slogans, clean: headline(painted.headlines.clean), wreck: headline(painted.headlines.wreck) };
const plain = (marked) => marked.replace(/[[\]]/g, '');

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
  const all = new Map(Object.values(VOICES).flatMap((v) => Object.values(v)).flatMap((g) => Object.values(g).flat()).map(([t, m]) => [plain(t), m]));
  for (const [why, list] of Object.entries(unsure)) console.log(`\n${why}\n${list.map((t) => `  ${t.padEnd(LONGEST + 2)}${all.get(t)}`).join('\n')}`);
  process.exit(0);
}

/* ---------- every line ---------- */
const seen = new Map();
let count = 0, horns = 0;
for (const [who, voice] of Object.entries(VOICES)) for (const [moment, group] of Object.entries(voice)) {
  const at = `${who}, ${moment}`;
  if (moment !== 'any' && !MOMENTS.includes(moment)) wrong(`${at}: no such moment`);
  for (const [kind, list] of Object.entries(group)) {
    if (!['both', ...MODES].includes(kind)) wrong(`${at}: no such kind as ${kind}`);
    for (const line of list) {
      const [marked, meaning] = line, text = plain(marked), key = text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      count++;
      if (line.length !== 2 || !meaning?.trim()) wrong(`${at}: "${text}" has no meaning`);
      if (text.length > LONGEST) wrong(`${at}: "${text}" is ${text.length} long`);
      if (meaning?.length > LONGEST_MEANING) wrong(`${at}: the meaning of "${text}" is ${meaning.length} long`);
      if (/[^\x20-\x7e]/.test(marked + meaning)) wrong(`${at}: "${text}" has a letter or a dash that is not on a plain keyboard`);
      if (/ -{1,2} /.test(marked + meaning)) wrong(`${at}: "${text}" has a dash`);
      if (seen.has(key)) wrong(`${at}: "${text}" is also said by ${seen.get(key)}`);
      seen.set(key, at);
      if (marked !== text) { horns++; if (!/^[^[\]]*\[[^[\]\s][^[\]]*\][^[\]]*$/.test(marked)) wrong(`${at}: the horn in "${marked}" is not one [word]`); }
      if (kind !== 'full' && SWEARING.test(`${text} ${meaning}`)) wrong(`${at}: "${text}" swears where it is clean`);
      if (who === 'tourist' && kind !== 'both') wrong(`${at}: the tourist does not swear`);
      if (PROTECTED.test(text)) wrong(`${at}: "${text}" has somebody's catchphrase`);
    }
  }
}

/* ---------- enough of them ---------- */
const table = {};
for (const moment of MOMENTS) {
  const least = COMMON.includes(moment) ? 8 : 4;
  table[moment] = {};
  for (const mode of MODES) {
    const all = new Set(Object.keys(WHO).filter((who) => who !== 'slogans').flatMap((who) => linesFor(moment, who, mode).flat()));
    table[moment][mode] = all.size;
    if (all.size < least) wrong(`${moment}, ${mode}: ${all.size} lines, not ${least}`);
    if (moment !== 'headline') for (const who of PASSENGERS) {
      const n = linesFor(moment, who, mode).flat().length, enough = who === 'tourist' ? TOURIST[RARE.includes(moment) ? 'rare' : 'common'] : least;
      if (n < enough) wrong(`${moment}, ${mode}: ${who} has ${n} lines, not ${enough}`);
    }
  }
}
for (const mode of MODES) {
  for (const who of ['clean', 'wreck']) { const n = linesFor('headline', who, mode).flat().length; if (n < 8) wrong(`headline, ${mode}: ${n} for ${who}, not 8`); }
  const n = linesFor('any', 'slogans', mode).flat().length; if (n < 8) wrong(`slogans, ${mode}: ${n}, not 8`);
}

/* ---------- the list for a native speaker ---------- */
const texts = new Set([...Object.values(VOICES)].flatMap((v) => Object.values(v)).flatMap((g) => Object.values(g).flat()).map(([t]) => plain(t)));
const open = Object.values(unsure).flat();
for (const t of open) if (!texts.has(t)) wrong(`unsure.js: nobody says "${t}"`);
if (new Set(open).size < open.length) wrong('unsure.js: a line is in it twice');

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

console.log(`${count} lines, ${horns} with a horn, ${open.length} for a native speaker to look at`);
for (const [moment, n] of Object.entries(table)) console.log(`  ${moment.padEnd(11)} full ${String(n.full).padStart(3)}   shareef ${String(n.shareef).padStart(3)}`);
for (const p of problems) console.log(`WRONG  ${p}`);
console.log(problems.length ? `${problems.length} problems` : 'All good');
process.exit(problems.length ? 1 : 0);
