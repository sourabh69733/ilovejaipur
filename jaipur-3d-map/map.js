// The 3D old city. Units are metres: x east, y up, z south, from the map's south-west corner.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Vector3, Matrix4, Box3, Sphere, Raycaster, Vector2, Frustum, Fog,
  HemisphereLight, DirectionalLight, Mesh, InstancedMesh, Group, Points, BufferGeometry, BufferAttribute, PCFShadowMap, MapControls,
} from './vendor/three-0.187.0.min.js';
import { sunAt, sunTimes, clock } from './sun.js';
import { createReadout } from './readout.js';

// Where Hawa Mahal's front stands, and the way it faces.
const PLACE = { x: 2159.4, z: -2100.8 };
const UNIT = 0.2, FINE = 0.05;
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const saveData = !!navigator.connection?.saveData;

// Views: the point looked at, distance, height angle and compass turn in degrees.
const hawa = [PLACE.x, 9, PLACE.z];
const VIEWS = {
  hawa: { target: hawa, distance: 118, tilt: 70, turn: 62 },
  bazaar: { target: [2196, 4, -2205], distance: 64, tilt: 77, turn: 168 },
  city: { target: [1850, 0, -1900], distance: 1750, tilt: 47, turn: 20 },
};

// Steps down when frames are slow: first resolution, then shadows, then small far buildings.
const LEVELS = [
  { res: 2, shadows: true, reach: 1 }, { res: 1.5, shadows: true, reach: 1 }, { res: 1.25, shadows: true, reach: 1 }, { res: 1, shadows: true, reach: 1 },
  { res: 1, shadows: false, reach: 1 }, { res: 0.85, shadows: false, reach: 0.7 }, { res: 0.7, shadows: false, reach: 0.45 },
];

let app;
export async function openMap(options) {
  app ??= await create(options);
  app.show(options);
  return app;
}

