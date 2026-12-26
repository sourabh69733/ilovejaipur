// What your passengers say. This file is only the writing: lines.js picks from it, tools/3d-tiles/check-lines.mjs checks it.
// What they remember of the ride, and what they say to each other, is in memory.js and exchanges.js.
//
// A line is ['the line', 'what it means in English']. The word in [square brackets] is where a horn may land, as a joke.
// both: fine for everybody. full: with the swearing. shareef: said instead of those when the clean switch is on.
// They are all grown-ups. The tourist is at the end and never swears, as nobody has taught them yet.

// Anybody who gets in, once their own lines have run out. A third part, 'not groom', says whom a line does not suit. The aunty
// borrows only what is under both: she does not swear, she says, and her own swearing has to stay hers
export const rider = {
  start: {
    both: [
      ['Meter chalu karo. Natak baad mein.', 'Start the meter. Drama later.'],
      ['Zinda pahunchana. Baaki sab chalega.', "Get me there alive. I'm not fussy about the rest."],
      ['Brake hai na? Dikhao.', 'You do have brakes? Show me.'],
      ['Is auto ko fitness kisne di?', 'Who passed this auto as roadworthy?'],
      ['Darwaza kahan hai? ...Achha. Nahi hai.', "Where's the door? ...I see. There isn't one."],
    ],
    full: [
      ['Brake hai, bhenchod, ya dua se rukta hai?', 'Are there brakes, for fuck\'s sake, or just prayer?'],
      ['Kaunsa chutiya isko auto bolta hai?', 'Which fucker calls this an auto?'],
    ],
    shareef: [
      ['Seat belt ki jagah rassi hai. Theek hai.', "There's a rope instead of a seat belt. Fine."],
    ],
  },
  nearMiss: {
    both: [
      ['License mele mein jeeta tha kya?', 'Did you win your licence at a fair?'],
      ['Uski moochh ke baal gin liye maine.', 'I counted the hairs in his moustache.'],
      ['Brake! Beech wali! Koi bhi wali!', 'Brake! The middle one! Any one!'],
      ['Itna paas? Chumma dena tha kya?', 'That close? Were you going to kiss it?'],
      ['Paidal chalna yaad aa raha hai.', "I'm starting to miss walking."],
    ],
    full: [
      ['Bhenchod, [please] brake maar!', 'Motherfucker, please brake!'],
      ['Saamne dekh, lavde, mujhe nahi!', 'Look ahead, dickhead, not at me!'],
      ['Phat gayi, bhenchod! Abhi bhi phat rahi hai!', "I shat myself, fuck! I'm still at it!"],
    ],
    shareef: [
      ['Teri [himmat] ko salaam hai!', 'I salute your courage!'],
      ['Main theek hoon. Dil baahar reh gaya.', "I'm fine. My heart is still back there."],
    ],
  },
  bump: {
    both: [
      ['Suspension tha isme. Ab yaadein hain.', 'It had suspension once. Now it has memories.'],
      ['Yeh jhatka kiraye mein shaamil hai?', 'Is that jolt included in the fare?'],
      ['Kuch nahi hua. Bolte raho, kuch nahi hua.', 'Nothing happened. Keep saying nothing happened.'],
      ['Ek daant gira hai. Mera nahi hai.', "There's a tooth down here. It isn't mine."],
    ],
    full: [
      ['Abe lavde, thok diya na!', 'You dickhead, you hit it!'],
      ['Itna mat thok, pyaar se kar!', "Don't bang so hard! Be gentle!"],
      ['Gaand sunn ho gayi. Achha hi hua, bhosdike.', 'My arse has gone numb. Just as well, fucker.'],
    ],
    shareef: [
      ['Teri [driving] ke kya kehne!', 'What can one say about your driving!'],
      ['Thoda aur thok, abhi hosh baaki hai.', "Hit it again, I'm still conscious."],
    ],
  },
  crash: {
    both: [
      ['Do sau chhe haddi thi. Ab zyada hain.', 'I had 206 bones. Now I have more.'],
      ['Airbag? Achha. Main hi hoon.', "The airbag? Ah. That's me."],
      ['Yeh Hawa Mahal nahi hai.', 'This is not Hawa Mahal.'],
      ['Auto idhar hai. Pahiya udhar kyun hai?', "The auto's here. Why is the wheel over there?"],
    ],
    full: [
      ['Bhenchod! Bhenchod! BHENCHOD!', 'Fuck! Fuck! FUCK!'],
      ['Brake naam ki cheez hoti hai, madarchod!', "There's a thing called brakes, motherfucker!"],
      ['Lag gaye lode. Dono ke.', "Well, we're fucked. Both of us."],
      ['Yeh kaunsa shortcut tha, chutiye?', 'What kind of shortcut was that, fucker?'],
    ],
    shareef: [
      ['Tere [auto] ki aisi ki taisi!', 'A curse on your auto!'],
      ['Brake naam ki cheez hoti hai, mahashay!', "There's a thing called brakes, good sir!"],
    ],
  },
  fruit: {
    both: [
      ['Fruit chaat ban gayi. Masala bhi daal do.', "That's a fruit salad. Now add the spices."],
      ['Thele ne kya bigaada tha tera?', 'What did that cart ever do to you?'],
      ['Doctor ne roz ek fal bola tha. Ek.', 'The doctor said one fruit a day. One.'],
    ],
    full: [
      ['Santra meri gaand ke neeche hai!', "There's an orange under my arse!"],
      ['Aam ka season tha, bhosdike. Tha.', 'It was mango season, motherfucker. Was.'],
    ],
    shareef: [
      ['Santra seat pe hai. Main santre pe.', "The orange is on the seat. I'm on the orange."],
      ['Aam ka season tha. Tha.', 'It was mango season. Was.'],
    ],
  },
  wrongSide: {
    both: [
      ['GPS ro raha hai. Suno.', 'The GPS is crying. Listen.'],
      ['Truck se aankh mat milao!', "Don't stare down the truck!"],
      ['Saamne wale sab hamein dekh rahe hain.', 'Everyone ahead is looking straight at us.'],
      ['Left chalte hain yahan! Left!', 'We drive on the left here! The left!'],
    ],
    full: [
      ['Ulta chal raha hai, chutiye!', "You're going the wrong way, fucker!"],
      ['Truck aa raha hai. Bada hai, bhenchod.', "There's a truck coming. It's fucking big."],
    ],
    shareef: [
      ['Janaab, duniya us taraf ja rahi hai.', 'Sir, the world is going the other way.'],
      ['Truck aa raha hai. Bada hai. Bas bata diya.', "There's a truck coming. A big one. Just saying."],
    ],
  },
  still: {
    both: [
      ['Meter chal raha hai, auto nahi.', "The meter's moving. The auto isn't."],
      ['Auto pe kabootar baith gaya.', 'A pigeon has settled on us.'],
      ['Itni der mein toh Mahal khud aa jaata.', 'By now the palace could have come to us.', 'not groom'],
      ['Chai mangwa loon?', 'Shall I send for tea?', 'not groom'],
    ],
    full: [
      ['Kabootar ne ande de diye, lavde. Chal!', "The pigeon's laid eggs, dickhead. Go!"],
      ['Aage badh, bhosdike, jad nikal aayi!', "Move, fucker, we're growing roots!"],
    ],
    shareef: [
      ['Kabootar ne ande de diye. Ab mat hilna.', "The pigeon has laid eggs. Don't move now."],
      ['Chaliye huzoor, jad nikal aayi!', "Move, your highness, we're growing roots!"],
    ],
  },
  speeding: {
    both: [
      ['Teen pahiye hain, bhai! Sirf teen!', 'Three wheels, brother! Only three!'],
      ['Isko kisi ne bataya nahi ki yeh auto hai.', "Nobody has told this thing that it's an auto."],
      ['Purse gir gaya. Do mod pehle.', 'My purse fell out. Two bends ago.'],
      ['Mahal bhaag nahi raha! Dheere!', "The palace isn't running away! Slow down!", 'not groom'],
    ],
    full: [
      ['Gaand mein aag lagi hai kya? Dheere!', 'Is your arse on fire? Slow down!'],
      ['Gaal kaan tak pahunch gaye, bhenchod!', 'My cheeks have reached my ears, fuck!'],
      ['Dheere, madarchod! Auto hai yeh!', 'Slow down, motherfucker! This is an auto!'],
    ],
    shareef: [
      ['Peeche bhoot pada hai kya? Dheere!', 'Is a ghost chasing you? Slow down!'],
      ['Dheere! Pet pichhle mod pe reh gaya!', 'Slow down! I left my stomach at that bend!'],
    ],
  },
  cow: {
    both: [
      ['Isko pata hai road kiski hai.', 'She knows whose road this is.'],
      ['Horn mat de, bura maan jaayegi.', "Don't honk, she'll take it personally."],
      ['Woh soch rahi hai. Time do.', 'She is thinking. Give her time.'],
    ],
    full: [['Gaay ko nahi, tujhe bola, chutiye!', 'Not the cow. I meant you, fucker!']],
    shareef: [['Gaay shaant hai. Tu bhi seekh.', 'The cow is calm. Learn from her.']],
  },
  baraat: {
    both: [
      ['Do minute ruk, main bhi naach loon.', 'Two minutes, let me have a dance.', 'not groom'],
      ['Chacha road pe hi naagin ban gaye.', "Uncle's doing the snake dance, in the road."],
      ['Dulha kahan hai? Kisi ne dekha hai?', "Where's the groom? Has anybody checked?", 'not groom'],
    ],
    full: [['Shaadi iski, maa hamari chud rahi hai.', "His wedding, and we're the ones getting fucked."]],
    shareef: [['Shaadi iski, band hamara baj gaya.', "His wedding, and we're the ones who got played."]],
  },
  vip: {
    both: [
      ['Vote maangne toh paidal aaya tha.', 'He came on foot when he wanted votes.'],
      ['Itni security? Isko darr kis se hai?', 'So much security? Who is he afraid of?'],
      ['Ek neta, bees gaadi, sau gaali.', 'One politician, twenty cars, a hundred curses.'],
    ],
    full: [['Kaunsa chutiya itna zaroori hota hai?', 'What fucker is ever that important?']],
    shareef: [['Bees gaadi. Andar ek aadmi, ek samosa.', 'Twenty cars. Inside, one man and one samosa.']],
  },
  pothole: {
    both: [
      ['Gaddha purana hai. Udghatan naya hoga.', "Old pothole. There'll be a new opening ceremony."],
      ['Usme machhli thi. Maine dekhi.', 'There was a fish in there. I saw it.'],
      ['Yahan astronaut practice karte hain.', 'This is where astronauts practise.'],
    ],
    full: [['Contractor chutiya, gaddha professional.', "The contractor's a fucker. The hole's a pro."]],
    shareef: [['Road kachchi, gaddha pakka.', 'Shoddy road. First-class pothole.']],
  },
  erickshaw: {
    both: [
      ['Battery gayi ya biwi ka phone aaya?', 'Dead battery, or did his wife call?'],
      ['Beech road pe parking. Wah.', 'Parked in the middle of the road. Bravo.'],
      ['Iska aage jaane ka irada nahi hai.', 'He has no intention of going on.'],
    ],
    full: [['Beech raaste mein dhokha de gaya, lavda.', 'Let us down half way, the dickhead.']],
    shareef: [['Bhaisahab, ghar jaake so jaana.', 'Sir, please sleep at home.']],
  },
  monkey: {
    both: [
      ['Bandar ne mujhe dekha. Maine bandar ko.', 'The monkey looked at me. I looked at the monkey.'],
      ['Isse kiraya kyun nahi lete?', "Why doesn't he have to pay?"],
      ['Chashma jeb mein daalo. Aaram se.', 'Glasses in your pocket. Slowly.'],
    ],
    full: [['Bhenchod, yeh bandar vasooli pe nikla hai!', "Fuck, this monkey's out collecting debts!"]],
    shareef: [['Yeh bandar vasooli pe nikla hai.', 'This monkey is out collecting debts.']],
  },
  scooter: { // it comes at you on the wrong side
    both: [
      ['Helmet kohni pe hai. Kohni bach jaayegi.', 'His helmet is on his elbow. The elbow will live.'],
      ['Ulta aa raha hai, aur horn bhi de raha hai!', "He's on the wrong side, and he's honking at US!"],
      ['Phone kandhe mein, scooter hawa mein.', 'Phone on his shoulder, scooter in the air.'],
    ],
    full: [['Chutiye, hum sahi side pe hain! Pehli baar!', "Fucker, we're on the right side! For once!"]],
    shareef: [['Hum sahi side pe hain! Pehli baar!', "We're on the right side! For once!"]],
  },
  haggle: {
    both: [
      ['Itne mein toh auto khareed loon!', 'I could buy the auto for that!'],
      ['Meter chhutti pe hai? Kab aayega?', 'The meter is on holiday? When is it back?'],
      ['Do sau? Petrol mein kesar daalte ho kya?', 'Two hundred? Do you put saffron in the petrol?'],
      ['Pachaas! Jaun? Sach mein jaun?', "Fifty! I'll walk away! I really will!"],
    ],
    full: [['Do sau? Maathe pe chutiya likha hai?', "Two hundred? Does my forehead say 'fucker'?"]],
    shareef: [['Do sau? Maathe pe tourist likha hai?', "Two hundred? Does my forehead say 'tourist'?"]],
  },
  quit: {
    both: [
      ['Utaro mujhe, paidal theek hoon!', "Let me out, I'm fine on foot!"],
      ['Kiraya rakh. Jaan mujhe de.', "Keep the fare. I'll keep my life."],
      ['Bas! Isse achha bus pe latak jaun.', "Enough! I'd rather hang off a bus."],
    ],
    full: [
      ['Rok, madarchod! Yahin utaar!', 'Stop, motherfucker! Let me out here!'],
      ['Apna auto apni gaand mein rakh!', 'Shove your auto up your arse!'],
    ],
    shareef: [['Rok do. Mujhe thoda aur jeena hai.', "Stop. I'd like to live a bit longer."]],
  },
  arriveGood: {
    both: [
      ['Pahunch gaye. Dono kidney ke saath.', 'We made it. With both kidneys.'],
      ['Kuch toota nahi. Shak ho raha hai.', "Nothing broke. I'm suspicious."],
      ['Paanch star. Ek horn ke liye extra.', 'Five stars. One extra for the horn.'],
      ['Yeh lo tip. Naya horn mat lena.', "Here's a tip. Don't buy a louder horn.", 'not student'],
    ],
    full: [
      ['Gaand salamat, dil khush. Rakh tip.', 'Arse intact, heart happy. Keep the tip.', 'not student'],
      ['Kya chalata hai, bhosdike! Dil le gaya!', "You drive like a dream, fucker! I'm in love!"],
    ],
    shareef: [
      ['Haddi salamat, dil khush. Rakh tip.', 'Bones intact, heart happy. Keep the tip.', 'not student'],
      ['Aaj [auto] mein maza aa gaya!', 'That was fun, in the auto, today!'],
    ],
  },
  arriveBad: {
    both: [
      ['Pahunch gaye. Kaise, mat poochho.', "We arrived. Don't ask how."],
      ['Ek star. Woh bhi horn ke liye.', "One star. And that's for the horn."],
      ['Zameen! Pyaari zameen!', 'Ground! Sweet, lovely ground!'],
      ['Kiraya ab doctor ko jaayega.', 'Your fare is going to my doctor now.'],
    ],
    full: [
      ['Auto tera, gaand meri, nuksaan mera.', 'Your auto, my arse, my loss.'],
      ['Paise? Sharm bech di kya, bhosdike?', 'Money? Have you sold your shame, motherfucker?'],
    ],
    shareef: [
      ['Auto tera, kamar meri, nuksaan mera.', 'Your auto, my back, my loss.'],
      ['Paise? Himmat toh dekho iski!', 'You want money? The nerve!'],
    ],
  },
};

