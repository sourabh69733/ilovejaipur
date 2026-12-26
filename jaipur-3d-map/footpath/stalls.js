// What stands on the footpath: the parts of each stall, its people and what it costs. Only numbers; shapes.js gives the parts a
// shape, sums.js moves them. In metres from the middle of the stall: x towards the road, y up, z along the shops, turn round y.
// Each part is one body: { look, x, y, z, turn, half: [x, y, z], cost, later, small, stays, dye }
//   later: only there once the stall is hit (the oranges that were a heap). small: left out from afar
//   gone: disappears when the stall is hit. stays: does not fall by itself, only when you touch it. heavy: hard to push
const HALF = { // half sizes of each look. round ones roll
  counter: [0.28, 0.43, 0.75], kettle: [0.12, 0.13, 0.12], stove: [0.17, 0.07, 0.17], glasses: [0.16, 0.05, 0.24], pole: [0.02, 1.1, 0.02], roof: [0.6, 0.02, 1.1], bench: [0.16, 0.22, 0.7], chair: [0.21, 0.42, 0.21],
  cart: [0.5, 0.43, 0.95], heap: [0.3, 0.17, 0.3], umbrella: [0.9, 0.6, 0.9], orange: [0.05, 0.05, 0.05], crate: [0.2, 0.15, 0.27], tomatoes: [0.18, 0.05, 0.24], pot: [0.17, 0.17, 0.17], bigpot: [0.27, 0.27, 0.27], shard: [0.08, 0.02, 0.08],
  rail: [0.03, 0.9, 1.25], sari: [0.02, 0.62, 0.19], rolls: [0.16, 0.36, 0.5], sheet: [0.72, 0.01, 1.3], veg: [0.06, 0.05, 0.06], gourd: [0.05, 0.05, 0.17], pumpkin: [0.16, 0.12, 0.16], scales: [0.12, 0.16, 0.2],
  stand: [0.34, 0.45, 0.34], tray: [0.4, 0.04, 0.4], dome: [0.27, 0.2, 0.27], puri: [0.035, 0.03, 0.035], drop: [0.03, 0.04, 0.03], board: [0.42, 0.36, 1.0], shoe: [0.13, 0.05, 0.05], quilt: [0.3, 0.09, 0.42], drape: [1.1, 0.02, 0.45], puff: [0.12, 0.09, 0.12],
};
export const ROUND = new Set(['orange', 'veg', 'pumpkin', 'puri', 'gourd', 'kettle', 'pot', 'bigpot', 'puff', 'drop']);
const DYES = ['#C22C44', '#E08A2B', '#1F8574', '#96307A', '#E6B733', '#3564AB', '#6E9B3C', '#DB6396'], CHAIRS = ['#C23B3B', '#2C6FA8', '#E9E4D8', '#3C8A5A'], VEG = ['#C8372D', '#5B2A54', '#B9925A', '#5E8F3A'];
const p = (look, x, y, z, more = {}) => ({ look, x, y, z, turn: 0, half: HALF[look], cost: 0, ...more });
const many = (n, f) => Array.from({ length: n }, (_, k) => f(k));
const later = (look, n, wide, long, y, more) => many(n, (k) => p(look, ((k * 0.618) % 1 - 0.5) * wide, y + (k % 3) * 0.08, ((k * 0.7549) % 1 - 0.5) * long, { later: true, small: true, ...more?.(k) }));
const roof = (x, y, z, long, dye) => [1, -1].map((e) => p('roof', x + e * 0.02, y, z, { turn: e > 0 ? 0 : Math.PI, half: [0.75, 0.02, long / 2], tilt: 0.32, dye, wing: e, stays: true }));

