// How the kite flies, with nothing drawn, so that tools/3d-tiles/kite-players.mjs can play it too.
// The wind comes and goes. In a gust you let go, the string runs out and the kite climbs. In a calm you hold, and your pull keeps
// it up. Holding also winds up some spring: let go just as a gust arrives and the kite jumps. That moment can be seen coming, and
// it is what a good player gets better at. Later on the gusts are less regular.
export const LONG = 75, LOW = 8; // seconds of play, and the height in metres where the kite starts and never sinks below
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);
export const GUST = 0.5, JUMP = 6.5; // above this it is a gust, and the metres of the best jump

export const KITES = [20, 34, 48, 62, 76, 95]; // how high the others fly

export function createFlight(rnd = Math.random) {
  // The whole wind is made at the start, so that what comes next can be shown: [from second, strength] with an easy change of 1.4 s
  const turns = [[-9, 0.12]];
  for (let t = 3; t < LONG + 12;) {
    const odd = clamp((t - 14) / 26, 0, 1), uneven = (middle, early, late) => middle + (rnd() * 2 - 1) * (early + (late - early) * odd);
    turns.push([t, uneven(0.86 - odd * 0.04, 0.08, 0.18)]); t += uneven(5.2, 0.6, 2.4);
    turns.push([t, uneven(0.14, 0.06, 0.14)]); t += uneven(4 - odd * 0.2, 0.5, 1.7);
  }
  // When each gust gets going, which is the moment to let go
  const gusts = [];
  const windAt = (t) => {
    let k = turns.length - 1;
    while (k > 0 && turns[k][0] > t) k--;
    const [from, to] = turns[k], was = turns[k - 1]?.[1] ?? to;
    return was + (to - was) * smooth(clamp((t - from) / 1.4, 0, 1));
  };
  for (let t = 0, was = false; t < LONG + 6; t += 0.02) { const on = windAt(t) >= GUST; if (on && !was) gusts.push(t); was = on; }
  const f = {
    t: 0, height: LOW, best: LOW, speed: 0, wind: windAt(0), windAt, over: false,
    pull: 0, // 0 the string is loose, 1 tight. It follows your hand a moment later
    spring: 0, // 0 to 1, wound up by holding
    jump: 0, // metres still to come from the last one
    release: null, // the last time you let go: { t, off: seconds after the gust came, less than 0 before it, good: 0 to 1, metres }
    step(dt, holding) {
      if (f.over) holding = f.wind < GUST; // when time is up it flies itself
      f.t += dt;
      const w = (f.wind = windAt(f.t));
      f.pull += ((holding ? 1 : 0) - f.pull) * (1 - Math.exp(-dt * 7));
      if (holding) f.spring = clamp(f.spring + dt * (w < 0.7 ? 0.45 : -0.5), 0, 1);
      else if (f.spring) {
        const off = gusts.map((g) => f.t - g).reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a)), good = Math.exp(-((off / 0.42) ** 2)) * Math.min(1, f.spring * 1.3);
        if (f.spring > 0.2 && Math.abs(off) < 2.2) { f.jump += good * JUMP; f.release = { t: f.t, off, good, metres: good * JUMP }; }
        f.spring = 0;
      }
      const jump = f.jump * (1 - Math.exp(-dt * 1.6));
      f.jump -= jump;
      const loose = (w - 0.45) * (w > 0.45 ? 3.6 : 4.5), tight = 0.45 - w * 0.7;
      const thin = f.height > 60 ? clamp(1 - (f.height - 60) / 75, 0, 1) : 1; // up there it gets harder
      const to = loose + (tight - loose) * f.pull;
      f.speed += ((to > 0 ? to * thin : to) - f.speed) * (1 - Math.exp(-dt * 5));
      if (f.over) f.speed *= 0.5;
      f.height = Math.max(LOW, f.height + f.speed * dt + jump * thin);
      if (!f.over) { f.best = Math.max(f.best, f.height); if (f.t >= LONG) f.over = true; }
    },
  };
  return f;
}
