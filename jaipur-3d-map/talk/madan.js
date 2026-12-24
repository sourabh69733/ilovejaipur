// What Madan ji says. He is made up, and so are his shop and his prices. This file is only the writing: talk.js plays it.
// Read it as a script, or check it, with: node tools/3d-tiles/talk-script.mjs
//
// A scene is { say, ask } or { say, then }. say: his lines, each a text or [text, gesture, shot]. ask: what you can answer:
// [your words, the next scene, what it changes, when it is offered]. then: the next scene. end: what the last card says.
// Words in {braces} come from words(). s is how it is going: warm (how much he likes you), push (how often you went too low),
// item, chai, made (you asked how it is made), left (you walked off once).

const rupees = (n) => `₹${n.toLocaleString('en-IN')}`;
const THINGS = {
  dupatta: { thing: 'dupatta', it: 'it', isMade: 'How is it made?', isTwo: 'What if I take two?', got: 'a hand-printed dupatta', ask: 1200, mid: 1050, last: 980, fair: 900, low: 400, low2: 500, two: 1700 },
  bangles: { thing: 'bangles', it: 'them', isMade: 'How are they made?', isTwo: 'What if I take two sets?', got: 'a set of lac bangles', ask: 600, mid: 520, last: 480, fair: 450, low: 200, low2: 250, two: 850 },
  mojari: { thing: 'mojari', it: 'them', isMade: 'How are they made?', isTwo: 'What if I take two pairs?', got: 'a pair of mojari', ask: 1500, mid: 1300, last: 1200, fair: 1100, low: 500, low2: 600, two: 2100 },
};
const likes = (s) => s.warm >= 2;
const takes = (item) => (s) => { s.item = item; };
const tooLow = (s) => { s.push++; s.warm--; };
const kinder = (s) => { s.warm++; };