// deep, long: the ground it needs. people: { role, x, z, turn, sits, cook }, turn 0 looks to the road. moment: what the lines call it
export const STALLS = {
  chai: {
    deep: 2.3, long: 4.2, moment: 'footpath-chai', sound: 'chairs', parts: () => [
      p('counter', -0.25, 0.43, -1.1, { cost: 400, heavy: 2, dye: '#2F6FA0' }), p('stove', -0.25, 0.93, -1.45, { cost: 150 }), p('kettle', -0.25, 1.13, -1.45, { cost: 250 }), p('glasses', -0.2, 0.92, -0.75, { cost: 120, small: true }),
      ...[[-0.85, -1.95], [0.35, -1.95], [-0.85, -0.25], [0.35, -0.25]].map(([x, z]) => p('pole', x, 1.1, z)), ...roof(-0.25, 2.42, -1.1, 2.1, '#2C6FA8'),
      p('bench', 0.55, 0.22, 0.75, { cost: 200, turn: 0.04 }), ...[[-0.55, 0.55, 0.5], [-0.65, 1.3, 0.1], [0.05, 1.85, -1.2]].map(([x, z, turn], k) => p('chair', x, 0.42, z, { turn, cost: 350, dye: CHAIRS[k] }))],
    people: [{ role: 'chaiwala', x: -0.85, z: -1.1, turn: 0, cook: true }, { role: 'uncle', x: 0.55, z: 0.45, turn: Math.PI, sits: true, seat: 8 }, { role: 'uncle', x: -0.55, z: 0.55, turn: 0.4, sits: true, seat: 11 }, { role: 'uncle', x: -0.65, z: 1.3, turn: 0, sits: true, seat: 12 }],
  },
  fruit: {
    deep: 1.7, long: 2.6, moment: 'footpath-fruit', sound: 'fruit-roll', parts: () => [
      p('cart', 0, 0.43, 0, { cost: 300, heavy: 2, stays: true }), ...many(3, (k) => p('heap', 0, 1.02, -0.6 + k * 0.6, { gone: true, cost: 280, dye: ['#E8821E', '#E9B429', '#C8372D'][k] })), p('umbrella', -0.1, 2.0, 0.1, { cost: 150, dye: DYES[1], stays: true }),
      ...later('orange', 30, 0.7, 1.6, 1.0, (k) => ({ dye: ['#E8821E', '#E9B429', '#C8372D'][k % 3] }))],
    people: [{ role: 'seller', x: -0.75, z: 0.5, turn: 0 }, { role: 'other', x: 0.85, z: -0.4, turn: Math.PI }],
  },
  cloth: {
    deep: 1.5, long: 3.4, moment: 'footpath-cloth', sound: 'cloth', parts: () => [
      p('rail', 0.1, 0.9, -0.35, { cost: 200 }), ...many(6, (k) => p('sari', 0.1, 1.12, -1.35 + k * 0.4, { cost: 450, dye: DYES[k], cloth: true, })), ...many(2, (k) => p('rolls', 0.05 - k * 0.38, 0.36, 1.25, { cost: 600, dye: DYES[k * 3 + 1] })), p('drape', 0, 1, 0, { later: true, drape: true, dye: DYES[0] })],
    people: [{ role: 'seller', x: -0.5, z: 0.2, turn: 0 }, { role: 'bua', x: 0.75, z: -0.9, turn: Math.PI }],
  },
  crates: {
    deep: 1.1, long: 2.2, moment: 'footpath-crates', sound: 'crate', parts: () => many(9, (k) => { const row = k < 4 ? 0 : k < 7 ? 1 : 2, n = [4, 3, 2][row], j = k - [0, 4, 7][row]; return p('crate', ((k * 7) % 3 - 1) * 0.03, 0.15 + row * 0.305, (j - (n - 1) / 2) * 0.56, { cost: 90, turn: ((k * 5) % 7 - 3) * 0.03, dye: ['#A9773F', '#8E6232', '#BC8A4E'][k % 3], full: k > 6 }); }),
    people: [{ role: 'worker', x: 0.1, z: 1.45, turn: -0.3 }],
  },
  pots: {
    deep: 1.4, long: 2.6, moment: 'footpath-pots', sound: 'pots', parts: () => [
      ...many(4, (k) => p('bigpot', -0.2, 0.27, -0.85 + k * 0.56, { cost: 180, breaks: k * 0.09 + 0.25 })), ...many(3, (k) => p('pot', -0.2, 0.66, -0.57 + k * 0.56, { cost: 90, breaks: k * 0.08 + 0.1 })), ...many(2, (k) => p('pot', -0.2, 0.99, -0.29 + k * 0.56, { cost: 90, breaks: k * 0.08 })), p('pot', 0.35, 0.17, 0.95, { cost: 90, breaks: 99, last: true }),
      ...later('shard', 26, 0.5, 2, 0.35, (k) => ({ dye: ['#B5623A', '#A05230', '#C4754A'][k % 3] }))],
    people: [{ role: 'potter', x: -0.35, z: 1.5, turn: -0.2 }],
  },
  sabzi: {
    deep: 1.9, long: 2.8, moment: 'footpath-sabzi', sound: 'fruit-roll', parts: () => [
      p('sheet', 0.1, 0.012, 0, { cost: 60, dye: '#7D8E9C' }), ...many(4, (k) => p('heap', 0.1 + (k % 2 ? 0.28 : -0.22), 0.16, -0.95 + k * 0.62, { gone: true, cost: 160, dye: VEG[k] })), p('scales', 0.45, 0.17, 1.05, { cost: 220, small: true }), ...many(2, (k) => p('pumpkin', -0.35, 0.13, 0.75 + k * 0.4, { cost: 70, dye: '#D98A2B' })),
      ...later('veg', 20, 1, 2.2, 0.15, (k) => ({ dye: VEG[k % 4] })), ...later('gourd', 5, 0.8, 2, 0.2, () => ({ dye: '#7FA650' }))],
    people: [{ role: 'sabziwali', x: -0.7, z: -0.25, turn: 0 }, { role: 'other', x: 0.95, z: 0.5, turn: Math.PI }],
  },
  panipuri: {
    deep: 1.9, long: 2.2, moment: 'footpath-panipuri', sound: 'splash', parts: () => [
      p('stand', 0, 0.45, 0, { cost: 200, dye: '#B9343A' }), p('tray', 0, 0.94, 0, { cost: 80 }), p('dome', 0, 1.16, 0.05, { gone: true, cost: 240 }), p('pot', -0.05, 1.12, -0.42, { cost: 90, breaks: 0.05 }),
      ...later('puri', 34, 0.6, 0.6, 1.1, () => ({ dye: '#D9A04A' })), ...later('drop', 10, 0.5, 0.5, 1.1, () => ({ dye: '#7E9A3A' })), ...later('shard', 6, 0.4, 0.4, 1, () => ({ dye: '#B5623A' }))],
    people: [{ role: 'seller', x: -0.65, z: 0, turn: 0 }, { role: 'bua', x: 0.75, z: -0.4, turn: Math.PI }, { role: 'other', x: 0.7, z: 0.55, turn: Math.PI + 0.3 }],
  },
  mojris: {
    deep: 1.4, long: 2.6, moment: 'footpath-mojris', sound: 'crate', parts: () => [
      p('board', 0, 0.36, 0, { cost: 150 }), ...later('shoe', 18, 0.6, 1.8, 0.7, (k) => ({ dye: DYES[k % 8], turn: k })), p('shoe', -0.6, 1.4, 0, { later: true, thrown: true, dye: '#6A452E' })],
    people: [{ role: 'seller', x: -0.6, z: 0.4, turn: 0, throws: true }],
  },
  quilts: {
    deep: 1.2, long: 2.6, moment: 'footpath-quilts', sound: 'cloth', parts: () => [
      ...many(10, (k) => p('quilt', ((k * 3) % 5 - 2) * 0.02, 0.09 + (k % 5) * 0.182, k < 5 ? -0.5 : 0.45, { cost: 500, dye: DYES[(k * 3 + 1) % 8], light: true })), ...later('puff', 22, 0.6, 1.8, 0.7, () => ({ dye: '#F4F0E6', floats: true }))],
    people: [{ role: 'seller', x: 0, z: 1.35, turn: 0 }],
  },
};
// In the order you get to know them: so many in the first ride, one more in each ride after it
export const ORDER = ['chai', 'fruit', 'cloth', 'crates', 'pots', 'sabzi', 'panipuri', 'mojris', 'quilts'], FIRST = 4;
