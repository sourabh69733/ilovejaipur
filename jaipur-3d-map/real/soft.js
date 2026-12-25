// What makes things stand on the ground: a soft dark patch under everybody and every vehicle, and at night the light of the
// vehicles' lamps on the road before them. All of it is one draw call of small flat squares, which change the brightness of the
// ground already drawn (the picture under them is multiplied, so paving and paint stay to be seen). A second call draws the glow of
// the head and tail lamps. No real lights. It draws nothing by itself: the map calls draw() just before a frame it makes anyway.
import { Group, InstancedMesh, BufferGeometry, BufferAttribute, Points, ShaderMaterial, AdditiveBlending, Vector3 } from '../vendor/three-0.187.0.c1c8ac9e.min.js';
import { WIDE } from '../people/draw.js';

const CUSTOM = 5, ADD = 100, ZERO = 200, ONE = 201, SRC_ALPHA = 204, DST_COLOR = 208; // three's names for these are not in the bundled part
const PERSON = 0, THING = 1, BEAM = 2;
const THIGH = 0.43, SHIN = 0.47;

// Where the lamps of each kind of vehicle are: metres ahead, up and to the side. A cycle rickshaw has none.
const LAMPS = {
  scooter: { head: [[0.52, 1.0, 0]], tail: [[-0.97, 0.66, 0]], power: 0.8 },
  auto: { head: [[1.12, 0.87, 0]], tail: [[-1.2, 0.6, 0.38], [-1.2, 0.6, -0.38]], power: 0.8 },
  car: { head: [[1.96, 0.66, 0.56], [1.96, 0.66, -0.56]], tail: [[-1.98, 0.71, 0.58], [-1.98, 0.71, -0.58]], power: 1 },
};
LAMPS.scooter2 = LAMPS.scooter; LAMPS.car2 = LAMPS.car;

