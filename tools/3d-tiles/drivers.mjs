// People who drive in manual, for drive-rides.mjs and check-drive.mjs (which sends the text of this to Chrome, so it imports nothing).
// Each gives the pedals and the wheel for a moment: { steer, gas, brake, halt }. The careless ones do it for a while, then have to get there.
export const manualDrivers = (route) => {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), swing = (h) => Math.atan2(Math.sin(h), Math.cos(h));
  // Drives like somebody who wants to arrive: along the row it is in, slower into bends, and stands still in the marked place by the kerb
  const again = new WeakMap(); // stood still in the wrong place: back a little, and once more
  const sensible = (ride, { pass = 0, to = null } = {}) => {
    const { me } = ride, at = me.s + 3 + me.speed * 0.7, [a, b] = route.sides(at), near = ride.rest < 30 && !pass;
    if (Math.cos(me.off ?? 0) < 0.2) return { steer: me.off > 0 ? -1 : 1, gas: me.speed < 3 }; // thrown round: turn back first
    if (ride.rest < -2.6 && ride.rest > -26 && !pass) return { steer: me.speed > 0.05 ? 0 : clamp((me.off ?? 0) * 3, -1, 1), brake: true }; // past it: straight back
    const { back = 0, still = 0 } = again.get(ride) ?? {};
    if (!pass && back) { again.set(ride, { back: ride.rest > 9 || still > 700 ? 0 : 1, still: still + 1 }); return { steer: clamp((me.off ?? 0) * 3, -1, 1), brake: true }; }
    if (!pass && Math.abs(me.speed) < 0.1 && Math.abs(ride.rest) < 5 && !me.inBay) again.set(ride, { back: still > 60 ? 1 : 0, still: still > 60 ? 0 : still + 1 });
    const want = near ? a + 0.35 : to ?? clamp(-0.4, a + 0.5, b - 0.5), [u, v] = route.at(at, want), aim = swing(Math.atan2(v - me.v, u - me.u) - me.h);
    let bend = 0; for (let m = 0; m < 16; m += 2) bend = Math.max(bend, Math.abs(route.bend(me.s + m)));
    const pace = Math.min(8, Math.sqrt(3.6 / Math.max(bend, 0.01)), pass ? 9 : Math.sqrt(2 * 2.4 * Math.max(0, ride.rest - 0.4)) + (ride.rest > 1 ? 0.5 : 0));
    return { steer: clamp(aim * 2.6, -1, 1), gas: me.speed < pace - 0.4, halt: me.speed > pace + 0.4 };
  };
  const wild = { // t: seconds, r: random numbers
    'gas, no steering': () => ({ steer: 0, gas: true }),
    'gas, hard left': () => ({ steer: -1, gas: true }),
    'gas, hard right': () => ({ steer: 1, gas: true }),
    'gas, zigzag': (t) => ({ steer: Math.sin(t * 2.2) > 0 ? 1 : -1, gas: true }),
    'reverses a lot': (t, r, ride) => (t % 14 < 7 ? { ...sensible(ride, { pass: 1 }) } : { steer: Math.sin(t * 0.7), brake: true }),
    'jittery, manual': (t, r) => ({ steer: r() * 2 - 1, gas: r() < 0.7, brake: r() < 0.12, halt: r() < 0.05 }),
    'changes its mind': (t, r, ride) => (t % 15 < 8 ? { steer: Math.sin(t), gas: t % 5 < 4, brake: t % 5 > 4.4 } : { manual: false, steer: Math.sin(t * 1.7) }), // manual, automatic and back
    'gives it back': (t, r, ride) => (t % 11 < 6 ? { steer: t % 22 < 11 ? -1 : 1, gas: true } : { manual: false, steer: 0 }), // into the kerb, then automatic from there
  };
  const drivers = {
    sensible: (t, r, ride) => sensible(ride),
    'stands in the way': (t, r, ride) => { const { me } = ride; return ride.stage === 'ride' && t > 40 && t < 62 ? { steer: 0, halt: true } : sensible(ride, { to: 0.1 }); },
    'drives past both': (t, r, ride, mind) => { // a little past the first one, then on round; past the second one, then back
      const k = ride.stage === 'pickup' ? 'one' : 'two';
      if (ride.rest < 12 && ride.rest > 0) mind[k] ??= 'past';
      if (mind[k] === 'past' && (k === 'one' ? ride.rest > 60 : ride.rest < -9)) mind[k] = 'done';
      return sensible(ride, { pass: mind[k] !== 'done' && (mind[k] === 'past' || ride.rest < 40) ? 1 : 0 });
    },
  };
  for (const [name, f] of Object.entries(wild)) drivers[name] = (t, r, ride) => (t < 110 ? f(t, r, ride) : sensible(ride));
  return drivers;
};
