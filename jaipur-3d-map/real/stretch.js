// The detailed stretch on the main thread: puts the worker's shapes on screen, picks their detail, and runs the traffic.
import { Group, Mesh, InstancedMesh, BufferGeometry, BufferAttribute, Matrix4, Vector3, Sphere } from '../vendor/three-0.187.0.min.js';
import { setPictures, stretchMaterial, monumentMaterial, pavedMaterial, photoMaterial } from './look.js';

const MIDDLE = [2158, 2004], TURN = -Math.atan2(0.246, 0.969);
const local = (x, z) => { const e = x - MIDDLE[0], n = -z - MIDDLE[1]; return [e * 0.246 + n * 0.969, e * 0.969 - n * 0.246]; };

const at = (u, v, y, distance, tilt, turn) => ({ target: [MIDDLE[0] + 0.246 * u + 0.969 * v, y, -(MIDDLE[1] + 0.969 * u - 0.246 * v)], distance, tilt, turn });
export const VIEWS = { hawa: at(97, -19, 11, 62, 82, 24), bazaar: innerWidth < innerHeight ? at(150, 9, 5, 42, 87, -38) : at(112, -6.5, 4, 46, 87.5, -14), city: { target: [2110, 0, -1960], distance: 1600, tilt: 46, turn: 20 } };

// Metres from a point to the open road space, 0 inside it. Lets the camera come down to street level there and nowhere else.
export function offStreet(x, z) {
  const [u, v] = local(x, z), out = (u0, u1, v0, v1) => Math.hypot(Math.max(u0 - u, 0, u - u1), Math.max(v0 - v, 0, v - v1));
  return Math.min(out(-135, 240, -11, 8.5), out(-16, 15, -145, 145), out(-46, 46, -50, 42));
}