// An aunty with a jar of her granny's pickle. She does not swear, she says. What is here is mild for her: how it gets worse in
// the course of a ride is in memory.js
export const aunty = {
  start: {
    both: [
      ['Achaar hai saath mein. Dheere chalana.', "I'm carrying pickle. Drive gently."],
      ['Shaadi hui? Chala, dekh ke rishta bataungi.', "Married? Drive. I'll judge, then find a match."],
      ['Seedha chalana. Main dekh rahi hoon.', "Drive straight. I'm watching you."],
    ],
    full: [['Seat geeli kyun hai? Mat bata, kamine.', "Why is the seat wet? Don't tell me, you rascal."]],
    shareef: [['Seat geeli kyun hai? Mat bata, beta.', "Why is the seat wet? Don't tell me, son."]],
  },
  nearMiss: {
    both: [
      ['Beta, itne paas toh mere pati nahi aate!', "Son, even my husband doesn't come that close!"],
      ['Achaar hil gaya. Abhi kuch nahi keh rahi.', "The pickle moved. I'm saying nothing. Yet."],
    ],
    full: [
      ['Haraami, BP ki goli ghar pe hai!', 'My blood pressure pills are at home, you bastard!'],
      ['Kutte ke pille! ...Tujhe nahi, truck ko.', 'Son of a dog! ...Not you, the truck.'],
    ],
    shareef: [
      ['Nalayak, BP ki goli ghar pe hai!', 'My blood pressure pills are at home, you pest!'],
      ['Teri [mummy] ko phone lagaun?', 'Shall I ring your mother?'],
    ],
  },
  bump: {
    both: [
      ['Beta, yeh auto hai ya washing machine?', 'Son, is this an auto or a washing machine?'],
      ['Kamar gayi. Achaar theek hai.', 'My back is gone. The pickle is fine.'],
      ['Kisne sikhaya tujhe? Naam bata uska.', 'Who taught you to drive? Give me his name.'],
    ],
    full: [['Kamar hai meri, saale, speed breaker nahi!', "That's my back, you sod, not a speed bump!"]],
    shareef: [['Ek thappad mein seedha chalega tu.', "One slap and you'll drive straight."]],
  },
  crash: {
    both: [
      ['Teri mummy ka number de. Abhi ke abhi.', "Give me your mother's number. Right now."],
      ['Pehle achaar dekh. Phir mujhe.', 'Check the pickle first. Then me.'],
      ['Achaar bach gaya. Ab tu apni soch.', 'The pickle survived. Now worry about yourself.'],
    ],
    full: [
      ['Kamine, yeh mujhse badla le raha hai kya?', 'You rascal, is this revenge on me for something?'],
      ['Haraami! Nani ke haath ka achaar tha!', "You bastard! That was my granny's own pickle!"],
    ],
    shareef: [
      ['Nalayak! Nani ke haath ka achaar tha!', "You pest! That was my granny's own pickle!"],
      ['Maine kya bigaada tha tera, beta?', 'What did I ever do to you, son?'],
    ],
  },
  fruit: {
    both: [
      ['Kachche aam utha le! Achaar banega!', "Grab the raw mangoes! I'll pickle them!"],
      ['Dhaniya bhi gira de, free mein chahiye.', 'Knock over the coriander too, I want it free.'],
      ['Tamatar daba ke dekha? Pake hue the.', 'Did you feel those tomatoes? They were ripe.'],
      ['Isse pooch, kal kitne baje aata hai.', 'Ask him what time he is here tomorrow.'],
    ],
    full: [['Tamatar assi rupaye kilo hai, saale!', 'Tomatoes are eighty rupees a kilo, you sod!']],
    shareef: [['Tamatar assi rupaye kilo hai, nalayak!', 'Tomatoes are eighty rupees a kilo, you pest!']],
  },
  wrongSide: {
    both: [
      ['Beta, sab ulte aa rahe hain ya hum?', 'Son, are they all going the wrong way, or us?'],
      ['Tere pitaji bhi ulte chalte the kya?', 'Did your father drive the wrong way too?'],
      ['Main aankhein band kar rahi hoon. Bata dena.', "I'm closing my eyes. Tell me when it's over."],
    ],
    full: [['Ulta chalega, kamine, toh kiraya bhi tu dega!', 'Wrong way, you rascal? Then you pay the fare!']],
    shareef: [['Ulta chalega toh kiraya bhi tu dega!', 'Drive the wrong way and you pay the fare!']],
  },
  still: {
    both: [
      ['Chal bhi! Achaar pak gaya itni der mein!', 'Move! My pickle has matured by now!'],
      ['Ruk gaya? Chal, rishte ki baat karte hain.', "Stopped? Good. Let's discuss your marriage."],
      ['Itni der mein sweater bun jaata.', 'I could have knitted a sweater by now.'],
    ],
    full: [['Ande de raha hai kya, kamine?', 'Are you laying eggs, you rascal?']],
    shareef: [['Khada kyun hai, beta? Ande dega?', 'Why have we stopped, son? Are you laying eggs?']],
  },
  speeding: {
    both: [
      ['Itni jaldi toh bahu bhi nahi bhaagi thi!', "Even my daughter-in-law didn't leave this fast!"],
      ['Dheere! Achaar ko chakkar aa rahe hain!', 'Slowly! The pickle is feeling dizzy!'],
      ['Baal kaale the jab baithi thi.', 'My hair was black when I got in.'],
    ],
    full: [['Haraami, dheere! Dentures ek hi hain!', 'Slowly, you bastard! I only have one set of teeth!']],
    shareef: [['Dheere! Dentures ek hi hain!', 'Slowly! I only have one set of teeth!']],
  },
  cow: { both: [['Gaay ko kuch mat bolna. Tu hat.', 'Not one word to the cow. You move.']] },
  baraat: { both: [['Ruk! Khaane mein kya hai, pooch ke aati hoon.', "Stop! I'll just go and ask what's on the menu."]] },
  vip: { both: [['Mantri ji ko bolo, achaar kharab ho raha hai.', 'Tell the minister my pickle is going off.']] },
  pothole: { both: [['Gaddha tha? Kamar ko laga kuan tha.', 'A pothole? My back says it was a well.']] },
  erickshaw: { both: [['Isse tez toh main ghutno pe chal loon.', "I'd be faster on my bad knees."]] },
  monkey: { both: [['Achaar chhupao. Bandar jaante hain.', 'Hide the pickle. Monkeys know.']] },
  scooter: { both: [['Iski mummy ko pata hai yeh aise chalata hai?', 'Does his mother know he drives like this?']] },
  haggle: {
    both: [
      ['Do sau? Itne mein toh dulha mil jaata hai.', 'Two hundred? I could get a groom for that.'],
      ['Pachaas. Aur achaar chakha dungi.', 'Fifty. And a taste of the pickle.'],
    ],
    full: [['Do sau? Muh dhoke aa, haramkhor!', 'Two hundred? Go wash your face, you crook!']],
    shareef: [['Do sau? Mahal dekhna hai, khareedna nahi!', "Two hundred? I'm seeing the palace, not buying it!"]],
  },
  quit: {
    both: [['Utaar mujhe! Aur tera rishta cancel!', 'Let me out! And your marriage match is off!']],
    full: [['Bhaad mein ja, kamine! Achaar de mera!', 'Go to hell, rascal! And give me my pickle!']],
    shareef: [['Achaar de mera! Paidal jaungi!', "Give me my pickle! I'm walking!"]],
  },
  arriveGood: {
    both: [
      ['Wah beta! Meri bhanji se milega?', 'Well done, son! Want to meet my niece?'],
      ['Achaar bhi khush, main bhi khush.', 'The pickle is happy, and so am I.'],
      ['Itna seedha ladka! Biodata bhej dena.', 'Such a nice straight boy! Send me your CV.'],
    ],
    full: [['Itna achha chalata hai, saale? Shaadi kar le!', 'You drive this well, you sod? Get married!']],
    shareef: [['Itna achha chalata hai? Shaadi kar le!', 'You drive this well? Then get married!']],
  },
  arriveBad: {
    both: [
      ['Zinda hoon. Isme tera koi haath nahi.', "I'm alive. No thanks to you."],
      ['Paise? Pehle teri mummy se baat hogi.', "Money? First I'm talking to your mother."],
      ['Mohalle mein sabko tera naam bataungi.', "I'll tell the whole neighbourhood your name."],
    ],
    full: [['Kiraya? Ghanta! Achaar ke paise de!', 'Fare, my arse! Pay for my pickle!']],
    shareef: [['Kiraya? Pehle achaar ke paise de!', 'The fare? First pay for my pickle!']],
  },
};

