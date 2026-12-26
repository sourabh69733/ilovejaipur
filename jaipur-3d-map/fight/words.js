// Every word of the fight. Nothing else in fight/ has words in it, so whoever writes the lines only needs this file.
//
// A line is [Hindi in Latin letters, what it means], or { full: line, shareef: line } where the clean one differs.
// A round: what they throw at you (says), the answer that turns their own words round (good), and one that sounds brave and
// goes wrong (weak, one line or a list of two). The weak one has to be as funny as the good one: whoever picks it gets the chappal.
// Short, as it is read in three seconds: says up to 40 letters, answers up to 38, what it means up to 46.
// FIGHTERS: who you hit. name: over their bubble. rounds: 9 or more, so that the first three fights with them are all new.
// win: they have lost and pay ('pays'), go ('leaves'), or laugh and the crowd pays you ('laughs'). lose: said with the slap.
// Three or more of win and of lose, for the same reason.
// UNCLES: the crowd. hit: the sound of the chappal, large on the screen. roar and flop: one or two words after an answer. late: you said nothing. won, lost, ran: their verdict.

export const FIGHTERS = {
  // Papa's car, Papa's money, own gym
  car: {
    name: 'Papa ka beta',
    rounds: [
      { says: { full: ['Jaanta hai mera baap kaun hai, bhosdike?', 'Do you know who my father is, motherfucker?'], shareef: ['Jaanta hai mera baap kaun hai?', 'Do you know who my father is?'] }, good: ['Mummy se pooch, main kya bataun?', 'Ask your mum, how would I know?'], weak: ['Haan! Mere bhi ek baap hain!', "Yes! I've got a father too!"] },
      { says: ['Yeh gaadi pachaas lakh ki hai!', 'This car cost fifty lakh!'], good: ['Papa ki hai. Teri sirf chaabi hai.', "It's Papa's. Only the key is yours."], weak: ['Mera auto bhi do lakh ka hai!', 'Well, my auto cost two!'] },
      { says: ['Ek phone, aur teri naukri gayi!', 'One call and your job is gone!'], good: { full: ['Auto hai, chutiye. Naukri kahan hai?', "It's an auto, fucker. What job?"], shareef: ['Auto mera hai. Naukri kahan hai?', 'The auto is mine. What job?'] }, weak: ['Please, mere boss ko mat batana!', "Please don't tell my boss!"] },
      { says: { full: ['Scratch dekh, madarchod! Scratch!', 'Look at that scratch, motherfucker!'], shareef: ['Scratch dekh! Itna bada scratch!', 'Look at that scratch! That huge scratch!'] }, good: ['Design hai. Extra paise lagenge.', "That's a design. It costs extra."], weak: ['Ruko, thook laga ke dekhta hoon.', "Wait, I'll try some spit on it."] },
      { says: ['English aati hai? Speak English!', 'Do you know English? Speak English!'], good: ['Yes. Indicator. Try it.', 'In perfect English.'], weak: ['Yes. No. Toilet.', 'All the English he has.'] },
      { says: ['Meri gym wali body dekhi hai?', 'Have you seen my gym body?'], good: ['Dekhi. Laga airbag khul gaya.', 'I have. I thought your airbag went off.'], weak: ['Kaunsa gym? Discount hai?', 'Which gym? Any discount?'] },
      { says: ['Zero se sau, paanch second mein!', 'Zero to a hundred in five seconds!'], good: ['Aur sau se zero, mere auto pe.', 'And a hundred to zero on my auto.'], weak: ['Mera bhi! Bas dhalaan chahiye.', 'Mine too! It just needs a hill.'] },
      { says: { full: ['Das hazaar followers hain mere, lavde!', "I've got ten thousand followers, dickhead!"], shareef: ['Das hazaar followers hain mere!', "I've got ten thousand followers!"] }, good: ['Ek bhi madad ko nahi aaya, bhai.', 'And not one came to help you, bro.'], weak: ['Follow back karoge?', 'Will you follow me back?'] },
      { says: ['Sunroof hai isme! Sunroof!', 'It has a sunroof! A sunroof!'], good: ['Mere auto mein chaaron taraf hai.', 'My auto has one on all four sides.'], weak: ['Toh baarish mein chhaata kholte ho?', 'So you put up an umbrella when it rains?'] },
    ],
    win: [{ how: 'pays', line: ['Yeh lo. Papa ko mat batana.', "Take this. Don't tell Papa."] }, { how: 'leaves', line: ['Main... main Mummy ko bolunga!', "I'll... I'll tell Mummy!"] }, { how: 'leaves', line: ['Ruk! Driver bhaiya ko bhejta hoon!', "Wait! I'll send my driver to argue!"] }],
    lose: [{ full: ['Italian chappal hai, saale!', "That's an Italian chappal, you sod!"], shareef: ['Italian chappal hai yeh!', "That's an Italian chappal!"] }, ['Swipe karega ya cash?', 'Card or cash?'], ['Story pe daal dunga. Tag karun?', "That's going on my story. Shall I tag you?"]],
  },

  // Thirty years on the same scooter, late for the office
  scooter: {
    name: 'Scooter wale uncle',
    rounds: [
      { says: { full: ['Tees saal se chala raha hoon, chutiye!', "I've been riding for thirty years, fucker!"], shareef: ['Tees saal se scooter chala raha hoon!', "I've been riding for thirty years!"] }, good: ['Aur abhi tak pahunche nahi?', "And you still haven't arrived?"], weak: ['Main teen din se. Namaste!', 'Three days, me. Hello!'] },
      { says: { full: ['Senior citizen hoon main, bhosdike!', "I'm a senior citizen, motherfucker!"], shareef: ['Senior citizen hoon main!', "I'm a senior citizen!"] }, good: ['Toh seat milti hai. Poori sadak nahi.', 'That gets you a seat. Not the whole road.'], weak: ['Toh aapka half ticket lagta hai?', 'So you travel half price?'] },
      { says: { full: ['Sadak tere baap ki hai, bhosdike?', "Is this your father's road, motherfucker?"], shareef: ['Sadak tere baap ki hai?', "Is this your father's road?"] }, good: ['Itne gaddhe? Sarkaar ki hai, uncle.', "All these holes? It's the government's."], weak: ['Haan. Papa! Uncle ko batao na!', 'Yes. Papa! Tell him!'] },
      { says: ['Aaj tak ek challan nahi kata mera!', 'Not one speeding ticket in my whole life!'], good: ['Itni speed pe parking ka katega.', 'At your speed it would be for parking.'], weak: ['Mere paas solah hain. Ek loge?', "I've got sixteen. Want one?"] },
      { says: ['Biwi ko kya jawab dunga main?', 'What am I going to tell my wife?'], good: ['Bolo auto se lade. Izzat badhegi.', "Say you fought an auto. She'll be proud."], weak: ['Unka number do, main bolta hoon.', "Give me her number, I'll tell her."] },
      { says: { full: ['Gaand tod dunga teri!', "I'll break your arse!"], shareef: ['Haddi tod dunga teri!', "I'll break your bones!"] }, good: ['Pehle scooter ka stand toh laga lo.', 'Put your scooter on its stand first.'], weak: ['Kal karein? Aaj kaam hai.', "Tomorrow? I'm busy today."] },
      { says: ['Main toh seedha jaa raha tha!', 'I was going straight!'], good: ['Haan. Road mud gayi thi, uncle.', "You were. It's the road that turned, uncle."], weak: ['Main bhi! Phir aap mil gaye.', 'Me too! And then I met you.'] },
      { says: { full: ['Brake kyun nahi maara, chutiye?', "Why didn't you brake, fucker?"], shareef: ['Brake kyun nahi maara?', "Why didn't you brake?"] }, good: ['Aap ne rok diya na. Shukriya.', 'No need. You stopped me. Thank you.'], weak: ['Brake Diwali pe lagwaunga.', "I'm getting brakes for Diwali."] },
      { says: ['Saath ki average deti hai yeh! Saath!', 'It does sixty to the litre! Sixty!'], good: ['Saath? Scooter ki ya aapki?', "Sixty? That's the scooter, or you?"], weak: ['Meri pachees. Dhakka milake.', 'Mine does twenty-five. With pushing.'] },
    ],
    win: [{ how: 'pays', line: ['Rakh le. Biwi ko mat batana.', "Keep it. Don't tell my wife."] }, { how: 'leaves', line: ['Office late ho raha hoon. Tees saal se.', "I'm late for work. For thirty years now."] }, { how: 'leaves', line: ['Ghar jaa ke jawab sochunga.', "I'll think of an answer when I get home."] }],
    lose: [['Is chappal ko tees saal ka tajurba hai!', 'This chappal has thirty years of experience!'], ['Retirement ke baad yahi karunga.', "This is what I'll do when I retire."], ['Guarantee hai. Doosra bhi free.', "It's under guarantee. The next one is free."]],
  },

  // The one nobody on this road wants to meet
  aunty: {
    name: 'Scooty wali aunty',
    rounds: [
      { says: { full: ['Yehi sikhaya maa ne, haraamkhor?', 'Is that what your mother taught you, you sod?'], shareef: ['Yehi sikhaya maa ne, nalayak?', 'Is that what your mother taught you?'] }, good: ['Haan. Aur bola aunty se bachna.', 'Yes. And to watch out for aunties.'], weak: ['Maa! Aunty daant rahi hai!', "Mum! Aunty's shouting at me!"] },
      { says: ['Meri sabzi! Saara dhaniya gir gaya!', 'My shopping! All the coriander!'], good: ['Dhaniya toh free ka tha, aunty.', 'You got the coriander free, aunty.'], weak: ['Mujhe dhaniya pasand nahi.', "I don't like coriander."] },
      { says: ['Shaadi nahi hui na? Isiliye!', 'Not married, are you? This is why!'], good: ['Isiliye toh zinda hoon, aunty.', "That's why I'm still alive, aunty."], weak: ['Aapki nazar mein koi hai?', 'Do you know anybody?'] },
      { says: { full: ['Chappal dekhi hai meri, haraami?', 'Have you seen my chappal, you bastard?'], shareef: ['Chappal dekhi hai meri?', 'Have you seen my chappal?'] }, good: ['Doosri bhi do. Jodi mein bikti hai.', 'Give me the other one. They sell in pairs.'], weak: ['Achhi hai! Kitne ki li?', 'Nice! How much was it?'] },
      { says: ['Mere bete ko dekh! Doctor hai!', "Look at my son! He's a doctor!"], good: ['Bulao. Aapki driving ka ilaaj kare.', 'Call him. Your driving needs treatment.'], weak: ['Doctor? Mujhe yahan dard hai.', 'A doctor? It hurts right here.'] },
      { says: { full: ['Indicator diya tha maine, bhosdike!', 'I DID indicate, motherfucker!'], shareef: ['Indicator diya tha maine!', 'I DID indicate!'] }, good: ['Left diya, right gayi. Dil se gayi.', 'You signalled left, went right. With feeling.'], weak: ['Indicator kya hota hai?', "What's an indicator?"] },
      { says: ['Teri maa ki umar ki hoon main!', "I'm as old as your mother!"], good: ['Maa toh kehti hai aap badi hain.', 'Mum says you are older.'], weak: ['Lagti nahi! Dadi lagti ho!', "You don't look it! You look like my gran!"] },
      { says: { full: ['Tameez bech khayi kya, bhosdike?', 'Did you sell your manners, motherfucker?'], shareef: ['Tameez bech khayi kya?', 'Did you sell your manners?'] }, good: ['Haan. Mol-bhaav aapne hi kiya tha.', 'I did. You were the one who haggled.'], weak: ['Haan. Pachaas mein. Kam mila kya?', 'Yes. For fifty. Was that too little?'] },
      { says: ['Poori colony ko bataungi main!', "I'll tell the whole colony!"], good: ['Colony ne aapko chalate dekha hai.', 'The colony has seen you drive.'], weak: ['Mera number bhi de dena sabko!', 'Give them all my number too!'] },
    ],
    win: [{ how: 'pays', line: ['Bohot bolta hai. Khaana khaya?', 'You talk too much. Have you eaten?'] }, { how: 'leaves', line: ['Teri maa se baat karungi main!', "I'm going to have a word with your mother!"] }, { how: 'laughs', line: ['Haha! Yeh meri saas ko bolna tha!', 'Haha! I needed that for my mother-in-law!'] }],
    lose: [['Yeh pyaar tha. Ab paise de.', 'That was love. Now pay.'], ['Doosri bhi hai mere paas!', "And I've got another one of these!"], ['Ghar jaa ke haldi laga lena, beta.', 'Put some turmeric on it when you get home.']],
  },

  // The same trade, the same tricks
  auto: {
    name: 'Auto wala bhai',
    rounds: [
      { says: { full: ['Chalana kisne sikhaya, bhosdike?', 'Who taught you to drive, motherfucker?'], shareef: ['Auto chalana kisne sikhaya?', 'Who taught you to drive?'] }, good: ['Tune. Isiliye toh thoka.', "You did. That's why I crashed."], weak: ['YouTube ne. Aadha video dekha.', 'YouTube. I watched half of it.'] },
      { says: { full: ['Meri sawaari bhaag gayi, madarchod!', 'My passenger ran off, motherfucker!'], shareef: ['Meri sawaari bhaag gayi!', 'My passenger ran off!'] }, good: ['Tera meter dekh liya hoga.', 'Must have seen your meter.'], weak: ['Meri bhi. Saath mein dhoondhein?', 'Mine too. Shall we look together?'] },
      { says: { full: ['Naya hai kya line mein, chutiye?', 'New to this line of work, fucker?'], shareef: ['Naya hai kya is line mein?', 'New to this line of work?'] }, good: ['Line? Tu toh footpath pe tha.', 'Line? You were on the footpath.'], weak: ['Haan ji. Pehla din hai, sir.', "Yes. It's my first day, sir."] },
      { says: ['Union bulaun? Sau auto aayenge!', 'Shall I call the union? A hundred autos!'], good: ['Sab bolenge: udhar nahi jaate.', "They'll all say: we don't go there."], weak: ['Main bhi union mein hoon! Shayad.', "I'm in the union too! I think."] },
      { says: ['Dent ke paanch hazaar nikaal!', 'Five thousand for that dent!'], good: ['Meter se chal. Baarah rupaye.', 'By the meter, please. Twelve rupees.'], weak: ['Chhutta nahi hai. Kal doon?', "I've got no change. Tomorrow?"] },
      { says: { full: ['Horn nahi suna, lavde?', "Didn't you hear my horn, dickhead?"], shareef: ['Horn nahi suna tune?', "Didn't you hear my horn?"] }, good: ['Suna. Laga bakri ro rahi hai.', 'I did. I thought a goat was crying.'], weak: ['Suna. Gaana kaunsa tha?', 'I did. What song was it?'] },
      { says: ['Peeche likha hai: doori banaye rakhein!', "It's on the back: keep your distance!"], good: ['Wahi padhne toh paas aaya tha.', 'I only came close to read it.'], weak: ['Achhi writing hai. Kisne likha?', 'Lovely writing. Who did it?'] },
      { says: { full: ['Haath diya tha maine, madarchod! Haath!', 'I put my hand out, motherfucker! My hand!'], shareef: ['Haath diya tha maine! Haath!', 'I put my hand out! My hand!'] }, good: ['Laga tu bye bol raha hai.', 'I thought you were saying goodbye.'], weak: ['Maine bhi hilaya! Dekha nahi?', "I waved back! Didn't you see?"] },
      { says: ['Yeh mera stand hai! Samjha? Mera!', 'This is my stand! Got it? Mine!'], good: ['Stand hai toh khada reh. Chala kyun?', 'Then stand. Why did you move?'], weak: ['Bhaiya, station chaloge?', 'Could you take me to the station?'] },
    ],
    win: [{ how: 'pays', line: ['Le. Stand pe kisi ko mat batana.', "Here. Don't tell them at the stand."] }, { how: 'leaves', line: ['Yahan se main jaata hi nahi!', "I don't even do this road!"] }, { how: 'pays', line: ['Le le. Agli sawaari se nikaal lunga.', "Take it. I'll overcharge the next one."] }],
    lose: [['Hisaab meter se nahi, chappal se!', 'I charge by the chappal, not the meter!'], { full: ['Night charge alag lagega, lavde!', 'Night charge is extra, dickhead!'], shareef: ['Night charge alag lagega!', 'Night charge is extra!'] }, ['Haan ji? Aur kahan jaana hai?', 'Yes sir? Where to next?']],
  },

  // Silent, slow, and always in the middle
  erickshaw: {
    name: 'E-rickshaw wala',
    rounds: [
      { says: { full: ['Battery gayi meri, bhenchod!', "That's my battery gone, fuck!"], shareef: ['Meri battery gayi!', "That's my battery gone!"] }, good: ['Teri speed se laga pehle hi gayi thi.', 'At your speed I thought it was dead.'], weak: ['Charger hai? Mera phone bhi gaya.', "Got a charger? My phone's dead too."] },
      { says: ['Main toh dheere chala raha tha!', 'I was going slowly!'], good: ['Dheere? Gaay overtake kar gayi!', 'Slowly? A cow overtook you!'], weak: ['Haan! Isiliye toh pakad liya!', "Yes! That's how I caught you!"] },
      { says: { full: ['Das sawaari thi, chutiye! Das!', 'I had ten people on, fucker! Ten!'], shareef: ['Das sawaari thi meri! Das!', 'I had ten people on! Ten!'] }, good: ['Seat chaar hain. Chhe samaan the?', 'Four seats. Were the other six luggage?'], weak: ['Ek aur ki jagah hai?', 'Is there room for one more?'] },
      { says: ['Electric hai! Yeh future hai!', "It's electric! This is the future!"], good: ['Toh future beech mein kyun khada hai?', 'So why is the future blocking the road?'], weak: ['Kal aana. Aaj toh main present hoon.', "Come tomorrow, then. Today I'm the present."] },
      { says: { full: ['Beech mein rukna haq hai mera, saale!', 'Stopping in the middle is my right, you sod!'], shareef: ['Beech mein rukna haq hai mera!', 'Stopping in the middle is my right!'] }, good: ['Aur thokna mera. Hisaab barabar.', "And crashing is mine. We're even."], weak: ['Achha? Toh ek baar phir ruko.', 'Oh? Then stop once more, please.'] },
      { says: { full: ['Traffic police dost hai mera, saale!', 'The traffic police is my friend, you sod!'], shareef: ['Traffic police dost hai mera!', 'The traffic police is my friend!'] }, good: ['Dost? Mahine ka kitna leta hai?', 'A friend? What does he charge a month?'], weak: ['Sach? Mera challan maaf kara do!', 'Really? Can he cancel my fine?'] },
      { says: { full: ['Meri gaadi awaaz nahi karti, chutiye!', 'My rickshaw makes no noise, fucker!'], shareef: ['Meri gaadi awaaz nahi karti!', 'My rickshaw makes no noise!'] }, good: ['Haan. Takkar se hi pata chala.', 'True. I only noticed when I hit it.'], weak: ['Meri karti hai. Suno. Gaya engine.', 'Mine does. Listen. Oh. There goes the engine.'] },
      { says: ['Motor chhoti hai, par dil bada hai!', 'Small motor, but a big heart!'], good: ['Toh dil se chala. Motor toh soyi hai.', 'Then use the heart. The motor is asleep.'], weak: ['Mera ulta hai. Nahi, mat pooch.', "Mine's the other way round. No, don't ask."] },
      { says: { full: ['Main ruka hua tha, bhosdike! Hila nahi!', "I'd stopped, motherfucker! I didn't move!"], shareef: ['Main ruka hua tha! Hila bhi nahi!', "I had stopped! I didn't even move!"] }, good: ['Wahi toh shikaayat hai sabki.', "That's what everybody complains about."], weak: ['Main bhi nahi hila! Sadak hili!', 'I never moved either! The road did!'] },
    ],
    win: [{ how: 'leaves', line: ['Jaa raha hoon. Dheere dheere.', "I'm going. Slowly, slowly."] }, { how: 'laughs', line: ['Chal chhod. Battery mein jaan hai.', "Forget it. There's life in the battery."] }, { how: 'pays', line: ['Cash le. Phone bhi charge pe hai.', 'Take cash. My phone is charging as well.'] }],
    lose: [['Yeh full charge wali thi!', 'That one was fully charged!'], ['Chappal bhi electric hai!', 'The chappal is electric too!'], ['Yeh bina awaaz ke aayi thi, hai na?', "You didn't hear that one coming, did you?"]],
  },

  // Forty years on the pedals. Never raises his voice, and that is worse
  rickshaw: {
    name: 'Rickshaw wale chacha',
    rounds: [
      { says: { full: ['Mera engine main hoon, bhosdike.', 'I AM the engine, motherfucker.'], shareef: ['Is gaadi ka engine main hoon.', 'I AM the engine.'] }, good: ['Toh servicing kab hui thi, chacha?', 'So when was your last service, uncle?'], weak: ['Petrol pite ho?', 'Do you drink petrol?'] },
      { says: ['Chaalis saal. Ek scratch nahi tha.', 'Forty years. Not one scratch.'], good: ['Muhurat ho gaya. Mithai kahan hai?', "That's your grand opening. Any sweets?"], weak: ['Ab bhi ek hi hai. Gin lo.', "It's still only one. Count."] },
      { says: ['Sharam aati hai thodi si?', 'Does any shame ever come to you?'], good: ['Aa rahi hai. Traffic mein phansi hai.', "It's on its way. Stuck in traffic."], weak: ['Nahi. Khaana banana aata hai.', 'No. But I can cook.'] },
      { says: ['Ghanti bajayi thi. Do baar.', 'I rang my bell. Twice.'], good: ['Chacha, main darwaza nahi hoon.', "Uncle, I'm not a door."], weak: ['Khula hai! Andar aa jaao!', "It's open! Come in!"] },
      { says: { full: ['Motor hai. Dimaag nahi hai, chutiye.', "You've got a motor. No brain, fucker."], shareef: ['Motor hai tere paas. Dimaag nahi.', "You've got a motor. No brain."] }, good: ['Dono kiraye pe hain, chacha.', 'Both are rented, uncle.'], weak: ['Dimaag extra tha. Maine nahi liya.', "The brain was extra. I didn't take it."] },
      { says: ['Paisa rakh. Baddua dunga bas.', "Keep your money. I'll just curse you."], good: ['Line mein lago. Bees log aage hain.', 'Join the queue. There are twenty before you.'], weak: ['Paisa le lo! Please, paisa le lo!', 'Take the money! Please take the money!'] },
      { says: ['Gussa nahi hoon. Bas dukh hua.', "I'm not angry. Just disappointed."], good: ['Dukh aapko? Dent toh mujhe laga.', "YOU'RE hurt? I've got the dent."], weak: ['Papa? Aap yahan kaise?', 'Dad? What are you doing here?'] },
      { says: { full: ['Teri umar mein pahaad chadha tha, saale.', 'At your age I pedalled up hills, you sod.'], shareef: ['Teri umar mein pahaad chadhta tha main.', 'At your age I pedalled up hills.'] }, good: ['Aur utre kaise? Brake toh hai nahi.', 'And how did you get down? You have no brakes.'], weak: ['Meri umar mein main lift leta hoon.', 'At my age I take the lift.'] },
      { says: ['Main toh paidal se bhi dheere tha.', 'I was slower than a man on foot.'], good: ['Aur phir bhi mere aage kood gaye?', 'And still you jumped out in front of me?'], weak: ['Aur main phir bhi bacha nahi paaya!', "And I STILL couldn't miss you!"] },
    ],
    win: [{ how: 'laughs', line: ['Haha! Chal, chai pila.', 'Haha! Come on, buy me a tea.'] }, { how: 'laughs', line: ['Zubaan tez hai. Brake bhi laga le.', 'Quick tongue. Now get quick brakes.'] }, { how: 'pays', line: ['Le paise. Thodi akal khareed le.', 'Here, money. Buy yourself some sense.'] }],
    lose: [['Chaalis saal ki taang ki taaqat hai.', 'Forty years of pedalling went into that.'], ['Dheere maara hai. Bachcha hai tu.', "I went easy on you. You're only a kid."], ['Ghanti ab suni? Kaan mein baji hai.', 'Did you hear my bell now? It rang in your ear.']],
  },
};

