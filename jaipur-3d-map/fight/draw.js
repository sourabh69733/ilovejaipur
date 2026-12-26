// Draws the fight: the two of you, the crowd, the chappal. The shapes of people and their walking are the map's own (people/).
// Places in the street's own frame, as events/ and stretch.lend() have it: x = v, z = -u.
import { Group, InstancedMesh, BufferGeometry, BufferAttribute, DataTexture, Color, Matrix4 } from '../vendor/three-0.187.0.c1c8ac9e.min.js';
import { createFolk } from '../people/draw.js';
import { Person, dressed, bits, SKINS } from '../people/person.js';
import { closeBody, middleBody, lightBody, LONG } from './people.js';
import { createThings } from './things.js';
import { SLAP, FLY } from './bout.js';

const wear = (more) => ({ kind: 'shirt', extras: [], top: '#D3D7DB', low: '#363A42', skin: SKINS[1], hair: '#1A1411', shoe: '#2C231D', accent: '#E0A92E', sleeves: false, tall: 1, broad: 1, ...more });
const YOU = wear({ top: '#3F6E9C', low: '#4A4F58', skin: SKINS[2], broad: 1.04 });
export const THEM = {
  car: wear({ top: '#F2B8C6', low: '#EDE7DB', skin: SKINS[4], extras: ['glasses'], shoe: '#DEDAD0', broad: 1.14, tall: 1.03 }),
  scooter: wear({ top: '#E4DFC8', low: '#5A4A3A', skin: SKINS[1], hair: '#6E6963', extras: ['moustache', 'glasses'], sleeves: true, broad: 1.16, tall: 0.96 }),
  aunty: wear({ kind: 'sari', top: '#C22C44', low: '#E0672B', accent: '#F0C23A', extras: ['bun'], broad: 1.2, tall: 0.95 }),
  auto: wear({ top: '#B59A62', low: '#8D7646', skin: SKINS[3], extras: ['moustache'], broad: 1.08 }),
  erickshaw: wear({ top: '#D8803A', low: '#2A3552', skin: SKINS[2], broad: 0.92, tall: 0.98 }),
  rickshaw: wear({ kind: 'kurta', top: '#E7D9BE', low: '#EDE6D6', skin: SKINS[5], hair: '#8E8983', accent: '#C24B30', extras: ['turban', 'moustache'], broad: 0.9, tall: 0.94 }),
};
const SOLE = { car: '#1D1D1F', scooter: '#2D5FA8', aunty: '#C2185B', auto: '#2F8F5B', erickshaw: '#2D5FA8', rickshaw: '#8A4B22' };
const UNCLE = wear({ kind: 'kurta', top: '#F0EADC', low: '#EDE6D6', hair: '#8E8983', extras: ['moustache', 'turban'], sleeves: true, broad: 1.14 });
const HUES = ['#C22C44', '#E08A2B', '#1F8574', '#96307A', '#DB6396', '#E6B733', '#3564AB', '#6E9B3C'];
const CHEEK = -1.0, SWING = 0.3; // how far the two turn to the camera when it lands
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, wave = Math.sin, up = (t) => Math.abs(Math.sin(t));

