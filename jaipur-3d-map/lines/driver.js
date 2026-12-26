// What you say yourself, at the wheel. How a line is written: passengers.js. You are the hero, and nothing is ever your fault.
export const driver = {
  start: {
    both: [
      ['Meter kharab hai, dil saaf hai.', 'The meter is broken, but my heart is pure.'],
      ['Teen pahiye, do brake, ek umeed.', 'Three wheels, two brakes, one hope.'],
      ['Paidal se tez, ambulance se sasta.', 'Faster than walking, cheaper than an ambulance.'],
      ['Seat belt? Yeh danda pakad lo.', 'Seat belt? Hold on to this rod.'],
      ['Padharo sa! Auto thaaro, kharcho thaaro.', 'Welcome! The auto is yours. So is the bill.'],
    ],
    full: [
      ['Kas ke pakdo. Pehli baar sabko lagta hai.', 'Hold tight. It hurts everybody the first time.'],
      ['Short route ya chutiya route?', "The short way, or the fucking idiot's way?"],
      ['Baitho. Aaj bhenchod traffic ki khair nahi.', "Get in. The fucking traffic won't survive today."],
    ],
    shareef: [
      ['Short route ya tourist route?', 'The short way, or the tourist way?'],
      ['Baitho. Aaj traffic ki khair nahi.', "Get in. The traffic won't survive today."],
    ],
  },
  nearMiss: {
    both: [
      ['Ek inch bacha tha. Bahut hota hai.', 'We had an inch to spare. An inch is plenty.'],
      ['Nikal gaye na? Phir kya dikkat hai?', "We fit, didn't we? So what's the problem?"],
      ['Side mirror sirf sajaavat hai.', 'The mirrors are only decoration.'],
      ['Isko talent kehte hain.', 'This is what they call talent.'],
    ],
    full: [
      ['Phati? Meri bhi. Kisi ko batana mat.', 'Shat yourself? Me too. Tell nobody.'],
      ['Nikal gaya, bhenchod! Dekha?', 'Squeezed through, fuck yeah! See that?'],
      ['Hat lavde, hero aa raha hai!', 'Move, dickhead, the hero is coming!'],
    ],
    shareef: [
      ['Darr gaye? Main bhi. Kisi ko batana mat.', 'Scared? Me too. Tell nobody.'],
      ['Hato bhai, hero aa raha hai!', 'Move, brother, the hero is coming!'],
    ],
  },
  bump: {
    both: [
      ['Dent? Putty bhar denge.', "A dent? We'll fill it with putty."],
      ['Yeh dent pehle se tha. Likh lo.', 'That dent was already there. Write it down.'],
      ['Awaaz zyada hai, nuksaan kam.', 'More noise than damage.'],
    ],
    full: [
      ['Thoka nahi, lavde, bas chhua hai!', "I didn't bang it, dickhead, I only touched it!"],
      ['Bhenchod, kal hi paint karwaya tha!', 'Fuck! I had it painted yesterday!'],
    ],
    shareef: [
      ['Thoka nahi, bas hello bola.', "I didn't hit it, I just said hello."],
      ['Arey! Kal hi paint karwaya tha!', 'Oh no! I had it painted yesterday!'],
    ],
  },
  crash: {
    both: [
      ['Auto theek hai. Bas shape nayi hai.', 'The auto is fine. It just has a new shape.'],
      ['Sab theek? Nahi? Chalo, chalte hain.', 'Everyone all right? No? Right, off we go.'],
      ['Iski toh kisht bhi baaki hai!', "I'm still paying this thing off!"],
      ['Yeh toh design mein tha.', 'That was part of the design.'],
    ],
    full: [
      ['Kis chutiye ne road yahan rakhi?', 'Which fucker put a road here?'],
      ['Bhenchod, brake dabaya, horn baj gaya!', 'Fuck! I hit the brake and the horn answered!'],
      ['Maa chud gayi bumper ki!', 'The bumper is well and truly fucked!'],
    ],
    shareef: [
      ['Yahan road kisne rakhi?', 'Who put a road here?'],
      ['Brake dabaya tha! Horn baj gaya!', 'I hit the brake! The horn answered!'],
    ],
  },
  fruit: {
    both: [
      ['Ab juice ka thela laga lo.', 'Sell juice instead, from now on.'],
      ['Taaza hai! Seedha road se!', 'Fresh! Straight from the road!'],
      ['Kela road pe kar kya raha tha?', 'What was the banana doing in the road?'],
    ],
    full: [['Kele ne khud gaand marwayi hai!', 'That banana was fucking asking for it!']],
    shareef: [['Thela tha ya fruit ka [speed breaker]?', 'Was that a cart, or a speed bump made of fruit?']],
  },
  wrongSide: {
    both: [
      ['Wrong side nahi, alternate side.', 'Not the wrong side. The alternate side.'],
      ['Aaj sab galat side aa rahe hain.', 'Everybody is on the wrong side today.'],
      ['Shortcut hai. Police ko mat batana.', "It's a shortcut. Don't tell the police."],
    ],
    full: [
      ['Hato bhosdiwalon, emergency hai!', "Move, motherfuckers, it's an emergency!"],
      ['Rule gaya gaand marane, jaldi hai!', "Fuck the rules, we're late!"],
    ],
    shareef: [
      ['Rule baad mein, kiraya pehle.', 'The fare first, the rules later.'],
      ['Hato hato, emergency hai! Chai ki!', "Move, move, it's an emergency! I need tea!"],
    ],
  },
  still: {
    both: [
      ['Engine soch raha hai.', 'The engine is thinking.'],
      ['Auto thak gaya. Main bhi.', 'The auto is tired. So am I.'],
      ['Ruka nahi hoon, bas dheere hoon.', "I haven't stopped. I'm just very slow."],
    ],
    full: [
      ['Khada ho gaya! Auto! Auto ki baat hai!', "It's gone stiff! The auto! I mean the auto!"],
      ['Chal na bhenchod, sabke saamne mat ruk!', "Go, you bastard, don't die in front of people!"],
    ],
    shareef: [['Chal na yaar, sabke saamne mat ruk!', "Go, my friend, don't die in front of people!"]],
  },
  speeding: {
    both: [
      ['AC on hai! Natural wala!', 'The AC is on! The natural kind!'],
      ['Speedometer band hai. Kaisi speed?', "The speedometer's dead. So what speeding?"],
      ['Mudguard gir gaya? Halka ho gaye!', 'The mudguard fell off? Good, we are lighter!'],
    ],
    full: [
      ['Hato bhosdiwalon! Brake nahi lag rahi!', 'Out of the way, fuckers! No brakes!'],
      ['Aaj gaand phaad ke chalega!', 'Today we ride like fucking hell!'],
    ],
    shareef: [['Hato hato! Brake chhutti pe hai!', 'Move, move! The brakes are on holiday!']],
  },
  cow: {
    both: [
      ['Madam, pehle aap.', 'After you, madam.'],
      ['Gaay se panga, challan se mehnga.', 'Crossing a cow costs more than any fine.'],
    ],
    full: [['Gaay ko gaali nahi. Baaki sab chutiye.', 'Never swear at a cow. The rest are all fuckers.']],
    shareef: [['Gaay ko horn nahi. Baaki sabko haan.', 'No horn for the cow. Everybody else, yes.']],
  },
  baraat: {
    both: [
      ['Dulhe ko dekho. Aakhri baar hans raha hai.', "Look at the groom. That's his last smile."],
      ['Shagun do, side lo!', 'Give a wedding gift, get a lane!'],
    ],
    full: [['Iski raat ko bajegi, hamari abhi!', "He gets banged tonight. We're screwed right now!"]],
    shareef: [['Band inka, baja hamara!', 'They hired the band. We got played.']],
  },
  vip: {
    both: [
      ['Laal batti mere paas bhi hai. Brake ki.', 'I have a red light too. On my brakes.'],
      ['Unke liye raasta, hamare liye lathi.', 'He gets the road. We get the stick.'],
    ],
    full: [['Bhosdike, ambulance ko toh jaane de!', 'At least let the ambulance through, fucker!']],
    shareef: [['Ambulance ko toh jaane do, sahab!', 'At least let the ambulance through, sir!']],
  },
  pothole: {
    both: [
      ['Swimming pool hai. Extra lagega.', "That's the swimming pool. It costs extra."],
      ['Is gaddhe ka apna pin code hai.', 'That pothole has its own postcode.'],
      ['Purana dost hai. Roz milte hain.', 'An old friend. We meet every day.'],
    ],
    full: [['Bhenchod, gaddha road se bada hai!', 'Fuck, the hole is bigger than the road!']],
    shareef: [['Gaddha nahi, neeche wala flyover hai.', "Not a pothole. It's a flyover going down."]],
  },
  erickshaw: {
    both: [
      ['Charger doon kya? Phone wala hai.', "Want my charger? It's for a phone."],
      ['Bhai, indicator shauk ke liye hai kya?', 'Is that indicator just a hobby, brother?'],
    ],
    full: [['Abe lavde, toaster pe ghoom raha hai?', 'Are you driving a toaster, dickhead?']],
    shareef: [['Bhaiya, toaster road pe mat chalao!', "Don't drive a toaster on the road, brother!"]],
  },
  haggle: {
    both: [
      ['Pachaas mein Mahal ki photo dikhaunga.', "For fifty I'll show you a photo of the palace."],
      ['Meter? Woh toh antique hai.', "The meter? That's an antique."],
      ['Petrol nal se nahi aata.', "Petrol doesn't come out of a tap."],
    ],
    full: [
      ['Pachaas? Ghanta! Do sau, final.', 'Fifty? My arse! Two hundred, final.'],
      ['Pachaas mein sirf gaali milti hai, bhosdike.', 'For fifty all you get is insults, motherfucker.'],
    ],
    shareef: [['Pachaas mein sirf horn sunaunga.', "For fifty I'll only play you the horn."]],
  },
  quit: {
    both: [
      ['Kiraya? Arey, kiraya toh do!', 'The fare? Hey, what about the fare!'],
      ['Arey! Chappal toh le jao!', 'Hey! You forgot your sandal!'],
      ['Jao paidal! Main road pe hi milunga!', "Walk, then! I'll see you on the road!"],
    ],
    full: [['Bhaad mein jao! Kiraya deke jao!', 'Go to hell! But pay me first!']],
    shareef: [['Jao jao! Bas rating mat dena!', "Go, go! Just don't rate me!"]],
  },
  arriveGood: {
    both: [
      ['Pahunch gaye! Main bhi hairaan hoon.', "We made it! I'm as surprised as you are."],
      ['Do sau. Stunt ke paise nahi liye.', "Two hundred. I didn't charge for the stunts."],
      ['Khulla nahi hai. Kabhi nahi tha.', "I don't have change. I never had change."],
      ['Ghano chokho! Lao do sau.', 'Splendid! Two hundred, please.'],
    ],
    full: [
      ['Dekha? Ek bhi chutiya nahi mara.', 'See? Not one fucker died.'],
      ['Paisa vasool, gaand salamat!', 'Worth every rupee, and your arse survived!'],
    ],
    shareef: [['Dekha? Sab zinda hain. Pachaas extra.', "See? Everyone's alive. That's fifty extra."]],
  },
  arriveBad: {
    both: [
      ['Pahunch toh gaye na?', "Well, we got here, didn't we?"],
      ['Paanch star dena. Ek hi haddi tooti hai.', 'Five stars, please. Only one bone broke.'],
      ['Repair ke paise aadhe aadhe?', 'Shall we split the repair bill?'],
    ],
    full: [
      ['Zinda ho na, bhenchod? Toh paise do.', "You're alive, aren't you? Then fucking pay."],
      ['Sirf auto ki chudi hai. Tum theek ho.', "Only the auto got fucked. You're fine."],
    ],
    shareef: [['Zinda ho na? Toh paise do.', "You're alive, aren't you? Then pay."]],
  },
};
