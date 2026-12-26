// The quarrel after a hard crash: fight/ joined to the ride. After you run hard into a vehicle its driver gets out, once a ride at
// most and not in its first seconds. First the two of you come to rest, then the ride stands still for as long as fight.holds.
// If any of it fails, it is dropped and the ride goes on without it: nothing in here may throw.
//
//   const quarrel = await createQuarrel({ group, phone, calm, shared, site, open, hear, say, mode });
//   quarrel.begin();                              // a ride starts: one fight is possible again
//   if (quarrel.crashed(e, ride)) ...             // e: an event of ride.js. True: somebody is about to get out, so say nothing else
//   quarrel.step(dt, me, stage);                  // every frame. While quarrel.due you brake, while quarrel.holds nothing of the ride moves
//   const to = quarrel.aim(camera, [x, y, z], dt) // moves the camera to the fight and back, and says where to look
//   const r = quarrel.take();                     // once, when it is over: { won, left, rupees, name, best }
export const AFTER = 8; // seconds of a ride in which nobody gets out yet
const HARD = 5; // metres a second into something: a crash, as in crash.js. Its own, so that this file needs nothing of the ride
const REST = [0.6, 2.2], APART = 11; // seconds after the crash: not before, and whatever still moves by then. Metres: farther apart there is nobody to shout at
const HIGH = 2.25; // metres: higher than any vehicle
const TURN = 1.4; // seconds a spoken line gets before the next one may cut it off: an answer and what comes back are 0.45 s apart
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Whether this event of the ride brings somebody out. Only sums, for Node. open(kind): whether the driver of such a vehicle gets out yet (levels.js)
export const wants = (e, { seconds, stage, cars, fought, open }) => e.what === 'crash' && !!e.o && !fought && seconds >= AFTER && (stage === 'pickup' || stage === 'ride') && cars.includes(e.o) && !!open(e.o.kind);