// An office man, late, on the phone with his boss, who thinks he is at the dentist. The dentist gets worse in memory.js
export const office = {
  start: {
    both: [
      ['Boss ko bola hai dentist ke paas hoon.', "I told my boss I'm at the dentist."],
      ['Nau baje meeting thi. Ab saade das hain.', "My meeting was at nine. It's half past ten."],
    ],
    full: [['Chal bhai, warna boss gaand maar lega.', 'Drive, or my boss will have my arse.']],
    shareef: [['Jaldi chal, appraisal khatre mein hai.', 'Hurry, my pay rise is in danger.']],
  },
  nearMiss: {
    both: [
      ['Sir, main mute pe hoon! MAIN MUTE PE HOON!', "Sir, I'm on mute! I'M ON MUTE!"],
      ['Dheere! EMI baaki hai, marna mana hai!', "Slow! My loan isn't paid, I'm not allowed to die!"],
    ],
    full: [
      ['Abe lavde! Nahi sir, network ka naam hai.', "Dickhead! No, sir, that's the network's name."],
      ['Gaand phat gayi! Haan sir, PPT ready hai.', 'I nearly shat myself! Yes, sir, slides are ready.'],
      ['Kaleja muh mein, bhenchod. Haan sir, bolo.', 'My heart is in my mouth, fuck. Yes, sir, go on.'],
    ],
    shareef: [
      ['Nalayak! Nahi sir, khud ko bol raha tha.', 'Idiot! No, sir, I was talking to myself.'],
      ['Jaan nikal gayi! Haan sir, PPT ready hai.', 'I nearly died! Yes, sir, slides are ready.'],
    ],
  },
  bump: {
    both: [
      ['Bag mein tiffin tha. Ab bag tiffin mein hai.', 'My lunch was in my bag. Now my bag is in my lunch.'],
      ['Laptop theek hai. Main? Pata nahi.', "The laptop's fine. Me? No idea."],
    ],
    full: [['Kya chutiyapa hai! Nahi sir, aapka plan nahi.', 'What bullshit! No, sir, not your plan.']],
    shareef: [['Kya bakwaas hai! Nahi sir, aapka plan nahi.', 'What rubbish! No, sir, not your plan.']],
  },
  crash: {
    both: [
      ['Sick leave pakki! Thank you, bhai!', "That's my sick leave sorted! Thanks, brother!"],
      ['Tere khilaf ticket raise karunga.', "I'm raising a support ticket against you."],
    ],
    full: [
      ['Sir, main thoda chud gaya hoon. Kal baat?', "Sir, I'm a bit fucked. Can we talk tomorrow?"],
      ['Bhosdike, laptop company ka hai!', "That's the company's laptop, motherfucker!"],
    ],
    shareef: [
      ['Sir, main thoda [gir] gaya hoon. Kal baat?', "Sir, I've had a small fall. Talk tomorrow?"],
      ['Arey, laptop company ka hai!', "Hey, that's the company's laptop!"],
    ],
  },
  fruit: {
    both: [
      ['Expense mein daal dunga. Client ke kele.', "I'll expense it. Bananas for the client."],
      ['Team lunch ho gaya. Sabko bula lo.', "That's the team lunch. Call everybody."],
    ],
    full: [['Nahi sir, mera kela nahi. Thele ka!', "No, sir, not my banana. The cart's!"]],
    shareef: [['Sir, main fruit break pe hoon.', "Sir, I'm on a fruit break."]],
  },
  wrongSide: {
    both: [['Career ke baad ab auto bhi ulti disha mein.', 'First my career, now the auto. Wrong direction.']],
    full: [['Will HR ke paas hai. Chala, bhosdike.', 'HR has my will. Drive on, motherfucker.']],
    shareef: [['Will HR ke paas hai. Chalao.', 'HR has my will. Drive on.']],
  },
  still: {
    both: [
      ['Khade rehne ke paise sirf mujhe milte hain.', "I'm the only one who gets paid to stand around."],
      ['Itna slow toh sirf hamara HR hai.', 'Only our HR is this slow.'],
    ],
    full: [['Meeting mein bhi yahi hota hai, bhenchod.', "It's the same in our fucking meetings."]],
    shareef: [['Meeting mein bhi bilkul yahi hota hai.', "It's exactly the same in our meetings."]],
  },
  speeding: {
    both: [['Itni tez toh deadline bhi nahi aati!', "Even deadlines don't come at me this fast!"]],
    full: [['Bhenchod, office jaana hai, upar nahi!', "I'm going to the office, fucker, not to heaven!"]],
    shareef: [['Office jaana hai bhai, upar nahi!', "I'm going to the office, brother, not to heaven!"]],
  },
  cow: { both: [['Sir, woh gaay nahi, doosra patient hai.', "That's not a cow, sir, it's another patient."]] },
  baraat: { both: [['Nahi sir, dentist ke yahan shaadi hai.', "No, sir, there's a wedding at the dentist's."]] },
  vip: { both: [['Inki sadak khaali, hamari jeb khaali.', 'An empty road for him, empty pockets for us.']] },
  pothole: { both: [['Mera road tax yahin gira tha. Mil gaya.', 'So this is where my road tax fell.']] },
  erickshaw: { both: [['Office ka computer bhi aise hi rukta hai.', 'My office computer stops just like that.']] },
  monkey: { both: [['Sir, bandar nahi. Dentist ka assistant hai.', "Not a monkey, sir. He's the dentist's assistant."]] },
  scooter: { both: [['Yeh pakka hamare sales team ka hai.', 'He has to be from our sales team.']] },
  haggle: { both: [
    ['Do sau? Itna toh increment nahi mila!', 'Two hundred? My pay rise was less than that!'],
    ['GST bill dega? Tab theek hai.', 'Can I have a tax invoice? Then fine.'],
  ] },
  quit: {
    both: [['Main resign karta hoon. Is auto se.', 'I resign. From this auto.']],
    full: [['Bhaad mein jaaye meeting! Utaar, bhosdike!', 'To hell with the meeting! Let me out, motherfucker!']],
    shareef: [['Notice period nahi dunga. Abhi utaar!', "I'm not serving notice. Let me out now!"]],
  },
  arriveGood: {
    both: [
      ['Time pe pahunch gaya? Boss shak karega.', 'On time? My boss will get suspicious.'],
      ['Itna achha KPI maine kabhi nahi dekha.', 'I have never seen performance like it.'],
    ],
    full: [['Maza aa gaya bhenchod! Nahi sir, drill se.', 'That was fucking great! No, sir, the drill.']],
    shareef: [['Kya chalaya! Mera manager ban ja.', 'What driving! Come and be my manager.']],
  },
  arriveBad: {
    both: [
      ['Ab sach mein dentist chahiye.', 'Now I really do need a dentist.'],
      ['Feedback form bhejunga. Do page ka.', "I'll send you a feedback form. Two pages."],
    ],
    full: [['Meeting bhi chud gayi, main bhi.', 'The meeting got fucked, and so did I.']],
    shareef: [['Meeting gayi, kamar gayi, main bhi gaya.', "Meeting gone, back gone, and I'm gone too."]],
  },
};

