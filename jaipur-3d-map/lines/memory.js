// What people say because of what has already happened on this ride. How a line is written: passengers.js. Here it also has who
// says it, in front: ['uncles', 'the line', 'what it means']. Two of those in a list are an exchange, one after the other.
//
// on: the moment, or a list of them. Also what a street event says: 'cow-horn', 'convoy-empty' and so on.
// with: only with this passenger. at: only when this is true of the ride (r, see lines.js). both, full, shareef: any one of these.
// once: said once in a visit, not in every ride. at: alone: while nobody is in the back.
// sure: comes before everything else. Without it, it is one of several things that may be said.
// steps: a story that goes on through the ride, the next one each time, never two running.
// Everything here is said once in a ride, but comes back in the next one. {hits} and the like are numbers: words in the line,
// figures in the English.
const HIT = ['crash', 'bump'], TROUBLE = ['crash', 'bump', 'nearMiss', 'fruit', 'wrongSide'];

const STALL = ['chai', 'cloth', 'crates', 'pots', 'sabzi', 'panipuri', 'mojris', 'quilts', 'cart', 'cards', 'scooter'].map((m) => `footpath-${m}`), alone = (r) => !r.passenger;

export const memory = [
  /* ---------- somebody you have driven before ---------- */
  { on: 'start', with: 'aunty', sure: true, at: (r) => r.met > 1, both: [['aunty', 'Tu phir? ...Achaar pakad.', 'You again? ...Hold the pickle.']] },
  { on: 'start', with: 'office', sure: true, at: (r) => r.met > 1, both: [['office', 'Boss ko bola hai doosra daant hai.', "I told my boss it's the other tooth."]] },
  { on: 'start', with: 'student', sure: true, at: (r) => r.met > 1, both: [['student', 'Paise hain, bhai. Wahi tetaalis.', 'I have money, bro. The same 43.']] },
  { on: 'start', with: 'groom', sure: true, at: (r) => r.met > 1, both: [['groom', 'Shaadi kal thi. Main aaj pahunchunga.', "The wedding was yesterday. I'll be there today."]] },
  { on: 'start', with: 'tourist', sure: true, at: (r) => r.met > 1, both: [['tourist', 'You again! I am still going to the airport.', 'My flight was on Tuesday.']] },
  { on: 'start', with: 'aunty', sure: true, both: [['aunty', 'Main gaali nahi deti, beta. Dheere chala.', 'I do not swear, son. So drive slowly.']] },
  { on: 'start', sure: true, at: (r) => r.hits > 0, both: [
    [['passenger', 'Abhi wahan kya hua tha?', 'What was all that, back there?'], ['driver', 'Practice.', 'Practice.']],
    [['passenger', 'Woh sab bhaag kyun rahe the?', 'Why were they all running?'], ['driver', 'Fitness.', 'Fitness.']],
    ['tourist', 'I saw you coming. Everybody did.', 'They were running.'],
  ] },

  /* ---------- the uncles count ---------- */
  { on: 'crash', sure: true, at: (r) => r.crashes === 1 && r.near >= 3, both: [['uncles', 'Aa gaya! Kaha tha na? Paise nikaal.', 'There it is! What did I say? Pay up.']] },
  { on: 'crash', at: (r) => r.crashes === 1, both: [['uncles', 'Ek. Likh le.', 'One. Write it down.']] },
  { on: 'crash', at: (r) => r.crashes === 2, both: [['uncles', 'Do. Ek aur, toh chai meri taraf se.', 'Two. One more, and the tea is on me.']] },
  { on: 'crash', sure: true, at: (r) => r.crashes === 3,
    both: [['uncles', 'Teen! Match ball isko do! Chai sabko!', 'Three! Give this man the match ball! Tea for all!']],
    full: [['uncles', 'Teen, bhenchod! Hat-trick! Sabko chai!', 'Three, fuck! A hat-trick! Tea for everybody!']],
    shareef: [['uncles', 'Teen! Hat-trick! Sabko chai, meri taraf se!', "Three! A hat-trick! Tea for everybody, it's on me!"]] },
  { on: 'crash', at: (r) => r.crashes === 4, both: [['uncles', 'Chaar. Ab mazaak nahi raha. Cheeni dena.', "Four. This isn't funny any more. Pass the sugar."]] },
  { on: 'crash', sure: true, at: (r) => r.crashes === 5, both: [['uncles', 'Paanch. Kursiyan peeche kar lo.', 'Five. Move the chairs back.']] },
  { on: 'nearMiss', sure: true, at: (r) => r.near === 5 && !r.hits, both: [['uncles', 'Paanch baar bacha. Dukaan baith jaayegi.', 'Five times he got away. This will ruin the stall.']] },

  /* ---------- nobody in the back yet ---------- */
  { on: 'crash', once: true, at: alone, both: [['driver', 'Achha hua koi baitha nahi tha.', 'Just as well nobody was in the back.']] },
  { on: 'crash', once: true, at: alone, full: [['others', 'Khaali auto bhi nahi sambhalta, bhosdike?', "Can't even handle an empty one, motherfucker?"]], shareef: [['others', 'Khaali auto bhi nahi sambhalta?', "Can't you even handle an empty one?"]], both: [['constable', 'Akele thoka? Gawaah bhi nahi laaya?', 'Crashed on your own? Not even a witness?']] },
  { on: 'bump', once: true, at: alone, both: [['driver', 'Kisi ne dekha? Nahi? Toh nahi hua.', 'Did anybody see? No? Then it never happened.'], ['uncles', 'Abhi warm-up chal raha hai iska.', "He's still warming up."]] },
  { on: 'nearMiss', once: true, at: alone, both: [['uncles', 'Khaali jaa raha hai. Public samajhdaar hai.', 'Nobody in the back. People are not stupid.']] },
  { on: 'wrongSide', once: true, at: alone, both: [['constable', 'Sawaari bhi ulti taraf khadi hai kya?', 'Is your passenger on the wrong side as well?']] },
  { on: 'still', once: true, at: alone, both: [['driver', 'Sawaari khud aa jaayegi. Sabr, Pinky.', 'The passenger will come to us. Patience, Pinky.']] },
  { on: 'speeding', once: true, at: alone, both: [['uncles', 'Isko dekh ke sawaari bhaag jaayegi.', 'The passenger will see him and run.']] },
  { on: 'cow-wait', at: alone, both: [['driver', 'Madam, Hawa Mahal chalogi?', 'Going to Hawa Mahal, madam?']] },
  { on: 'convoy-empty', at: alone, both: [['constable', 'Usme koi nahi. Tere mein bhi koi nahi.', 'Nobody in that one. Nobody in yours either.']] },
  { on: 'pothole-moon', at: alone, both: [['driver', 'Neeche aa, Pinky! Tu auto hai!', "Come down, Pinky! You're an auto!"]] },
  { on: 'monkey-on', at: alone, both: [['driver', 'Chalo, ek sawaari toh mili.', "Well, that's one passenger."]] },
  { on: 'monkey-fare', at: alone, both: [['driver', 'Kiraya le gaya! Kiraya tha hi nahi!', 'He took the fare! There was no fare!']] },
  { on: 'monkey-snack', at: alone, both: [['driver', 'Mera tiffin! Kal bhi mera hi tha!', "My lunch! Yesterday's was mine as well!"]] },

  /* ---------- the footpath ---------- */
  { on: 'footpath-chai', sure: true, at: (r) => r.before.chai > 0 && r.chai === 1, both: [['chaiwala', 'Tu! Yeh NAYA kettle tha!', 'You! That was the NEW kettle!']] },
  { on: 'crash', sure: true, at: (r) => r.chai > 0, both: [['uncles', 'Chai nahi, toh number bhi nahi.', 'No tea, no marks.']] },
  { on: STALL, once: true, sure: true, at: (r) => r.stalls === 3, both: [['uncles', 'Teen dukaan gayi. Shutter neeche karo!', 'Three stalls gone. Shutters down, everybody!']] },
  { on: STALL, once: true, sure: true, at: (r) => r.stalls === 5, both: [['constable', 'Paanch dukaan, paanch form. Haath dukh gaya.', 'Five stalls, five forms. My hand hurts.']] },
  { on: STALL, sure: true, at: (r) => r.bill >= 1000, both: [
    [['passenger', 'Ab tak kitna toda?', 'How much have we broken so far?'], ['driver', '{bill} ka. Main ginta nahi hoon.', '{bill} rupees. Not that I am counting.']],
    [['tourist', 'Who pays for all this?', 'Please not me.'], ['driver', 'Bank. {bill} ho gaya.', 'The bank. {bill} rupees so far.']],
    ['constable', '{bill} ka nuksaan. Meri chai alag.', '{bill} rupees of damage. My tea is extra.'],
  ] },

  /* ---------- the same one again ---------- */
  { on: ['nearMiss', ...HIT], sure: true, at: (r) => r.same === 2,
    both: [['others', 'Tu phir! Abhi toh dent gin raha tha main!', 'You again! I was still counting the last dents!']],
    full: [[['others', 'Phir tu, madarchod?', 'You again, motherfucker?'], ['driver', 'Phir tum? Main toh yahin kaam karta hoon.', 'YOU again? I work here.']]],
    shareef: [[['others', 'Phir tu?', 'You again?'], ['driver', 'Phir tum? Main toh yahin kaam karta hoon.', 'YOU again? I work here.']]] },
  { on: ['nearMiss', ...HIT], sure: true, at: (r) => r.same === 3, full: [['others', 'Teesri baar, bhosdike! Rishtedaar hain kya?', 'The third time, motherfucker! Are we related?']], shareef: [['others', 'Teesri baar! Rishtedaar hain kya hum?', 'The third time! Are we related?']] },
  { on: ['nearMiss', ...HIT], sure: true, at: (r) => r.same === 4, both: [['others', 'Number de apna. Milte hi rehte hain.', 'Give me your number. We keep meeting anyway.']] },

  /* ---------- the fruit seller, and the bananas ---------- */
  { on: 'fruit', sure: true, at: (r) => r.fruit === 1 && r.before.fruit > 0, both: [['seller', 'Tu! Maine jagah badli thi! Teri wajah se!', 'You! I moved my cart! Because of YOU!']], full: [['seller', 'Tu, bhosdike! Tera photo hai mere thele pe!', 'You, motherfucker! Your picture is up on my cart!']], shareef: [['seller', 'Tu! Tera photo laga hai mere thele pe!', 'You! I have your picture up on my cart!']] },
  { on: 'fruit', sure: true, at: (r) => r.fruit === 2, full: [['seller', 'Abhi lagaya tha, bhenchod! ABHI!', 'I had only just set it up again, fuck! JUST!']], shareef: [['seller', 'Abhi lagaya tha! ABHI!', 'I had only just set it up again! JUST!']], both: [
    ['seller', 'Abhi wapas rakha tha! Santra santra karke!', 'I had just put it all back! Orange by orange!'],
  ] },
  { on: 'fruit', sure: true, at: (r) => r.fruit === 3, full: [['seller', 'Ruk, madarchod! Main khud gira deta hoon!', "Wait, motherfucker! I'll knock it over myself!"]], shareef: [['seller', 'Ruk! Ab main khud gira deta hoon!', "Wait! This time I'll knock it over myself!"]] },
  { on: 'fruit', sure: true, at: (r) => r.fruit === 4, both: [['seller', 'Kal se main chai bechunga.', 'From tomorrow, I sell tea.']] },
  { on: 'fruit', both: [
    [['constable', 'Kele saboot hain. Main rakh leta hoon.', "The bananas are evidence. I'll look after them."], ['seller', 'Kal wala saboot bhi aapne khaya tha.', "You ate yesterday's evidence as well."]],
    [['seller', 'Sahab, gyaarah kele gire the.', 'Eleven bananas fell, sir.'], ['constable', 'Nau likh raha hoon. Do pet mein hain.', "I'm writing nine. Two are in my stomach."]],
    [['seller', 'Sahab, pakdo isko!', 'Arrest him, sir!'], ['constable', 'Pehle kela khatam karne do.', 'Let me finish this banana first.']],
  ] },
  { on: 'chair', sure: true, both: [[['uncles', 'Woh meri kursi thi.', 'That was my chair.'], ['driver', 'Khade rehna sehat ke liye achha hai.', 'Standing is good for your health.']]] },
  { on: 'chair', sure: true, both: [['uncles', 'Do kursi, teen log. Kuch toh socho.', 'Two chairs, three men. Think about it.']] },
  { on: 'barricade', sure: true, both: [[['constable', 'Yeh barricade sarkaari tha.', 'That barricade was government property.'], ['driver', 'Isliye khud gir gaya.', "That's why it fell over by itself."]]] },
  { on: 'barricade', sure: true, both: [['constable', 'Ab rassi lagegi. Rassi ka form alag hai.', 'Now it needs a rope. The rope has its own form.']] },

  /* ---------- aunty does not swear ---------- */
  { on: TROUBLE, with: 'aunty', steps: 'aunty', sure: true, full: [['aunty', 'Bhenchod! ...Main gaali nahi deti.', 'Motherfucker! ...I do not swear.']], shareef: [['aunty', 'Teri toh... Main gaali nahi deti.', 'Why, you... I do not swear.']] },
  { on: TROUBLE, with: 'aunty', steps: 'aunty', full: [['aunty', 'Main gaali nahi deti, bhosdike!', 'I do not swear, motherfucker!']], shareef: [['aunty', 'Main gaali nahi deti. Par aati sab hain.', 'I do not swear. But I know all the words.']] },
  { on: TROUBLE, with: 'aunty', steps: 'aunty', full: [['aunty', '{swore} gaali. Sab teri wajah se, chutiye.', 'Swear words: {swore}. All because of you, fucker.']], shareef: [['aunty', 'Gin rahi hoon. Ghar jaake sab dungi.', "I'm keeping count. I'll say them all at home."]] },
  { on: TROUBLE, with: 'aunty', steps: 'aunty', full: [['aunty', 'Madarchod! ...Yeh padosan se seekhi thi.', 'Motherfucker! ...I got that one from my neighbour.']], shareef: [['aunty', 'Ek gaali muh tak aa gayi thi. Nigal li.', 'One got as far as my teeth. I swallowed it.']] },
  { on: TROUBLE, with: 'aunty', steps: 'aunty', full: [['aunty', 'Achha, deti hoon! Bhosdike! Khush?', 'Fine, I do swear! Motherfucker! Happy now?']], shareef: [['aunty', 'Tera [khaandaan] sukhi rahe!', 'May your whole family be happy!']] },
  { on: TROUBLE, with: 'aunty', steps: 'aunty', full: [['aunty', 'Tees saal baad di hai. Achha lag raha hai.', 'My first in thirty years. It feels wonderful.']], shareef: [['aunty', 'Tees saal se nahi di. Aaj din achha hai.', 'Thirty years without one. Today would be a good day.']] },
  { on: 'speeding', with: 'aunty', full: [['aunty', 'Bhosdike, meri wig! ...Kuch nahi. Dheere!', 'My wig, motherfucker! ...Nothing. Slow down!']], shareef: [['aunty', 'Arey, meri wig! ...Kuch nahi. Dheere!', 'Oh no, my wig! ...Nothing. Slow down!']] },
  { on: 'quit', with: 'aunty', sure: true, at: (r) => r.swore > 1, full: [['aunty', 'Main gaali nahi deti thi. Tune shuru karwaya!', 'I did not swear. You got me started!']] },

  /* ---------- the office man, his boss, and the dentist ---------- */
  { on: ['nearMiss', 'speeding', 'wrongSide', 'bump'], with: 'office', steps: 'boss', sure: true, full: [['office', 'Bhenchod! Nahi sir, aapko nahi bola.', 'Motherfucker! No, sir, not you, sir.']], shareef: [['office', 'Abe gadhe! Nahi sir, aapko nahi bola.', 'You donkey! No, sir, not you, sir.']] },
  { on: ['nearMiss', 'speeding', 'wrongSide', 'bump'], with: 'office', steps: 'boss', full: [['office', 'Chutiye! Nahi sir, yeh bhi aapko nahi bola.', 'Fucker! No, sir, that one was not for you either.']], shareef: [['office', 'Ghonchu! Nahi sir, yeh bhi aapko nahi bola.', 'You turnip! No, sir, not for you either.']] },
  { on: ['nearMiss', 'speeding', 'wrongSide', 'bump'], with: 'office', steps: 'boss', full: [['office', 'Madarchod! ...Sir? Sir, aap line pe hain?', 'Motherfucker! ...Sir? Are you still there, sir?']], shareef: [['office', 'Nikamme! ...Sir? Sir, aap line pe hain?', 'You useless lump! ...Sir? Are you still there?']] },
  { on: ['nearMiss', 'speeding', 'wrongSide', 'bump'], with: 'office', steps: 'boss', both: [['office', 'Haan sir, is baar aapko hi bola. Sorry sir.', 'Yes, sir, that one was for you. Sorry, sir.']] },
  { on: HIT, with: 'office', steps: 'dentist', both: [['office', 'Sir, woh awaaz? Dentist ki drill hai.', "That noise, sir? It's the dentist's drill."]] },
  { on: HIT, with: 'office', steps: 'dentist', both: [['office', 'Haan sir, daant nikal gaya. Chaar nikle.', 'Yes, sir, the tooth is out. Four came out.']] },
  { on: HIT, with: 'office', steps: 'dentist', both: [['office', 'Sir, ab dentist behosh hai. Main theek hoon.', 'The dentist has passed out, sir. I am fine.']] },
  { on: HIT, with: 'office', steps: 'dentist', both: [['office', 'Haan sir, clinic chal raha hai. Road pe.', 'Yes, sir, the clinic is moving. On a road.']] },
  { on: HIT, with: 'office', steps: 'dentist', both: [['office', 'Sir, clinic palat gaya. Kal aata hoon.', 'The clinic has turned over, sir. See you tomorrow.']] },

  /* ---------- the student posts it ---------- */
  { on: [...HIT, 'fruit'], with: 'student', steps: 'student', sure: true, full: [['student', 'Post kiya. Chaar likes, bhenchod! Teen mere.', 'Posted. Four fucking likes! Three are mine.']], shareef: [['student', 'Post kar diya. Chaar likes. Teen mere.', 'Posted. Four likes. Three are mine.']] },
  { on: [...HIT, 'fruit'], with: 'student', steps: 'student', full: [['student', 'Bhosdike, is takkar pe nabbe view aa gaye!', 'Motherfucker, this crash has ninety views!']], shareef: [['student', 'Is takkar pe nabbe view aa gaye.', 'This crash has ninety views already.']] },
  { on: [...HIT, 'fruit'], with: 'student', steps: 'student', both: [['student', 'Comment aaya: "Driver ko award do."', "There's a comment: 'Give that driver an award.'"]] },
  { on: [...HIT, 'fruit'], with: 'student', steps: 'student', full: [['student', 'Bhenchod, mummy ne dekh li. Phone aaya hai.', "Fuck, Mum has seen it. She's calling."]], shareef: [['student', 'Mummy ne dekh li. Phone aa raha hai.', "Mum has seen it. She's calling."]] },
  { on: [...HIT, 'fruit'], with: 'student', steps: 'student', full: [['student', 'Bhosdike, exam centre ne bhi like kar diya!', 'Motherfucker, the exam centre has liked it too!']], shareef: [['student', 'Exam centre ne bhi like kar diya.', 'The exam centre has liked it too.']] },

  /* ---------- the groom tells her father about the horse ---------- */
  { on: [...HIT, 'still', 'wrongSide'], with: 'groom', steps: 'groom', sure: true, at: (r) => !r.lost, full: [['groom', 'Sasur ka phone, bhenchod! Main ghodi pe hoon!', "It's her father, fuck! I'm on the horse, okay?"]], shareef: [['groom', 'Sasur ka phone hai. Bolo main ghodi pe hoon.', "It's her father. Tell him I'm on the horse."]] },
  { on: [...HIT, 'still', 'wrongSide'], with: 'groom', steps: 'groom', at: (r) => !r.lost, both: [['groom', 'Woh pooch rahe hain ghodi horn kyun deti hai.', 'He wants to know why the horse is honking.']] },
  { on: [...HIT, 'still', 'wrongSide'], with: 'groom', steps: 'groom', at: (r) => !r.lost, full: [['groom', 'Bol diya bhosdiki ghodi ka accident ho gaya.', 'I told him the fucking horse had an accident.']], shareef: [['groom', 'Bol diya ghodi ka accident ho gaya.', 'I told him the horse had an accident.']] },
  { on: [...HIT, 'still', 'wrongSide'], with: 'groom', steps: 'groom', at: (r) => !r.lost, both: [['groom', 'Ab woh ghodi ka number maang rahe hain.', "Now he's asking for the horse's number plate."]] },
  { on: [...HIT, 'still', 'wrongSide'], with: 'groom', steps: 'groom', at: (r) => !r.lost, both: [['groom', 'Bol diya ghodi mujhe chhod ke chali gayi.', 'I told him the horse has left me.']] },

  /* ---------- the tourist looks for Ben ---------- */
  { on: TROUBLE, with: 'tourist', steps: 'tourist', sure: true, at: (r) => r.swears > 0 || r.shareef, full: [['tourist', 'Who is Ben Chod? They all shout for him.', 'I hope they find him.']], shareef: [['tourist', 'Who is Arey? They all shout for him.', 'I hope they find him.']] },
  { on: TROUBLE, with: 'tourist', steps: 'tourist', at: (r) => r.swears > 0 || r.shareef, full: [['tourist', 'Still no sign of Ben?', "I'm starting to worry about him."]], shareef: [['tourist', 'Still no sign of Arey?', "I'm starting to worry about him."]] },
  { on: TROUBLE, with: 'tourist', steps: 'tourist', at: (r) => r.swears > 0 || r.shareef, full: [['tourist', 'I shouted for Ben too. People joined in.', 'He must be very popular.']], shareef: [['tourist', 'I shouted for Arey too. People joined in.', 'He must be very popular.']] },
  { on: TROUBLE, with: 'tourist', steps: 'tourist', at: (r) => r.swears > 0 || r.shareef, full: [['tourist', 'The policeman is looking for Ben as well.', 'He was shouting the loudest.']], shareef: [['tourist', 'The policeman is looking for Arey as well.', 'He was shouting the loudest.']] },

  /* ---------- the driver's eleven years ---------- */
  { on: 'crash', steps: 'driver', at: (r) => r.crashes === 1, both: [['driver', 'Gyaarah saal mein pehla accident hai.', 'That is my first accident in eleven years.']] },
  { on: 'crash', steps: 'driver', at: (r) => r.crashes === 2, both: [['driver', 'Gyaarah saal mein doosra.', 'My second in eleven years.']] },
  { on: 'crash', steps: 'driver', at: (r) => r.crashes > 2, both: [['driver', 'Gyaarah saal ka average ab bhi achha hai.', 'Over eleven years, the average is still good.']] },
  { on: 'crash', steps: 'driver', at: (r) => r.crashes > 3, both: [['driver', 'Kal se baarahvaan saal hai. Naya khaata.', 'Year twelve starts tomorrow. With a clean page.']] },
  { on: 'nearMiss', at: (r) => r.near >= 3 && !r.hits, both: [[['passenger', 'Teen baar marte marte bache hain. Teen.', "That's three times we nearly died. Three."], ['driver', 'Aap ginte raho. Main chalata hoon.', "You do the counting. I'll do the driving."]]] },

  /* ---------- standing about ---------- */
  { on: 'still', sure: true, at: (r) => r.stood >= 30, both: [['driver', 'Aaj ke liye itna hi. Baaki kal.', "That's enough for today. The rest tomorrow."]] },
  { on: 'still', sure: true, at: (r) => r.stood >= 20, both: [['others', 'Jab yeh ruka tha, mera beta chhota tha.', 'My son was small when this man stopped.']] },
  { on: 'still', sure: true, at: (r) => r.stood >= 12, both: [['uncles', 'Isko bhi chai do. Ab yeh yahin rehta hai.', 'Give him tea as well. He lives here now.']] },

  /* ---------- the street ---------- */
  { on: 'cow', sure: true, at: (r) => r.cows === 2, both: [['driver', 'Yeh pehli wali ki behen hai.', "This is the first one's sister."]] },
  { on: 'cow', sure: true, at: (r) => r.cows === 3, both: [['driver', 'Teesri gaay. Inki meeting hai aaj.', 'The third cow. They have a meeting today.']] },
  { on: 'cow-wait', both: [[['passenger', 'Kitni der lagegi?', 'How long will this take?'], ['driver', 'Gaay se pooch lo.', 'Ask the cow.']], ['tourist', 'I think she is reading.', 'We have been here for some time.']] },
  { on: 'cow-horn', both: [['uncles', 'Gaay ko horn diya? Naya hai yeh.', 'He honked at the cow? He must be new.'], ['driver', 'Usne sun liya. Faisla nahi badla.', 'She heard me. Her decision stands.']] },
  { on: 'cow-leaves', both: [['driver', 'Ijaazat mil gayi. Chalo.', 'We have permission. Off we go.']] },
  { on: 'baraat-wait', both: [['driver', 'Bulaya nahi tha. Phir bhi aa gaye.', "We weren't invited. We came anyway."]] },
  { on: 'baraat-beat', both: [['others', 'Isko band mein rakh lo!', 'Somebody hire him for the band!']] },
  { on: 'baraat-off', both: [['others', 'Taal mein baja, bhai! Shaadi hai!', "Honk in time, brother! It's a wedding!"]] },
  { on: 'baraat-open', both: [['driver', 'Shaadi mubarak. Ab jaldi hato.', 'Congratulations. Now move, quickly.']] },
  { on: 'baraat-groom', with: 'groom', sure: true, both: [['groom', 'Yeh kaun hai? Meri ghodi pe kyun hai?', 'Who is that? And why is he on my horse?']] },
  { on: 'baraat-groom', both: [['driver', 'Ghodi mein brake nahi hoti, bhai. Soch lo.', 'A horse has no brakes, brother. Think it over.']] },
  { on: 'baraat-bolts', with: 'groom', sure: true, both: [['groom', 'Yahi ghodi mujhse bhi bhaagi thi.', 'That is the horse that ran away from me.']] },
  { on: 'baraat-bolts', both: [['driver', 'Ghodi ko pata chal gaya shaadi ka.', 'The horse has heard about marriage.']] },
  { on: 'convoy-cars', both: [['driver', 'Yeh sirf unke tiffin ki gaadi hai.', 'That car is only for his lunch.']] },
  { on: 'convoy-empty', sure: true, both: [[['passenger', 'Isme toh koi tha hi nahi.', 'But there was nobody in that one.'], ['constable', 'Isi liye itni security thi.', "That's why it had so much security."]], [['tourist', 'There was nobody in that car.', 'I looked very carefully.'], ['constable', 'Isi liye itni security thi.', "That's why it had so much security."]]] },
  { on: 'convoy-over', both: [['constable', 'Chalo chalo! Kisne roka hai?', 'Move along! Who told you to stop?']] },
  { on: 'pothole-salute', both: [['driver', 'Rehne do usko. Duty pe hai.', "Leave him alone. He's on duty."], ['tourist', 'An astronaut has saluted me.', "I'm not going to ask."]] },
  { on: 'pothole-moon', both: [[['passenger', 'Hum udd rahe hain?', 'Are we flying?'], ['driver', 'Nahi. Yeh suspension hai.', "No. That's the suspension."]], [['tourist', 'Are we flying?', 'I can see over the palace.'], ['driver', 'Nahi. Yeh suspension hai.', "No. That's the suspension."]]] },
  { on: 'scooter-past', both: [['driver', 'Woh mera student tha.', 'He used to be a pupil of mine.']] },
  { on: 'erickshaw-go', both: [['driver', 'Dekha? Aaram karne se charge hota hai.', 'See? It charges by resting.']] },
  { on: 'monkey-on', both: [[['passenger', 'Chhat pe kaun hai?', 'Who is on the roof?'], ['driver', 'Sharing auto hai.', "It's a shared auto."]], ['tourist', 'There is a tail in front of my face.', 'It is not my tail.']] },
  { on: 'monkey-fare', both: [[['driver', 'Bandar kiraya le gaya!', 'The monkey took the fare!'], ['passenger', 'Matlab maine de diya.', "So I've paid."]], ['tourist', 'I have paid the monkey. Is that right?', 'He gave me no receipt.']] },
  { on: 'monkey-snack', with: 'aunty', sure: true, at: (r) => !r.lost, full: [['aunty', 'Achaar nahi, haraami! Kela le ja!', 'Not the pickle, you bastard! Take a banana!']], shareef: [['aunty', 'Achaar nahi! Kela le ja, beta!', 'Not the pickle! Take a banana, son!']] },
  { on: 'monkey-snack', both: [[['passenger', 'Mera samosa le gaya!', 'He took my samosa!'], ['driver', 'Toll hai. Sab dete hain.', "It's the toll. Everybody pays."]], ['tourist', 'He peeled it better than I do.', 'That was my lunch.']] },
];