// Where a visitor can walk: both roads and the ring round the pool of Badi Chaupar. All in [u, v].
const RING = 22.2, EAST = [-133, 238, -9.6, 6], DIVIDERS = [[38, 244, -1.65], [-139, -38, -1.4]];
const facing = (du, dv) => Math.atan2(-(0.246 * du + 0.969 * dv), 0.969 * du - 0.246 * dv) * 180 / Math.PI; // the turn of a view that looks along [du, dv]
const within = (v, a, b) => Math.min(b, Math.max(a, v));
const PARTS = { // nearest point of each
  main: (u, v) => [within(u, EAST[0], EAST[1]), within(v, EAST[2], EAST[3])],
  cross: (u, v) => { const q = within(v, -143, 143), t = Math.max(0, -33 - q); return [within(u, (q < 0 ? -9.9 : -8.5) - t * 0.036, (q < 0 ? 5.7 : 8.4) - t * 0.0385), q]; },
  square: (u, v) => { const r = Math.hypot(u, v), k = r > 30 ? 30 / r : 1; return [u * k, v * k]; },
};
const aside = (u, v, across) => { // not into the pool, the railing of the dividers or a lamp post
  const r = Math.hypot(u, v);
  if (r < RING) { const a = r < 0.5 ? 0.6 : Math.atan2(v, u); return [Math.cos(a) * RING, Math.sin(a) * RING]; }
  if (across) return [u, v];
  const beside = (q, line) => (Math.abs(q - line) < 2.4 ? line + (q < line ? -2.4 : 2.4) : q);
  for (const [u0, u1, line] of DIVIDERS) if (u > u0 && u < u1) return [u, beside(v, line)];
  if (Math.abs(v) > 39) return [beside(u, v < 0 ? -2.2 + (v + 39) * 0.038 : 0.3), v];
  return [u, v];
};
export const STREET = {
  AREAS: [[[-135, -11], [240, -11.4], [240, 7.2], [-135, 8.2]], [[-10.8, 8], [9.2, 8], [10.2, 145], [-9, 145]], [[-15, -145], [2.3, -145], [6.6, -11], [-10.8, -11]]], // the same roads, for colouring
  eye: 1.7, off: offStreet, 
  wall(x, y, z) { // for the camera behind you: the shop fronts, and the railings in the middle of the roads
    if (offStreet(x, z) > 0.4) return true;
    if (y > 1.5) return false;
    const [u, v] = local(x, z);
    return DIVIDERS.some(([u0, u1, line]) => u > u0 && u < u1 && Math.abs(v - line) < 0.5) || (Math.abs(v) > 39 && Math.abs(u - (v < 0 ? -2.2 + (v + 39) * 0.038 : 0.3)) < 0.5);
  },
  // Lines along both sides of the roads where people stroll, just off the kerb and clear of the traffic: [u, v, u, v]
  LANES: [[34, -10.3, 238, -10.5], [34, 7.6, 238, 6.2], [-34, -10.1, -134, -10.3], [-34, 7.4, -134, 7.2], [5.7, -34, 1.4, -142], [-9.9, -34, -14, -142], [8.3, 34, 9.3, 142], [-8.5, 34, -8.2, 142]],
  local: (x, z) => local(x, z).map((c) => c / (0.246 ** 2 + 0.969 ** 2)), // the axis is rounded, so this makes it the exact inverse of world()
  world: (u, v) => [MIDDLE[0] + 0.246 * u + 0.969 * v, -(MIDDLE[1] + 0.969 * u - 0.246 * v)],
  STANDS: { hawa: { u: 95, v: 6, turn: facing(0.1, -1), tilt: 104 }, bazaar: { u: 126, v: 5.4, turn: facing(1, innerWidth < innerHeight ? 0.42 : 0.3), tilt: 93 } },
  nearest(u, v, across = false) { // across: may be on a divider, on the way over it
    let best = null;
    for (const [part, f] of Object.entries(PARTS)) { const [a, b] = f(u, v), off = Math.hypot(a - u, b - v); if (!best || off < best.off - 0.01) best = { u: a, v: b, off, part }; }
    const [a, b] = aside(best.u, best.v, across);
    return { ...best, u: a, v: b };
  },
  // The turn that looks along the road, whichever way is nearer to the given one
  along(u, v, turn) {
    const [a, b] = this.nearest(u, v).part === 'cross' ? [facing(0, 1), facing(0, -1)] : [facing(1, 0), facing(-1, 0)], away = (t) => Math.abs(((t - turn) % 360 + 540) % 360 - 180);
    return away(a) < away(b) ? a : b;
  },
  // The way on foot from a to b, as [u, v, metres so far]. Corners go over the square, and round the pool.
  path([u0, v0], [u1, v1]) {
    const part = (u, v) => (Math.hypot(u, v) < 31 ? 'square' : this.nearest(u, v).part), a = part(u0, v0), b = part(u1, v1), corners = [[u0, v0]];
    if (a !== b) for (const [p, u, v] of [[a, u0, v0], [b, u1, v1]]) if (p !== 'square') corners.push(p === 'main' ? [Math.sign(u) * 27, v] : [u, Math.sign(v) * 27]);
    corners.push([u1, v1]);
    const points = [];
    for (let i = 1; i < corners.length; i++) {
      const [p, q] = [corners[i - 1], corners[i]], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.5));
      for (let k = i === 1 ? 0 : 1; k <= n; k++) { let u = p[0] + (q[0] - p[0]) * k / n, v = p[1] + (q[1] - p[1]) * k / n; const r = Math.hypot(u, v); if (r < RING && r > 0.01) { u *= RING / r; v *= RING / r; } const l = points.at(-1); points.push([u, v, l ? l[2] + Math.hypot(u - l[0], v - l[1]) : 0]); }
    }
    return points;
  },
};

