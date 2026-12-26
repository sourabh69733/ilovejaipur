// The rules of the fight, only sums, so that Node can test them: who says what and when, which answer is good, who wins and what it costs.
// Best of three. They throw a line, you pick an answer before the time is up. A good one: the crowd roars. A weak one, or none: a chappal.
//
// state: 'idle', then 'out' (they get out, the crowd comes), 'ask' (their line and your answers), 'react' (the crowd), 'end' (who won),
// 'over' (you may drive, they walk off), or from any of them 'chase' (you drove off, they run after you), and 'idle' again.
import { FIGHTERS, UNCLES, WHO } from './words.js';

export const TIMES = { out: 1.5, first: 0.8, ask: [3.8, 3.6, 3.4], react: 0.8, end: 1.9, over: 7, chase: 6 }; // seconds. first: when their first line comes, while the crowd still runs
const SOON = 0.3, QUICK = 1.8, GRACE = 0.7; // seconds: a tap sooner was meant for the line before. Quick: the crowd gives more. Grace: the gas you still hold from the crash is no answer
const COST = { car: 700, scooter: 300, aunty: 400, auto: 350, erickshaw: 300, rickshaw: 200 };
const round10 = (x) => Math.round(x / 10) * 10, clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function createBout({ rnd = Math.random, calm = false, mode = 'full', words = { FIGHTERS, UNCLES } } = {}) {
  const used = new Map(); // what was said already in this visit, for each list
  let state = 'idle', time = 0, who = null, fighter = null, kind = '', damage = 0, round = 0, now = null, marks = [], won = 0, lost = 0, answered = null, result = null, fought = false, closing = null, best = null, said = [], heard = [], limit = 0;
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
  const go = (to) => { state = to; time = 0; };

  function throwLine() {
    const r = fresh(who, fighter.rounds), good = { ...line(r.good), good: true }, weak = { ...line(Array.isArray(r.weak[0]) ? any(r.weak) : r.weak), good: false };
    now = { ...line(r.says), replies: rnd() < 0.5 ? [good, weak] : [weak, good] };
    say('fight-says', 'them', now);
  }
  function ask() {
    if (state !== 'out' || !now) throwLine();
    answered = null; limit = TIMES.ask[round] * (calm ? 2 : 1); round++;
    go('ask');
  }
  function judge(pick, quick) {
    const good = !!pick?.good, mark = good ? (quick ? 10 : 8 + Math.floor(rnd() * 2)) : pick ? 1 + Math.floor(rnd() * 3) : 0;
    marks.push(mark);
    if (good) { won++; if (mark >= (best?.mark ?? 0)) best = { mark, says: now.text, text: pick.text, meaning: pick.meaning }; } else lost++;
    answered = { pick, good, mark, shout: any(pick ? (good ? words.UNCLES.roar : words.UNCLES.flop) : words.UNCLES.late) };
    go('react');
    if (pick) say(good ? 'fight-good' : 'fight-weak', 'you', pick); else told.push({ moment: 'fight-late', who: 'uncles', text: answered.shout, meaning: '' });
    if (good) sound('crowd-roar', 'crowd', quick ? 1 : 0.8); else { sound('crowd-ooh', 'crowd', 0.8); sound('chappal-fly', 'them'); }
  }
  function finish() {
    const good = won > lost, end = good ? fresh(`${who}+`, fighter.win) : null, l = line(good ? end.line : fresh(`${who}-`, fighter.lose)), sum = marks.reduce((a, b) => a + b, 0);
    closing = { won: good, how: good ? end.how : 'slap', ...l, uncle: line(fresh(good ? 'won' : 'lost', good ? words.UNCLES.won : words.UNCLES.lost)) };
    result = { won: good, left: false, rupees: good ? sum * 20 : -round10(COST[who] * (0.6 + 0.8 * damage)), who, kind, name: fighter.name, how: closing.how, marks: [...marks], best };
    go('end');
    say(good ? 'fight-won' : 'fight-lost', 'them', l);
    if (good) { sound('crowd-roar'); sound('coins', 'you'); } else { sound('chappal-slap', 'you'); sound('crowd-roar', 'crowd', 0.7); }
  }

  return {
    TIMES,
    get state() { return state; }, get time() { return time; }, get who() { return who; }, get name() { return fighter?.name ?? ''; }, get round() { return round; }, get now() { return now; }, get answered() { return answered; }, get closing() { return closing; }, get result() { return result; },
    get marks() { return marks; }, get won() { return won; }, get lost() { return lost; }, get limit() { return limit; }, get said() { return said; }, get heard() { return heard; },
    get left() { return state === 'ask' ? clamp(1 - time / limit, 0, 1) : 1; }, // of the time to answer, 1 to 0
    get holds() { return ['out', 'ask', 'react', 'end'].includes(state); }, // you stand still for it
    get quick() { return QUICK; },
    set mode(m) { mode = m; }, get mode() { return mode; },
    // True if it starts. Once a ride: only rest() makes the next one possible
    start(vehicle, hurt = 0.5) {
      if (state !== 'idle' || fought) return false;
      kind = vehicle; who = WHO[vehicle] ?? 'car'; fighter = words.FIGHTERS[who]; damage = clamp(hurt, 0, 1);
      round = won = lost = 0; marks = []; now = answered = result = closing = best = null; fought = true;
      told = []; rang = [];
      go('out'); sound('crowd-comes'); sound('horn', 'them');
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
      if (state !== 'end') { closing = null; result = { won: false, left: true, rupees: 0, who, kind, name: fighter.name, how: 'ran', marks: [...marks], best }; const l = line(fresh('ran', words.UNCLES.ran)); go('chase'); say('fight-ran', 'uncles', l); sound('chappal-fly', 'them'); } else go('over');
      return true;
    },
    step(dt) {
      if (state !== 'idle') turn(dt);
      said = told; heard = rang; told = []; rang = [];
    },
    rest() { go('idle'); fought = false; said = []; heard = []; told = []; rang = []; result = closing = now = answered = null; },
  };
  function turn(dt) {
    time += dt;
    if (state === 'out' && time >= TIMES.first && !now) throwLine();
    if (state === 'out' && time >= TIMES.out) ask();
    else if (state === 'ask' && time >= limit) judge(null, false);
    else if (state === 'react' && time >= TIMES.react) { if (won > 1 || lost > 1) finish(); else ask(); }
    else if (state === 'end' && time >= TIMES.end * (calm ? 1.5 : 1)) go('over');
    else if ((state === 'over' && time >= TIMES.over) || (state === 'chase' && time >= TIMES.chase)) go('idle');
  }
}
