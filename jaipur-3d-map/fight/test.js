// The test page: a piece of road, two vehicles that have just hit each other, and the fight. Not linked from anywhere.
// ?kind=car starts with that one, &phone, &calm, &night, &shareef and &seed=5 as they say. test on the console is what the check uses.
import { WebGLRenderer, Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, Fog, Color, Mesh, MeshLambertMaterial, BufferGeometry, BufferAttribute, DoubleSide, Group, ACESFilmicToneMapping } from '../vendor/three-0.187.0.c1c8ac9e.min.js';
import { createFight } from './fight.js';

const asks = new URLSearchParams(location.search), has = (k) => asks.has(k), $ = (q) => document.querySelector(q);
const canvas = $('#view'), menu = $('#menu'), phone = has('phone') || matchMedia('(pointer: coarse)').matches, calm = has('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches, night = has('night');
const renderer = new WebGLRenderer({ canvas, antialias: true, stencil: true });
renderer.toneMapping = ACESFilmicToneMapping;
const scene = new Scene(), camera = new PerspectiveCamera(52, 1, 0.16, 300);
scene.background = new Color(night ? '#1A1C2A' : '#BFD0DE'); scene.fog = new Fog(night ? '#1A1C2A' : '#D6DADA', 40, 160);
scene.add(new HemisphereLight(night ? '#5C6890' : '#CBD8E8', night ? '#5A4A40' : '#BFA896', night ? 1.25 : 3));
const sun = new DirectionalLight('#FFF0DC', night ? 0 : 4.6); sun.position.set(-30, 60, 40); scene.add(sun);

/* ---------- boxes, for the road, the houses and the two vehicles ---------- */
const material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
class Boxes {
  p = []; n = []; c = []; i = [];
  add(x0, x1, y0, y1, z0, z1, hex, slant = 0) { // slant: how much shorter the top is at each end
    const { r, g, b } = new Color(hex), q = (x, y, z) => [y === y1 ? x + (x === x0 ? slant : -slant) : x, y, z];
    for (const [n, ...f] of [[[0, 1, 0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]], [[1, 0, 0], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [[-1, 0, 0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [[0, 0, 1], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [[0, 0, -1], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]]]) { const o = this.p.length / 3; for (const at of f) { this.p.push(...q(...at)); this.n.push(...n); this.c.push(r, g, b); } this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    return this;
  }
  wheels(list, r = 0.3) { for (const [x, z] of list) this.add(x - r, x + r, 0, r * 2, z - 0.06, z + 0.06, '#1C1C1E', r * 0.35); return this; }
  mesh() { const g = new BufferGeometry(); for (const [name, l] of [['position', this.p], ['normal', this.n], ['color', this.c]]) g.setAttribute(name, new BufferAttribute(new Float32Array(l), 3)); g.setIndex(this.i); return new Mesh(g, material); }
}
const town = new Boxes().add(-90, 90, -0.2, 0, -40, 40, '#4B4B4E').add(-90, 90, 0, 0.012, 3.9, 4.0, '#D8D5CC').add(-90, 90, 0, 0.16, -9, -6, '#B9A58E').add(-90, 90, 0, 0.16, 11, 14, '#B9A58E');
for (let k = -9; k < 9; k++) for (const [z0, z1, face] of [[-18, -9, -9], [14, 23, 14]]) { town.add(k * 10, k * 10 + 9.9, 0, 8 + (k * 7 % 3), z0, z1, ['#C4735C', '#BE6B55', '#CB7E66'][(k + 9) % 3]); const e = face < 0 ? 0.03 : -0.03; for (let j = 0; j < 3; j++) { town.add(k * 10 + 0.8 + j * 3, k * 10 + 3 + j * 3, 0.2, 2.6, Math.min(face, face + e), Math.max(face, face + e), ['#3C4A52', '#5A3B30', '#2F5A50'][j]); town.add(k * 10 + 1.3 + j * 3, k * 10 + 2.5 + j * 3, 4.2, 6, Math.min(face, face + e), Math.max(face, face + e), '#F0DCC4'); } town.add(k * 10 + 0.3, k * 10 + 9.6, 2.7, 3.3, Math.min(face, face + e * 4), Math.max(face, face + e * 4), '#EFE6D6'); }
scene.add(town.mesh());
const auto = (green, yellow) => new Boxes().wheels([[-0.8, -0.58], [-0.8, 0.58], [1.05, 0]], 0.24).add(-1.3, 0.6, 0.28, 0.95, -0.66, 0.66, green).add(0.6, 1.3, 0.3, 0.98, -0.42, 0.42, green, 0.1).add(-1.32, -0.7, 0.95, 1.6, -0.64, 0.64, yellow).add(-1.34, 0.85, 1.6, 1.78, -0.66, 0.66, yellow, 0.12).add(0.7, 0.76, 0.95, 1.6, -0.6, -0.54, yellow).add(0.7, 0.76, 0.95, 1.6, 0.54, 0.6, yellow).mesh();
const scooter = (hex) => new Boxes().wheels([[-0.6, 0], [0.62, 0]], 0.25).add(-0.9, 0.05, 0.4, 0.75, -0.17, 0.17, hex, 0.08).add(0.3, 0.45, 0.3, 1.0, -0.2, 0.2, hex).add(-0.8, 0.1, 0.75, 0.82, -0.15, 0.15, '#232326').add(0.32, 0.4, 1.0, 1.06, -0.33, 0.33, '#232326').mesh();
const VEHICLES = {
  car: { long: 1.96, wide: 0.85, mesh: new Boxes().wheels([[-1.2, -0.78], [-1.2, 0.78], [1.2, -0.78], [1.2, 0.78]]).add(-1.96, 1.96, 0.3, 0.85, -0.85, 0.85, '#F4F4F2', 0.06).add(-1.3, 0.9, 0.85, 1.42, -0.74, 0.74, '#1B2228', 0.35).add(-0.9, 0.5, 1.42, 1.47, -0.7, 0.7, '#F4F4F2').mesh() },
  scooter: { long: 0.95, wide: 0.36, mesh: scooter('#6C8FB5') }, scooter2: { long: 0.95, wide: 0.36, mesh: scooter('#C2185B') }, auto: { long: 1.32, wide: 0.7, mesh: auto('#2E6B43', '#E0B62C') },
  erickshaw: { long: 1.4, wide: 0.55, mesh: new Boxes().wheels([[-0.82, -0.46], [-0.82, 0.46], [1.1, 0]], 0.25).add(-1.3, 0.9, 0.35, 0.72, -0.52, 0.52, '#C8372D').add(-1.3, -1.2, 0.72, 1.75, -0.5, 0.5, '#A33A32').add(-1.4, 0.9, 1.75, 1.86, -0.56, 0.56, '#C8372D').add(0.7, 0.75, 0.7, 1.75, -0.5, -0.45, '#B9BDC1').add(0.7, 0.75, 0.7, 1.75, 0.45, 0.5, '#B9BDC1').mesh() },
  rickshaw: { long: 1.35, wide: 0.5, mesh: new Boxes().wheels([[-0.7, -0.45], [-0.7, 0.45], [1.0, 0]], 0.34).add(-1.1, -0.2, 0.6, 0.8, -0.42, 0.42, '#2458B8').add(-1.15, -1.05, 0.8, 1.9, -0.45, 0.45, '#2458B8').add(-1.15, 0, 1.9, 1.96, -0.47, 0.47, '#2458B8').add(-0.2, 1.0, 0.6, 0.66, -0.03, 0.03, '#2A2C2F').add(0.1, 0.4, 0.9, 0.96, -0.08, 0.08, '#2A2C2F').mesh() },
};
for (const { mesh } of Object.values(VEHICLES)) { mesh.visible = false; scene.add(mesh); }
const own = new Group(); own.add(auto('#2E6B43', '#E8C23A')); scene.add(own);
const put = (mesh, o) => { mesh.position.set(o.v, 0, -o.u); mesh.rotation.y = Math.PI / 2 - o.h; };

/* ---------- a crash, and what comes after ---------- */
let seed = +(asks.get('seed') ?? 0); const rnd = seed ? () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; } : Math.random;
const free = (u, v) => u > -10.6 && u < 5.6; // the road and its edges
const fight = createFight({ rnd, calm, phone, mode: has('shareef') ? 'shareef' : 'full', shared: { uNight: { value: night ? 1 : 0 } }, free });
scene.add(fight.group); document.body.append(fight.panel);
const ANGLES = [[-Math.PI / 2, 0.35], [-Math.PI / 2, -0.4], [-Math.PI / 2, 1.1]]; // how the two stand to each other
let me = { u: -1.5, v: 0, h: -Math.PI / 2, speed: 0 }, other = null, kind = 'car', running = true, tries = 0, over = 0;
const eye = { at: null, look: null, fov: 52 };
function crash(what) {
  kind = what; menu.hidden = true; over = 0;
  me = { u: -1.5, v: 1.2, h: -Math.PI / 2, speed: 0 };
  const [h, more] = ANGLES[tries++ % ANGLES.length], { long, wide } = VEHICLES[kind], far = 1.32 + long * Math.abs(Math.cos(more)) + wide * Math.abs(Math.sin(more)) + 0.05;
  other = { u: me.u + 0.25, v: me.v - far, h: h + more, long, wide };
  for (const [k, { mesh }] of Object.entries(VEHICLES)) mesh.visible = k === kind;
  put(VEHICLES[kind].mesh, other);
  fight.rest(); eye.at = null;
  fight.start({ kind, at: other, me, damage: 0.6 });
  wake();
}
const NAMES = { car: 'A car', scooter: 'A scooter', scooter2: "Aunty's scooty", auto: 'Another auto', erickshaw: 'An e-rickshaw', rickshaw: 'A cycle rickshaw' };
for (const k of Object.keys(VEHICLES)) { const b = document.createElement('button'); b.type = 'button'; b.textContent = NAMES[k]; b.onclick = () => crash(k); $('#kinds').append(b); }
$('#clean').onclick = (e) => { fight.mode = fight.mode === 'full' ? 'shareef' : 'full'; e.currentTarget.setAttribute('aria-pressed', String(fight.mode === 'shareef')); };
$('#clean').setAttribute('aria-pressed', String(fight.mode === 'shareef'));

function step(dt) {
  if (/over|chase/.test(fight.state)) { // away: back a little, round the other one, and off
    over += dt;
    const back = over < 0.5, turn = over < 0.5 ? 0 : over < 1.2 ? -0.95 : over < 1.9 ? 0.95 : 0;
    me.speed += ((back ? -2.4 : 6.5) - me.speed) * Math.min(1, dt * 3);
    me.h += turn * dt * Math.min(1, Math.abs(me.speed) / 3); me.u += Math.cos(me.h) * me.speed * dt; me.v += Math.sin(me.h) * me.speed * dt;
  } else me.speed = 0;
  fight.step(dt, me);
  if (menu.hidden && (fight.state === 'idle' || over > 5.5)) {
    const r = fight.result;
    if (r) $('#last').textContent = r.left ? 'You drove off. 0 rupees.' : `${r.won ? 'Won' : 'Lost'} against ${r.name}: ${r.rupees} rupees.${r.best ? ` Best line: “${r.best.text}”` : ''}`;
    menu.hidden = false; $('#kinds button').focus({ preventScroll: true });
  }
}
function look(dt) {
  put(own, me);
  const tall = camera.aspect < 0.8, s = fight.holds ? fight.view(camera.aspect) : null, c = Math.cos(me.h), e = Math.sin(me.h), back = tall ? 6.6 : 5.9;
  const to = s ?? { eye: [me.u - c * back, me.v - e * back, tall ? 3.5 : 2.95], at: [me.u + c * 7, me.v + e * 7, tall ? 0.75 : 1.05], fov: tall ? 66 : 52 };
  const k = !eye.at || calm ? 1 : 1 - Math.exp(-dt * 7), mix = (p, q) => p.map((x, i) => x + (q[i] - x) * k);
  eye.at = eye.at ? mix(eye.at, to.eye) : to.eye; eye.look = eye.look && k < 1 ? mix(eye.look, to.at) : to.at; eye.fov += (to.fov - eye.fov) * k;
  camera.position.set(eye.at[1], eye.at[2], -eye.at[0]); camera.fov = eye.fov; camera.updateProjectionMatrix();
  camera.lookAt(eye.look[1], eye.look[2], -eye.look[0]);
}
const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false); camera.aspect = w / h; wake(); };
let last = 0, asked = 0;
const frame = (now) => { asked = 0; const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; if (!running) return; step(dt); look(dt); renderer.render(scene, camera); if (menu.hidden || fight.state !== 'idle') wake(); };
function wake() { if (!asked && running) asked = requestAnimationFrame(frame); }
addEventListener('resize', size);
await fight.ready;
size();
if (VEHICLES[asks.get('kind')]) crash(asks.get('kind')); else { put(VEHICLES.car.mesh, { u: -1.2, v: -2.2, h: -1.2 }); VEHICLES.car.mesh.visible = true; menu.hidden = false; }
// For the check: stop the clock, go on by hand, and count
window.test = { fight, crash, renderer, scene, camera, kinds: Object.keys(VEHICLES), get me() { return me; }, get other() { return other; }, stop() { running = false; }, go() { running = true; wake(); }, step, draw(dt = 0.016) { look(dt); renderer.render(scene, camera); return renderer.info.render; } };