// group: the street's own frame, as for events/. site: the street (world, wall, walk). open(kind): see wants. hear({ name, u, v, loud, chars }): a sound
// say({ who, text }): a line of the fight, spoken. who: driver for you, aunty or others for them, uncles. Gives a handle with on, or nothing
export async function createQuarrel({ group, phone = false, calm = false, shared, site, open = () => true, hear = () => {}, say = () => null, mode = 'full' }) {
  let voice = null, next = null, spoke = 0; // the line that is being said, the one that waits for it, and for how long it has been said
  let fight = null, due = null, fought = false, held = false, seconds = 0, news = null, glide = 0, shot = null, logged = false, cars = [];
  const free = (u, v) => { const [x, z] = site.world(u, v); return site.walk.room(x, z) > 0.25; };
  function drop(error) { // it failed: the ride goes on without it
    if (error && !logged) { console.error(error); logged = true; }
    const f = fight; fight = due = shot = next = null; hush();
    try { f?.panel.remove(); f?.group.removeFromParent(); f?.dispose(); } catch { /* it is gone either way */ }
  }
  const hush = () => { try { voice?.stop?.(); } catch { /* it is silent either way */ } voice = null; };
  // What is said in the fight, aloud. One at a time, and the last one wins: a line that waits is dropped for a newer one
  function talk(dt) {
    const WHO = { you: 'driver', uncles: 'uncles' };
    for (const l of fight.said) if (l.text) next = { who: WHO[l.who] ?? (fight.bout.who === 'aunty' ? 'aunty' : 'others'), text: l.text };
    spoke += dt;
    if (next && (!voice?.on || spoke > TURN)) { voice = say(next) ?? null; next = null; spoke = 0; }
  }
  const safe = (f, other) => { if (!fight) return other; try { return f(); } catch (error) { drop(error); return other; } };
  try {
    const { createFight } = await import('../fight/fight.js');
    fight = createFight({ phone, calm, mode, shared, free: (u, v) => { try { return free(u, v); } catch { return true; } } });
    await fight.ready; group.add(fight.group);
  } catch (error) { drop(error); }

  const quarrel = {
    get panel() { return fight?.panel ?? null; }, get fight() { return fight; },
    get holds() { return safe(() => fight.holds, false); }, // the ride stands still
    get due() { return !!due; }, // somebody gets out in a moment: you brake
    get fought() { return fought; }, get seconds() { return seconds; },
    get triangles() { return safe(() => (fight.state === 'idle' ? 0 : fight.triangles), 0); },
    set mode(m) { safe(() => { fight.mode = m; }); },
    begin() { next = null; hush(); due = news = null; fought = held = false; seconds = 0; safe(() => fight.rest()); },
    crashed(e, ride) {
      if (!fight || due || !wants(e, { seconds, stage: ride.stage, cars: ride.cars, fought, open }) || safe(() => fight.state, '') !== 'idle') return false;
      due = { o: e.o, fast: e.fast ?? HARD, t: 0 }; cars = ride.cars; e.o.angry = Math.max(e.o.angry ?? 0, 4); // it waits for you
      return true;
    },
    step(dt, me, stage) {
      seconds += dt;
      if (due) {
        due.t = me.wreck ? 0 : due.t + dt; // first you have to stand on your wheels again
        const { o } = due, rests = !o.loose && !o.heel && Math.abs(me.speed) < 0.6 && !me.stun;
        if (stage !== 'pickup' && stage !== 'ride' || Math.hypot(o.u - me.u, o.v - me.v) > APART) due = null;
        else if (due.t > REST[1] || (rests && due.t > REST[0])) {
          fought = safe(() => fight.start({ kind: o.kind, at: { u: o.u, v: o.v, h: o.h, long: o.long, wide: o.wide }, me, damage: clamp((due.fast - HARD) / 6, 0, 1) }), false);
          due = null;
        }
      }
      if (!fight) return;
      safe(() => { fight.step(dt, fight.holds ? { ...me, speed: 0 } : me); for (const h of fight.heard) hear(h); talk(dt); });
      if (held && !quarrel.holds) news = safe(() => fight.result, null); // also when a key or a tap ended it between two steps
      held = quarrel.holds;
    },
    take() { const r = news; news = null; return r; },
    // The camera: to where the fight wants it while it holds, and back in a glide. to: where the ride looks, [x, y, z]. Gives where to look
    aim(camera, to, dt) { try { return aimed(camera, to, dt); } catch (error) { drop(error); return to; } },
    rest() { due = next = null; hush(); safe(() => fight.rest()); },
    dispose() { due = next = null; hush(); if (fight) drop(null); },
  };
  function aimed(camera, to, dt) {
    const now = quarrel.holds ? safe(() => fight.view(camera.aspect), null) : null;
    if (now) shot = now;
    glide = calm ? (now ? 1 : 0) : glide + ((now ? 1 : 0) - glide) * (1 - Math.exp(-dt * 7));
    if (!shot || glide < 0.003) { glide = 0; shot = now; return to; }
    const world = ([u, v, y]) => { const [x, z] = site.world(u, v); return [x, y, z]; }, mix = (p, q, k) => p.map((a, i) => a + (q[i] - a) * k);
    const at = world(shot.at), eye = world(shot.eye);
    let far = 1; // it knows no walls: back from what they look at, as far as there is room
    for (let t = 0.2; t <= 1.001; t += 0.1) if (site.wall(...mix(at, eye, t))) { far = Math.max(0.1, t - 0.15); break; }
    const own = camera.position.toArray(), there = mix(at, eye, far); let from = mix(there, own, 1 - glide);
    const [u, v] = site.local(from[0], from[2]);
    if (from[1] < HIGH && cars.some((o) => Math.hypot(o.u - u, o.v - v) < 1.3)) from[1] = HIGH; // nor any traffic: over it, never in it
    if (site.wall(...from)) from = site.wall(...there) ? own : there; // and no wall on the way there or back
    camera.position.set(...from); camera.fov += (shot.fov - camera.fov) * glide;
    return mix(to, at, glide);
  }
  return quarrel;
}
