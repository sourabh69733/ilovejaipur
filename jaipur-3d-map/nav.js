// Moving around. Two ways: above the city (drag moves, scroll zooms) and on foot in the detailed places. On foot W A S D or the
// thumb pad walk, and the mouse or a drag looks. A click lets the page have the mouse, Escape gives it back. You have weight: you
// speed up, slow down, step up kerbs and slide along walls. The camera is your eyes, or it follows some steps behind you.
// A view is { target, distance, tilt, turn }: tilt 0 looks straight down, 90 level, more than 90 up. On foot the target is a point 12 m ahead.
import { Vector2, Vector3, Raycaster } from './vendor/three-0.187.0.c1c8ac9e.min.js';

const RAD = Math.PI / 180, AHEAD = 12;
const WALK = 2.4, RUN = 5.8, GAIN = 16, LOSE = 13; // metres a second, and how much of that you gain or lose each second
const CLOSE = 1.5, FAR = 7; // how far behind you the camera may be
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const shortest = (from, to) => ((to - from) % 360 + 540) % 360 - 180;

// The farther out, the more the view must look down. Otherwise zooming out ends in a flat sea of roofs.
const LEANS = [[60, 88], [110, 84], [250, 76], [500, 69], [1000, 60], [1750, 53], [2400, 50], [4500, 46], [9000, 40]];
const steepest = (distance) => {
  if (distance <= LEANS[0][0]) return LEANS[0][1];
  for (let i = 1; i < LEANS.length; i++) {
    const [d0, t0] = LEANS[i - 1], [d1, t1] = LEANS[i];
    if (distance <= d1) return t0 + (t1 - t0) * Math.log(distance / d0) / Math.log(d1 / d0);
  }
  return LEANS.at(-1)[1];
};

// One step from x, z towards nx, nz: as far as the walls let you, along them if need be (walk.js). Before the old city's map of
// open ground has arrived, you keep to the middle of its roads.
export function slide(street, x, z, nx, nz) {
  if (street.walk) return street.walk.slide(x, z, nx, nz);
  const n = street.nearest(...street.local(nx, nz)), at = street.world(n.u, n.v);
  return n.off < 0.002 ? [nx, nz] : Math.hypot(at[0] - x, at[1] - z) < 1 ? at : [x, z];
}

