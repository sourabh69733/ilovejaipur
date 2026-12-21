// The 3D old city. Units are metres: x east, y up, z south, from the map's south-west corner.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Vector3, Matrix4, Box3, Sphere, Raycaster, Vector2, Frustum, Fog,
  HemisphereLight, DirectionalLight, Mesh, InstancedMesh, Group, Points, BufferGeometry, BufferAttribute, PCFShadowMap, ShaderMaterial, DoubleSide,
} from './vendor/three-0.187.0.min.js';
import { sunAt, sunTimes, clock, hourAt } from './sun.js';
import { createReadout } from './readout.js';
import { createNav } from './nav.js';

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
    if (stretch) for (const k of ['solid', 'holes', 'small', 'flat', 'photo', 'front']) warm.add(new Mesh(shape(['position', 'normal', 'pic', 'tint']), stretch.materials[k]));
    if (stretch) warm.add(new InstancedMesh(shape(['position', 'normal', 'pic', 'tint']), stretch.materials.auto, 1));
    if (stretch) for (const m of signs.warm) warm.add(new Mesh(shape(['position', 'uv']), m));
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
  const street = real ? builder.STREET : null;
  const monumentBox = new Box3(new Vector3(PLACE.x - 10, 0, PLACE.z - 22), new Vector3(PLACE.x + 8, 27, PLACE.z + 14));
  const nav = createNav({
    camera, canvas, keys: $('#map'), size: index.size, street, landmark: monumentBox, reduced, invalidate: () => invalidate(),
    onMode: (foot) => guide.mode(foot), onWalk: () => guide.did('walk'), onLook: () => guide.did('look'), onMiss: () => guide.miss(), onLeave: () => $('#close').focus(),
  });

  /* ---------- signs: what to do and where you are ---------- */
  // On-screen help follows what the visitor is doing and goes away once they have done it.
  const guide = (() => {
    const box = $('#hint'), done = new Set();
    let foot = false, high = false, touch = phone, until = 0;
    $('#map').addEventListener('pointerdown', (e) => { if ((e.pointerType !== 'mouse') !== touch) { touch = !touch; say(); } }, true);
    const say = () => {
      const text = foot ? (done.has('walk') && done.has('look') ? '' : touch ? 'Tap the road to walk there. Drag to look around.' : 'Click the road to walk there. Drag to look around.')
        : real && high ? `${touch ? 'Tap' : 'Click'} Hawa Mahal or a red street to walk there.`
        : real ? (touch ? 'Tap a street here to walk in it. Drag to move, pinch to zoom.' : 'Click a street here to walk in it. Drag to move, scroll to zoom.')
          : touch ? 'Drag to move, pinch to zoom, twist to turn.' : 'Drag to move, scroll to zoom, right-drag to turn.';
      if (box.textContent !== text) box.textContent = text;
      box.hidden = !text;
    };
    const name = (b, text) => document.querySelector(b).setAttribute('aria-label', text);
    return {
      say,
      mode(on) {
        foot = on;
        clearTimeout(until);
        $('#map').classList.toggle('foot', on);
        $('#walk').textContent = on ? 'See from above' : 'Walk the street';
        name('[data-do=in]', on ? 'Walk forward' : 'Zoom in'); name('[data-do=out]', on ? 'Walk back' : 'Zoom out');
        say();
      },
      high(on) { if (on !== high) { high = on; if (!foot) say(); } },
      did(what) { if (!foot || done.has(what)) return; done.add(what); say(); },
      miss() { box.hidden = false; box.textContent = 'You can walk only the red streets around Hawa Mahal for now.'; clearTimeout(until); until = setTimeout(say, 5000); },
    };
  })();
  guide.say();
  // The walkable streets in red from high up, a pin on Hawa Mahal, a ring on the road where a click leads, and the small overview map
  const signs = (() => {
    const walks = street ? street.AREAS.map((ring) => ring.map(([u, v]) => { const [x, z] = street.world(u, v); return [x, -z]; })) : [], pin = $('#pin'), at = new Vector3();
    const paint = (round) => new ShaderMaterial({
      transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uFade: { value: 1 } },
      vertexShader: 'varying vec2 vAt; void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: round
        ? 'varying vec2 vAt; void main() { float d = length(vAt - .5) * 2., w = fwidth(d); float a = max((1. - smoothstep(1. - w, 1., d)) * smoothstep(.72 - w, .72, d), .28 * (1. - step(.72, d))); gl_FragColor = vec4(1., .96, .91, a * .9); }'
        : 'uniform float uFade; void main() { gl_FragColor = vec4(.78, .20, .27, uFade); }',
    });
    const flat = (points, index) => { const s = new BufferGeometry(); s.setAttribute('position', new BufferAttribute(new Float32Array(points.flatMap(([x, y]) => [x, 0, -y])), 3)); s.setAttribute('uv', new BufferAttribute(new Float32Array(points.flatMap((_, i) => [i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0])), 2)); s.setIndex(index); return s; };
    const ring = new Mesh(flat([[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9]], [0, 1, 2, 0, 2, 3]), paint(true));
    const red = new Group(), colour = paint(false);
    for (const w of walks) { const m = new Mesh(flat(w, w.slice(2).flatMap((_, i) => [0, i + 1, i + 2])), colour); m.position.y = 0.9; m.renderOrder = 1; red.add(m); }
    ring.renderOrder = 2;
    ring.frustumCulled = false;
    if (street) scene.add(red, ring);
    let overview = null;
    const overviewParts = {
      canvas: $('#mini'), size: index.size, walks, marks: [['Hawa Mahal', PLACE.x, -PLACE.z, true], ['Badi Chaupar', 2158, 2004]],
      onGo(x, y) {
        const near = street?.nearest(...street.local(x, -y));
        if (near && near.off < (nav.span < 420 ? 12 : 60)) nav.stand({ u: near.u, v: near.v });
        else nav.fly({ target: [x, 3, -y], distance: clamp(nav.span, 260, 900), tilt: 58, turn: nav.look().turn });
      },
    };
    pin.addEventListener('click', () => nav.stand(street.STANDS.hawa));
    return {
      async load() { // after the first view
        try { overview = (await import('./overview.js')).createOverview(overviewParts); await overview.load(); invalidate(); } catch (error) { console.warn(error); }
      },
      warm: [ring.material, colour],
      place() { // just before a frame is drawn
        const { foot, span, spot, target } = nav, high = street && !foot ? clamp((span - 150) / 250, 0, 1) : 0, you = foot ? camera.position : target;
        red.visible = high > 0;
        guide.high(high > 0.1);
        colour.uniforms.uFade.value = high * 0.62;
        ring.visible = !!spot && street && (!foot || spot.off !== undefined);
        if (ring.visible) { const [x, z] = street.world(spot.u, spot.v); ring.position.set(x, 0.3, z); ring.scale.setScalar(foot ? 1 : clamp(span / 45, 1, 5)); }
        if (high) at.set(PLACE.x, 34, PLACE.z).project(camera);
        pin.hidden = !high || script || at.z > 1 || Math.abs(at.x) > (phone ? 0.7 : 0.92) || Math.abs(at.y) > 0.8;
        if (!pin.hidden) pin.style.transform = `translate(${((at.x + 1) / 2 * canvas.clientWidth).toFixed(1)}px, ${((1 - at.y) / 2 * canvas.clientHeight).toFixed(1)}px) translate(-50%, -100%)`;
        overview?.draw({ x: you.x, y: -you.z, turn: nav.look().turn, span });
      },
    };
  })();

  /* ---------- tiles ---------- */
  const tiles = new Map(index.tiles.map(([x, y, , bytes]) => [`${x}_${y}`, {
    x, y, bytes, state: 'none', tries: 0,
    middle: new Vector3((x + 0.5) * TILE, 5, -(y + 0.5) * TILE), ball: new Sphere(new Vector3((x + 0.5) * TILE, 5, -(y + 0.5) * TILE), ROUND),
  }]));
  const worker = new Worker(new URL('./tile-worker.js', import.meta.url));
  const arrived = [], totals = { loaded: 0, count: tiles.size, bytes: 0, memory: 0, slowestTile: 0 };
  let inFlight = 0, firstView = 0;
  const FIRST = Math.ceil(4e5 / TILE ** 2);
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
    const distance = nav.span;
    reachNow = clamp(distance * 2 + 750, 900, 4600);
    matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(matrix);
    const focus = lead.copy(nav.target);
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
    const most = firstView ? 6 : FIRST - totals.loaded; // nothing extra before the first view
    for (const [, id, t] of wanted.slice(0, Math.max(0, most - inFlight))) {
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
    if (t.middle.distanceTo(nav.target) < shadowHalf + ROUND) shadowStale = true;
  }

  // Less detail far away: only the first, larger buildings of each tile are drawn.
  // If the view would still draw too many triangles, the farthest tiles give up detail first.
  const BUDGET = phone ? { view: 100e3, shadow: 60e3 } : { view: 450e3, shadow: 350e3 };
  function setDetail() {
    const reach = LEVELS[level].reach * (phone ? 1 : 1.7), seen = [];
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    stretchCost = stretch ? stretch.detail(camera, frustum, LEVELS[level].reach) : 0;
    const budget = Math.max(BUDGET.view * (nav.foot ? 0.12 : phone ? 0.35 : 0.4), BUDGET.view - stretchCost); // at eye level the street hides most of the city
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
  if (!real) monumentBox.setFromObject(monument);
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
  const atHour = /^(\d\d?):(\d\d)$/.exec(mode); // ?time=01:42 shows that time today, for checking the night street
  if (atHour) times[mode] = (t) => t.midnight + (atHour[1] * 60 + +atHour[2]) * 6e4;
  if (!(mode in times)) mode = 'now';
  function setTime(force) {
    const real = Date.now(), today = sunTimes(real), ms = mode === 'now' ? real : times[mode](today), s = sunAt(ms);
    $('#when').textContent = mode !== 'now' ? `Preview: ${mode}, ${clock(ms)} today`
      : `Jaipur now: ${clock(real)}. ${real < today.rise ? `Sunrise at ${clock(today.rise)}.` : real < today.set ? `Sunset at ${clock(today.set)}.` : 'The sun has set.'}`;
    if (stretch) { // people, open shops and traffic follow the hour
      const life = builder.lifeAt(hourAt(ms));
      shared.uOpen.value = life.open;
      if (stretch.setLife(life)) { shadowStale = true; invalidate(); }
    }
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
    const half = clamp(nav.span * 1.15, 130, 1500);
    const moved = shadowMiddle.distanceTo(nav.target) > shadowHalf * 0.22 || half > shadowHalf * 1.15 || half < shadowHalf * 0.6;
    if (!moved && !shadowStale) return;
    if (!moved && moving && now - shadowAt < 300) return; // new tiles can wait a moment while moving
    shadowAt = now; shadowStale = false; shadowHalf = half;
    shadowMiddle.copy(nav.target);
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

  const t0Ready = () => (!stretch || stretch.ready) && totals.loaded >= FIRST; // about 0.4 square km in place counts as the first view
  function tick(now) {
    raf = 0;
    const gap = now - lastTick, wasMoving = moving;
    lastTick = now;
    const dt = Math.min(gap, 50) / 1000;
    if (script) script(now);
    const changed = nav.frame(now, dt, !!script) || !!script;
    if (changed) { moving = true; lastMove = now; } else if (moving && now - lastMove > 160) { moving = false; dirty = true; }
    if (wasMoving && moving) { adapt(gap); readout.gap(gap); }
    if (moving) travel.copy(nav.target).sub(lastTarget).divideScalar(Math.max(dt, 0.008)).clampLength(0, 900); else travel.set(0, 0, 0);
    lastTarget.copy(nav.target);
    for (let k = 0; k < (moving || !firstView ? 1 : 3) && arrived.length; k++) { addTile(arrived.shift()); dirty = true; }
    if (now - lastStream > 120 || !moving) { lastStream = now; camera.updateMatrixWorld(); stream(); }

    // Traffic runs while the view moves and for 8 s after, slows to a stop, and then nothing is drawn again.
    const coasting = real && drives && stretch.ready && stretch.near(camera) && firstView && (script || !nav.locked) ? clamp((lastMove + 9500 - now) / 1500, 0, 1) : 0;
    const roll = coasting > 0 && (changed || now - drove > 30);
    if (roll) { stretch.drive(Math.min(now - drove, 60) / 1000 * coasting, nav.foot ? camera.position : null); drove = now; } else if (!coasting && drove) { drove = 0; dirty = true; }

    if (dirty || changed || roll) {
      dirty = false;
      setRes(moving || coasting ? LEVELS[level].res : Math.min(2, devicePixelRatio));
      dirty = false;
      const distance = nav.foot ? 12 : nav.span, wide = nav.span;
      camera.near = clamp(distance * 0.04, real ? 0.5 : 2, 40);
      camera.updateProjectionMatrix();
      fog.near = wide * (real ? 1.25 : 0.9) + 120; fog.far = reachNow;
      sky.position.copy(camera.position);
      ground.position.set(camera.position.x, 0, camera.position.z);
      setMonument(); setDetail(); setShadow(now); signs.place();
      renderer.info.reset();
      const before = performance.now();
      renderer.render(scene, camera);
      readout.frame(performance.now() - before, renderer.info.render, renderer.shadowMap.needsUpdate);
      if (!firstView && t0Ready()) { firstView = performance.now() - tapped; lastMove = now; readout.first(firstView); signs.load(); stretch?.loadPhotos(); }
    }
    readout.state({ level, res, shadows: sun.castShadow, moving, totals, inFlight });
    if (moving || coasting || arrived.length || dirty || script || nav.flying) raf ||= requestAnimationFrame(tick);
    else { if (firstView && !inFlight && watch.end === Infinity) watch.end = performance.now(); readout.rest(); }
  }

  /* ---------- buttons ---------- */
  function trouble(text) { const t = $('#trouble'); t.textContent = text; t.hidden = false; }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); visible = false; trouble('The 3D view stopped. Please reload the page to open it again.'); });
  const goTo = { ...VIEWS, ...(real ? builder.VIEWS : {}) };
  for (const b of document.querySelectorAll('[data-view]')) b.addEventListener('click', () => { const spot = street?.STANDS[b.dataset.view]; if (spot) nav.stand(spot); else nav.fly(goTo[b.dataset.view]); });
  $('#home').addEventListener('click', () => nav.fly(goTo.hawa));
  $('#walk').hidden = !real;
  $('#walk').addEventListener('click', () => { if (nav.foot) nav.rise(); else nav.down(); });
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
  // A tap takes one step, holding keeps going.
  for (const b of document.querySelectorAll('[data-do]')) {
    const key = { in: '+', out: '-', left: 'ArrowLeft', right: 'ArrowRight' }[b.dataset.do];
    let timer = 0, holding = null;
    const stop = () => { clearTimeout(timer); timer = 0; if (holding) for (const k of holding) nav.hold(k, false); };
    b.addEventListener('pointerdown', () => {
      holding = null;
      timer = setTimeout(() => { holding = nav.foot ? [{ in: 'ArrowUp', out: 'ArrowDown' }[b.dataset.do] ?? key] : key.startsWith('A') ? ['Shift', key] : [key]; for (const k of holding) nav.hold(k, true); }, 260);
    });
    for (const name of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(name, stop);
    b.addEventListener('click', () => { if (holding) holding = null; else nav.step(b.dataset.do); });
  }
  new ResizeObserver(() => { if (visible) resize(); }).observe(canvas);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { setTime(); invalidate(); } });

  const readout = createReadout({ renderer, totals, watch });
  const api = {
    place: nav.place, look: nav.look, fly: nav.fly, nav, VIEWS: goTo, invalidate, setTime: (m) => { mode = m; markTime(); setTime(true); },
    script: (f) => { script = f; invalidate(); }, settled: () => !raf && !inFlight && !arrived.length,
    mode: () => mode, lock: (on) => { nav.lock(on); lastMove = performance.now(); invalidate(); }, resetQuality: () => { level = phone ? 1 : 0; slow = quick = 0; },
    info: () => ({ look: real ? 'real' : 'old', phone, level, res, pixels: [canvas.width, canvas.height], totals }), readout,
  };
  let onClose = () => {}, timer = 0;
  $('#close').addEventListener('click', () => { visible = false; clearInterval(timer); cancelAnimationFrame(raf); raf = 0; nav.stop(); onClose(); });
  $('#bench').addEventListener('click', async (e) => {
    const button = e.currentTarget;
    button.disabled = true;
    try { const { runTest } = await import('./test-run.js'); await runTest(api); } finally { button.disabled = false; }
  });
  for (const type of ['keydown', 'pointerdown']) addEventListener(type, () => document.documentElement.classList.toggle('keys', type === 'keydown'), true);
  $('#stats').addEventListener('toggle', () => readout.rest());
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
  nav.place(goTo[params.get('view')] ?? goTo.hawa);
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
      setTime(true);
      clearInterval(timer);
      timer = setInterval(() => { if (!document.hidden) setTime(); }, 30000);
      invalidate();
    },
  });
}
