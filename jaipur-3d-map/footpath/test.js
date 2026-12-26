// The test page: the real street (real/stretch.js) with the stalls on its footpaths, and an auto you drive over them. Not linked from
// anywhere. A button for each stall puts you before one. ?kind=pots starts there, ?nth=1 as in the first ride of a visit, ?events with
// a ride's events too, &night, &calm, &phone and &bare (no buttons) as they say. Arrows or a drag steer, Up is gas, Down or Space brakes.
import { WebGLRenderer, Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, Fog, Color, Frustum, Matrix4 } from '../vendor/three-0.187.0.c1c8ac9e.min.js';
import { createStretch, STREET, loadPictures } from '../real/stretch.js';
import { shared } from '../real/look.js';
import { createRoute } from '../drive/route.js';
import { createEvents } from '../events/events.js';
import { createSkin, createCopies, lent } from '../events/skin.js';
import { Kit } from '../events/kit.js';
import { createFootpath } from './footpath.js';
import { createStandIn } from './stand-in.js';
import { STALLS } from './stalls.js';

const asks = new URLSearchParams(location.search), has = (k) => asks.has(k), $ = (q) => document.querySelector(q);
const canvas = $('#view'), phone = has('phone') || matchMedia('(pointer: coarse)').matches, calm = has('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches, night = has('night');
if (has('bare')) document.body.className = 'bare';
const renderer = new WebGLRenderer({ canvas, antialias: true, stencil: true }); renderer.toneMapping = 4;
const scene = new Scene(), camera = new PerspectiveCamera(52, 1, 0.16, 900); shared.uNight.value = night ? 1 : 0;
scene.background = new Color(night ? '#1A1C2A' : '#BFD0DE'); scene.fog = new Fog(night ? '#1A1C2A' : '#D6DADA', 90, 420);
scene.add(new HemisphereLight(night ? '#5C6890' : '#CBD8E8', night ? '#5A4A40' : '#BFA896', night ? 1.25 : 3));
const sun = new DirectionalLight('#FFF0DC', night ? 0 : 4.6); sun.position.set(40, 80, 30); scene.add(sun);
let loaded; const ready = new Promise((yes, no) => { loaded = [yes, no]; });
const stretch = createStretch({ renderer, phone, onReady: () => loaded[0](), onPhoto() {}, onError: (e) => loaded[1](e) });
stretch.group.position.set(0, 0, 0); stretch.group.rotation.y = 0; scene.add(stretch.group); // the street's own metres are the page's
await ready; if (!has('plain')) await stretch.loadPhotos();
stretch.lend(); // without its traffic
const at = (f) => (u, v) => f(...STREET.world(u, v)), ground = { room: at((x, z) => STREET.walk.room(x, z)), height: at((x, z) => STREET.walk.height(x, z)) };

let seed = +(asks.get('seed') ?? 0); const rnd = seed ? () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; } : Math.random;
const route = createRoute(), events = has('events') ? createEvents({ route, rnd, calm, phone, shared }) : null;
const meshes = stretch.group.children.filter((m) => /ikes/.test(m.userData.layer ?? ''));
const footpath = createFootpath({ ground, rnd, calm, phone, shared, bikes: { meshes, standing: stretch.standing }, alone: !events, odds: has('rare') ? 1 : undefined });
stretch.group.add(footpath.group); if (events) stretch.group.add(events.group);
let rides = +(asks.get('nth') ?? 0);
const auto = createStandIn({ ground, bikes: footpath.bikes.bikes }), { me } = auto;

/* ---------- the stand-in auto, as on the test page of the events ---------- */
const K = new Kit(), green = '#2E6B43', yellow = '#E0B62C';
for (const e of [-1, 1]) K.wheel(-0.8, e * 0.58, 0.24, 0.06); K.wheel(1.1, 0, 0.24, 0.05);
K.hull([[-1.32, 0.3, 0.64], [-1.34, 0.98, 0.68], [0.4, 0.9, 0.66], [0.55, 0.3, 0.6]], green); K.hull([[0.5, 0.3, 0.5], [0.72, 1.02, 0.52], [1.14, 0.98, 0.36], [1.32, 0.45, 0.26]], green); K.hull([[-1.36, 1.5, 0.66], [-1.2, 1.74, 0.6], [0.55, 1.78, 0.6], [0.8, 1.6, 0.64]], yellow);
K.hull([[-1.34, 0.98, 0.68], [-1.36, 1.5, 0.66], [-0.75, 1.55, 0.66], [-0.6, 0.98, 0.68]], yellow); K.box(-1.38, -1.34, 1.1, 1.42, -0.36, 0.36, '#1D1D1F'); for (const e of [-1, 1]) { K.box(0.72, 0.78, 1.0, 1.62, e * 0.6 - 0.03, e * 0.6 + 0.03, yellow); K.box(-1.36, -1.33, 0.55, 0.72, e * 0.5 - 0.07, e * 0.5 + 0.07, '#C01818', { code: 7 }); }
const own = createCopies(K.out(), createSkin(lent(shared), { value: 0 }), 1); stretch.group.add(own.mesh);