// Closed loops of [u, v], traffic keeping left and going round Badi Chaupar clockwise.
const LOOPS = [
  [[-138, -8.2], [-40, -8], [-27, -15], [-12, -25], [8, -27], [26, -15], [40, -8], [242, -8.2], [246, -2], [242, 4.4], [40, 5.6], [26, 14], [10, 25.5], [-12, 25], [-27, 14], [-40, 5.4], [-138, 5], [-141, -2]],
  [[-138, -5], [-40, -4.9], [-24, -12], [-9, -22.5], [8, -23.5], [23, -12], [40, -5], [242, -5.2], [248, -2], [242, 1.2], [40, 2.4], [23, 11], [9, 22.5], [-11, 22], [-23, 11], [-40, 2.2], [-138, 2.2], [-144, -2]],
  [[-0.5, -148], [3.6, -42], [13, -27], [25, -14], [28, 0], [23, 16], [12, 27], [6.2, 42], [7, 148], [1, 151], [-5, 148], [-5.8, 42], [-13, 26], [-25, 13], [-28, 0], [-24, -15], [-14, -26], [-7.6, -42], [-11.6, -148], [-6, -151]],
];
const SPEED = [6.2, 5, 5.4];

// How busy the bazaar is through the day, by Jaipur hour: people on foot, the share of shops open, and traffic. A guess from
// how the old city works (shops from about 10 am to 9 or 10 pm, busiest in the evening), not a count.
const BUSY = {
  crowd: [[0, 0.04], [5, 0.04], [6.5, 0.12], [8, 0.25], [10, 0.5], [12, 0.65], [16, 0.8], [18, 1], [20.5, 1], [21.5, 0.75], [22.5, 0.35], [23.5, 0.1], [24, 0.04]],
  open: [[0, 0.02], [8.5, 0.02], [9.5, 0.2], [10.5, 0.6], [11.5, 0.95], [20.5, 0.95], [21.5, 0.6], [22.5, 0.15], [23.5, 0.04], [24, 0.02]],
  traffic: [[0, 0.12], [5, 0.1], [6.5, 0.3], [8.5, 0.7], [10, 0.9], [20, 1], [21.5, 0.7], [23, 0.35], [24, 0.12]],
};
export const lifeAt = (hour) => Object.fromEntries(Object.entries(BUSY).map(([k, curve]) => {
  const i = curve.findIndex(([h]) => h > hour), [h0, v0] = curve[i - 1], [h1, v1] = curve[i];
  return [k, v0 + (v1 - v0) * (hour - h0) / (h1 - h0)];
}));
// Auto-rickshaws waiting at the kerb: [u, v, turn]
const PARKED = [[66, -13.2, 1.57], [71, -13.3, 1.5], [44, -19, 0.4], [47, -16, 0.5], [-42, 22, 2.4], [-40, 26, 2.2], [26, 40, 3.2], [30, 41, 3], [-30, -42, 0], [-33, -39, 0.2], [121, 10, 1.6], [180, -13.4, 1.6]];

