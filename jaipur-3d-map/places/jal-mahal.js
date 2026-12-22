// Jal Mahal on the main thread: its finer ground, the palace and its reflection, the promenade, and the walk along it.
import { Group, Mesh, BufferGeometry, BufferAttribute, Points, Box3, Vector3 } from '../vendor/three-0.187.0.min.js';
import { readGround } from '../world.js';
import { createGround, measured } from '../walk.js';

const MIDDLE = [4049.46, 5392.94]; // map metres
const RAD = Math.PI / 180;
const turnTo = (dx, dz) => Math.atan2(-dx, -dz) / RAD; // the compass turn of a view that looks along dx, dz

export function createPlace({ renderer, phone, world, look, lampMaterial, onChange }) {
  const level = world.lakeAt(MIDDLE[0], -MIDDLE[1]) ?? -27.9;
  const group = new Group(), mirror = new Group();
  group.position.set(MIDDLE[0], level, -MIDDLE[1]);
  mirror.position.copy(group.position);
  mirror.scale.y = -1; // the palace upside down under the water, seen through it as its reflection
  const materials = { solid: look.stretchMaterial(), holes: look.stretchMaterial(true), small: look.stretchMaterial(false, true), front: look.photoMaterial(true), flat: look.pavedMaterial() };
  materials.flat.depthWrite = true; // the water must not show through the deck where the lake's bed is left out
  const meshes = [], memory = { bytes: 0, download: 0, gz: 0 }; // gz: the ground file, which the page's own list of files leaves out
  let under = null, walk = null, people = null, crowd = null, life = { crowd: 1 }, disposed = false, timing = 0, picture = null, built = false;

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
  const add = (geometry, material, { shadow = true, reflect = false, order = 0 } = {}) => {
    const m = new Mesh(geometry, material);
    m.castShadow = shadow; m.receiveShadow = true; m.renderOrder = order;
    group.add(m); meshes.push(m);
    if (reflect) { const r = new Mesh(geometry, material); r.userData.mirror = true; mirror.add(r); meshes.push(r); }
    return m;
  };
  function crowded() { // carts need a busy enough hour, as in the old city
    if (!crowd) return;
    const steps = crowd.userData.steps;
    let end = steps[1];
    for (let k = 2; k < steps.length && steps[k] <= life.crowd; k += 2) end = steps[k + 1];
    crowd.geometry.setDrawRange(0, end);
  }

  async function photo() {
    for (const [file, other] of phone ? [['front-1024.avif', 'front-1024.webp']] : [['front-2048.avif', 'front-1024.webp']]) {
      for (const name of [file, other]) {
        try {
          const r = await fetch(new URL(`./jal-mahal/${name}`, import.meta.url));
          if (!r.ok) throw new Error(`${r.status} for ${name}`);
          const blob = await r.blob();
          const image = await createImageBitmap(blob, { colorSpaceConversion: 'none' });
          if (disposed) { image.close(); return; }
          memory.download += blob.size;
          picture = materials.front.userData.show(image, phone ? 4 : 8);
          renderer.initTexture(picture);
          onChange();
          return;
        } catch (error) { console.warn(error); }
      }
    }
  }

  const ready = (async () => {
    const t0 = performance.now();
    const grounded = readGround(new URL('./jal-mahal/ground.bin.gz', import.meta.url));
    const [ground, made] = await Promise.all([
      grounded,
      new Promise((done, fail) => {
        const worker = new Worker(new URL('./jal-mahal-worker.js', import.meta.url));
        worker.onmessage = ({ data }) => { worker.terminate(); if (data.error) fail(new Error(data.error)); else done(data); };
        worker.onerror = (e) => { worker.terminate(); fail(new Error(e.message)); };
        grounded.then((g) => { if (!disposed) worker.postMessage({ trees: shoreTrees(g) }); }, fail);
      }),
    ]);
    if (disposed) return;
    const { parts, flat, bulbs, shore, length, wide, deck, far, map, things } = made;
    memory.gz = ground.bytes;
    flatten(ground, shore, wide, deck);
    memory.bytes += world.setFine(ground);
    add(shape(parts.front), materials.front, { reflect: true });
    add(shape(parts.solid), materials.solid, { reflect: true });
    add(shape(parts.holes), materials.holes, { reflect: true });
    crowd = add(shape(parts.small), materials.small, { shadow: !phone });
    crowd.userData.steps = parts.small.steps;
    crowded();
    const deckMesh = add(shape(flat), materials.flat, { shadow: false, order: -2 });
    deckMesh.userData.flat = true;
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(bulbs, 3));
    const lamps = new Points(g, lampMaterial);
    group.add(lamps);
    add(shape(parts.trunks), materials.solid, { shadow: false });
    add(shape(parts.leaves), materials.holes, { shadow: false });
    under = createGround(map, (x, z) => [x - MIDDLE[0], z + MIDDLE[1]], (x, z) => [x + MIDDLE[0], z - MIDDLE[1]]);
    under.setThings(things);
    under.setLife(life);
    memory.bytes += under.bytes;
    walk = promenade(shore, length, wide, level + deck, far);
    people = { list: made.people.map(([need, x, z, turn]) => [need, MIDDLE[0] + x, z - MIDDLE[1], turn]), y: level + deck, roam: 0.7 };
    group.updateMatrixWorld(true);
    mirror.updateMatrixWorld(true);
    timing = performance.now() - t0;
    built = true;
    photo();
    onChange();
  })();

  // Trees stand on the low ground round the lake, thinly and never in rows. [x, y, z] from the middle of the palace.
  function shoreTrees(g) {
    const list = [];
    for (let j = 1; j < g.ny - 1; j++) for (let i = 1; i < g.nx - 1; i++) {
      const up = g.heights[j * g.nx + i] / 10 - level, h = Math.sin(i * 127.1 + j * 311.7) * 43758.5453, r = h - Math.floor(h), q = (r * 977) % 1;
      const x = g.x0 + (i + r - 0.5) * g.step - MIDDLE[0], z = MIDDLE[1] - (g.y0 + (j + q - 0.5) * g.step);
      if (up < 0.7 || up > 3.6 || r > (phone ? 0.3 : 0.45)) continue;
      if (x < -120 && z > -620 && z < 90) continue; // the promenade and its road
      if (!g.lakes.some(({ box: b }) => x + MIDDLE[0] > b[0] - 60 && x + MIDDLE[0] < b[2] + 60 && MIDDLE[1] - z > b[1] - 60 && MIDDLE[1] - z < b[3] + 60)) continue;
      list.push([x, up - 0.4, z, 6 + q * 5]);
    }
    return list;
  }

  // The ground under the promenade and the road behind it is levelled just below the deck, so it never shows through.
  function flatten(g, shore, wide, deck) {
    const to = Math.round((level + deck - 0.3) * 10);
    for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) {
      const k = j * g.nx + i;
      const x = g.x0 + i * g.step - MIDDLE[0], z = -(g.y0 + j * g.step) + MIDDLE[1];
      for (let n = 0; n < shore.length - 1; n++) {
        const a = shore[n], b = shore[n + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
        const s = (x - a[0]) * t[0] + (z - a[1]) * t[1], d = (x - a[0]) * t[1] - (z - a[1]) * t[0]; // d: inland
        if (s < -20 || s > len + 20 || d < -40 || d > wide + 70) continue;
        // The lake's side goes under the water as far as the middle of the deck. Behind it the land meets the road's far side.
        if (d < 8) g.heights[k] = Math.min(g.heights[k], Math.round((level - 1.5) * 10));
        else g.heights[k] = d < wide + 50 ? to : Math.round((to + g.heights[k]) / 2);
        break;
      }
    }
  }

  /* ---------- walking the promenade ---------- */
  // u: metres along it from the south end, v: metres across, towards the water. You can also cross the road behind it, as far as the low wall.
  function promenade(shore, length, wide, ground, far) {
    const ox = MIDDLE[0], oz = -MIDDLE[1], segs = [];
    let at = 0;
    for (let k = 0; k < shore.length - 1; k++) {
      const a = [shore[k][0] + ox, shore[k][1] + oz], b = [shore[k + 1][0] + ox, shore[k + 1][1] + oz], len = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
      segs.push({ a, t, water: [-t[1], t[0]], len, from: at });
      at += len;
    }
    const half = wide / 2, NEAR = half - 0.8; // by the railing
    const segAt = (u) => segs.find((s) => u <= s.from + s.len) ?? segs.at(-1);
    const local = (x, z) => {
      let best = null;
      for (const s of segs) {
        const px = x - s.a[0], pz = z - s.a[1], along = px * s.t[0] + pz * s.t[1], across = px * s.water[0] + pz * s.water[1] + half, c = Math.min(s.len, Math.max(0, along));
        const off = Math.hypot(along - c, Math.max(0, across - half, half - far - across));
        if (!best || off < best.off - 0.01) best = { u: s.from + along, v: across, off };
      }
      return [best.u, best.v];
    };
    const world = (u, v) => { const s = segAt(u), d = u - s.from; return [s.a[0] + s.t[0] * d + s.water[0] * (v - half), s.a[1] + s.t[1] * d + s.water[1] * (v - half)]; };
    const nearest = (u, v) => { const n = under.nearest(...world(u, v)), [a, b] = local(n.x, n.z); return { u: a, v: b, off: n.off }; };
    const facing = (u, v) => { const [x, z] = world(u, v); return turnTo(MIDDLE[0] - x, -MIDDLE[1] - z); };
    const view = [3730, 5506], [vu, vv] = local(view[0], -view[1]);
    const HOME = { u: vu + 1.5, v: NEAR - 4, turn: facing(vu + 1.5, NEAR - 4), tilt: 91 }; // a few steps back from the railing, so it shows
    const ring = [...segs.map((s) => [s.from, -half]), [length, -half], [length, half], ...segs.map((s) => [s.from, half]).reverse()];
    return {
      eye: ground + 1.7, ground, local, world, nearest, HOME,
      STANDS: { promenade: HOME, north: { u: length - 40, v: NEAR, turn: facing(length - 40, NEAR), tilt: 94 } },
      AREAS: [ring],
      LANDMARK: new Box3(new Vector3(MIDDLE[0] - 40, level - 1, -MIDDLE[1] - 40), new Vector3(MIDDLE[0] + 40, level + 18, -MIDDLE[1] + 40)),
      off: (x, z) => { const [u, v] = local(x, z); return Math.hypot(Math.max(0, -u, u - length), Math.max(0, v - half, half - far - v)); },
      wall: (x, y, z) => under.solid(x, y - ground, z), // for the camera behind you
      floor: (x, z) => level + under.height(x, z), walk: under,
      along(u, v, turn) {
        const s = segAt(u), a = turnTo(s.t[0], s.t[1]), b = turnTo(-s.t[0], -s.t[1]), away = (t) => Math.abs(((t - turn) % 360 + 540) % 360 - 180);
        return away(a) < away(b) ? a : b;
      },
      path(a, b) { const line = under.route(world(...a), world(...b)); return line ? measured(line.map((p) => local(...p))) : null; },
    };
  }

  const spot = new Vector3(MIDDLE[0], level, -MIDDLE[1]);
  return {
    id: 'jal-mahal', group, mirror, ready, memory,
    get walk() { return walk; },
    get people() { return people; },
    get timing() { return timing; },
    get built() { return built; },
    distanceTo: (p) => spot.distanceTo(p),
    setLife(next) { life = next; under?.setLife(next); crowded(); },
    triangles() {
      let t = 0;
      for (const m of meshes) if (m.visible) t += (m.geometry.drawRange.count === Infinity ? m.geometry.index.count : Math.min(m.geometry.index.count, m.geometry.drawRange.count)) / 3;
      return t;
    },
    casters(on) { // how many triangles now cast a shadow
      let t = 0;
      for (const m of meshes) if ((m.castShadow = on && !m.userData.flat && !m.userData.mirror && (m !== crowd || !phone))) t += Math.min(m.geometry.index.count, m.geometry.drawRange.count) / 3;
      return t;
    },
    dispose() {
      disposed = true;
      world.setFine(null);
      group.removeFromParent(); mirror.removeFromParent();
      group.traverse((o) => o.geometry?.dispose());
      for (const m of Object.values(materials)) m.dispose();
      picture?.dispose();
    },
  };
}
