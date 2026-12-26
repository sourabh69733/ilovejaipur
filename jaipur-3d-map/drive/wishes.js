// What each passenger wants from the ride, and whether you manage it. Only sums, so that Node can test it
// (tools/3d-tiles/check-wishes.mjs). Tried with scripted drivers: a careful one takes 58 s and hits nothing hard, a quick one 44 s.
const JAR = { crash: 40, bump: 8, hole: 10 }, EXCUSE = { crash: 10, bump: 2, hole: 2 }; // what is left of a jar of 100, and seconds an excuse is worth
const HARD = 36, INTIME = 50, LATE = 75, CLOSE = 3; // km/h into something, seconds, seconds, close passes
export const TIP = 100; // rupees more if you manage it

const KINDS = {
  // The hardest crash of the ride, for a clip. You can beat it until you are there
  student: { goal: `One crash at ${HARD} km/h, for the clip`, label: 'Hardest', won: 'The clip goes viral', lost: 'Too gentle: no clip',
    hit(w, what, fast) { if (what !== 'crash') return; const v = Math.round(fast * 3.6); if (v <= w.count) return; w.count = v; if (v >= HARD) w.once('good', v); else w.once('bad'); },
    on(w, time, rest) { if (rest < 150 && w.count < HARD) w.once('bad', 2); }, value: (w) => w.count / HARD, text: (w) => `${w.count} of ${HARD} km/h`, end: (w) => (w.count >= HARD ? 'won' : 'lost') },
  // A jar of pickle, thirty years old
  aunty: { goal: 'Do not break the pickle jar', label: 'Pickle jar', won: 'The pickle lives', lost: 'The pickle is gone',
    hit(w, what, fast) { if (what === 'bump' && fast < 2.5) return; w.count += JAR[what] ?? 0; if (w.count >= 100) w.settle('lost'); else if (w.count > 60) w.once('bad', 2); else if (w.count > 25) w.once('bad'); },
    on(w, time, rest) { if (rest < 150 && w.count <= 25) w.once('good'); }, value: (w) => 1 - w.count / 100, text: (w) => `${Math.max(0, 100 - w.count)}%`, end: () => 'won' },
  // His wedding starts without him
  groom: { goal: `Be there in ${INTIME} seconds, or the wedding is off`, label: 'Wedding', won: 'He made it to his wedding', lost: 'His cousin got married instead',
    on(w, time, rest) { w.count = time; const left = INTIME - time; if (left <= 0) w.settle('lost'); else if (left < 18 && rest > left * 9) w.once('bad'); else if (rest < 90 && left > 10) w.once('good'); },
    value: (w) => 1 - w.count / INTIME, text: (w) => `${Math.max(0, Math.ceil(INTIME - w.count))} s`, end: () => 'won' },
  // Close to everything
  tourist: { goal: `Pass ${CLOSE} times very close`, label: 'Close passes', won: 'Five stars from the tourist', lost: 'Not close enough: one star',
    hit(w, what) { if (what !== 'near') return; w.count++; if (w.count >= CLOSE) w.settle('won'); else if (w.count === 2) w.once('good'); },
    on(w, time, rest) { if (rest < 150 && w.count < 1) w.once('bad'); }, value: (w) => w.count / CLOSE, text: (w) => `${w.count} of ${CLOSE}`, end: () => 'lost' },
  // Late, and with an excuse. Every crash is a good one
  office: { goal: `Get him there ${LATE} seconds late. Crashes are excuses`, label: 'Late enough', won: 'Meeting cancelled', lost: 'He was on time, sadly',
    hit(w, what, fast) { if (what === 'bump' && fast < 2.5) return; w.extra += EXCUSE[what] ?? 0; },
    on(w, time, rest) { w.count = time + w.extra; if (w.count >= LATE) w.once('good'); else if (rest < 100 && w.count < LATE * 0.7) w.once('bad'); }, value: (w) => w.count / LATE, text: (w) => `${Math.floor(w.count)} of ${LATE} s`, end: (w) => (w.count >= LATE ? 'won' : 'lost') },
};
export const WHO = Object.keys(KINDS); // in the order they come

export function createWish(who) {
  const K = KINDS[who], said = {};
  const w = {
    who, goal: K.goal, label: K.label, count: 0, extra: 0, state: 'on', news: [], // news: good, bad, won, lost, as it happens. For the lines
    once(mood, stage = 1) { if ((said[mood] ?? 0) < stage) { said[mood] = stage; w.news.push(mood); } },
    settle(how) { if (w.state === 'on') { w.state = how; w.news.push(how); } },
    // what: crash, bump, hole or near. fast: metres a second
    happened(what, fast = 0) { if (w.state === 'on') K.hit?.(w, what, fast); },
    // time: seconds of the ride. rest: metres to go
    step(time, rest) { if (w.state === 'on') K.on(w, time, rest); },
    end() { w.settle(K.end(w)); return w.state; },
    get value() { return Math.min(1, Math.max(0, K.value(w))); }, get text() { return w.state === 'on' ? K.text(w) : w.state === 'won' ? 'Done!' : 'Lost'; },
    get title() { return K[w.state]; },
  };
  return w;
}