export function createStretch({ renderer, phone, onReady, onPhoto, onError }) {
  const group = new Group();
  group.position.set(MIDDLE[0], 0, -MIDDLE[1]);
  group.rotation.y = TURN;
  const materials = { solid: stretchMaterial(), holes: stretchMaterial(true), small: stretchMaterial(false, true), hawa: monumentMaterial(), flat: pavedMaterial(), photo: photoMaterial(), front: photoMaterial(true), auto: photoMaterial() };
  const meshes = [], moving = [], memory = { bytes: 0 };
  let ready = false, people = null, timing = null, front = false, parked = null, riding = null, life = { crowd: 1, open: 1, traffic: 1 };

  const shape = ({ position, normal, pic, tint, index }) => {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(position, 3));
    if (normal) g.setAttribute('normal', new BufferAttribute(normal, 4, true));
    g.setAttribute('pic', new BufferAttribute(pic, normal ? 4 : 2, !!normal));
    g.setAttribute('tint', new BufferAttribute(tint, 4, true));
    g.setIndex(new BufferAttribute(index, 1));
    for (const a of [position, normal, pic, tint, index]) memory.bytes += a?.byteLength ?? 0;
    g.computeBoundingSphere();
    return g;
  };

  const worker = new Worker(new URL('./street-worker.js', import.meta.url));
  worker.onerror = (e) => onError(e.message);
  worker.onmessage = ({ data }) => {
    worker.terminate();
    if (data.error) { onError(data.error); return; }
    const pictures = setPictures(data.pictures, data.noise, phone ? 4 : 8);
    const flat = new Mesh(shape(data.flat), materials.flat);
    flat.receiveShadow = true;
    flat.renderOrder = -2;
    group.add(flat);
    const queue = [...pictures.map((p) => () => renderer.initTexture(p)), ...data.parts.map((part) => () => {
      const { name, layer } = part, holes = /oles/.test(layer), photo = /hoto/.test(layer), mesh = new Mesh(shape(part), photo ? materials[name === 'hawa' ? 'front' : 'photo'] : name === 'hawa' && !holes ? materials.hawa : holes ? materials.holes : layer === 'small' ? materials.small : materials.solid);
      mesh.receiveShadow = true;
      mesh.castShadow = !/^rough/.test(layer);
      mesh.userData = { name, layer, triangles: part.index.length / 3, middle: null, steps: part.steps };
      if (part.steps) crowded(mesh);
      group.add(mesh);
      meshes.push(mesh);
    })];
    queue.push(() => {
      for (const [name, part] of data.moving) {
        const still = name === 'parked', count = { scooter: 10, scooter2: 9, auto: 8, car: 5, car2: 3, rickshaw: 4 }[name], mesh = new InstancedMesh(shape(part), materials.solid, still ? PARKED.length : phone ? Math.ceil(count * 0.7) : count);
        mesh.frustumCulled = false;
        mesh.receiveShadow = true;
        mesh.userData = { triangles: part.index.length / 3 * mesh.count, full: mesh.count };
        group.add(mesh);
        if (name === 'auto') riding = mesh;
        if (!still) { moving.push(mesh); continue; }
        parked = mesh;
      }
      setLife(life);
      group.updateMatrixWorld(true);
      for (const m of meshes) m.userData.middle = m.geometry.boundingSphere.center.clone().applyMatrix4(m.matrixWorld);
      const [c, s] = [Math.cos(TURN), Math.sin(TURN)];
      people = data.people.map(([need, x, z]) => [need, MIDDLE[0] + x * c + z * s, -MIDDLE[1] - x * s + z * c]);
      timing = data.ms;
      ready = true;
      onReady(data.bulbs, group.matrixWorld);
    });
    // One piece at a time, so the page never stalls
    const next = () => { queue.shift()(); if (queue.length) setTimeout(next); };
    setTimeout(next);
  };
  worker.postMessage({ url: new URL('./street.json', import.meta.url).href });

  // The map calls this after the first view, so the photos never hold it up. Without them the walls stay plain.
  const preview = showPhoto('hawa-256.webp', materials.front);
  async function loadPhotos() {
    await preview;
    await showPhoto(phone ? 'hawa-1024.avif' : 'hawa-2048.avif', materials.front, 'hawa-1024.webp');
    await showPhoto('bazaar.avif', materials.photo, 'bazaar.webp');
    await showAuto();
  }
  // Swaps the plain auto-rickshaws for the real model. If it does not arrive, the plain ones stay.
  async function showAuto() {
    try {
      const r = await fetch(new URL(`./models/auto-${phone ? 'low' : 'high'}.bin.gz`, import.meta.url));
      if (!r.ok) throw new Error(`${r.status} for the auto-rickshaw`);
      const data = await new Response((await r.blob()).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      const [corners, all, body] = new Uint32Array(data, 0, 3), places = new Int16Array(data, 12, corners * 3), spots = new Uint16Array(data, 12 + corners * 6, corners * 2);
      const index = new Uint16Array(data, 12 + corners * 10, all), normals = new Int8Array(data, 12 + corners * 10 + all * 2, corners * 3);
      const position = new Float32Array(corners * 3), normal = new Int8Array(corners * 4), pic = new Uint16Array(corners * 4), tint = new Uint8Array(corners * 4).fill(255);
      for (let i = 0; i < corners; i++) {
        for (let k = 0; k < 3; k++) { position[i * 3 + k] = places[i * 3 + k] / 1000; normal[i * 4 + k] = normals[i * 3 + k]; }
        pic.set([spots[i * 2], spots[i * 2 + 1], 65535, 0], i * 4);
      }
      if (!await showPhoto('../models/auto.webp', materials.auto)) return;
      for (const [mesh, use] of [[riding, index], [parked, index.slice(0, body)]]) { // nobody sits in the parked ones
        mesh.geometry.dispose();
        mesh.geometry = shape({ position, normal, pic, tint, index: use });
        mesh.material = materials.auto;
        mesh.userData.triangles = use.length / 3 * mesh.count;
      }
      onPhoto();
    } catch (error) { console.warn(error); }
  }
  async function showPhoto(file, material, other) { // other: for browsers that cannot read AVIF
    try {
      const r = await fetch(new URL(`./photos/${file}`, import.meta.url));
      if (!r.ok) throw new Error(`${r.status} for ${file}`);
      const image = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
      renderer.initTexture(material.userData.show(image, phone ? 4 : 8));
      if (material === materials.front) front = true;
      if (ready) onPhoto();
      return true;
    } catch (error) { if (other) return showPhoto(other, material); console.warn(error); return false; }
  }

  /* ---------- traffic ---------- */
  const paths = LOOPS.map((points) => {
    const smooth = [];
    points.forEach((p, i) => { // Catmull-Rom, 8 steps between points
      const n = points.length, a = points[(i - 1 + n) % n], b = points[(i + 1) % n], c = points[(i + 2) % n];
      for (let k = 0; k < 8; k++) { const t = k / 8, t2 = t * t, t3 = t2 * t; smooth.push([0, 1].map((j) => 0.5 * (2 * p[j] + (b[j] - a[j]) * t + (2 * a[j] - 5 * p[j] + 4 * b[j] - c[j]) * t2 + (3 * p[j] - a[j] - 3 * b[j] + c[j]) * t3))); }
    });
    const at = [0];
    smooth.forEach((p, i) => { const q = smooth[(i + 1) % smooth.length]; at.push(at[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); });
    return { smooth, at, length: at[at.length - 1] };
  });
  const matrix = new Matrix4();
  let clock = 0, walker = null;
  // Draws only the carts that need no more than today's crowd (they are sorted that way), and fewer vehicles.
  function crowded(mesh) {
    const steps = mesh.userData.steps;
    let end = steps[1];
    for (let k = 2; k < steps.length && steps[k] <= life.crowd; k += 2) end = steps[k + 1];
    mesh.geometry.setDrawRange(0, end);
    mesh.userData.triangles = end / 3;
  }
  function setLife(next) {
    life = next;
    for (const m of meshes) if (m.userData.steps) crowded(m);
    for (const m of moving) { m.count = Math.round(m.userData.full * next.traffic); m.userData.triangles = m.geometry.index.count / 3 * m.count; }
    if (ready || moving.length) placeTraffic(0);
  }
  function placeTraffic(seconds) {
    clock += seconds;
    let n = 0;
    const total = moving.reduce((t, m) => t + m.count, 0);
    for (const mesh of moving) {
      for (let i = 0; i < mesh.count; i++, n++) {
        const lane = n % 3, { smooth, at, length } = paths[lane], slot = Math.floor(n / 3) / Math.ceil(total / 3);
        const s = (slot * length + (n * 37 % 11) * 0.5 + clock * SPEED[lane]) % length;
        let k = Math.min(smooth.length - 1, Math.floor(s / length * smooth.length));
        while (k > 0 && at[k] > s) k--;
        while (k < smooth.length - 1 && at[k + 1] < s) k++;
        const a = smooth[k], b = smooth[(k + 1) % smooth.length], t = (s - at[k]) / (at[k + 1] - at[k] || 1), fu = (b[0] - a[0]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1), fv = (b[1] - a[1]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1);
        let u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t;
        if (walker) { // vehicles steer round the visitor
          const du = u - walker[0], dv = v - walker[1], along = du * fu + dv * fv, side = dv * fu - du * fv, near = Math.max(0, 1 - Math.abs(along) / 13), room = 2.3 * near * near * (3 - 2 * near);
          if (Math.abs(side) < room) { const push = (side < 0 ? -room : room) - side; u -= fv * push; v += fu * push; }
        }
        matrix.makeRotationY(Math.atan2(b[0] - a[0], b[1] - a[1])).setPosition(v, 0, -u);
        mesh.setMatrixAt(i, matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  const spot = new Vector3(), ball = new Sphere();
  let drawn = null;
  const waiting = PARKED.map(([u, v, turn], k) => ({ k, matrix: new Matrix4().makeRotationY(-turn).setPosition(v, 0, -u), at: new Vector3(MIDDLE[0] + 0.246 * u + 0.969 * v, 0, -(MIDDLE[1] + 0.969 * u - 0.246 * v)) }));
  return {
    group, memory, materials, loadPhotos,
    setLife(next) { // returns true if the street looks different now
      const was = life;
      if (['crowd', 'open', 'traffic'].every((k) => Math.abs(was[k] - next[k]) < 0.004)) return false;
      setLife(next);
      return true;
    },
    get ready() { return ready; },
    get people() { return people; }, // [how busy it must be, x, z] on the map
    get timing() { return timing; },
    drive(seconds, at) { walker = at && local(at.x, at.z); if (ready) placeTraffic(seconds); },
    near: (camera) => group.position.distanceTo(camera.position) < (phone ? 420 : 700),
    // Detail by distance. Returns the triangles in view, so the rest of the city can take less.
    detail(camera, frustum, trim) {
      if (!ready) return 0;
      let seen = 0;
      for (const m of meshes) {
        const { name, layer, middle, triangles } = m.userData, far = middle.distanceTo(camera.position), rough = far > (phone ? 420 : 700) * trim;
        m.visible = /hoto/.test(layer) ? (name !== 'hawa' || front) && (layer === 'photo' ? !rough || name !== 'hawa' : rough) : layer === 'small' ? far < (phone ? 230 : 380) * trim : layer.startsWith('rough') ? rough : layer === 'holes' ? far < (phone ? 420 : 700) * trim : !rough;
        if (m.visible) { ball.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld); if (frustum.intersectsSphere(ball)) seen += triangles; }
      }
      const near = this.near(camera), close = waiting.filter((w) => w.at.distanceTo(camera.position) < (phone ? 130 : 400));
      if (close.map((w) => w.k).join() !== drawn) { // only the parked ones that are near enough to matter
        drawn = close.map((w) => w.k).join();
        close.forEach((w, i) => parked.setMatrixAt(i, w.matrix));
        parked.count = close.length;
        parked.instanceMatrix.needsUpdate = true;
        parked.userData.triangles = parked.geometry.index.count / 3 * close.length;
      }
      for (const m of [...moving, parked]) { m.visible = near && m.count > 0; if (m.visible) seen += m.userData.triangles; }
      return seen;
    },
    // Which pieces cast shadows. Returns their triangles. On phones people and vehicles only have the dark patch below them.
    casters(middle, half) {
      let cost = 0;
      for (const m of meshes) {
        if (m.userData.layer.startsWith('rough')) continue;
        m.castShadow = half < 420 && m.visible && spot.copy(m.userData.middle).distanceTo(middle) < half * 1.42 + m.geometry.boundingSphere.radius && (m.userData.layer !== 'small' || (!phone && half < 200));
        if (m.castShadow) cost += m.userData.triangles;
      }
      if (parked) { parked.castShadow = !phone && half < 200 && parked.visible; if (parked.castShadow) cost += parked.userData.triangles; }
      return cost;
    },
  };
}
