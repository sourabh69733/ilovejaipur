// How the kite flies, with nothing drawn, so that tools/3d-tiles/kite-players.mjs can play it too.
// The wind comes and goes. In a gust you let go, the string runs out and the kite climbs. In a calm you hold, and your pull keeps
// it up. Holding also winds up some spring: let go as a gust arrives and the kite jumps.
export const LONG = 75, LOW = 8; // seconds of play, and the height in metres where the kite starts and never sinks below
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);
export const GUST = 0.5; // above this it is a gust

export function createFlight(rnd = Math.random) {
  // The whole wind is made at the start, so that what comes next can be shown: [from second, strength] with an easy change of 1.4 s
  const turns = [[-9, 0.12]];
  for (let t = 3; t < LONG + 12;) {
    turns.push([t, 0.8 + rnd() * 0.2]); t += 4.2 + rnd() * 2.4;
    turns.push([t, 0.04 + rnd() * 0.16]); t += 3.4 + rnd() * 1.8;
  }
  const windAt = (t) => {
    let k = turns.length - 1;
    while (k > 0 && turns[k][0] > t) k--;
    const [from, to] = turns[k], was = turns[k - 1]?.[1] ?? to;
    return was + (to - was) * smooth(clamp((t - from) / 1.4, 0, 1));
  };
  const f = {
    t: 0, height: LOW, best: LOW, speed: 0, wind: windAt(0), windAt, over: false,
    pull: 0, // 0 the string is loose, 1 tight. It follows your hand a moment later
    spring: 0, // 0 to 1, wound up by holding
    jump: 0, // metres a second still left from the last one
    step(dt, holding) {
      if (f.over) holding = f.wind < GUST; // when time is up it flies itself
      f.t += dt;
      const w = (f.wind = windAt(f.t));
      f.pull += ((holding ? 1 : 0) - f.pull) * (1 - Math.exp(-dt * 7));
      if (holding) f.spring = clamp(f.spring + dt * (w < 0.7 ? 0.45 : -0.5), 0, 1);
      else if (f.spring) { f.jump += f.spring * 7 * w; f.spring = 0; }
      const jump = f.jump * (1 - Math.exp(-dt * 1.6));
      f.jump -= jump;
      const loose = (w - 0.45) * (w > 0.45 ? 4.6 : 6), tight = 0.75 - w * 0.9;
      const thin = f.height > 90 ? clamp(1 - (f.height - 90) / 40, 0, 1) : 1; // up there it gets harder
      const to = loose + (tight - loose) * f.pull;
      f.speed += ((to > 0 ? to * thin : to) - f.speed) * (1 - Math.exp(-dt * 5));
      if (f.over) f.speed *= 0.5;
      f.height = Math.max(LOW, f.height + f.speed * dt + jump * thin);
      if (!f.over) { f.best = Math.max(f.best, f.height); if (f.t >= LONG) f.over = true; }
    },
  };
  return f;
}
