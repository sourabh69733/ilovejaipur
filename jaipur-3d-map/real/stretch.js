// The detailed stretch on the main thread: puts the worker's shapes on screen, picks their detail, and runs the traffic.
import { Group, Mesh, InstancedMesh, BufferGeometry, BufferAttribute, Matrix4, Vector3, Sphere } from '../vendor/three-0.187.0.c1c8ac9e.min.js';
import { get, urlOf, work } from '../get.js';
import { createGround, measured } from '../walk.js';
import { LOOPS, SPEED, PARKED, STAND, STROLLS, smoothed } from './lanes.js';
import { createRow } from './rows.js';
import { setPictures, stretchMaterial, monumentMaterial, pavedMaterial, photoMaterial } from './look.js';

export { STAND };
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
const RING = 22.2, EAST = [-133, 238, -9.6, 6];
const facing = (du, dv) => Math.atan2(-(0.246 * du + 0.969 * dv), 0.969 * du - 0.246 * dv) * 180 / Math.PI; // the turn of a view that looks along [du, dv]
const within = (v, a, b) => Math.min(b, Math.max(a, v));
const PARTS = { // the roads' middles, until the worker's map of all the open ground is here
  main: (u, v) => [within(u, EAST[0], EAST[1]), within(v, EAST[2], EAST[3])],
  cross: (u, v) => { const q = within(v, -143, 143), t = Math.max(0, -33 - q); return [within(u, (q < 0 ? -9.9 : -8.5) - t * 0.036, (q < 0 ? 5.7 : 8.4) - t * 0.0385), q]; },
  square: (u, v) => { const r = Math.hypot(u, v), k = r > 30 ? 30 / r : 1; return [u * k, v * k]; },
};
const offPool = (u, v) => { const r = Math.hypot(u, v); if (r >= RING) return [u, v]; const a = r < 0.5 ? 0.6 : Math.atan2(v, u); return [Math.cos(a) * RING, Math.sin(a) * RING]; };
const partOf = (u, v) => Object.entries(PARTS).map(([part, f]) => { const [a, b] = f(u, v); return { part, u: a, v: b, off: Math.hypot(a - u, b - v) }; }).reduce((p, q) => (q.off < p.off - 0.01 ? q : p));
let ground = null; // the walking map
export const STREET = {
  AREAS: [[[-135, -11], [240, -11.4], [240, 7.2], [-135, 8.2]], [[-10.8, 8], [9.2, 8], [10.2, 145], [-9, 145]], [[-15, -145], [2.3, -145], [6.6, -11], [-10.8, -11]]], // the same roads, for colouring
  eye: 1.7, off: offStreet, 
  wall: (x, y, z) => (ground ? ground.solid(x, y, z) : offStreet(x, z) > 0.4), // for the camera behind you
  floor: (x, z) => ground?.height(x, z) ?? 0,
  get walk() { return ground; },
  LANES: STROLLS,
  road: (u, v) => onRoad(u, v),
  local: (x, z) => local(x, z).map((c) => c / (0.246 ** 2 + 0.969 ** 2)), // the axis is rounded, so this makes it the exact inverse of world()
  world: (u, v) => [MIDDLE[0] + 0.246 * u + 0.969 * v, -(MIDDLE[1] + 0.969 * u - 0.246 * v)],
  // Clear of the lamp posts in the divider and of the trunks. up: the tilt on a phone, to get the top of the building in
  STANDS: { hawa: { u: 88, v: 6, turn: facing(10, -28), tilt: 103, up: 111 }, bazaar: { u: 142, v: 5.4, turn: facing(1, innerWidth < innerHeight ? 0.42 : 0.3), tilt: 93 },
    shop: { u: 81.25, v: 12.3, turn: facing(0, 1), tilt: 94 } }, // before Madan ji's table: talk/who.js and stall() in street-worker.js
  nearest(u, v) {
    if (ground) { const n = ground.nearest(...this.world(u, v)), [a, b] = this.local(n.x, n.z); return { u: a, v: b, off: n.off }; }
    const best = partOf(u, v), [a, b] = offPool(best.u, best.v);
    return { u: a, v: b, off: best.off };
  },
  // The turn that looks along the road, whichever way is nearer to the given one
  along(u, v, turn) {
    const [a, b] = partOf(u, v).part === 'cross' ? [facing(0, 1), facing(0, -1)] : [facing(1, 0), facing(-1, 0)], away = (t) => Math.abs(((t - turn) % 360 + 540) % 360 - 180);
    return away(a) < away(b) ? a : b;
  },
  // The way on foot from a to b, as [u, v, metres so far], or null if there is none
  path(a, b) { const line = ground?.route(this.world(...a), this.world(...b)); return line ? measured(line.map((p) => this.local(...p))) : null; },
};