// street: the walkable part of the place in view, or null. landmark: the box around its monument. Both change with the place.
// floor: the height of the ground at a point. bounds: where the point looked at may go, [west, north, east, south] in x and z.
export function createNav({ camera, canvas, keys, size: [WIDTH, HEIGHT], street: firstStreet, landmark: firstLandmark, floor = () => 0, reduced, invalidate, onMode, onLook, onMiss, onLeave, onPov = () => {}, onCatch = () => {}, onWalk = () => {}, bump = (x, z) => [x, z], pov = {} }) {
  let street = firstStreet, landmark = firstLandmark, bounds = [60, 60 - HEIGHT, WIDTH - 60, -60], farthest = 2300;
  const home = () => street.HOME ?? street.STANDS.hawa, base = () => street?.ground ?? 0, tall = () => street.eye - base(), level = (x, z) => street.floor?.(x, z) ?? base();
  const target = new Vector3();
  let view = { target: [0, 0, 0], distance: 100, tilt: 45, turn: 0 }, wide = 0, nudge = null, lag = [0, 0], caught = false, freed = -1e4, calm = 0; // wide: 0 above, 1 on foot, for the field of view
  let foot = false, locked = false, flight = null, walk = null, facing = null;
  let zoomLeft = 0, zoomAt = null, pull = 0, glide = null, lastWheel = 0, quiet = false;
  const held = new Set(), stick = [0, 0];
  // You. turn: the way the body faces, as a view's turn. back: how far behind the camera is, 0 for your own eyes. field: field of view.
  const me = { x: 0, y: 0, z: 0, vx: 0, vz: 0, turn: 0, speed: 0, shown: false, body: false };
  let back = pov.back ?? 3.8, field = pov.field ?? 60, seat = 0, kick = 0, strides = 0, bob = 0, spin = 0, looked = 0, posing = false;

  const dirOf = ({ tilt, turn }) => [-Math.sin(tilt * RAD) * Math.sin(turn * RAD), -Math.cos(tilt * RAD), -Math.sin(tilt * RAD) * Math.cos(turn * RAD)];
  const eyeOf = (v) => { const d = dirOf(v); return v.target.map((t, i) => t - d[i] * v.distance); };
  const fromEye = (eye, v) => { const d = dirOf(v); return { ...v, target: eye.map((e, i) => e + d[i] * v.distance) }; };
  const copy = (v) => ({ ...v, target: [...v.target] });
  // How far the camera can go back from the head before it meets a wall or the ground
  const room = (from, to) => {
    const long = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]), low = Math.max(level(from[0], from[2]), level(to[0], to[2])) + 0.3;
    let k = 1;
    if (to[1] < low && from[1] > low) k = (from[1] - low) / (from[1] - to[1]);
    if (street?.wall) for (let d = 0.3; d < long * k; d += 0.15) if (street.wall(from[0] + (to[0] - from[0]) * d / long, from[1] + (to[1] - from[1]) * d / long, from[2] + (to[2] - from[2]) * d / long)) { k = Math.max(0, d - 0.35) / long; break; }
    return k;
  };
  const apply = (dt = 0) => {
    const narrow = camera.aspect < 0.8, eye = eyeOf(view), d = dirOf(view);
    camera.fov = narrow ? 58 + (field + 12 - 58) * wide : 45 + (field - 45) * wide;
    if (flight?.down) { [me.x, , me.z] = flight.e1; me.turn = flight.to.turn; } else if (foot) [me.x, , me.z] = eye;
    if (foot || flight?.down) me.y = (flight?.down ? flight.e1[1] : eye[1]) - tall();
    me.shown = foot || (me.shown && wide > 0.05);
    let at = eye;
    const settle = clamp((wide - 0.35) / 0.65, 0, 1), want = (posing ? 3 : back) * settle * settle * (3 - 2 * settle);
    if (street && wide > 0 && want > 0.01) { // over the shoulder, so you do not stand in your own way
      const a = view.turn * RAD, k = Math.min(1, want / 3), side = narrow ? (posing ? 0.04 : -0.19) * want : 0.6 * k, // on a phone you walk on the right, clear of the pad
        up = (posing ? 0 : 0.32) * k, late = Math.min(1, want / 2.5), full = [eye[0] - lag[0] * late + Math.cos(a) * side - d[0] * want, eye[1] + up - d[1] * want, eye[2] - lag[1] * late - Math.sin(a) * side - d[2] * want]; // it follows you a moment later
      const free = (foot && !flight ? room(eye, full) : 1) * want;
      seat = !dt || flight ? free : seat + (free - seat) * (1 - Math.exp(-dt * (free < seat ? 22 : 4))); // in quickly, out gently
      at = full.map((v, i) => eye[i] + (v - eye[i]) * seat / want);
    } else seat = 0;
    if (foot && !reduced.matches) { camera.fov += kick * (narrow ? 5 : 7); at[1] += Math.sin(strides) * bob * (seat > 0.6 ? 0.3 : 1); }
    me.body = seat > 0.75 || !foot || !!flight;
    target.set(at[0] + d[0], at[1] + d[1] - (narrow ? (posing ? 0.34 : 0.13) : 0.07) * Math.min(1, seat / 3), at[2] + d[2]); // you stand a little above the buttons
    camera.position.set(...at);
    camera.lookAt(target);
    target.set(...view.target);
  };

  const setFoot = (on) => {
    if (foot === on) return;
    foot = on;
    walk = glide = zoomAt = facing = nudge = null;
    lag = [0, 0];
    if (!on) letGo();
    zoomLeft = pull = me.vx = me.vz = me.speed = 0;
    quiet = true; // the rest of the same swipe must not carry on in the other mode
    onMode(on);
  };

  /* ---------- flights ---------- */
  function go(to, onFoot) {
    const from = copy(view), w0 = wide, w1 = onFoot ? 1 : 0, byEye = foot || onFoot;
    glide = walk = facing = nudge = null; lag = [0, 0]; zoomLeft = me.vx = me.vz = me.speed = 0;
    setFoot(onFoot);
    if (reduced.matches) { view = copy(to); wide = w1; constrain(); me.turn = to.turn; apply(); invalidate(); return; }
    const e0 = eyeOf(from), e1 = eyeOf(to);
    const far = byEye ? Math.hypot(e1[0] - e0[0], e1[2] - e0[2]) : Math.hypot(to.target[0] - from.target[0], to.target[2] - from.target[2]);
    flight = {
      from, to: copy(to), w0, w1, byEye, e0, e1, turn: shortest(from.turn, to.turn), start: 0, addTurn: 0, addTilt: 0, down: onFoot,
      time: byEye ? (far < 1 && foot && onFoot ? 500 : clamp(1100 + far * 1.6, 1100, 2400)) : clamp(900 + far * 0.8, 900, 2200), hump: clamp(far * 0.35 - Math.abs(to.distance - from.distance) * 0.3, 0, 500),
    };
    invalidate();
  }
  function flyStep(now) {
    flight.start ||= now;
    const t = clamp((now - flight.start) / flight.time, 0, 1), e = ease(t), { from, to, e0, e1 } = flight, mix = (a, b, k = e) => a + (b - a) * k;
    const pose = { distance: from.distance * (to.distance / from.distance) ** e, tilt: mix(from.tilt, to.tilt) + flight.addTilt, turn: from.turn + flight.turn * e + flight.addTurn };
    if (flight.byEye) {
      // Going down, sideways first and then down; going up, the other way round. Always above the roofs on the way.
      const side = ease(flight.down ? clamp(t / 0.8, 0, 1) : clamp((t - 0.2) / 0.8, 0, 1)), up = ease(flight.down ? clamp((t - 0.15) / 0.85, 0, 1) : clamp(t / 0.85, 0, 1));
      const eye = [mix(e0[0], e1[0], side), mix(e0[1], e1[1], up), mix(e0[2], e1[2], side)];
      if (street) eye[1] = Math.max(eye[1], Math.min(street.eye + street.off(eye[0], eye[2]) * 1.3, street.eye + 15.3));
      eye[1] = Math.max(eye[1], floor(eye[0], eye[2]) + 2);
      view = fromEye(eye, pose);
    } else view = { ...pose, target: from.target.map((v, i) => mix(v, to.target[i])), distance: pose.distance + flight.hump * Math.sin(Math.PI * e) };
    wide = mix(flight.w0, flight.w1);
    if (t === 1) flight = null;
  }

  /* ---------- on foot ---------- */
  const here = () => { const e = eyeOf(view); return street.local(e[0], e[2]); };
  const standing = ({ u, v, tilt, turn }) => { const [x, z] = street.world(u, v); return fromEye([x, level(x, z) + tall(), z], { distance: AHEAD, tilt, turn }); };
  const stand = (place) => { // go on foot if it is close, else fly there
    if (place.up && camera.aspect < 0.8) place = { ...place, tilt: place.up }; // a phone's narrow view shows the top of a tall building only if it looks up
    const near = street.nearest(place.u, place.v); // never inside a wall or a stall
    if (near.off > 0.01) place = { ...place, u: near.u, v: near.v };
    if (foot && !flight) {
      const points = street.path(here(), [place.u, place.v]), long = points?.at(-1)[2] ?? Infinity;
      if (reduced.matches) { view = standing({ ...place, tilt: place.tilt ?? view.tilt, turn: place.turn ?? view.turn }); apply(); invalidate(); return; }
      if (long < 60) {
        walk = { points: points.map(([u, v]) => street.world(u, v)), i: 1, pace: long > 7 ? 5.2 : WALK, stuck: 0 };
        facing = place.turn === undefined ? null : { turn: place.turn, tilt: place.tilt ?? view.tilt };
        if (facing) looked = 0;
        invalidate();
        return;
      }
    }
    go(standing({ ...place, tilt: place.tilt ?? 91, turn: place.turn ?? street.along(place.u, place.v, view.turn) }), true);
  };
  // To the street below the view, or to the place's first stand if the view is at its monument or no street is near
  const down = () => {
    if (!street) return;
    const near = street.nearest(...street.local(view.target[0], view.target[2]));
    const first = home(), close = Math.hypot(near.u - first.u, near.v - first.v) < 45, [x, , z] = view.target, there = landmark && x > landmark.min.x && x < landmark.max.x && z > landmark.min.z && z < landmark.max.z;
    stand(near.off > 60 || close || there ? first : { u: near.u, v: near.v });
  };
  const rise = () => {
    if (!foot) return;
    const [x, , z] = eyeOf(view);
    go({ target: [x, base() + 3, z], distance: 75, tilt: 62, turn: view.turn }, false);
  };
  const turnBy = (turn, tilt) => { view = fromEye(eyeOf(view), { ...view, turn: view.turn + turn, tilt: clamp(view.tilt + tilt, 50, 150) }); };
  const lookBy = (turn, tilt) => {
    if (flight) { flight.addTurn += turn; flight.addTilt += tilt; return; }
    facing = null; looked = performance.now();
    turnBy(turn, tilt);
  };
  function footStep(now, dt) {
    if (!dt) return;
    const has = (...k) => (k.some((key) => held.has(key)) ? 1 : 0);
    // Looking round with the keys
    const round = has('ArrowLeft') - has('ArrowRight'), tilt = has('PageUp') - has('PageDown');
    spin += (round - spin) * (1 - Math.exp(-dt * 12));
    if (Math.abs(spin) > 0.01) lookBy(spin * 95 * dt, 0); else spin = 0;
    if (tilt) lookBy(0, tilt * 45 * dt);
    if (glide) { lookBy(glide[0] * dt, glide[1] * dt); slow(dt, 7); }
    // Where you want to go, and how fast
    const side = has('d') - has('a') + stick[0], on = has('ArrowUp') - has('ArrowDown') + stick[1] + (nudge?.on ?? 0), push = Math.min(1, Math.hypot(side, on)), a = view.turn * RAD;
    let wx = 0, wz = 0;
    if (nudge && (nudge.left -= dt) < 0) nudge = null;
    if (push > 0.08) {
      walk = facing = null;
      if (!nudge) onWalk();
      const pace = (held.has('Shift') || Math.hypot(...stick) > 0.92 ? RUN : WALK) * push, l = Math.hypot(side, on);
      wx = (-Math.sin(a) * on + Math.cos(a) * side) / l * pace; wz = (-Math.cos(a) * on - Math.sin(a) * side) / l * pace;
    } else if (walk) {
      const p = walk.points;
      let rest = 0;
      while (walk.i < p.length - 1 && Math.hypot(p[walk.i][0] - me.x, p[walk.i][1] - me.z) < 0.7) walk.i++;
      for (let k = walk.i; k < p.length - 1; k++) rest += Math.hypot(p[k + 1][0] - p[k][0], p[k + 1][1] - p[k][1]);
      const dx = p[walk.i][0] - me.x, dz = p[walk.i][1] - me.z, d = Math.hypot(dx, dz);
      rest += d; walk.rest = rest;
      walk.stuck = me.speed < 0.25 ? walk.stuck + dt : 0;
      if (rest < 0.12 || walk.stuck > 1) walk = null;
      else { const pace = Math.min(walk.pace, Math.sqrt(2 * 7 * rest) + 0.15); wx = dx / d * pace; wz = dz / d * pace; }
    }
    // Weight: speed changes a little at a time, walls and people take their share
    const ax = wx - me.vx, az = wz - me.vz, change = Math.hypot(ax, az), k = Math.min(1, (wx || wz ? GAIN : LOSE) * dt / (change || 1));
    me.vx += ax * k; me.vz += az * k;
    const [x, , z] = eyeOf(view);
    if (Math.hypot(me.vx, me.vz) > 0.02) {
      const [bx, bz] = bump(x + me.vx * dt, z + me.vz * dt), [nx, nz] = slide(street, x, z, bx, bz);
      if (Math.hypot(nx - bx, nz - bz) > 0.002) { me.vx = (nx - x) / dt; me.vz = (nz - z) / dt; const v = Math.hypot(me.vx, me.vz); if (v > RUN) { me.vx *= RUN / v; me.vz *= RUN / v; } }
      view.target[0] += nx - x; view.target[2] += nz - z;
      lag[0] += nx - x; lag[1] += nz - z;
      me.speed = Math.hypot(nx - x, nz - z) / dt;
      if (me.speed > RUN * 1.2) me.speed = RUN;
    } else me.vx = me.vz = me.speed = 0;
    // Up and down kerbs and steps, and the camera catching up
    const [px, , pz] = eyeOf(view), lift = level(px, pz) - me.y, follow = Math.exp(-dt * 9);
    view.target[1] += Math.abs(lift) < 0.002 ? lift : lift * (1 - Math.exp(-dt * 13));
    lag = Math.hypot(...lag) < 0.004 ? [0, 0] : lag.map((v) => v * follow);
    // The body turns the way it goes. With your own eyes, or put down before something to see, it faces where you look.
    const goes = Math.atan2(-me.vx, -me.vz) / RAD, to = posing && me.speed < 0.2 ? view.turn + 180 : back < CLOSE && !posing ? view.turn : me.speed > 0.3 ? goes : facing && !walk ? facing.turn : me.turn;
    me.turn += shortest(me.turn, to) * (1 - Math.exp(-dt * 12));
    // On the way to a place tapped, the view swings round behind you, and at the end to what is there to see
    if (facing && (!walk || walk.rest < 6)) {
      const dt1 = 1 - Math.exp(-dt * 3), turn = shortest(view.turn, facing.turn), lift = facing.tilt - view.tilt;
      turnBy(turn * dt1, lift * dt1);
      if (!walk && Math.abs(turn) < 0.3 && Math.abs(lift) < 0.3) facing = null;
    } else if (walk && walk.rest > 1.5 && me.speed > 1 && now - looked > 1200) { const off = shortest(view.turn, goes); if (Math.abs(off) < 150) turnBy(off * (1 - Math.exp(-dt * 1.5)), 0); }
    // Steps: a little rise and fall, and a wider view at a run
    strides += me.speed * dt * (me.speed > 3.5 ? 5.2 : 8.4);
    bob += (Math.min(1, me.speed / 2.5) * 0.022 - bob) * (1 - Math.exp(-dt * 8));
    if (bob < 0.0004) bob = 0;
    const fast = clamp((me.speed - 3.2) / 2.5, 0, 1);
    kick += (fast - kick) * (1 - Math.exp(-dt * 5));
    if (kick < 0.004 && !fast) kick = 0;
  }
  // The camera nearer or farther behind you. All the way in it is your own eyes, all the way out you leave the ground.
  const seatBy = (amount) => {
    if (amount < 0) { pull = 0; back = back <= CLOSE + 0.05 ? 0 : Math.max(CLOSE, back + amount * 5); }
    else if (back >= FAR) { pull += amount; if (pull > 0.5) { rise(); return; } }
    else back = Math.min(FAR, Math.max(CLOSE, back + amount * 5));
    onPov();
  };
  const slow = (dt, rate) => { const k = Math.exp(-dt * rate); glide = glide.map((v) => v * k); if (Math.hypot(...glide) < 0.5) glide = null; };

  /* ---------- above ---------- */
  const caster = new Raycaster(), at = new Vector2();
  const aim = (x, y) => { const r = canvas.getBoundingClientRect(); camera.updateMatrixWorld(); caster.setFromCamera(at.set((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), camera); return caster.ray; };
  const ground = (x, y) => { const { origin: o, direction: d } = aim(x, y); const far = d.y < -0.002 ? (view.target[1] - o.y) / d.y : Infinity; return { far, x: o.x + d.x * far, z: o.z + d.z * far, slope: -d.y }; };
  const move = (side, ahead) => {
    const a = view.turn * RAD;
    view.target[0] += Math.cos(a) * side - Math.sin(a) * ahead;
    view.target[2] += -Math.sin(a) * side - Math.cos(a) * ahead;
  };
  const offRoad = () => (street ? street.nearest(...street.local(view.target[0], view.target[2])).off : Infinity);
  const closest = () => (!street ? 45 : offRoad() < 45 ? 20 : 60);
  function zoom(factor, x, y) {
    const low = Math.min(view.distance, closest()), distance = clamp(view.distance * factor, low, Math.max(farthest, view.distance)), f = distance / view.distance;
    if (x !== undefined) {
      const { origin: o, direction: d } = aim(x, y), far = Math.min(d.y < -0.002 ? (view.target[1] - o.y) / d.y : Infinity, view.distance * 1.15); // towards the pointer, but never to the horizon
      for (const [i, k] of [[0, 'x'], [2, 'z']]) { const p = o[k] + d[k] * far; view.target[i] = p + (view.target[i] - p) * f; }
    }
    if (f < 1) { const g = street && offRoad() < 300 ? base() : floor(view.target[0], view.target[2]); view.target[1] = Math.max(Math.min(g + 3, view.target[1]), g + (view.target[1] - g) * f); }
    view.distance = distance;
    if (factor < 1 && street && distance <= 20.5 && offRoad() < 25) down(); // zooming in all the way ends in the street
  }
  const orbit = (turn, tilt) => { view.turn += turn; view.tilt = clamp(view.tilt + tilt, 1, 88); };
  function aboveStep(dt) {
    const side = (held.has('ArrowRight') || held.has('d')) - (held.has('ArrowLeft') || held.has('a')), ahead = held.has('ArrowUp') - held.has('ArrowDown'), pace = view.distance * 0.9 * dt;
    if (held.has('Shift')) orbit(side * 70 * dt, -ahead * 45 * dt); else if (side || ahead) move(side * pace, ahead * pace);
    const keyed = held.has('-') - held.has('+');
    if (keyed) zoom(Math.exp(keyed * 1.6 * dt));
    if (zoomLeft && !foot) {
      const d = reduced.matches ? zoomLeft : zoomLeft * (1 - Math.exp(-dt * 13));
      zoomLeft = Math.abs(zoomLeft - d) < 0.002 ? 0 : zoomLeft - d;
      zoom(Math.exp(d), ...(zoomAt ?? []));
    }
    if (glide && !foot) { move(glide[0] * dt, glide[1] * dt); slow(dt, 5); }
  }
  function constrain(free) {
    if (foot || (flight && flight.byEye)) return;
    const t = view.target;
    t[0] = clamp(t[0], bounds[0], bounds[2]); t[2] = clamp(t[2], bounds[1], bounds[3]);
    if (!free) view.tilt = Math.min(view.tilt, steepest(view.distance));
    // Stay above the rooftops and hills: at least 14 m up, but lower over the open road of the detailed stretch.
    const eye = eyeOf(view), off = street ? street.off(eye[0], eye[2]) : Infinity, ground = floor(eye[0], eye[2]);
    const lowest = Math.max(off < 120 ? clamp(street.eye + off * 1.3, street.eye, street.eye + 15.3) : ground + 14, ground + 2);
    view.tilt = Math.min(view.tilt, Math.acos(clamp((lowest - t[1]) / view.distance, -0.05, 1)) / RAD);
  }

  /* ---------- from above, where a click leads ---------- */
  function spotAt(x, y) {
    if (!street || locked || foot) return null;
    const { origin: o, direction: d } = aim(x, y), hawa = home(), g0 = base();
    const near = landmark && caster.ray.intersectsBox(landmark), to = (px, pz) => street.nearest(...street.local(px, pz));
    if (near) return hawa;
    if (d.y > -0.02) return null;
    let best = null; // a shop front counts as the road before it
    for (let h = 12; h >= 0; h -= 3) { const far = (g0 + h - o.y) / d.y; if (far < 0 || far > 4000) continue; const s = to(o.x + d.x * far, o.z + d.z * far); if (!best || s.off < best.off) best = s; }
    return best && best.off < 9 ? best : null;
  }
  const tap = (x, y, mouse) => {
    if (foot) { if (mouse) hold(); return; }
    const s = spotAt(x, y);
    if (!s) { if (street) onMiss(); return; }
    stand(s === home() ? s : { u: s.u, v: s.v });
  };

  /* ---------- the mouse as your eyes ---------- */
  // Where the browser has no pointer lock, or refuses it, dragging looks round instead.
  const hold = () => { if (!caught && !flight && !posing) try { canvas.requestPointerLock?.()?.catch?.(() => {}); } catch { /* dragging still works */ } };
  function letGo() { if (caught) document.exitPointerLock(); }
  document.addEventListener('pointerlockchange', () => {
    const on = document.pointerLockElement === canvas;
    if (on === caught) return;
    caught = on; glide = null; gesture = null; down1.clear(); calm = performance.now();
    if (!on) freed = calm; else if (!foot) document.exitPointerLock();
    onCatch(on);
  });
  document.addEventListener('pointerlockerror', () => { if (foot && !caught) onCatch(false, true); });
  document.addEventListener('mousemove', (e) => {
    if (!caught || locked || performance.now() - calm < 40) return; // the first movement can be a jump
    lookBy(-clamp(e.movementX, -160, 160) * 0.11, -clamp(e.movementY, -160, 160) * 0.11);
    if (e.movementX || e.movementY) onLook();
    invalidate();
  });

  /* ---------- mouse and fingers ---------- */
  const down1 = new Map(); // pointers now pressed
  let gesture = null;
  const perPixel = (far) => 2 * far * Math.tan(camera.fov / 2 * RAD) / canvas.clientHeight;
  const begin = () => {
    const p = [...down1.values()];
    if (p.length === 1) {
      const g = ground(p[0].x, p[0].y), far = Math.min(g.far, view.distance * 1.3);
      gesture = { kind: 'one', pixel: perPixel(far), lean: 1 / Math.max(0.5, g.far < Infinity ? g.slope : 0), moved: 0, at: performance.now(), tap: true };
    } else if (p.length === 2) {
      const [a, b] = p;
      gesture = { kind: 'two', spread: Math.hypot(a.x - b.x, a.y - b.y), angle: Math.atan2(b.y - a.y, b.x - a.x), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, first: null, what: '' };
      gesture.first = { ...gesture };
    } else gesture = null;
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (locked || caught) return;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* it is gone already */ }
    down1.set(e.pointerId, { x: e.clientX, y: e.clientY, turns: e.pointerType === 'mouse' && (e.button !== 0 || e.shiftKey || e.ctrlKey || e.metaKey) });
    glide = null; zoomLeft = 0;
    if (flight && !flight.byEye) flight = null;
    const again = gesture && down1.size > 1;
    begin();
    if (again && gesture) gesture.tap = false;
    invalidate();
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = down1.get(e.pointerId);
    if (!p) { if (e.pointerType === 'mouse' && !e.buttons) hover(e.clientX, e.clientY); return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (!gesture || locked) return;
    if (gesture.kind === 'one') {
      gesture.moved += Math.hypot(dx, dy);
      if (gesture.tap && gesture.moved < (e.pointerType === 'mouse' ? 5 : 10)) return;
      gesture.tap = false;
      const now = performance.now(), dt = Math.max(1, now - (gesture.last ?? now - 16)) / 1000;
      gesture.last = now;
      if (foot) {
        const k = e.pointerType === 'mouse' ? 0.16 : 0.24; // to the right looks right, as with the mouse
        lookBy(-dx * k, -dy * k);
        gesture.speed = null;
        onLook();
      } else if (flight) return;
      else if (p.turns) { orbit(-dx * 250 / canvas.clientHeight, -dy * 130 / canvas.clientHeight); gesture.speed = null; }
      else { const side = -dx * gesture.pixel, ahead = dy * gesture.pixel * gesture.lean; move(side, ahead); gesture.speed = [side / dt, ahead / dt]; }
      const old = gesture.mean ?? gesture.speed;
      gesture.mean = gesture.speed && old.map((v, i) => v * 0.6 + gesture.speed[i] * 0.4);
    } else gesture.stirred = true; // both fingers are read together, once per frame
    invalidate();
  });
  function two() {
    gesture.stirred = false;
    const [a, b] = [...down1.values()], g = gesture, spread = Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), angle = Math.atan2(b.y - a.y, b.x - a.x), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
    const grown = spread / g.first.spread, twist = shortest(g.first.angle / RAD, angle / RAD);
    if (!g.what) g.what = Math.abs(Math.log(grown)) > 0.08 ? 'pinch' : Math.abs(twist) > 9 ? 'twist' : Math.abs(y - g.first.y) > 16 ? 'tilt' : '';
    if (foot) {
      if (Math.abs(Math.log(grown)) > 0.08) seatBy(Math.log(g.spread / spread) * 1.1);
      if (!foot) { gesture = null; return; }
    } else if (g.what === 'tilt') orbit(0, -(y - g.y) * 130 / canvas.clientHeight);
    else if (g.what) {
      if (g.what === 'pinch' && Math.abs(twist) > 14) g.what = 'twist';
      if (g.what === 'twist') orbit(shortest(g.angle / RAD, angle / RAD), 0);
      zoom(g.spread / spread, x, y);
      if (!foot) { const k = perPixel(Math.min(view.distance * 1.3, 1e4)); move(-(x - g.x) * k, (y - g.y) * k); }
    }
    Object.assign(g, { spread, angle, x, y });
  }
  const end = (e) => {
    if (!down1.delete(e.pointerId)) return;
    const g = gesture, p = performance.now();
    if (g?.kind === 'one') {
      gesture = null;
      if (e.type === 'pointerup' && g.tap && p - g.at < 600 && e.button === 0 && !e.ctrlKey) tap(e.clientX, e.clientY, e.pointerType === 'mouse');
      else if (g.mean && p - g.last < 70 && !reduced.matches && !flight) glide = g.mean.map((v) => clamp(v, -4e3, 4e3));
    } else if (down1.size) { begin(); if (gesture?.kind === 'one') gesture.tap = false; }
    invalidate();
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  const hover = (x, y) => { if (!flight) canvas.style.cursor = foot || spotAt(x, y) ? 'pointer' : 'grab'; };

  // Scroll: zooms. On foot it moves the camera behind you: all the way in is your own eyes, all the way out goes back up. A pinch on a trackpad arrives as a scroll with ctrl.
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (locked) return;
    const now = performance.now(), fresh = now - lastWheel > 180, unit = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1, dx = e.deltaX * unit;
    lastWheel = now;
    if (fresh) { quiet = false; pull = 0; }
    if (quiet || flight) return;
    const amount = clamp(e.deltaY * unit * (e.ctrlKey ? 0.011 : 0.0024), -0.9, 0.9);
    if (Math.abs(dx) > Math.abs(e.deltaY * unit) * 2) { if (foot) lookBy(-dx * 0.12, 0); else orbit(dx * 0.12, 0); invalidate(); return; }
    if (foot) {
      if (back === 0 && amount < 0) return;
      seatBy(amount * 0.6);
    } else { zoomLeft = clamp(zoomLeft + amount, -2, 2); zoomAt = [e.clientX, e.clientY]; glide = null; }
    invalidate();
  }, { passive: false });
  // Safari sends a trackpad pinch and twist as its own events
  let pinch = null;
  for (const name of ['gesturestart', 'gesturechange', 'gestureend']) canvas.addEventListener(name, (e) => {
    e.preventDefault();
    if (locked || down1.size || flight) return;
    if (name === 'gesturestart') pinch = { scale: 1, rotation: 0 };
    else if (pinch && name === 'gesturechange') {
      if (foot) seatBy(Math.log(pinch.scale / e.scale) * 1.1);
      else { zoom(pinch.scale / e.scale, e.clientX, e.clientY); if (Math.abs(e.rotation) > 8) orbit(e.rotation - pinch.rotation, 0); }
      if (pinch) pinch = { scale: e.scale, rotation: e.rotation };
      invalidate();
    } else pinch = null;
  }, { passive: false });

  /* ---------- keys ---------- */
  const LETTERS = { w: 'ArrowUp', s: 'ArrowDown', '=': '+', _: '-' };
  const nameOf = (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; return LETTERS[k] ?? k; };
  keys.addEventListener('keydown', (e) => {
    const key = nameOf(e);
    if (locked || e.ctrlKey || e.metaKey || e.altKey) return;
    if (key === 'Shift') { held.add(key); return; }
    if (key === 'Escape' && (caught || performance.now() - freed < 700)) { letGo(); e.preventDefault(); e.stopPropagation(); return; } // that Escape only frees the mouse
    if (key === 'Escape' && e.target === canvas) { onLeave(); return; }
    if (key === 'Enter' && e.target === canvas) { if (!foot) down(); e.preventDefault(); invalidate(); return; }
    if (foot && (key === '-' || key === '+')) { e.preventDefault(); if (!flight) seatBy(key === '-' ? 0.26 : -0.26); invalidate(); return; }
    if (key === 'v' && foot) { if (!e.repeat) nextPov(); invalidate(); return; }
    if (!/^(Arrow|Page|[+-]$|[ad]$)/.test(key) || (!foot && /^Page/.test(key))) return;
    e.preventDefault();
    if (flight && !flight.byEye) flight = null;
    glide = null;
    held.add(key);
    invalidate();
  });
  keys.addEventListener('keyup', (e) => held.delete(nameOf(e)));
  keys.addEventListener('focusout', () => held.clear());
  addEventListener('blur', () => held.clear());

  const nextPov = () => { back = back === 0 ? 3.8 : back < 5 ? 6.5 : 0; pull = 0; onPov(); };

  let before = '';
  return {
    target,
    get foot() { return foot; },
    me,
    // Your point of view: back in metres (0: your own eyes) and the field of view in degrees
    get pov() { return { back, field }; },
    setPov(next) { back = next.back ?? back; field = clamp(next.field ?? field, 40, 95); onPov(); invalidate(); },
    nextPov() { nextPov(); invalidate(); },
    get caught() { return caught; },
    letGo,
    pose(on) { posing = on; if (on) { letGo(); walk = null; facing = { turn: view.turn, tilt: 91 }; } invalidate(); }, // you turn to the camera, to be looked at
    steer(x, y) { stick[0] = x; stick[1] = y; if (x || y) glide = null; invalidate(); }, // the thumb pad: right and ahead, 1 at its edge
    gaze(turn, tilt) { facing = null; turnBy(turn - view.turn, tilt - view.tilt); }, // for a game that looks for you
    get flying() { return !!flight; },
    get locked() { return locked; },
    get span() { return foot ? 62 : view.distance; }, // how much of the city the view takes in, for haze and loading
    look: () => copy(view),
    place(v) { flight = walk = glide = facing = null; zoomLeft = 0; setFoot(false); wide = 0; view = copy(v); apply(); },
    fly(v) { go(v, false); },
    stand, down, rise,
    carry(x, z, turn, tilt = 91) { // on foot somewhere else at once, for a game that takes you along
      flight = walk = glide = facing = nudge = null; lag = [0, 0]; me.vx = me.vz = me.speed = spin = kick = bob = 0;
      view = fromEye([x, level(x, z) + tall(), z], { distance: AHEAD, tilt, turn });
      me.turn = turn; me.x = x; me.z = z; seat = back;
      invalidate();
    },
    get street() { return street; },
    // The place in view changed: its walkable part and monument, and how far out and where the view may go
    setGround(next) { if (foot && next.street !== street) setFoot(false); street = next.street; landmark = next.landmark; },
    setBounds(box, most) { bounds = box; farthest = most; },
    step(way) { // the buttons: in, out, left, right
      if (way === 'left' || way === 'right') {
        const turn = way === 'left' ? 45 : -45;
        if (foot) { if (!flight) { facing = { turn: Math.round((facing?.turn ?? view.turn) + turn), tilt: view.tilt }; if (reduced.matches) { turnBy(turn, 0); facing = null; } } } else go({ ...copy(view), turn: view.turn - turn }, false);
      } else if (!foot) { zoomAt = null; zoomLeft = clamp(zoomLeft + (way === 'in' ? -0.55 : 0.55), -2, 2); } else if (!flight) nudge = { on: way === 'in' ? 1 : -1, left: 0.8 };
      invalidate();
    },
    hold(key, on) { if (on) held.add(key); else held.delete(key); invalidate(); },
    lock(on) { locked = on; if (on) letGo(); held.clear(); stick.fill(0); glide = null; zoomLeft = 0; },
    stop() { letGo(); held.clear(); stick.fill(0); down1.clear(); gesture = null; },
    // One frame. scripted: the speed test has just placed the view. Returns true if anything moved.
    frame(now, dt, scripted) {
      if (gesture?.stirred && down1.size === 2 && !flight?.byEye) two();
      if (!scripted) { if (flight) flyStep(now); else if (foot) footStep(now, dt); else aboveStep(dt); }
      constrain(scripted);
      apply(dt);
      const is = [...camera.position.toArray(), me.turn, camera.fov, ...view.target, view.distance, view.tilt, view.turn, wide].map((v) => v.toFixed(3)).join();
      const moved = is !== before;
      before = is;
      return moved || !!flight || !!walk || !!facing || !!nudge;
    },
  };
}