// The end: what the ride came to, then the fare, then the last word of whoever is getting out. One of each, the first ones that
// are true and not said lately
export const ending = [
  { part: 'sum', at: (r) => r.hits && r.cows, full: [['driver', '{hits} takkar, {cows} gaay, {swears} gaali.', 'Hits: {hits}. Cows: {cows}. Swear words: {swears}.']], shareef: [['driver', '{hits} takkar, {cows} gaay, koi gaali nahi.', 'Hits: {hits}. Cows: {cows}. Swear words: none.']] },
  { part: 'sum', at: (r) => r.hits && !r.cows, full: [['driver', '{hits} takkar, {swears} gaali, ek Pinky.', 'Hits: {hits}. Swear words: {swears}. Pinkys: one.']], shareef: [['driver', '{hits} takkar, {near} baar baal baal bache.', 'Hits: {hits}. Lucky escapes: {near}.']] },
  { part: 'sum', at: (r) => !r.hits, both: [['driver', 'Ek bhi takkar nahi. Likh ke de do.', 'Not one hit. I would like that in writing.']] },
  { part: 'sum', at: (r) => !r.hits && r.swears > 2, full: [['driver', 'Zero takkar, {swears} gaali. Theek hai.', 'No hits. Swear words: {swears}. I can live with that.']] },

  { part: 'fare', at: (r) => r.hits, full: [['driver', 'Kiraya {fare}. Gaali free thi.', '{fare} rupees. The swearing was free.']], both: [['driver', 'Kiraya {fare}. Dent aadhe aadhe.', '{fare} rupees. We split the dents.']] },
  { part: 'fare', at: (r) => r.cows, both: [['driver', 'Kiraya {fare}. Gaay ka alag se.', '{fare} rupees. The cow is extra.']] },
  { part: 'fare', at: (r) => !r.hits, both: [['driver', 'Kiraya {fare}. Shanti ka alag se.', '{fare} rupees. The peace and quiet is extra.']] },

  { part: 'fare', sure: true, at: (r) => r.bill > 0, both: [
    ['driver', 'Nuksaan {bill}, kiraya {fare}. Dhandha mast.', 'Damage: {bill}. Fare: {fare}. Business is great.'],
    ['driver', 'Kamaya {fare}. Toda {bill}. Dil khush.', 'Earned: {fare}. Broken: {bill}. Happy: very.'],
    ['driver', '{fare} kiraya, {bill} bill. Aadha aadha?', 'The fare is {fare}, the bill {bill}. Half each?'],
  ] },

  { part: 'last', with: 'aunty', at: (r) => r.hits || r.lost, full: [['aunty', 'Gaali? Main gaali nahi deti.', 'Swear words? I do not swear.']], shareef: [['aunty', 'Main gaali nahi deti. Socha zaroor tha.', 'I do not swear. I did think it.']] },
  { part: 'last', with: 'aunty', at: (r) => !r.hits && !r.lost, both: [['aunty', 'Main gaali nahi deti. Shabaash.', 'I do not swear. Well done.'], ['aunty', 'Wah beta! Meri bhanji se milega?', 'Well done, son! Want to meet my niece?']] },
  { part: 'last', with: 'office', at: (r) => r.lost, both: [['office', 'Sir? Time pe hoon. Main bhi hairaan hoon.', "Sir? I'm on time. I'm as surprised as you are."]] },
  { part: 'last', with: 'office', at: (r) => r.hits && !r.lost, both: [['office', 'Haan sir, daant theek hain. Clinic nahi raha.', 'My teeth are fine, sir. The clinic is no more.'], ['office', 'Feedback form bhejunga. Do page ka.', "I'll send you a feedback form. Two pages."]] },
  { part: 'last', with: 'office', at: (r) => !r.hits && !r.lost, both: [['office', 'Shukriya! Nahi sir, aapko nahi bola.', 'Thank you! No, sir, not you, sir.'], ['office', 'Itna achha KPI maine kabhi nahi dekha.', 'I have never seen performance like it.']] },
  { part: 'last', with: 'student', at: (r) => r.lost, both: [['student', 'Tetaalis hain. Clip hoti toh pachaas deta.', "I have 43. With a clip you'd have had fifty."]] },
  { part: 'last', with: 'student', at: (r) => r.fruit && !r.lost, both: [['student', 'Tetaalis rupaye hain. Aur yeh kela.', 'I have 43 rupees. And this banana.'], ['student', 'Medical certificate dila, kiraya le le.', "Get me a sick note and I'll pay the fare."]] },
  { part: 'last', with: 'student', at: (r) => !r.fruit && !r.lost, both: [['student', 'Tetaalis hain. Baaki likes mein le lo.', 'I have 43. Take the rest in likes.'], ['student', 'Paise kal dunga. Kaunsa kal, mat pooch.', "I'll pay tomorrow. Don't ask which tomorrow."]] },
  { part: 'last', with: 'groom', at: (r) => r.lost, both: [['groom', 'Mujhe ghar chhod do. Kiraya cousin dega.', 'Take me home. My cousin will pay the fare.']] },
  { part: 'last', with: 'groom', at: (r) => r.hits && !r.lost, full: [['groom', 'Dulhan se pehle tune le li, bhosdike!', 'You screwed me before my bride could, fucker!']], shareef: [['groom', 'Photo side se lena. Doosri side se.', 'Take my picture from the side. No, the other side.']],
    both: [['groom', 'Sasur se le lo. Bandook bhi unhi ke paas hai.', 'Ask her father. He also has the gun.'], ['groom', 'Shaadi baad mein. Pehle plaster.', 'Wedding later. Plaster cast first.']] },
  { part: 'last', with: 'groom', at: (r) => !r.hits && !r.lost, both: [['groom', 'Andar chalo. Gawaah chahiye.', 'Come inside. I need a witness.'], ['groom', 'Pehle bachche ka naam Auto rakhunga!', "I'm naming my first child Auto!"]] },
  { part: 'last', with: 'tourist', at: (r) => r.hits && !r.told, both: [['tourist', 'And is the ambulance separate?', 'I would like a quote.'], ['tourist', 'Is the palace spinning, or is it me?', "It's me."]] },
  { part: 'last', with: 'tourist', at: (r) => r.hits && r.told, full: [['tourist', 'If you find Ben, give him my best.', 'I never did meet him.']], shareef: [['tourist', 'If you find Arey, give him my best.', 'I never did meet him.']] },
  { part: 'last', with: 'tourist', at: (r) => !r.hits, both: [['tourist', 'So quiet. Is something wrong?', 'I was promised chaos.'], ['tourist', 'I understood nothing. Ten out of ten.', 'I mean it.']] },
];