// A student of 23, in the last year of college for the third time, with 43 rupees
export const student = {
  start: {
    both: [
      ['UPI mein tetaalis rupaye hain. Chal, bhai.', 'I have 43 rupees in my account. Drive, bro.'],
      ['Exam hai. Syllabus raaste mein padhunga.', "I've an exam. I'll read the syllabus on the way."],
    ],
    full: [['Exam hai, aur aata ghanta kuch nahi.', "I've got an exam and I know fuck all."]],
    shareef: [['Exam hai, aur aata kuch bhi nahi.', "I've got an exam and I know nothing at all."]],
  },
  nearMiss: {
    both: [
      ['Phir se kar! Record nahi hua!', "Do it again! I wasn't recording!"],
      ['Zindagi flashback mein dikhi. Boring thi.', 'My life flashed before my eyes. It was boring.'],
    ],
    full: [
      ['Gaand phat ke flower ho gayi, bhai!', 'My arse just burst into flower, bro!'],
      ['Lode lag jaate abhi, bhenchod!', 'Fuck, we were nearly finished!'],
    ],
    shareef: [
      ['Mera dil footpath pe gir gaya, bhai!', 'My heart just fell out on the pavement, bro!'],
      ['Itni close toh meri attendance bhi nahi thi!', "Even my attendance wasn't that close!"],
    ],
  },
  bump: {
    both: [
      ['Haddi noodles ki hai, tootegi nahi.', "My bones are made of noodles. They won't break."],
      ['Reel ke liye achha tha. Ek aur?', 'That was good for the clip. One more?'],
    ],
    full: [['Abe chutiye, phone gir jaata!', 'You fucker, I nearly dropped my phone!']],
    shareef: [['Phone gira! Mujhe chhodo, phone dekho!', 'My phone fell! Never mind me, check the phone!']],
  },
  crash: {
    both: [
      ['Exam se bach gaya! Best driver ever!', "I'll miss the exam! Best driver ever!"],
      ['Zoom karke dekha. Galti teri hai.', "I zoomed in. It's your fault."],
    ],
    full: [
      ['Physics mein fail tha, bhosdike. Ab samjha.', 'I failed physics, motherfucker. Now I get it.'],
      ['Auto toh chud gaya, bhai. Story daal doon?', "The auto's fucked, bro. Can I post it?"],
    ],
    shareef: [
      ['Physics mein fail tha. Aaj samajh aayi.', 'I failed physics. Today I understood it.'],
      ['Auto ki lanka lag gayi, bhai!', "The auto's gone up in flames, bro!"],
    ],
  },
  fruit: {
    both: [
      ['Ek kela utha! Subah se bhookha hoon!', "Grab me a banana! I haven't eaten all day!"],
      ['Tetaalis rupaye mein kitne kele aayenge?', 'How many bananas do I get for 43 rupees?'],
    ],
    full: [['Kela gir gaya. Breakup ke baad mera bhi.', "The banana's down. Mine too, since the break-up."]],
    shareef: [['Hostel mein itne fal kabhi nahi dekhe.', 'I never saw this much fruit in the hostel.']],
  },
  wrongSide: {
    both: [['Relax. Meri life bhi wrong side pe hai.', "Relax. My whole life's on the wrong side."]],
    full: [['Abe lode, saamne truck hai!', "There's a truck ahead, dickhead!"]],
    shareef: [['Bhai, saamne truck hai! Bada wala!', 'Bro, truck ahead! The big kind!']],
  },
  still: {
    both: [
      ['Ruka kyun? Buffering ho raha hai?', 'Why have we stopped? Buffering?'],
      ['Isse tez toh hostel ka WiFi hai.', 'Even the hostel WiFi is faster than this.'],
    ],
    full: [['Chal na, jhaatu! Exam chhoot jaayega!', "Move, you useless pube! I'll miss my exam!"]],
    shareef: [['Chal na! Exam nahi, canteen band hogi!', "Move! Not the exam, the canteen's closing!"]],
  },
  speeding: {
    both: [['Aur tez! Ex ka ghar aane wala hai!', "Faster! We're about to pass my ex's house!"]],
    full: [['Udaa de, bhenchod! Udaa de!', 'Fly, motherfucker! Fly!']],
    shareef: [['Udaa de! Assignment peeche aa raha hai!', 'Fly! My assignment is catching up!']],
  },
  cow: { both: [['Viva mein yeh wala confidence chahiye.', "I need this cow's confidence in my orals."]] },
  baraat: { both: [['Muft ka khaana! Shirt theek hai meri?', 'Free food! Is my shirt okay?']] },
  vip: { both: [['Isne bhi exam nahi diya hoga.', 'I bet he never sat an exam either.']] },
  pothole: { both: [['Meri percentage bhi yahin giri thi.', 'My marks fell into this one too.']] },
  erickshaw: { both: [['Low battery. Same, bhai. Same.', 'Low battery. Same, bro. Same.']] },
  monkey: { both: [['Phone le le. Assignment usi mein hai.', 'Take the phone. My assignment is on it.']] },
  scooter: { both: [['Yeh mera roommate hai. Rent dena hai iska.', "That's my flatmate. Hide me, I owe him rent."]] },
  haggle: {
    both: [['Tetaalis rupaye. Aur ek chewing gum.', '43 rupees. And one chewing gum.']],
    full: [['Do sau? Kidney bech doon, bhosdike?', 'Two hundred? Shall I sell a kidney, fucker?']],
    shareef: [['Do sau? Ek kidney chalegi?', 'Two hundred? Will you take a kidney?']],
  },
  quit: { both: [['Bas, bhai. Isse safe toh exam tha.', 'Enough, bro. The exam was safer than this.']] },
  arriveGood: {
    both: [
      ['Tu legend hai, bhai. Paise udhaar rahe.', "You're a legend, bro. I'll owe you the money."],
      ['Time pe pahuncha. Zindagi mein pehli baar.', 'On time. For the first time in my life.'],
      ['Paise kal dunga. Kaunsa kal, mat pooch.', "I'll pay tomorrow. Don't ask which tomorrow."],
    ],
    full: [['Bhenchod, kya chalata hai! Shaadi kar mujhse!', 'Fuck, you can drive! Marry me!']],
    shareef: [['Kya chalata hai! Mera exam bhi de de!', 'What driving! Sit my exam for me too!']],
  },
  arriveBad: {
    both: [['Medical certificate dila, kiraya le le.', "Get me a sick note and I'll pay the fare."]],
    full: [['Tetaalis rupaye wapas de, bhosdike!', 'Give me back my 43 rupees, motherfucker!']],
    shareef: [['Main zinda hoon. Assignment bhi. Dukh hai.', "I'm alive. So is the assignment. Sad."]],
  },
};

