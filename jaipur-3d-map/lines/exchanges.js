// Two people, one after the other. How a line is written: passengers.js, with who says it in front. 'passenger' is whoever sits in
// the back, but not the tourist, who has their own. The one who answers is calm.
// The aunty is never the one who swears here: lines.js sees to that.
export const exchanges = {
  wish: { both: [ // what they want is in wishes.js
    [['aunty', 'Achaar toota, toh tu bhi tootega, beta.', 'If the pickle breaks, son, so do you.'], ['driver', 'Dono ka insurance nahi hai.', 'Neither of us is insured.']],
    [['office', 'Late hona hai. Par galti meri na ho.', "I have to be late. But it can't be my fault."], ['driver', 'Galti meri bhi nahi hoti. Kabhi.', "It's never mine either."]],
    [['student', 'Ek badi takkar chahiye. Clip ke liye.', 'I need one big crash. For a clip.'], ['driver', 'Main takkar nahi karta. Ho jaati hai.', "I don't crash. It just happens."]],
    [['groom', 'Der hui toh cousin ki shaadi ho jaayegi.', "If I'm late, my cousin gets married instead."], ['driver', 'Toh dheere chalun?', 'So shall I go slowly?']],
    [['tourist', 'Could you pass a little closer to things?', 'I did not think he would say yes.'], ['driver', 'Door se nikalna aata hi nahi.', "I don't know any other way."]],
  ] },
  start: { both: [
    [['passenger', 'Hawa Mahal kitni door hai?', 'How far is Hawa Mahal?'], ['driver', 'Traffic mein? Do chai door.', 'In this traffic? Two teas away.']],
    [['passenger', 'License hai?', 'Do you have a licence?'], ['driver', 'Ghar pe hai. Frame karwaya hai.', "It's at home. I had it framed."]],
    [['passenger', 'Accident toh nahi hua kabhi?', 'Have you ever had an accident?'], ['driver', 'Gyaarah saal mein ek bhi nahi.', 'Not one, in eleven years.']],
    [['tourist', 'Is it safe?', 'Please say yes.'], ['driver', 'Auto safe hai. Aap ka pata nahi.', "The auto is safe. I can't speak for you."]],
  ] },
  nearMiss: {
    both: [
      [['passenger', 'Brake maar!', 'Brake!'], ['driver', 'Kaunsi?', 'Which one?']],
      [['passenger', 'Teri aankhein band thi!', 'Your eyes were shut!'], ['driver', 'Dhyaan laga raha tha.', 'I was concentrating.']],
      [['others', 'Mirror dekh!', 'Look in your mirror!'], ['driver', 'Ghar pe hai.', "It's at home."]],
      [['tourist', 'Did you see that bus?', 'It saw us.'], ['driver', 'Nahi. Achha hi hua.', 'No. Just as well.']],
    ],
    full: [
      [['others', 'Indicator, madarchod!', 'Indicate, motherfucker!'], ['driver', 'Surprise rakhna tha.', 'I wanted it to be a surprise.']],
      [['passenger', 'Woh dikha nahi tujhe, bhosdike?', "Didn't you see him, motherfucker?"], ['driver', 'Dikha tha. Isi liye zinda hai.', "I did. That's why he's alive."]],
    ],
    shareef: [
      [['others', 'Indicator kaun dega?', 'And who is going to indicate?'], ['driver', 'Surprise rakhna tha.', 'I wanted it to be a surprise.']],
      [['passenger', 'Woh dikha nahi tujhe?', "Didn't you see him?"], ['driver', 'Dikha tha. Isi liye zinda hai.', "I did. That's why he's alive."]],
    ],
  },
  bump: {
    full: [[['others', 'Yeh dent kaun bharega, chutiye?', 'And who will fix this dent, fucker?'], ['driver', 'Waqt har dent bhar deta hai.', 'Time heals all dents.']]],
    shareef: [[['others', 'Yeh dent kaun bharega?', 'And who will fix this dent?'], ['driver', 'Waqt har dent bhar deta hai.', 'Time heals all dents.']]],
    both: [
      [['passenger', 'Kya tha woh?', 'What was that?'], ['driver', 'Ab kuch nahi hai.', 'Nothing, any more.']],
      [['tourist', 'What was that noise?', 'I think it was my knee.'], ['driver', 'Pinky khush hai.', 'Pinky is happy.']],
    ] },
  crash: {
    both: [
      [['passenger', 'Main zinda hoon?', 'Am I alive?'], ['driver', 'Haan. Toh kiraya lagega.', 'Yes. So there is a fare.']],
      [['passenger', 'Brake kyun nahi maari?', "Why didn't you brake?"], ['driver', 'Aapne bola nahi.', "You didn't say."]],
      [['constable', 'Gaadi kiske naam pe hai?', 'Whose name is this vehicle in?'], ['driver', 'Bank ke.', "The bank's."]],
      [['constable', 'Naam?', 'Name?'], ['driver', 'Pinky.', 'Pinky.']],
      [['uncles', 'Kitne number?', 'What do you give it?'], ['uncles', 'Aath. Cheekh achhi thi.', 'Eight. It was a good scream.']],
      [['tourist', 'Are we there?', 'We are somewhere.'], ['driver', 'Thoda aage. Pahiya le aaun?', 'A little further. Shall I fetch the wheel?']],
    ],
    full: [[['others', 'Gaadi ki maa chod di, madarchod!', "You've fucked my car, motherfucker!"], ['driver', 'Kaunsi gaadi ki?', 'Which car?']]],
    shareef: [[['others', 'Gaadi barbaad kar di!', "You've ruined my car!"], ['driver', 'Kaunsi gaadi?', 'Which car?']]],
  },
  fruit: { both: [
    [['seller', 'Yeh sab kaun saaf karega?', 'Who is going to clean this up?'], ['driver', 'Gaay aa rahi hai.', 'The cow is on her way.']],
  ] },
  wrongSide: { both: [
    [['constable', 'Ulta kyun aaya?', 'Why did you come the wrong way?'], ['driver', 'Seedhe mein aap khade the.', 'You were standing on the right way.']],
    [['passenger', 'Yeh one way hai!', 'This is one way!'], ['driver', 'Main bhi ek hi taraf ja raha hoon.', "I'm only going one way."]],
    [['tourist', 'Is this the right side?', 'I meant the correct one.'], ['driver', 'Mere liye haan.', 'For me it is.']],
  ] },
  still: {
    full: [[['others', 'Hatega ki nahi, bhosdike?', 'Are you going to move, motherfucker?'], ['driver', 'Soch ke batata hoon.', "I'll think about it and let you know."]]],
    shareef: [[['others', 'Hatega ki nahi?', 'Are you going to move or not?'], ['driver', 'Soch ke batata hoon.', "I'll think about it and let you know."]]],
    both: [
      [['passenger', 'Ruke kyun hain?', 'Why have we stopped?'], ['driver', 'Raasta idhar hi aa raha hai.', 'The road is coming to us.']],
      [['tourist', 'Why have we stopped?', 'Not that I mind.'], ['driver', 'Lunch.', 'Lunch.']],
    ] },
  speeding: { both: [
    [['passenger', 'Itna tez kyun?', 'Why so fast?'], ['driver', 'Brake kharab hai. Jaldi pahunchna hai.', 'The brakes are gone. Best to get there soon.']],
    [['constable', 'Jaldi kis baat ki hai?', "What's the hurry?"], ['driver', 'Aapse milne ki, sahab.', 'To meet you, sir.']],
    [['tourist', 'How fast does it go?', 'I was hoping for a low number.'], ['driver', 'Dhalaan pe? Bahut.', 'Downhill? Very.']],
  ] },
  haggle: { both: [
    [['passenger', 'Meter chalega?', 'Does the meter run?'], ['driver', 'Auto chalega. Meter nahi.', "The auto runs. The meter doesn't."]],
    [['constable', 'Do hazaar ka challan hai.', 'The fine is two thousand.'], ['driver', 'Kisht mein loge?', 'Do you take instalments?']],
    [['tourist', 'Can I pay by card?', 'I already know the answer.'], ['driver', 'Kaunsa? Shaadi ka?', 'What card? A wedding card?']],
  ] },
  quit: {
    both: [[['tourist', 'I would like to get out now.', 'I have wanted that for a while.'], ['driver', 'Chalti auto se? Theek hai.', 'While we are moving? As you like.']]],
    full: [[['passenger', 'Utaar mujhe, chutiye!', 'Let me out, fucker!'], ['driver', 'Chalti auto se? Theek hai.', 'While we are moving? As you like.']]],
    shareef: [[['passenger', 'Utaar do mujhe!', 'Let me out!'], ['driver', 'Chalti auto se? Theek hai.', 'While we are moving? As you like.']]],
  },
  'footpath-chai': { both: [[['chaiwala', 'Aur kettle ke paise kaun dega?', 'And who is going to pay for the kettle?'], ['uncles', 'Khaate mein likh de.', 'Put it on the tab.']]] },
  'footpath-pots': { both: [[['potter', 'Dada ji ke zamane ke matke the!', "Those pots were from my grandfather's time!"], ['driver', 'Tabhi itne kamzor the.', "That's why they were so weak."]]] },
  'footpath-mojris': { both: [[['shoeman', 'Inke paise kaun dega?', 'Who is going to pay for these?'], ['driver', 'Jiske pair mein aayein.', 'Whoever they fit.']]] },
  'footpath-balloons': { both: [[['balloonman', 'Ab neeche kaise aaun?', 'And how do I get down now?'], ['driver', 'Ek ek karke phodo.', 'Pop them one at a time.']]] },
  'footpath-cards': { both: [[['constable', 'Yahan jua ho raha tha?', 'Was there gambling going on here?'], ['uncles', 'Nahi sahab. Dekho, patte hi nahi hain.', 'No, sir. Look, we have no cards.']]] },
};