export default {
  id: 'madan', name: 'Madan ji',
  about: 'Made-up shop, made-up prices.',
  begin: (last) => ({ warm: 0, push: 0, item: last?.item ?? 'dupatta', chai: false, offered: false, made: false, left: false, last: last?.ending ?? null }),
  first: (s) => (!s.last ? 'hello' : s.last === 'closed' ? 'againClosed' : ['fair', 'two', 'backwards', 'cool', 'walked'].includes(s.last) ? 'againBought' : 'again'),
  words: (s) => { const t = THINGS[s.item]; return { ...t, ...Object.fromEntries(['ask', 'mid', 'last', 'fair', 'low', 'low2', 'two'].map((k) => [k, rupees(t[k])])), back: rupees(likes(s) ? t.fair : t.last) }; },

  scenes: {
    /* ---------- hello ---------- */
    hello: {
      say: [['Namaste! At last, somebody turned around.', 'namaste'], ['All day they photograph that palace. 953 windows, and not one scarf for sale.', 'point', 'palace']],
      ask: [['It is a very nice palace.', 'nice', kinder], ['So what do you have?', 'business'], ["I'm only looking.", 'looking']],
    },
    nice: { say: [["It is. I've looked at it for thirty years.", 'nod'], ['It has never once bought anything.', 'shake', 'close']], then: 'shelf' },
    business: { say: [['Straight to business. My wife would like you.', 'nod', 'close']], then: 'shelf' },
    looking: { say: [["Good. Looking is free. It's the one price here I can't bring down.", 'laugh', 'close']], then: 'shelf' },
    again: { say: [['You again! Good.', 'open'], ["The palace still hasn't bought anything.", 'point', 'palace']], ask: [['Let me see that table again.', 'shelf'], ['I just came to say hello.', 'justHello', kinder]] },
    againBought: { say: [['You came back! Did people say nice things about the {thing}?', 'open'], ['Say yes. I am a sensitive man.', 'heart', 'close']], ask: [['Yes. Everybody.', 'justHello', kinder], ['They asked what I paid.', 'theyAsked']] },
    againClosed: { say: [['Ah. The {low2} person.', 'think'], ["I've told the whole street about you. Kindly, mostly.", 'laugh', 'close']], ask: [["Sorry about that. Let's start again.", 'justHello', kinder], ['I still think it was a good offer.', 'theyAsked']] },
    justHello: { say: [['Then you are my best customer today.', 'heart', 'close']], then: 'shelf' },
    theyAsked: { say: [['Everybody here is an accountant.', 'shake', 'close']], then: 'shelf' },

    /* ---------- the table ---------- */
    shelf: {
      say: [['So. Three good things today. Which one did your eye go to?', 'show', 'shelf']],
      ask: [['The printed scarf.', 'dupatta', takes('dupatta')], ['The bangles.', 'bangles', takes('bangles')], ['The shoes with the curly toes.', 'mojari', takes('mojari')]],
    },
    dupatta: { say: [["That's a dupatta. A long scarf, printed by hand.", 'show'], ["On you it says: this person knows what they're doing.", 'open'], ["We don't have to tell them.", 'laugh', 'close']], then: 'price' },
    bangles: { say: [['Lac bangles. Wear the whole set and they talk when you move.', 'show'], ['Nobody will ever lose you in this bazaar again.', 'laugh', 'close']], then: 'price' },
    mojari: { say: [['Mojari. And look at yours. Did you walk here from the airport?', 'show'], ['These are what your feet dream about.', 'heart', 'close']], then: 'price' },
    price: {
      say: [['The price is {ask}. I say it with a straight face. I practise at home.', 'open']],
      ask: [['{isMade}', 'made', (s) => { s.warm++; s.made = true; }], ['Would you take {fair}?', 'fair1'], ['{low}.', 'low1', tooLow], ['Too much for me. Bye!', 'walk']],
    },
    made: { say: [], then: (s) => ({ dupatta: 'madeDupatta', bangles: 'madeBangles', mojari: 'madeMojari' })[s.item] },
    madeDupatta: { say: [['Somebody cuts the flower into a block of wood. Teak, usually.', 'show'], ['Then it is stamped by hand. One block for the outline, more for the colours.', 'stamp'], ['Sneeze once, and the flower has two noses.', 'laugh', 'close']], then: 'afterMade' },
    madeBangles: { say: [['Lac is a resin. You warm it until it goes soft, then you shape it.', 'show'], ['But be quick. Soon it goes hard and stops listening.', 'think'], ['Like me, after lunch.', 'laugh', 'close']], then: 'afterMade' },
    madeMojari: { say: [['Leather, stitched by hand. And look: no left shoe, no right shoe.', 'show'], ['You wear them, and slowly they learn your feet.', 'nod'], ['The first day, they ask a lot of questions.', 'laugh', 'close']], then: 'afterMade' },
    afterMade: { say: [], then: (s) => (s.offered ? 'lastPrice' : 'chai') },
    fair1: { say: [["{fair}. Hm. That's a number I could be introduced to.", 'think', 'close']], then: 'chai' },
    low1: { say: [['{low}?', 'heart', 'close'], ['For {low} I can tell you about the {thing}. Slowly.', 'shake']], then: 'chai' },

    /* ---------- chai ---------- */
    chai: {
      say: [["Wait. Chai first. My neighbour makes it, so if it's bad, it's his fault.", 'stop']],
      ask: [['Yes, please.', 'chaiYes', (s) => { s.offered = s.chai = true; s.warm += 2; }], ['Does the chai cost extra?', 'chaiFree', (s) => { s.offered = s.chai = true; s.warm++; }], ['No thanks. Just the price.', 'chaiNo', (s) => { s.offered = true; s.warm--; }]],
    },
    chaiYes: { say: [['Careful, it is hot. My neighbour believes in ginger and danger.', 'give', 'shelf']], then: 'second' },
    chaiFree: { say: [['The chai is for you. The price is for the {thing}. They have never met.', 'give', 'shelf']], then: 'second' },
    chaiNo: { say: [["Just the price. You'd get on with my accountant.", 'nod'], ['He also never sits down.', 'shake', 'close']], then: 'second' },

    /* ---------- the price, again ---------- */
    second: { say: [], then: (s) => (s.chai && likes(s) ? 'secondWarm' : 'secondCool') },
    secondWarm: { say: [["Now. For somebody who drinks my neighbour's chai: {mid}.", 'open']], ask: 'haggle' },
    secondCool: { say: [["So, {mid}. There, I've said it out loud. The palace heard me.", 'point']], ask: 'haggle' },
    haggle: {
      ask: [
        ["{fair}, and we're both happy.", (s) => (likes(s) ? 'fair' : 'fair2')],
        ['{isTwo}', 'two1'],
        ['{low2}. Last offer.', (s) => (s.push > 1 ? 'closed' : 'low3'), tooLow],
        ['{isMade}', 'made', (s) => { s.warm++; s.made = true; }, (s) => !s.made],
        ['I should go.', 'walk', null, (s) => s.made],
      ],
    },
    fair2: { say: [['Both happy? Let me check.', 'think'], ['One of us is.', 'shake', 'close']], then: 'lastPrice' },
    low3: { say: [['Last offer? We only just met!', 'heart', 'close']], then: 'lastPrice' },
    two1: { say: [['Two! One for you, and one for the friend who told you not to buy the first.', 'open'], ['{two} for both.', 'nod', 'close']], ask: [['Two it is.', 'two'], ['Just the one, sorry.', 'justOne']] },
    justOne: { say: [['One. A person of discipline.', 'nod']], then: 'lastPrice' },
    lastPrice: { say: [], then: (s) => (likes(s) ? 'lastWarm' : 'lastCool') },
    lastWarm: { say: [['Listen. {fair}. This is my real face, look.', 'heart', 'close']], ask: 'decide' },
    lastCool: { say: [['{last}. That is my last price. I only have nine of those a day.', 'open']], ask: 'decide' },
    decide: {
      ask: [
        ['Deal.', (s) => (likes(s) ? 'fair' : 'cool')],
        ["After all that work? That's too little. {mid}.", 'backwards', null, (s) => s.made && likes(s)],
        ['{low2}, or I walk.', (s) => (s.push > 1 ? 'closed' : 'walk'), tooLow],
        ["I'll leave it. Thank you.", 'walk'],
      ],
    },

    /* ---------- walking off ---------- */
    walk: { say: [], then: (s) => (s.left || s.push > 1 ? 'gone' : 'wait') },
    wait: {
      go: 'off', enter: (s) => { s.left = true; },
      say: [['Arre, wait!', 'stop', 'away'], ['You walk away very well. Have you done this before?', 'laugh', 'away'], ['Come back. {back}. That walk was worth something.', 'open', 'away']],
      ask: [['All right. Deal.', 'walked'], ['I was only stretching my legs.', 'legs', kinder], ['No, really. Goodbye!', 'gone']],
    },
    legs: { go: 'back', say: [['Of course. Stretch them this way.', 'open']], then: 'lastPrice' },
    gone: { say: [], then: (s) => (s.chai ? 'onlyChai' : 'left') },

    /* ---------- how it ends ---------- */
    fair: {
      say: [['{fair}. Done!', 'give'], ["You're happy, I'm happy. Nobody asked the palace.", 'laugh', 'close'], ["Phir milenge. It means we'll meet again. So now we have to.", 'namaste']],
      end: { title: 'Both happy', text: 'You got {got} for {fair}, and Madan ji got a good story.', hint: "Next time, try saying it's too cheap.", share: 'I got {got} from Madan ji for {fair}, and we were both happy.' },
    },
    backwards: {
      say: [['Stop. You are doing it backwards!', 'stop', 'close'], ['Thirty years, and nobody has ever bargained up.', 'heart'], ['{fair}. Take {it}, before you offer to sweep the shop.', 'give'], ['Phir milenge. Come back and confuse me again.', 'namaste']],
      end: { title: 'You bargained backwards', text: 'You heard how much work it is, then tried to pay more. He would not hear of it. {fair}.', hint: 'He will be telling this one for years.', share: 'I tried to pay Madan ji more for {got}. He refused.' },
    },
    two: {
      say: [['Two! Today I close early.', 'laugh', 'close'], ['Tell your friend that Madan chose it.', 'give']],
      end: { title: 'One for you, one for a friend', text: 'Two for {two}. Now you need a friend who deserves the second one.', hint: 'Next time, stay for the chai and hear how things are made.', share: 'I went to Madan ji for one thing and left with two.' },
    },
    cool: {
      say: [['{last}. Done. Quick and clean, like a bank.', 'nod'], ['Next time, sit. The price is better sitting down.', 'open', 'close']],
      end: { title: 'Sold, in a hurry', text: 'You got {got} for {last}. He would have come down for somebody who stayed for chai.', hint: 'Next time, let him talk.', share: 'I bought {got} from Madan ji for {last}, in too much of a hurry.' },
    },
    walked: {
      go: 'back', say: [['Done. {back}.', 'give'], ['But teach me that walk. My brother-in-law is coming on Sunday.', 'laugh', 'close']],
      end: { title: 'The walk worked', text: 'You left, he called, and you got {got} for {back}.', hint: 'Would he have come down without it?', share: 'I walked away from Madan ji. He called me back, and I got {got} for {back}.' },
    },
    onlyChai: {
      go: 'back', say: [['So you drank the chai and bought nothing.', 'think'], ['Very good. I do the same to my neighbour.', 'laugh', 'close']],
      end: { title: 'You came for the chai', text: 'You bought nothing, and you were good company. He counts that as a sale.', hint: 'The {thing} is still on the table.', share: "I drank the neighbour's chai at Madan ji's shop and bought nothing. We are still friends." },
    },
    left: {
      go: 'back', say: [['Go, go. The street is long, and I am always here.', 'open'], ['If the palace sells you anything, tell me.', 'point', 'palace']],
      end: { title: 'Empty hands, no hard feelings', text: 'You left the {thing} on the table. Madan ji went back to watching the palace.', hint: 'There was chai coming.', share: 'I left Madan ji without buying anything. He told me to try the palace.' },
    },
    closed: {
      say: [['My friend. At {low2} I would be paying you to wear {it}.', 'shake'], ["Let's leave the {thing} on the table today.", 'heart'], ['No hard feelings. Go and enjoy the palace. That one is free to look at.', 'point']],
      end: { title: 'One push too many', text: 'You said {low2} once too often, and Madan ji closed the sale. Politely.', hint: 'Try asking him something that is not a price.', share: 'I pushed Madan ji one time too many, and he closed the sale. Politely.' },
    },
  },
};
