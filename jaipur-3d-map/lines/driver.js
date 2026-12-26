// What you say yourself, at the wheel. How a line is written: passengers.js.
//
// You are the best driver in Jaipur, and you say so calmly: eleven years, and not one accident that was your fault. The auto is
// called Pinky, she is a colleague, she has feelings, and the bank still owns most of her. You do not make excuses. You explain.
export const driver = {
  pickup: { // alone in the auto, on the way to whoever is waiting
    both: [
      ['Paanch star rating hai. Koi baitha nahi abhi.', 'Five stars so far. Nobody has got in yet.'],
      ['Chalo Pinky. Kisi ki zindagi badalte hain.', "Come on, Pinky. Let's change somebody's life."],
      ['Khaali auto, bhari umeed.', 'An empty auto, full of hope.'],
      ['Sirf hum do hain, Pinky. Bas hum do.', "It's just the two of us, Pinky. Just us two."],
    ],
    full: [
      ['Khaali ghoom raha hoon, bhenchod. Shauk hai.', "I'm driving around empty, fuck. It's a hobby."],
      ['Pehle sawaari, Pinky. Phir chutiyapa.', 'First the passenger, Pinky. Then the stupid shit.'],
    ],
    shareef: [
      ['Khaali ghoom raha hoon. Shauk hai.', "I'm driving around empty. It's a hobby."],
      ['Pehle sawaari, Pinky. Phir masti.', 'First the passenger, Pinky. Then the fun.'],
    ],
  },
  start: {
    both: [
      ['Meter kharab hai, dil saaf hai.', 'The meter is broken, but my heart is pure.'],
      ['Teen pahiye, do brake, ek umeed.', 'Three wheels, two brakes, one hope.'],
      ['Yeh Pinky hai. Thodi sharmili hai.', "This is Pinky. She's a little shy."],
      ['Paidal se tez, ambulance se sasta.', 'Faster than walking, cheaper than an ambulance.'],
      ['Padharo sa! Auto thaaro, kharcho thaaro.', 'Welcome! The auto is yours. So is the bill.'],
    ],
    full: [
      ['Kas ke pakdo. Pehli baar sabko lagta hai.', 'Hold tight. It hurts everybody the first time.'],
      ['Traffic izzat karta hai meri. Dekh, bhenchod.', 'The traffic respects me. Fucking watch.'],
    ],
    shareef: [['Traffic meri izzat karta hai. Dekhna.', 'The traffic respects me. You will see.']],
  },
  nearMiss: {
    both: [
      ['Ek inch bacha tha. Bahut hota hai.', 'We had an inch to spare. An inch is plenty.'],
      ['Maine usko dekha. Maaf kar diya.', 'I saw him. I have forgiven him.'],
      ['Mirror nahi dekhta. Dhyaan bhatakta hai.', "I don't look in the mirror. It distracts me."],
      ['Pinky patli hai. Isliye li thi.', "Pinky is slim. That's why I bought her."],
    ],
    full: [
      ['Phati? Meri bhi. Kisi ko batana mat.', 'Shat yourself? Me too. Tell nobody.', 'not empty'],
      ['Usne chutiya bola. Naam se jaanta hai mujhe.', 'He called me a fucker. So he knows me.'],
      ['Hat, lavde! Professional aa raha hai!', 'Move, dickhead! A professional is coming!'],
    ],
    shareef: [
      ['Darr gaye? Main bhi. Kisi ko batana mat.', 'Scared? Me too. Tell nobody.', 'not empty'],
      ['Usne mukka dikhaya. Fan hoga.', 'He shook his fist at me. Must be a fan.'],
    ],
  },
  bump: {
    both: [
      ['Uski galti thi. Woh wahan tha.', 'It was his fault. He was there.'],
      ['Dent? Putty bhar denge.', "A dent? We'll fill it with putty."],
      ['Yeh dent pehle se tha. Likh lo.', 'That dent was already there. Write it down.'],
      ['Pinky ne hello bola.', 'Pinky said hello.'],
    ],
    full: [
      ['Thoka nahi, lavde, bas chhua hai!', "I didn't bang it, dickhead, I only touched it!"],
      ['Bhenchod, kal hi paint karwaya tha!', 'Fuck! I had her painted yesterday!'],
    ],
    shareef: [
      ['Isko takkar nahi, mulaqaat kehte hain.', "That's not called a collision. It's a meeting."],
      ['Arey! Kal hi paint karwaya tha!', 'Oh no! I had her painted yesterday!'],
    ],
  },
  crash: {
    both: [
      ['Pinky theek hai. Bas shape nayi hai.', 'Pinky is fine. She just has a new shape.'],
      ['Sab theek? Nahi? Chalo, chalte hain.', 'Everyone all right? No? Right, off we go.'],
      ['Yeh map mein nahi tha.', "That wasn't on the map."],
      ['Iski toh kisht bhi baaki hai.', "I'm still paying her off."],
    ],
    full: [
      ['Kis chutiye ne road yahan rakhi?', 'Which fucker put a road here?'],
      ['Bhenchod, brake dabayi, horn baj gaya!', 'Fuck! I hit the brake and the horn answered!'],
      ['Pinky, bhenchod, maine baayein bola tha!', "Pinky, for fuck's sake, I said left!"],
    ],
    shareef: [
      ['Yahan road kisne rakhi?', 'Who put a road here?'],
      ['Pinky, maine baayein bola tha.', 'Pinky, I said left.'],
    ],
  },
  fruit: {
    both: [
      ['Ab juice ka thela laga lo.', 'Sell juice instead, from now on.'],
      ['Kela road pe kar kya raha tha?', 'What was the banana doing in the road?'],
      ['Pinky ko aam pasand hain.', 'Pinky likes mangoes.'],
    ],
    full: [['Thela hila tha, bhenchod! Kasam se!', 'The cart moved, fuck! I swear it moved!']],
    shareef: [
      ['Thela hila tha. Main gawaah hoon.', 'The cart moved. I am a witness.'],
      ['Yeh thela tha? Main [speed breaker] samjha.', 'That was a cart? I took it for a speed bump.'],
    ],
  },
  wrongSide: {
    both: [
      ['Main sahi hoon. Sadak ulti bani hai.', "I'm right. They built the road backwards."],
      ['Wrong side nahi, alternate side.', 'Not the wrong side. The alternate side.'],
    ],
    full: [
      ['Hato, bhosdiwalon! Kaam pe ja raha hoon!', "Move, motherfuckers! I'm at work here!"],
      ['Rule banane wala auto nahi chalata, bhenchod.', "Whoever made the rules doesn't drive a fucking auto."],
    ],
    shareef: [
      ['Rule banane wala auto nahi chalata.', "Whoever made the rules doesn't drive an auto."],
      ['Hato hato! Kaam pe ja raha hoon!', "Move, move! I'm at work here!"],
    ],
  },
  still: {
    both: [
      ['Ruka nahi hoon. Dheere chal raha hoon.', "I haven't stopped. I'm driving slowly."],
      ['Pinky ka mood nahi hai.', "Pinky isn't in the mood."],
    ],
    full: [
      ['Khada ho gaya! Auto! Auto ki baat hai!', "It's gone stiff! The auto! I mean the auto!"],
      ['Pinky, bhenchod, sabke saamne mat kar!', "Pinky, for fuck's sake, not in front of people!"],
    ],
    shareef: [['Pinky, sabke saamne mat kar!', 'Pinky, not in front of people!']],
  },
  speeding: {
    both: [
      ['Speedometer band hai. Kaisi speed?', "The speedometer's dead. So what speeding?"],
      ['Mudguard gir gaya. Halke ho gaye.', 'The mudguard fell off. We are lighter now.'],
    ],
    full: [
      ['Brake nahi lag rahi, bhenchod! Hato!', 'The brakes are gone, fuck! Out of the way!'],
      ['Aaj Pinky gaand phaad ke chalegi!', 'Today Pinky is going to fucking fly!'],
    ],
    shareef: [['Hato hato! Brake chhutti pe hai!', 'Move, move! The brakes are on holiday!']],
  },
  cow: {
    both: [
      ['Madam, pehle aap.', 'After you, madam.'],
      ['Gaay se panga, challan se mehnga.', 'Crossing a cow costs more than any fine.'],
    ],
    full: [['Gaay ko gaali nahi. Baaki sab chutiye.', 'Never swear at a cow. The rest are all fuckers.']],
    shareef: [['Inse main behas nahi karta.', "I don't argue with her."]],
  },
  baraat: {
    both: [
      ['Dulhe ko dekho. Aakhri baar hans raha hai.', "Look at the groom. That's his last smile."],
      ['Shagun do, side lo.', 'Give a wedding gift, get a lane.'],
    ],
    full: [['Iski raat ko bajegi, hamari abhi!', "He gets banged tonight. We're screwed right now!"]],
    shareef: [['Band inka, baja hamara!', 'They hired the band. We got played.']],
  },
  vip: {
    both: [
      ['Laal batti mere paas bhi hai. Brake ki.', 'I have a red light too. On my brakes.'],
    ],
    full: [['Bhosdike, ambulance ko toh jaane de!', 'At least let the ambulance through, fucker!']],
    shareef: [['Ambulance ko toh jaane do, sahab!', 'At least let the ambulance through, sir!']],
  },
  pothole: {
    both: [
      ['Isme mera ek pahiya hai. Pichhle saal ka.', "One of my wheels is down there. From last year."],
      ['Is gaddhe ka apna pin code hai.', 'That pothole has its own postcode.'],
    ],
    full: [['Bhenchod, gaddha road se bada hai!', 'Fuck, the hole is bigger than the road!']],
    shareef: [['Gaddha nahi, neeche wala flyover hai.', "Not a pothole. It's a flyover going down."]],
  },
  erickshaw: {
    both: [
      ['Log isko bhi gaadi bolte hain.', 'And people call that a vehicle.'],
    ],
    full: [['Toaster pe ghoom raha hai kya, lavde?', 'Are you driving a toaster, dickhead?']],
    shareef: [['Bhaiya, toaster road pe mat chalao!', "Don't drive a toaster on the road, brother!"]],
  },
  monkey: {
    both: [
      ['Yeh roz aata hai. Pass bana hua hai.', 'He comes every day. He has a travel pass.'],
      ['Isko kuch mat bolo. Union mein hai.', "Don't say anything to him. He's in the union."],
      ['Pinky ko gudgudi hoti hai. Utar ja.', 'That tickles Pinky. Get down.'],
    ],
    full: [['Utar, haraami! Chhat kiraye pe nahi hai!', 'Get off, you bastard! The roof is not for rent!']],
    shareef: [['Utar jao, bhai. Chhat kiraye pe nahi hai.', 'Get off, brother. The roof is not for rent.']],
  },
  scooter: {
    both: [
      ['Amateur hai. Ulta chalna bhi kala hai.', 'An amateur. Driving the wrong way is an art.'],
      ['Main karun toh style. Yeh toh galat hai.', "When I do it, it's style. This is just wrong."],
    ],
    full: [['Side mein, chutiye! Ulta main chalta hoon!', "Keep left, fucker! Wrong side is MY job!"]],
    shareef: [['Side mein! Ulta main chalta hoon!', 'Keep left! The wrong side is MY job!']],
  },
  haggle: {
    both: [
      ['Pachaas mein Mahal ki photo dikhaunga.', "For fifty I'll show you a photo of the palace.", 'not empty'],
      ['Petrol nal se nahi aata.', "Petrol doesn't come out of a tap.", 'not empty'],
    ],
    full: [
      ['Pachaas? Ghanta! Do sau, final.', 'Fifty? My arse! Two hundred, final.', 'not empty'],
      ['Pachaas mein sirf gaali milti hai, bhosdike.', 'For fifty all you get is insults, motherfucker.', 'not empty'],
    ],
    shareef: [['Pachaas mein sirf horn sunaunga.', "For fifty I'll only play you the horn.", 'not empty']],
  },
  quit: {
    both: [
      ['Kiraya? Arey, kiraya toh do!', 'The fare? Hey, what about the fare!'],
      ['Chappal reh gayi. Pinky rakh legi.', 'You left your sandal. Pinky will look after it.'],
      ['Jao paidal. Main road pe hi milunga.', "Walk, then. I'll see you on the road."],
    ],
    full: [['Bhaad mein jao! Kiraya deke jao!', 'Go to hell! But pay me first!']],
    shareef: [['Jao jao! Bas rating mat dena!', "Go, go! Just don't rate me!"]],
  },
  dare: {
    both: [
      ['Jagah thi. Main aa gaya.', 'There was room. I came in.'],
      ['Kaafila matlab lamba share auto.', 'A convoy is only a long shared auto.'],
    ],
    full: [['VIP hoon, bhenchod! Siren kharab hai bas!', "I'm a VIP, motherfucker! My siren's broken, that's all!"]],
    shareef: [['Main bhi VIP hoon! Siren kharab hai bas!', "I'm a VIP too! My siren's broken, that's all!"]],
  },
  'convoy-gap': { // two seconds to read it and steer, so two to five words, and always where the gap is
    both: [
      ['Peeche jagah! Abhi!', 'Gap behind us! Now!'],
      ['Peeche wala so gaya!', 'The one behind us fell asleep!'],
    ],
    full: [['Gap, bhenchod! Peeche!', 'A gap, fuck! Behind us!']],
    shareef: [['Gap hai! Peeche!', "There's a gap! Behind us!"]],
  },
  ambulance: { both: [ // the joke is on you or on the VIP, never on whoever is in it
    ['Iske liye main bhi rukta hoon.', 'For this one, even I stop.'],
    ['Pinky, side mein. Yeh zaroori hai.', 'Move over, Pinky. This one matters.'],
  ] },
  'ambulance-through': {
    both: [['Side di maine. Kisi ne dekha?', 'I gave way. Did anybody see?']],
    full: [['Main side deta hoon, bhenchod! Pata nahi tha!', 'I give way, fuck! I never knew!']],
    shareef: [['Main side bhi deta hoon! Pata nahi tha!', 'I even give way! I never knew!']],
  },
  'ambulance-held': { both: [['Yeh galti meri thi. Likh lo.', 'That one was my fault. Write it down.']] },
};
