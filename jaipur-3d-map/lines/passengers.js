// What your passengers say. This file is only the writing: lines.js picks from it, tools/3d-tiles/check-lines.mjs checks it.
//
// A line is ['the line', 'what it means in English']. The word in [square brackets] is where a horn may land, as a joke.
// both: fine for everybody. full: with the swearing. shareef: said instead of those when the clean switch is on.
// They are all grown-ups. The tourist is at the end and never swears, as nobody has taught them yet.

// Anybody who gets in, once their own lines have run out
export const rider = {
  start: {
    both: [
      ['Meter chalu karo. Natak baad mein.', 'Start the meter. Drama later.'],
      ['Hawa Mahal! Zinda pahunchana, bas.', "Hawa Mahal! Alive, that's all I ask."],
      ['Brake hai na? Dikhao.', 'You do have brakes? Show me.'],
      ['Yeh auto fitness test mein pass kaise hua?', 'How did this auto ever pass its test?'],
    ],
    full: [
      ['Brake lagti hai ya bhenchod dua lagti hai?', 'Do the brakes work, or do we just fucking pray?'],
      ['Yeh seat hai ya gaand ki saza?', 'Is this a seat, or a punishment for my arse?'],
    ],
    shareef: [
      ['Yeh seat hai ya umar qaid?', 'Is this a seat or a life sentence?'],
    ],
  },
  nearMiss: {
    both: [
      ['License mela mein jeeta kya?', 'Did you win your licence at a fair?'],
      ['Itna paas? Chumma dena tha kya?', 'That close? Were you going to kiss it?'],
      ['Brake! Beech wala! Koi bhi wala!', 'Brake! The middle one! Any one!'],
      ['Paidal chalna yaad aa raha hai.', "I'm starting to miss walking."],
    ],
    full: [
      ['Kis chutiye ne license diya tujhe?', 'Which fucker gave you a licence?'],
      ['Bhenchod, [please] brake maar!', 'Motherfucker, please brake!'],
      ['Road dekh, lavde, mujhe nahi!', 'Watch the road, dickhead, not me!'],
      ['Gaand bach gayi, bhenchod!', 'Fuck, that just missed my arse!'],
    ],
    shareef: [
      ['Teri [himmat] ki daad deni padegi!', 'I really must salute your courage!'],
      ['Kis mahaan aadmi ne license diya tujhe?', 'Which great man gave you a licence?'],
    ],
  },
  bump: {
    both: [
      ['Suspension hai, ya sirf uski yaad?', 'Is that the suspension, or just its memory?'],
      ['Yeh extra jhatke free hain?', 'Are the extra jolts free?'],
      ['Haddi ek thi, ab do hain.', 'I had one bone there. Now I have two.'],
    ],
    full: [
      ['Gaand sunn ho gayi, bhosdike!', 'My arse has gone numb, motherfucker!'],
      ['Abe lavde, thok diya na!', 'You dickhead, you hit it!'],
      ['Itna mat thok, pyaar se kar!', "Don't bang so hard! Be gentle!"],
    ],
    shareef: [
      ['Teri [driving] ko salaam hai!', 'I salute your driving!'],
      ['Thoda aur thok, abhi hosh baaki hai.', "Hit it again, I'm still conscious."],
    ],
  },
  crash: {
    both: [
      ['Ruk, pehle haddiyan gin loon.', 'Wait, let me count my bones first.'],
      ['Airbag? Achha, main hi airbag hoon.', "Airbag? Ah. I'm the airbag."],
      ['Yeh Hawa Mahal nahi hai, bhai.', 'This is not Hawa Mahal, brother.'],
    ],
    full: [
      ['Bhenchod! Bhenchod! BHENCHOD!', 'Fuck! Fuck! FUCK!'],
      ['Brake naam ki cheez hoti hai, madarchod!', "There's a thing called brakes, motherfucker!"],
      ['Lag gaye lode. Dono ke.', "Well, we're fucked. Both of us."],
      ['Maa chuda li na? Khush?', "Well, that's fucked. Happy now?"],
    ],
    shareef: [
      ['Teri [auto] ki aisi ki taisi!', 'A curse on your auto!'],
      ['Brake naam ki cheez hoti hai, mahashay!', "There's a thing called brakes, good sir!"],
    ],
  },
  fruit: {
    both: [
      ['Fruit chaat ban gayi!', 'Fruit salad is ready!'],
      ['Thele ne kya bigaada tha tera?', 'What did that cart ever do to you?'],
      ['Doctor ne ek fal bola tha, thela nahi!', 'The doctor said one fruit, not a cartful!'],
    ],
    full: [
      ['Santra gaand ke neeche hai mere!', "There's an orange under my arse!"],
      ['Kele pe kyun chadh gaya, bhosdike?', 'Why did you mount the banana, motherfucker?'],
    ],
    shareef: [
      ['Santra seat pe hai. Main santre pe.', "The orange is on the seat. I'm on the orange."],
      ['Muh band rakho! Papita aa raha hai!', 'Mouths shut! Incoming papaya!'],
    ],
  },
  wrongSide: {
    both: [
      ['America samjha hai kya? Left chal!', 'You think this is America? Keep left!'],
      ['GPS ne bola ya dil ne?', 'Did the GPS say so, or your heart?'],
      ['Truck se aankh mat milao!', "Don't stare down the truck!"],
      ['Saamne se sab kyun aa rahe hain?', 'Why is everyone coming at us?'],
    ],
    full: [
      ['Ulta chal raha hai, chutiye!', "You're going the wrong way, fucker!"],
      ['Aage truck, peeche meri phati gaand!', 'Truck in front, my ripped arse behind!'],
    ],
    shareef: [
      ['Ulta chal rahe ho, mahashay!', 'You are going the wrong way, good sir!'],
      ['Aage truck, peeche mera paseena!', 'Truck in front, my cold sweat behind!'],
    ],
  },
  still: {
    both: [
      ['Meter chal raha hai, auto nahi.', "The meter's moving. The auto isn't."],
      ['Auto hai ya statue?', 'Is this an auto or a statue?'],
      ['Chai mangwa loon kya?', 'Shall I order tea?'],
      ['Photo khichwa raha hai kya?', 'Are you posing for a photo?'],
    ],
    full: [
      ['Aage badh, bhosdike, jad nikal aayi!', "Move, fucker, we're growing roots!"],
      ['Chal na lavde, muhurat dekh raha hai?', 'Move, dickhead! Waiting for a lucky hour?'],
    ],
    shareef: [
      ['Chaliye huzoor, jad nikal aayi!', "Move, your highness, we're growing roots!"],
    ],
  },
  speeding: {
    both: [
      ['Teen pahiye hain, bhai! Sirf teen!', 'Three wheels, brother! Only three!'],
      ['Mahal bhaag nahi raha! Dheere!', "The palace isn't running away! Slow down!"],
      ['Aankh khuli rakhun ya band?', 'Eyes open or shut? Which is better?'],
    ],
    full: [
      ['Gaand mein aag lagi hai kya? Dheere!', 'Is your arse on fire? Slow down!'],
      ['Bhosdike, gaand udd rahi hai seat se!', 'Motherfucker, my arse is airborne!'],
      ['Dheere, madarchod! Auto hai yeh!', 'Slow down, motherfucker! This is an auto!'],
    ],
    shareef: [
      ['Peeche bhoot pada hai kya? Dheere!', 'Is a ghost chasing you? Slow down!'],
      ['Dheere! Pet abhi pichhle mod pe hai!', 'Slow down! My stomach is still at the last bend!'],
    ],
  },
  cow: {
    both: [
      ['Isko pata hai road kiski hai.', 'She knows whose road this is.'],
      ['Horn mat de, bura maan jaayegi.', "Don't honk, she'll take it personally."],
    ],
    full: [
      ['Gaay ko nahi, tujhe bola, chutiye!', 'Not the cow. I meant you, fucker!'],
    ],
    shareef: [
      ['Gaay shaant hai. Tu bhi seekh.', 'The cow is calm. Learn from her.'],
    ],
  },
  baraat: {
    both: [
      ['Do minute ruk, main bhi naach loon.', 'Two minutes, let me have a dance.'],
      ['Chacha road pe hi naagin ban gaye!', "Uncle's doing the snake dance in the road!"],
    ],
    full: [
      ['Shaadi iski, maa hamari chud rahi hai.', "His wedding, and we're the ones getting fucked."],
    ],
    shareef: [
      ['Shaadi iski, baj hamari rahi hai.', "His wedding, and we're the ones suffering."],
    ],
  },
  vip: {
    both: [
      ['Vote maangne toh paidal aaya tha.', 'He came on foot when he wanted votes.'],
      ['Ek neta, bees gaadi, sau gaali.', 'One politician, twenty cars, a hundred curses.'],
    ],
    full: [
      ['VIP ki gaand pe bhi laal batti hai kya?', 'Does the VIP have a red light on his arse too?'],
    ],
    shareef: [
      ['Bees gaadi! Ek aadmi hai ya baraat?', 'Twenty cars! Is that one man or a wedding?'],
    ],
  },
  pothole: {
    both: [
      ['Gaddha purana, inauguration naya hoga.', 'Old pothole. New ribbon-cutting soon.'],
      ['Yahan chaand ki training hoti hai.', 'This is where they train for the moon.'],
    ],
    full: [
      ['Contractor chutiya, gaddha professional.', "The contractor's a fucker. The hole's a pro."],
    ],
    shareef: [
      ['Contractor kachcha, gaddha pakka.', 'Shoddy contractor. Very solid pothole.'],
    ],
  },
  erickshaw: {
    both: [
      ['Battery gayi ya biwi ka phone aaya?', 'Dead battery, or did his wife call?'],
      ['Beech road pe parking. Wah.', 'Parked in the middle of the road. Bravo.'],
    ],
    full: [
      ['Beech mein hi khada kar diya, bhosdike!', 'He got it up right in the middle, the fucker!'],
    ],
    shareef: [
      ['Beech mein hi so gaye, janaab?', 'Fallen asleep right in the middle, sir?'],
    ],
  },
  haggle: {
    both: [
      ['Itne mein toh auto khareed loon!', 'I could buy the auto for that!'],
      ['Meter ko chhutti pe bheja hai?', 'Is the meter on holiday?'],
      ['Do sau? Petrol mein kesar dalta hai?', 'Two hundred? Do you put saffron in the petrol?'],
      ['Pachaas! Jaun? Sach mein jaun?', "Fifty! I'll walk away! I really will!"],
    ],
    full: [
      ['Do sau? Gaand bhi bech doon kya?', 'Two hundred? Shall I sell my arse too?'],
    ],
    shareef: [],
  },
  quit: {
    both: [
      ['Utaro mujhe, paidal theek hoon!', "Let me out, I'm fine on foot!"],
      ['Kiraya rakh. Jaan mujhe de.', "Keep the fare. I'll keep my life."],
      ['Bas! Isse achha bus pe latak jaun.', "Enough! I'd rather hang off a bus."],
    ],
    full: [
      ['Rok madarchod! Yahin utaar!', 'Stop, motherfucker! Let me out here!'],
      ['Rakh apna auto gaand mein!', 'Shove your auto up your arse!'],
    ],
    shareef: [
      ['Rok do. Mujhe thoda aur jeena hai.', "Stop. I'd like to live a bit longer."],
    ],
  },
  arriveGood: {
    both: [
      ['Pahunch gaye! Dono kidney ke saath!', 'We made it! With both kidneys!'],
      ['Paanch star. Ek horn ke liye extra.', 'Five stars. One extra for the horn.'],
      ['Yeh lo tip. Naya horn mat lena.', "Here's a tip. Don't buy a louder horn."],
      ['Kya chalate ho! Ab khulla do.', 'What driving! Now, my change.'],
    ],
    full: [
      ['Gaand salamat, dil khush. Rakh tip.', 'Arse intact, heart happy. Keep the tip.'],
      ['Kya chalata hai, bhosdike! Dil le gaya!', "You drive like a dream, fucker! I'm in love!"],
    ],
    shareef: [
      ['Haddi salamat, dil khush. Rakh tip.', 'Bones intact, heart happy. Keep the tip.'],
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
      ['Paise? Tatte bade hain tere!', "You want money? You've got some balls!"],
    ],
    shareef: [
      ['Auto tera, kamar meri, nuksaan mera.', 'Your auto, my back, my loss.'],
      ['Paise? Himmat toh dekho iski!', 'You want money? The nerve!'],
    ],
  },
};
