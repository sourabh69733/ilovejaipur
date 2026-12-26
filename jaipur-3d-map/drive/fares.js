// The passengers: what they wear, and what they say in automatic or if nobody else gives them lines (lines.js). who: their wish, in
// wishes.js. start: getting in, middle: in Johari Bazaar, near: before Hawa Mahal, end: getting out.
export default [
  {
    who: 'student', name: 'Student',
    outfit: { kind: 'shirt', extras: ['pack', 'glasses'], top: '#E0533D', low: '#3B4A63', skin: '#B9805C', hair: '#1A1411', shoe: '#DEDAD0', accent: '#2A3552', sleeves: false, tall: 0.99, broad: 0.94 },
    start: 'Hawa Mahal! And do not drive too gently, I am filming.', middle: 'Hold on, I have to charge my phone.', near: 'There it is! On the left!', end: 'Thanks! What a ride.',
  },
  {
    who: 'aunty', name: 'Aunty',
    outfit: { kind: 'sari', extras: ['bun'], top: '#96307A', low: '#DB6396', skin: '#87593C', hair: '#6E6963', shoe: '#2C231D', accent: '#E08A2B', sleeves: false, tall: 0.92, broad: 1.02 },
    start: 'To Hawa Mahal, please. I have pickle with me.', middle: 'You know this road well.', near: 'Slowly now. Just here, on the left.', end: 'Thank you. You drive carefully.',
  },
  {
    who: 'groom', name: 'Groom',
    outfit: { kind: 'kurta', extras: ['turban', 'moustache'], top: '#F0E3BE', low: '#EDE6D6', skin: '#A06E4C', hair: '#1A1411', shoe: '#C28A2C', accent: '#C22C44', sleeves: true, tall: 1.02, broad: 1.02 },
    start: 'Hawa Mahal, quick! I am getting married!', middle: 'Can you not go faster?', near: 'I can hear the band! On the left!', end: 'You are invited. Run!',
  },
  {
    who: 'tourist', name: 'Tourist',
    outfit: { kind: 'shirt', extras: ['pack', 'hat'], top: '#6C8FB5', low: '#93866F', skin: '#E3B493', hair: '#7A5230', shoe: '#6A452E', accent: '#D9C49A', sleeves: false, tall: 1.05, broad: 1 },
    start: 'Are you free? Show me the real Jaipur, then Hawa Mahal.', middle: 'Mind the scooters!', near: 'I can see it! On the left, please.', end: 'Thanks! I will tell everybody.',
  },
  {
    who: 'office', name: 'Office man',
    outfit: { kind: 'shirt', extras: ['glasses', 'moustache'], top: '#E9ECEF', low: '#2F3947', skin: '#A9744F', hair: '#2A1E17', shoe: '#1E1A18', accent: '#2A3552', sleeves: true, tall: 1, broad: 1.06 },
    start: 'Hawa Mahal. No hurry. Really, no hurry at all.', middle: 'Yes sir, I am nearly there, sir.', near: 'So soon? It is on the left.', end: 'I had hoped for more traffic.',
  },
];
