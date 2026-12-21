// Moving around. Two ways: above the city (drag moves, scroll zooms) and on foot in the detailed street (drag looks, a tap walks there).
// A view is { target, distance, tilt, turn }: tilt 0 looks straight down, 90 level, more than 90 up. On foot the target is a point 12 m ahead.
import { Vector2, Vector3, Raycaster } from './vendor/three-0.187.0.min.js';

const RAD = Math.PI / 180, AHEAD = 12;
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

// street: the walkable part of the place in view, or null. landmark: the box around its monument. Both change with the place.
// floor: the height of the ground at a point. bounds: where the point looked at may go, [west, north, east, south] in x and z.
export function createNav({ camera, canvas, keys, size: [WIDTH, HEIGHT], street: firstStreet, landmark: firstLandmark, floor = () => 0, reduced, invalidate, onMode, onWalk, onLook, onMiss, onLeave }) {
  let street = firstStreet, landmark = firstLandmark, bounds = [60, 60 - HEIGHT, WIDTH - 60, -60], farthest = 2300;
  const home = () => street.HOME ?? street.STANDS.hawa, base = () => street?.ground ?? 0;
  const target = new Vector3();
  let view = { target: [0, 0, 0], distance: 100, tilt: 45, turn: 0 }, wide = 0; // wide: 0 above, 1 on foot, for the field of view
  let foot = false, locked = false, flight = null, walk = null, spot = null, shown = '';
  let loose = false, zoomLeft = 0, zoomAt = null, stepLeft = 0, pull = 0, glide = null, lastWheel = 0, quiet = false;
  const held = new Set();

  const dirOf = ({ tilt, turn }) => [-Math.sin(tilt * RAD) * Math.sin(turn * RAD), -Math.cos(tilt * RAD), -Math.sin(tilt * RAD) * Math.cos(turn * RAD)];
  const eyeOf = (v) => { const d = dirOf(v); return v.target.map((t, i) => t - d[i] * v.distance); };
  const fromEye = (eye, v) => { const d = dirOf(v); return { ...v, target: eye.map((e, i) => e + d[i] * v.distance) }; };
  const copy = (v) => ({ ...v, target: [...v.target] });
  const apply = () => {
    const narrow = camera.aspect < 0.8;
    camera.fov = narrow ? 58 + 14 * wide : 45 + 15 * wide;
    target.set(...view.target);
    camera.position.set(...eyeOf(view));
    camera.lookAt(target);
  };

  const setFoot = (on) => {
    if (foot === on) return;
    foot = on;
    walk = glide = zoomAt = null;
    zoomLeft = stepLeft = pull = 0;
    quiet = true; // the rest of the same swipe must not carry on in the other mode
    onMode(on);
  };

  /* ---------- flights ---------- */
  function go(to, onFoot) {
    const from = copy(view), w0 = wide, w1 = onFoot ? 1 : 0, byEye = foot || onFoot;
    glide = walk = null; zoomLeft = stepLeft = 0;
    setFoot(onFoot);
    if (reduced.matches) { view = copy(to); wide = w1; constrain(); apply(); invalidate(); return; }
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
  const standing = ({ u, v, tilt, turn }) => { const [x, z] = street.world(u, v); return fromEye([x, street.eye, z], { distance: AHEAD, tilt, turn }); };
  const stand = (place) => { // walk if it is close, else fly there
    if (foot && !flight) {
      const points = street.path(here(), [place.u, place.v]), long = points.at(-1)[2];
      if (reduced.matches) { view = standing({ ...place, tilt: place.tilt ?? view.tilt, turn: place.turn ?? view.turn }); apply(); invalidate(); return; }
      if (long < 130) {
        walk = { points, long, start: 0, time: clamp(500 + long * 52, 600, 4200), from: copy(view), face: place.turn === undefined ? null : [shortest(view.turn, place.turn), (place.tilt ?? view.tilt) - view.tilt] };
        stepLeft = 0;
        invalidate();
        return;
      }
    }
    go(standing({ ...place, tilt: place.tilt ?? 91, turn: place.turn ?? street.along(place.u, place.v, view.turn) }), true);
  };
  // To the street below the view, or to the place's first stand if none is near
  const down = () => {
    if (!street) return;
    const near = street.nearest(...street.local(view.target[0], view.target[2]));
    const first = home(), close = Math.hypot(near.u - first.u, near.v - first.v) < 45;
    stand(near.off > 60 || close ? first : { u: near.u, v: near.v });
  };
  const rise = () => {
    if (!foot) return;
    const [x, , z] = eyeOf(view);
    go({ target: [x, base() + 3, z], distance: 75, tilt: 62, turn: view.turn }, false);
  };
  const walkBy = (metres, side = 0) => { // along the view, sliding along the edge of the road
    const a = view.turn * RAD, [x, , z] = eyeOf(view);
    const spot = street.nearest(...street.local(x - Math.sin(a) * metres + Math.cos(a) * side, z - Math.cos(a) * metres - Math.sin(a) * side), true);
    const [nx, nz] = street.world(spot.u, spot.v);
    view.target[0] += nx - x; view.target[2] += nz - z;
  };
  const lookBy = (turn, tilt) => {
    if (flight) { flight.addTurn += turn; flight.addTilt += tilt; return; }
    if (walk) walk.face = null;
    view = fromEye(eyeOf(view), { ...view, turn: view.turn + turn, tilt: clamp(view.tilt + tilt, 50, 150) });
  };
  function footStep(now, dt) {
    if (walk) {
      walk.start ||= now;
      const t = clamp((now - walk.start) / walk.time, 0, 1), e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2, s = walk.long * e;
      let i = 1;
      while (i < walk.points.length - 1 && walk.points[i][2] < s) i++;
      const [u0, v0, s0] = walk.points[i - 1], [u1, v1, s1] = walk.points[i], k = s1 > s0 ? clamp((s - s0) / (s1 - s0), 0, 1) : 1;
      const [x, z] = street.world(u0 + (u1 - u0) * k, v0 + (v1 - v0) * k), look = walk.face ? { turn: walk.from.turn + walk.face[0] * e, tilt: walk.from.tilt + walk.face[1] * e } : {};
      view = fromEye([x, street.eye, z], { ...view, ...look });
      if (t === 1) { walk = null; shown = ''; spot = null; }
    }
    const has = (...k) => k.some((key) => held.has(key)), side = has('ArrowRight') - has('ArrowLeft'), ahead = has('ArrowUp', '+') - has('ArrowDown');
    if (side || ahead) walk = null;
    if (held.has('Shift')) { if (ahead) lookBy(0, ahead * 45 * dt); if (side) walkBy(0, side * 5 * dt); } else { if (side) lookBy(side * -80 * dt, 0); if (ahead) walkBy(ahead * 9 * dt); }
    if (stepLeft) { const d = reduced.matches ? stepLeft : stepLeft * (1 - Math.exp(-dt * 5)); walkBy(d); stepLeft = Math.abs(stepLeft - d) < 0.05 ? 0 : stepLeft - d; }
    if (walk || stepLeft || side || ahead) loose = true;
    else if (loose) { loose = false; const [u, v] = here(), s = street.nearest(u, v); if (Math.hypot(s.u - u, s.v - v) > 0.3) stand({ u: s.u, v: s.v }); } // do not stop on top of a divider
    if (glide) { lookBy(glide[0] * dt, glide[1] * dt); slow(dt, 7); }
  }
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
    const side = held.has('ArrowRight') - held.has('ArrowLeft'), ahead = held.has('ArrowUp') - held.has('ArrowDown'), pace = view.distance * 0.9 * dt;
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

  /* ---------- where a tap leads ---------- */
  function spotAt(x, y) {
    if (!street || locked) return null;
    const { origin: o, direction: d } = aim(x, y), hawa = home(), g0 = base();
    const near = landmark && caster.ray.intersectsBox(landmark), to = (px, pz) => street.nearest(...street.local(px, pz));
    if (foot) {
      const [u, v] = here();
      if (near && Math.hypot(u - hawa.u, v - hawa.v) > 45) return hawa;
      const far = Math.min(d.y < -0.02 ? (g0 - o.y) / d.y : 25 / Math.hypot(d.x, d.z), 70);
      return { ...to(o.x + d.x * far, o.z + d.z * far), off: 0 };
    }
    if (near) return hawa;
    if (d.y > -0.02) return null;
    let best = null; // a shop front counts as the road before it
    for (let h = 12; h >= 0; h -= 3) { const far = (g0 + h - o.y) / d.y; if (far < 0 || far > 4000) continue; const s = to(o.x + d.x * far, o.z + d.z * far); if (!best || s.off < best.off) best = s; }
    return best && best.off < 9 ? best : null;
  }
  const tap = (x, y) => {
    const s = spotAt(x, y);
    if (!s) { if (street && !foot) onMiss(); return; }
    spot = foot ? s : null;
    stand(s === home() ? s : { u: s.u, v: s.v });
    onWalk();
  };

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
    if (locked) return;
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
        const k = camera.fov / canvas.clientHeight * (e.pointerType === 'mouse' ? 1.15 : 1.4);
        lookBy(dx * k, dy * k);
        gesture.speed = [dx * k / dt, dy * k / dt];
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
      if (grown < 0.75) { rise(); gesture = null; return; }
      if (spread > g.spread) stepLeft = Math.min(stepLeft + Math.log(spread / g.spread) * 18, 40);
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
      if (e.type === 'pointerup' && g.tap && p - g.at < 600 && e.button === 0 && !e.ctrlKey) tap(e.clientX, e.clientY);
      else if (g.mean && p - g.last < 70 && !reduced.matches && !flight) glide = g.mean.map((v) => clamp(v, -4e3, 4e3));
    } else if (down1.size) { begin(); if (gesture?.kind === 'one') gesture.tap = false; }
    invalidate();
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  const setSpot = (s) => {
    const id = s ? `${s.u.toFixed(1)},${s.v.toFixed(1)}` : '';
    canvas.style.cursor = s ? 'pointer' : 'grab';
    if (id === shown) return;
    shown = id; spot = s;
    invalidate();
  };
  const hover = (x, y) => { if (!flight && !walk) setSpot(spotAt(x, y)); };
  canvas.addEventListener('pointerleave', () => { if (!down1.size) setSpot(null); });

  // Scroll: zooms. On foot, in walks ahead and out goes back up. A pinch on a trackpad arrives as a scroll with ctrl.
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
      if (amount > 0) { pull += amount; stepLeft = 0; if (pull > 0.4) rise(); } else { walk = null; stepLeft = Math.min(stepLeft - amount * 16, 40); }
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
      if (foot) { if (e.scale < 0.75) { rise(); pinch = null; return; } if (e.scale > pinch.scale) stepLeft = Math.min(stepLeft + Math.log(e.scale / pinch.scale) * 18, 40); }
      else { zoom(pinch.scale / e.scale, e.clientX, e.clientY); if (Math.abs(e.rotation) > 8) orbit(e.rotation - pinch.rotation, 0); }
      if (pinch) pinch = { scale: e.scale, rotation: e.rotation };
      invalidate();
    } else pinch = null;
  }, { passive: false });

  /* ---------- keys ---------- */
  const LETTERS = { w: 'ArrowUp', a: 'ArrowLeft', s: 'ArrowDown', d: 'ArrowRight', '=': '+', _: '-' };
  const nameOf = (e) => LETTERS[e.key.toLowerCase()] ?? e.key;
  keys.addEventListener('keydown', (e) => {
    const key = nameOf(e);
    if (locked || e.ctrlKey || e.metaKey || e.altKey) return;
    if (key === 'Shift') { held.add(key); return; }
    if (key === 'Escape' && e.target === canvas) { onLeave(); return; }
    if (key === 'Enter' && e.target === canvas) { if (foot) { if (!walk) stepLeft = 12; } else down(); e.preventDefault(); invalidate(); return; }
    if (key === '-' && foot) { if (!e.repeat) rise(); return; }
    if (!/^(Arrow|[+-]$)/.test(key)) return;
    e.preventDefault();
    if (flight && !flight.byEye) flight = null;
    glide = null;
    held.add(key);
    invalidate();
  });
  keys.addEventListener('keyup', (e) => held.delete(nameOf(e)));
  keys.addEventListener('focusout', () => held.clear());
  addEventListener('blur', () => held.clear());

  let before = '';
  return {
    target,
    get foot() { return foot; },
    get flying() { return !!flight; },
    get spot() { return flight ? null : spot; },
    get locked() { return locked; },
    get span() { return foot ? 62 : view.distance; }, // how much of the city the view takes in, for haze and loading
    look: () => copy(view),
    place(v) { flight = walk = glide = null; zoomLeft = stepLeft = 0; setFoot(false); wide = 0; view = copy(v); apply(); },
    fly(v) { go(v, false); },
    stand, down, rise,
    get street() { return street; },
    // The place in view changed: its walkable part and monument, and how far out and where the view may go
    setGround(next) { if (foot && next.street !== street) setFoot(false); street = next.street; landmark = next.landmark; spot = null; shown = ''; },
    setBounds(box, most) { bounds = box; farthest = most; },
    step(way) { // the buttons: in, out, left, right
      if (way === 'left' || way === 'right') {
        const turn = way === 'left' ? 45 : -45;
        if (foot) { const v = { ...view, turn: view.turn + turn }; if (!flight) go(fromEye(eyeOf(view), v), true); } else go({ ...copy(view), turn: view.turn - turn }, false);
      } else if (!foot) { zoomAt = null; zoomLeft = clamp(zoomLeft + (way === 'in' ? -0.55 : 0.55), -2, 2); } else if (!walk) stepLeft = way === 'in' ? 12 : -8;
      invalidate();
    },
    hold(key, on) { if (on) held.add(key); else held.delete(key); invalidate(); },
    lock(on) { locked = on; held.clear(); glide = null; zoomLeft = stepLeft = 0; },
    stop() { held.clear(); down1.clear(); gesture = null; },
    // One frame. scripted: the speed test has just placed the view. Returns true if anything moved.
    frame(now, dt, scripted) {
      if (gesture?.stirred && down1.size === 2 && !flight?.byEye) two();
      if (!scripted) { if (flight) flyStep(now); else if (foot) footStep(now, dt); else aboveStep(dt); }
      constrain(scripted);
      apply();
      const is = [...view.target, view.distance, view.tilt, view.turn, wide].map((v) => v.toFixed(3)).join();
      const moved = is !== before;
      before = is;
      if (moved && foot && !walk) { shown = ''; if (spot && canvas.style.cursor !== 'pointer') spot = null; }
      return moved || !!flight || !!walk;
    },
  };
}
