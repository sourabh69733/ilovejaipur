// How the auto you drive leans, dips and shakes, and which way the camera looks. Only sums, so that Node can measure how much
// it all sways (tools/3d-tiles/drive-rides.mjs). Everything here comes to rest without swinging past where it ends up.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), shortest = (a) => ((a % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI;

// A value with weight that comes to `to` as fast as it can without overshooting. w: how quickly, about 5 / w seconds to settle
export const weight = (at = 0) => ({ at, go: 0 });
export function settle(s, to, w, dt) {
  const x = s.at - to, k = (s.go + w * x) * dt, e = Math.exp(-w * dt);
  s.at = to + (x + k) * e; s.go = (s.go - w * k) * e;
  return s.at;
}

const LEAN = 0.048; // radians, the most it leans: not quite 3 degrees
export function createSway({ still = false } = {}) {
  const roll = weight(), pitch = weight(), turn = weight(), aside = weight();
  let speed = null, pull = 0, clock = 0, was = 0;
  const sway = {
    roll: 0, pitch: 0, lift: 0, // of the body
    view: 0, aside: 0, pull: 0, // the way the camera looks, metres to its side, and how fast you were a moment ago
    // me: from ride.js. road, ahead: which way the road goes there, and a little further on
    step(dt, me, road, ahead = road) {
      if (speed === null) { speed = pull = me.speed; turn.at = was = me.h; turn.go = 0; }
      const change = clamp((me.speed - speed) / Math.max(dt, 0.004), -9, 4);
      speed = me.speed; pull += (me.speed - pull) * Math.min(1, dt * 2.2); clock += dt;
      // The view goes with the road, and only a little with each small turn you make. If you really turn away from it, it comes along
      const off = shortest(me.h - road), aim = me.h - 0.92 * off * Math.exp(-((off / 0.7) ** 2)) + shortest(ahead - road);
      turn.at += shortest(aim - was) - (aim - was); was = aim; // the same way, however often round
      sway.view = still ? aim : settle(turn, aim, 4.2, dt);
      sway.aside = still ? 0 : settle(aside, -clamp(me.force / 6, -1, 1) * clamp((me.speed - 5) / 5, 0, 1) * 0.2, 2.4, dt);
      sway.pull = pull;
      if (still) return sway;
      // Out of a bend. The first bit of force it takes without leaning
      const force = Math.sign(me.force) * Math.max(0, Math.abs(me.force) - 0.5), run = clamp(Math.abs(me.speed) / 8, 0, 1.2);
      settle(roll, -LEAN * Math.tanh(force * 0.013 / LEAN), 6.5, dt);
      settle(pitch, clamp(change * 0.005, -0.035, 0.02), 7, dt);
      const bump = Math.sin(clock * 5.3) * Math.sin(clock * 2.1 + 1) * 0.004 * run + Math.sin(clock * 74) * 0.0008 * (1 - run * 0.7); // the road, and the engine
      sway.roll = roll.at + Math.sin(clock * 3.1) * 0.0012 * run;
      sway.pitch = pitch.at + bump * 0.4;
      sway.lift = bump;
      return sway;
    },
  };
  return sway;
}
