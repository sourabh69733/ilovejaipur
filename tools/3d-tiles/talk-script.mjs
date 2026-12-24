// The conversations of the 3D map: checks every way through one, and writes it out to read.
//
//   node tools/3d-tiles/talk-script.mjs            checks, and says how each ending is reached. Exits with 1 on a problem
//   node tools/3d-tiles/talk-script.mjs --script   writes the whole script as text, for somebody to read over
//
// Run from the repository root. A line may have 90 characters, an answer 50, and there are 2 to 4 answers each time.
import { readdirSync } from 'node:fs';

const dir = new URL('../../jaipur-3d-map/talk/', import.meta.url), CODE = ['talk.js', 'who.js'];
const HINDI = ['namaste', 'ji', 'chai', 'dupatta', 'mojari', 'arre', 'phir milenge']; // for a Hindi speaker to check. Keep it complete
const fill = (text, w) => text.replace(/\{(\w+)\}/g, (_, k) => { if (w[k] === undefined) throw new Error(`no word for {${k}} in "${text}"`); return w[k]; });
const wrong = new Set();

for (const file of readdirSync(dir).filter((f) => f.endsWith('.js') && !CODE.includes(f))) {
  const who = (await import(new URL(file, dir))).default, { scenes } = who, seen = new Set(), endings = {}, used = new Set();
  const step = (to, s) => (typeof to === 'function' ? to(s) : to);
  let ways = 0, longest = 0, shortest = 99;
  const enter = (id, s, turns, trail) => {
    const scene = scenes[id];
    if (!scene) { wrong.add(`${who.id}: no scene "${id}" after ${trail.at(-1)}`); return; }
    if (trail.length > 60) { wrong.add(`${who.id}: goes round in circles: ${trail.slice(-6)}`); return; }
    seen.add(id);
    scene.enter?.(s);
    const w = who.words(s);
    for (const line of scene.say) {
      const text = fill([].concat(line)[0], w);
      used.add(text);
      if (text.length > 90) wrong.add(`${id}: ${text.length} characters: ${text}`);
    }
    if (scene.end) { for (const k of ['title', 'text', 'hint', 'share']) used.add(fill(scene.end[k], w)); ways++; endings[id] ??= [0, turns]; endings[id][0]++; endings[id][1] = Math.min(endings[id][1], turns); longest = Math.max(longest, turns); shortest = Math.min(shortest, turns); return; }
    if (scene.then) { enter(step(scene.then, s), s, turns, [...trail, id]); return; }
    const list = typeof scene.ask === 'string' ? (seen.add(scene.ask), scenes[scene.ask].ask) : scene.ask, offered = list.filter(([, , , when]) => !when || when(s));
    if (offered.length < 2 || offered.length > 4) wrong.add(`${id}: ${offered.length} answers`);
    for (const [say, to, change] of offered) {
      const text = fill(say, w), next = structuredClone(s);
      used.add(text);
      if (text.length > 50) wrong.add(`${id}: answer of ${text.length} characters: ${text}`);
      change?.(next);
      enter(step(to, next), next, turns + 1, [...trail, id]);
    }
  };
  for (const last of [null, ...Object.keys(scenes).filter((k) => scenes[k].end).map((ending) => ({ ending, item: 'mojari' }))]) { const s = who.begin(last); enter(who.first(s), s, 0, []); }
  for (const id of Object.keys(scenes)) if (!seen.has(id)) wrong.add(`${who.id}: nobody ever gets to "${id}"`);
  for (const text of used) if (/[\u2013\u2014]|undefined|NaN/.test(text)) wrong.add(`not allowed in a line: ${text}`);

  if (process.argv.includes('--script')) {
    const w = who.words({ ...who.begin(null) }), show = (t) => t.replace(/\{(\w+)\}/g, (_, k) => (k === 'isMade' || k === 'isTwo' ? w[k] : `{${k}}`)), to = (t) => (typeof t === 'function' ? `depends: ${[...String(t).matchAll(/'(\w+)'/g)].map((m) => m[1]).filter((k) => scenes[k]).join(' or ')}` : t);
    console.log(`${who.name.toUpperCase()}\n${who.about}\n`);
    for (const [id, c] of Object.entries(scenes)) {
      console.log(`[${id}]`);
      for (const l of c.say ?? []) { const [t, g, shot] = [].concat(l); console.log(`  ${who.name}: ${show(t)}${g ? `   (${g}${shot ? `, camera: ${shot}` : ''})` : ''}`); }
      if (typeof c.ask === 'string') console.log(`     answers: see [${c.ask}]`); else for (const [t, next] of c.ask ?? []) console.log(`     > ${show(t)}   -> ${to(next)}`);
      if (c.then) console.log(`     -> ${to(c.then)}`);
      if (c.end) console.log(`  CARD: ${show(c.end.title)}\n        ${show(c.end.text)}\n        ${show(c.end.hint)}\n  SHARED AS: ${show(c.end.share)}`);
      console.log('');
    }
    console.log(`Hindi words used: ${HINDI.filter((h) => [...used, who.name].some((t) => new RegExp(`\\b${h}\\b`, 'i').test(t))).join(', ')}`);
  } else {
    console.log(`${who.name}: ${Object.keys(scenes).length} scenes, ${ways} ways through, ${shortest} to ${longest} answers each`);
    for (const [id, [n, first]] of Object.entries(endings)) console.log(`  ${id.padEnd(10)} ${String(n).padStart(5)} ways, soonest after ${first} answers`);
  }
}
for (const w of wrong) console.error(w);
if (!process.argv.includes('--script')) console.log(`${wrong.size} problems`);
process.exitCode = wrong.size ? 1 : 0;
