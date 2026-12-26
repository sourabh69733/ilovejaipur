// What each passenger wants from the ride, and you can fail them. How a line is written: passengers.js.
//
// wish: they say it, soon after getting in. good, bad: how it is going. won, lost: how it ended. In exchanges.js the
// driver has an answer to every wish. aunty: her jar of pickle survives. office: he comes late, with an excuse. student: the biggest
// crash, for a clip. groom: he is there in time, or his cousin gets married. tourist: close to everything.
export const wishes = {
  aunty: {
    wish: { both: [
      ['Yeh achaar tees saal purana hai. Samjha?', 'This pickle is thirty years old. Understood?'],
      ['Mujhe kuch ho jaaye, chalega. Achaar ko nahi.', 'Something may happen to me. Not to the pickle.'],
    ] },
    good: { both: [
      ['Achaar so gaya. Aise hi chala.', 'The pickle has fallen asleep. Keep it like this.'],
      ['Dhakkan abhi tight hai. Chalta reh.', 'The lid is still tight. Carry on.'],
    ] },
    bad: {
      both: [['Dhakkan gaya. Haath se pakda hai maine.', "The lid is gone. I'm holding it shut by hand."]],
      full: [['Jar mein crack hai, haraami! CRACK!', "There's a crack in the jar, you bastard! A CRACK!"]],
      shareef: [['Jar mein crack hai. Main shaant hoon.', "There's a crack in the jar. I am calm."]],
    },
    won: {
      both: [
        ['Achaar zinda hai. Tu ab parivaar hai.', 'The pickle lives. You are family now.'],
        ['Ek boond nahi giri. Le, chakh.', 'Not one drop spilled. Here, have a taste.'],
      ],
      full: [['Bach gaya, bhenchod! ...Yeh khushi ki thi.', 'It survived, fuck! ...That one was for joy.']],
    },
    lost: {
      both: [['Do minute ka maun. Achaar ke liye.', 'Two minutes of silence. For the pickle.']],
      full: [
        ['Achaar ki maa chud gayi! ...Sorry, achaar.', 'The pickle is fucked! ...Sorry, pickle.'],
        ['Nani ka achaar tha, madarchod! NANI KA!', "That was Granny's pickle, motherfucker! GRANNY'S!"],
      ],
      shareef: [['Achaar gir gaya. Ab mujhe koi nahi rokega.', 'The pickle fell. Nothing can hold me back now.']],
    },
  },
  office: {
    wish: {
      both: [['Time pe mat pahunchana. Haath jodta hoon.', 'Do not get me there on time. I beg you.']],
      full: [['Late kar de, bhosdike! PPT nahi bani hai!', 'Make me late, motherfucker! I have no slides!']],
      shareef: [['Late kar do, bhai. PPT bani hi nahi hai.', 'Make me late, brother. There are no slides.']],
    },
    good: {
      both: [['Sir, traffic hai. Haan sir, bahut sundar hai.', "Sir, there's traffic. Yes, sir, it's beautiful."]],
      full: [['Boss gaali de raha hai. Wah, bhenchod, wah.', 'The boss is swearing at me. Fucking beautiful.']],
      shareef: [['Boss chilla raha hai. Kitna sukoon hai.', 'The boss is shouting. How peaceful.']],
    },
    bad: {
      both: [['Itni jaldi? Ek chakkar aur laga lo.', 'So soon? Go round once more.']],
      full: [['Time pe pahunch jaayenge, chutiye! Ruk!', "We'll be on time, fucker! Stop!"]],
      shareef: [['Time pe pahunch jaayenge! Kuch karo!', "We're going to be on time! Do something!"]],
    },
    won: {
      both: [['Excuse bhi asli hai. Pehli baar.', 'And the excuse is real. For once.']],
      full: [['Meeting cancel, bhenchod! Samosa khaoge?', "The meeting's cancelled, fuck yeah! Samosa?"]],
      shareef: [['Meeting cancel! Samosa khaoge?', "The meeting's cancelled! Samosa?"]],
    },
    lost: {
      both: [
        ['Boss gate pe hai. Muskura raha hai.', 'The boss is at the gate. He is smiling.'],
        ['Time pe aa gaya. Ab kaam karna padega.', "I'm on time. Now I'll have to work."],
      ],
      full: [['Kis chutiye ne itna achha chalaya?', 'Which fucker drives this well?']],
    },
  },
  student: {
    wish: {
      both: [['Phone ready hai. Kisi badi cheez mein thokna.', "My phone's ready. Hit something big."]],
      full: [['Dheere mat thokna, bhosdike. Views chahiye.', "Don't hit it gently, motherfucker. I need views."]],
      shareef: [['Dheere mat thokna. Views chahiye.', "Don't hit it gently. I need views."]],
    },
    good: {
      both: [['Focus mein tha! Aansu aa gaye!', "It was in focus! I'm crying!"]],
      full: [['Kya thoka hai, bhenchod! Ek aur angle!', 'What a fucking hit! One more angle!']],
      shareef: [['Slow motion mein yeh kala hai.', 'In slow motion, this is art.']],
    },
    bad: {
      both: [['Das minute ka video. Usme kuch nahi hota.', 'Ten minutes of video. Nothing happens in it.']],
      full: [['Thok na kahin, chutiye! Battery ja rahi hai!', "Hit something, fucker! My battery's dying!"]],
      shareef: [['Itna safe? Yeh toh mummy ko bhejunga.', "So safe? I'll have to send this one to Mum."]],
    },
    won: {
      both: [['Viral! Police ne bhi comment kiya hai!', "It's viral! Even the police have commented!"]],
      full: [['Ek lakh view, bhosdike! Paise zero! Par VIEW!', 'A lakh of views, motherfucker! No money! But VIEWS!']],
      shareef: [['Ek lakh view. Paise zero. Par view.', 'A hundred thousand views. No money. But views.']],
    },
    lost: {
      both: [
        ['Caption likha: "Ek safe ride." Do like.', "I wrote: 'A safe ride.' Two likes."],
        ['Ab exam dena padega.', "Now I'll have to sit the exam."],
      ],
      full: [['Ek badi takkar nahi hui tujhse, bhosdike?', "You couldn't manage ONE big crash, motherfucker?"]],
    },
  },
  groom: {
    wish: {
      both: [['Gyaarah baje shaadi hai. Abhi kya baja hai?', 'The wedding is at eleven. What time is it now?']],
      full: [['Late hua toh cousin baith jaayega, bhenchod!', "If I'm late, my cousin takes my place, fuck!"]],
      shareef: [['Late hua toh cousin dulha ban jaayega.', "If I'm late, my cousin becomes the groom."]],
    },
    good: { both: [
      ['Hum time pe hain. Ab darr lag raha hai.', "We're on time. Now I'm getting scared."],
      ['Band abhi warm up kar raha hai. Shabaash.', 'The band is still warming up. Well done.'],
    ] },
    bad: {
      both: [
        ['Cousin ne sehra try kar liya hai.', 'My cousin has tried on the veil.'],
        ['Usne likha: "Kahan ho." Full stop ke saath.', "She wrote: 'Where are you.' With a full stop."],
      ],
      full: [['Sasur ghadi dekh raha hai. Bhosdike, BHAAG!', 'Her father is checking his watch. GO, motherfucker!']],
    },
    won: {
      both: [
        ['Main aa gaya! Cousin, neeche utar!', "I'm here! Cousin, get down from there!"],
        ['Waqt pe aa gaya. Ab karni padegi.', "I'm in time. Now I have to go through with it."],
      ],
      full: [['Pahunch gaya, bhenchod! Mera sehra wapas do!', 'I made it, fuck! Give me back my veil!']],
    },
    lost: {
      both: [
        ['Shaadi ho gayi. Meri nahi.', 'The wedding has happened. Not mine.'],
        ['Cousin ne haath hilaya. Ghodi se.', 'My cousin waved at me. From the horse.'],
      ],
      full: [['Cousin ki ho gayi, bhosdike! Shaadi MERI thi!', "My cousin's married, motherfucker! It was MY wedding!"]],
    },
  },
  tourist: {
    wish: { both: [
      ['I like to see things from close up.', 'I meant with the camera.'],
      ['The brochure said: get close to the cow.', "I don't think it meant this close."],
    ] },
    good: { both: [
      ['So close! I can read his newspaper!', 'The news is bad.'],
      ['I touched a cow! Or she touched me!', 'We have agreed not to speak of it.'],
    ] },
    bad: { both: [
      ['Is that a cow? Over there? Very far?', 'I came eight thousand kilometres.'],
      ['A lovely empty road. Is there more?', 'I can see this at home.'],
    ] },
    won: { both: [
      ['My photos are all noses! Wonderful!', "One of them is a minister's."],
      ['I have been very close to everything.', 'I may never need to go out again.'],
    ] },
    lost: { both: [
      ['All my photos are of your neck.', 'It is a good neck.'],
      ['I saw India. It was over there.', "I'll ask for a window on the plane."],
    ] },
  },
};
