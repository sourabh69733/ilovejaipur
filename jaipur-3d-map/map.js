// The 3D old city. Units are metres: x east, y up, z south, from the map's south-west corner.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Vector3, Matrix4, Box3, Sphere, Raycaster, Vector2, Frustum, Fog,
  HemisphereLight, DirectionalLight, Mesh, InstancedMesh, Group, Points, BufferGeometry, BufferAttribute, PCFShadowMap, ShaderMaterial, DoubleSide,
} from './vendor/three-0.187.0.c1c8ac9e.min.js';
import { sunAt, sunTimes, clock, hourAt } from './sun.js';
import { createReadout } from './readout.js';
import { createNav } from './nav.js';
import { createWorld } from './world.js';
import { createPlaces, sayOpen } from './places.js';
import { steps } from './steps.js';
import { createCrowd } from './people/crowd.js';
import { createSelf, createPad, outfit, pov } from './people/self.js';
import { getJson, urlOf, code } from './get.js';
import { createMasses } from './places/masses.js';
import { WHO, createMarks } from './talk/who.js';
import { createSoft } from './real/soft.js';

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
  all: { target: [2650, 0, -4500], distance: 9800, tilt: 36, turn: 0 }, // the ten places, from the south
  jal: { target: [4049, -21, -5393], distance: 165, tilt: 80, turn: 263 }, // from over the water, so the palace fills the view
  palace: { target: [4049, -20, -5393], distance: 118, tilt: 84, turn: 250 },
  albert: { target: [1434, 9, -752], distance: 104, tilt: 79, turn: 160 }, // its front, from over the forecourt
  chowk: { target: [1544, 1, -597], distance: 60, tilt: 60, turn: 332 }, // over the tables, from the lane
  jantar: { target: [1938, 6, -2184], distance: 112, tilt: 71, turn: 292 }, // from the west, over the smaller instruments to the big sundial
};
// Places built in 3D, besides Hawa Mahal's street, which comes with the map. They load when chosen or come near.
const BUILDS = { 'jal-mahal': 'places/jal-mahal.js', 'jantar-mantar': 'places/jantar-mantar.js', 'albert-hall': 'places/ram-niwas.js' };
// Masala Chowk stands in the same garden as Albert Hall and is built with it, as its guest: one can walk from one to the other.
const HOSTS = { 'masala-chowk': 'albert-hall' }, hostOf = (id) => HOSTS[id] ?? id, guestOf = (id) => Object.keys(HOSTS).find((k) => HOSTS[k] === id);
// How near the view comes before a place is built unasked, how far before it leaves memory, the height of its pin, and its
// arrival view. Jantar Mantar is only 260 m from Hawa Mahal, so it waits until the view is over it.
const NEAR = { 'jal-mahal': { build: 1500, drop: 2500, span: 2000, pin: 26, arrive: 'jal', tall: 190 }, 'jantar-mantar': { build: 170, drop: 900, phone: 260, span: 700, pin: 33, arrive: 'jantar', tall: 150 },
  'albert-hall': { build: 260, drop: 1000, phone: 420, span: 900, pin: 33, arrive: 'albert', tall: 190 }, 'masala-chowk': { pin: 9, arrive: 'chowk', tall: 84 } };
// Places switched off in index.html: <html data-hide="lmb jal-mahal">
const HIDDEN = new Set((document.documentElement.dataset.hide ?? '').split(/\s+/).filter(Boolean));
const isBuilt = (id) => id === 'hawa-mahal' || !!BUILDS[hostOf(id)];
const AROUND = [-1400, -10400, 7400, 900]; // where the view may go once the hills are in: the ten places and some way round

// Steps down when frames are slow: first resolution, then shadows, then small far buildings.
const LEVELS = [
  { res: 2, shadows: true, reach: 1 }, { res: 1.5, shadows: true, reach: 1 }, { res: 1.25, shadows: true, reach: 1 }, { res: 1, shadows: true, reach: 1 },
  { res: 1, shadows: false, reach: 1 }, { res: 0.85, shadows: false, reach: 0.7 }, { res: 0.7, shadows: false, reach: 0.45 },
];

let app;
export async function openMap(options) {
  app ??= await create(options);
  app.show();
  return app;
}