// Middle lines of the carriageways, each from one end to the other, for how far a vehicle may move over
const WAYS = [[[40, -6.6], [245, -6.9]], [[40, 4], [245, 2.6]], [[-40, -6.4], [-140, -6.6]], [[-40, 3.7], [-140, 3.6]], [[2.6, -42], [-1.9, -150]], [[-6.8, -42], [-11, -150]], [[5.2, 42], [6.2, 150]], [[-5.4, 42], [-5, 150]]];
// Where vehicles may come, with the divider between them: from kerb to kerb, and the square with its corners
function onRoad(u, v) {
  if (Math.hypot(u, v) < 37) return true;
  const across = Math.abs(u) > Math.abs(v), [a, b] = across ? [v, u] : [u, v], k = across ? (b > 0 ? 0 : 2) : (b < 0 ? 4 : 6);
  const at = ([p, q]) => { const [x0, y0, x1, y1] = across ? [p[1], p[0], q[1], q[0]] : [...p, ...q]; return x0 + (x1 - x0) * (b - y0) / (y1 - y0); }, c = [at(WAYS[k]), at(WAYS[k + 1])];
  return a > Math.min(...c) - 3.8 && a < Math.max(...c) + 3.8;
}
function middleOf(u, v) {
  for (const [a, b] of WAYS) {
    const du = b[0] - a[0], dv = b[1] - a[1], t = ((u - a[0]) * du + (v - a[1]) * dv) / (du * du + dv * dv), cu = a[0] + du * t, cv = a[1] + dv * t;
    if (t > 0 && t < 1 && Math.hypot(u - cu, v - cv) < 3.6) return [cu, cv];
  }
  return null;
}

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

// The painted walls and the grain, which the whole city uses, when the street itself is switched off or did not load
export async function loadPictures(renderer, phone) {
  const { pictures, noise } = await work('real/street-worker.js', {});
  for (const p of setPictures(pictures, noise, phone ? 4 : 8)) renderer.initTexture(p);
}

