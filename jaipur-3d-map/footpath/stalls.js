// What stands on the footpath and in the squares: the parts of each, its people and what it costs. Only numbers; shapes.js gives the
// parts a shape, sums.js moves them. In metres from the middle: x towards the road, y up, z along the shops, turn round y.
// Each part is one body: { look, x, y, z, turn, half: [x, y, z], cost, size, later, small, stays, dye }
//   later: only there once the stall is hit (the oranges that were a heap). small: left out from afar. size: how many times as big as life
//   gone: disappears when the stall is hit. stays: does not fall by itself, only when you touch it. heavy: hard to push. fly: up and to the
//   sides when the stall is hit, where you see it. floats: how much the air holds it. held: in the hand of that person. tied: to his balloons
const HALF = { // half sizes of each look. round ones roll
  counter: [0.28, 0.43, 0.75], kettle: [0.12, 0.13, 0.12], stove: [0.17, 0.07, 0.17], glasses: [0.16, 0.05, 0.24], pole: [0.02, 1.1, 0.02], roof: [0.6, 0.02, 1.1], bench: [0.16, 0.22, 0.7], chair: [0.21, 0.42, 0.21],
  cart: [0.5, 0.43, 0.95], heap: [0.3, 0.17, 0.3], umbrella: [0.9, 0.6, 0.9], orange: [0.05, 0.05, 0.05], crate: [0.2, 0.15, 0.27], pot: [0.17, 0.17, 0.17], bigpot: [0.27, 0.27, 0.27], shard: [0.08, 0.02, 0.08],
  rail: [0.03, 0.9, 1.25], sari: [0.02, 0.62, 0.19], rolls: [0.16, 0.36, 0.5], sheet: [0.72, 0.01, 1.3], veg: [0.06, 0.05, 0.06], gourd: [0.05, 0.05, 0.17], pumpkin: [0.16, 0.12, 0.16], scales: [0.12, 0.16, 0.2],
  stand: [0.34, 0.45, 0.34], tray: [0.4, 0.04, 0.4], dome: [0.27, 0.2, 0.27], puri: [0.035, 0.03, 0.035], drop: [0.03, 0.04, 0.03], board: [0.42, 0.36, 1.0], shoe: [0.13, 0.05, 0.05], quilt: [0.3, 0.09, 0.42], drape: [1.1, 0.02, 0.45], puff: [0.12, 0.09, 0.12],
  cup: [0.04, 0.06, 0.04], fan: [0.1, 0.1, 0.02], card: [0.14, 0.004, 0.1], tub: [0.24, 0.17, 0.24], balloon: [0.19, 0.24, 0.19], grain: [1.3, 0.005, 1.3], bag: [0.16, 0.2, 0.12], pigeon: [0.17, 0.1, 0.09], hen: [0.2, 0.17, 0.11],
};
export const ROUND = new Set(['orange', 'veg', 'pumpkin', 'puri', 'gourd', 'kettle', 'pot', 'bigpot', 'puff', 'drop', 'tub']);
const DYES = ['#C22C44', '#E08A2B', '#1F8574', '#96307A', '#E6B733', '#3564AB', '#6E9B3C', '#DB6396'], CHAIRS = ['#C23B3B', '#2C6FA8', '#E9E4D8', '#3C8A5A'], VEG = ['#C8372D', '#5B2A54', '#8DB04A', '#E2812A'];
const p = (look, x, y, z, more = {}) => ({ look, x, y, z, turn: 0, cost: 0, size: 1, ...more, base: more.half ?? HALF[look], half: (more.half ?? HALF[look]).map((h) => h * (more.size ?? 1)) });
const many = (n, f) => Array.from({ length: n }, (_, k) => f(k));
const later = (look, n, wide, long, y, more) => many(n, (k) => p(look, ((k * 0.618) % 1 - 0.5) * wide, y + (k % 3) * 0.08, ((k * 0.7549) % 1 - 0.5) * long, { later: true, small: true, ...more?.(k) }));
const roof = (x, y, z, long, dye, cost) => [1, -1].map((e) => p('roof', x + e * 0.02, y, z, { turn: e > 0 ? 0 : Math.PI, half: [0.75, 0.02, long / 2], tilt: 0.32, dye, wing: e, stays: true, cost }));

