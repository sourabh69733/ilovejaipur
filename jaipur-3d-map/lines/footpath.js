// What is said on the footpath and in the squares, where you drive through the stalls. How a line is written: passengers.js. First
// who it is, then the moment as footpath/ calls it, without 'footpath-' in front. The fruit cart is not here: it is the 'fruit' of
// the other files, so that the seller knows you from the road.
//
// Whoever loses the stall is angry about something small. The uncles give marks, you see nothing wrong, and nobody is ever hurt.
export const footpath = {
  /* ---------- whose stall it is ---------- */
  chaiwala: {
    chai: {
      both: [
        ['Kettle upar hai! Kettle wapas kar!', 'The kettle is up there! Give me my kettle!'],
        ['Chaalis cup udhaar the. Khaata bhi gaya!', 'They owe me for forty cups. The book is gone too!'],
      ],
      full: [['Drive-through nahi hai yeh, bhosdike!', 'This is not a drive-through, motherfucker!']],
      shareef: [['Drive-through nahi hai yeh!', 'This is not a drive-through!']],
    },
  },
  clothier: {
    cloth: {
      both: [
        ['Pehle rang toh pasand kar leta!', 'You could have picked a colour first!'],
        ['Fixed price! Auto ke liye bhi!', 'Fixed price! For autos too!'],
      ],
      full: [['Dekhna tha toh utar ke dekh, bhosdike!', 'If you want to look, get out and look, motherfucker!']],
      shareef: [['Dekhna tha toh utar ke dekhte!', 'If you want to look, get out and look!']],
    },
    sari: { both: [['Paanch meter hai! Poora wapas chahiye!', "That's five metres! I want all five back!"]] },
  },
  porter: {
    crates: {
      both: [
        ['Likha tha: sambhaal ke. Padhna nahi aata?', "It said: handle with care. Can't you read?"],
      ],
      full: [['Unloading main karta hoon, chutiye!', 'Unloading is MY job, fucker!']],
      shareef: [['Unloading mera kaam hai!', 'Unloading is MY job!']],
    },
    hen: { both: [['Meri murgi! Kidnap! Kidnap!', 'My hen! Kidnapped! Kidnapped!']] },
  },
  potter: {
    pots: {
      both: [
        ['Chaalis saal ke matke the! CHAALIS!', 'That was forty years of pots! FORTY!'],
        ['Ungli se baja ke dekhte hain! Auto se nahi!', 'You test a pot with your finger! Not with an auto!'],
      ],
      full: [['Haath se banaye the, madarchod! Haath se!', 'I made them by hand, motherfucker! By HAND!']],
      shareef: [['Ek ek haath se banaya tha! Haath se!', 'I made every one by hand! By HAND!']],
    },
    'last-pot': {
      full: [['Woh bhi? Bhenchod, WOH BHI?', 'That one too? Fuck, THAT ONE TOO?']],
      shareef: [['Woh bhi? WOH BHI?', 'That one too? THAT ONE TOO?']],
    },
  },
  sabziwali: {
    sabzi: {
      both: [
        ['Dhaniya free deti hoon. Baaki ke paise de!', 'The coriander is free. Now pay for the rest!'],
      ],
      full: [['Lauki se maarungi, kamine! Sabse lambi se!', "I'll hit you with a gourd, you sod! The longest one!"]],
      shareef: [['Lauki se maarungi! Sabse lambi wali se!', "I'll hit you with a gourd! The longest one!"]],
    },
  },
  puriwala: {
    panipuri: {
      both: [
        ['Ek plate mein chhe aati hain! Chhe!', 'A plate is six! SIX!'],
        ['Teekha ya meetha? Pehle bolna tha!', 'Spicy or sweet? You should have said!'],
      ],
      full: [['Line mein lag, bhosdike! Sab lagte hain!', 'Join the queue, motherfucker! Everybody does!']],
      shareef: [['Line mein lago! Sab lagte hain!', 'Join the queue! Everybody does!']],
    },
  },
  shoeman: {
    mojris: {
      both: [
        ['Number toh bata! Saat ya aath?', 'At least tell me your size! Seven or eight?'],
        ['Baarah jodi thi. Ab sab single hain.', 'They were twelve pairs. Now they are all single.'],
      ],
      full: [['Joota chahiye tha? Le, bhosdike! LE!', 'You wanted a shoe? HERE, motherfucker! HERE!']],
      shareef: [['Joota chahiye tha? Le! Sab le!', 'You wanted a shoe? HERE! Have them all!']],
    },
    chappal: {
      both: [['Yeh free hai! Meri taraf se!', "That one's free! With my love!"]],
      full: [['Yeh meri thi, madarchod! Wapas phenk!', 'That was MINE, motherfucker! Throw it back!']],
      shareef: [['Yeh meri thi! Wapas phenk!', 'That was MINE! Throw it back!']],
    },
  },
  quilter: {
    quilts: {
      both: [
        ['Ab razai nahi, baadal bech raha hoon.', "I don't sell quilts now. I sell clouds."],
      ],
      full: [['Thand lag rahi thi kya, bhosdike?', 'Were you feeling cold, motherfucker?']],
      shareef: [['Thand lag rahi thi kya?', 'Were you feeling cold?']],
    },
  },
  feeder: { // she feeds the pigeons
    pigeons: {
      both: [['Ek ek ko naam se bulaya tha maine!', 'I had called every one of them by name!']],
      full: [['Kabootar uda diye, kamine! Ab daana tu kha!', 'You scared them off, you sod! Now YOU eat the grain!']],
      shareef: [['Kabootar uda diye! Ab daana tu kha!', 'You scared them off! Now YOU eat the grain!']],
    },
  },
  tubwala: {
    cart: {
      both: [
        ['Ruk! Tu nahi, thela! RUK!', 'Stop! Not you, the cart! STOP!'],
        ['Har maal pachaas! Udta hua bhi!', 'Everything fifty rupees! The flying ones too!'],
      ],
      full: [['Thela tujhse achha chal raha hai, chutiye!', 'My cart drives better than you, fucker!']],
      shareef: [['Thela tujhse achha chal raha hai!', 'My cart drives better than you!']],
    },
  },
  balloonman: {
    balloons: {
      both: [
        ['Gubbare le lo! ...Upar aake le lo!', 'Balloons! ...Come up here and get them!'],
      ],
      full: [['Dekh, bhosdike! Main ud raha hoon! UD!', 'Look, motherfucker! I am flying! FLYING!']],
      shareef: [['Arey dekho! Main ud raha hoon! UD!', 'Hey, look! I am flying! FLYING!']],
    },
  },
  walker: { // whoever had to jump
    dive: {
      both: [['Footpath hai! FOOT! PATH!', "It's a footpath! FOOT! PATH!"]],
      full: [['Yahan bhi auto, madarchod? Yahan bhi?', 'Autos here too, motherfucker? Here TOO?']],
      shareef: [['Yahan bhi auto? Yahan bhi?', 'Autos here too? Here TOO?']],
    },
    hang: {
      full: [['Zameen kahan gayi, bhenchod?', "Where's the fucking ground gone?"]],
      shareef: [['Zameen kahan gayi?', 'Where has the ground gone?']],
    },
    fist: {
      full: [['Ruk, bhosdike! Chappal dhoondhne de!', 'Wait, motherfucker! Let me find my sandal!']],
      shareef: [['Ruk! Chappal dhoondhne de!', 'Wait! Let me find my sandal!']],
    },
  },

  /* ---------- the street ---------- */
  others: { // whose scooters they are
    scooter: {
      full: [['Parking bhi safe nahi hai, bhenchod?', "Fuck, so even parking isn't safe?"]],
      shareef: [['Parking bhi safe nahi hai?', "So even parking isn't safe?"]],
      both: [['Main sirf doodh lene gaya tha!', 'I only went in to get milk!']],
    },
    dominoes: {
      full: [['Meri sabse aakhri mein thi, madarchod!', 'Mine was the last in the row, motherfucker!']],
      shareef: [['Meri sabse aakhri mein thi!', 'Mine was the last in the row!']],
    },
  },
  constable: {
    hen: { both: [['Chhat pe sawaari mana hai. Murgi bhi.', 'No passengers on the roof. Hens included.']] },
    dominoes: { both: [['Ek form mein itne naam nahi aate.', "One form doesn't have room for all these names."]] },
    balloons: { both: [['Hawa mera area nahi hai.', "The air isn't my district."]] },
    dive: { both: [['Footpath paidal walon ka hai. Aur mera.', 'Footpaths are for people on foot. And for me.']] },
  },
  uncles: {
    chai: { // the one stall that they do mind
      both: [
        ['Ab number nahi. Ab chappal milegi.', 'No marks this time. This time you get my sandal.'],
        ['Meri chai bach gayi. Dukaan nahi.', 'My tea is safe. The stall is not.'],
      ],
      full: [['Koi aur dukaan thokta, chutiye! Yeh nahi!', 'Any other stall, fucker! Not THIS one!']],
      shareef: [['Koi aur dukaan thokta! Yeh nahi!', 'Any other stall! Not THIS one!']],
    },
    cloth: { both: [['Meri biwi se jaldi pasand kar li.', 'He chose faster than my wife does.']] },
    hen: { both: [['Murgi ne auto kiya. Meter se gayi hogi.', 'The hen took an auto. By the meter, I expect.']] },
    pots: { both: [['Awaaz mein dam tha. Das mein se nau.', 'That had a good sound to it. Nine out of ten.']] },
    'last-pot': { both: [['Takkar se bach gaya. Sadme se gaya.', 'It survived the crash. The shock killed it.']] },
    sabzi: { both: [['Tamatar itne mehnge, aur yeh uda raha hai!', "The price of tomatoes, and he's juggling them!"]] },
    panipuri: { both: [['Muh khula tha mera. Ek seedhi andar.', 'I had my mouth open. One went straight in.']] },
    chappal: { both: [['Kya nishaana hai! Olympic bhejo isko!', 'What a throw! Send him to the Olympics!']] },
    quilts: { both: [['Jaipur mein barf! Pachaas saal baad!', 'Snow in Jaipur! After fifty years!']] },
    scooter: { both: [['Ek giri. Ab poori line dekho.', 'One down. Now watch the whole row.']] },
    dominoes: { both: [['Ruko... ruko... woh bhi. Shabaash!', 'Wait... wait... that one too. Well done!']] },
    pigeons: { both: [['Topi pehen lo. Sab.', 'Hats on, everybody.']] },
    cart: { both: [['Thele ne indicator diya tha. Isne nahi.', 'The cart indicated. He did not.']] },
    cards: { // it is their game
      both: [
        ['Mere paas teen ikke the! TEEN!', 'I had three aces! THREE!'],
        ['Achha hua. Main haar raha tha.', 'Just as well. I was losing.'],
      ],
      full: [['Baazi palat di, bhenchod! Sach mein!', 'He turned the game over, fuck! Really over!']],
      shareef: [['Baazi palat di isne! Sach mein!', 'He turned the game over! Really over!']],
    },
    balloons: { both: [['Iska dhandha upar jaa raha hai.', 'His business is looking up.']] },
    dive: { both: [['Kya dive hai! Goalkeeper hai kya?', 'What a dive! Is he a goalkeeper?']] },
    hang: { both: [['Upar se nikal gaya. Toll bach gaya.', 'He went over the top. That saves the toll.']] },
    fist: { both: [['Ek haath mein mukka, doosre mein samosa.', 'A fist in one hand, a samosa in the other.']] },
  },
  driver: {
    chai: { both: [['Do chai. Parcel.', 'Two teas. To go.']] },
    cloth: { both: [['Pinky ne shopping kar li.', 'Pinky has done her shopping.']] },
    sari: {
      full: [['Bhenchod, raat ho gayi kya?', 'Fuck, is it night already?']],
      shareef: [['Arey, raat ho gayi kya?', 'Oh, is it night already?']],
    },
    crates: { both: [['Delivery ho gayi. Sign kar do.', 'Delivered. Sign here, please.']] },
    hen: { both: [['Madam, ande diye toh aadhe mere.', 'If you lay any eggs, madam, half are mine.']] },
    pots: { both: [['Ab yeh antique hai. Daam badha do.', "Now it's antique. Put the price up."]] },
    'last-pot': { both: [['Yeh maine nahi kiya. Yeh khud gaya.', "That wasn't me. That one jumped."]] },
    sabzi: { both: [['Pyaaz kaati nahi, phir bhi ro rahe hain.', 'I cut no onions, and they are crying anyway.']] },
    panipuri: { both: [['Bhaiya, ek sookhi bhi dena.', 'And the dry one at the end, please, brother.']] },
    mojris: { both: [['Pinky ke teen pair hain. Dedh jodi dena.', 'Pinky has three feet. One and a half pairs, please.']] },
    chappal: { both: [['Chhat pe chappal. Ab nazar nahi lagegi.', 'A sandal on the roof. That keeps bad luck off.']] },
    quilts: { both: [['Pinky ko airbag mil gaya.', 'Pinky has got her airbag.']] },
    scooter: { both: [['Maine sirf uska mirror chhua tha.', 'I only touched its mirror.']] },
    dominoes: { both: [['Ek maine giraayi. Baaki dosti mein gayi.', 'I knocked over one. The rest fell out of friendship.']] },
    pigeons: { both: [['Samajhdaar hain. Side dena jaante hain.', 'Sensible birds. They know how to give way.']] },
    cart: { both: [['Race laga raha hai. Haarega.', 'It wants to race me. It will lose.']] },
    cards: { both: [['Main sirf shuffle kar raha tha.', 'I was only shuffling.']] },
    balloons: { both: [['Udta main bhi hoon. Do inch.', 'I fly as well. Two inches.']] },
    dive: { both: [['Dekha? Sab mujhe jagah dete hain.', 'See? Everybody makes room for me.']] },
    hang: { both: [['Flyover ka kaam shuru ho gaya.', 'So they have started on the flyover.']] },
  },

  /* ---------- in the back ---------- */
  rider: {
    chai: { both: [['Chai mil gayi. Kaan mein.', 'I got my tea. In my ear.']] },
    cloth: { both: [['Hum sirf dekh rahe the, bhaiya!', 'We were only looking, brother!']] },
    sari: { both: [['Auto ne ghoonghat kar liya!', 'The auto has put its veil on!']] },
    crates: { both: [['Khaali the na? Bol do khaali the.', 'They were empty, right? Say they were empty.']] },
    hen: {
      full: [['Murgi bhi hans rahi hai hum pe, bhenchod!', 'Even the hen is laughing at us, fuck!']],
      shareef: [['Murgi bhi hum pe hans rahi hai!', 'Even the hen is laughing at us!']],
    },
    pots: { both: [['Pyaas lagi thi toh bol dete!', 'If you were thirsty, you could have said so!']] },
    sabzi: { both: [['Kiraye mein sabzi bhi aa gayi.', 'The fare includes vegetables now.']] },
    panipuri: {
      full: [['Aankh mein teekha paani, bhenchod!', 'Spicy water in my eye, motherfucker!']],
      shareef: [['Aankh mein teekha gaya! Meetha daalo!', 'The spicy water got in my eye! Add the sweet!']],
    },
    mojris: { both: [['Ek joota godi mein gira. Mera size hai.', "One landed in my lap. It's my size."]] },
    quilts: { both: [['Bas yahin rok do. Neend aa rahi hai.', "Just stop here. I'm getting sleepy."]] },
    scooter: { both: [['Bechare ne lock bhi lagaya tha.', 'The poor man had even locked it.']] },
    dominoes: { both: [['Peeche mat dekho. Abhi bhi gir rahi hain.', "Don't look back. They're still falling."]] },
    pigeons: {
      full: [['Kabootar ne hag diya, bhenchod! Mujh pe!', 'A pigeon has shat, fuck! On ME!']],
      shareef: [['Muh band rakhna! Upar kabootar hain!', 'Keep your mouth shut! Pigeons overhead!']],
    },
    cart: { both: [['Thela overtake kar raha hai! Tez chala!', "The cart's overtaking us! Faster!"]] },
    cards: { both: [['Ek badshah meri godi mein hai.', 'There is a king in my lap.']] },
    balloons: { both: [['Upar dekho! Nahi, TUM aage dekho!', 'Look up! No, YOU look ahead!']] },
    dive: { both: [['Sadak udhar hai! UDHAR!', "The road's over there! THERE!"]] },
    fist: { both: [['Sorry bol do. Door se.', 'Say sorry. From far away.']] },
  },
  aunty: {
    sari: { both: [['Phaadna mat! Fall lagi hui hai!', "Don't tear it! The hem's already sewn!"]] },
    hen: { both: [['Ande diye kya? Upar dekh ke bata.', 'Has she laid any eggs? Look up there and tell me.']] },
    panipuri: { both: [['Meethi wali meri taraf phenkna!', 'Throw the sweet ones over to me!']] },
    pigeons: { both: [['Ek meri wig mein ghus gaya!', 'One of them has moved into my wig!']] },
    sabzi: { both: [['Ruk! Bhaav toh poochne de!', 'Stop! Let me ask the price first!']] },
  },
  office: {
    quilts: { both: [['Sir, awaaz dabi hui hai? Razai hai, sir.', "I sound muffled, sir? It's a quilt, sir."]] },
  },
  student: {
    hen: { both: [['Pakad le, bhai! Hostel mein dinner ho gaya!', "Catch her, bro! That's dinner at the hostel!"]] },
  },
  groom: {
    mojris: { both: [['Joote mil gaye! Saaliyon se pehle!', "I've got shoes! Before the bride's sisters did!"]] },
    pigeons: { both: [['Sherwani safed nahi thi. Ab hai.', "My suit wasn't white before. It is now."]] },
  },
  tourist: {
    chai: { both: [['I only asked where the tea was.', 'Now I know.']] },
    cloth: { both: [['Do you have it in a medium?', 'It was on the bonnet.']] },
    sari: { both: [['Somebody has turned the city off.', 'It smells of new cloth.']] },
    crates: { both: [['Do you always unpack like this?', 'It is very quick.']] },
    hen: { both: [['The hen seems to know the way.', 'She is the only one.']] },
    pots: { both: [['Is this the pottery class?', 'I think I passed.']] },
    'last-pot': { both: [['Oh! I was holding my breath for that one.', 'So was the whole street.']] },
    sabzi: { both: [['A pumpkin overtook us.', 'On the inside.']] },
    panipuri: { both: [['It is raining snacks. I love this city.', 'I ate two.']] },
    mojris: { both: [['A shoe for everyone! How kind!', 'Mine are both left.']] },
    chappal: { both: [['He threw us his own shoe!', 'He must really like us.']] },
    quilts: { both: [['That was our softest crash so far.', 'Five stars.']] },
    scooter: { both: [['It was tired. It lay down.', 'We may have helped.']] },
    dominoes: { both: [['They fell so politely. One by one.', 'I clapped.']] },
    pigeons: { both: [['Did we win something?', 'It felt like a prize.']] },
    cart: { both: [['His shop has left without him.', 'I know how it feels.']] },
    cards: { both: [['I picked a card. What now?', 'It was a nine.']] },
    balloons: { both: [['Ah, the express service!', 'He went right over the traffic.']] },
    dive: { both: [['Everyone here is so athletic!', 'One of them did a spin.']] },
    hang: { both: [['A man has just run over our roof.', 'He was very light on his feet.']] },
  },
};

// Who they are, for the name over the line
export const OWNERS = {
  chaiwala: 'Chaiwala', clothier: 'Cloth seller', porter: 'Porter', potter: 'Potter', sabziwali: 'Vegetable seller', puriwala: 'Pani puri man', shoeman: 'Shoe seller', quilter: 'Quilt seller',
  feeder: 'Pigeon lady', tubwala: 'Tub seller', balloonman: 'Balloon man', walker: 'Passer-by',
};
