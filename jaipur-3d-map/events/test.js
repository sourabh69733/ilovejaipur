// The test page: a plain road on the real route, a stand-in auto that drives itself, and a button for each event. Not linked from
// anywhere. ?event=baraat starts with that one, ?ride with a whole ride, &night, &calm, &phone and &bare (no buttons) as they say.
// Left and right or a drag steer, S or Space brake, H is the horn. test on the console is what the check uses.
import { WebGLRenderer, Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, Fog, Color, Mesh, MeshLambertMaterial, BufferGeometry, BufferAttribute, DoubleSide, ACESFilmicToneMapping } from '../vendor/three-0.187.0.c1c8ac9e.min.js';
import { createRoute } from '../drive/route.js';
import { createEvents } from './events.js';
import { createStandIn } from './stand-in.js';
import { createSkin, createCopies, lent } from './skin.js';
import { Kit } from './kit.js';
import { EDGE } from './common.js';

const asks = new URLSearchParams(location.search), has = (k) => asks.has(k), $ = (q) => document.querySelector(q);
const canvas = $('#view'), phone = has('phone') || matchMedia('(pointer: coarse)').matches, calm = has('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches, night = has('night');
if (has('bare')) document.body.className = 'bare';
const renderer = new WebGLRenderer({ canvas, antialias: true, stencil: true });
renderer.toneMapping = ACESFilmicToneMapping;
const scene = new Scene(), camera = new PerspectiveCamera(52, 1, 0.16, 900), shared = { uNight: { value: night ? 1 : 0 } };
scene.background = new Color(night ? '#1A1C2A' : '#BFD0DE'); scene.fog = new Fog(night ? '#1A1C2A' : '#D6DADA', 90, 420);
scene.add(new HemisphereLight(night ? '#5C6890' : '#CBD8E8', night ? '#5A4A40' : '#BFA896', night ? 1.25 : 3));
const sun = new DirectionalLight('#FFF0DC', night ? 0 : 4.6); sun.position.set(40, 80, 30); scene.add(sun);

/* ---------- a plain road along the route ---------- */
const route = createRoute();
function strip(from, to, y, colour, dash = 0) { // from and to: metres across, by place
  const p = [], c = [], i = [], tone = new Color(colour), n = Math.ceil(route.length / 2);
  for (let k = 0; k <= n; k++) { const s = k * route.length / n; for (const f of [from, to]) { const [u, v] = route.at(s, f(s)); p.push(v, y, -u); c.push(tone.r, tone.g, tone.b); } if (k < n && (!dash || k % dash === 0)) { const o = k * 2; i.push(o, o + 1, o + 3, o, o + 3, o + 2); } }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(c), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(p.map((_, k) => (k % 3 === 1 ? 1 : 0))), 3)); g.setIndex(i);
  const m = new Mesh(g, new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })); m.frustumCulled = false; scene.add(m);
}
const left = (s) => route.sides(s)[0] - EDGE, right = (s) => route.sides(s)[1] + EDGE;
strip((s) => left(s) - 60, (s) => right(s) + 1.4, -0.05, '#8F7F6E'); strip((s) => left(s) - 5, (s) => left(s) - 0.25, 0.12, '#B9A58E'); strip((s) => left(s) - 0.25, left, 0.14, '#CFC3B2');
strip(left, right, 0, '#4B4B4E'); strip((s) => left(s) + 0.35, (s) => left(s) + 0.45, 0.012, '#D8D5CC'); strip((s) => right(s) - 0.45, (s) => right(s) - 0.35, 0.012, '#D8D5CC'); strip(() => -0.06, () => 0.06, 0.012, '#D8D5CC', 3); strip(right, (s) => right(s) + 1.4, 0.16, '#C79A78');

/* ---------- the stand-in auto ---------- */
const K = new Kit(), green = '#2E6B43', yellow = '#E0B62C';
for (const e of [-1, 1]) K.wheel(-0.8, e * 0.58, 0.24, 0.06); K.wheel(1.1, 0, 0.24, 0.05);
K.hull([[-1.32, 0.3, 0.64], [-1.34, 0.98, 0.68], [0.4, 0.9, 0.66], [0.55, 0.3, 0.6]], green); K.hull([[0.5, 0.3, 0.5], [0.72, 1.02, 0.52], [1.14, 0.98, 0.36], [1.32, 0.45, 0.26]], green); K.hull([[-1.36, 1.5, 0.66], [-1.2, 1.74, 0.6], [0.55, 1.78, 0.6], [0.8, 1.6, 0.64]], yellow);
K.hull([[-1.34, 0.98, 0.68], [-1.36, 1.5, 0.66], [-0.75, 1.55, 0.66], [-0.6, 0.98, 0.68]], yellow); K.box(-1.38, -1.34, 1.1, 1.42, -0.36, 0.36, '#1D1D1F'); for (const e of [-1, 1]) { K.box(0.72, 0.78, 1.0, 1.62, e * 0.6 - 0.03, e * 0.6 + 0.03, yellow); K.box(-1.36, -1.33, 0.55, 0.72, e * 0.5 - 0.07, e * 0.5 + 0.07, '#C01818', { code: 7 }); }
const own = createCopies(K.out(), createSkin(lent(shared), { value: 0 }), 1); scene.add(own.mesh);

