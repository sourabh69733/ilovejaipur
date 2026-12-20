// The detailed stretch on the main thread: puts the worker's shapes on screen, picks their detail, and runs the traffic.
import { Group, Mesh, InstancedMesh, BufferGeometry, BufferAttribute, Matrix4, Vector3, Sphere } from '../vendor/three-0.187.0.min.js';
import { setPictures, stretchMaterial, monumentMaterial, pavedMaterial, photoMaterial } from './look.js';

const MIDDLE = [2158, 2004], TURN = -Math.atan2(0.246, 0.969);
const local = (x, z) => { const e = x - MIDDLE[0], n = -z - MIDDLE[1]; return [e * 0.246 + n * 0.969, e * 0.969 - n * 0.246]; };

const at = (u, v, y, distance, tilt, turn) => ({ target: [MIDDLE[0] + 0.246 * u + 0.969 * v, y, -(MIDDLE[1] + 0.969 * u - 0.246 * v)], distance, tilt, turn });
export const VIEWS = { hawa: at(97, -19, 11, 62, 82, 24), bazaar: innerWidth < innerHeight ? at(150, 9, 5, 42, 87, -38) : at(112, -6.5, 4, 46, 87.5, -14) };

// Metres from a point to the open road space, 0 inside it. Lets the camera come down to street level there and nowhere else.
export function offStreet(x, z) {
  const [u, v] = local(x, z), out = (u0, u1, v0, v1) => Math.hypot(Math.max(u0 - u, 0, u - u1), Math.max(v0 - v, 0, v - v1));
  return Math.min(out(-135, 240, -11, 8.5), out(-16, 15, -145, 145), out(-46, 46, -50, 42));
}

// Closed loops of [u, v], traffic keeping left and going round Badi Chaupar clockwise.
const LOOPS = [
  [[-138, -8.2], [-40, -8], [-27, -15], [-12, -25], [8, -27], [26, -15], [40, -8], [242, -8.2], [246, -2], [242, 4.4], [40, 5.6], [26, 14], [10, 25.5], [-12, 25], [-27, 14], [-40, 5.4], [-138, 5], [-141, -2]],
  [[-138, -5], [-40, -4.9], [-24, -12], [-9, -22.5], [8, -23.5], [23, -12], [40, -5], [242, -5.2], [248, -2], [242, 1.2], [40, 2.4], [23, 11], [9, 22.5], [-11, 22], [-23, 11], [-40, 2.2], [-138, 2.2], [-144, -2]],
  [[-0.5, -148], [3.6, -42], [13, -27], [25, -14], [28, 0], [23, 16], [12, 27], [6.2, 42], [7, 148], [1, 151], [-5, 148], [-5.8, 42], [-13, 26], [-25, 13], [-28, 0], [-24, -15], [-14, -26], [-7.6, -42], [-11.6, -148], [-6, -151]],
];
const SPEED = [6.2, 5, 5.4];
// Auto-rickshaws waiting at the kerb: [u, v, turn]
const PARKED = [[66, -13.2, 1.57], [71, -13.3, 1.5], [44, -19, 0.4], [47, -16, 0.5], [-42, 22, 2.4], [-40, 26, 2.2], [26, 40, 3.2], [30, 41, 3], [-30, -42, 0], [-33, -39, 0.2], [121, 10, 1.6], [180, -13.4, 1.6]];

export function createStretch({ renderer, phone, onReady, onPhoto, onError }) {
  const group = new Group();
  group.position.set(MIDDLE[0], 0, -MIDDLE[1]);
  group.rotation.y = TURN;
  const materials = { solid: stretchMaterial(), holes: stretchMaterial(true), hawa: monumentMaterial(), flat: pavedMaterial(), photo: photoMaterial(), front: photoMaterial(true), auto: photoMaterial() };
  const meshes = [], moving = [], memory = { bytes: 0 };
  let ready = false, timing = null, front = false, parked = null, riding = null;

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
      const { name, layer } = part, holes = /oles/.test(layer), photo = /hoto/.test(layer), mesh = new Mesh(shape(part), photo ? materials[name === 'hawa' ? 'front' : 'photo'] : name === 'hawa' && !holes ? materials.hawa : holes ? materials.holes : materials.solid);
      mesh.receiveShadow = true;
      mesh.castShadow = !/^rough/.test(layer);
      mesh.userData = { name, layer, triangles: part.index.length / 3, middle: null };
      group.add(mesh);
      meshes.push(mesh);
    })];
    queue.push(() => {
      for (const [name, part] of data.moving) {
        const still = name === 'parked', count = { scooter: 10, scooter2: 9, auto: 8, car: 5, car2: 3, rickshaw: 4 }[name], mesh = new InstancedMesh(shape(part), materials.solid, still ? PARKED.length : phone ? Math.ceil(count * 0.7) : count);
        mesh.frustumCulled = false;
        mesh.receiveShadow = true;
        mesh.userData = { triangles: part.index.length / 3 * mesh.count };
        group.add(mesh);
        if (name === 'auto') riding = mesh;
        if (!still) { moving.push(mesh); continue; }
        parked = mesh;
        PARKED.forEach(([u, v, turn], i) => mesh.setMatrixAt(i, new Matrix4().makeRotationY(-turn).setPosition(v, 0, -u)));
      }
      placeTraffic(0);
      group.updateMatrixWorld(true);
      for (const m of meshes) m.userData.middle = m.geometry.boundingSphere.center.clone().applyMatrix4(m.matrixWorld);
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
  const preview = showPhoto('hawa-256', materials.front);
  async function loadPhotos() {
    await preview;
    await showPhoto(`hawa-${phone ? 1024 : 2048}`, materials.front);
    await showPhoto('bazaar', materials.photo);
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
      if (!await showPhoto('../models/auto', materials.auto)) return;
      for (const [mesh, use] of [[riding, index], [parked, index.slice(0, body)]]) { // nobody sits in the parked ones
        mesh.geometry.dispose();
        mesh.geometry = shape({ position, normal, pic, tint, index: use });
        mesh.material = materials.auto;
        mesh.userData.triangles = use.length / 3 * mesh.count;
      }
      onPhoto();
    } catch (error) { console.warn(error); }
  }
  async function showPhoto(file, material) {
    try {
      const r = await fetch(new URL(`./photos/${file}.webp`, import.meta.url));
      if (!r.ok) throw new Error(`${r.status} for ${file}.webp`);
      const image = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
      renderer.initTexture(material.userData.show(image, phone ? 4 : 8));
      if (material === materials.front) front = true;
      if (ready) onPhoto();
      return true;
    } catch (error) { console.warn(error); return false; }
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
  let clock = 0;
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
        const a = smooth[k], b = smooth[(k + 1) % smooth.length], t = (s - at[k]) / (at[k + 1] - at[k] || 1), u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t;
        matrix.makeRotationY(Math.atan2(b[0] - a[0], b[1] - a[1])).setPosition(v, 0, -u);
        mesh.setMatrixAt(i, matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  const spot = new Vector3(), ball = new Sphere();
  return {
    group, memory, materials, loadPhotos,
    get ready() { return ready; },
    get timing() { return timing; },
    drive(seconds) { if (ready) placeTraffic(seconds); },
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
      const near = this.near(camera);
      for (const m of [...moving, parked]) { m.visible = near; if (m.visible) seen += m.userData.triangles; }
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
