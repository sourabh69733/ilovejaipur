// What a crash looks like: sparks and dust, the things by the road, dents in your auto, a bar that hangs off its back, and the
// jolt of the view and of the body. What hits what is in crash.js, where the things are in things.js. Two draw calls: all boxes
// and all round things. With reduced motion (still) nothing shakes and there are no sparks.
import { InstancedMesh, BufferGeometry, BufferAttribute, Matrix4, MeshLambertMaterial, Color } from '../vendor/three-0.187.0.c1c8ac9e.min.js';
import { LOOKS } from './things.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rnd = Math.random;
const shape = (p, n, i) => { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3)); g.setIndex(i); return g; };
function cube() { // 2 by 2 by 2
  const p = [], n = [], i = [];
  for (const [a, b, c] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const s of [1, -1]) {
    const o = p.length / 3;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const v = [0, 0, 0], m = [0, 0, 0]; v[a] = s; v[b] = x * s; v[c] = y; m[a] = s; p.push(...v); n.push(...m); }
    i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  return shape(p, n, i);
}
function ball() { // twenty sides, radius 1
  const t = (1 + Math.sqrt(5)) / 2, l = Math.hypot(1, t), p = [-1, t, 0, 1, t, 0, -1, -t, 0, 1, -t, 0, 0, -1, t, 0, 1, t, 0, -1, -t, 0, 1, -t, t, 0, -1, t, 0, 1, -t, 0, -1, -t, 0, 1].map((x) => x / l);
  return shape(p, p, [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1]);
}

