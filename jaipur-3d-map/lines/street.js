// What the street shouts at you: other drivers, the fruit seller, the constable, and the chai uncles, who watch every crash and
// give marks. How a line is written: passengers.js.

// Everybody has somewhere to be and something breakable on the back
export const others = {
  nearMiss: {
    both: [
      ['Scooter pe paanch hain hum! Ek toh dekh!', 'There are five of us on this scooter! See ONE!'],
      ['Fridge hai peeche! Fridge! Itna bada!', "I've got a fridge on the back! A FRIDGE!"],
      ['Talaaq ki taareekh hai! Zinda pahunchna hai!', "I'm due at my divorce! I want to get there alive!"],
      ['Sadak tere baap ki hai?', 'Does your father own this road?'],
    ],
    full: [
      ['Marega kya, madarchod? Main bhi hoon yahan!', "Want to die, motherfucker? I'm here as well!"],
      ['Indicator, lavde! Woh peeli wali batti!', 'Your indicator, dickhead! The little yellow light!'],
      ['Mirror gaand mein laga rakha hai kya?', 'Do you keep your mirror up your arse?'],
      ['Saas baithi hai peeche, bhosdike! Phir se aa!', "Mother-in-law's on the back, fucker! Try again!"],
    ],
    shareef: [
      ['Teri maa ki [kasam], dekh ke chal!', "Swear on your mother you'll look where you go!"],
      ['Saas baithi hai peeche! Nishaana sudhaar!', "My mother-in-law's on the back! Work on your aim!"],
    ],
  },
  bump: {
    both: [
      ['Doodh tha! Ab paneer hai!', "That was milk! Now it's cheese!"],
      ['Paanch hazaar! Nahi? Achha, pachaas.', 'Five thousand! No? Fine, fifty.'],
      ['Neeche utar! ...Nahi, reh de. Tu bada hai.', "Get down here! ...No, stay there. You're big."],
    ],
    full: [
      ['Gaand mein ghusega kya, bhosdike?', 'Trying to climb up my arse, motherfucker?'],
      ['Fridge chalta tha, madarchod! Pehle!', 'The fridge used to work, motherfucker!'],
    ],
    shareef: [
      ['Fridge chalta tha! Pehle!', 'The fridge used to work!'],
    ],
  },
  crash: {
    both: [
      ['Insurance hai? Mere paas bhi nahi.', 'Got insurance? Me neither.'],
      ['Cake tha. Teen manzil ka.', 'It was a cake. Three storeys.'],
      ['Abhi showroom se nikaali thi! Abhi!', 'It just came out of the showroom! JUST!'],
    ],
    full: [
      ['Kis chutiye ne chaabi di isko?', 'Which fucker gave him the keys?'],
      ['Parking nahi hai, bhosdike, meri gaadi hai!', "It's not a parking spot, motherfucker, it's my car!"],
      ['Cake pe naam likha tha, madarchod! Naam!', 'That cake had a NAME on it, motherfucker!'],
    ],
    shareef: [
      ['Isko chaabi kisne di?', 'Who gave him the keys?'],
      ['Yeh parking nahi, meri gaadi hai!', "That's my car, not a parking spot!"],
    ],
  },
  wrongSide: {
    both: [
      ['Main bhi ulta hoon! Tu kahan se aa gaya?', "I'm on the wrong side too! Where did YOU come from?"],
      ['Reverse mein paida hua tha kya?', 'Were you born in reverse?'],
      ['Bhai, sadak ulti pakdi hai!', "You're holding the road upside down, brother!"],
    ],
    full: [
      ['Ulta kahan ghus raha hai, bhosdike?', 'Where are you sticking that, motherfucker?'],
      ['Wrong side, madarchod! WRONG! SIDE!', 'Wrong side, motherfucker! WRONG! SIDE!'],
    ],
    shareef: [
      ['Arey ulta! Ulta! Bilkul ulta!', 'Wrong way! Wrong! Completely wrong!'],
    ],
  },
  still: {
    both: [
      ['Barf hai peeche! Thi. Barf thi.', "I'm carrying ice! Was. It was ice."],
      ['Chal, green hai! Hara wala green!', "Go, it's green! The green kind of green!"],
      ['Thaaro auto hai ke bhaato?', 'Is that your auto, or a rock?'],
    ],
    full: [
      ['Horn sun raha hai ya gaand se bajaun?', 'Can you hear the horn, or shall I use my arse?'],
      ['Chal, bhosdike! Peshaab lagi hai!', 'Move, motherfucker! I need a piss!'],
    ],
    shareef: [
      ['Horn sunai deta hai? Dhol le aaun?', 'Can you hear the horn? Shall I fetch a drum?'],
      ['Hello? Koi hai andar?', 'Hello? Anybody in there?'],
    ],
  },
  speeding: {
    both: [
      ['Jaldi hai? Hospital left mein hai.', "In a hurry? The hospital's on the left."],
      ['Meri topi le gaya! Topi wapas de!', 'You took my hat! Give back my hat!'],
    ],
    full: [['Dheere, bhosdike! Ande hain! Teen sau!', 'Slowly, motherfucker! Eggs! Three hundred!']],
    shareef: [['Dheere! Ande hain! Teen sau!', 'Slowly! Eggs! Three hundred of them!']],
  },
  cow: {
    both: [['Gaay ke peeche main tha! Line mein aa!', 'I was behind the cow first! Join the queue!']],
  },
  baraat: {
    both: [['Naacho kam, hato zyada!', 'Less dancing, more moving!']],
    full: [['DJ ki maa ki [aawaaz], volume kam kar!', "Turn that fucking DJ's volume down!"]],
    shareef: [['DJ wale, mera engine sunai nahi deta!', "Hey DJ, I can't hear my own engine!"]],
  },
  vip: {
    both: [['Ek aadmi ke liye poora sheher late!', "One man, and the whole city's late!"]],
    full: [['Hamara time chutiya hai kya?', 'So our time is worth fuck all?']],
    shareef: [['Hamara time sale mein mila tha kya?', 'Did we get our time in a sale?']],
  },
  pothole: { both: [['Dekh ke! Andar ek scooter pehle se hai!', "Careful! There's a scooter in there already!"]] },
  erickshaw: {
    both: [['Beech mein ruka hai, jaise sadak kharidi ho!', 'Stops in the middle as if he bought the road!']],
    full: [['Brake light bhi bech di, bhosdike?', 'Did you sell your brake light too, motherfucker?']],
  },
  dare: { both: [['Auto wale mantri ji zindabad!', 'Long live the Minister of Autos!']] },
  ambulance: { both: [['Ambulance samose ke peeche phansi hai!', 'The ambulance is stuck behind a samosa trip!']] },
  'ambulance-through': { both: [['Auto ne side di! Photo lo!', 'An auto gave way! Take a photo!']] },
  'ambulance-held': {
    both: [['Siren tere liye baj raha hai! Hat!', 'That siren is for YOU! Move!']],
    full: [['Ambulance hai, madarchod! HAT!', "It's an ambulance, motherfucker! MOVE!"]],
    shareef: [['Ambulance hai! Sharam kar! HAT!', "It's an ambulance! Shame on you! MOVE!"]],
  },
};