export function createSoft({ shared, phone }) {
  const group = new Group(), REACH = phone ? 150 : 300, NEAR = phone ? 90 : 160; // people and vehicles are followed so far, still things so far
  const most = phone ? 420 : 900, firm = { value: new Vector3() };
  const square = new BufferGeometry();
  square.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1]), 3));
  square.setIndex([0, 1, 2, 0, 2, 3]);

  // One square is sixteen numbers, sent as the "matrix" of its instance:
  //   x, y, z, turn | kind, half its width, half its length, strength | slope x, slope z, foot, foot | blur, ahead, lift, lift
  const patch = new ShaderMaterial({
    uniforms: { uFirm: firm, uNight: shared.uNight }, transparent: true, depthWrite: false,
    // The result is what is there times (colour + alpha): alpha 0 darkens, alpha 1 brightens
    blending: CUSTOM, blendEquation: ADD, blendSrc: DST_COLOR, blendDst: SRC_ALPHA, blendSrcAlpha: ZERO, blendDstAlpha: ONE,
    vertexShader: /* glsl */`
      varying vec2 vAt; varying vec2 vOn; varying vec4 vHow; varying vec4 vFeet; varying float vBlur;
      void main() {
        vec4 at = instanceMatrix[0], more = instanceMatrix[3];
        vHow = instanceMatrix[1]; vFeet = vec4(instanceMatrix[2].zw, more.zw); vBlur = more.x;
        vOn = position.xz; vAt = vOn * (vHow.yz + more.x) + vec2(0., more.y);
        float c = cos(at.w), s = sin(at.w);
        vec2 p = vec2(c * vAt.x + s * vAt.y, -s * vAt.x + c * vAt.y);
        vec4 seen = modelViewMatrix * vec4(at.x + p.x, at.y + .02 + dot(instanceMatrix[2].xy, p), at.z + p.y, 1.);
        gl_Position = projectionMatrix * seen;
        // A hand's width nearer in depth only, and more on stairs, so a step or a kerb does not cut through it
        float pull = .12 + .42 * max(0., length(instanceMatrix[2].xy) - .12);
        vec4 near = projectionMatrix * vec4(seen.xyz * (1. - min(.5, pull / length(seen.xyz))), 1.);
        gl_Position.z = near.z / near.w * gl_Position.w;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uFirm; varying vec2 vAt; varying vec2 vOn; varying vec4 vHow; varying vec4 vFeet; varying float vBlur;
      float fall(float r) { r = 1. - min(r, 1.); return r * r; }
      float sole(float side, float ahead, float lift) { return fall(length((vAt - vec2(side, ahead + .05)) / vec2(.17, .28))) * max(0., 1. - lift * 3.5); }
      void main() {
        if (vHow.x > 1.5) { // light on the road ahead
          float wide = .5 + .26 * vAt.y, k = exp(-vAt.x * vAt.x / (wide * wide)) * smoothstep(.2, 1.7, vAt.y) * exp(-vAt.y * .3) * smoothstep(vHow.z * 2., vHow.z * 1.1, vAt.y);
          gl_FragColor = vec4(vec3(1., .86, .62) * min(1., k * vHow.w), 1.);
          return;
        }
        float dark;
        if (vHow.x > .5) dark = (1. - smoothstep(0., 1., length(max(abs(vAt) - vHow.yz, 0.)) / vBlur)) * uFirm.z;
        else {
          float body = fall(length(vOn)) * uFirm.x;
          dark = 1. - (1. - body) * (1. - uFirm.y * max(sole(.085, vFeet.x, vFeet.z), sole(-.085, vFeet.y, vFeet.w)));
        }
        gl_FragColor = vec4(vec3(1. - dark * vHow.w), 0.);
      }`,
  });
  const patches = new InstancedMesh(square, patch, most), rows = patches.instanceMatrix.array;
  Object.assign(patches, { frustumCulled: false, count: 0, visible: false, renderOrder: 1 });

  // The lamps themselves. aim: which way it shines, and how strongly. A tail lamp's strength is below zero.
  const ROOM = phone ? 150 : 340, spots = new BufferGeometry(), place = new Float32Array(ROOM * 3), aim = new Float32Array(ROOM * 3);
  spots.setAttribute('position', new BufferAttribute(place, 3));
  spots.setAttribute('aim', new BufferAttribute(aim, 3));
  const glow = new ShaderMaterial({
    uniforms: { uNight: shared.uNight, uPixel: shared.uPixel }, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: /* glsl */`
      attribute vec3 aim; uniform float uPixel, uNight; varying vec3 vTone; varying float vCore;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.);
        vec3 to = normalize(cameraPosition - (modelMatrix * vec4(position, 1.)).xyz);
        float power = abs(aim.z), facing = dot(normalize(to.xz + vec2(1e-5)), aim.xy), head = step(0., aim.z);
        float seen = mix(smoothstep(-.05, .5, facing), smoothstep(-.1, .9, facing), head) * uNight;
        p.xyz *= 1. - min(.5, .2 / length(p.xyz)); // out of the bodywork it sits in
        gl_Position = projectionMatrix * p;
        float s = uPixel * mix(.45, .95, head) * (.5 + .5 * power) / -p.z;
        gl_PointSize = clamp(s, 1.6, 90.);
        vTone = mix(vec3(1., .10, .05), vec3(1., .89, .70), head) * seen * power * min(1., s / 1.6);
        vCore = mix(.35, 1., head);
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vTone; varying float vCore;
      void main() {
        float d = length(gl_PointCoord - .5) * 2., halo = max(0., 1. - d);
        gl_FragColor = vec4(vTone * (halo * halo * halo * .5 + (1. - smoothstep(.08, .22, d)) * vCore), 1.);
      }`,
  });
  const lights = new Points(spots, glow);
  Object.assign(lights, { frustumCulled: false, visible: false, renderOrder: 3 });
  group.add(patches, lights);

  /* ---------- the still things: parked two-wheelers and cars, a stall, carts ---------- */
  let parked = [], carts = [], cartsOf = null, cartsAt = -1;
  // list: [x, z, x ahead, z ahead, half length, half width] in the axes of `matrix`
  function setParked(list, matrix) {
    const e = matrix.elements, world = (x, z) => [e[0] * x + e[8] * z, e[2] * x + e[10] * z];
    parked = list.map(([x, z, dx, dz, l, w]) => { const [px, pz] = world(x, z), [ax, az] = world(dx, dz); return { x: px + e[12], y: e[13], z: pz + e[14], turn: Math.atan2(ax, az), l: l - 0.1, w: Math.max(0.06, w - 0.12), blur: 0.5, k: 1 }; });
  }
  function setCarts(street, crowd) { // they come and go with the crowd, so they are read from the walking map
    if (cartsOf === street && cartsAt === crowd) return;
    cartsOf = street; cartsAt = crowd;
    carts = (street?.walk?.things ?? []).filter((t) => t.kind === 'crowd' && t.need > 0 && t.need <= crowd)
      .map((t) => { const [[ax, az], [bx, bz]] = t.ends; return { x: t.at[0], y: street.ground ?? 0, z: t.at[1], turn: Math.atan2(bx - ax, bz - az), l: Math.hypot(bx - ax, bz - az) / 2 + 0.35, w: 0.42, blur: 0.5, k: 0.75 }; });
  }

  /* ---------- lamp light on people ---------- */
  const bulbs = new Map();
  // The lamps of a place, as the points that are drawn for them
  function setLamps(id, points) {
    const a = points.geometry.attributes.position.array, list = [], at = new Vector3();
    for (let k = 0; k < a.length; k += 3) list.push(at.fromArray(a, k).applyMatrix4(points.matrixWorld).toArray());
    bulbs.set(id, list);
  }
  function lightOn(x, y, z) {
    let best = 0;
    for (const list of bulbs.values()) for (const [bx, by, bz] of list) {
      const dx = bx - x, dz = bz - z, d2 = dx * dx + dz * dz, h = by - y;
      if (d2 > 900 || h < 2 || h > 10) continue;
      const k = 1 / (1 + d2 / (h * h));
      if (k * k > best) best = k * k;
    }
    return best;
  }

  let n = 0, lit = 0, cx = 0, cy = 0, cz = 0, ox = 0, oz = 0, fx = 0, fy = 0, fz = 0, edge = 0;
  const inView = (x, y, z, far, room) => { // how strongly it shows at its distance, 0 if it is not in view
    const dx = x - cx, dy = y - cy, dz = z - cz, d = Math.hypot(dx, dy, dz);
    if (d > far || (d > room * 2 && (dx * fx + dy * fy + dz * fz) / d < edge - room / d)) return 0;
    return Math.min(1, (far - d) / (far * 0.35));
  };
  function put(x, y, z, turn, kind, w, l, k, sx, sz, f0, f1, blur, ahead, l0, l1) {
    if (n >= most) return;
    const o = n++ * 16;
    rows[o] = x - ox; rows[o + 1] = y; rows[o + 2] = z - oz; rows[o + 3] = turn;
    rows[o + 4] = kind; rows[o + 5] = w; rows[o + 6] = l; rows[o + 7] = k;
    rows[o + 8] = sx; rows[o + 9] = sz; rows[o + 10] = f0; rows[o + 11] = f1;
    rows[o + 12] = blur; rows[o + 13] = ahead; rows[o + 14] = l0; rows[o + 15] = l1;
  }
  const shine = (x, y, z, dx, dz, power) => {
    if (lit >= ROOM) return;
    place[lit * 3] = x - ox; place[lit * 3 + 1] = y; place[lit * 3 + 2] = z - oz;
    aim[lit * 3] = dx; aim[lit * 3 + 1] = dz; aim[lit++ * 3 + 2] = power;
  };

  function people(folk, street, night, you) {
    const { table, count } = folk, px = folk.group.position.x, pz = folk.group.position.z;
    for (let row = 0; row < count; row++) {
      const o = row * WIDE * 4, x = table[o] + px, y = table[o + 1], z = table[o + 2] + pz;
      const k = inView(x, y, z, REACH, 1.2);
      if (night > 0.02) table[o + 29] = k ? lightOn(x, y, z) : 0;
      if (!k || (!row && !you) || table[o + 30]) continue; // o + 30: sits in a vehicle, which has its own
      // The ground's slope, so the patch lies on ramps and steps
      let sx = 0, sz = 0;
      if (street?.floor && Math.hypot(x - cx, z - cz) < 28) {
        const e = 0.24, h = (dx, dz) => { const v = street.floor(x + dx, z + dz) - y; return Math.abs(v) < 0.5 ? v : 0; };
        sx = (h(e, 0) - h(-e, 0)) / (2 * e); sz = (h(0, e) - h(0, -e)) / (2 * e);
      }
      const sits = table[o + 4] > 1.2, foot = (hip, knee) => THIGH * Math.sin(hip) + SHIN * Math.sin(hip - knee), lift = (hip, knee) => THIGH + SHIN - THIGH * Math.cos(hip) - SHIN * Math.cos(hip - knee);
      if (sits) { put(x, y, z, table[o + 3], PERSON, 0, 0, k, sx, sz, 0.42, 0.42, 0.72, 0.12, 0, 0); continue; }
      const f0 = foot(table[o + 4], table[o + 5]), f1 = foot(table[o + 6], table[o + 7]), l0 = lift(table[o + 4], table[o + 5]), l1 = lift(table[o + 6], table[o + 7]), low = Math.min(l0, l1);
      put(x, y, z, table[o + 3], PERSON, 0, 0, k, sx, sz, f0, f1, 0.6, 0, l0 - low, l1 - low);
    }
  }
  // meshes: the vehicles as the street draws them, many of a kind in each. They point along their own x.
  function vehicles(meshes, night, lamps) {
    for (const mesh of meshes) {
      if (!mesh.visible) continue;
      const g = mesh.geometry, a = mesh.instanceMatrix.array, w = mesh.matrixWorld.elements, kind = LAMPS[mesh.userData.name];
      if (!g.boundingBox) g.computeBoundingBox();
      const { min, max } = g.boundingBox, l = (max.x - min.x) / 2 - 0.25, half = Math.max(0.06, (max.z - min.z) / 2 - 0.25), mid = (max.x + min.x) / 2;
      for (let i = 0; i < mesh.count; i++) {
        const o = i * 16, X = a[o + 12], Y = a[o + 13], Z = a[o + 14];
        if (Y < -100) continue; // left out just now
        const x = w[0] * X + w[8] * Z + w[12], y = w[13] + Y, z = w[2] * X + w[10] * Z + w[14], dx = w[0] * a[o] + w[8] * a[o + 2], dz = w[2] * a[o] + w[10] * a[o + 2], turn = Math.atan2(dx, dz);
        const k = inView(x, y, z, REACH, 3);
        if (k) put(x + dx * mid, y, z + dz * mid, turn, THING, half, l, k, 0, 0, 0, 0, 0.6, 0, 0, 0);
        if (!lamps || !kind || !inView(x, y, z, REACH * 2, 9)) continue;
        for (const [ahead, up, side] of kind.head) shine(x + dx * ahead - dz * side, y + up, z + dz * ahead + dx * side, dx, dz, kind.power);
        for (const [ahead, up, side] of kind.tail) shine(x + dx * ahead - dz * side, y + up, z + dz * ahead + dx * side, -dx, -dz, -0.8);
        const from = kind.head[0][0], far = inView(x + dx * 4, y, z + dz * 4, REACH * 0.6, 5);
        if (far) put(x + dx * from, y, z + dz * from, turn, BEAM, kind.head.length > 1 ? 2.1 : 1.8, 3.4, far * night * kind.power * 1.5, 0, 0, 0, 0, 0, 3.4, 0, 0);
      }
    }
  }

  return {
    group, setParked, setLamps,
    // camera: as the frame will be drawn. night: 0 to 1. low: 1 while the sun is low and streets lie in shade. folk: the people
    // drawn. street: the place's ways. meshes: vehicles. birds: [x, y, z, turn, strength] each.
    // far: lamps further off than any vehicle that is drawn, [x, y, z, dx, dz, power] each. lamps: whether the vehicles' lights are drawn. you: false when you are not to be seen.
    draw({ camera, night, low, folk, street, crowd, meshes = [], birds = [], far = null, lamps = true, you = true }) {
      camera.updateMatrixWorld();
      const m = camera.matrixWorld.elements;
      [cx, cy, cz] = [m[12], m[13], m[14]]; [fx, fy, fz] = [-m[8], -m[9], -m[10]]; [ox, oz] = [Math.round(cx), Math.round(cz)];
      edge = Math.cos(Math.min(1.5, Math.atan(Math.tan(camera.fov * Math.PI / 360) * Math.hypot(1, camera.aspect)) + 0.03));
      n = lit = 0;
      // By day the sun's own shadow does most of it: only the feet are held to the ground
      const dim = Math.max(night, low * 0.55);
      firm.value.set(0.12 + 0.66 * dim, 0.42 + 0.3 * dim, 0.6 + 0.2 * dim);
      if (folk) people(folk, street, night, you);
      vehicles(meshes, night, lamps && night > 0.05);
      if (far && lamps && night > 0.05) for (const [x, y, z, dx, dz, power] of far) if (inView(x, y, z, 1200, 6)) shine(x, y, z, dx, dz, power);
      for (const [x, y, z, turn, k] of birds) put(x, y, z, turn, THING, 0.015, 0.07, k * 0.9, 0, 0, 0, 0, 0.09, 0, 0, 0);
      setCarts(street, crowd);
      for (const list of [parked, carts]) for (const t of list) { const k = inView(t.x, t.y, t.z, NEAR, 2) * t.k; if (k) put(t.x, t.y, t.z, t.turn, THING, t.w, t.l, k, 0, 0, 0, 0, t.blur, 0, 0, 0); }
      group.position.set(ox, 0, oz);
      group.updateMatrixWorld(true);
      patches.count = n; patches.visible = n > 0;
      patches.instanceMatrix.clearUpdateRanges(); patches.instanceMatrix.addUpdateRange(0, n * 16); patches.instanceMatrix.needsUpdate = true;
      lights.visible = lit > 0;
      spots.setDrawRange(0, lit);
      for (const name of ['position', 'aim']) spots.attributes[name].needsUpdate = lit > 0;
    },
    get count() { return [n, lit]; },
  };
}