async function create({ tapped, watch, params, onFail }) {
  // ?look=old opens the first, illustrated version. It is also the fallback where a worker cannot paint.
  const real = (params.get('look') !== 'old' || HIDDEN.size > 0) && typeof OffscreenCanvas !== 'undefined' && 'transferToImageBitmap' in OffscreenCanvas.prototype;
  const [look, builder] = await Promise.all(real ? [import('./real/look.js'), import('./real/stretch.js')] : [import('./look.js'), import('./hawa.js')]);
  const { buildingMaterial, streetMaterial, monumentMaterial, lampMaterial, makeGround, makeSky, lightAt, shared, setup } = look;
  const getPlaces = real ? getJson('places.json') : Promise.resolve(null);
  getPlaces.catch(() => {}); // it is awaited below
  const canvas = $('#view');
  const phone = matchMedia('(pointer: coarse)').matches || innerWidth < 820;
  const renderer = new WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.info.autoReset = false;
  // The graphics can be taken away at any time, on phones mostly. three.js fills them again once they are back. That is done
  // once, the second time the visitor gets the plain page.
  let lost = false, losses = 0, wake = () => {};
  canvas.addEventListener('webglcontextlost', () => {
    lost = true;
    if (++losses > 1) { giveUp(new Error('Graphics lost twice'), 'The 3D view stopped twice on this device.'); return; }
    notice('The 3D view stopped. Starting it again…');
    let left = 8;
    const wait = setInterval(() => { if (!lost || dead) clearInterval(wait); else if (!document.hidden && --left < 0) { clearInterval(wait); giveUp(new Error('Graphics did not come back'), 'The 3D view stopped and could not start again.'); } }, 1000);
  });
  canvas.addEventListener('webglcontextrestored', () => { if (dead) return; lost = false; notice(''); wake(); });
  setup?.(renderer);
  renderer.debug.checkShaderErrors = params.has('debug'); // asking for the error log makes the page wait for the compiler


  /* ---------- when something does not load ---------- */
  let dead = false;
  function giveUp(error, text = 'The 3D map could not load.') { // back to the plain page, with the reason
    if (dead) return;
    dead = true;
    console.error(error);
    onFail(text);
  }
  // A line at the top, with buttons: [label, what it does]. An empty text takes it away.
  function notice(text, buttons = []) {
    const box = $('#notice');
    box.hidden = !text;
    box.querySelector('p').textContent = text;
    box.querySelector('div').replaceChildren(...buttons.map(([label, act]) => Object.assign(document.createElement('button'), { type: 'button', textContent: label, onclick: () => { notice(''); act(); } })));
  }
  $('#notice .shut').addEventListener('click', () => { notice(''); canvas.focus({ preventScroll: true }); });
  const announce = (text) => { $('#said').textContent = text; }; // for screen readers
  const failed = new Set(); // places whose 3D did not load, by their host's id
  function sayFailed(p) {
    if (!p || !ui) return;
    const id = hostOf(p.id), others = ui.places.filter((q) => isBuilt(q.id) && hostOf(q.id) !== id && !failed.has(hostOf(q.id)));
    notice(`${p.name} did not load in 3D. Its hours and prices are on its card.`, [['Try again', () => retry(p)], ...others.map((q) => [q.name, () => go(q, 'list')])]);
  }
  function retry(p) {
    if (p.id === 'hawa-mahal') { const u = new URL(urlFor(p.id)); u.searchParams.set('start', ''); steps.leave(() => location.replace(u)); return; } // its street is made with the map
    failed.delete(hostOf(p.id));
    go(p, 'list');
  }
  let painted = false;
  const paint = () => builder.loadPictures(renderer, phone).then(() => { painted = true; shadowStale = true; invalidate(); }, giveUp);
  function streetFailed(error) {
    console.error(error);
    paint();
    failed.add('hawa-mahal');
    live.delete('hawa-mahal');
    stretch.group.visible = false;
    if (ui) { pick(); ui.refresh(); if (!chosen || chosen.id === 'hawa-mahal') sayFailed(ui.byId.get('hawa-mahal')); }
    invalidate();
  }
  const plain = (id) => { if (chosen && hostOf(chosen.id) === id) notice(`Some pictures did not load, so ${chosen.name} looks plainer than it should.`); };
  let gaps = 0; // tiles of the city that did not load
  function cityFailed() {
    notice('Part of the city around here did not load.', [['Try again', askAgain]]);
  }
  function askAgain() {
    gaps = 0;
    for (const t of tiles.values()) if (t.state === 'failed') Object.assign(t, { state: 'none', tries: 0, again: true });
    lastStream = 0;
    invalidate();
  }
  addEventListener('online', () => { if (dead || !firstView) return; if (gaps) { askAgain(); notice(''); } if (chosen && failed.has(hostOf(chosen.id)) && chosen.id !== 'hawa-mahal') retry(chosen); });

  const scene = new Scene();
  const fog = scene.fog = new Fog('#ffffff', 300, 1200);
  const camera = new PerspectiveCamera(45, 1, 2, 9000);
  const sky = makeSky(), ground = makeGround();
  const hemi = new HemisphereLight(), sun = new DirectionalLight();
  let open; // the street can be ready, or fail, before the rest of this function has run
  const opened = new Promise((done) => { open = done; }), later = (f) => (...a) => opened.then(() => f(...a));
  const DRIVES = real && document.documentElement.dataset.drive !== 'off' && !HIDDEN.has('hawa-mahal');
  const CRASHES = document.documentElement.dataset.crash !== 'off';
  const LIVELY = real && document.documentElement.dataset.street !== 'off' && !HIDDEN.has('hawa-mahal');
  const TALKS = real && document.documentElement.dataset.talk !== 'off' && !HIDDEN.has('hawa-mahal');
  const stretch = real && !HIDDEN.has('hawa-mahal') ? builder.createStretch({ renderer, phone, onReady: later(stretchReady), onPhoto: later(() => { shadowStale = true; invalidate(); }), onError: later(streetFailed) }) : null;
  if (stretch) scene.add(stretch.group);
  const crowd = real ? createCrowd({ shared, phone, outfit: outfit() }) : null; // everybody on foot, you too
  if (crowd) scene.add(crowd.group);
  const soft = real ? createSoft({ shared, phone }) : null; // the soft dark under people and vehicles, and the vehicles' lamps
  if (soft) scene.add(soft.group);
  const world = real ? createWorld({ scene, shared, sky: sky.material.uniforms, phone }) : null;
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
    if (crowd) for (const m of crowd.materials) warm.add(new InstancedMesh(shape(['position', 'normal', 'part', 'row']), m, 1));
    if (stretch) for (const m of signs.warm) warm.add(new Mesh(shape(['position', 'uv']), m));
    if (world) { warm.add(new Mesh(shape(['position', 'normal', 'kind']), world.materials[0]), new Mesh(shape(['position']), world.materials[1])); }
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
    lamps.updateMatrixWorld(true);
    soft.setLamps('hawa-mahal', points);
    soft.setParked(stretch.standing, at);
    totals.memory += stretch.memory.bytes;
    crowd.add('hawa-mahal', { people: stretch.people, y: 0, walk: street, seed: 77, perLane: phone ? 4 : 7, lanes: street.LANES.map(([a, b, c, d]) => [...street.world(a, b), ...street.world(c, d)]) });
    if (TALKS) crowd.add('talk', { y: 0, people: WHO.map(({ at, you, outfit }) => { const [x, z] = street.world(...at), [a, b] = street.world(...you); return [0, x, z, Math.atan2(a - x, b - z), { pose: 'easy', y: 0, outfit }]; }) });
    crowd.setLife(life.crowd);
    shadowStale = true;
    pick(true);
    invalidate();
  }
  const index = await getJson('tiles/index.json');
  const [WIDTH, HEIGHT] = index.size, TILE = index.tile, ROUND = TILE * 0.75; // ROUND: from a tile's middle to past its corner

  /* ---------- controls ---------- */
  const street = stretch ? builder.STREET : null;
  const monumentBox = new Box3(new Vector3(PLACE.x - 10, 0, PLACE.z - 22), new Vector3(PLACE.x + 8, 27, PLACE.z + 14));
  const nav = createNav({
    camera, canvas, keys: $('#map'), size: index.size, street, landmark: monumentBox, reduced, invalidate: () => invalidate(), floor: (x, z) => (world?.ready ? world.heightAt(x, z) : 0),
    onMode: (foot) => guide.mode(foot), onCatch: (on, refused) => guide.caught(on, refused), onWalk: () => guide.did('walk'), onLook: () => guide.did('look'), onMiss: () => guide.miss(), onLeave: () => $('#close').focus(),
    onPov: () => { self?.changed(); eyes(); guide.did('look'); }, bump: crowd?.bump, pov,
  });
  // Your own eyes, or behind yourself at the distance you had
  let behind = nav.pov.back || 3.8;
  function eyes() { const { back } = nav.pov; if (back) behind = back; $('#eyes').setAttribute('aria-pressed', String(!back)); }
  $('#eyes').addEventListener('click', () => { nav.setPov({ back: nav.pov.back ? 0 : behind }); announce(nav.pov.back ? 'You see yourself from behind.' : 'You see through your own eyes.'); });
  let self = null;
  if (crowd) {
    self = createSelf({ sheet: $('#self'), button: $('#me'), nav, wear: (o) => { crowd.me.wear(o); invalidate(); }, onShow: (on) => { if (on) ui?.hide(); $('#map').classList.toggle('posing', on); } });
    createPad($('#pad'), nav, () => { guide.did('walk'); guide.touched(); });
    crowd.ready.then(() => { totals.memory += crowd.memory.bytes; invalidate(); });
  }

  // The hills and lakes. Read after the map's parts exist, as its arrival changes them.
  const worldLoad = world?.load().then((bytes) => {
    totals.bytes += bytes; totals.memory += world.memory.bytes;
    ground.visible = false;
    nav.setBounds(AROUND, 12000);
    shadowStale = true;
    invalidate();
  });
  worldLoad?.catch(giveUp); // every place but Hawa Mahal stands on it

  let current = null, ui = null; // the place in view, and the places' pins, list and card

  /* ---------- signs: what to do and where you are ---------- */
  // On-screen help follows what the visitor is doing and goes away once they have done it.
  const guide = (() => {
    // On a phone the buttons wrap to two or three rows, and the hint sits on top of them
    new ResizeObserver(([e]) => canvas.parentElement.style.setProperty('--bar', `${e.target.offsetHeight}px`)).observe($('.panel.bottom'));
    $('.panel.bottom').addEventListener('wheel', (e) => { const b = e.currentTarget; if (b.scrollWidth <= b.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; e.preventDefault(); b.scrollLeft += e.deltaY; }, { passive: false }); // a mouse wheel moves along it too
    const box = $('#hint'), done = new Set();
    let foot = false, high = false, touch = phone, until = 0, held = false, drag = false;
    $('#map').addEventListener('pointerdown', (e) => { if ((e.pointerType !== 'mouse') !== touch) { touch = !touch; $('#map').classList.toggle('touch', touch); say(); } }, true);
    $('#map').classList.toggle('touch', touch);
    const say = () => {
      const tap = touch ? 'Tap' : 'Click', here = current?.street ? current : null;
      const text = foot ? (held ? (done.has('free') ? '' : 'Press Esc to free the mouse.') : done.has('walk') && done.has('look') ? '' : touch ? 'Push the pad to walk. Drag anywhere else to look around.' : `W A S D to walk, Shift to run. ${drag ? 'Drag' : 'Click'} to look around with the mouse.`)
        : real && high && here ? `${tap} ${here.walkText} to walk there.`
        : real && here ? `${tap} ${here.nearText}. ${touch ? 'Drag to move, pinch to zoom.' : 'Drag to move, scroll to zoom.'}`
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
        if (on) ui?.hide(); else self?.hide();
        if (firstView) announce(on ? `On foot${current ? ` at ${current.name}` : ''}.` : 'Seen from above.');
        $('#me').hidden = !on || !self;
        $('#walk').textContent = on ? 'See from above' : current?.button ?? 'Walk the street';
        $('#eyes').hidden = $('#me').hidden;
        $('#card3d').hidden = $('#me').hidden;
        $('#fly').hidden = !on || !KITES || current?.id !== 'jal-mahal';
        $('#meet').hidden = !on || !TALKS || current?.id !== 'hawa-mahal';
        $('#ride').hidden = !on || !DRIVES || current?.id !== 'hawa-mahal';
        if (!$('#ride').hidden) tuneIn();
        $('.bottom').scrollLeft = 0;
        for (const [way, walk, zoom, arrow, sign] of [['in', 'Walk forward', 'Zoom in', '↑', '+'], ['out', 'Walk back', 'Zoom out', '↓', '−']]) { const b = `[data-do=${way}]`; name(b, on ? walk : zoom); $(b).textContent = on ? arrow : sign; }
        say();
      },
      caught(on, refused) { held = on; drag = !!refused; clearTimeout(until); if (on) until = setTimeout(() => { done.add('free'); say(); }, 5000); say(); },
      touched() { if (!touch) { touch = true; $('#map').classList.add('touch'); } },
      high(on) { if (on !== high) { high = on; if (!foot) say(); } },
      did(what) { if (!foot || done.has(what)) return; done.add(what); say(); },
      miss() { box.hidden = false; box.textContent = `You can walk only ${current?.missText ?? 'in the places built in 3D'} for now.`; announce(box.textContent); clearTimeout(until); until = setTimeout(say, 5000); },
    };
  })();
  guide.say();
  // The walkable streets in red from high up, a pin on Hawa Mahal, and the small overview map
  const signs = (() => {
    const walks = street ? street.AREAS.map((ring) => ring.map(([u, v]) => { const [x, z] = street.world(u, v); return [x, -z]; })) : [], pin = $('#pin'), at = new Vector3();
    const colour = new ShaderMaterial({
      transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uFade: { value: 1 } },
      vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform float uFade; void main() { gl_FragColor = vec4(.78, .20, .27, uFade); }',
    });
    const flat = (points, index) => { const s = new BufferGeometry(); s.setAttribute('position', new BufferAttribute(new Float32Array(points.flatMap(([x, y]) => [x, 0, -y])), 3)); s.setIndex(index); return s; };
    const red = new Group();
    if (street) scene.add(red);
    let overview = null;
    const overviewParts = {
      canvas: $('#mini'), size: index.size, walks, marks: [['Hawa Mahal', PLACE.x, -PLACE.z, true, 'hawa-mahal'], ['Badi Chaupar', 2158, 2004], ['Albert Hall', 1434, 750, true, 'albert-hall'], ['Masala Chowk', 1544, 598, false, 'masala-chowk']].filter((m) => !HIDDEN.has(m[4])),
      onGo(x, y) {
        const near = nav.street === street && street?.nearest(...street.local(x, -y));
        if (near && near.off < (nav.span < 420 ? 12 : 60)) nav.stand({ u: near.u, v: near.v });
        else nav.fly({ target: [x, 3, -y], distance: clamp(nav.span, 260, 900), tilt: 58, turn: nav.look().turn });
      },
    };
    pin.addEventListener('click', () => { if (nav.street) nav.stand(nav.street.HOME ?? nav.street.STANDS.hawa); });
    const mini = $('#mini');
    return {
      // The place in view changed: its walkable areas in red, and its pin
      setPlace(p) {
        for (const m of red.children) m.geometry.dispose();
        red.clear();
        const s = p?.street;
        if (!s) return;
        for (const ring of s.AREAS) {
          const w = ring.map(([u, v]) => { const [x, z] = s.world(u, v); return [x, -z]; });
          const m = new Mesh(flat(w, w.slice(2).flatMap((_, i) => [0, i + 1, i + 2])), colour);
          m.position.y = (s.ground ?? 0) + 0.9; m.renderOrder = 1; red.add(m);
        }
        pin.firstChild.textContent = p.name;
      },
      async load() { // after the first view
        try { overview = (await import('./overview.js')).createOverview(overviewParts); await overview.load(); invalidate(); } catch (error) { console.warn(error); }
      },
      warm: [colour],
      place() { // just before a frame is drawn
        const { foot, span, target } = nav, street = nav.street, high = street && current?.street === street && !foot ? clamp((span - 150) / 250, 0, 1) * (1 - clamp((span - 1600) / 800, 0, 1)) : 0, you = foot ? nav.me : target;
        red.visible = high > 0;
        guide.high(high > 0.1);
        colour.uniforms.uFade.value = high * 0.62;
        if (high) at.copy(current.pinAt).project(camera);
        pin.hidden = !high || script || at.z > 1 || Math.abs(at.x) > (phone ? 0.7 : 0.92) || Math.abs(at.y) > 0.8;
        if (!pin.hidden) pin.style.transform = `translate(${((at.x + 1) / 2 * canvas.clientWidth).toFixed(1)}px, ${((1 - at.y) / 2 * canvas.clientHeight).toFixed(1)}px) translate(-50%, -100%)`;
        const inCity = you.x > -300 && you.x < WIDTH + 300 && -you.z > -300 && -you.z < HEIGHT + 300 && span < 2600;
        mini.style.visibility = inCity ? '' : 'hidden';
        if (inCity) overview?.draw({ x: you.x, y: -you.z, turn: nav.look().turn, span });
        ui?.draw({ heightAt: (x, z) => (world?.ready ? world.heightAt(x, z) : 0), span, foot, near: current?.id });
      },
    };
  })();

  /* ---------- places ---------- */
  // Hawa Mahal's street is built with the map and stays. Other 3D places are built when chosen or when the view comes near,
  // and leave memory once the view is far from them and they are not the place chosen.
  const live = new Map(); // the places built now
  const TEXTS = {
    'hawa-mahal': { walkText: 'Hawa Mahal or a red street', nearText: 'a street here to walk in it', missText: 'the red streets around Hawa Mahal', ground: 'road', button: 'Walk the street', spots: [['Hawa Mahal', 'hawa'], ['Bazaar', 'bazaar'], ['Old city', 'city']] },
    'jal-mahal': { walkText: 'Jal Mahal or the promenade', nearText: 'the promenade to walk on it', missText: 'on the promenade here', ground: 'promenade', button: 'Walk the promenade', spots: [['Jal Mahal', 'palace'], ['Promenade', 'promenade']] },
    'jantar-mantar': { walkText: 'Jantar Mantar or a red path', nearText: 'the ground here to walk on it', missText: 'inside Jantar Mantar here', ground: 'ground', button: 'Walk the site', spots: [['Big sundial', 'sundial'], ['Zodiac dials', 'zodiac'], ['Star bowls', 'bowls'], ['Ram Yantra', 'rama']] },
    'albert-hall': { walkText: 'Albert Hall or a red path', nearText: 'the ground here to walk on it', missText: 'around Albert Hall and Masala Chowk here', ground: 'ground', button: 'Walk the garden', spots: [['Albert Hall', 'front'], ['Verandah', 'verandah'], ['Courtyard', 'court'], ['Garden', 'garden'], ['Masala Chowk', 'food', 'masala-chowk']] },
    'masala-chowk': { walkText: 'Masala Chowk or a red path', nearText: 'the ground here to walk on it', missText: 'around Masala Chowk and Albert Hall here', ground: 'ground', button: 'Walk the food court', spots: [['Entrance', 'food'], ['Stalls', 'stalls'], ['Tables', 'tables'], ['Garden', 'garden'], ['Albert Hall', 'front', 'albert-hall']] },
  };
  if (stretch) live.set('hawa-mahal', { id: 'hawa-mahal', name: 'Hawa Mahal', ...TEXTS['hawa-mahal'], at: new Vector3(PLACE.x, 0, PLACE.z), pinAt: new Vector3(PLACE.x, 34, PLACE.z), street, landmark: monumentBox });
  let chosen = null, life = { crowd: 1, open: 1, traffic: 1, hour: 12 }, lastManage = 0, hawaPhotos = false;
  const heightAt = (x, z) => (world?.ready ? world.heightAt(x, z) : 0);
  const distanceTo = (x, z) => Math.hypot(x - nav.target.x, z - nav.target.z);
  const arriveOf = (p) => (p.id === 'hawa-mahal' ? VIEWS.hawa : NEAR[p.id] ? { ...VIEWS[NEAR[p.id].arrive], ...(camera.aspect < 0.7 && { distance: NEAR[p.id].tall }) }
    : { target: [p.at[0], heightAt(p.at[0], -p.at[1]), -p.at[1]], distance: 700, tilt: 58, turn: nav.look().turn });
  const openFor = (p) => !p.hours || (life.hour >= p.hours[0] && life.hour < p.hours[1]); // nobody is inside when the gate is shut
  const count = (p) => { // what a place holds and has downloaded, into the totals
    const m = p.made.memory;
    totals.memory += m.bytes - p.counted; totals.bytes += m.gz - p.seen;
    p.counted = m.bytes; p.seen = m.gz;
  };
  const builtPlace = (id) => !!live.get(hostOf(id))?.made?.built;
  const isReady = (id) => failed.has(hostOf(id)) || (id === 'hawa-mahal' ? !stretch || stretch.ready : !BUILDS[hostOf(id)] || builtPlace(id)); // or will not be
  const masses = real ? createMasses({ ids: Object.keys(TEXTS).filter((id) => !HIDDEN.has(id)), material: materials.building, floor: (x, z) => heightAt(x, z) }) : null;
  if (masses) scene.add(masses.group);
  const busy = (text) => { $('#busy').textContent = text; $('#busy').hidden = !text; };
  const arrivedAt = (p) => { const now = sayOpen(p); announce(`${p.name}. ${failed.has(hostOf(p.id)) ? 'Its 3D view did not load.' : isBuilt(p.id) ? 'In 3D.' : 'On the map, not built in 3D yet.'}${now && ` ${now}.`}`); };
  function build(any) {
    const id = hostOf(any), guest = guestOf(id);
    if (live.has(id) || !BUILDS[id] || !world || !ui || failed.has(id)) return;
    const entry = (id) => { const info = ui.all.get(id), [x, y] = info.at, level = heightAt(x, -y); return { id, name: info.name, ...TEXTS[id], at: new Vector3(x, level, -y), pinAt: new Vector3(x, level + NEAR[id].pin, -y), street: null, landmark: null, made: null, counted: 0, seen: 0, asked: performance.now() }; };
    const p = entry(id);
    live.set(id, p);
    if (guest) live.set(guest, entry(guest));
    const without = [id, guest].find((k) => HIDDEN.has(k));
    code(BUILDS[id]).then(({ createPlace }) => {
      if (live.get(id) !== p) return null;
      p.made = createPlace({ renderer, phone, world, look, lampMaterial: materials.lamp, without, onMissing: () => plain(id), onChange: () => { if (live.get(id) === p) count(p); shadowStale = true; invalidate(); } });
      scene.add(p.made.group, p.made.mirror);
      return p.made.ready.then(() => {
        if (live.get(id) !== p) return;
        for (const m of p.made.group.children) if (m.isPoints) soft.setLamps(id, m);
        const enter = (q, { walk, people }) => {
          if (HIDDEN.has(q.id)) return;
          q.street = walk; q.landmark = walk.LANDMARK;
          if (people) { crowd.add(q.id, { people: people.list, y: people.y, walk, roam: people.roam, seed: q.id.length }); q.hours = people.hours; }
        };
        enter(p, p.made); p.took = performance.now() - p.asked;
        if (guest) enter(live.get(guest), p.made.guest);
        p.made.setLife?.(life);
        count(p);
        pick();
        lastManage = 0;
        shadowStale = true;
        invalidate();
      });
    }).catch((error) => { console.error(error); if (live.get(id) !== p) return; failed.add(id); drop(p); ui.refresh(); sayFailed(chosen && hostOf(chosen.id) === id ? chosen : ui.byId.get(id) ?? ui.byId.get(guest)); });
  }
  function drop(p) {
    const guest = live.get(guestOf(p.id));
    for (const q of guest ? [p, guest] : [p]) { live.delete(q.id); crowd?.remove(q.id); }
    if (p.made) { scene.remove(p.made.group, p.made.mirror); p.made.dispose(); totals.memory -= p.counted; }
    if (current === p || (guest && current === guest)) pick();
    shadowStale = true;
  }
  // The place in view: the nearest built one, within 1.4 km of the point looked at
  function pick() {
    if (nav.foot && current && live.get(current.id) === current) return; // never while walking in one
    let best = null, near = 1400;
    for (const p of live.values()) { const d = distanceTo(p.at.x, p.at.z); if (p.street && d < near) { near = d; best = p; } }
    if (best === current) return;
    current = best;
    nav.setGround({ street: best?.street ?? null, landmark: best?.landmark ?? null });
    signs.setPlace(best);
    $('#walk').hidden = !best;
    if (best) $('#walk').textContent = best.button;
    $('#spots').replaceChildren(...(best?.spots ?? []).filter(([, , id]) => !HIDDEN.has(id)).map(([label, key]) => {
      const b = document.createElement('button');
      Object.assign(b, { type: 'button', textContent: label, onclick: () => { const spot = nav.street?.STANDS[key]; if (spot) nav.stand(spot); else nav.fly(goTo[key]); } });
      return b;
    }));
    const info = best && ui?.byId.get(best.id);
    const closer = chosen && distanceTo(chosen.at[0], -chosen.at[1]) < near; // the chosen one is not built, still loading or did not load
    if (info && chosen !== info && !closer) { chosen = info; steps.place(false, () => urlFor(info.id)); }
    guide.say();
  }
  // Builds what is near or chosen, lets go of what is far, and hides what cannot be seen
  let settled = { x: 0, z: 0, id: null };
  function manage() {
    pick();
    const { x, z } = nav.target, id = chosen && hostOf(chosen.id), moved = firstView && !nav.flying && !(changing && !changing.ms) && (id !== settled.id || Math.hypot(x - settled.x, z - settled.z) > 1200); // at another place now
    if (moved) settled = { x, z, id };
    if (ui && world) for (const id of Object.keys(BUILDS)) {
      const all = [id, guestOf(id)].map((k) => ui.byId.get(k)).filter(Boolean), mine = all.includes(chosen), d = Math.min(...all.map((info) => distanceTo(info.at[0], -info.at[1]))), near = NEAR[id];
      if (!all.length) continue; // switched off
      if (!live.has(id) && (mine || (d < near.build && nav.span < near.span))) build(id);
      else if (live.has(id) && !mine && (d > (phone || moved ? near.phone ?? near.drop : near.drop) || nav.span > 3200)) drop(live.get(id));
    }
    if (moved) letGo();
    if (masses) for (const id of Object.keys(TEXTS)) masses.show(id, nav.span < 3200 && (id === 'hawa-mahal' ? !!stretch && !stretch.ready : !!world.ready && !builtPlace(id)) && !HIDDEN.has(id));
    for (const p of live.values()) {
      const show = nav.span < 3200 && distanceTo(p.at.x, p.at.z) < 2600 + nav.span;
      if (p.made) p.made.group.visible = p.made.mirror.visible = show;
      else if (stretch && p.id === 'hawa-mahal') stretch.group.visible = show;
      crowd?.setOpen(p.id, show && openFor(p));
    }
    if (!hawaPhotos && firstView && stretch?.ready && distanceTo(PLACE.x, PLACE.z) < 2500) { hawaPhotos = true; stretch.loadPhotos().then((all) => { if (!all) plain('hawa-mahal'); }); }
  }
  const urlFor = (id) => { const u = new URL(location.href); if (id) u.searchParams.set('place', id); else u.searchParams.delete('place'); return u.href; };
  // how: 'list', 'pin', 'step', 'url' (back or forward), 'open' (from the page) or 'first'
  function go(p, how) {
    carding?.close?.();
    if (game || talk || drive) { leaving = true; game?.leave(); talk?.end(); drive?.leave(); leaving = false; }
    pending?.done();
    if (how !== 'url') steps.place(how !== 'first' && how !== 'open', () => urlFor(p.id));
    chosen = p;
    ui.show(p, how === 'list' || how === 'step');
    build(p.id);
    changing = { id: p.id, at: performance.now(), ms: 0 };
    notice('');
    if (!isReady(p.id)) busy(`Loading ${p.name} in 3D…`);
    if (how !== 'first') announce(`Going to ${p.name}.`);
    if (failed.has(hostOf(p.id))) sayFailed(p);
    if (how === 'first') nav.place(arriveOf(p)); else nav.fly(arriveOf(p));
    invalidate();
  }
  /* ---------- the kite game at Jal Mahal ---------- */
  const KITES = real && document.documentElement.dataset.kite !== 'off' && !HIDDEN.has('jal-mahal');
  let game = null, calling = false, pending = null; // pending: the step of what is being got ready
  const until = async (ok) => { for (let k = 0; k < 400 && !ok(); k++) { await new Promise((done) => setTimeout(done, 100)); if (!visible || dead) break; } return ok(); };
  async function fly() { // from the promenade or from the place's card
    if (!KITES || game || talk || drive || calling) return;
    calling = true;
    const button = document.activeElement, layer = pending = steps.layer(() => game?.leave());
    try {
      busy('Getting the kite ready…');
      const [{ createGame }] = await Promise.all([code('./kite/game.js'), until(() => !layer.open || (firstView && !nav.flying && current?.id === 'jal-mahal' && !!nav.street && isReady('jal-mahal')))]);
      if (!layer.open || current?.id !== 'jal-mahal' || !isReady('jal-mahal') || !visible) return;
      const from = { foot: nav.foot, back: nav.pov.back, look: nav.look(), at: nav.street.local(nav.me.x, nav.me.z) };
      const spot = nav.street.STANDS.promenade;
      self?.hide(); ui.hide(); unfold(false); $('#stats').open = false;
      nav.lock(true);
      $('#map').classList.add('playing');
      nav.stand(spot);
      if (!nav.pov.back) nav.setPov({ back: 3.8 });
      await until(() => !layer.open || (nav.foot && !nav.flying && nav.me.speed === 0));
      if (!layer.open || !visible) return;
      game = await createGame({
        box: $('#kite'), scene, camera, canvas, nav, me: crowd.me, reduced, announce, night: () => night, turn: spot.turn,
        onCard: postcard,
        onLeave() {
          game = null;
          layer.done();
          nav.lock(false);
          $('#map').classList.remove('playing');
          nav.setPov({ back: from.back });
          if (leaving) return; // to another place, which has its own view
          if (from.foot) nav.stand({ u: from.at[0], v: from.at[1], turn: from.look.turn, tilt: from.look.tilt }); else nav.fly(from.look);
          (button?.isConnected && button.offsetParent ? button : canvas).focus({ preventScroll: true });
          lastMove = performance.now(); invalidate();
        },
      });
      if (!layer.open) game?.leave();
      invalidate();
    } catch (error) {
      console.error(error);
      notice('The kite did not load. Please try again.');
    } finally { calling = false; pending = null; busy(''); if (!game) giveBack(layer); }
  }
  let leaving = false;
  const giveBack = (layer) => { nav.lock(false); $('#map').classList.remove('playing'); layer.done(); }; // it did not come to it
  $('#fly').addEventListener('click', fly);
  /* ---------- talking to people ---------- */
  const personOf = (w) => (TALKS && current?.id === w.place && stretch?.ready ? crowd.list('talk')[WHO.indexOf(w)] ?? null : null), endings = new Map();
  let talk = null;
  const STANDING = { id: 'auto', button: 'Drive this auto', said: 'An auto-rickshaw you can drive is here. Press E to drive it.' };
  const autoAt = () => { if (!DRIVES || current?.id !== 'hawa-mahal' || !stretch?.ready) return null; const [x, z] = street.world(...builder.STAND); return { x, y: 0, z }; };
  const marks = TALKS || DRIVES ? createMarks({ who: [...(TALKS ? WHO : []), ...(DRIVES ? [STANDING] : [])], box: $('#marks'), button: $('#talkto'), camera, canvas, person: (w) => (w === STANDING ? autoAt() : personOf(w)), announce }) : null;
  const use = (w) => (w === STANDING ? goDrive() : meet(w));
  async function meet(who = WHO[0]) { // from close by, or from the bar and the card: then you go there first
    if (!TALKS || talk || game || drive || carding || calling) return;
    calling = true;
    const button = document.activeElement, layer = pending = steps.layer(() => talk?.leave());
    try {
      const near = () => { const [x, z] = nav.street.world(...who.you); return Math.hypot(nav.me.x - x, nav.me.z - z) < 3; };
      const ready = code('./talk/talk.js'), lines = code(`./talk/${who.id}.js`);
      ready.catch(() => {}); lines.catch(() => {});
      if (!personOf(who)) busy(`Looking for ${who.name}…`);
      if (!await until(() => !layer.open || (firstView && !nav.flying && !!personOf(who) && !!nav.street)) || !layer.open || current?.id !== who.place) return;
      busy('');
      self?.hide(); ui.hide(); unfold(false); $('#stats').open = false;
      const from = { back: nav.pov.back };
      if (!nav.foot || !near()) {
        nav.stand(nav.street.STANDS.shop);
        let rest = 0; // tenths of a second you have stood still
        await until(() => { rest = nav.flying || nav.me.speed ? 0 : rest + 1; return !layer.open || (nav.foot && !nav.flying && (near() || rest > 8)); });
        if (!nav.foot || !near()) return; // you went another way
      }
      const [{ createTalk }, { default: script }] = await Promise.all([ready, lines]);
      if (!layer.open || !nav.foot || !visible || dead || !personOf(who)) return;
      nav.lock(true);
      $('#map').classList.add('playing');
      const { me } = nav, spot = nav.street.world(...who.you);
      talk = await createTalk({
        box: $('#talk'), scene, camera, who, script, person: personOf(who), you: crowd.me, at: nav.street.world(...who.at), spot,
        y: nav.street.floor?.(...spot) ?? nav.street.ground ?? 0, // the ground there, not me.y: just landed, that is still well above it
        from: { x: me.x, z: me.z, turn: (me.turn + 180) * Math.PI / 180 }, last: endings.get(who.id) ?? null, reduced, announce,
        onCard: (told) => postcard(null, told),
        onLeave(ending) {
          talk = null;
          layer.done();
          if (ending) endings.set(who.id, ending); // until the page is closed, so they know you again
          crowd.me.pose = 'easy';
          nav.lock(false);
          $('#map').classList.remove('playing');
          if (leaving) return;
          (button?.isConnected && button.offsetParent ? button : canvas).focus({ preventScroll: true });
          lastMove = performance.now(); invalidate();
        },
      });
      talk.wake = () => { lastMove = performance.now(); invalidate(); };
      if (!layer.open) { if (visible) talk?.leave(); else talk?.end(); }
      invalidate();
    } catch (error) {
      console.error(error);
      talk = null;
      notice('They could not talk just now. Please try again.');
    } finally { calling = false; pending = null; busy(''); if (!talk) giveBack(layer); }
  }
  $('#meet').addEventListener('click', () => meet());
  $('#talkto').addEventListener('click', () => marks.close && use(marks.close));
  $('#map').addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'e' && marks?.close && !nav.locked && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); use(marks.close); } });
  /* ---------- driving an auto ---------- */
  let drive = null, sound = null, tuning = null;
  // The sound of the ride, there before you tap: an iPhone lets it play only if it begins in the tap itself, so nothing may be waited for
  function tuneIn() { tuning ??= code('./sound/sound.js').then(({ createSound }) => { sound = createSound(); }).catch(() => { tuning = null; }); }
  async function goDrive() { // from beside it, or from the bar and the card
    if (!DRIVES || drive || talk || game || carding || calling) return;
    sound?.unlock(); // before the first await
    calling = true;
    const button = document.activeElement, layer = pending = steps.layer(() => drive?.leave());
    try {
      busy('Getting the auto ready…');
      const ready = code('./drive/drive.js');
      ready.catch(() => {});
      if (!await until(() => !layer.open || (firstView && !nav.flying && current?.id === 'hawa-mahal' && !!stretch?.ready && !!nav.street?.walk)) || !layer.open) return;
      self?.hide(); ui.hide(); unfold(false); $('#stats').open = false;
      if (!nav.foot) nav.stand({ u: builder.STAND[0], v: builder.STAND[1] - 3, turn: nav.street.along(...builder.STAND, 180) });
      if (!await until(() => !layer.open || (nav.foot && !nav.flying)) || !layer.open) return;
      const { createDrive } = await ready;
      for (let k = 0; k < 50 && layer.open && !stretch.dressed; k++) await new Promise((done) => setTimeout(done, 100)); // at most 5 seconds for the real auto, then the plain one
      if (!layer.open || !nav.foot || !visible || dead) return;
      nav.lock(true);
      $('#map').classList.add('playing');
      drive = await createDrive({
        crash: CRASHES, sound, ground: () => ({ city: city.children, streets: streets.children, stretch: stretch.group.children }), box: $('#drive'), stretch, street, camera, canvas, nav, crowd, phone, touch: () => $('#map').classList.contains('touch'), traffic: life.traffic, hour: () => life.hour, reduced, announce, wake: () => { lastMove = performance.now(); invalidate(); },
        onCard: () => postcard(),
        onLeave(at) {
          drive = null;
          layer.done();
          nav.lock(false);
          $('#map').classList.remove('playing');
          const [x, z] = street.world(at.u, at.v);
          nav.carry(x, z, at.turn, (camera.aspect < 0.8 && at.up) || at.tilt);
          if (leaving) return;
          (button?.isConnected && button.offsetParent ? button : canvas).focus({ preventScroll: true });
          lastMove = performance.now(); invalidate();
        },
      });
      if (!layer.open) drive?.leave();
      lastMove = performance.now(); invalidate();
    } catch (error) {
      console.error(error);
      drive = null;
      notice('The auto did not load. Please try again.');
    } finally { calling = false; pending = null; busy(''); if (!drive) giveBack(layer); }
  }
  $('#ride').addEventListener('click', goDrive);
  /* ---------- the street by Hawa Mahal comes alive ---------- */
  let lively = null;
  async function enliven() { // once the map is up and the street is there
    while (!stretch?.ready && !dead) await new Promise((done) => setTimeout(done, 500));
    if (dead) return;
    const { createStreetLife } = await code('./street/street.js');
    const others = '#map > :is(button, .panel, .tools, #mini, #hint, #busy, #notice, #pad, #moves, #stats, .credit), #pins button, .talkmark';
    const made = createStreetLife({ crowd, id: 'hawa-mahal', camera, canvas, box: $('#marks'), screen: () => [...document.querySelectorAll(others)], street, announce, shared, phone, vehicles: () => stretch.vehicles });
    scene.add(made.group);
    for (const look of [[true, true], [true, false], [false, false]]) await prepare(...look); // its shaders, for day and night
    lively = made; invalidate();
  }
  // On foot there and not driving, and also with nothing else open
  const aboutThere = () => nav.foot && !nav.flying && nav.street === street && !drive && !script;
  const strolling = () => aboutThere() && !game && !talk && !carding && !calling && !$('#map .sheet:not([hidden])');
  /* ---------- the postcard ---------- */
  let carding = null; // while it is open the map itself rests
  // The map from in front of you or behind you, w by h pixels. Whoever calls copies it at once: the next frame draws over it.
  function take(w, h, { turn, tilt, face }) {
    const me = talk?.you ?? drive?.you ?? nav.me, you = crowd.me, rad = Math.PI / 180, a = turn * rad, d = [-Math.sin(tilt * rad) * Math.sin(a), -Math.cos(tilt * rad), -Math.sin(tilt * rad) * Math.cos(a)];
    const long = game ? 3.9 : 3.3, side = (w > h * 1.1 ? -0.34 : game ? -0.25 : -0.17) * long, up = game ? 0.75 : 0.1, // with the kite a little from above, so that the palace shows over the railing
      eye = [me.x, me.y + 1.6, me.z], to = [Math.cos(a) * side - d[0] * long, up - d[1] * long, -Math.sin(a) * side - d[2] * long];
    let k = 1;
    if (eye[1] + to[1] < me.y + 0.35) k = (0.35 - 1.6) / to[1];
    for (let s = 0.15; s < k; s += 0.05) if (nav.street?.wall?.(eye[0] + to[0] * s, eye[1] + to[1] * s, eye[2] + to[2] * s)) { k = Math.max(0.3, s - 0.1); break; }
    renderer.setPixelRatio(1);
    renderer.setSize(w, h, false);
    shared.uPixel.value = h;
    Object.assign(camera, { aspect: w / h, fov: game ? 60 : 52, near: 0.16 });
    camera.position.set(eye[0] + to[0] * k, eye[1] + to[1] * k, eye[2] + to[2] * k);
    camera.lookAt(camera.position.x + d[0], camera.position.y + d[1], camera.position.z + d[2]);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    Object.assign(you, { x: me.x, z: me.z, vx: 0, vz: 0, on: true, body: true, lookTo: 0, turn: (game ? game.turn + 180 : face ? turn : turn + 180) * rad, pose: game ? 'haul' : 'easy' });
    for (let n = 0; n < 20; n++) you.animate(0.1, 0);
    if (stretch?.ready && stretch.near(camera)) stretch.drive(0, me, camera.position);
    crowd.move(0, { camera, y: me.y, sun: sunUp && sunDir.y > 0.05 ? sunDir.toArray() : null, alone: true });
    game?.paint(h);
    drive?.paint();
    sky.position.copy(camera.position);
    ground.position.set(camera.position.x, 0, camera.position.z);
    setDetail(); lively?.draw(0, aboutThere(), night > 0.05 ? life.traffic : 0); settle();
    renderer.info.reset();
    renderer.render(scene, camera);
    return canvas;
  }
  async function postcard(kite = null, told = null) { // told: after a talk, what to write on it
    if (carding || calling || !nav.foot || !current) return;
    calling = true;
    const button = document.activeElement, map = $('#map'), layer = pending = steps.layer(() => carding?.close?.());
    try {
      busy('Getting the postcard ready…');
      const { createCard } = await code('./postcard/card.js');
      if (!layer.open || !nav.foot || !visible || dead) return;
      self?.hide(); ui.hide(); unfold(false); $('#stats').open = false;
      if (!game && !talk && !drive) nav.lock(true);
      map.classList.add('playing', 'carding');
      lively?.rest();
      carding = {};
      const near = [...live.values()].filter((p) => p === current || Math.hypot(p.at.x - nav.me.x, p.at.z - nav.me.z) < 600).map((p) => p.id);
      carding = await createCard({
        box: $('#postcard'), place: { id: current.id, name: current.name }, near, ms: shownAt, live: mode === 'now', look: game ? { turn: game.turn, tilt: 101 } : talk ? { turn: talk.turn - 20, tilt: 94 } : drive ? { turn: drive.turn, tilt: 104 } : nav.look(), kite, told, narrow: camera.aspect < 1, take, announce,
        onClose() {
          carding = null;
          layer.done();
          map.classList.remove('carding');
          crowd.me.pose = 'easy';
          res = 0; resize();
          if (game) game.focus(); else if (talk) talk.focus(); else if (drive) drive.focus();
          else { map.classList.remove('playing'); nav.lock(false); (button?.isConnected && button.offsetParent ? button : canvas).focus({ preventScroll: true }); }
          lastMove = performance.now(); invalidate();
        },
      });
      if (!layer.open) carding?.close();
    } catch (error) {
      console.error(error);
      carding = null; map.classList.remove('carding'); $('#postcard').hidden = true;
      if (!game && !talk && !drive) { map.classList.remove('playing'); nav.lock(false); }
      res = 0; resize();
      notice('The postcard did not load. Please try again.');
    } finally { calling = false; pending = null; busy(''); if (!carding) layer.done(); }
  }
  $('#card3d').addEventListener('click', () => postcard());
  let changing = null; // how long the last change of place took, until its detail was in and the flight over
  function follow() { // Back or Forward has changed the address
    if (!visible || !ui) return;
    const p = ui.byId.get(new URL(location.href).searchParams.get('place'));
    if (p) go(p, 'url'); else { pending?.done(); chosen = null; ui.hide(); nav.fly(VIEWS.all); }
  }

  /* ---------- tiles ---------- */
  const tiles = new Map(index.tiles.map(([x, y, , bytes]) => [`${x}_${y}`, {
    x, y, bytes, state: 'none', tries: 0,
    middle: new Vector3((x + 0.5) * TILE, 5, -(y + 0.5) * TILE), ball: new Sphere(new Vector3((x + 0.5) * TILE, 5, -(y + 0.5) * TILE), ROUND + 20),
  }]));
  let worker = null, workers = 0;
  const arrived = [], totals = { loaded: 0, count: tiles.size, bytes: 0, memory: 0, slowestTile: 0 };
  let inFlight = 0, firstView = 0;
  const FIRST = Math.ceil(4e5 / TILE ** 2);
  const frustum = new Frustum(), matrix = new Matrix4(), lead = new Vector3(), lastTarget = new Vector3(), pointed = new Vector3();
  let hasPointed = false, reachNow = 1000;

  const tileDone = ({ data: { id, tile, error } }) => {
    inFlight--;
    const t = tiles.get(id);
    if (error) {
      t.state = ++t.tries < 2 ? 'waiting' : 'failed';
      if (t.state === 'waiting') setTimeout(() => { t.state = 'none'; lastStream = 0; stream(); invalidate(); }, 700);
      if (t.state === 'failed') { console.warn('Tile left out:', error); gaps++; cityFailed(); }
    } else arrived.push([t, tile]);
    stream();
    invalidate();
  };
  (function startWorker() {
    worker = new Worker(new URL('./tile-worker.js', import.meta.url));
    worker.onmessage = tileDone;
    worker.onerror = (e) => {
      worker.terminate();
      worker = null;
      if (++workers > 1) { giveUp(new Error(e.message || 'The tile worker did not start')); return; }
      for (const t of tiles.values()) if (t.state === 'loading') t.state = 'none';
      inFlight = 0;
      setTimeout(() => { startWorker(); stream(); invalidate(); }, 700);
    };
  })();

  // Ask for the tiles that can be seen, nearest the point of interest first. The pointer and the direction of travel count a little.
  function stream() {
    const distance = nav.span;
    reachNow = distance > 2300 ? distance * 2.2 : clamp(distance * 2 + 750, 900, 4600);
    if (distance > 2400 || !worker) return; // from that high the old city's tiles add little: none are asked for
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
    const most = firstView ? 6 : FIRST - totals.loaded - gaps; // nothing extra before the first view
    for (const [, id, t] of wanted.slice(0, Math.max(0, most - inFlight))) {
      t.state = 'loading';
      inFlight++;
      worker.postMessage({ id, url: urlOf(`tiles/${id}.bin.gz`), cache: t.tries || t.again ? 'reload' : 'default', tx: t.x, ty: t.y, size: TILE, cell: index.cell, real });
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
  // After a move to another place the tiles left behind are let go, so a long visit holds no more than a short one.
  function letGo() {
    matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(matrix);
    for (const t of tiles.values()) {
      const far = t.middle.distanceTo(camera.position) > reachNow + ROUND * 2;
      if (t.state !== 'ready' || (!far && (frustum.intersectsSphere(t.ball) || t.middle.distanceTo(nav.target) < TILE * 1.2))) continue;
      for (const o of t.objects) { o.removeFromParent(); o.geometry.dispose(); }
      totals.loaded--; totals.memory -= t.held;
      Object.assign(t, { state: 'none', mesh: null, objects: [], held: 0 });
    }
  }
  function addTile([t, data]) {
    const before = totals.memory;
    t.objects = [];
    const at = [t.x * TILE, 0, -t.y * TILE];
    const add = (group, object, scale, ball) => {
      object.position.set(...at);
      object.scale.setScalar(scale);
      object.matrixAutoUpdate = false;
      object.updateMatrix();
      object.geometry.boundingSphere = ball;
      group.add(object);
      t.objects.push(object);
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
    t.state = 'ready'; t.held = totals.memory - before;
    totals.loaded++; totals.bytes += data.bytes; totals.slowestTile = Math.max(totals.slowestTile, data.ms);
    if (t.middle.distanceTo(nav.target) < shadowHalf + ROUND) shadowStale = true;
  }

  // A lamp post or a trunk between the camera and you fades out. Only then are the materials that can do it used: they cost more to draw.
  const clearing = { on: false, ready: false, swapped: [] };
  function seeThrough() {
    const { me, street } = nav, c = camera.position;
    let on = false;
    if (nav.foot && me.body && street?.walk && street.wall) {
      const dx = me.x - c.x, dz = me.z - c.z, n = Math.ceil(Math.hypot(dx, dz) / 0.3);
      for (let k = 0; k < n && !on; k++) on = street.walk.room(c.x + dx * k / n, c.z + dz * k / n) < 0.75;
      for (let k = 0; k < 8 && on; k++) if (street.wall(c.x + Math.cos(k * 0.785) * 0.9, c.y, c.z + Math.sin(k * 0.785) * 0.9)) on = false; // beside a wall it would show the inside
      if (on) { shared.uSelf.value.set(me.x, me.y + 1.2, me.z).applyMatrix4(camera.matrixWorldInverse); shared.uUp.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse); }
    }
    if (on === clearing.on) return;
    if (on && !clearing.ready) { // made ready in the background the first time
      if (clearing.ready === null) return;
      clearing.ready = null;
      const group = new Group(), made = new Set();
      scene.traverse((m) => { if (m.isMesh && m.material.userData?.clear && !made.has(m.material)) { made.add(m.material); const t = new Mesh(m.geometry, m.material.userData.clear()); t.receiveShadow = m.receiveShadow; group.add(t); } });
      renderer.compileAsync(group, camera, scene).then(() => { clearing.ready = true; invalidate(); }, () => {});
      return;
    }
    clearing.on = on;
    if (on) scene.traverse((m) => { if (m.isMesh && m.material.userData?.clear) { const was = m.material, now = was.userData.clear(); clearing.swapped.push([m, was, now]); m.material = now; } });
    else for (const [m, was, now] of clearing.swapped.splice(0)) if (m.material === now) m.material = was; // not over the autos, if their photos came in between
  }

  // The lamps of all tiles in one draw call. Put together again when tiles come or go
  let joined = null, joinedOf = null;
  function joinLamps() {
    const of = lamps.children.map((o) => o.id).join();
    if (of !== joinedOf) {
      joinedOf = of;
      const spots = [], at = new Vector3();
      for (const o of lamps.children) { const { position } = o.geometry.attributes; o.visible = false; o.updateWorldMatrix(true, false); for (let k = 0; k < position.count; k++) spots.push(...at.fromBufferAttribute(position, k).applyMatrix4(o.matrixWorld).toArray()); }
      if (joined) { scene.remove(joined); joined.geometry.dispose(); }
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(spots), 3));
      joined = new Points(g, materials.lamp);
      joined.frustumCulled = false;
      scene.add(joined);
    }
    joined.visible = lamps.visible && joined.geometry.attributes.position.count > 0;
  }

  // While you drive the roads of all tiles are one draw call too, not one a tile. Only the tiles in view are in its index
  let paved = null, pavedOf = '', pavedSeen = '';
  function joinStreets(on) {
    const of = on ? streets.children.map((o) => o.id).join() : '';
    if (of !== pavedOf) {
      pavedOf = of; pavedSeen = '';
      if (paved) { scene.remove(paved); paved.geometry.dispose(); paved = null; }
      for (const o of streets.children) o.visible = !on;
      if (of) {
        const all = streets.children.map((o) => ({ o, p: o.geometry.attributes.position, t: o.geometry.attributes.tint, i: o.geometry.index })), n = all.reduce((sum, { p }) => sum + p.count, 0), at = new Float32Array(n * 3), tint = new Uint8Array(n * 4), index = new Uint32Array(all.reduce((sum, { i }) => sum + i.count, 0));
        const parts = [];
        let k = 0, j = 0;
        for (const { o, p, t, i } of all) {
          parts.push({ from: j, to: j + i.count, ball: o.geometry.boundingSphere.clone().applyMatrix4(o.matrix) });
          for (let e = 0; e < i.count; e++) index[j++] = i.getX(e) + k;
          tint.set(t.array, k * 4);
          for (let e = 0; e < p.count; e++) at.set([p.getX(e) * o.scale.x + o.position.x, p.getY(e), p.getZ(e) * o.scale.z + o.position.z], k++ * 3); // y is not a height but metres along the street (streetMaterial)
        }
        const g = new BufferGeometry();
        g.setAttribute('position', new BufferAttribute(at, 3)); g.setAttribute('tint', new BufferAttribute(tint, 4, true)); g.setIndex(new BufferAttribute(index.slice(), 1));
        paved = Object.assign(new Mesh(g, materials.street), { receiveShadow: true, renderOrder: -3, frustumCulled: false, userData: { index, parts } });
        scene.add(paved);
      }
    }
    if (paved) paved.visible = streets.visible;
  }
  function pavedInView() { // after the frustum is set
    if (!paved) return;
    const { index, parts } = paved.userData, near = parts.filter((p) => frustum.intersectsSphere(p.ball)), seen = near.map((p) => p.from).join();
    if (seen === pavedSeen) return;
    pavedSeen = seen;
    const to = paved.geometry.index;
    let n = 0;
    for (const p of near) { to.array.set(index.subarray(p.from, p.to), n); n += p.to - p.from; }
    to.needsUpdate = true;
    paved.geometry.setDrawRange(0, n);
  }

  // Less detail far away: only the first, larger buildings of each tile are drawn.
  // If the view would still draw too many triangles, the farthest tiles give up detail first.
  const BUDGET = phone ? { view: 100e3, shadow: 60e3, all: 175e3 } : { view: 450e3, shadow: 350e3, all: 760e3 };
  let viewCost = 0, planned = 0, plannedThen = 0; // what the last frame without shadows drew, and what was planned for this one and that one
  function setDetail() {
    const reach = LEVELS[level].reach * (phone ? 1 : 1.7), seen = [];
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    if (real) seeThrough();
    pavedInView();
    stretchCost = stretch ? stretch.detail(camera, frustum, LEVELS[level].reach * (phone && nav.flying ? 0.6 : 1)) : 0;
    let placeCost = crowd?.triangles ?? 0;
    for (const p of live.values()) p.made?.detail?.(camera);
    for (const p of live.values()) if (p.made?.built && p.made.group.visible && p.made.distanceTo(camera.position) < 900) placeCost += p.made.triangles();
    const budget = Math.max(BUDGET.view * (nav.foot ? 0.12 : phone ? 0.35 : 0.4), BUDGET.view - stretchCost - placeCost); // at eye level the street hides most of the city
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
    planned = stretchCost + placeCost + total;
  }
  // Tiles nearest the middle of the view cast shadows, until the shadow budget is spent. A frame that draws the shadows again has
  // less to spend if the view itself is heavy, so that it is not the one frame that stutters.
  function setCasters() {
    const all = phone && drive ? 140e3 : BUDGET.all; // people, traffic and what flies about come on top of it in a ride
    const going = phone && nav.flying && chosen ? hostOf(chosen.id) : null; // in flight on a phone only the place you are going to has shadows
    const view = viewCost + Math.max(0, planned - plannedThen);
    let left = Math.min(BUDGET.shadow, all - view), least = BUDGET.shadow * 0.25;
    const spend = (cost) => { left -= cost; least = clamp(all - view - (spent += cost), 0, least); };
    let spent = 0;
    for (const p of live.values()) if (p.made) spend(p.made.casters((!going || going === p.id) && p.made.distanceTo(shadowMiddle) < shadowHalf * 1.42 + 120));
    if (stretch?.ready) {
      const away = chosen && chosen.id !== 'hawa-mahal', cost = stretch.casters(shadowMiddle, going && away ? -1e4 : phone && away ? shadowHalf * 0.5 : shadowHalf); // from another place its street's shadows cannot be made out
      if (away && view + spent + cost > all) stretch.casters(shadowMiddle, -1e4);
      else spend(phone && view + spent + cost > (drive ? all : 190e3) ? stretch.casters(shadowMiddle, nav.flying ? -1e4 : shadowHalf * 0.4) : cost); // only what is nearest
    }
    left = going ? 0 : Math.max(least, left);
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
  let mode = params.get('time') ?? 'now', night = 0, sunUp = false, drawnSun = null, shownAt = 0; // shownAt: the time whose light is shown
  const times = { sunrise: (t) => t.rise + 30 * 6e4, midday: (t) => t.noon, sunset: (t) => t.set - 25 * 6e4, night: (t) => t.midnight + 21 * 36e5 };
  const atHour = /^(\d\d?):(\d\d)$/.exec(mode); // ?time=01:42 shows that time today, for checking the night street
  if (atHour) times[mode] = (t) => t.midnight + (atHour[1] * 60 + +atHour[2]) * 6e4;
  if (!(mode in times)) mode = 'now';
  function setTime(force) {
    const now = Date.now(), today = sunTimes(now), ms = mode === 'now' ? now : times[mode](today), s = sunAt(ms);
    shownAt = ms;
    $('#when').textContent = mode !== 'now' ? `Preview: ${atHour && mode === params.get('time') ? '' : `${mode}, `}${clock(ms)} today`
      : `Jaipur now: ${clock(now)}. ${now < today.rise ? `Sunrise at ${clock(today.rise)}.` : now < today.set ? `Sunset at ${clock(today.set)}.` : 'The sun has set.'}`;
    $('#clock').lastElementChild.textContent = atHour && mode === params.get('time') ? clock(ms) : `${mode[0].toUpperCase()}${mode.slice(1)}, ${clock(ms)}`;
    if (real) { // people, open shops and traffic follow the hour
      life = { ...builder.lifeAt(hourAt(ms)), hour: hourAt(ms) };
      shared.uOpen.value = life.open;
      if (stretch?.setLife(life)) { shadowStale = true; invalidate(); }
      crowd.setLife(life.crowd);
      for (const p of live.values()) p.made?.setLife?.(life);
    }
    if (!force && drawnSun && Math.abs(s.elevation - drawnSun.elevation) < 0.4 && Math.abs(s.azimuth - drawnSun.azimuth) < 0.6) return;
    if (!force && s.elevation < -13 && drawnSun?.elevation < -13) return; // full night looks the same all night
    drawnSun = s;
    const l = lightAt(s.elevation), up = s.elevation * Math.PI / 180, az = s.azimuth * Math.PI / 180;
    if (real) shared.uLow.value = Math.min(1, Math.max(0, (s.elevation + 1) / 4)) * (1 - Math.min(1, Math.max(0, (s.elevation - 12) / 18)));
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

  let shadowStale = true, shadowHalf = 0, shadowAt = 0, flew = false;
  const shadowMiddle = new Vector3();
  function setShadow(now) {
    const on = LEVELS[level].shadows && sunUp && nav.span < 2600;
    sun.visible = sunUp;
    if (sun.castShadow !== on) { sun.castShadow = on; shadowStale = true; }
    if (!on) return;
    if (flew && !nav.flying) { flew = false; shadowStale = true; invalidate(); return; } // in the next frame: this one already has more detail to draw
    flew = nav.flying;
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

  // Just before a frame: what holds people and vehicles to the ground. The weakest levels do without the vehicles' lamps.
  const settle = () => soft?.draw({ camera, night, low: shared.uLow.value, folk: crowd.folk, street: nav.street, crowd: life.crowd, meshes: stretch?.vehicles, birds: lively?.birds.spots, far: lively?.far.spots, lamps: level < 5, you: !talk?.alone });

  /* ---------- drawing, only when something changed ---------- */
  let level = phone ? 1 : 0, raf = 0, dirty = true, moving = false, lastMove = 0, lastTick = 0, lastStream = 0, visible = false, res = 0, slow = 0, quick = 0;
  let script = null; // the test moves the camera through this
  const travel = new Vector3();
  const invalidate = () => { dirty = true; if (!raf && visible && !lost && !document.hidden) raf = requestAnimationFrame(tick); };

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

  const t0Ready = () => { // about 0.4 square km in place counts as the first view, or the place asked for in the address
    const p = chosen && chosen.id !== 'hawa-mahal' ? chosen : null;
    if (real && !painted && (!stretch || failed.has('hawa-mahal'))) return false;
    if (p) return !!world?.ready && isReady(p.id);
    return isReady('hawa-mahal') && totals.loaded + gaps >= FIRST;
  };
  function tick(now) {
    raf = 0;
    if (lost || dead || carding) return;
    const gap = now - lastTick, wasMoving = moving;
    lastTick = now;
    const dt = Math.min(gap, 50) / 1000;
    if (script) script(now);
    const played = !!game?.frame(dt), changed = [nav.frame(now, dt, !!script), !!script, played, !!talk?.frame(dt), !!drive?.frame(dt)].some(Boolean); // a talk places the camera last
    if (changed) { moving = true; lastMove = now; } else if (moving && now - lastMove > 160) { moving = false; dirty = true; }
    if (wasMoving && moving) { adapt(gap); readout.gap(gap); }
    if (moving) travel.copy(nav.target).sub(lastTarget).divideScalar(Math.max(dt, 0.008)).clampLength(0, 900); else travel.set(0, 0, 0);
    lastTarget.copy(nav.target);
    for (let k = 0; k < (moving || !firstView ? 1 : 3) && arrived.length; k++) { addTile(arrived.shift()); dirty = true; }
    if (now - lastStream > 120 || !moving) { lastStream = now; camera.updateMatrixWorld(); stream(); }
    if (now - lastManage > 400 || !moving) { lastManage = now; manage(); }
    if (changing && !changing.ms && !nav.flying && isReady(changing.id)) { changing.ms = performance.now() - changing.at; busy(''); arrivedAt(ui.byId.get(changing.id)); readout.place?.(changing); lastManage = now; manage(); }

    // Traffic and people move while the view does and for 8 s after, a minute if you are on foot among them. Then they slow to a
    // stop, and nothing is drawn again.
    const cars = !!stretch?.ready && stretch.near(camera), coasting = real && (drives || drive) && (cars || crowd.near(camera)) && firstView && (script || game || talk || drive || !nav.locked) ? clamp((lastMove + (nav.foot ? 61500 : 9500) - now) / 1500, 0, 1) : 0;
    const roll = coasting > 0 && (changed || now - drove > 30);
    const passed = roll ? Math.min(now - drove, 60) / 1000 * coasting : 0;
    if (roll || (!drives && (changed || (lively && !lively.begun && aboutThere())))) lively?.step(passed, dt, { me: talk?.you ?? nav.me, hour: life.hour, here: aboutThere(), free: strolling(), busy: !!marks?.close, calm: reduced.matches });
    else if (!coasting && drove) lively?.rest();
    if (roll) { if (cars) stretch.drive(passed, nav.foot ? nav.me : null, camera.position); drove = now; } else if (!coasting && drove) { drove = 0; dirty = true; }
    const settling = !!crowd && nav.foot && !nav.flying && nav.me.speed === 0 && crowd.me.swing > 0.004; // you put your feet together after a stop
    if (crowd && (dirty || changed || roll || settling)) {
      const { me } = nav, you = crowd.me;
      Object.assign(you, { x: me.x, z: me.z, vx: me.vx, vz: me.vz, turn: (me.turn + 180) * Math.PI / 180, on: me.shown, body: me.body });
      if (nav.foot && !nav.flying) { // your head follows the view
        const off = (((nav.look().turn - me.turn) % 360) + 540) % 360 - 180;
        you.lookTo = $('#self').hidden && Math.abs(off) < 130 ? clamp(off, -60, 60) * Math.PI / 180 : 0;
        if (drive) you.on = you.body = false; // you sit in it
        if (talk) Object.assign(you, { x: talk.you.x, z: talk.you.z, vx: 0, vz: 0, turn: talk.you.turn, body: !talk.alone, lookTo: 0 });
        you.animate(dt, talk ? talk.you.speed : me.speed);
      }
      crowd.move(passed, { camera, y: me.y, sun: sunUp && sunDir.y > 0.05 ? sunDir.toArray() : null });
    }

    if (dirty || changed || roll || settling) {
      dirty = false;
      setRes(moving || coasting ? LEVELS[level].res : Math.min(2, devicePixelRatio));
      dirty = false;
      const distance = nav.foot ? 12 : nav.span, wide = nav.span;
      camera.near = nav.foot ? 0.16 : clamp(distance * 0.04, real ? 0.5 : 2, 40); // on foot a wall can be a hand away
      camera.far = Math.max(9000, reachNow * 1.15);
      camera.updateProjectionMatrix();
      streets.visible = wide < 2600; joinStreets(!!drive);
      lamps.visible = night > 0.05 && wide < 2600; joinLamps();
      world?.tick(now, 1 - night);
      const open = world?.ready ? clamp((wide - 300) / 700, 0, 1) : 0; // with the hills in, high views see farther
      fog.near = wide * (real ? 1.25 : 0.9) + 120; fog.far = reachNow + open * Math.max(0, wide * 2.6 + 2500 - reachNow);
      const t = nav.target, outside = world?.ready && (t.x < -300 || t.x > WIDTH + 300 || t.z > 300 || t.z < -HEIGHT - 300); // no tiles there to hide in haze
      if (outside) { fog.near = Math.max(fog.near, 1200); fog.far = Math.max(fog.far, 7000 + wide * 2); }
      world?.haze(camera.position.x, camera.position.z, fog.far); world?.driving(!!drive, camera.position.x, camera.position.z, fog.far);
      sky.position.copy(camera.position);
      ground.position.set(camera.position.x, 0, camera.position.z);
      setMonument(); setDetail(); setShadow(now); signs.place();
      marks?.draw(nav.me, nav.foot && !nav.flying && !game && !talk && !drive && !carding);
      lively?.draw(dt, aboutThere(), night > 0.05 ? life.traffic : 0); settle();
      renderer.info.reset();
      const before = performance.now(), drewShadows = renderer.shadowMap.needsUpdate;
      renderer.render(scene, camera);
      if (!drewShadows) { viewCost = renderer.info.render.triangles; plannedThen = planned; }
      readout.frame(performance.now() - before, renderer.info.render, renderer.shadowMap.needsUpdate);
      if (!firstView && t0Ready()) { firstView = performance.now() - tapped; lastMove = now; readout.first(firstView); if (!changing || changing.ms) busy(''); if (!changing) announce('The 3D map is open.'); signs.load(); manage(); if (failed.has('hawa-mahal') && (!chosen || chosen.id === 'hawa-mahal')) sayFailed(ui?.byId.get('hawa-mahal')); }
    }
    readout.state({ level, res, shadows: sun.castShadow, moving, totals, inFlight });
    if (moving || coasting || arrived.length || dirty || settling || script || nav.flying) raf ||= requestAnimationFrame(tick);
    else { if (firstView && !inFlight && watch.end === Infinity) watch.end = performance.now(); readout.rest(); }
  }

  /* ---------- buttons ---------- */
  wake = () => { shadowStale = true; lastMove = performance.now(); if (visible) resize(); }; // the graphics are back
  const goTo = { ...VIEWS, ...(real ? builder.VIEWS : {}) };
  $('#home').addEventListener('click', () => nav.fly(current ? arriveOf(current) : chosen ? arriveOf(chosen) : HIDDEN.has('hawa-mahal') ? goTo.all : goTo.hawa));
  $('#walk').hidden = true;
  $('#places').hidden = !real;
  $('#places').addEventListener('click', () => self?.hide(), true);
  $('#walk').addEventListener('click', () => { if (nav.foot) nav.rise(); else nav.down(); });
  if (real) {
    const b = $('#traffic'), show = () => b.setAttribute('aria-pressed', String(drives));
    $('#life').hidden = false;
    show();
    b.addEventListener('click', () => { drives = !drives; lastMove = performance.now(); show(); invalidate(); });
  }
  for (const b of document.querySelectorAll('[data-time]')) {
    b.addEventListener('click', () => { mode = b.dataset.time; markTime(); setTime(true); if ($('.top.open')) { announce($('#when').textContent); unfold(false); $('#clock').focus({ preventScroll: true }); } });
  }
  const markTime = () => { for (const b of document.querySelectorAll('[data-time]')) b.setAttribute('aria-pressed', String(b.dataset.time === mode)); };
  // On a phone the times are behind one button
  const unfold = (on) => { $('.top').classList.toggle('open', on); $('#clock').setAttribute('aria-expanded', String(on)); };
  $('#clock').addEventListener('click', () => { unfold(!$('.top.open')); if ($('.top.open')) $('#stats').open = false; });
  $('.top').addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('.top.open')) { unfold(false); $('#clock').focus({ preventScroll: true }); e.stopPropagation(); } });
  canvas.addEventListener('pointerdown', () => unfold(false));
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
  // Every way to move, as buttons, for people who cannot drag or use a keyboard. A press keeps going, a click takes a step.
  for (const b of document.querySelectorAll('[data-move]')) {
    const keysOf = () => ({ ahead: ['ArrowUp'], back: ['ArrowDown'], left: ['a'], right: ['d'], up: nav.foot ? ['PageUp'] : ['Shift', 'ArrowDown'], down: nav.foot ? ['PageDown'] : ['Shift', 'ArrowUp'] })[b.dataset.move];
    let keys = [], timer = 0;
    const hold = (on) => { clearTimeout(timer); for (const k of keys) nav.hold(k, on); if (!on) keys = []; };
    b.addEventListener('pointerdown', () => { hold(false); keys = keysOf(); hold(true); });
    for (const name of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(name, () => { if (keys.length) timer = setTimeout(() => hold(false), 140); }); // so that a quick tap still moves
    b.addEventListener('click', (e) => { if (e.detail) return; hold(false); keys = keysOf(); hold(true); timer = setTimeout(() => hold(false), 400); }); // from the keyboard or a screen reader
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  $('#movers').addEventListener('click', (e) => { const on = $('#moves').hidden; $('#moves').hidden = !on; e.currentTarget.setAttribute('aria-pressed', String(on)); if (on) { $('#stats').open = false; $('#moves button').focus({ preventScroll: true }); } });
  $('#tests').hidden = !params.has('test') && !params.has('debug'); // the speed test and its numbers, for us
  new ResizeObserver(() => { if (visible) resize(); }).observe(canvas);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { setTime(); invalidate(); } });

  const readout = createReadout({ renderer, totals, watch });
  const api = {
    get dead() { return dead; }, failed,
    place: nav.place, look: nav.look, fly: nav.fly, nav, VIEWS: goTo, invalidate, setTime: (m) => { mode = m; markTime(); setTime(true); },
    script: (f) => { script = f; invalidate(); }, settled: () => !raf && !inFlight && !arrived.length,
    mode: () => mode, lock: (on) => { nav.lock(on); lastMove = performance.now(); invalidate(); }, resetQuality: () => { level = phone ? 1 : 0; slow = quick = 0; },
    info: () => ({ look: real ? 'real' : 'old', phone, level, res, pixels: [canvas.width, canvas.height], totals }), readout,
    places: {
      go: (id, how = 'list') => go(ui.byId.get(id), how), follow, overview: () => $('#places').click(), current: () => current?.id ?? null, live: () => [...live.keys()],
      built: (id) => (id === 'hawa-mahal' ? !!stretch?.ready : builtPlace(id)), changing: () => changing, world: () => world,
      fly, kite: () => game, meet, talk: () => talk, goDrive, drive: () => drive, lively: () => lively, traffic: () => stretch, postcard: () => carding, crowd, triangles: () => (crowd?.triangles ?? 0) + [...live.values()].reduce((t, p) => t + (p.made?.triangles() ?? 0), 0),
    },
  };
  let timer = 0;
  $('#bench').addEventListener('click', async (e) => {
    const button = e.currentTarget;
    button.disabled = true;
    try { const { runTest } = await import('./test-run.js'); await runTest(api); } finally { button.disabled = false; }
  });
  for (const type of ['keydown', 'pointerdown']) addEventListener(type, () => document.documentElement.classList.toggle('keys', type === 'keydown'), true);
  $('#stats').addEventListener('toggle', () => readout.rest());
  if (params.has('debug')) window.jaipur = Object.assign(api, { scene, camera, renderer });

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
    // three asks the browser about a shader when something first wears it, and the frame waits for the answer: 0.2 s when the first
    // lake came into view halfway through a ride. So all of them are asked about here.
    return ready.then(() => { for (const program of renderer.info.programs) program.getUniforms(); });
  };
  const looks = [[true, true], [true, false], [false, false]];
  setTime(true);
  sun.visible = sunUp;
  sun.castShadow = sunUp && LEVELS[level].shadows;
  const now1 = looks.findIndex(([lit, shadows]) => lit === sun.visible && shadows === sun.castShadow);
  const breathe = () => new Promise((done) => setTimeout(done)); // lets the page react between the larger jobs
  await breathe();
  await prepare(...looks.splice(now1, 1)[0]);
  await breathe();
  const data = await getPlaces, asked = params.get('place');
  if (data) ui = createPlaces({ data, hidden: HIDDEN, failed: (id) => failed.has(hostOf(id)), camera, canvas, onKite: KITES ? fly : null, onTalk: TALKS ? meet : null, onDrive: DRIVES ? goDrive : null, onGo: go, onOverview: () => { pending?.done(); chosen = null; steps.place(true, () => urlFor(null)); nav.fly(VIEWS.all); } });
  const first = ui?.byId.get(asked) ?? (HIDDEN.has('hawa-mahal') ? ui?.places.find((p) => isBuilt(p.id)) : null);
  if (first && first.id !== 'hawa-mahal') { await worldLoad; go(first, 'first'); } else nav.place(goTo[params.get('view')] ?? goTo.hawa);
  open();
  if (real && !stretch) paint();
  setMonument();
  await breathe();
  (async () => {
    while (!firstView && !dead) await new Promise((done) => setTimeout(done, 200));
    if (dead) return;
    for (const look of looks) await prepare(...look);
    for (const m of warm.children) m.geometry.dispose();
    if (LIVELY && stretch) enliven().catch((error) => console.warn(error)); // the street does without
  })();

  markTime();
  return Object.assign(api, {
    hide() {
      if (!visible) return;
      visible = false;
      pending?.done();
      leaving = true; carding?.close?.(); game?.leave(); talk?.end(); drive?.leave(); leaving = false;
      clearInterval(timer); cancelAnimationFrame(raf); raf = 0; nav.stop();
    },
    show() {
      visible = true;
      resize();
      setTime(true);
      clearInterval(timer);
      timer = setInterval(() => { if (!document.hidden) setTime(); }, 30000);
      invalidate();
    },
  });
}
