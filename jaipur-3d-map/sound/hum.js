// The street when nothing happens: a murmur by day, crickets by night, and somebody who hoots three streets away.
import { clamp } from './kit.js';

export const night = (hour) => clamp(Math.max((6 - hour) / 1.2, (hour - 19.5) / 2), 0, 1); // 0 by day, 1 at night
const crickets = (shelf) => shelf.keep('crickets', () => shelf.buffer(1.7, (d, rate) => {
  for (const [from, f, loud] of [[0.08, 4350, 1], [0.93, 4120, 0.6]]) for (let c = 0; c < 4; c++) { const a = Math.round((from + c * 0.062) * rate), n = Math.round(0.036 * rate); for (let i = 0; i < n; i++) d[a + i] += loud * Math.sin(Math.PI * i / n) ** 2 * Math.sin(2 * Math.PI * f * i / rate); }
}));

export function createHum(k, t) {
  const end = 1e6, air = k.noise(t, end, 'pink'), low = k.gain(), people = k.gain(), waves = k.gain(1), song = k.gain();
  k.line(air, k.filter('bandpass', 240, 0.5), low, k.out);
  const crowd = k.gain(1); for (const [f, q] of [[520, 2], [1150, 2.6]]) k.line(air, k.filter('bandpass', f, q), crowd);
  k.shake(waves.gain, t, end, 5, 2.2); k.line(crowd, waves, people, k.out); // it comes and goes, like a crowd
  k.line(k.loop(crickets(k.shelf), t, end), song, k.out);
  let was = '', next = t + 1.5;
  return {
    k,
    set(hour, busy, now) {
      const key = `${hour.toFixed(1)} ${busy.toFixed(2)}`; if (key === was) return; was = key;
      const dark = night(hour);
      low.gain.setTargetAtTime(0.35 + 0.65 * busy, now, 0.6); people.gain.setTargetAtTime(0.2 + 1.8 * busy, now, 0.6); song.gain.setTargetAtTime(0.22 * dark * (1 - 0.6 * busy), now, 0.8);
    },
    // Who makes a noise far away, and when: [name, loud, side] or nothing
    far(now, hour, busy) {
      if (now < next) return null;
      const dark = night(hour); next = now + k.between(1.6, 5.5) / (0.35 + busy);
      if (k.chance(dark * (1 - busy) * 0.75)) return ['dog', k.between(0.1, 0.24), k.between(-1, 1)];
      const name = k.pick(['horn-car', 'horn-car', 'horn-scooter', 'horn-scooter', 'horn-bulb', 'horn-truck', 'horn-bus']);
      return [name, k.between(0.08, 0.24), k.between(-1, 1)];
    },
  };
}