async function create({ tapped, watch, params }) {
  // ?look=old opens the first, illustrated version. It is also the fallback where a worker cannot paint.
  const real = params.get('look') !== 'old' && typeof OffscreenCanvas !== 'undefined' && 'transferToImageBitmap' in OffscreenCanvas.prototype;
  const [{ buildingMaterial, streetMaterial, monumentMaterial, lampMaterial, makeGround, makeSky, lightAt, shared, setup }, builder] =
    await Promise.all(real ? [import('./real/look.js'), import('./real/stretch.js')] : [import('./look.js'), import('./hawa.js')]);
  const canvas = $('#view');
  const phone = matchMedia('(pointer: coarse)').matches || innerWidth < 820;
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.info.autoReset = false;
  setup?.(renderer);
  renderer.debug.checkShaderErrors = params.has('debug'); // asking for the error log makes the page wait for the compiler

  const scene = new Scene();
  const fog = scene.fog = new Fog('#ffffff', 300, 1200);
  const camera = new PerspectiveCamera(45, 1, 2, 9000);
  const sky = makeSky(), ground = makeGround();
  const hemi = new HemisphereLight(), sun = new DirectionalLight();
  const stretch = real ? builder.createStretch({ renderer, phone, onReady: stretchReady, onPhoto: () => { shadowStale = true; invalidate(); }, onError: (e) => { console.error(e); trouble('Part of the map could not be built. Please reload the page.'); } }) : null;
  if (stretch) scene.add(stretch.group);
  const sunDir = new Vector3(0, 1, 0);
  sky.material.uniforms.sun.value = sunDir;
  sun.shadow.mapSize.setScalar(phone ? 1024 : 2048);
  const streets = new Group(), city = new Group(), lamps = new Group();
  scene.add(sky, ground, streets, city, lamps, hemi, sun, sun.target);
  const materials = { building: buildingMaterial(), street: streetMaterial(), monument: monumentMaterial(), lamp: lampMaterial() };

  // Shaders are compiled in the background, so the first picture does not freeze the page.
  const warmUp = () => {
    const shape = (names) => { const g = new BufferGeometry(); for (const n of names) g.setAttribute(n, new BufferAttribute(new Float32Array(n === 'position' || n === 'normal' || n === 'color' ? 9 : 12), n === 'position' || n === 'normal' || n === 'color' ? 3 : 4)); return g; };
    const warm = new Group();
    warm.add(new Mesh(shape(['position', 'normal', 'tint', 'wall']), materials.building), new Mesh(shape(['position', 'tint']), materials.street),
      new Mesh(shape(['position', 'normal', real ? 'pic' : 'color', 'tint']), materials.monument), new Points(shape(['position']), materials.lamp));
    if (stretch) for (const k of ['solid', 'holes', 'flat', 'photo', 'front']) warm.add(new Mesh(shape(['position', 'normal', 'pic', 'tint']), stretch.materials[k]));
    if (stretch) warm.add(new InstancedMesh(shape(['position', 'normal', 'pic', 'tint']), stretch.materials.auto, 1));
    for (const m of warm.children) { m.frustumCulled = false; m.castShadow = m.receiveShadow = !m.isPoints; }
    return warm;
  };
  function stretchReady(bulbs, at) {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(bulbs, 3));
    const points = new Points(g, materials.lamp);
    points.matrixAutoUpdate = false;
    points.matrix.copy(at);
    lamps.add(points);
    totals.memory += stretch.memory.bytes;
    shadowStale = true;
    invalidate();
  }
  const getIndex = fetch('tiles/index.json').then((r) => { if (!r.ok) throw new Error('No tile list'); return r.json(); });
  const index = await getIndex;
  const [WIDTH, HEIGHT] = index.size, TILE = index.tile, ROUND = TILE * 0.75; // ROUND: from a tile's middle to past its corner

  /* ---------- controls ---------- */
  const controls = new MapControls(camera, canvas);
  Object.assign(controls, { enableDamping: !reduced.matches, dampingFactor: 0.09, minDistance: real ? 9 : 45, maxDistance: 2300, zoomToCursor: !phone, screenSpacePanning: false, rotateSpeed: 0.7 });

  const place = ({ target, distance, tilt, turn }) => {
    const t = tilt * Math.PI / 180, a = turn * Math.PI / 180;
    controls.target.set(...target);
    camera.position.set(target[0] + distance * Math.sin(t) * Math.sin(a), target[1] + distance * Math.cos(t), target[2] + distance * Math.sin(t) * Math.cos(a));
  };
  const look = () => {
    const d = camera.position.clone().sub(controls.target), distance = d.length();
    return { target: controls.target.toArray(), distance, tilt: Math.acos(d.y / distance) * 180 / Math.PI, turn: Math.atan2(d.x, d.z) * 180 / Math.PI };
  };
  const keepInside = () => {
    const t = controls.target, x = clamp(t.x, 60, WIDTH - 60) - t.x, z = clamp(t.z, 60 - HEIGHT, -60) - t.z;
    if (x || z) { t.x += x; t.z += z; camera.position.x += x; camera.position.z += z; }
    // Stay above the rooftops: at least 14 m up, but down to eye level over the open road of the detailed stretch.
    const lowest = real ? clamp(1.7 + builder.offStreet(camera.position.x, camera.position.z) * 1.3, 1.7, 17) : 14;
    controls.maxPolarAngle = Math.min(real ? 1.62 : 1.43, Math.acos(clamp((lowest - t.y) / camera.position.distanceTo(t), -0.05, 1)));
  };

  let flight = null;
  const fly = (to) => {
    const from = look();
    if (reduced.matches) { place(to); keepInside(); controls.update(); stream(); invalidate(); return; }
    const turn = ((to.turn - from.turn + 540) % 360) - 180;
    const far = Math.hypot(to.target[0] - from.target[0], to.target[2] - from.target[2]);
    flight = { from, to, turn, start: 0, time: clamp(900 + far * 0.8, 900, 2600), hump: clamp(far * 0.35 - Math.abs(to.distance - from.distance) * 0.3, 0, 500) };
    invalidate();
  };
  const flyStep = (now) => {
    flight.start ||= now;
    const t = clamp((now - flight.start) / flight.time, 0, 1), e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
    const { from, to } = flight, mix = (a, b) => a + (b - a) * e;
    place({ target: from.target.map((v, i) => mix(v, to.target[i])), distance: from.distance * (to.distance / from.distance) ** e + flight.hump * Math.sin(Math.PI * e), tilt: mix(from.tilt, to.tilt), turn: from.turn + flight.turn * e });
    if (t === 1) flight = null;
  };

  const held = new Set();
  const nudge = (dt) => {
    const view = look(), a = view.turn * Math.PI / 180, go = view.distance * 0.9 * dt;
    const has = (k) => held.has(k);
    const side = has('ArrowRight') - has('ArrowLeft'), ahead = has('ArrowUp') - has('ArrowDown');
    if (has('Shift')) {
      view.turn += side * 70 * dt; view.tilt = clamp(view.tilt - ahead * 45 * dt, 2, real ? 92 : 81);
    } else {
      view.target[0] += (Math.cos(a) * side - Math.sin(a) * ahead) * go;
      view.target[2] += (-Math.sin(a) * side - Math.cos(a) * ahead) * go;
    }
    view.distance = clamp(view.distance * Math.exp((has('-') - has('+')) * 1.6 * dt), controls.minDistance, controls.maxDistance);
    place(view);
  };
  canvas.addEventListener('keydown', (e) => {
    const key = e.key === '=' ? '+' : e.key === '_' ? '-' : e.key;
    if (key === 'Escape') { $('#close').focus(); return; }
    if (key === 'Shift') { held.add(key); return; }
    if (!/^(Arrow|[+-]$)/.test(key) || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    flight = null;
    held.add(key);
    invalidate();
  });
  canvas.addEventListener('keyup', (e) => { held.delete(e.key === '=' ? '+' : e.key === '_' ? '-' : e.key); });
  canvas.addEventListener('blur', () => held.clear());
  controls.addEventListener('start', () => { flight = null; invalidate(); });
  controls.addEventListener('change', () => invalidate());

  /* ---------- tiles ---------- */
  const tiles = new Map(index.tiles.map(([x, y, , bytes]) => [`${x}_${y}`, {
    x, y, bytes, state: 'none', tries: 0,
    middle: new Vector3((x + 0.5) * TILE, 5, -(y + 0.5) * TILE), ball: new Sphere(new Vector3((x + 0.5) * TILE, 5, -(y + 0.5) * TILE), ROUND),
  }]));
  const worker = new Worker(new URL('./tile-worker.js', import.meta.url));
  const arrived = [], totals = { loaded: 0, count: tiles.size, bytes: 0, memory: 0, slowestTile: 0 };
  let inFlight = 0, firstView = 0;
  const frustum = new Frustum(), matrix = new Matrix4(), lead = new Vector3(), lastTarget = new Vector3(), pointed = new Vector3();
  let hasPointed = false, reachNow = 1000;

  worker.onmessage = ({ data: { id, tile, error } }) => {
    inFlight--;
    const t = tiles.get(id);
    if (error) {
      t.state = ++t.tries < 3 ? 'none' : 'failed';
      if (t.state === 'failed') console.warn('Tile left out:', error);
    } else arrived.push([t, tile]);
    stream();
    invalidate();
  };
  worker.onerror = (e) => { console.error(e.message); trouble('The map data could not be read. Please reload the page.'); };

  // Ask for the tiles that can be seen, nearest the point of interest first. The pointer and the direction of travel count a little.
  function stream() {
    const distance = camera.position.distanceTo(controls.target);
    reachNow = clamp(distance * 2 + 750, 900, 4600);
    matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(matrix);
    const focus = lead.copy(controls.target);
    if (!saveData) focus.addScaledVector(travel, 0.6);
    const wanted = [];
    for (const [id, t] of tiles) {
      if (t.state !== 'none') continue;
      const d = t.middle.distanceTo(focus), seen = frustum.intersectsSphere(t.ball);
      if (t.middle.distanceTo(camera.position) > reachNow + ROUND) continue;
      if (!seen && (saveData || d > TILE * 1.2)) continue;
      const near = hasPointed && !phone ? Math.min(d, t.middle.distanceTo(pointed) + 150) : d;
      wanted.push([near + (seen ? 0 : 600), id, t]);
    }
    wanted.sort((a, b) => a[0] - b[0]);
    for (const [, id, t] of wanted.slice(0, Math.max(0, 6 - inFlight))) {
      t.state = 'loading';
      inFlight++;
      worker.postMessage({ id, url: new URL(`tiles/${id}.bin.gz`, import.meta.url).href, tx: t.x, ty: t.y, size: TILE, cell: index.cell, real });
    }
  }

  const geometry = (parts, scale) => {
    const g = new BufferGeometry();
    let size = 0;
    for (const [name, array] of Object.entries(parts)) {
      size += array.byteLength;
      if (name === 'index') g.setIndex(new BufferAttribute(array, 1));
      else g.setAttribute(name, new BufferAttribute(array, scale ? 4 : 3, name === 'normal' || name === 'tint'));
    }
    totals.memory += size;
    return g;
  };
  function addTile([t, data]) {
    const at = [t.x * TILE, 0, -t.y * TILE];
    const add = (group, object, scale, ball) => {
      object.position.set(...at);
      object.scale.setScalar(scale);
      object.matrixAutoUpdate = false;
      object.updateMatrix();
      object.geometry.boundingSphere = ball;
      group.add(object);
      return object;
    };
    const ball = (scale) => new Sphere(new Vector3(TILE / 2, data.highest / 2, -TILE / 2).divideScalar(scale), (ROUND + 20) / scale);
    if (data.count) {
      t.mesh = add(city, new Mesh(geometry(data.buildings, UNIT), materials.building), UNIT, ball(UNIT));
      t.mesh.castShadow = t.mesh.receiveShadow = true;
      t.ends = data.ends;
      t.ball.center.y = t.middle.y;
    }
    if (data.streets.index.length) {
      const m = add(streets, new Mesh(geometry(data.streets, FINE), materials.street), FINE, ball(FINE));
      m.receiveShadow = true;
      m.renderOrder = -3;
    }
    if (data.lamps.position.length) add(lamps, new Points(geometry(data.lamps, 0), materials.lamp), 1, ball(1));
    t.state = 'ready';
    totals.loaded++; totals.bytes += data.bytes; totals.slowestTile = Math.max(totals.slowestTile, data.ms);
    if (t.middle.distanceTo(controls.target) < shadowHalf + ROUND) shadowStale = true;
  }

  // Less detail far away: only the first, larger buildings of each tile are drawn.
  // If the view would still draw too many triangles, the farthest tiles give up detail first.
  const BUDGET = phone ? { view: 100e3, shadow: 60e3 } : { view: 450e3, shadow: 350e3 };
  function setDetail() {
    const reach = LEVELS[level].reach * (phone ? 1 : 1.7), seen = [];
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    stretchCost = stretch ? stretch.detail(camera, frustum, LEVELS[level].reach) : 0;
    const budget = Math.max(BUDGET.view * 0.4, BUDGET.view - stretchCost);
    let total = 0;
    for (const t of tiles.values()) {
      if (!t.mesh) continue;
      const d = t.middle.distanceTo(camera.position) - TILE / 2;
      t.far = d;
      t.detail = real && d < 60 * reach ? 4 : d < (real ? 620 : 900) * reach ? 3 : d < 1700 * reach ? 2 : d < 2600 * reach ? 1 : 0;
      t.mesh.visible = d < fog.far;
      if (t.mesh.visible && frustum.intersectsSphere(t.ball)) { seen.push(t); total += t.ends[t.detail] / 3; }
    }
    seen.sort((a, b) => b.far - a.far);
    for (let pass = 0; pass < 4 && total > budget; pass++) for (const t of seen) {
      if (total <= budget) break;
      if (t.detail) { total -= (t.ends[t.detail] - t.ends[t.detail - 1]) / 3; t.detail--; }
    }
    for (const t of tiles.values()) if (t.mesh) t.mesh.geometry.setDrawRange(0, t.ends[t.detail]);
  }
  // Tiles nearest the middle of the view cast shadows, until the shadow budget is spent.
  function setCasters() {
    let left = BUDGET.shadow;
    if (stretch?.ready) left = Math.max(left * 0.25, left - stretch.casters(shadowMiddle, shadowHalf));
    const near = [...tiles.values()].filter((t) => t.mesh).sort((a, b) => a.middle.distanceTo(shadowMiddle) - b.middle.distanceTo(shadowMiddle));
    for (const t of near) {
      const inside = t.middle.distanceTo(shadowMiddle) < shadowHalf * 1.42 + ROUND, cost = t.mesh.visible ? t.ends[t.detail] / 3 : 0;
      t.mesh.castShadow = inside && cost <= left;
      if (t.mesh.castShadow) left -= cost;
    }
  }

  /* ---------- Hawa Mahal ---------- */
  let stretchCost = 0, drives = !reduced.matches, drove = 0; // traffic stands still for people who ask for less motion
  const monument = new Group();
  monument.position.set(PLACE.x, 0, PLACE.z);
  monument.rotation.y = Math.atan2(0.969, 0.246);
  const addModel = (fine) => {
    const m = new Mesh(builder.hawaMahal(fine), materials.monument);
    m.castShadow = m.receiveShadow = true;
    for (const a of [...Object.values(m.geometry.attributes), m.geometry.index]) totals.memory += a.array.byteLength;
    monument.add(m);
    return m;
  };
  const rough = real ? null : addModel(false);
  let fineModel = null, pointing = false;
  scene.add(monument);
  monument.updateMatrixWorld(true);
  const monumentBox = real ? new Box3(new Vector3(PLACE.x - 10, 0, PLACE.z - 22), new Vector3(PLACE.x + 8, 27, PLACE.z + 14)) : new Box3().setFromObject(monument);
  function setMonument() {
    if (real) return;
    const near = camera.position.distanceTo(monument.position) < (phone ? 420 : 700);
    if ((near || pointing) && !fineModel) { fineModel = addModel(true); shadowStale = true; }
    if (!fineModel) return;
    const was = fineModel.visible;
    fineModel.visible = near; rough.visible = !near;
    if (was !== near) shadowStale = true;
  }
  const ray = new Raycaster(), mouse = new Vector2();
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || e.buttons) return;
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(mouse.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera);
    const { origin: o, direction: v } = ray.ray;
    hasPointed = v.y < -0.02;
    if (hasPointed) pointed.copy(o).addScaledVector(v, -o.y / v.y);
    const was = pointing;
    pointing = ray.ray.intersectsBox(monumentBox);
    if (pointing && !was) { setMonument(); canvas.title = 'Hawa Mahal'; } else if (!pointing) canvas.title = '';
  });

  /* ---------- time and light ---------- */
  let mode = params.get('time') ?? 'now', night = 0, sunUp = false, drawnSun = null;
  const times = { sunrise: (t) => t.rise + 30 * 6e4, midday: (t) => t.noon, sunset: (t) => t.set - 25 * 6e4, night: (t) => t.midnight + 21 * 36e5 };
  if (!(mode in times)) mode = 'now';
  function setTime(force) {
    const real = Date.now(), today = sunTimes(real), ms = mode === 'now' ? real : times[mode](today), s = sunAt(ms);
    $('#when').textContent = mode !== 'now' ? `Preview: ${mode}, ${clock(ms)} today`
      : `Jaipur now: ${clock(real)}. ${real < today.rise ? `Sunrise at ${clock(today.rise)}.` : real < today.set ? `Sunset at ${clock(today.set)}.` : 'The sun has set.'}`;
    if (!force && drawnSun && Math.abs(s.elevation - drawnSun.elevation) < 0.4 && Math.abs(s.azimuth - drawnSun.azimuth) < 0.6) return;
    if (!force && s.elevation < -13 && drawnSun?.elevation < -13) return; // full night looks the same all night
    drawnSun = s;
    const l = lightAt(s.elevation), up = s.elevation * Math.PI / 180, az = s.azimuth * Math.PI / 180;
    sunDir.set(Math.sin(az) * Math.cos(up), Math.sin(up), -Math.cos(az) * Math.cos(up));
    sky.material.uniforms.top.value.copy(l.top);
    sky.material.uniforms.low.value.copy(l.low);
    sky.material.uniforms.glow.value.copy(l.sunColour);
    fog.color.copy(l.low);
    hemi.color.copy(l.above); hemi.groundColor.copy(l.below); hemi.intensity = l.amount;
    sun.color.copy(l.sunColour); sun.intensity = l.sun;
    sunUp = l.sun > 0;
    night = shared.uNight.value = l.night;
    lamps.visible = night > 0.05;
    shadowStale = true;
    invalidate();
  }

  let shadowStale = true, shadowHalf = 0, shadowAt = 0;
  const shadowMiddle = new Vector3();
  function setShadow(now) {
    const on = LEVELS[level].shadows && sunUp;
    sun.visible = sunUp;
    if (sun.castShadow !== on) { sun.castShadow = on; shadowStale = true; }
    if (!on) return;
    const half = clamp(camera.position.distanceTo(controls.target) * 1.15, 130, 1500);
    const moved = shadowMiddle.distanceTo(controls.target) > shadowHalf * 0.22 || half > shadowHalf * 1.15 || half < shadowHalf * 0.6;
    if (!moved && !shadowStale) return;
    if (!moved && moving && now - shadowAt < 300) return; // new tiles can wait a moment while moving
    shadowAt = now; shadowStale = false; shadowHalf = half;
    shadowMiddle.copy(controls.target);
    setCasters();
    sun.target.position.copy(shadowMiddle);
    sun.position.copy(shadowMiddle).addScaledVector(sunDir, 1800);
    const c = sun.shadow.camera;
    Object.assign(c, { left: -half, right: half, top: half, bottom: -half, near: 1800 - half * 1.3 - 60, far: 1800 + half * 1.3 + 60 });
    c.updateProjectionMatrix();
    sun.shadow.bias = -0.00012;
    sun.shadow.normalBias = half * 2 / sun.shadow.mapSize.x * 0.9;
    renderer.shadowMap.needsUpdate = true;
    readout.shadow();
  }

  /* ---------- drawing, only when something changed ---------- */
  let level = phone ? 1 : 0, raf = 0, dirty = true, moving = false, lastMove = 0, lastTick = 0, lastStream = 0, visible = false, res = 0, slow = 0, quick = 0;
  let script = null; // the test moves the camera through this
  const travel = new Vector3();
  const invalidate = () => { dirty = true; if (!raf && visible && !document.hidden) raf = requestAnimationFrame(tick); };

  function setRes(value) {
    value = Math.min(devicePixelRatio, value);
    if (value === res) return;
    res = value;
    renderer.setPixelRatio(res);
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    shared.uPixel.value = canvas.clientHeight * res;
    dirty = true;
  }
  function resize() {
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.fov = camera.aspect < 0.8 ? 58 : 45;
    camera.updateProjectionMatrix();
    const keep = res || 1;
    res = 0;
    setRes(keep);
    invalidate();
  }
  // Frames are judged only while moving, so waiting on nothing never counts as slow.
  function adapt(gap) {
    if (gap > 26) { slow += gap > 45 ? 2 : 1; quick = 0; } else if (gap < 18.5) { quick++; slow = Math.max(0, slow - 0.5); } else slow = Math.max(0, slow - 0.1);
    if (slow > 10 && level < LEVELS.length - 1) { level++; slow = quick = 0; }
    else if (quick > 400 && level > (phone ? 1 : 0)) { level--; slow = quick = 0; }
  }

  const t0Ready = () => (!stretch || stretch.ready) && totals.loaded * TILE * TILE >= 4e5; // about 0.4 square km in place counts as the first view
  function tick(now) {
    raf = 0;
    const gap = now - lastTick, wasMoving = moving;
    lastTick = now;
    const dt = Math.min(gap, 50) / 1000;
    const keys = [...held].some((k) => k !== 'Shift');
    if (script) script(now); else if (flight) flyStep(now); else if (keys) nudge(dt);
    keepInside();
    const changed = controls.update() || !!script || !!flight || keys;
    if (changed) { moving = true; lastMove = now; } else if (moving && now - lastMove > 160) { moving = false; dirty = true; }
    if (wasMoving && moving) { adapt(gap); readout.gap(gap); }
    if (moving) travel.copy(controls.target).sub(lastTarget).divideScalar(Math.max(dt, 0.008)).clampLength(0, 900); else travel.set(0, 0, 0);
    lastTarget.copy(controls.target);
    for (let k = 0; k < (moving || !firstView ? 1 : 3) && arrived.length; k++) { addTile(arrived.shift()); dirty = true; }
    if (now - lastStream > 120 || !moving) { lastStream = now; camera.updateMatrixWorld(); stream(); }

    // Traffic runs while the view moves and for 8 s after, slows to a stop, and then nothing is drawn again.
    const coasting = real && drives && stretch.ready && stretch.near(camera) && firstView && (script || controls.enabled) ? clamp((lastMove + 9500 - now) / 1500, 0, 1) : 0;
    const roll = coasting > 0 && (changed || now - drove > 30);
    if (roll) { stretch.drive(Math.min(now - drove, 60) / 1000 * coasting); drove = now; } else if (!coasting && drove) { drove = 0; dirty = true; }

    if (dirty || changed || roll) {
      dirty = false;
      setRes(moving || coasting ? LEVELS[level].res : Math.min(2, devicePixelRatio));
      dirty = false;
      const distance = camera.position.distanceTo(controls.target);
      camera.near = clamp(distance * 0.04, real ? 0.5 : 2, 40);
      camera.updateProjectionMatrix();
      fog.near = distance * (real ? 1.25 : 0.9) + 120; fog.far = reachNow;
      sky.position.copy(camera.position);
      ground.position.set(camera.position.x, 0, camera.position.z);
      setMonument(); setDetail(); setShadow(now);
      renderer.info.reset();
      const before = performance.now();
      renderer.render(scene, camera);
      readout.frame(performance.now() - before, renderer.info.render, renderer.shadowMap.needsUpdate);
      if (!firstView && t0Ready()) { firstView = performance.now() - tapped; lastMove = now; readout.first(firstView); stretch?.loadPhotos(); }
    }
    readout.state({ level, res, shadows: sun.castShadow, moving, totals, inFlight });
    if (moving || coasting || arrived.length || dirty || script || flight) raf ||= requestAnimationFrame(tick);
    else { if (firstView && !inFlight && watch.end === Infinity) watch.end = performance.now(); readout.rest(); }
  }

  /* ---------- buttons ---------- */
  function trouble(text) { const t = $('#trouble'); t.textContent = text; t.hidden = false; }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); visible = false; trouble('The 3D view stopped. Please reload the page to open it again.'); });
  const goTo = { ...VIEWS, ...(real ? builder.VIEWS : {}) };
  for (const b of document.querySelectorAll('[data-view]')) b.addEventListener('click', () => fly(goTo[b.dataset.view]));
  if (real) {
    const b = $('#traffic'), show = () => b.setAttribute('aria-pressed', String(drives));
    $('#life').hidden = false;
    show();
    b.addEventListener('click', () => { drives = !drives; lastMove = performance.now(); show(); invalidate(); });
  }
  for (const b of document.querySelectorAll('[data-time]')) {
    b.addEventListener('click', () => { mode = b.dataset.time; markTime(); setTime(true); });
  }
  const markTime = () => { for (const b of document.querySelectorAll('[data-time]')) b.setAttribute('aria-pressed', String(b.dataset.time === mode)); };
  for (const b of document.querySelectorAll('[data-do]')) {
    b.addEventListener('click', () => {
      const v = look(), what = b.dataset.do;
      if (what === 'in' || what === 'out') v.distance = clamp(v.distance * (what === 'in' ? 0.6 : 1.65), controls.minDistance, controls.maxDistance);
      else v.turn += what === 'left' ? -45 : 45;
      fly(v);
    });
  }
  new ResizeObserver(() => { if (visible) resize(); }).observe(canvas);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { setTime(); invalidate(); } });

  const readout = createReadout({ renderer, totals, watch });
  const api = {
    place, look, fly, VIEWS: goTo, invalidate, setTime: (m) => { mode = m; markTime(); setTime(true); },
    script: (f) => { script = f; flight = null; invalidate(); }, settled: () => !raf && !inFlight && !arrived.length,
    mode: () => mode, lock: (on) => { controls.enabled = !on; held.clear(); lastMove = performance.now(); invalidate(); }, resetQuality: () => { level = phone ? 1 : 0; slow = quick = 0; },
    info: () => ({ look: real ? 'real' : 'old', phone, level, res, pixels: [canvas.width, canvas.height], totals }), readout,
  };
  let onClose = () => {}, timer = 0;
  $('#close').addEventListener('click', () => { visible = false; clearInterval(timer); cancelAnimationFrame(raf); raf = 0; held.clear(); onClose(); });
  $('#bench').addEventListener('click', async (e) => {
    const button = e.currentTarget;
    button.disabled = true;
    try { const { runTest } = await import('./test-run.js'); await runTest(api); } finally { button.disabled = false; }
  });
  if (params.has('debug')) window.jaipur = api;

  // Day with shadows, day without and night each need their own shaders. The one needed now is made first, the others
  // once the map is up, so changing the time or dropping a quality step does not freeze the page either.
  const warm = warmUp();
  const prepare = (lit, shadows) => {
    const was = [sun.visible, sun.castShadow];
    [sun.visible, sun.castShadow] = [lit, shadows];
    scene.add(warm);
    const ready = renderer.compileAsync(scene, camera);
    scene.remove(warm);
    [sun.visible, sun.castShadow] = was;
    return ready;
  };
  const looks = [[true, true], [true, false], [false, false]];
  setTime(true);
  sun.visible = sunUp;
  sun.castShadow = sunUp && LEVELS[level].shadows;
  const first = looks.findIndex(([lit, shadows]) => lit === sun.visible && shadows === sun.castShadow);
  const breathe = () => new Promise((done) => setTimeout(done)); // lets the page react between the larger jobs
  await breathe();
  await prepare(...looks.splice(first, 1)[0]);
  await breathe();
  place(goTo[params.get('view')] ?? goTo.hawa);
  setMonument();
  await breathe();
  (async () => {
    while (!firstView) await new Promise((done) => setTimeout(done, 200));
    for (const look of looks) await prepare(...look);
    for (const m of warm.children) m.geometry.dispose();
  })();

  markTime();
  return Object.assign(api, {
    show(options) {
      onClose = options.onClose;
      visible = true;
      resize();
      keepInside();
      setTime(true);
      clearInterval(timer);
      timer = setInterval(() => { if (!document.hidden) setTime(); }, 30000);
      invalidate();
    },
  });
}