export function createDrawing({ shared: given, phone = false, calm = false }) {
  const grey = new DataTexture(new Uint8Array([128, 128, 128, 128]), 1, 1); grey.needsUpdate = true;
  const shared = { uNight: { value: 0 }, uNoise: { value: grey }, ...given }, group = new Group(), most = 30, folk = createFolk({ shared, phone: true, most }), things = createThings({ shared });
  // The map's own table of people and its material, but shapes of our own (people.js): one draw call each
  const none = new Proxy({}, { get: () => [[], [], []] }), still = new Matrix4(), bodies = {};
  const geometry = (b) => { const g = new BufferGeometry(); for (const [name, size] of [['position', 3], ['normal', 4], ['part', 4]]) g.setAttribute(name, new BufferAttribute(b[name], size, name === 'normal')); g.setIndex(new BufferAttribute(b.index, 1)); return g; };
  function body(name, make, room) {
    const mesh = new InstancedMesh(new BufferGeometry(), folk.materials[0], room), Row = mesh.instanceMatrix.constructor, row = new Row(new Float32Array(room), 1), shapes = new Map();
    for (let k = 0; k < room; k++) mesh.setMatrixAt(k, still);
    Object.assign(mesh, { frustumCulled: false, count: 0, visible: false, receiveShadow: true }); group.add(mesh);
    const wear = (key = '', ...how) => { if (!shapes.has(key)) { const g = geometry(make(...how)); g.setAttribute('row', row); shapes.set(key, g); } mesh.geometry = shapes.get(key); };
    bodies[name] = { rows: [], wear, show() { const n = Math.min(this.rows.length, room); for (let k = 0; k < n; k++) row.array[k] = this.rows[k]; row.needsUpdate = n > 0; mesh.count = n; mesh.visible = n > 0; return n && n * mesh.geometry.index.count / 3; }, dispose() { for (const g of shapes.values()) g.dispose(); mesh.dispose(); } };
  }
  body('them', closeBody, 1); body('men', () => middleBody(false), most);
  if (phone) { body('lightMen', () => lightBody(false), most); body('lightWomen', () => lightBody(true), most); } else { body('you', closeBody, 1); body('women', () => middleBody(true), most); }
  for (const [name, b] of Object.entries(bodies)) if (name === 'you') b.wear('', YOU); else if (name !== 'them') b.wear();
  const linear = (hex) => { const c = new Color(hex); return [c.r, c.g, c.b]; };
  group.add(folk.group, ...things.meshes); group.visible = false;
  let known = new Map(), triangles = 0;

  function outfit(a) { // three shapes in all, shirt, kurta and sari: each is a draw call
    if (a.role === 'you') return YOU;
    if (a.role === 'them') return THEM[a.who];
    let k = Math.floor(a.seed * 1e9); const rnd = () => { k = (k + 0x6D2B79F5) | 0; let t = Math.imul(k ^ (k >>> 15), 1 | k); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const hue = () => HUES[Math.floor(rnd() * HUES.length)];
    if (a.role === 'uncle') return { ...UNCLE, accent: hue(), tall: 0.96 + rnd() * 0.06, skin: SKINS[1 + Math.floor(rnd() * 3)] };
    if (a.role === 'aunt') return wear({ kind: 'sari', top: hue(), low: hue(), accent: '#F0C23A', extras: ['bun'], tall: 0.92 + rnd() * 0.05, skin: SKINS[Math.floor(rnd() * 5)] });
    const o = dressed(rnd);
    return { ...o, kind: a.role === 'film' || o.kind !== 'kurta' ? 'shirt' : 'kurta', extras: o.extras.filter((e) => /moustache|glasses/.test(e)), top: o.kind === 'kurta' || o.kind === 'shirt' ? o.top : hue() };
  }

  // Arms: left shoulder and elbow, right shoulder and elbow. 0 hangs down, 1.6 straight ahead, 3 straight up
  function pose(p, a, bout, clock, t) {
    const { state, answered, closing, cheer, since } = bout, k = calm ? 0.2 : 1, set = (...v) => v.forEach((x, i) => { p.arms[i] = x; }), s = clock * 9 + a.seed * 30, walks = a.pace > 0.5;
    p.up = 0; p.lookTo = 0;
    if (a.dives > 0) { set(2.6, 0.4, 2.6, 0.4); p.up = up(clock * 12) * 0.12; return; }
    if (a.role === 'you') {
      if (walks) return;
      if (state === 'ask' && !cheer) { set(0.25, 1.2, 0.3 + wave(clock * 2) * 0.05, 1.25); p.nod = 0; } // ready to talk
      else if (cheer?.good) { const f = smooth(since / 0.16); set(mix(0.3, 0.75, f), 1.0, mix(0.3, 1.75, f) + wave(since * 16) * 0.1 * k, 0.25); p.nod = -0.18; p.lean = -0.05; } else if (cheer) { // the chappal comes at your head
        const hit = calm ? 0 : smooth((since - FLY.from - FLY.for) / 0.05) * Math.exp(-Math.max(0, since - FLY.from - FLY.for) * 6); set(1.6, 2.1, 1.6, 2.1); p.nod = -0.75 * hit + 0.12; p.lean = -0.3 * hit;
      } else if (state === 'end' && closing.how === 'slap') {
        const on = t - SLAP; if (on < 0) { set(1.3, 2.0, 1.3, 2.0); p.lean = -0.12 * smooth(t / 0.5); } else if (!on) { p.turn += CHEEK; set(0.55, 0.35, 0.8, 0.2); p.lean = -0.2; p.look = 0.35; p.swing = 0; p.nod = -0.1; } else { set(0.3, 0.3, 0.9, 2.45); p.nod = 0.35; if (!calm) { p.turn += (1 - (1 - clamp(on / 0.55, 0, 1)) ** 2) * Math.PI * 4; p.up = up(on * 5.7) * 0.22 * clamp(1 - on / 0.55, 0, 1); p.lean = wave(on * 9) * 0.22 * Math.exp(-on * 2); if (on < 0.4) set(0.7, 0.3, 0.7, 0.3); } } // it lands, twice round on the spot, then a hand on the cheek
      } else if (state === 'end') { set(2.75 + wave(s) * 0.15 * k, 0.3, 2.75 - wave(s) * 0.15 * k, 0.3); p.up = up(clock * 7) * 0.09 * k; p.nod = -0.15; }
      return;
    }
    if (a.role === 'them') {
      if (a.stands) { set(0.4, 0.6, 2.5 + wave(clock * 13) * 0.35 * k, 0.5); return; } // a fist after you
      if (a.runs > 0) { p.arms[2] = 2.6 + wave(clock * 15) * 0.25 * k; p.arms[3] = 0.4; return; }
      if (walks && state !== 'end') { if (state === 'out') { p.arms[2] = 2.2; p.arms[3] = 0.7; } return; }
      if (state === 'out') set(0.5, 0.8, 2.3, 0.7);
      else if (state === 'ask') { // the chappal goes up as your time runs out
        const f = 1 - bout.left, shakes = f > 0.66 ? wave(clock * 34) * 0.09 * k : 0, talks = Math.exp(-t * 0.8);
        set(0.75 + wave(clock * 7) * 0.45 * talks * k, 0.75 + wave(clock * 9) * 0.4 * talks * k, mix(1.05, 2.95, f) + shakes, mix(0.9, 0.35, f)); p.nod = wave(clock * 8) * 0.12 * talks * k; p.lean = 0.1 + f * 0.05;
      } else if (state === 'react' && answered.good) { const f = smooth(t / 0.3); set(mix(0.4, 0.05, f), 0.2, mix(1.6, 0.05, f), 0.2); p.nod = 0.5 * f; p.lean = mix(0.1, -0.06, f); } // lost for words
      else if (state === 'react') { const f = smooth((t - 0.02) / 0.13); set(0.3, 0.6, mix(2.95, 0.7, f), 0.2); p.lean = mix(-0.1, 0.3, f) * Math.exp(-Math.max(0, t - 0.35) * 4); } else if (state === 'end' && closing.how === 'slap') {
        const f = smooth((t - SLAP + 0.13) / 0.13); if (t === SLAP) { p.turn += SWING; set(-0.35, 0.5, Math.acos(clamp((1.385 * p.scale - 1.4) / (0.62 * p.scale), -1, 1)) - 0.08, 0.16); p.lean = 0.12; p.nod = 0.05; p.swing = 0; return; } set(0.5, 0.7, mix(2.6, 1.72, f), 0.25); if (!walks) { p.turn += mix(-0.75, 0.85, f) * (t > SLAP + 0.08 ? Math.exp(-(t - SLAP - 0.08) * 9) : 1); p.lean = 0.1; } if (t > SLAP + 0.08) { const b = smooth((t - SLAP - 0.08) / 0.2); set(mix(0.5, 0.1, b), mix(0.7, 1.5, b), mix(1.72, 1.0, b) + wave(clock * 8) * 0.12 * k * b, mix(0.25, 1.9, b)); } // and shakes it at you once more
      } else if (state === 'end' && closing.how === 'pays') { set(0.1, 0.3, 1.25, 0.35); p.nod = 0.42; p.lean = 0.1; } else if (state === 'end' && closing.how === 'laughs') { set(0.35, 1.3, 0.35, 1.3); p.lean = -0.16; p.nod = -0.25; p.up = up(clock * 12) * 0.03 * k; } else if (state === 'end') { set(0.02, 0.1, 0.02, 0.1); p.nod = 0.55; p.lean = 0.16; }
      return;
    }
    // The crowd
    const roars = cheer?.good || (state === 'end' && closing.how !== 'slap'), shocked = (cheer && !cheer.good) || (state === 'end' && closing.how === 'slap' && t <= SLAP), slapped = state === 'end' && closing.how === 'slap' && t > SLAP;
    if (a.role === 'film') { set(1.42, 0.62, 1.42, 0.62); p.nod = -0.04; if (walks) set(0.9, 1.2, 1.3, 0.7); if (roars) p.up = up(s) * 0.05 * k; p.holds = bits('phone'); return; }
    if (walks) return;
    if (a.role === 'uncle') { set(0.1, 0.5, slapped || shocked ? 0.5 : 0.62 + Math.max(0, wave(clock * 0.9 + a.seed * 6)) ** 6 * 0.35, slapped || shocked ? 1.2 : 1.35 + Math.max(0, wave(clock * 0.9 + a.seed * 6)) ** 6 * 0.95); if (roars) { p.arms[0] = 2.6 + wave(s) * 0.2 * k; p.arms[1] = 0.3; } p.nod = shocked ? wave(t * 14) * 0.02 : 0; p.lookTo = shocked ? wave(t * 13) * 0.45 * k : 0; return; } // shakes his head over you
    if (roars) { const d = a.seed * 0.12; if (t > d) { set(2.7 + wave(s) * 0.25 * k, 0.35, 2.7 - wave(s) * 0.25 * k, 0.35); p.up = up(clock * 8 + a.seed * 3) * 0.17 * k; p.nod = -0.15; } } else if (shocked || slapped) { if (a.seed < 0.5) { set(0.3, 0.6, 1.35, 2.3); p.nod = 0.25; } else { set(1.75, 2.0, 1.75, 2.0); p.nod = -0.1; } if (slapped) p.up = up(clock * 10 + a.seed * 5) * 0.05 * k; } // a hand over the face, or both on the head
    else if (a.seed < 0.4) set(0.5, 1.75, 0.5, 1.75); else if (a.seed < 0.6) set(0.1, 0.4, 1.35, 0.2); // arms folded, or a finger at you
    if (state === 'ask') p.lookTo = wave(clock * 0.7 + a.seed * 9) * 0.25;
  }

  // Where the right hand is and where its fingers point: as the shader in people/draw.js bends an arm
  function hand(p, along) {
    const woman = p.kind === 'sari', [, , shoulder, elbow] = p.arms, size = p.scale, wide = mix(1, size, 0.6) * p.outfit.broad;
    let x = -((woman ? 0.156 : 0.184) + 0.045), y = along, z = 0.03;
    const bend = (h, d, a) => { const c = Math.cos(a), s = Math.sin(a), q = y - h, r = z - d; y = h + c * q + s * r; z = d - s * q + c * r; };
    bend(1.115, 0, elbow); x += smooth((elbow - 0.7) / 0.8) * 0.55 * Math.max(0, Math.hypot(y - 1.115, z) - 0.03); bend(1.385, -0.005, shoulder); bend(0.95, 0, -p.lean);
    y *= size; x *= wide; z *= wide;
    const c = Math.cos(p.turn), s = Math.sin(p.turn);
    return [p.x + c * x + s * z, p.y + y + p.up, p.z - s * x + c * z];
  }
  const M = new Float32Array(16);
  // A matrix from a place, where its nose points and roughly where its top is
  function towards(at, ahead, above, size = 1) {
    const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((q) => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const z = unit(ahead), x = unit(cross(above, z)), y = cross(z, x);
    M.set([...x.map((v) => v * size), 0, ...y.map((v) => v * size), 0, ...z.map((v) => v * size), 0, ...at, 1]);
    return M;
  }

  // The sole flat on your cheek, the heel in their hand
  function onCheek(p, palm) {
    const s = Math.sin(p.turn + p.look), c = Math.cos(p.turn + p.look), size = p.scale, side = 0.1, lean = 0.62 * Math.sin(p.lean), cheek = [p.x + c * side + s * (0.03 + lean), p.y + 1.6 * size, p.z - s * side + c * (0.03 + lean)], way = cheek.map((v, k) => v - palm[k]), far = Math.hypot(...way) || 1;
    return towards(palm.map((v, k) => v + way[k] / far * 0.2), way, [-way[0], 0, -way[2]], 1.1);
  }

  return {
    group, ready: folk.ready, get triangles() { return triangles; },
    show(scene, bout, dt) {
      group.visible = scene.actors.length + scene.flies.length > 0;
      if (!group.visible) { triangles = 0; known.clear(); return; }
      things.begin();
      if (scene.frozen(bout)) dt *= 0.03;
      for (const b of Object.values(bodies)) b.rows.length = 0;
      const now = scene.time(bout), hits = scene.frozen(bout), rows = [], tint = linear(SOLE[bout.who] ?? '#2D5FA8');
      for (const a of scene.actors.slice(0, most)) {
        let p = known.get(a);
        if (!p) { p = new Person(outfit(a), a.seed); if (p.kind === 'kurta') p.extras += LONG; known.set(a, p); if (a.role === 'them') bodies.them.wear(a.who, p.outfit); }
        Object.assign(p, { x: a.v, y: a.y, z: -a.u, turn: Math.atan2(Math.sin(a.h), -Math.cos(a.h)) });
        p.holds = 0; p.nod = 0;
        p.animate(dt, a.dives > 0 ? 3 : a.pace);
        pose(p, a, bout, scene.clock, now);
        const row = rows.length; rows.push(row);
        p.write(folk.table, row, 0, 0);
        const woman = p.kind === 'sari';
        (bodies[a.role] ?? (phone && !a.near && a.role !== 'you' ? (woman ? bodies.lightWomen : bodies.lightMen) : woman ? bodies.women : bodies.men)).rows.push(row);
        things.under(a.v, 0, -a.u, 0.44);
        if (a.chappal && hits) things.add('chappal', onCheek(known.get(scene.you), hand(p, 0.77)), tint);
        else if (a.chappal) { const q = hand(p, 0.76), tip = hand(p, 0.5); things.add('chappal', towards([q[0] + (tip[0] - q[0]) * 0.55, q[1] + (tip[1] - q[1]) * 0.55, q[2] + (tip[2] - q[2]) * 0.55], [tip[0] - q[0], tip[1] - q[1], tip[2] - q[2]], [Math.sin(p.turn), 0.2, Math.cos(p.turn)], 1.15), tint); }
        if (a.role === 'uncle') { const q = hand(p, 0.77); things.add('glass', towards([q[0], q[1] - 0.03, q[2]], [0, 0, 1], [0, 1, 0], 1.25)); }
      }
      for (const f of scene.flies) {
        if (f.wait > 0) continue;
        const spin = f.lies || calm ? f.spin : f.spin + f.age * (f.what === 'note' ? 5 : 17), flat = f.lies ? 0 : 1;
        things.add(f.what, towards([f.v, f.y, -f.u], f.what === 'note' ? [Math.cos(f.spin), wave(spin) * 0.6 * flat, Math.sin(f.spin)] : [Math.cos(f.spin), 0, Math.sin(f.spin)].map((v, k) => (flat ? [Math.cos(spin) * v, Math.sin(spin), Math.cos(spin) * v][k] : v)), flat ? [0.3, 1, 0.2] : [0, 1, 0], f.what === 'chappal' ? 1.15 : 1.3), tint);
      }
      folk.show(none, none, rows, null);
      triangles = things.end(); for (const b of Object.values(bodies)) triangles += b.show();
      for (const a of known.keys()) if (!scene.actors.includes(a)) known.delete(a);
    },
    rest() { group.visible = false; known.clear(); triangles = 0; },
    dispose() { group.removeFromParent(); for (const m of folk.group.children) { m.geometry.dispose(); m.dispose(); } for (const b of Object.values(bodies)) b.dispose(); for (const m of folk.materials) m.dispose(); things.dispose(); grey.dispose(); },
  };
}