// A groom, late for his own wedding, in a rented suit and with second thoughts
export const groom = {
  start: {
    both: [
      ['Jaldi, bhai! Shaadi hai. Meri!', "Hurry, brother! There's a wedding. Mine!"],
      ['Ghodi bhaag gayi. Ab tu hi ghodi hai.', "The wedding horse ran off. You're the horse now."],
    ],
    full: [['Chal bhosdike, sasur ke paas bandook hai!', 'Drive, fucker! My father-in-law owns a gun!']],
    shareef: [['Chal bhai, sasur ke paas bandook hai!', 'Drive, brother! My father-in-law owns a gun!']],
  },
  nearMiss: {
    both: [
      ['Abhi toh shaadi bhi nahi hui, marun kaise?', "I can't die yet, I'm not even married!"],
      ['Sehra aage tha, kuch dikha nahi. Shukar hai.', 'My veil was in the way. I saw nothing. Good.'],
    ],
    full: [
      ['Bhenchod, suhaagraat hospital mein manegi?', 'Fuck! Is my wedding night going to be in hospital?'],
      ['Dulha hoon madarchod, crash test nahi!', "I'm a groom, motherfucker, not a crash test!"],
      ['Kaleja sehre mein atka hai, bhenchod!', 'My heart is stuck in my veil, fuck!'],
    ],
    shareef: [
      ['Dulha hoon, bhai, crash test nahi!', "I'm a groom, brother, not a crash test!"],
      ['Honeymoon hospital mein manega kya?', 'Is my honeymoon going to be in hospital?'],
    ],
  },
  bump: {
    both: [
      ['Sherwani kiraye ki hai! Deposit gaya!', 'This suit is rented! There goes my deposit!'],
      ['Anguthi gir gayi! ...Achha, nigal li thi.', 'I dropped the ring! ...Oh, I swallowed it.'],
    ],
    full: [['Chutiye, dulhe ko dulhan se pehle mat hila!', "Don't rock the groom before the bride does!"]],
    shareef: [['Dheere! Mehendi abhi geeli hai!', 'Gently! My henna is still wet!']],
  },
  crash: {
    both: [
      ['Yeh ishaara hai? Shaadi na karun?', 'Is this a sign? Should I not get married?'],
      ['Dulha ready hai. Thoda tuta hua.', 'The groom is ready. Slightly broken.'],
    ],
    full: [
      ['Suhaagraat gayi maa chudane!', 'Well, there goes the fucking wedding night!'],
      ['Bhenchod, shaadi se pehle hi barbaad!', "Fuck! Ruined, and I'm not even married yet!"],
    ],
    shareef: [
      ['Shaadi se pehle hi barbaad kar diya!', "You've ruined me before marriage could!"],
      ['Album mein yeh photo mat daalna!', "Don't put this one in the wedding album!"],
    ],
  },
  fruit: {
    both: [
      ['Sasur ko bolunga shagun ke fal hain.', "I'll tell her father it's a gift of fruit."],
      ['Angoor phenk! Varmala toot gayi hai!', 'Throw me the grapes! My garland is torn!'],
    ],
    full: [['Kela sambhaal ke! Raat ko kaam hai!', "Careful with the banana! It's needed tonight!"]],
    shareef: [['Sherwani pe papita! Ab design lagta hai.', 'Papaya on my suit! It looks like a design now.']],
  },
  wrongSide: {
    both: [['Mandap udhar hai! Bacha raha hai kya mujhe?', "The wedding's that way! Are you saving me?"]],
    full: [['Ulta kahan, bhosdike? Dulhan udhar hai!', "Wrong way, fucker! The bride's over there!"]],
    shareef: [['Ulta kahan? Dulhan udhar hai!', "Wrong way! The bride's over there!"]],
  },
  still: {
    both: [
      ['Ruk mat! Doosra dulha dhoondh lenge!', "Don't stop! They'll find another groom!"],
      ['Band wala ghante ke hisaab se leta hai!', 'The band charges by the hour!'],
      ['Khaana thanda, sasur garam ho raha hai.', "The food's getting cold. Her father's getting hot."],
    ],
    full: [['Abhi se mat ruk, bhosdike! Raat baaki hai!', "Don't stop now, fucker! The night's still ahead!"]],
    shareef: [['Ruk gaya? Bhaagne ka mauka hai kya?', 'We stopped? Is this my chance to run?']],
  },
  speeding: {
    both: [
      ['Itni jaldi? Shaadi ka soch toh lene de!', 'So fast? Let me at least think it over!'],
      ['Dheere! Unko zinda dulha chahiye!', 'Slow down! They want the groom alive!'],
    ],
    full: [['Dheere! Jaldi khatam karna mera kaam hai!', 'Slow down! Finishing too fast is my job!']],
    shareef: [['Sehra udd gaya! Dulha kaun hai ab?', "My veil flew off! So who's the groom now?"]],
  },
  cow: { both: [['Yeh bhi sasural se hai? Hil nahi rahi.', "Is she from the bride's side? She won't budge."]] },
  baraat: {
    both: [
      ['Yeh MERI baraat hai! Mere bina naach rahe!', "That's MY wedding party! Dancing without me!"],
      ['Ghodi pe kaun hai? Main toh yahan hoon.', "Who's on the horse? I'm over here."],
    ],
    full: [['Meri baraat, aur main auto mein, bhenchod!', "My own wedding party, and I'm in a fucking auto!"]],
  },
  vip: { both: [['Aaj VIP main hoon! Sehra nahi dikhta?', "Today I'm the VIP! Can't they see the veil?"]] },
  pothole: { both: [['Pehle pyaar mein gira, ab gaddhe mein.', 'First I fell in love, now in a pothole.']] },
  erickshaw: { both: [['Yeh bhi shaadi se darr gaya lagta hai.', 'Looks like he got scared of marriage too.']] },
  monkey: { both: [['Sehra mat chhoona! Kiraye ka hai!', "Don't touch the veil! It's rented!"]] },
  scooter: { both: [['Mere saale hain. Teeno. Ek scooter pe.', 'Those are her brothers. All three. On one scooter.']] },
  haggle: { both: [
    ['Jo maange le le! Sasur dega, main nahi.', "Name your price! Her father's paying, not me."],
    ['Gyaarah rupaye. Shagun samajh le.', 'Eleven rupees. Call it a wedding gift.'],
  ] },
  quit: {
    both: [['Bas! Baraat paidal le jaunga!', "Enough! I'll walk to my own wedding!"]],
    full: [['Rok, bhenchod! Mujhe kunwara nahi marna!', "Stop, fuck! I'm not dying a virgin!"]],
    shareef: [['Rok, bhai! Mujhe kunwara nahi marna!', 'Stop, brother! I refuse to die a bachelor!']],
  },
  arriveGood: {
    both: [
      ['Time pe aa gaya. Ab koi bahana nahi.', "On time. Now I've got no excuse."],
      ['Pehle bachche ka naam Auto rakhunga!', "I'm naming my first child Auto!"],
    ],
    full: [['Bhenchod, pahunch gaya! Matlab shaadi pakki?', "Fuck, I'm here! So it's really happening?"]],
    shareef: [['Tu bhi aa! Paneer khatam hone se pehle!', 'Come in too! Before the paneer runs out!']],
  },
  arriveBad: {
    both: [
      ['Dulhan pehchaanegi nahi. Achha hi hai.', "The bride won't recognise me. Maybe that's good."],
      ['Shaadi baad mein. Pehle plaster.', 'Wedding later. Plaster cast first.'],
    ],
    full: [['Dulhan se pehle tune le li, bhosdike!', 'You screwed me before my bride could, fucker!']],
    shareef: [['Photo side se lena. Doosri side se.', 'Take my picture from the side. No, the other side.']],
  },
};

