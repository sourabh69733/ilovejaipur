// What the street shouts at you: other drivers and stall keepers, the constable, and the chai uncles, who watch every crash and
// give marks. How a line is written: passengers.js.

export const others = {
  nearMiss: {
    both: [
      ['Ghar pe bol ke nikla hai kya?', 'Did you say goodbye at home?'],
      ['Driving school se paise wapas maang!', 'Ask your driving school for a refund!'],
      ['Sadak tere baap ki hai?', 'Does your father own this road?'],
      ['Auto hai, helicopter nahi!', "It's an auto, not a helicopter!"],
    ],
    full: [
      ['Marega kya, madarchod?', 'Do you want to die, motherfucker?'],
      ['Behen ke lode, indicator de!', 'Indicate, you fucking dickhead!'],
      ['Gaand mein mirror laga hai kya?', 'Is your mirror up your arse?'],
      ['Bhosdike, road pe naya hai?', 'New to roads, motherfucker?'],
    ],
    shareef: [
      ['Teri maa ki [kasam], dekh ke chal!', "Swear on your mother you'll look where you go!"],
      ['Teri [gaadi] ka number likh liya hai!', "I've written down your number plate!"],
    ],
  },
  bump: {
    both: [
      ['Side mein laga, hero.', 'Pull over, hero.'],
      ['Paanch hazaar! Nahi? Achha, pachaas.', 'Five thousand! No? Fine, fifty.'],
      ['Neeche utar! ...Nahi, reh de. Tu bada hai.', "Get down here! ...No, stay there. You're big."],
    ],
    full: [
      ['Gaand mein ghusega kya, bhosdike?', 'Trying to climb up my arse, motherfucker?'],
      ['Utar neeche, madarchod, dekhta hoon!', "Get down here, motherfucker, and we'll see!"],
    ],
    shareef: [
      ['Dikki mein baithna hai kya?', 'Did you want to sit in my boot?'],
      ['Itna pyaar hai toh gale lag ja!', 'If you like me that much, just hug me!'],
    ],
  },
  crash: {
    both: [
      ['Insurance hai? Mere paas bhi nahi.', 'Got insurance? Me neither.'],
      ['Abhi showroom se nikaali thi!', 'It just came out of the showroom!'],
      ['Mere jeeja ji police mein hain!', 'My brother-in-law is in the police!'],
    ],
    full: [
      ['Maa chod di gaadi ki, madarchod!', "You've fucked my car, motherfucker!"],
      ['Kis chutiye ne chaabi di isko?', 'Which fucker gave him the keys?'],
      ['Bhosdike, parking nahi, meri gaadi hai!', "That's my car, motherfucker, not a parking spot!"],
    ],
    shareef: [
      ['Isko chaabi kisne di?', 'Who gave him the keys?'],
      ['Yeh parking nahi, meri gaadi hai!', "That's my car, not a parking spot!"],
    ],
  },
  fruit: { // the man whose cart it was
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
  wrongSide: {
    both: [
      ['Reverse mein paida hua tha kya?', 'Were you born in reverse?'],
      ['Bhai, sadak ulti pakdi hai!', "You're holding the road upside down, brother!"],
    ],
    full: [
      ['Ulta kahan ghus raha hai, bhosdike?', 'Where are you sticking that, motherfucker?'],
      ['Wrong side, madarchod! WRONG! SIDE!', 'Wrong side, motherfucker! WRONG! SIDE!'],
    ],
    shareef: [
      ['Arey ulta! Ulta! Bilkul ulta!', 'Wrong way! Wrong! Completely wrong!'],
      ['Sasural se bhaag raha hai kya?', 'Are you running away from the in-laws?'],
    ],
  },
  still: {
    both: [
      ['Hat! Sadak hai, sasural nahi!', "Move! It's a road, not your in-laws' house!"],
      ['Chal, green hai! Hara wala green!', "Go, it's green! The green kind of green!"],
      ['Thaaro auto hai ke bhaato?', 'Is that your auto, or a rock?'],
    ],
    full: [
      ['Horn sun raha hai ya gaand se bajaun?', 'Can you hear the horn, or shall I use my arse?'],
      ['Aage badh, bhosdike!', 'Move it, motherfucker!'],
      ['Lavde, road pe so gaya kya?', 'Fallen asleep in the road, dickhead?'],
    ],
    shareef: [
      ['Horn sun raha hai ya dhol bajaun?', 'Can you hear the horn, or shall I fetch a drum?'],
      ['Hello? Koi hai andar?', 'Hello? Anybody in there?'],
    ],
  },
  speeding: {
    both: [
      ['Jaldi hai? Hospital left mein hai.', "In a hurry? The hospital's on the left."],
      ['Speed breaker bhi darr gaya!', 'You even scared the speed bump!'],
    ],
    full: [['Dheere, bhosdike! Chaand pe jaana hai?', 'Slow down, motherfucker! Going to the moon?']],
    shareef: [['Dheere! Muft ka khaana bant raha hai kya?', 'Slow down! Is there free food somewhere?']],
  },
  cow: {
    both: [['Gaay ke peeche main tha! Line mein aa!', 'I was behind the cow first! Join the queue!']],
    full: [['Gaay ko horn deta hai, chutiye?', 'Honking at a cow, you fucker?']],
    shareef: [['Gaay ko horn? Tameez hai ya nahi?', 'Honking at a cow? Where are your manners?']],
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
    full: [['Chutiya samjha hai? Sab dekha maine!', 'You think I was born fucking yesterday? I saw it!']],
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
      ['Yahan rukna mana hai. Mere siwa.', 'No stopping here. Except for me.'],
    ],
    full: [['Hata le, ya gaand pe challan chipkaun?', "Move it, or I'll stick the fine on your arse!"]],
    shareef: [['Hata le, ya maathe pe challan chipkaun?', "Move it, or I'll stick the fine on your forehead!"]],
  },
  speeding: {
    both: [
      ['Camera band tha. Ek baar phir karo.', 'The camera was off. Do that again.'],
      ['Speed gun nahi hai. Andaaza: bahut.', 'I have no speed gun. My estimate: lots.'],
    ],
    full: [['Itna tez kahan gaand marane ja raha hai?', 'Where the fuck are you going at that speed?']],
    shareef: [['Itna tez? Sasural mein halwa bana hai?', 'So fast? Did the in-laws make dessert?']],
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
  erickshaw: { both: [['Rukna mana hai. Chalna bhi. Jao.', 'No stopping. No going either. Off you go.']] },
  haggle: {
    both: [
      ['Receipt chahiye? Toh mehnga padega.', 'You want a receipt? That costs more.'],
      ['Online bharoge? Server down hai.', "You want to pay online? The server's down."],
      ['Do hazaar. Ya phir... woh chai garam hai?', 'Two thousand. Or... is that tea hot?'],
    ],
    full: [['Sabzi mandi samjha hai kya, chutiye?', 'Do you think this is a vegetable market, fucker?']],
    shareef: [['Sabzi mandi samjha hai kya?', 'Do you think this is a vegetable market?']],
  },
};
