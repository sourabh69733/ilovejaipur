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
      ['Kisi ne isko bataya yeh auto hai?', "Did nobody tell this thing it's an auto?"],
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

// An aunty with a jar of her granny's pickle. She never swears, she says, and then she does
export const aunty = {
  start: {
    both: [
      ['Achaar hai saath mein. Dheere chalana.', "I'm carrying pickle. Drive gently."],
      ['Shaadi hui? Chala, dekh ke rishta bataungi.', "Married? Drive. I'll judge, then find a match."],
    ],
    full: [['Seat geeli kyun hai? Mat bata, kamine.', "Why is the seat wet? Don't tell me, you rascal."]],
    shareef: [['Seat pe kya gira hai? Mat bata, beta.', "What's on this seat? Don't tell me, son."]],
  },
  nearMiss: {
    both: [
      ['Beta, itne paas toh mere pati nahi aate!', "Son, even my husband doesn't come that close!"],
      ['Achaar hil gaya! Abhi kuch nahi keh rahi.', "The pickle moved! I'm saying nothing. Yet."],
    ],
    full: [
      ['Main gaali nahi deti, bhosdike! Dheere!', "I don't swear, motherfucker! Slow down!"],
      ['Kamine, achaar ki maa chud jaati abhi!', 'One more inch and my pickle was fucked!'],
      ['Haraami, BP ki goli ghar pe hai!', 'My blood pressure pills are at home, you bastard!'],
    ],
    shareef: [
      ['Main gaali nahi deti. Par [soch] rahi hoon.', "I don't swear. But I'm thinking about it."],
      ['Nalayak, BP ki goli ghar pe hai!', 'My blood pressure pills are at home, you pest!'],
    ],
  },
  bump: {
    both: [
      ['Beta, yeh auto hai ya washing machine?', 'Son, is this an auto or a washing machine?'],
      ['Kamar gayi. Achaar theek hai.', 'My back is gone. The pickle is fine.'],
    ],
    full: [['Saale, kamar hai meri, speed breaker nahi!', "That's my back, you sod, not a speed bump!"]],
    shareef: [['Thappad padega, phir seedha chalega tu.', "One slap and you'll drive straight."]],
  },
  crash: {
    both: [
      ['Teri mummy ka number de. Abhi ke abhi.', "Give me your mother's number. Right now."],
      ['Achaar bach gaya! Ab tu apni soch.', 'The pickle survived! Now worry about yourself.'],
    ],
    full: [
      ['Bhenchod! ...Sorry beta, nikal gaya.', 'Motherfucker! ...Sorry, son, it slipped out.'],
      ['Chutiye! Nani ke haath ka achaar tha!', "You fucker! That was my granny's own pickle!"],
      ['Haraami, chala raha hai ya badla le raha hai?', 'Are you driving, bastard, or taking revenge?'],
    ],
    shareef: [
      ['Nalayak! Nani ke haath ka achaar tha!', "You pest! That was my granny's own pickle!"],
      ['Chala raha hai ya badla le raha hai?', 'Are you driving, or taking revenge?'],
    ],
  },
  fruit: {
    both: [
      ['Kachche aam utha le! Achaar banega!', "Grab the raw mangoes! I'll pickle them!"],
      ['Dhaniya bhi gira de, free mein chahiye.', 'Knock over the coriander too, I want it free.'],
    ],
    full: [['Saale, tamatar assi rupaye kilo hai!', 'Tomatoes are eighty rupees a kilo, you sod!']],
    shareef: [['Nalayak, tamatar assi rupaye kilo hai!', 'Tomatoes are eighty rupees a kilo, you pest!']],
  },
  wrongSide: {
    both: [['Beta, sab ulte aa rahe hain ya hum?', 'Son, are they all going the wrong way, or us?']],
    full: [['Kamine, ulta chalega toh kiraya bhi ulta!', 'Wrong way, you rascal? Then you pay me!']],
    shareef: [['Ulta chalega toh kiraya bhi tu dega!', 'Drive the wrong way and you pay the fare!']],
  },
  still: {
    both: [
      ['Chal bhi! Achaar pak gaya itni der mein!', 'Move! My pickle has matured by now!'],
      ['Ruk gaya? Chal, rishte ki baat karte hain.', "Stopped? Good. Let's discuss your marriage."],
    ],
    full: [['Kamine, auto hai ya ande de raha hai?', 'Is this an auto, rascal, or are you laying eggs?']],
    shareef: [['Beta, khada kyun hai? Ande dega kya?', 'Why have we stopped, son? Are you laying eggs?']],
  },
  speeding: {
    both: [['Itni jaldi toh bahu bhi nahi bhaagi thi!', "Even my daughter-in-law didn't leave this fast!"]],
    full: [['Bhosdike, meri wig! ...Kuch nahi. Dheere!', 'My wig, motherfucker! ...Nothing. Slow down!']],
    shareef: [['Arey, meri wig! ...Kuch nahi. Dheere!', 'Oh no, my wig! ...Nothing. Slow down!']],
  },
  cow: { both: [['Gaay ko kuch mat bolna. Tu hat.', 'Not one word to the cow. You move.']] },
  baraat: { both: [['Ruk! Khaane mein kya hai, pooch ke aati hoon.', "Stop! I'll just go and ask what's on the menu."]] },
  vip: { both: [['Mantri ji ko bolo, achaar kharab ho raha hai.', 'Tell the minister my pickle is going off.']] },
  pothole: { both: [['Gaddha tha? Kamar ko laga kuan tha.', 'A pothole? My back says it was a well.']] },
  erickshaw: { both: [['Isse tez toh main ghutno pe chal loon.', "I'd be faster on my bad knees."]] },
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
    ],
    full: [['Saale, itna achha chalata hai? Shaadi kar le!', 'You sod, you drive this well? Get married!']],
    shareef: [['Itna seedha ladka! Biodata bhej dena.', 'Such a nice straight boy! Send me your CV.']],
  },
  arriveBad: {
    both: [
      ['Zinda hoon. Isme tera koi haath nahi.', "I'm alive. No thanks to you."],
      ['Paise? Pehle teri mummy se baat hogi.', "Money? First I'm talking to your mother."],
    ],
    full: [['Kiraya? Ghanta! Achaar ke paise de!', 'Fare, my arse! Pay for my pickle!']],
    shareef: [['Kiraya? Pehle achaar ke paise de!', 'The fare? First pay for my pickle!']],
  },
};