// A tourist, polite, delighted and lost. Under the line stands what they really think
export const tourist = {
  start: { both: [
    ['Namaste! Are you my airport pickup?', 'The airport was yesterday.'],
    ['My guidebook says autos are peaceful.', 'The guidebook is from 1974.'],
    ['Is there a seat belt? No? Lovely.', 'I have made a mistake.'],
    ['I told my mum that India is very calm.', 'I lied to my mum.'],
  ] },
  nearMiss: { both: [
    ['Oh! He waved! With one finger!', "He wasn't waving."],
    ['Bhaiya, chalo! No! The opposite of chalo!', 'What is the word for stop?'],
    ['Is that how buses say hello?', 'I could read its number plate with my nose.'],
    ['Does the horn also do the braking?', 'I have a theory, and I hate it.'],
    ['Was that on purpose?', "Please say it wasn't."],
    ['I just saw my childhood. Nice garden.', 'My life flashed before my eyes.'],
  ] },
  bump: { both: [
    ['Did we park?', 'We did not park.'],
    ['Was that a speed bump with a number plate?', 'That was a vehicle.'],
    ['Oh, a massage! Is it included?', 'Please stop the massage.'],
    ['My spine says namaste.', 'Ouch.'],
  ] },
  crash: { both: [
    ['Is this Hawa Mahal?', 'This is not Hawa Mahal.'],
    ['He is drawing around the auto with chalk.', 'I have seen this in films.'],
    ['Nobody looks worried. Should I be?', 'I am worried.'],
    ['Do we swap sweets now, or phone numbers?', "I don't know the custom."],
    ['My travel insurance has questions.', 'So do I.'],
  ] },
  fruit: { both: [
    ['Oh, breakfast is thrown? How fresh!', 'There is papaya in my ear.'],
    ['One banana, please. Not the whole cart!', 'The whole cart has arrived.'],
    ['Is it a fruit festival?', 'It is now.'],
    ['Do we pay, or do we applaud?', 'Some people are applauding.'],
  ] },
  wrongSide: { both: [
    ['Everyone is coming to meet us! So friendly!', 'We are on the wrong side.'],
    ['Why is that truck getting bigger?', 'The other side. Please. The other side.'],
    ['I thought you drove on the left here?', 'So did the truck.'],
    ['Is this the express lane?', "It is other people's lane."],
  ] },
  still: { both: [
    ['Is this the meditation part?', 'I have never been so calm, or so lost.'],
    ['Are we there? I see no palace.', 'We have simply stopped.'],
    ['Take your time. I have found my pulse.', "Let's never move again."],
    ['Is it asleep? Should I push?', 'I have good shoes on.'],
  ] },
  speeding: { both: [
    ['Goodbye, hat! He lives here now.', 'The hat is gone.'],
    ['Is it meant to lean like this?', 'One of the wheels is in the air.'],
    ['Lovely sights! All of them stripes!', 'Too fast!'],
    ['Are we being chased?', 'Nobody is chasing us.'],
  ] },
  cow: { both: [
    ['Is the cow a policeman?', 'She is in charge of the traffic.'],
    ['Should we ask her nicely?', 'I asked. She said no.'],
  ] },
  baraat: { both: [
    ['All this for me? You should not have!', 'It is not for me.'],
    ['A man on a horse gave me a laddu.', "I think I'm family now."],
  ] },
  vip: { both: [
    ['Is it the king?', "It's a man from the roads department."],
    ['Why does he need twenty cars?', 'Nobody could tell me.'],
  ] },
  pothole: { both: [
    ['Is that the famous stepwell?', "That's a pothole."],
    ['Are we allowed to swim in it?', 'Somebody already was.'],
  ] },
  erickshaw: { both: [
    ['Is he broken, or thinking?', 'Nobody knows. Not even him.'],
    ['Do we go round, or wait for spring?', 'He has stopped for good.'],
  ] },
  monkey: { both: [
    ['Is he with the company?', 'He sat down as if the auto was his.'],
    ['He took my sunglasses. They suit him.', "I'm not getting them back."],
  ] },
  scooter: { both: [
    ['Is he lost, or are we?', 'He looked very sure.'],
    ['Four people and a ladder. On one scooter.', 'And a goat, I think.'],
  ] },
  haggle: { both: [
    ['Two hundred? I say... three hundred!', "I haven't understood haggling."],
    ['And what is the price for locals?', "It's a secret, apparently."],
  ] },
  quit: { both: [
    ["I'll walk. Which way is England?", 'I want my mum.'],
    ['Thank you! I am full of culture now.', 'Let me out.'],
  ] },
  arriveGood: { both: [
    ['Namaste! Dhanyavaad! Pakora!', 'Thank you! That is all my Hindi.'],
    ['Again! Can we do it again?', "I'm not the person I was this morning."],
    ['So that is what the horn is for!', "Everything. It's for everything."],
    ['I understood nothing. Ten out of ten.', 'I mean it.'],
  ] },
  arriveBad: { both: [
    ['What an... experience.', 'I need to lie down.'],
    ['Is the palace spinning, or is it me?', "It's me."],
    ['Is the ground always this nice?', 'I kissed it.'],
    ['Do I tip you or forgive you?', "I'll need a day for both."],
  ] },
};
