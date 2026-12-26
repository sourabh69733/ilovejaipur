// The rules of the fight, only sums, so that Node can test them: who says what and when, which answer is good, who wins and what it costs.
// Best of three. They throw a line, you pick an answer before the time is up. A good one: the crowd roars. A weak one, or none: a chappal.
// Nobody waits for the crowd: their next line comes while it still roars (cheer), and the last answer leads straight to the end.
//
// state: 'idle', then 'out' (they get out, the crowd comes), 'ask' (their line and your answers), 'react' (the crowd), 'end' (who won),
// 'over' (you may drive, they walk off), or from any of them 'chase' (you drove off, they run after you), and 'idle' again.
import { FIGHTERS, UNCLES, WHO } from './words.js';

// Seconds. first: when their first line comes, while the crowd still runs. next: after your answer their next one, before the new answers. cheer: how long the crowd is loud
export const TIMES = { out: 0.65, first: 0.2, ask: [3.35, 3.15, 3.05], react: 0.35, next: 0.15, cheer: 0.95, end: 1.95, over: 7, chase: 6 };
// After a weak answer the chappal is in the air. After the start of the end it lands on you, and the world stands still for a moment
export const FLY = { from: 0.1, for: 0.28 }, SLAP = 0.5, FREEZE = 0.75;
const SOON = 0.3, QUICK = 1.8, GRACE = 0.7; // seconds: a tap sooner was meant for the line before. Quick: the crowd gives more. Grace: the gas you still hold from the crash is no answer
const HORN = { scooter: 'horn-scooter', scooter2: 'horn-scooter', auto: 'horn-scooter', erickshaw: 'horn-scooter', rickshaw: 'horn-bulb' }; // the others: horn-car. 'horn' is your own
const COST = { car: 700, scooter: 300, aunty: 400, auto: 350, erickshaw: 300, rickshaw: 200 };
const round10 = (x) => Math.round(x / 10) * 10, clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function createBout({ rnd = Math.random, calm = false, mode = 'full', words = { FIGHTERS, UNCLES } } = {}) {
  const used = new Map(); // what was said already in this visit, for each list
  let state = 'idle', time = 0, who = null, fighter = null, kind = '', damage = 0, round = 0, now = null, marks = [], won = 0, lost = 0, answered = null, result = null, fought = false, closing = null, best = null, said = [], heard = [], limit = 0, since = 9, thrown = false, later = [];
  let told = [], rang = []; // since the last step, also from a tap in between. said and heard are theirs for one step
  const any = (list) => list[Math.floor(rnd() * list.length) % list.length];
  const line = (l) => { const [text, meaning] = Array.isArray(l) ? l : l[mode] ?? l.full; return { text, meaning }; };
  // One of a list that was not used yet. When all were, from the start again
  function fresh(key, list) {
    let left = used.get(key);
    if (!left?.length) { left = list.map((_, k) => k); used.set(key, left); }
    return list[left.splice(Math.floor(rnd() * left.length) % left.length, 1)[0]];
  }
  const say = (moment, by, l) => { told.push({ moment, who: by, ...l }); rang.push({ name: { uncles: 'talk-uncle', you: 'talk-driver' }[by] ?? (who === 'aunty' ? 'talk-aunty' : who === 'scooter' || who === 'rickshaw' ? 'talk-uncle' : 'talk-driver'), at: by, loud: 1, chars: l.text.length }); };
  const sound = (name, at = 'crowd', loud = 1) => rang.push({ name, at, loud });
  const go = (to, over = 0) => { state = to; time = over; }; // over: what was left of the last step
  const soon = (at, act) => later.push({ at, act }); // seconds after the start of the end

  function throwLine() {
    const r = fresh(who, fighter.rounds), good = { ...line(r.good), good: true }, weak = { ...line(Array.isArray(r.weak[0]) ? any(r.weak) : r.weak), good: false };
    thrown = true; now = { ...line(r.says), replies: rnd() < 0.5 ? [good, weak] : [weak, good] };
    say('fight-says', 'them', now);
  }
  function ask(over) {
    if (!thrown) throwLine();
    thrown = false; limit = TIMES.ask[round] * (calm ? 2 : 1); round++;
    go('ask', over);
  }
  function judge(pick, quick) {
    const good = !!pick?.good, mark = good ? (quick ? 10 : 8 + Math.floor(rnd() * 2)) : pick ? 1 + Math.floor(rnd() * 3) : 0;
    marks.push(mark);
    if (good) { won++; if (mark >= (best?.mark ?? 0)) best = { mark, says: now.text, text: pick.text, meaning: pick.meaning }; } else lost++;
    answered = { pick, good, mark, asked: now, shout: any(pick ? (good ? words.UNCLES.roar : words.UNCLES.flop) : words.UNCLES.late) };
    since = 0; const last = won > 1 || lost > 1;
    if (!last) go('react');
    if (pick) say(good ? 'fight-good' : 'fight-weak', 'you', pick); else told.push({ moment: 'fight-late', who: 'uncles', text: answered.shout, meaning: '' });
    if (good) sound('crowd-roar', 'crowd', quick ? 1 : 0.8); else { sound('crowd-ooh', 'crowd', 0.8); if (!last) sound('chappal-fly', 'them'); }
    if (last) finish();
  }
  function finish() {
    const good = won > lost, end = good ? fresh(`${who}+`, fighter.win) : null, l = line(good ? end.line : fresh(`${who}-`, fighter.lose)), sum = marks.reduce((a, b) => a + b, 0);
    closing = { hit: any(words.UNCLES.hit), won: good, how: good ? end.how : 'slap', ...l, uncle: line(fresh(good ? 'won' : 'lost', good ? words.UNCLES.won : words.UNCLES.lost)) };
    result = { won: good, left: false, rupees: good ? sum * 20 : -round10(COST[who] * (0.6 + 0.8 * damage)), who, kind, name: fighter.name, how: closing.how, marks: [...marks], best };
    go('end');
    if (good) { soon(0.45, () => say('fight-won', 'them', l)); soon(0.8, () => sound('dhol-win')); soon(1.2, () => sound('coins', 'you')); return; } // the roar came with your answer
    soon(SLAP, () => sound('chappal-slap', 'you')); soon(SLAP + 0.3, () => sound('crowd-laugh')); soon(SLAP + 0.15, () => say('fight-lost', 'them', l)); soon(SLAP + 1.4, () => sound('trumpet-loss'));
  }

  return {
    TIMES,
    get state() { return state; }, get time() { return time; }, get who() { return who; }, get name() { return fighter?.name ?? ''; }, get round() { return round; }, get now() { return now; }, get answered() { return answered; }, get closing() { return closing; }, get result() { return result; },
    get marks() { return marks; }, get won() { return won; }, get lost() { return lost; }, get limit() { return limit; }, get said() { return said; }, get heard() { return heard; },
    get since() { return since; }, // seconds since your last answer
    get cheer() { return answered && since < TIMES.cheer && ['react', 'ask'].includes(state) ? answered : null; }, // the crowd is still busy with that answer
    get left() { return state === 'ask' ? clamp(1 - time / limit, 0, 1) : 1; }, // of the time to answer, 1 to 0
    get holds() { return ['out', 'ask', 'react', 'end'].includes(state); }, // you stand still for it
    get quick() { return QUICK; },
    set mode(m) { mode = m; }, get mode() { return mode; },
    // True if it starts. Once a ride: only rest() makes the next one possible
    start(vehicle, hurt = 0.5) {
      if (state !== 'idle' || fought) return false;
      kind = vehicle; who = WHO[vehicle] ?? 'car'; fighter = words.FIGHTERS[who]; damage = clamp(hurt, 0, 1);
      round = won = lost = 0; marks = []; now = answered = result = closing = best = null; fought = true; since = 9; thrown = false; later = [];
      told = []; rang = [];
      go('out'); sound('crowd-comes'); sound(HORN[vehicle] ?? 'horn-car', 'them');
      return true;
    },
    // n: 1 for the first. True if it counts
    answer(n) {
      const pick = now?.replies[n - 1];
      if (state !== 'ask' || !pick || time < SOON) return false;
      judge(pick, time < QUICK);
      return true;
    },
    // Somebody goes through the answers with Tab or a screen reader: the time starts again
    wait() { if (state === 'ask' && time > SOON) time = SOON; },
    // You drive off. Free, but there is no money in it, and they run after you
    leave() {
      if (!this.holds || (state === 'out' && time < GRACE)) return false;
      later = [];
      if (state !== 'end') { closing = null; result = { won: false, left: true, rupees: 0, who, kind, name: fighter.name, how: 'ran', marks: [...marks], best }; const l = line(fresh('ran', words.UNCLES.ran)); go('chase'); say('fight-ran', 'uncles', l); sound('chappal-fly', 'them'); } else go('over');
      return true;
    },
    step(dt) {
      if (state !== 'idle') turn(dt);
      said = told; heard = rang; told = []; rang = [];
    },
    rest() { go('idle'); later = []; since = 9; fought = false; said = []; heard = []; told = []; rang = []; result = closing = now = answered = null; },
  };
  function turn(dt) {
    time += dt; since += dt;
    if (((state === 'out' && time >= TIMES.first) || (state === 'react' && time >= TIMES.next)) && !thrown) throwLine();
    if (state === 'out' && time >= TIMES.out) ask(time - TIMES.out);
    else if (state === 'ask' && time >= limit) judge(null, false);
    else if (state === 'react' && time >= TIMES.react) ask(time - TIMES.react);
    else if (state === 'end') { const due = later.filter((l) => l.at <= time); later = later.filter((l) => l.at > time); for (const l of due) l.act(); if (time >= TIMES.end * (calm ? 1.5 : 1)) go('over'); }
    else if ((state === 'over' && time >= TIMES.over) || (state === 'chase' && time >= TIMES.chase)) go('idle');
  }
}