/* ---------- driving ---------- */
let seed = +(asks.get('seed') ?? 0); const rnd = seed ? () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; } : Math.random;
const events = createEvents({ route, rnd, calm, phone, shared, keep: has('ride') ? undefined : [], odds: has('rare') ? 1 : undefined });
scene.add(events.group);
const WHERE = { cow: 200, baraat: 200, convoy: 225, pothole: 200, scooter: 190, erickshaw: 200, monkey: 210, cab: 190 };
let rides = +(asks.get('nth') ?? 0); // ?nth=1: the first ride of the visit, and one more each time. Without it every kind comes
let auto = createStandIn({ route, stops: has('ride') }), riding = has('ride'), steer = 0, brake = false, thumb = null, view = 0, hold = 0, shownFor = 0, rolled = 0, running = true;
const say = (text) => { $('#said').textContent = text; shownFor = 3; };
function begin(kind) { // a ride, or one event on a straight piece of road
  events.begin(rides && kind === 'ride' ? { ride: rides++ } : {}); riding = kind === 'ride';
  auto = createStandIn({ route, stops: riding }); steer = 0;
  if (!riding) { const [u, v, h] = route.at(WHERE[kind], 0); Object.assign(auto.me, { s: WHERE[kind], d: 0, u, v, h, speed: 7 }); events.start(kind, auto.me); }
  for (const b of $('#kinds').children) b.setAttribute('aria-pressed', String(b.textContent === kind));
  wake();
}
for (const kind of ['ride', ...events.kinds]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = kind; b.onclick = () => begin(kind); $('#kinds').append(b); }
const keys = { ArrowLeft: -1, a: -1, ArrowRight: 1, d: 1 };
addEventListener('keydown', (e) => { if (keys[e.key]) steer = keys[e.key]; else if (e.key === 's' || (e.key === ' ' && e.target.tagName !== 'BUTTON')) brake = true; else if (e.key === 'h' && !e.repeat) events.horn(); });
addEventListener('keyup', (e) => { if (keys[e.key] === steer) steer = 0; if (e.key === 's' || e.key === ' ') brake = false; });
canvas.onpointerdown = (e) => { thumb = e.clientX; canvas.setPointerCapture(e.pointerId); }; canvas.onpointermove = (e) => { if (thumb !== null) steer = Math.max(-1, Math.min(1, (e.clientX - thumb) / 62)); }; canvas.onpointerup = canvas.onpointercancel = () => { thumb = null; steer = 0; };
$('#slow').onpointerdown = () => { brake = true; }; for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { brake = false; }); $('#hoot').onclick = () => events.horn();

function step(dt) {
  const { me } = auto;
  auto.step(dt, { to: me.d + steer * 2, brake: brake || hold > 0, careful: true }, events.boxes);
  events.step(dt, me);
  for (const s of events.said) say(s.moment);
  if (shownFor > 0 && (shownFor -= dt) <= 0) $('#said').textContent = '';
}
function look(dt) { // as drive/drive.js does it
  const { me } = auto, tall = camera.aspect < 0.8, back = tall ? 6.6 : 5.9, high = (tall ? 3.5 : 2.95) + events.lift * 0.4;
  view += Math.atan2(Math.sin(me.h - view), Math.cos(me.h - view)) * Math.min(1, dt * 4);
  const u = me.u - Math.cos(view) * back, v = me.v - Math.sin(view) * back, lead = 7;
  camera.position.set(v, high, -u); camera.fov = tall ? 66 : 52; camera.updateProjectionMatrix();
  camera.lookAt(me.v + Math.sin(view) * lead, tall ? 0.75 : 1.05, -(me.u + Math.cos(view) * lead));
  rolled += me.speed * dt / 0.24;
  own.begin(); own.add(me, events.lift, [rolled, 0, me.speed < 6 ? 1 : 0.1, 0], [1, 1, 1, 0], 1, events.lift * 0.12); own.end();
}
const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false); camera.aspect = w / h; wake(); };
let last = 0, asked = 0;
const frame = (now) => { asked = 0; const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; if (!running) return; step(dt); look(dt); renderer.render(scene, camera); if (!auto.done) wake(); };
function wake() { if (!asked && running) asked = requestAnimationFrame(frame); }
addEventListener('resize', size);
await events.ready;
view = auto.me.h; size(); begin(events.kinds.includes(asks.get('event')) ? asks.get('event') : 'ride'); view = auto.me.h;
// For the check: stop the clock, go on by hand, and count
window.test = { events, get auto() { return auto; }, route, renderer, begin(kind) { begin(kind); view = auto.me.h; }, stop() { running = false; }, go() { running = true; wake(); }, hold(on) { hold = on ? 1 : 0; }, steer(way) { steer = way; }, step, draw(dt = 0.016) { look(dt); renderer.render(scene, camera); return renderer.info.render; }, scene, camera };