export function createStretch({ renderer, phone, onReady, onPhoto, onError }) {
  const group = new Group();
  group.position.set(MIDDLE[0], 0, -MIDDLE[1]);
  group.rotation.y = TURN;
  const materials = { solid: stretchMaterial(), holes: stretchMaterial(true), small: stretchMaterial(false, true), hawa: monumentMaterial(), flat: pavedMaterial(), photo: photoMaterial(), front: photoMaterial(true), auto: photoMaterial() };
  const autos = document.documentElement.dataset.drive === 'off' ? PARKED : [...PARKED, STAND];
  const meshes = [], moving = [], memory = { bytes: 0 };
  let away = false, others = [], dressed = false, returned = null, ready = false, people = null, standing = [], timing = null, front = false, parked = null, riding = null, life = { crowd: 1, open: 1, traffic: 1 };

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

  work('real/street-worker.js', { url: urlOf('real/street.json'), stall: document.documentElement.dataset.talk !== 'off' }).then((data) => {
    const pictures = setPictures(data.pictures, data.noise, phone ? 4 : 8);
    const flat = new Mesh(shape(data.flat), materials.flat);
    flat.receiveShadow = true;
    flat.renderOrder = -2;
    group.add(flat);
    const queue = [...pictures.map((p) => () => renderer.initTexture(p)), ...data.parts.map((part) => () => {
      const { name, layer } = part, holes = /oles/.test(layer), photo = /hoto/.test(layer), mesh = new Mesh(shape(part), photo ? materials[name === 'hawa' ? 'front' : 'photo'] : name === 'hawa' && !holes ? materials.hawa : holes ? materials.holes : layer === 'small' ? materials.small : materials.solid);
      mesh.receiveShadow = true;
      mesh.castShadow = !/^rough/.test(layer);
      mesh.visible = !/ikes/.test(layer); // near and far ones both, until detail() chooses
      mesh.userData = { name, layer, triangles: part.index.length / 3, middle: null, steps: part.steps };
      if (part.steps) crowded(mesh);
      group.add(mesh);
      meshes.push(mesh);
    })];
    queue.push(() => {
      for (const [name, part] of data.moving) {
        const still = name === 'parked', count = { scooter: 10, scooter2: 9, auto: 8, car: 5, car2: 3, rickshaw: 4 }[name], mesh = new InstancedMesh(shape(part), materials.solid, still ? autos.length : phone ? Math.ceil(count * 0.7) : count);
        mesh.name = name;
        mesh.frustumCulled = false;
        mesh.receiveShadow = true;
        mesh.userData = { name, triangles: part.index.length / 3 * mesh.count, full: mesh.count };
        group.add(mesh);
        if (name === 'auto') riding = mesh;
        if (!still) { moving.push(mesh); continue; }
        parked = mesh;
      }
      setLife(life);
      group.updateMatrixWorld(true);
      for (const m of meshes) m.userData.middle = m.geometry.boundingSphere.center.clone().applyMatrix4(m.matrixWorld);
      if (phone) for (const m of meshes.filter((m) => m.userData.layer === 'bikes')) { const far = meshes.find((o) => o.userData.layer === 'farBikes' && o.userData.name === m.userData.name); if (far) m.userData.row = far.userData.row = createRow(m, far); }
      const [c, s] = [Math.cos(TURN), Math.sin(TURN)];
      people = data.people.map(([need, x, z]) => [need, MIDDLE[0] + x * c + z * s, -MIDDLE[1] - x * s + z * c]);
      ground = createGround(data.map, (x, z) => { const [u, v] = STREET.local(x, z); return [v, -u]; }, (x, z) => STREET.world(-z, x));
      ground.setThings([...data.things, ...autos.map(([u, v, t]) => { const a = Math.sin(t), b = Math.cos(t); return [v - b, -u - a, v + b, -u + a, 0.7, 0, 'crowd']; })]);
      ground.setLife(life);
      memory.bytes += ground.bytes;
      standing = data.parked;
      timing = data.ms;
      ready = true;
      onReady(data.bulbs, group.matrixWorld);
    });
    // One piece at a time, so the page never stalls
    const next = () => { queue.shift()(); if (queue.length) setTimeout(next); };
    setTimeout(next);
  }).catch(onError);

  // The map calls this after the first view, so the photos never hold it up. Without them the walls stay plain.
  const preview = showPhoto('photos/hawa-256.webp', materials.front);
  async function loadPhotos() {
    await preview;
    const all = [await showPhoto(phone ? 'photos/hawa-1024.avif' : 'photos/hawa-2048.avif', materials.front, 'photos/hawa-1024.webp'), await showPhoto('photos/bazaar.avif', materials.photo, 'photos/bazaar.webp')];
    await showAuto();
    return all.every(Boolean);
  }
  // Swaps the plain auto-rickshaws for the real model. If it does not arrive, the plain ones stay.
  async function showAuto() {
    try {
      const data = await new Response((await get(`real/models/auto-${phone ? 'low' : 'high'}.bin.gz`)).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      const [corners, all, body] = new Uint32Array(data, 0, 3), places = new Int16Array(data, 12, corners * 3), spots = new Uint16Array(data, 12 + corners * 6, corners * 2);
      const index = new Uint16Array(data, 12 + corners * 10, all), normals = new Int8Array(data, 12 + corners * 10 + all * 2, corners * 3);
      const position = new Float32Array(corners * 3), normal = new Int8Array(corners * 4), pic = new Uint16Array(corners * 4), tint = new Uint8Array(corners * 4).fill(255);
      for (let i = 0; i < corners; i++) {
        for (let k = 0; k < 3; k++) { position[i * 3 + k] = places[i * 3 + k] / 1000; normal[i * 4 + k] = normals[i * 3 + k]; }
        pic.set([spots[i * 2], spots[i * 2 + 1], 65535, 0], i * 4);
      }
      if (!await showPhoto('models/auto.webp', materials.auto)) return;
      if (away) await new Promise((done) => { returned = done; }); // not under somebody who drives a plain one
      // The last ten triangles of the body are a hard dark disc below it. The soft patch (soft.js) is there instead. Nobody sits in the parked ones.
      const plain = index.slice(0, body - 30), manned = new Uint16Array(all - 30);
      manned.set(plain); manned.set(index.subarray(body), plain.length);
      for (const [mesh, use] of [[riding, manned], [parked, plain]]) {
        mesh.geometry.dispose();
        mesh.geometry = shape({ position, normal, pic, tint, index: use });
        mesh.material = materials.auto;
        mesh.userData.triangles = use.length / 3 * mesh.count;
      }
      onPhoto();
    } catch (error) { console.warn(error); } finally { dressed = true; }
  }
  async function showPhoto(file, material, other) { // other: for browsers that cannot read AVIF
    try {
      const image = await createImageBitmap(await get(`real/${file}`), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
      renderer.initTexture(material.userData.show(image, phone ? 4 : 8));
      if (material === materials.front) front = true;
      if (ready) onPhoto();
      return true;
    } catch (error) { if (other) return showPhoto(other, material); console.warn(error); return false; }
  }

  /* ---------- traffic ---------- */
  const paths = LOOPS.map(smoothed);
  const matrix = new Matrix4();
  let clock = 0, walker = null, lens = null; // where you are, and the camera: [u, v, height]
  const drivers = []; // how far each vehicle has moved over, how fast it does, on which side it passes you, and if it is left out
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
    ground?.setLife(next);
    for (const m of meshes) if (m.userData.steps) crowded(m);
    for (const m of moving) { m.count = Math.round(m.userData.full * next.traffic); m.userData.triangles = m.geometry.index.count / 3 * m.count; }
    if (ready || moving.length) placeTraffic(0);
  }
  // How far a vehicle should move over to pass you and the camera behind you, on one side of both. Two rows abreast keep apart.
  function dodge(d, lane, u, v, fu, fv) {
    if (!walker) { d.side = 0; return 0; }
    const ahead = [], across = [];
    for (const [pu, pv] of [walker, lens]) { ahead.push((pu - u) * fu + (pv - v) * fv); across.push((pv - v) * fu - (pu - u) * fv); }
    const gap = ahead[0] * ahead[1] < 0 ? 0 : Math.min(...ahead.map(Math.abs)), near = within((19 - gap) / 14, 0, 1);
    if (!near) { d.side = 0; return 0; }
    const lo = Math.min(...across), hi = Math.max(...across), c = middleOf(u, v), m = c ? (c[1] - v) * fu - (c[0] - u) * fv : 0, most = c ? 2.9 : 2.6;
    const left = within(Math.min(0, lo - (lane === 0 ? 4 : 2.3)), m - most, m + most), right = within(Math.max(0, hi + (lane === 1 ? 4 : 2.3)), m - most, m + most), free = [lo - left, right - hi];
    const now = d.side < 0 ? 0 : 1;
    if (!d.side || (free[now] < 1.3 && free[1 - now] > free[now] + 0.3 && gap > 5)) d.side = Math.min(...free) > 1.5 ? (-left < right ? -1 : 1) : free[0] > free[1] ? -1 : 1;
    return (d.side < 0 ? left : right) * near * near * (3 - 2 * near);
  }
  // Is it at the camera, across the line from there to you, or did you step right into it? Then it is not drawn.
  function atLens(shape, u, v, hu, hv, room) {
    if (!shape.boundingBox) shape.computeBoundingBox();
    const { min, max } = shape.boundingBox, l = Math.hypot(hu, hv);
    if (lens[2] > max.y + room || Math.abs(lens[0] - u) + Math.abs(lens[1] - v) > 14) return false;
    for (const t of walker ? [0, 0.3, 0.6, 1] : [0]) {
      const du = lens[0] + ((walker?.[0] ?? 0) - lens[0]) * t - u, dv = lens[1] + ((walker?.[1] ?? 0) - lens[1]) * t - v, x = (du * hu + dv * hv) / l, z = Math.abs(du * hv - dv * hu) / l; // they point along x
      if (Math.hypot(Math.max(min.x - x, x - max.x, 0), Math.max(z - max.z, 0)) < (t ? room / 3 : room)) return true;
    }
    return false;
  }
  function placeTraffic(seconds) {
    clock += seconds;
    let n = 0;
    const total = moving.reduce((t, m) => t + m.count, 0);
    for (const mesh of moving) {
      for (let i = 0; i < mesh.count; i++, n++) {
        const lane = n % 3, { smooth, at, way, length } = paths[lane], slot = Math.floor(n / 3) / Math.ceil(total / 3);
        const s = (slot * length + (n * 37 % 11) * 0.5 + clock * SPEED[lane]) % length;
        let k = Math.min(smooth.length - 1, Math.floor(s / length * smooth.length));
        while (k > 0 && at[k] > s) k--;
        while (k < smooth.length - 1 && at[k + 1] < s) k++;
        const a = smooth[k], b = smooth[(k + 1) % smooth.length], t = (s - at[k]) / (at[k + 1] - at[k] || 1), p = way[k], q = way[(k + 1) % way.length], gu = p[0] + (q[0] - p[0]) * t, gv = p[1] + (q[1] - p[1]) * t, l = Math.hypot(gu, gv) || 1, fu = gu / l, fv = gv / l;
        const d = drivers[n] ??= { over: 0, rate: 0, side: 0, out: false };
        let u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t;
        if (seconds) { // a little at a time, so turning the view never makes one jump sideways
          d.rate = within(d.rate + ((dodge(d, lane, u, v, fu, fv) - d.over) * 16 - d.rate * 8) * seconds, -4, 4);
          d.over += d.rate * seconds;
        }
        u -= fv * d.over; v += fu * d.over;
        const hu = fu * SPEED[lane] - fv * d.rate, hv = fv * SPEED[lane] + fu * d.rate;
        d.out = !!lens && atLens(mesh.geometry, u, v, hu, hv, d.out ? 0.9 : 0.4);
        matrix.makeRotationY(Math.atan2(hu, hv)).setPosition(d.out ? 1e4 : v, d.out ? -500 : 0, -u);
        mesh.setMatrixAt(i, matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  const spot = new Vector3(), ball = new Sphere();
  let drawn = null;
  let drawnElse = 0; // while you drive: the road is yours, and what drive/ draws there
  const waiting = autos.map(([u, v, turn], k) => ({ k, matrix: new Matrix4().makeRotationY(-turn).setPosition(v, 0, -u), at: new Vector3(MIDDLE[0] + 0.246 * u + 0.969 * v, 0, -(MIDDLE[1] + 0.969 * u - 0.246 * v)) }));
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
    get vehicles() { return parked ? [...(away ? others : moving), parked] : moving; }, // for the patch under them and their lamps (soft.js)
    get standing() { return standing; }, // what is parked for good, in the street's own axes
    get timing() { return timing; },
    drive(seconds, at, eye) { walker = at && local(at.x, at.z); lens = [...local(eye.x, eye.z), eye.y]; if (ready) placeTraffic(seconds); },
    // On foot at another place the roofs between hide the traffic
    near: (camera) => group.position.distanceTo(camera.position) < (camera.position.y < 12 ? 270 : phone ? 300 : 700),
    // Detail by distance. Returns the triangles in view, so the rest of the city can take less.
    detail(camera, frustum, trim) {
      if (!ready) return 0;
      let seen = 0;
      for (const m of meshes) {
        const { name, layer, middle, row } = m.userData, far = middle.distanceTo(camera.position), rough = far > (phone ? 420 : 700) * trim;
        m.visible = /hoto/.test(layer) ? (name !== 'hawa' || front) && (layer === 'photo' ? !rough || name !== 'hawa' : rough) : layer === 'bikes' ? far < (phone ? 75 : 300) * trim : layer === 'farBikes' ? far >= (phone ? 75 : 300) * trim && far < (phone ? 230 : 380) * trim : layer === 'small' || layer === 'bars' ? far < (phone ? 230 : 380) * trim : layer.startsWith('rough') ? rough : layer === 'holes' ? far < (phone ? 420 : 700) * trim : !rough;
        if (row) { row.look(camera, trim); m.visible = layer === 'bikes' ? row.fine : row.simple && far < 230 * trim; }
        if (m.visible) { ball.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld); if (frustum.intersectsSphere(ball)) seen += m.userData.triangles; }
      }
      const near = this.near(camera), close = waiting.filter((w) => !(away && w.k === PARKED.length) && w.at.distanceTo(camera.position) < (phone ? 130 : 400));
      if (close.map((w) => w.k).join() !== drawn) { // only the parked ones that are near enough to matter
        drawn = close.map((w) => w.k).join();
        close.forEach((w, i) => parked.setMatrixAt(i, w.matrix));
        parked.count = close.length;
        parked.instanceMatrix.needsUpdate = true;
        parked.userData.triangles = parked.geometry.index.count / 3 * close.length;
      }
      for (const m of [...moving, parked]) { m.visible = near && m.count > 0 && (m === parked || !away); if (m.visible) seen += m.userData.triangles; }
      return seen + (away ? drawnElse : 0);
    },
    // For driving: the shapes of the vehicles, with the usual traffic out of the way until back()
    get dressed() { return dressed; }, // the autos look as they will
    lend() {
      away = true; drawn = null;
      const shapes = Object.fromEntries(moving.map((m) => [m.name, { geometry: m.geometry, material: m.material === materials.auto ? materials.auto : materials.solid, fine: m.material === materials.auto }]));
      // list: what is on the road instead, for soft.js: { visible, count, geometry, instanceMatrix: { array }, matrixWorld, userData: { name } }
      return { group, shapes, onRoad(list) { others = list; }, drawn(n) { drawnElse = n; }, back() { away = false; others = []; drawn = null; drawnElse = 0; returned?.(); } };
    },
    // Which pieces cast shadows. Returns their triangles. On phones people and vehicles only have the dark patch below them.
    casters(middle, half) {
      let cost = 0;
      for (const m of meshes) {
        if (m.userData.layer.startsWith('rough')) continue;
        m.castShadow = half < 420 && m.visible && spot.copy(m.userData.middle).distanceTo(middle) < half * 1.42 + m.geometry.boundingSphere.radius && (!/^(small|bikes|farBikes)$/.test(m.userData.layer) || (!phone && half < 200));
        if (m.castShadow) cost += m.userData.triangles;
      }
      if (parked) { parked.castShadow = !phone && half < 200 && parked.visible; if (parked.castShadow) cost += parked.userData.triangles; }
      return cost;
    },
  };
}
