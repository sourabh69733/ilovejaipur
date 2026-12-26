// Things that happen one after the other, for the buttons of the test page and for the cost in tools/3d-tiles/check-sound.mjs.
// [second, sound, how, until]: with until it is asked for in every frame up to then, and gets quieter
export const SCENES = {
  // A minute of what may happen
  ride: { long: 60, list: [[0.5, 'tip', { loud: 0.6 }], [2, 'talk-passenger', { chars: 30 }], [5, 'horn-scooter', { loud: 0.7, side: -0.5 }], [6, 'near', { side: -0.8 }], [7, 'talk-driver', { chars: 24, side: -0.6 }], [9, 'horn'], [11, 'horn-truck', { loud: 0.8, side: 0.4 }], [14, 'tyres'], [14.5, 'crate'], [14.7, 'fruit', { side: 0.4 }], [15.5, 'talk-uncle', { chars: 40, side: 0.5 }], [19, 'cow', { loud: 0.8 }], [21, 'horn'], [21.4, 'horn'], [22, 'cow'], [24, 'talk-aunty', { chars: 34 }],
    [28, 'pigeons', { side: 0.6 }], [30, 'horn-bus', { loud: 0.9, side: -0.4 }], [32, 'scrape', { side: -0.6 }], [33, 'tyres'], [33.6, 'crash'], [35, 'talk-police', { chars: 30 }], [35.2, 'whistle', { loud: 0.7 }], [38, 'coins'], [41, 'monkey', { side: -0.4 }], [43, 'dog', { side: 0.6, loud: 0.7 }], [46, 'horn-bulb'], [48, 'horn-car', { side: 0.7, loud: 0.8 }], [50, 'near', { side: 0.7 }], [52, 'talk-boy', { chars: 22 }], [54, 'splash'], [57, 'tip']] },
  // Up the kerb, through the chai stall and the pots, and down again
  footpath: { long: 7, list: [[0.5, 'kerb'], [1.3, 'chairs', { side: -0.3 }], [1.5, 'steel', { side: -0.4 }], [1.9, 'talk-uncle', { chars: 26, side: -0.6 }], [2.6, 'chairs', { side: 0.3, loud: 0.8 }], [3.1, 'cloth'], [3.8, 'pots', { side: 0.4 }], [4.4, 'crate', { side: -0.3 }], [4.5, 'fruit'], [4.8, 'fruit-roll', { side: -0.4 }], [5.8, 'kerb']] },
  // Too fast back onto the road: a car, on the side, into the scooters and a railing
  crash: { long: 10, list: [[0.5, 'tyres'], [1.2, 'crash', { side: 0.3 }], [1.6, 'topple'], [1.8, 'horn-stuck', { loud: 0.8 }], [1.95, 'slide', {}, 4], [2.4, 'scooters', { side: -0.4, count: 7 }], [3.7, 'railing', { side: -0.5 }], [4.3, 'crowd-ooh', { loud: 0.9 }], [4.6, 'coins', { loud: 0.6 }]] },
  // Chappal in hand, once won and once lost
  fight: { long: 17, list: [[0, 'crowd-comes'], [0.4, 'talk-driver', { chars: 34, side: 0.4 }], [2, 'crowd-ooh'], [3.8, 'chappal-fly', { side: 0.5 }], [4.4, 'crowd-laugh', { loud: 0.8 }], [7, 'chappal-slap'], [7.2, 'crowd-roar'], [8, 'dhol-win'], [11.2, 'chappal-slap'], [11.5, 'crowd-laugh', { loud: 0.8 }], [12.6, 'trumpet-loss']] },
};
// At t seconds, each frame. seen: a Set that belongs to this run
export function act(sound, { list }, t, seen) {
  list.forEach(([at, name, how, until], i) => {
    if (t < at || (until ? t > until : seen.has(i))) return;
    seen.add(i); sound.play(name, until ? { ...how, loud: 1 - 0.8 * (t - at) / (until - at) } : how);
  });
}