// deep, long: the ground it needs. people: { role, x, z, turn, sits, rest, holds }, turn 0 looks to the road. moment: what the lines call it
export const STALLS = {
  chai: {
    deep: 2.3, long: 4.2, moment: 'footpath-chai', sound: 'chairs', parts: () => [
      p('counter', -0.25, 0.43, -1.1, { cost: 150, heavy: 2, dye: '#2F6FA0' }), p('stove', -0.25, 0.93, -1.45, { cost: 40 }), p('kettle', -0.25, 1.2, -1.45, { cost: 80, size: 1.6 }), p('glasses', -0.2, 0.92, -0.75, { cost: 30, small: true }),
      ...[[-0.85, -1.95], [0.35, -1.95], [-0.85, -0.25], [0.35, -0.25]].map(([x, z]) => p('pole', x, 1.1, z)), ...roof(-0.25, 2.42, -1.1, 2.1, '#2C6FA8', 40),
      p('bench', 0.55, 0.22, 0.75, { cost: 60, turn: 0.04 }), ...[[-0.55, 0.55, 0.5], [-0.65, 1.3, 0.1], [0.05, 1.85, -1.2]].map(([x, z, turn], k) => p('chair', x, 0.42, z, { turn, cost: 60, dye: CHAIRS[k], fly: true })), p('cup', 0, 1, 0, { held: 1, size: 1.35, small: true })],
    people: [{ role: 'chaiwala', x: -0.85, z: -1.1, turn: 0, cook: true }, { role: 'uncle', x: 0.55, z: 0.45, turn: Math.PI, rest: 'stool', holds: true }, { role: 'uncle', x: -0.55, z: 0.55, turn: 0.4, rest: 'stool' }, { role: 'uncle', x: -0.65, z: 1.3, turn: 0, rest: 'stool' }],
  },
  fruit: {
    deep: 1.7, long: 2.6, moment: 'footpath-fruit', sound: 'fruit-roll', parts: () => [
      p('cart', 0, 0.43, 0, { cost: 100, heavy: 2, stays: true }), ...many(3, (k) => p('heap', 0, 1.02, -0.6 + k * 0.6, { gone: true, cost: 80, dye: ['#E8821E', '#E9B429', '#C8372D'][k] })), p('umbrella', -0.1, 2.0, 0.1, { cost: 60, dye: DYES[1], stays: true, floats: 0.5 }),
      ...later('orange', 14, 0.7, 1.6, 1.0, (k) => ({ fly: true, size: 2, dye: ['#E8821E', '#E9B429', '#C8372D'][k % 3] }))],
    people: [{ role: 'seller', x: -0.75, z: 0.5, turn: 0 }, { role: 'other', x: 0.85, z: -0.4, turn: Math.PI }],
  },
  cloth: {
    deep: 1.5, long: 3.4, moment: 'footpath-cloth', sound: 'cloth', parts: () => [
      p('rail', 0.1, 0.9, -0.35, { cost: 50 }), ...many(6, (k) => p('sari', 0.1, 1.12, -1.35 + k * 0.4, { cost: 80, dye: DYES[k], cloth: true, fly: true, floats: 0.55 })), ...many(2, (k) => p('rolls', 0.05 - k * 0.38, 0.36, 1.25, { cost: 90, dye: DYES[k * 3 + 1] })), p('drape', 0, 1, 0, { later: true, drape: true, dye: DYES[0] })],
    people: [{ role: 'seller', x: -0.5, z: 0.2, turn: 0 }, { role: 'bua', x: 0.75, z: -0.9, turn: Math.PI }],
  },
  crates: {
    deep: 1.1, long: 2.2, moment: 'footpath-crates', sound: 'crate', parts: () => [...many(9, (k) => { const row = k < 4 ? 0 : k < 7 ? 1 : 2, n = [4, 3, 2][row], j = k - [0, 4, 7][row]; return p('crate', ((k * 7) % 3 - 1) * 0.03, 0.15 + row * 0.305, (j - (n - 1) / 2) * 0.56, { cost: 25, turn: ((k * 5) % 7 - 3) * 0.03, dye: ['#A9773F', '#8E6232', '#BC8A4E'][k % 3], full: k > 6, fly: row > 0 }); }),
      p('hen', 0, 1.08, 0.02, { bird: true, size: 1.35 })], // it sits on top, and then on your roof
    people: [{ role: 'worker', x: 0.1, z: 1.45, turn: -0.3 }],
  },
  pots: {
    deep: 1.4, long: 2.6, moment: 'footpath-pots', sound: 'pots', parts: () => [
      ...many(4, (k) => p('bigpot', -0.2, 0.27, -0.85 + k * 0.56, { cost: 60, breaks: k * 0.09 + 0.25, fly: k % 2 === 0 })), ...many(3, (k) => p('pot', -0.2, 0.66, -0.57 + k * 0.56, { cost: 40, size: 1.15, breaks: k * 0.08 + 0.1, fly: true })), ...many(2, (k) => p('pot', -0.2, 1.02, -0.29 + k * 0.56, { cost: 40, size: 1.15, breaks: k * 0.08, fly: true })), p('pot', 0.35, 0.17, 0.95, { cost: 40, breaks: 99, last: true }),
      ...later('shard', 24, 0.5, 2, 0.35, (k) => ({ size: 1.7, dye: ['#B5623A', '#A05230', '#C4754A'][k % 3] }))],
    people: [{ role: 'potter', x: -0.35, z: 1.5, turn: -0.2 }],
  },
  sabzi: {
    deep: 1.9, long: 2.8, moment: 'footpath-sabzi', sound: 'fruit-roll', parts: () => [
      p('sheet', 0.1, 0.012, 0, { cost: 20, dye: '#7D8E9C', heavy: 5, stays: true, wheels: true }), ...many(4, (k) => p('heap', 0.1 + (k % 2 ? 0.28 : -0.22), 0.16, -0.95 + k * 0.62, { gone: true, cost: 45, dye: VEG[k] })), p('scales', 0.45, 0.17, 1.05, { cost: 60, small: true }), ...many(2, (k) => p('pumpkin', -0.35, 0.13, 0.75 + k * 0.4, { cost: 40, size: 1.3, dye: '#D98A2B', fly: true })),
      ...later('veg', 10, 1, 2.2, 0.15, (k) => ({ fly: true, size: k % 4 === 2 ? 2.5 : 1.8, dye: VEG[k % 4] })), ...later('gourd', 4, 0.8, 2, 0.2, () => ({ fly: true, size: 1.6, dye: '#9CC25A' }))],
    people: [{ role: 'sabziwali', x: -0.7, z: -0.25, turn: 0, rest: 'squat' }, { role: 'other', x: 0.95, z: 0.5, turn: Math.PI }],
  },
  panipuri: {
    deep: 1.9, long: 2.2, moment: 'footpath-panipuri', sound: 'splash', parts: () => [
      p('stand', 0, 0.45, 0, { cost: 60, dye: '#B9343A' }), p('tray', 0, 0.94, 0, { cost: 40, fly: true }), p('dome', 0, 1.16, 0.05, { gone: true, cost: 120 }), p('pot', -0.05, 1.12, -0.42, { cost: 60, breaks: 0.05, fly: true }),
      ...later('puri', 16, 0.8, 0.8, 1.1, () => ({ fly: true, size: 2.7, dye: '#E3AE58' })), ...later('drop', 6, 0.5, 0.5, 1.1, () => ({ fly: true, size: 2.6, dye: '#8FB53C' })), ...later('shard', 4, 0.4, 0.4, 1, () => ({ size: 1.5, dye: '#B5623A' }))],
    people: [{ role: 'seller', x: -0.65, z: 0, turn: 0 }, { role: 'bua', x: 0.75, z: -0.4, turn: Math.PI }, { role: 'other', x: 0.7, z: 0.55, turn: Math.PI + 0.3 }],
  },
  mojris: {
    deep: 1.4, long: 2.6, moment: 'footpath-mojris', sound: 'crate', parts: () => [
      p('board', 0, 0.36, 0, { cost: 300 }), ...later('shoe', 12, 0.6, 1.8, 0.7, (k) => ({ fly: true, size: 2, dye: DYES[k % 8], turn: k })), p('shoe', -0.6, 1.4, 0, { later: true, thrown: true, size: 1.8, dye: '#6A452E' })],
    people: [{ role: 'seller', x: -0.6, z: 0.4, turn: 0, throws: true }],
  },
  quilts: {
    deep: 1.2, long: 2.6, moment: 'footpath-quilts', sound: 'cloth', parts: () => [
      ...many(10, (k) => p('quilt', ((k * 3) % 5 - 2) * 0.02, 0.09 + (k % 5) * 0.182, k < 5 ? -0.5 : 0.45, { cost: 75, dye: DYES[(k * 3 + 1) % 8], light: true, fly: k % 5 > 1 })), ...later('puff', 14, 0.6, 1.8, 0.7, () => ({ fly: true, size: 1.7, dye: '#F4F0E6', floats: 1.2 }))],
    people: [{ role: 'seller', x: 0, z: 1.35, turn: 0 }],
  },
  // In the open squares
  pigeons: { // they are always gone before you are there (pigeons.js)
    deep: 5, long: 5, open: true, moment: 'footpath-pigeons', sound: 'pigeons', parts: () => [p('grain', 0, 0.012, 0, { stays: true, small: true, flat: true }), p('bag', 2.0, 0.2, 2.6, { cost: 50, dye: '#D9C49A' }),
      ...many(26, (k) => { const a = k * 2.4, r = 0.35 + Math.sqrt(k / 26) * 2.6; return p('pigeon', Math.cos(a) * r, 0.13, Math.sin(a) * r, { bird: true, size: 1.45, turn: k * 1.9, dye: ['#8C93A3', '#7D8494', '#A3A8B4', '#6F7686', '#C9C5C0'][k % 5] }); })],
    people: [{ role: 'bua', x: 1.6, z: 2.5, turn: Math.PI + 0.9, rest: 'feed' }],
  },
  cart: {
    deep: 1.7, long: 2.6, open: true, moment: 'footpath-cart', sound: 'crate', parts: () => [
      p('cart', 0, 0.43, 0, { cost: 150, heavy: 1.6, stays: true, wheels: true }), ...many(8, (k) => p('tub', (k % 2 - 0.5) * 0.46, 1.05 + Math.floor(k / 4) * 0.36, (Math.floor(k / 2) % 2 - 0.5) * 0.85 * (k < 4 ? 1 : 0.8), { cost: 40, size: 1.05, fly: true, dye: ['#D8344C', '#2C6FA8', '#E9B429', '#2F9C6A', '#DB6396'][k % 5] }))],
    people: [{ role: 'seller', x: -0.2, z: 1.45, turn: -0.4, chases: 'cart' }],
  },
  cards: {
    deep: 2.6, long: 2.6, open: true, moment: 'footpath-cards', sound: 'cloth', parts: () => [
      p('sheet', 0, 0.012, 0, { half: [1.0, 0.01, 1.0], cost: 80, dye: '#A8443A' }), ...later('card', 14, 0.9, 0.9, 0.5, (k) => ({ fly: true, size: 1.7, floats: 0.8, turn: k, red: k % 2 === 0 })), ...many(4, (k) => p('fan', 0, 1, 0, { held: k, size: 1.25, small: true }))],
    people: many(4, (k) => ({ role: k === 2 ? 'other' : 'uncle', x: Math.cos(k * Math.PI / 2 + 0.4) * 0.8, z: Math.sin(k * Math.PI / 2 + 0.4) * 0.8, turn: k * Math.PI / 2 + 0.4 + Math.PI, rest: 'squat', holds: k === 1 })),
  },
  balloons: {
    deep: 1.4, long: 1.4, open: true, moment: 'footpath-balloons', sound: 'cloth', parts: () => [
      p('bag', 0.35, 0.2, 0.4, { cost: 60, dye: '#3564AB' }), ...many(11, (k) => { const a = k * 2.4, r = 0.16 + Math.sqrt(k / 11) * 0.52; return p('balloon', 0, 2.9, 0, { tied: [Math.cos(a) * r, 0.95 + 0.42 * Math.cos(k * 1.7) + (k < 3 ? 0.4 : 0), Math.sin(a) * r], size: 1.15, rises: true, cost: k > 7 ? 20 : 0, slips: k > 7, dye: ['#E23B4E', '#F2B92B', '#2FA06B', '#3B7FD0', '#E66CA8', '#F07F2E'][k % 6] }); })],
    people: [{ role: 'seller', x: 0, z: 0, turn: 0, rest: 'hold', holds: true, lifts: true }],
  },
};
// In the order you get to know them: so many in the first ride, one more in each ride after it
export const ORDER = ['chai', 'fruit', 'cloth', 'crates', 'pots', 'sabzi', 'panipuri', 'mojris', 'quilts'], FIRST = 4;
export const SQUARES = ['pigeons', 'cart', 'cards', 'balloons'], FIRST_SQUARES = 2; // and those in the squares, in the same way
