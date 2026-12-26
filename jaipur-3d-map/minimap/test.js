// A made-up ride for the small map, on the real way round and with the real ground: the same workers as in the 3D map, without the 3D.
//   ?night  ?calm  ?bare (no buildings)  ?paused (moves only when window.test.at() says so)  ?s=600 where it begins
import { createRoute } from '../drive/route.js';
import { urlOf, getJson, work } from '../get.js';
import { createMinimap } from './minimap.js';
import { readGround } from './ground.js';

const asked = new URLSearchParams(location.search), box = document.querySelector('#drive'), make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
document.body.classList.toggle('night', asked.has('night'));
const route = createRoute(), at = (s, aside = 0) => { const [u, v, h] = route.at(s, aside); return { u, v, h }; };

// Meshes as three.js has them, as far as readGround looks at them
const mesh = (part, { x = 0, y = 0, scale = 1, wide = 3, data = {} }) => ({ userData: data, matrixWorld: { elements: [scale, 0, 0, 0, 0, scale, 0, 0, 0, 0, scale, 0, x, 0, y, 1] }, geometry: { index: { array: part.index }, attributes: { position: { array: part.position, itemSize: wide }, normal: part.normal && { array: part.normal, itemSize: 4 }, tint: part.tint && { array: part.tint, itemSize: 4 } } } });
async function loadGround() {
  const street = await work('real/street-worker.js', { url: urlOf('real/street.json'), stall: true }), { tile: size, cell } = await getJson('tiles/index.json'), city = [], streets = [], M = [2158, 2004];
  for (const id of ['3_3', '4_3', '3_4', '4_4', '3_5', '4_5']) {
    const [tx, ty] = id.split('_').map(Number), { tile } = await work('tile-worker.js', { id, url: urlOf(`tiles/${id}.bin.gz`), cache: 'default', tx, ty, size, cell, real: true });
    city.push(mesh(tile.buildings, { x: tx * size, y: -ty * size, scale: 0.2, wide: 4 })); streets.push(mesh(tile.streets, { x: tx * size, y: -ty * size, scale: 0.05, wide: 4 }));
  }
  const local = (x, z) => { const e = x - M[0], n = -z - M[1], q = 0.246 ** 2 + 0.969 ** 2; return [(0.246 * e + 0.969 * n) / q, (0.969 * e - 0.246 * n) / q]; };
  // The street stands turned on the map. Here its shapes are turned the same way
  const turned = (part, data) => { const m = mesh(part, { data }); m.matrixWorld.elements = [0.969, 0, 0.246, 0, 0, 1, 0, 0, -0.246, 0, 0.969, 0, M[0], 0, -M[1], 1]; return m; };
  return { city, streets, stretch: [turned(street.flat, {}), ...street.parts.map((p) => turned(p, { name: p.name, layer: p.layer }))], local };
}
const meshes = asked.has('bare') ? null : await loadGround(), t0 = performance.now(), buildings = meshes && readGround(meshes), took = performance.now() - t0;
const map = createMinimap({ route, buildings, calm: asked.has('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches });

// The buttons and lines of the real ride, only to see that nothing covers anything
const button = (textContent, className = '') => make('button', { type: 'button', textContent, className }), choice = make('div', { className: 'choice' }, button('Automatic'), button('Manual')), saying = make('p', { className: 'fare' }, make('b', { textContent: 'Passenger' }), 'Hawa Mahal, please. But first take me through Johari Bazaar.');
choice.lastChild.setAttribute('aria-pressed', 'true');
box.classList.add('manual');
box.append(map.el, button('✕ Leave', 'stop'), choice, make('p', { className: 'where' }, make('b', { textContent: '455 m' }), 'Hawa Mahal'), saying, make('p', { className: 'how', textContent: 'Hold Gas, drag with the other thumb to steer. Brake stops, then goes back.' }), button('Brake', 'brake'), button('Gas', 'gas'));

const PICKUP = 548 % route.length, DROP = 1003 % route.length, kerb = (s) => { const [a] = route.sides(s); return at(s, a - 1.2); };
const goals = { pickup: { ...kerb(PICKUP), kind: 'pickup', name: 'Pick up' }, drop: { ...kerb(DROP), kind: 'drop', name: 'Hawa Mahal' } };
const marks = [['cow', 620, -1], ['pothole', 665, 1.5], ['police', 760, -4], ['convoy', 850, 0], ['convoy', 858, 0], ['convoy', 866, 0], ['baraat', 925, -1], ['monkey', 585, -3]].map(([kind, s, d]) => ({ kind, ...at(s, d) }));
const ride = { s: +(asked.get('s') ?? 506), d: 0, stage: 'pickup' };
let me = at(ride.s);
function show() {
  const goal = goals[ride.stage], s = route.wrap(route.find(me.u, me.v).s), left = route.wrap((ride.stage === 'pickup' ? PICKUP : DROP) - s);
  map.step(me, { goal: goal && { ...goal, far: `${Math.round(left / 5) * 5} m` }, marks });
}
window.test = { map, route, goals, marks, ride, meshes, readGround, took, show, get me() { return me; }, at(where, stage = ride.stage) { ride.stage = stage; me = where; show(); } };
if (asked.has('paused')) show(); else {
  let then = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - then) / 1000); then = now;
    ride.s += 8 * dt; ride.d = Math.sin(ride.s / 14) * 1.6;
    if (ride.stage === 'pickup' && Math.abs(route.wrap(ride.s) - PICKUP) < 1) ride.stage = 'drop';
    if (ride.stage === 'drop' && Math.abs(route.wrap(ride.s) - DROP) < 1) { ride.stage = 'pickup'; ride.s = 506; }
    me = at(ride.s, ride.d); me.h += Math.cos(ride.s / 14) * 0.11;
    show(); requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
