// What the passenger says when something happens in manual, and what the driver you hit shouts. One list for each moment: change,
// add or take out lines as you like, any number of them from one up. They come in a random order and none twice before the others.
// Keep them short: they are read while driving. Everything is shown as plain text.
export default {
  near: ['That was close!', 'I could have touched that one.', 'Hey! We nearly shaved him.', 'I closed my eyes. Did we fit?', 'Do that again. No, please do not.'],
  bump: ['Hey, careful!', 'That was his bumper.', 'We touched something.', 'It is only paint. It is only paint.', 'He will send you the bill.'],
  crash: ['Ow! Who gave you a licence?', 'My head! Your roof!', 'That was a whole vehicle!', 'I said Hawa Mahal, not hospital.', 'Is the auto supposed to look like that?', 'I am not paying for that.'],
  fruit: ['Fresh juice!', 'Somebody was selling that!', 'There goes his whole day.', 'You could have just bought some.', 'I like it better on a plate.'],
  wrong: ['Everybody is coming at us!', 'Is this not the wrong side?', 'They are all driving wrong. Or are we?', 'Turn round, please!'],
  still: ['Are we parked?', 'I could walk faster.', 'Is this the place? No? Then drive.', 'My tea is getting cold.'],
  // At the end, after at least one crash
  end: ['I am never doing that again. Thank you.', 'We are alive. How much do I owe you?', 'I will walk home.'],
  // The other driver
  angry: ['Hey! Are you blind?', 'My new paint!', 'Look where you drive!', 'You will pay for that!', 'Who taught you to drive?'],
};
