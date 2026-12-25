// Pigeons on the pavement. They peck about in small flocks, fly up when you, somebody or a vehicle comes too close, and settle
// again where it is free. There are only a few flocks, always near you. One draw call. They sleep somewhere else at night.
import { InstancedMesh, BufferGeometry, BufferAttribute, MeshLambertMaterial, DoubleSide } from '../vendor/three-0.187.0.c1c8ac9e.min.js';

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), shortest = (a) => ((a % TAU) + TAU * 1.5) % TAU - Math.PI;
const SPEED = 6.2, LOW = 2.3, HIGH = 4.6; // metres a second in the air, above vehicles and parked things, and as high as walls are known
export const awake = (hour) => clamp((hour - 6) * 2, 0, 1) * clamp((18.5 - hour) * 1.4, 0, 1); // how many are about at an hour

// One pigeon of about 60 triangles, looking along z. part: 0 body, 1 head, 2 and 3 wings, 4 leg
function pigeon() {
  const position = [], normal = [], dye = [], corner = (p, n, c, part) => { position.push(...p); normal.push(...n); dye.push(...c, part); };
  const face = (a, b, c, tint, part) => { const u = b.map((v, k) => v - a[k]), v = c.map((w, k) => w - a[k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; for (const p of [a, b, c]) corner(p, n.map((x) => x / l), tint, part); };
  const GREY = [0.21, 0.23, 0.27], PALE = [0.42, 0.45, 0.5], DARK = [0.07, 0.08, 0.1], NECK = [0.06, 0.16, 0.14], PINK = [0.45, 0.13, 0.1];
  const tube = (rings, part, tints, n = 5) => { for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < n; i++) { // rings: [y, z, half width, half height]
    const at = ([y, z, w, h], j) => [Math.sin(j / n * TAU) * w, y + Math.cos(j / n * TAU) * h, z], a = at(rings[k], i), b = at(rings[k], i + 1), c = at(rings[k + 1], i + 1), d = at(rings[k + 1], i);
    face(a, d, c, tints[k], part); face(a, c, b, tints[k], part);
  } };
  tube([[0.115, -0.115, 0.012, 0.008], [0.115, -0.05, 0.05, 0.045], [0.12, 0.035, 0.058, 0.056], [0.15, 0.095, 0.03, 0.036]], 0, [GREY, PALE, GREY]);
  tube([[0.15, 0.08, 0.03, 0.036], [0.215, 0.105, 0.021, 0.024], [0.215, 0.145, 0.004, 0.005]], 1, [NECK, DARK], 4);
  face([-0.022, 0.12, -0.09], [0.022, 0.12, -0.09], [0.036, 0.105, -0.2], DARK, 0); face([-0.022, 0.12, -0.09], [0.036, 0.105, -0.2], [-0.036, 0.105, -0.2], DARK, 0);
  for (const e of [1, -1]) { // spread out flat. The shader folds them
    const part = e > 0 ? 2 : 3, a = [0.045 * e, 0.15, 0.055], b = [0.045 * e, 0.15, -0.075], c = [0.18 * e, 0.15, 0.075], d = [0.18 * e, 0.15, -0.085], tip = [0.335 * e, 0.15, -0.045];
    face(a, c, d, PALE, part); face(a, d, b, PALE, part); face(c, tip, d, DARK, part);
    face([0.02 * e - 0.005, 0.085, 0.0], [0.02 * e + 0.005, 0.085, 0.0], [0.022 * e, 0, 0.015], PINK, 4);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  g.setAttribute('dye', new BufferAttribute(new Float32Array(dye), 4));
  return g;
}
// One bird is sixteen numbers, sent as the "matrix" of its instance:
//   x, y, z, turn | wings spread 0 to 1, how far they are up, pecking 0 to 1, shade | nose up, leaning, head forward, size
function feathers(shared) {
  const material = new MeshLambertMaterial({ side: DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', /* glsl */`#include <common>
      #undef USE_INSTANCING
      attribute vec4 dye; varying vec3 vDye;
      vec2 about(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
      void bird(out vec3 p, out vec3 n) {
        vec4 at = instanceMatrix[0], how = instanceMatrix[1], more = instanceMatrix[2];
        float part = dye.w; p = position; n = normal;
        if (part > 1.5 && part < 3.5) {
          float e = part < 2.5 ? 1. : -1., out_ = abs(p.x) - .045, far = max(0., out_ - .135);
          vec3 shut = vec3(e * (.058 - out_ * .13), .135 - out_ * .06, .05 - out_ * .62 + (p.z - .05) * .35);
          vec3 wide = vec3(e * (.045 + cos(how.y) * (out_ - far) + cos(how.y * 1.5) * far), .15 + sin(how.y) * (out_ - far) + sin(how.y * 1.5) * far, p.z);
          p = mix(shut, wide, how.x);
          n = mix(vec3(e * .7, .7, 0.), vec3(-e * sin(how.y), cos(how.y), 0.), how.x);
        }
        if (part > .5 && part < 1.5) { p.z += more.z; vec2 q = about(p.yz - vec2(.15, .08), how.z * 1.1); p.yz = q + vec2(.15, .08); n.yz = about(n.yz, how.z * 1.1); }
        if (part > 3.5) p *= 1. - how.x; // legs tucked in
        else { float a = how.z * .55 - more.x; p.yz = about(p.yz - vec2(.1, 0.), a) + vec2(.1, 0.); n.yz = about(n.yz, a); p.xy = about(p.xy, more.y); n.xy = about(n.xy, more.y); }
        float c = cos(at.w), s = sin(at.w);
        p = vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x) * more.w + at.xyz;
        n = vec3(c * n.x + s * n.z, n.y, c * n.z - s * n.x);
        vDye = dye.rgb * how.w;
      }`)
      .replace('#include <beginnormal_vertex>', 'vec3 placed, objectNormal; bird(placed, objectNormal);')
      .replace('#include <begin_vertex>', 'vec3 transformed = placed;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vDye; uniform float uNight;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb = vDye;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vDye * vec3(1., .62, .30) * .4 * uNight;');
  };
  material.customProgramCacheKey = () => 'pigeons';
  return material;
}

export function createBirds({ shared, phone, street, camera, rnd = Math.random }) {
  const FLOCKS = phone ? 3 : 5, EACH = phone ? 8 : 9, mesh = new InstancedMesh(pigeon(), feathers(shared), FLOCKS * EACH), rows = mesh.instanceMatrix.array;
  Object.assign(mesh, { frustumCulled: false, count: 0, visible: false, castShadow: false, receiveShadow: true });
  mesh.userData.triangles = mesh.geometry.attributes.position.count / 3;
  const flocks = Array.from({ length: FLOCKS }, () => ({ at: null, birds: [] })), list = [], spots = [];
  for (const flock of flocks) for (let k = 0; k < EACH; k++) {
    const b = { flock, x: 0, y: 0, z: 0, turn: rnd() * TAU, state: 'away', left: 0, alarm: 0, spread: 0, beat: rnd() * TAU, peck: 0, pecks: 0, bob: 0, pace: 0, nose: 0, lean: 0, going: rnd() * TAU, tone: rnd() < 0.1 ? 1.9 : rnd() < 0.2 ? 0.6 : 0.85 + rnd() * 0.35, size: 1.1 + rnd() * 0.12, rank: k / EACH, far: 0 };
    flock.birds.push(b); list.push(b);
  }
  let folk = [], cars = [], me = null, calm = false;

  /* ---------- where they can be ---------- */
  const lines = street.LANES.map(([a, b, c, d]) => [...street.world(a, b), ...street.world(c, d)]);
  const offLine = (x, z) => Math.min(...lines.map(([ax, az, bx, bz]) => { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - ax - dx * t, z - az - dz * t); }));
  const ground = (x, z, room = 0.2) => street.walk.room(x, z) >= room && !street.road(...street.local(x, z)); // open pavement
  const sky = (x, z) => !street.wall(x, 3.5, z); // nothing overhead: not in the arcades
  const quiet = (x, z, r) => (!me || Math.hypot(x - me.x, z - me.z) > r + 3) && !folk.some((p) => Math.hypot(p.x - x, p.z - z) < r);
  const seen = (x, z) => { const m = camera.matrixWorld.elements, dx = x - m[12], dz = z - m[14], d = Math.hypot(dx, dz) || 1; return (-dx * m[8] - dz * m[10]) / d > 0.35; };
  // A place for a flock, so many metres from a point. unseen: not where you would see them come out of nothing
  function meeting(x, z, near, far, unseen) {
    for (let k = 0; k < 40; k++) {
      const a = rnd() * TAU, d = near + rnd() * (far - near), px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d;
      if (!ground(px, pz, 0.6) || !sky(px, pz) || offLine(px, pz) < 1.3 || !quiet(px, pz, 2) || (unseen && Math.hypot(px - camera.position.x, pz - camera.position.z) < 34 && seen(px, pz))) continue;
      if (flocks.some((f) => f.at && Math.hypot(f.at[0] - px, f.at[1] - pz) < 5)) continue;
      return [px, pz];
    }
    return null;
  }
  function beside(at, r = 1.7) { // a place for one bird
    for (let k = 0; k < 8; k++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * r, x = at[0] + Math.sin(a) * d, z = at[1] + Math.cos(a) * d; if (ground(x, z) && sky(x, z) && offLine(x, z) > 0.8 && !list.some((b) => b.state !== 'away' && Math.hypot(b.x - x, b.z - z) < 0.22)) return [x, z]; }
    return null;
  }
  const settle = (b, x, z) => { Object.assign(b, { x, z, y: street.floor(x, z), state: 'stand', left: rnd() * 2, alarm: 0, spread: 0, pace: 0, nose: 0, lean: 0, way: null }); };

  /* ---------- flying ---------- */
  function along(way, t) { // where a flight is, 0 to 1
    const { from, to, side, high } = way, s = t * t * (3 - 2 * t) * 0.6 + t * 0.4, dx = to[0] - from[0], dz = to[2] - from[2], l = Math.hypot(dx, dz) || 1, off = Math.sin(s * Math.PI) * side, up = 1 - (2 * s - 1) ** 4;
    return [from[0] + dx * s - dz / l * off, from[1] + (to[1] - from[1]) * s + high * up, from[2] + dz * s + dx / l * off];
  }
  function free(way) { // clear of walls, of what is parked, and over the traffic
    const n = Math.ceil(way.length / 0.15), ex = (way.to[2] - way.from[2]) / way.length * 0.2, ez = (way.from[0] - way.to[0]) / way.length * 0.2; // e: to the wing tips
    for (let k = 1; k < n; k++) {
      const [x, y, z] = along(way, k / n), up = y - street.floor(x, z);
      if (street.wall(x, y, z) || street.wall(x + ex, y + 0.15, z + ez) || street.wall(x - ex, y + 0.15, z - ez) || street.wall(x, y - 0.15, z) || (up < LOW && (street.walk.room(x, z) < 0.12 || street.road(...street.local(x, z))))) return false;
    }
    return true;
  }
  function takeOff(b) {
    const { flock } = b;
    if (!flock.at || !quiet(flock.at[0], flock.at[1], 2.5)) flock.at = meeting(b.x, b.z, 8, 24) ?? flock.at;
    for (let k = 0; k < 10 && flock.at; k++) {
      const to = beside(k < 7 ? flock.at : meeting(b.x, b.z, 7, 20) ?? flock.at);
      if (!to) continue;
      const length = Math.hypot(to[0] - b.x, to[1] - b.z);
      if (length < 4) continue;
      const way = { from: [b.x, b.y, b.z], to: [to[0], street.floor(...to), to[1]], side: (rnd() - 0.5) * length * 0.35, high: Math.min(HIGH, 2.7 + rnd() * 1.6), length: length * 1.1 + 3 };
      if (!free(way)) continue;
      Object.assign(b, { state: 'fly', way, t: 0, alarm: 0, pecks: 0 });
      return true;
    }
    return false;
  }

  /* ---------- a step in time ---------- */
  // What a bird would rather not have near it: the nearest thing that is too close, as [x, z] away from it and how close
  function danger(b) {
    let worst = 0, ax = 0, az = 0;
    const add = (x, z, r) => { const dx = b.x - x, dz = b.z - z; if (Math.abs(dx) > r || Math.abs(dz) > r) return; const d = Math.hypot(dx, dz) || 0.01, k = 1 - d / r; if (k > worst) { worst = k; ax = dx / d; az = dz / d; } };
    if (me) add(me.x, me.z, 1.9 + me.speed * 0.7);
    for (const p of folk) add(p.x, p.z, Math.hypot(p.vx, p.vz) > 0.3 ? 0.95 : 0.6);
    for (const [x, z, dx, dz, l, w] of cars) {
      const ox = b.x - x, oz = b.z - z; if (Math.abs(ox) + Math.abs(oz) > 7) continue;
      const on = clamp(ox * dx + oz * dz, -l, l + 1.2), off = clamp(oz * dx - ox * dz, -w, w); // the nearest point of it, and a little ahead
      add(x + dx * on - dz * off, z + dz * on + dx * off, 1.5);
    }
    return worst ? [ax, az, worst] : null;
  }
  function walk(b, dt, pace) { // a step, or a turn if there is something in the way
    b.turn += clamp(shortest(b.going - b.turn), -7 * dt, 7 * dt);
    const x = b.x + Math.sin(b.turn) * pace * dt, z = b.z + Math.cos(b.turn) * pace * dt;
    if (!ground(x, z, 0.14)) { b.going = b.turn + (b.flip ??= rnd() < 0.5 ? 1 : -1) * 1.1; return false; }
    b.x = x; b.z = z; b.y = street.floor(x, z); b.pace = pace; b.bob += pace * dt * 34;
    return true;
  }
  function shy(b, dt, near) { // away on foot, whichever way is free
    const away = Math.atan2(near[0], near[1]);
    for (const e of [0, 0.7, -0.7, 1.4, -1.4]) { const a = away + e; if (!ground(b.x + Math.sin(a) * 0.12, b.z + Math.cos(a) * 0.12, 0.14)) continue; b.going = a; if (near[2] > 0.7) b.turn += shortest(a - b.turn) * Math.min(1, dt * 14); if (walk(b, dt, 1 + near[2] * 0.6)) return; }
  }
  function live(b, dt) {
    b.pace = 0;
    if (b.state === 'fly') {
      const { way } = b;
      b.t = Math.min(1, b.t + dt * SPEED / way.length);
      const p = along(way, b.t), q = along(way, Math.min(1, b.t + 0.02)), dx = q[0] - p[0], dz = q[2] - p[2], last = b.turn;
      [b.x, b.y, b.z] = p;
      if (b.t < 0.98 && Math.hypot(dx, dz) > 1e-4) b.turn += shortest(Math.atan2(dx, dz) - b.turn) * Math.min(1, dt * 9);
      b.beat += dt * TAU * (b.t < 0.3 || b.t > 0.86 ? 7.5 : 5);
      b.spread = Math.min(1, b.spread + dt * 9);
      b.nose = b.t < 0.2 ? 0.55 : b.t > 0.8 ? 0.6 : 0.08;
      b.lean = clamp(shortest(b.turn - last) / Math.max(dt, 0.008) * -0.25, -0.6, 0.6);
      if (b.t >= 1) settle(b, way.to[0], way.to[2]);
      return;
    }
    b.spread = Math.max(0, b.spread - dt * 5); b.nose = b.lean = 0;
    const near = danger(b);
    if (near && calm) { // no flights: they hurry aside on foot
      b.going = Math.atan2(near[0], near[1]); b.peck = 0; b.state = 'stand'; b.left = 0.6;
      if (!walk(b, dt, 0.7 + near[2] * 1.6) && near[2] > 0.8) { const at = meeting(b.x, b.z, 5, 25, true); if (at) { b.flock.at = at; settle(b, ...at); } }
      return;
    }
    if (near && !b.alarm) b.alarm = 0.02 + rnd() * 0.22 * (1 - near[2]);
    if (b.alarm > 0 && (b.alarm -= dt) <= 0) {
      b.alarm = 0;
      if (takeOff(b)) { for (const o of b.flock.birds) if (o !== b && o.state !== 'fly' && o.state !== 'away' && !o.alarm && Math.hypot(o.x - b.x, o.z - b.z) < 2.4 && rnd() < 0.55) o.alarm = 0.08 + rnd() * 0.5; return; }
      if (near) shy(b, dt, near);
      return;
    }
    if (near) { b.peck = Math.max(0, b.peck - dt * 6); shy(b, dt, near); return; }
    b.left -= dt;
    if (b.state === 'walk') { b.peck = Math.max(0, b.peck - dt * 5); if (!walk(b, dt, 0.32)) b.left = Math.min(b.left, 0.4); } else {
      b.peck = b.pecks > 0 ? Math.max(0, Math.sin(b.pecks * Math.PI * 2)) : Math.max(0, b.peck - dt * 5);
      if (b.pecks > 0) b.pecks = Math.max(0, b.pecks - dt * 1.9);
    }
    if (b.left > 0) return;
    const out = b.flock.at ? Math.hypot(b.x - b.flock.at[0], b.z - b.flock.at[1]) : 0;
    b.flip = null;
    if (out > 6 && !calm) { b.left = 1 + rnd() * 3; if (rnd() < 0.5) takeOff(b); return; } // after the others
    if (rnd() < 0.55) { b.state = 'walk'; b.left = 0.4 + rnd() * 1.6; b.going = out > 1.6 ? Math.atan2(b.flock.at[0] - b.x, b.flock.at[1] - b.z) + (rnd() - 0.5) : b.turn + (rnd() - 0.5) * 2.4; } else { b.state = 'stand'; b.left = 0.8 + rnd() * 2.4; if (rnd() < 0.75) b.pecks = 1 + Math.floor(rnd() * 3); }
  }

  return {
    mesh, list, spots, awake: 0,
    // you: { x, z, speed }. people: those out on the street. traffic: [x, z, dx, dz, half length, half width] each. slow: no flights
    step(dt, { you, people, traffic, hour, slow }) {
      me = you; calm = slow; folk = people.filter((p) => Math.abs(p.x - you.x) < 62 && Math.abs(p.z - you.z) < 62); cars = traffic;
      this.awake = awake(hour);
      for (const flock of flocks) { // stays near you
        const d = flock.at ? Math.hypot(flock.at[0] - you.x, flock.at[1] - you.z) : Infinity;
        if (d < 58 || !this.awake || flock.birds.some((b) => b.state === 'fly')) continue;
        const first = !flock.at, at = meeting(you.x, you.z, 7, 42, !first);
        if (!at) continue;
        flock.at = at;
        for (const b of flock.birds) { const to = beside(at, 2.2); if (to) settle(b, ...to); else b.state = 'away'; }
      }
      for (const b of list) {
        const about = b.rank < this.awake;
        if (b.state === 'away') { if (about && b.flock.at) { const d = Math.hypot(b.flock.at[0] - you.x, b.flock.at[1] - you.z); if (d > 34 || !seen(...b.flock.at)) { const to = beside(b.flock.at, 2.2); if (to) settle(b, ...to); } } continue; }
        if (!about && b.state !== 'fly') { b.state = 'away'; continue; }
        live(b, dt);
        if (b.state !== 'fly' && street.walk.room(b.x, b.z) < 0.05) b.state = 'away'; // a cart was put there
      }
    },
    draw(show) {
      const m = camera.matrixWorld.elements, c = camera.position;
      let n = 0;
      spots.length = 0;
      if (show) for (const b of list) {
        b.shown = null; // where it is drawn, if it is
        if (b.state === 'away') continue;
        let { x, y, z } = b, dx = x - c.x, dy = y - c.y, dz = z - c.z, d = Math.hypot(dx, dy, dz) || 0.01;
        if (d > 75 || (d > 3 && (-dx * m[8] - dy * m[9] - dz * m[10]) / d < 0.2)) continue;
        if (d < 1.5) { const k = 1.5 / d; x = c.x + dx * k; y = c.y + dy * k; z = c.z + dz * k; if (street.wall(x, y, z)) continue; } // round the lens, not through it
        b.shown = [x, y, z];
        const o = n++ * 16, bob = b.pace ? Math.max(-0.4, Math.sin(b.bob)) * 0.014 : 0;
        rows[o] = x; rows[o + 1] = y; rows[o + 2] = z; rows[o + 3] = b.turn;
        rows[o + 4] = b.spread; rows[o + 5] = Math.sin(b.beat) * 0.95 + 0.15; rows[o + 6] = b.peck; rows[o + 7] = b.tone;
        rows[o + 8] = b.nose; rows[o + 9] = b.lean; rows[o + 10] = bob; rows[o + 11] = b.size;
        const up = b.state === 'fly' ? y - street.floor(x, z) : 0;
        if (up < 1 && d < 32) spots.push([x, y - up, z, b.turn, 1 - up]);
      }
      mesh.count = n; mesh.visible = n > 0;
      if (n) { mesh.instanceMatrix.clearUpdateRanges(); mesh.instanceMatrix.addUpdateRange(0, n * 16); mesh.instanceMatrix.needsUpdate = true; }
    },
    rest() { for (const b of list) { if (b.state === 'fly') settle(b, b.way.to[0], b.way.to[2]); b.peck = b.pecks = b.pace = b.alarm = 0; b.spread = 0; } }, // nobody hangs in the air
  };
}