// group: where the vehicles are drawn, x to the side (v), z back (-u). mine: your auto's body, x forward. geometry: its shape
export function createWreck({ phone, still, group, mine, geometry }) {
  const SEEN = phone ? 48 : 85, MOST = { box: phone ? 260 : 420, ball: phone ? 220 : 420 }, material = new MeshLambertMaterial(), tints = new Map();
  const tint = (c) => tints.get(c) ?? tints.set(c, new Color(c)).get(c);
  const mesh = Object.fromEntries([['box', cube()], ['ball', ball()]].map(([name, g]) => { const m = new InstancedMesh(g, material, MOST[name]); m.setColorAt(0, tint('#fff')); Object.assign(m, { frustumCulled: false, receiveShadow: true, count: 0, visible: false }); group.add(m); return [name, m]; }));
  const base = new Matrix4(), turn = new Matrix4(), count = { box: 0, ball: 0 };
  const put = (to, m, x, y, z, a, b, c, color) => { // a box or a ball of these half sizes, at x, y, z in m
    if (count[to] >= MOST[to]) return;
    const e = m.elements, k = count[to]++, t = mesh[to].instanceMatrix.array, o = k * 16;
    for (let j = 0; j < 3; j++) { t[o + j] = e[j] * a; t[o + 4 + j] = e[4 + j] * b; t[o + 8 + j] = e[8 + j] * c; t[o + 12 + j] = e[j] * x + e[4 + j] * y + e[8 + j] * z + e[12 + j]; }
    t[o + 3] = t[o + 7] = t[o + 11] = 0; t[o + 15] = 1;
    color.toArray(mesh[to].instanceColor.array, k * 3);
  };

  /* ---------- sparks and dust ---------- */
  const bits = [], SPARK = new Color(3, 1.9, 0.5), DUST = tint('#C9A98A');
  const puff = (at, n, dust, fast = 3, y = 0.45) => {
    if (still) return;
    for (let k = 0; k < n && bits.length < (phone ? 60 : 110); k++) { const a = rnd() * 6.28, v = fast * (0.4 + rnd()); bits.push({ x: at[1], y: dust ? 0.15 + rnd() * 0.3 : y, z: -at[0], vx: Math.cos(a) * v * (dust ? 0.6 : 1), vz: Math.sin(a) * v * (dust ? 0.6 : 1), vy: dust ? 0.5 + rnd() : 1 + rnd() * fast * 0.8, size: dust ? 0.05 + rnd() * 0.07 : 0.018 + rnd() * 0.022, left: dust ? 0.5 + rnd() * 0.5 : 0.25 + rnd() * 0.4, age: 0, dust }); }
  };

  /* ---------- your auto ---------- */
  const place = geometry.attributes.position, whole = Float32Array.from({ length: place.count * 3 }, (_, k) => [place.getX, place.getY, place.getZ][k % 3].call(place, Math.floor(k / 3))), own = new BufferAttribute(whole.slice(), 3);
  geometry.setAttribute('position', own); // a copy, as all the other autos share the first one
  const damage = { dents: 0, bar: false, roof: false }, rough = (k) => { const x = Math.sin(k * 12.9898) * 43758.5453; return x - Math.floor(x); };
  const bend = (f) => { const p = own.array; for (let k = 0; k < p.length; k += 3) f(p, k); own.needsUpdate = true; };
  // at: where, metres ahead and to the right of its middle. into: the way it is pushed in
  function dent(at, into, fast) {
    const deep = clamp(fast * 0.028, 0.06, 0.3), wide = 0.75;
    bend((p, k) => {
      const d = Math.hypot(p[k] - at[0], (p[k + 1] - 0.65) * 0.6, p[k + 2] - at[1]);
      if (d > wide) return;
      const by = deep * (1 - d / wide) * (0.55 + 0.9 * rough(Math.round(whole[k] * 9) + Math.round(whole[k + 1] * 9) * 31 + Math.round(whole[k + 2] * 9) * 57));
      const x = p[k] + into[0] * by, z = p[k + 2] + into[1] * by;
      if (Math.hypot(x - whole[k], z - whole[k + 2]) < 0.34) { p[k] = x; p[k + 2] = z; p[k + 1] -= by * 0.25; }
    });
    damage.dents++;
    if (damage.dents === 2) damage.bar = true;
    if (damage.dents === 3) { damage.roof = true; bend((p, k) => { const up = clamp((whole[k + 1] - 1.2) / 0.3, 0, 1); p[k + 1] += up * (whole[k + 2] * 0.2 - 0.03); p[k] -= up * 0.1; p[k + 2] += up * 0.09; }); }
  }

  let clock = 0, shake = 0, roll = 0, rolls = 0, pitch = 0, pitches = 0, lift = 0, lifts = 0;
  const wreck = {
    damage, puff, dent,
    // A jolt: how hard, from where, ahead and to the right, and how much more the view shakes, 0 to 1
    jolt(fast, from, more = 0) {
      if (still) return;
      const k = Math.min(fast, 12);
      rolls -= from[1] * k * 0.34; pitches += from[0] * k * 0.22; lifts += k * 0.16;
      shake = Math.min(1, shake + more);
    },
    step(dt) {
      clock += dt; shake = Math.max(0, shake - dt * 1.5);
      const spring = (at, go) => { go += (-at * 190 - go * 9) * dt; return [clamp(at + go * dt, -0.2, 0.2), go]; };
      [roll, rolls] = spring(roll, rolls); [pitch, pitches] = spring(pitch, pitches); [lift, lifts] = spring(lift, lifts);
      for (let k = bits.length - 1; k >= 0; k--) { const b = bits[k]; b.age += dt; if (b.age > b.left) { bits.splice(k, 1); continue; } b.vy -= (b.dust ? 0.6 : 9) * dt; if (b.dust) { b.vx *= Math.exp(-dt * 2); b.vz *= Math.exp(-dt * 2); } b.x += b.vx * dt; b.z += b.vz * dt; b.y = Math.max(0.03, b.y + b.vy * dt); }
    },
    get roll() { return roll; }, get pitch() { return pitch; }, get lift() { return Math.max(0, lift); },
    // How far the camera is turned, radians: roll at most 2 degrees, pitch and yaw 1. It never moves, so it is never in a wall
    get shake() { const s = shake * shake * Math.PI / 180, wave = (a, b) => (Math.sin(clock * a) + Math.sin(clock * b + a)) / 2 * s; return [wave(41, 67) * 2, wave(53, 79), wave(37, 61)]; },
    get busy() { return bits.length > 0; },
    // Everything in sight. things: nothing in automatic. How many triangles
    draw(things, camera, swing = 0) {
      count.box = count.ball = 0;
      const c = camera.position, e = camera.matrixWorld.elements, [gx, gz] = wreck.from(c.x, c.z), [ax, az] = wreck.from(c.x - e[8], c.z - e[10]), dx = ax - gx, dz = az - gz;
      if (things) for (const o of things.list) {
        const x = o.v - gx, z = -o.u - gz, on = x * dx + z * dz;
        if (Math.abs(x) + Math.abs(z) > SEEN || on < -1 || Math.abs(x * dz - z * dx) > on * 1.6 + 3 || (o.kind === 'fruit' && on > SEEN * 0.6)) continue;
        if (o.gone) continue;
        const look = LOOKS[o.kind], tall = o.kind === 'chair' || o.kind === 'barricade' || look.round;
        base.makeRotationY(Math.atan2(Math.cos(o.h), Math.sin(o.h)));
        if (o.roll) base.multiply(tall ? turn.makeRotationZ(o.roll) : turn.makeRotationX(o.roll));
        base.setPosition(o.v, o.y, -o.u);
        if (look.boxes) for (const [bx, by, bz, a, b, d, color] of look.boxes) put('box', base, bx, by, bz, a, b, d, tint(color ?? o.color));
        else put(look.round ? 'ball' : 'box', base, 0, 0, 0, ...o.half, tint(o.color));
      }
      base.identity();
      for (const b of bits) { if (b.dust && Math.hypot(b.x - gx, b.z - gz) < 4) continue; const s = b.size * (b.dust ? 1 + b.age * 0.8 : 1 - b.age / b.left * 0.6); put('ball', base, b.x, b.y, b.z, s, s, s, b.dust ? DUST : SPARK); }
      if (damage.bar) { // the bar at the back hangs by one end and swings
        mine.updateMatrix(); mine.parent.updateMatrix();
        base.multiplyMatrices(mine.parent.matrix, mine.matrix).multiply(turn.makeTranslation(-1.36, 0.46, -0.5)).multiply(turn.makeRotationX(0.42 + (still ? 0 : Math.sin(clock * 7) * 0.07 * clamp(swing, 0, 2))));
        put('box', base, 0, 0, 0.52, 0.03, 0.045, 0.54, tint('#8C8F92'));
      }
      let sum = 0;
      for (const [name, m] of Object.entries(mesh)) { m.count = count[name]; m.visible = m.count > 0; if (m.visible) { m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; } sum += m.count * m.geometry.index.count / 3; }
      return sum;
    },
    reset() { own.array.set(whole); own.needsUpdate = true; Object.assign(damage, { dents: 0, bar: false, roof: false }); bits.length = 0; shake = roll = rolls = pitch = pitches = lift = lifts = 0; },
    dispose() { for (const m of Object.values(mesh)) { m.dispose(); m.geometry.dispose(); } material.dispose(); },
    from: null, // world x, z to the group's own, set by drive.js
  };
  return wreck;
}