/* ---------- driving ---------- */
let wheel = 0, gas = has('bare') ? 1 : 0.6, brake = false, thumb = null, view = 0, shownFor = 0, rolled = 0, running = true, bill = 0;
function begin(kind, from = 15, speed = 9) { // so many metres before a stall of that kind, along the shops
  footpath.begin(rides ? { ride: rides++ } : {}); events?.begin({ seconds: 60 }); bill = 0; wheel = 0;
  if (kind === 'scooters') { const row = footpath.bikes.bikes.filter((b) => b.u > 180 && b.v < 0).sort((a, b) => a.u - b.u)[0]; auto.put(row.u - from, row.v, 0, speed); } else {
    const fits = footpath.sums.stalls.filter((q) => q.kind === kind), clear = (q, way) => { const h = q.h + way * Math.PI / 2; for (let m = 0; m <= from; m += 0.5) if (!auto.free(q.u - Math.cos(h) * m, q.v - Math.sin(h) * m, h)) return false; return true; };
    const [s, way] = fits.flatMap((q) => [[q, 1], [q, -1]]).find(([q, w]) => clear(q, w)) ?? [fits[0] ?? footpath.sums.stalls[0], 1], h = s.h + way * Math.PI / 2; auto.put(s.u - Math.cos(h) * from, s.v - Math.sin(h) * from, h, speed);
  }
  view = me.h; for (const b of $('#kinds').children) b.setAttribute('aria-pressed', String(b.textContent === kind));
  wake();
}
for (const kind of [...Object.keys(STALLS), 'scooters']) { const b = document.createElement('button'); b.type = 'button'; b.textContent = kind; b.onclick = () => { b.blur(); begin(kind); }; $('#kinds').append(b); }
const keys = { ArrowLeft: -1, a: -1, ArrowRight: 1, d: 1 };
addEventListener('keydown', (e) => { if (keys[e.key]) wheel = keys[e.key]; else if (/^(ArrowUp|w)$/.test(e.key)) gas = 1; else if (/^(ArrowDown|s| )$/.test(e.key)) brake = true; });
addEventListener('keyup', (e) => { if (keys[e.key] === wheel) wheel = 0; else if (/^(ArrowUp|w)$/.test(e.key)) gas = 0.6; else brake = false; });
canvas.onpointerdown = (e) => { thumb = e.clientX; canvas.setPointerCapture(e.pointerId); }; canvas.onpointermove = (e) => { if (thumb !== null) wheel = Math.max(-1, Math.min(1, (e.clientX - thumb) / 62)); }; canvas.onpointerup = canvas.onpointercancel = () => { thumb = null; wheel = 0; };
$('#slow').onpointerdown = () => { brake = true; }; for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { brake = false; });
function step(dt) {
  auto.step(dt, { gas, brake, wheel }, footpath.left);
  const p = route.find(me.u, me.v); me.s = route.wrap(p.s); me.d = p.d;
  footpath.step(dt, me, view); events?.step(dt, me, [], footpath.guests);
  for (const s of footpath.said) { $('#said').textContent = `${s.moment.slice(9)}  ₹${footpath.bill}`; shownFor = 2.5; }
  if (shownFor > 0 && (shownFor -= dt) <= 0) $('#said').textContent = '';
}
const seen = new Frustum(), both = new Matrix4();
function look(dt) { // as drive/drive.js does it
  const tall = camera.aspect < 0.8, back = tall ? 6.6 : 5.9, high = tall ? 3.5 : 2.95; view += Math.atan2(Math.sin(me.h - view), Math.cos(me.h - view)) * Math.min(1, dt * 4);
  camera.position.set(me.v - Math.sin(view) * back, high, -(me.u - Math.cos(view) * back)); camera.fov = tall ? 66 : 52; camera.updateProjectionMatrix(); camera.lookAt(me.v + Math.sin(view) * 7, tall ? 0.75 : 1.05, -(me.u + Math.cos(view) * 7)); camera.updateMatrixWorld();
  rolled += me.speed * dt / 0.24; own.begin(); own.add(me, 0, [rolled, 0, me.speed < 6 ? 1 : 0.1, 0], [1, 1, 1, 0]); own.end();
  stretch.detail(camera, seen.setFromProjectionMatrix(both.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), 1);
}
const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false); camera.aspect = w / h; wake(); };
let last = 0, asked = 0;
const frame = (now) => { asked = 0; const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; if (!running) return; step(dt); look(dt); renderer.render(scene, camera); wake(); };
function wake() { if (!asked && running) asked = requestAnimationFrame(frame); }
addEventListener('resize', size);
await footpath.ready; if (events) await events.ready;
size(); begin(asks.get('kind') ?? 'chai');
// For the check: stop the clock, go on by hand, and count
window.test = { footpath, events, auto, ground, route, renderer, scene, camera, begin, step, reseed(to) { seed = to; }, stop() { running = false; }, go() { running = true; wake(); }, drive(o) { if ('wheel' in o) wheel = o.wheel; if ('gas' in o) gas = o.gas; if ('brake' in o) brake = o.brake; }, draw(dt = 0.016) { look(dt); renderer.render(scene, camera); return renderer.info.render; } };