// An office man, late, on the phone with his boss, who thinks he is at the dentist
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
      ['Bhenchod! Nahi sir, aapko nahi bola.', 'Motherfucker! No, sir, not you, sir.'],
      ['Gaand phat gayi! Haan sir, PPT ready hai.', 'I nearly shat myself! Yes, sir, slides are ready.'],
      ['Tatte gale mein aa gaye! Haan sir, bolo.', 'My balls are in my throat! Yes, sir, go on.'],
    ],
    shareef: [
      ['Arey baap re! Nahi sir, aapko nahi bola.', 'Good grief! No, sir, not you, sir.'],
      ['Jaan nikal gayi! Haan sir, PPT ready hai.', 'I nearly died! Yes, sir, slides are ready.'],
    ],
  },
  bump: {
    both: [
      ['Sir, woh awaaz? Dentist ki drill hai.', "That noise, sir? It's the dentist's drill."],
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
    full: [['Chutiye, yeh shortcut nahi, murder hai!', "That's not a shortcut, fucker, that's murder!"]],
    shareef: [['Yeh shortcut nahi, resignation hai!', "That's not a shortcut, that's a resignation!"]],
  },
  still: {
    both: [
      ['Khade rehne ke paise sirf mujhe milte hain.', "I'm the only one who gets paid to stand around."],
      ['Itna slow toh sirf hamara HR hai.', 'Only our HR is this slow.'],
    ],
    full: [['Khada hai bas, kar kuch nahi raha!', "It's just standing there, doing nothing!"]],
    shareef: [['Quarter khatam ho gaya. Ab toh chal!', 'The quarter has ended. Move already!']],
  },
  speeding: {
    both: [['Itni tez toh deadline bhi nahi aati!', "Even deadlines don't come at me this fast!"]],
    full: [['Bhenchod, office jaana hai, upar nahi!', "I'm going to the office, fucker, not to heaven!"]],
    shareef: [['Office jaana hai bhai, upar nahi!', "I'm going to the office, brother, not to heaven!"]],
  },
  cow: { both: [['Meri file bhi aise hi atki hui hai.', 'My file at work is stuck exactly like this.']] },
  baraat: { both: [['Nahi sir, dentist ke yahan shaadi hai.', "No, sir, there's a wedding at the dentist's."]] },
  vip: { both: [['Inki sadak khaali, hamari jeb khaali.', 'An empty road for him, empty pockets for us.']] },
  pothole: {
    both: [['Mera road tax yahin gira tha. Mil gaya!', 'So this is where my road tax fell!']],
    full: [['Road tax gaya gaand marane, gaddha wahin hai.', 'My road tax got fucked. The hole is still here.']],
  },
  erickshaw: { both: [['Office ka computer bhi aise hi rukta hai.', 'My office computer stops just like that.']] },
  haggle: { both: [
    ['Do sau? Itna toh increment nahi mila!', 'Two hundred? My pay rise was less than that!'],
    ['GST bill dega? Tab theek hai.', 'Can I have a tax invoice? Then fine.'],
  ] },
  quit: {
    both: [['Main resign karta hoon. Is auto se.', 'I resign. From this auto.']],
    full: [['Gaand maraye meeting! Utaar, bhosdike!', 'Fuck the meeting! Let me out, motherfucker!']],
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
      ['Dentist wala jhooth ab sach ho gaya.', 'My dentist lie just came true.'],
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
      ['Bhai, yeh reel toh viral hai!', 'Bro, this clip is going viral!'],
    ],
    full: [
      ['Physics mein fail tha, bhosdike. Ab samjha.', 'I failed physics, motherfucker. Now I get it.'],
      ['Maa chud gayi auto ki!', 'The auto is completely fucked!'],
    ],
    shareef: [
      ['Physics mein fail tha. Aaj samajh aayi.', 'I failed physics. Today I understood it.'],
      ['Auto ki [battery] lag gayi, bhai!', "The auto's done for, bro!"],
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
      ['Tatte sehre tak aa gaye!', 'My balls just reached my turban!'],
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
    ],
    full: [['Abhi se mat ruk, bhosdike! Raat baaki hai!', "Don't stop now, fucker! The night's still ahead!"]],
    shareef: [['Ruk gaya? Bhaagne ka mauka hai kya?', 'We stopped? Is this my chance to run?']],
  },
  speeding: {
    both: [['Itni jaldi? Shaadi ka soch toh lene de!', 'So fast? Let me at least think it over!']],
    full: [['Dheere! Jaldi khatam karna mera kaam hai!', 'Slow down! Finishing too fast is my job!']],
    shareef: [['Sehra udd gaya! Dulha kaun hai ab?', "My veil flew off! So who's the groom now?"]],
  },
  cow: { both: [['Yeh bhi sasural se hai? Hil nahi rahi.', "Is she from the bride's side? She won't budge."]] },
  baraat: {
    both: [['Yeh MERI baraat hai! Mere bina naach rahe!', "That's MY wedding party! Dancing without me!"]],
    full: [['Meri baraat, aur main auto mein, bhenchod!', "My own wedding party, and I'm in a fucking auto!"]],
  },
  vip: { both: [['Aaj VIP main hoon! Sehra nahi dikhta?', "Today I'm the VIP! Can't they see the veil?"]] },
  pothole: { both: [['Pehle pyaar mein gira, ab gaddhe mein.', 'First I fell in love, now in a pothole.']] },
  erickshaw: { both: [['Yeh bhi shaadi se darr gaya lagta hai.', 'Looks like he got scared of marriage too.']] },
  haggle: { both: [
    ['Jo maange le le! Sasur dega, main nahi.', "Name your price! Her father's paying, not me."],
    ['Gyaarah rupaye. Shagun samajh le.', 'Eleven rupees. Call it a wedding gift.'],
  ] },
  quit: {
    both: [['Bas! Baraat paidal le jaunga!', "Enough! I'll walk to my own wedding!"]],
    full: [['Rok, bhenchod! Kunwara nahi marna mujhe!', "Stop, fuck! I'm not dying a virgin!"]],
    shareef: [['Rok, bhai! Kunwara nahi marna mujhe!', 'Stop, brother! I refuse to die a bachelor!']],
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
    ['So many words that I do not know!', 'They were not kind words.'],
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
    ['Are we allowed to swim in it?', 'I saw a fish.'],
  ] },
  erickshaw: { both: [
    ['Is he broken, or thinking?', 'Nobody knows. Not even him.'],
    ['Do we go round, or wait for spring?', 'He has stopped for good.'],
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