// The man whose cart it is. What he says the second time is in memory.js
export const seller = {
  fruit: {
    both: [
      ['Mera thela! Beta doctor banne wala tha!', 'My cart! My son was going to be a doctor!'],
      ['Kilo ke paise dega ya thele ke?', 'Are you paying by the kilo or by the cart?'],
      ['Jo gira, tera! Do sau rupaye kilo!', 'You dropped it, you bought it! Two hundred a kilo!'],
    ],
    full: [
      ['Kele ki kasam, gaand tod doonga!', "I swear on my bananas, I'll break your arse!"],
      ['Mere santre, bhenchod! Mere santre!', 'My oranges, fuck! My oranges!'],
    ],
    shareef: [
      ['Kele ki kasam, chhodunga nahi!', "I swear on my bananas, you'll pay!"],
      ['Mere santre! Ek ek ka naam tha!', 'My oranges! Every one of them had a name!'],
    ],
  },
};

// He sees everything, mostly from the shade
export const constable = {
  nearMiss: {
    both: [['Dekh raha hoon main. Chai ke saath.', "I'm watching you. With tea."]],
    full: [['Abe saale, meri moochh hil gayi!', 'You sod, you moved my moustache!']],
    shareef: [['Dheere! Meri moochh hil gayi!', 'Slow down! You moved my moustache!']],
  },
  bump: {
    both: [['Chhoti takkar. Bada challan.', 'Small bump. Big fine.']],
    full: [['Chutiya samjha hai? Sab dekha maine!', 'Do you take me for a fucker? I saw it all!']],
    shareef: [['Sab dekha maine! Chai bhi gir gayi!', 'I saw it all! And I spilled my tea!']],
  },
  crash: {
    both: [
      ['Form bharo. Teen copy. Neeli pen.', 'Fill in the form. Three copies. Blue pen.'],
      ['Gaadi side mein. Jeb bhi side mein.', 'Pull over. Your wallet too.'],
    ],
    full: [
      ['Bhosdike, lunch time mein hi thokna tha?', 'You had to crash at lunchtime, motherfucker?'],
      ['Saale, ab report bhi likhni padegi!', 'You sod, now I have to write a report!'],
    ],
    shareef: [
      ['Lunch time mein hi thokna tha?', 'You had to crash at lunchtime?'],
      ['Ab report likhni padegi! Pen hai?', 'Now I have to write a report! Got a pen?'],
    ],
  },
  fruit: {
    both: [['Ek darjan kele. Saboot ke liye.', 'A dozen bananas, please. As evidence.']],
    full: [['Saboot mat kha, chutiye!', "Don't eat the evidence, fucker!"]],
    shareef: [['Saboot khaana mana hai. Mere alawa.', 'Nobody eats the evidence. Except me.']],
  },
  wrongSide: {
    both: [
      ['Wrong side pe right aadmi mil gaya.', 'On the wrong side you met the right man.'],
      ['Challan padosi ko jaayega. Phir bhi, dega tu.', 'The fine goes to your neighbour. You still pay.'],
      ['Kathe jaave hai, bhaya? Paachho aa!', 'Where are you off to, brother? Come back!'],
    ],
    full: [['Ulta aa raha hai, bhosdike? Mere saamne?', 'Wrong way, motherfucker? In front of me?']],
    shareef: [['Arrow dekha tha? Bada sa? Safed?', 'Did you see the arrow? The big one? White?']],
  },
  still: {
    both: [
      ['Hato, yeh meri jagah hai. Chhaon wali.', "Move, that's my spot. The shady one."],
    ],
    full: [['Hata le, warna challan gaand pe chipkaunga!', "Move it, or I'll stick the fine on your arse!"]],
    shareef: [['Hata le, warna challan maathe pe chipkaunga!', "Move it, or I'll stick the fine on your forehead!"]],
  },
  speeding: {
    both: [
      ['Camera band tha. Ek baar phir karo.', 'The camera was off. Do that again.'],
      ['Speed gun nahi hai. Andaaza: bahut.', 'I have no speed gun. My estimate: lots.'],
    ],
    full: [['Marne ki jaldi, saale? Form bharna padega.', 'In a hurry to die, you sod? There is a form for that.']],
    shareef: [['Marne ki itni jaldi? Form bharna padega.', 'In a hurry to die? There is a form for that.']],
  },
  cow: { both: [['Gaay ka challan nahi hota. Tera hota hai.', "I can't fine the cow. I can fine you."]] },
  baraat: { both: [['Baraat legal hai. Tu nahi.', "The wedding is legal. You're not."]] },
  vip: {
    both: [
      ['Ruko! Sahab samosa lene ja rahe hain.', 'Stop! Sir is on his way to get samosas.'],
      ['Do minute. Yaani bees.', 'Two minutes. Meaning twenty.'],
    ],
    full: [['Hil mat, bhosdike, sahab aa rahe hain!', "Don't move, motherfucker, sir is coming!"]],
    shareef: [['Hilna mat! Palak bhi mat jhapakna!', "Don't move! Don't even blink!"]],
  },
  pothole: { both: [['Gaddhe ka challan kiske naam kaatun?', 'And who do I fine for the pothole?']] },
  monkey: { both: [['Bandar mera nahi hai. Bas jaan-pehchaan hai.', "He's not my monkey. We just know each other."]] },
  scooter: { both: [['Aaj ek saath do. Pen ki ink khatam hogi.', "Two of you at once. I'll run out of ink."]] },
  erickshaw: { both: [['Rukna mana hai. Chalna bhi. Jao.', 'No stopping. No going either. Off you go.']] },
  haggle: {
    both: [
      ['Receipt chahiye? Toh mehnga padega.', 'You want a receipt? That costs more.'],
      ['Online bharoge? Server down hai.', "You want to pay online? The server's down."],
      ['Do hazaar. Ya phir... woh chai garam hai?', 'Two thousand. Or... is that tea hot?'],
    ],
    full: [['Sabzi mandi samjha hai kya, chutiye?', 'Do you think this is a vegetable market, fucker?']],
    shareef: [['Yeh sarkaar hai, sabzi mandi nahi.', 'This is the government, not a vegetable market.']],
  },
  dare: {
    both: [
      ['Yeh kiska mantri hai?', 'Whose minister is this one?'],
      ['Salute kar diya maine. Auto ko.', 'I saluted. An auto.'],
    ],
    full: [['Nikal, bhosdike! Meri naukri jaayegi!', "Get out, motherfucker! I'll lose my job!"]],
    shareef: [['Nikal wahan se! Meri naukri jaayegi!', "Get out of there! I'll lose my job!"]],
  },
  ambulance: { both: [['VIP rukega! ...Yeh maine kya bol diya.', 'The VIP will wait! ...What have I just said.']] },
  'ambulance-through': { both: [['Challan nahi. Aaj salaam.', 'No fine. Today, a salute.']] },
  'ambulance-held': {
    full: [['Iski rishwat nahi chalegi, bhosdike.', 'No bribe gets you out of this, motherfucker.']],
    shareef: [['Iski rishwat nahi chalegi.', 'No bribe gets you out of this one.']],
  },
};