// What the ride calls a vehicle, and who gets out of it
export const WHO = { car: 'car', car2: 'car', suv: 'car', scooter: 'scooter', scooter2: 'aunty', auto: 'auto', erickshaw: 'erickshaw', rickshaw: 'rickshaw' };

export const UNCLES = {
  hit: ['CHATAAK!', 'PHATAAK!', 'THAPPAAK!'],
  roar: ['Waah!', 'Aye haye!', 'Kya bola!', 'Khatam!', 'Le le le!'],
  flop: ['Arey...', 'Hain?', 'Beta, nahi.', 'Uff.', 'Sharam.'],
  late: ['Kuch toh bol!', 'So gaya?', 'Network gaya?'],
  won: [
    ['Dus mein se das! Do chai aur!', 'Ten out of ten! Two more teas!'], ['Iska toh main fan ho gaya!', "I'm a fan of this one now!"], ['Vakeel ban ja. Auto chhod de.', 'Become a lawyer. Leave the auto.'],
    { full: ['Gaadi kachra, zubaan bhenchod hai!', 'Drives like rubbish, talks like a fucking god!'], shareef: ['Gaadi kachra, zubaan sona!', 'Drives like rubbish, talks like gold!'] },
  ],
  lost: [
    ['Do chai. Ek iske gaal ke liye.', 'Two teas. One for his cheek.'], ['Chappal ne achha khela.', 'The chappal played well.'], ['Awaaz achhi thi. Replay?', 'Lovely sound. Replay?'],
    { full: ['Chutiye ki bolti band ho gayi!', 'That shut the fucker up!'], shareef: ['Iski bolti band ho gayi!', 'That shut him up!'] },
  ],
  ran: [
    ['Arey! Interval mein hi nikal gaya!', 'Hey! He left at the interval!'], ['Ticket ke paise wapas!', 'I want a refund!'],
    { full: ['Phati, toh bhaaga!', 'He shat himself and ran!'], shareef: ['Darr ke bhaaga!', 'He got scared and ran!'] },
  ],
};
