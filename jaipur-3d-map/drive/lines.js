// What is said when something happens in manual. A stand-in with few lines: createDrive takes any `lines` with these two calls.
// react(moment, facts) gives [{ who, text }], or [] if nobody speaks. who: 'others' for the driver you hit, else whoever sits in the
// back. Moments: near, bump, crash, broke, wrongSide, still, arriveGood, arriveBad. facts: victim (the vehicle, null for a kerb),
// fast (metres a second), what (what broke), fare (rupees), quiet (count it, but say nothing now). Everything is shown as plain text.
const RIDER = {
  near: ['That was close!', 'I closed my eyes. Did we fit?', 'Do that again. No, please do not.'],
  bump: ['Hey, careful!', 'It is only paint. It is only paint.'],
  crash: ['Ow! Who gave you a licence?', 'I said Hawa Mahal, not hospital.', 'Is the auto supposed to look like that?'],
  broke: ['Fresh juice!', 'Somebody was selling that!', 'You could have just bought some.'],
  wrongSide: ['They are all driving wrong. Or are we?'],
  still: ['Are we parked?', 'I could walk faster.'],
  arriveBad: ['I am never doing that again. Thank you.', 'We are alive. How much do I owe you?'],
};
const OTHERS = ['Hey! Are you blind?', 'My new paint!', 'Who taught you to drive?'];

export function createLines({ rnd = Math.random } = {}) {
  const left = new Map(), one = (list) => { // in a random order, none twice before the others
    if (!left.get(list)?.length) left.set(list, [...list]);
    const some = left.get(list);
    return some.splice(Math.floor(rnd() * some.length), 1)[0];
  };
  return {
    begin() {}, // a new ride, with who sits in the back
    react(moment, { victim, fast = 0, what, quiet } = {}) {
      if (quiet || (moment === 'broke' && what !== 'basket')) return [];
      return [...(RIDER[moment] ? [{ who: 'rider', text: one(RIDER[moment]) }] : []), ...(victim && (moment === 'crash' || (moment === 'bump' && fast > 2.5)) ? [{ who: 'others', text: one(OTHERS) }] : [])];
    },
  };
}