export const uncles = {
  nearMiss: {
    both: [
      ['Chhoot gaya! Paise wapas!', 'He missed! I want my money back!'],
      ['Bachega nahi. Shart? Ek chai.', "He won't last. Bet you a tea."],
      ['Arey bhaya, kai kar ryo hai?', 'Hey, brother, what are you doing?'],
    ],
    full: [['Bach gaya haraami. Shart haar gaya main.', 'The bastard made it. I lost my bet.']],
    shareef: [['Bach gaya! Main shart haar gaya!', 'He made it! I lost my bet!']],
  },
  bump: {
    both: [['Chhota tha. Ginti mein nahi aayega.', "Too small. That one doesn't count."]],
    full: [['Itna chhota? Biwi bhi yahi kehti hai.', 'That small? My wife says the same.']],
    shareef: [['Isse zor se toh main biscuit dubaata hoon.', 'I dunk my biscuits harder than that.']],
  },
  crash: {
    both: [
      ['Dus mein se saat. Landing kamzor thi.', 'Seven out of ten. The landing was weak.'],
      ['Hamare zamane mein isse achha thokte the.', 'In our day we crashed better than this.'],
      ['Kal wala behtar tha. Usme awaaz thi.', "Yesterday's was better. It had more sound."],
      ['Dheere chaal, bhaya! Ghar koni jaano?', "Slowly, brother! Don't you want to get home?"],
    ],
    full: [
      ['Chutiya hai, par consistent hai.', "He's a fucker, but a consistent one."],
      ['Maa chud gayi auto ki. Do chai aur.', "Well, that auto's fucked. Two more teas."],
      ['Itni khaali road, chutiye ne phir bhi thoka!', 'All that empty road, and the fucker still hit!'],
      ['Bhosdike ko trophy do, chaabi mat do.', 'Give the fucker a trophy. Not the keys.'],
    ],
    shareef: [
      ['Kharab chalata hai, par roz chalata hai.', 'He drives badly, but he does it every day.'],
      ['Auto gaya. Do chai aur.', 'There goes the auto. Two more teas.'],
      ['Itni khaali road, phir bhi thok diya!', 'All that empty road, and he still hit something!'],
      ['Isko trophy do, chaabi mat do.', 'Give him a trophy. Not the keys.'],
    ],
  },
  fruit: {
    both: [
      ['Ek kela idhar bhi phenk!', 'Throw a banana over here too!'],
    ],
    full: [['Saale ne thela bhi pel diya!', 'The sod fucked the cart too!']],
    shareef: [['Thela bhi nahi chhoda isne!', "He didn't even spare the cart!"]],
  },
  wrongSide: {
    both: [['Raasta ulta hai, iraade seedhe hain.', 'Wrong way, but his heart is in the right place.']],
    full: [['Ulta ja raha hai chutiya. Chai pakad.', "The fucker's going the wrong way. Hold my tea."]],
    shareef: [['Ulta ja raha hai. Chai pakad.', "He's going the wrong way. Hold my tea."]],
  },
  still: {
    both: [
      ['Yeh toh humse bhi nikamma nikla.', "He's even lazier than us."],
      ['Kai hoyo? Petrol khatam?', 'What happened? Out of petrol?'],
    ],
    full: [['Khada hai, par kisi kaam ka nahi.', "It's standing up, but it's no use to anyone."]],
    shareef: [['Isko koi hawa do. Diye ki tarah bujh gaya.', 'Give him some air. He went out like a lamp.']],
  },
  speeding: {
    both: [['Jaane do. Khamba rok lega.', 'Let him go. A lamp post will stop him.']],
    full: [['Gaand mein rocket hai iske.', 'He has a rocket up his arse.']],
    shareef: [['Iski chai mein petrol tha kya?', 'Was there petrol in his tea?']],
  },
  cow: { both: [
    ['Gaay jeetegi. Hamesha jeetti hai.', 'The cow will win. She always wins.'],
    ['Gaay mhaari koni, sadak gaay ri hai.', "The cow isn't ours. The road is hers."],
  ] },
  baraat: { both: [['Khaana kab khulega, yeh batao.', 'Just tell us when the food opens.']] },
  vip: { both: [['Pachaas saal mein road aaj dhuli hai.', "It's the first time in fifty years they washed it."]] },
  pothole: { both: [['Yeh gaddha humse bhi purana hai.', 'That pothole is older than we are.']] },
  monkey: { both: [['Bandar ne achha chalaya hota.', 'The monkey would have driven better.']] },
  erickshaw: { both: [['Shart laga, ab ulta jaayega.', "Bet you he'll go backwards next."]] },
  dare: { both: [['Isko vote dunga main.', "He's got my vote."]] },
  'ambulance-through': { both: [['Mantri ruka, ambulance gayi. Sahi hai.', "The minister waited, the ambulance didn't. Good."]] },
  'ambulance-held': { both: [['Takkar pe number dete hain. Is pe nahi.', 'We give marks for crashes. Not for this.']] },
};
