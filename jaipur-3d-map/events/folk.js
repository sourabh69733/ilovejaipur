// The people of the events: what they wear and how they move. The shapes and the walking are the map's own (people/).
import { createFolk, WIDE } from '../people/draw.js';
import { Person, dressed, SKINS } from '../people/person.js';
import { KINDS } from '../people/body.js';

const BRIGHT = ['#D8344C', '#EE9A2E', '#1F9C86', '#A5388A', '#E66C9E', '#F0C23A', '#3B72C4', '#7DB044'], CREAM = ['#F0E4CF', '#F6D98A', '#F3B7A0', '#CFE3D0', '#E8DFF0'];
const wear = (rnd, more) => ({ kind: 'shirt', extras: [], top: '#FFFFFF', low: '#363A42', skin: SKINS[Math.floor(rnd() * 5)], hair: '#1A1411', shoe: '#2C231D', accent: '#E0A92E', sleeves: true, tall: 0.96 + rnd() * 0.08, broad: 0.96 + rnd() * 0.12, ...more });
const any = (l, rnd) => l[Math.floor(rnd() * l.length)];
const LOOKS = {
  band: (r) => wear(r, { top: '#C01F30', low: '#F1EDE2', accent: '#EDB62F', extras: ['turban', 'moustache'] }),
  lamp: (r) => wear(r, { top: '#5B7FA6', low: '#51627F', sleeves: false, extras: r() < 0.5 ? ['moustache'] : [] }),
  guest: (r) => wear(r, { kind: 'kurta', top: any([...BRIGHT, ...CREAM], r), low: '#EDE6D6', accent: any(BRIGHT, r), extras: r() < 0.65 ? ['turban', 'moustache'] : ['moustache'] }),
  aunt: (r) => wear(r, { kind: 'sari', top: any(BRIGHT, r), low: any(BRIGHT, r), accent: '#F0C23A', extras: ['bun'], sleeves: false, tall: 0.92 }),
  groom: (r) => wear(r, { kind: 'kurta', top: '#F2E2B4', low: '#EFE3C4', accent: '#C21F3A', extras: ['turban', 'moustache'], tall: 1 }),
  police: (r) => wear(r, { top: '#F4F1EA', low: '#A08456', accent: '#7A2430', extras: ['turban', 'moustache'], tall: 1.03, broad: 1.12 }),
  // On the footpath (footpath/)
  uncle: (r) => wear(r, { kind: r() < 0.6 ? 'kurta' : 'shirt', top: any(['#F0EADC', '#E7D9BE', '#C9D3DC', '#B9C4A0', '#D9C49A'], r), low: '#EDE6D6', hair: r() < 0.6 ? '#8E8A86' : '#1A1411', extras: ['moustache', ...(r() < 0.45 ? ['turban'] : [])], accent: any(BRIGHT, r), broad: 1.14 }),
  chaiwala: (r) => wear(r, { top: '#E8E2D2', low: '#5B5148', sleeves: false, extras: ['moustache'] }),
  seller: (r) => wear(r, { top: any(['#6C8FB5', '#C4603F', '#8A343C', '#E2A24A'], r), low: '#3A3E47', sleeves: false, extras: r() < 0.6 ? ['moustache'] : [] }),
  potter: (r) => wear(r, { kind: 'kurta', top: '#F0EADC', low: '#E5DCC8', extras: ['turban', 'moustache'], accent: '#C8372D' }),
  worker: (r) => wear(r, { top: '#7F8C6A', low: '#51627F', sleeves: false, extras: ['moustache'] }),
  sabziwali: (r) => wear(r, { kind: 'sari', top: any(BRIGHT, r), low: any(BRIGHT, r), extras: ['bun'], sleeves: false, tall: 0.92 }),
  bua: (r) => wear(r, { kind: 'sari', top: any(BRIGHT, r), low: any(BRIGHT, r), accent: '#F0C23A', extras: ['bun'], sleeves: false, tall: 0.93 }),
  other: (r) => { const o = dressed(r); return { ...o, kind: { womanKurta: 'sari', womanShirt: 'shirt' }[o.kind] ?? o.kind, extras: o.extras.filter((e) => !/pack|hat|scarf/.test(e)) }; },
};
const wave = (t) => Math.sin(t), hits = (t) => Math.max(0, Math.sin(t));

export function createPeople({ shared, phone, calm, most }) {
  const folk = createFolk({ shared, phone, most }), known = new Map();
  const lists = Object.fromEntries(KINDS.map((k) => [k, [[], [], []]])), dark = Object.fromEntries(KINDS.map((k) => [k, []]));
  let clock = 0, rows = 0;
  folk.group.visible = true;

  // Arms: left shoulder, left elbow, right shoulder, right elbow. 0 hangs down, 1.6 straight ahead, 3 straight up
  function pose(p, a) {
    const t = a.beat ?? clock * 5, k = calm ? 0.25 : 1, q = p.arms, set = (...v) => v.forEach((x, i) => { q[i] = x; });
    p.up = 0; p.lookTo = 0;
    if (a.arms) { set(...a.arms); return; } // whoever moves them says how
    if (a.fled > 0 && a.pose !== 'halt') { set(2.5 + wave(clock * 19) * 0.35, 0.4, 2.5 - wave(clock * 19) * 0.35, 0.4); p.up = hits(clock * 13) * 0.14; return; } // out of the way, arms in the air
    switch (a.role) {
      case 'band': if (a.plays === 'horn') { set(1.02, 1.25, 1.05, 1.3); p.nod = -0.16 + wave(t) * 0.05 * k; } else { set(0.62 + hits(t) * 0.35 * k, 1.05, 0.62 + hits(t + Math.PI) * 0.35 * k, 1.05); p.nod = 0.1 * wave(t) * k; } p.up = hits(t) * 0.03 * k; return;
      case 'lamp': set(2.35, 1.05, 0.1, 0.2); return;
      case 'guest': case 'aunt': {
        const s = t + a.seed * 0.9;
        if (a.open) { const w = Math.sin(clock * 7 + a.seed * 6) * 0.35 * k; set(1.35 + w, 0.25, 2.35 - w, 0.55); p.up = hits(s) * 0.05 * k; return; } // come on through
        if (a.dance === 0) { set(2.55 + wave(s) * 0.3 * k, 0.45 + hits(s) * 0.6 * k, 2.55 - wave(s) * 0.3 * k, 0.45 + hits(-s) * 0.6 * k); p.up = Math.abs(wave(s)) * 0.13 * k; }
        else if (a.dance === 1) { const w = wave(s / 2) > 0; set(w ? 2.7 : 0.35, w ? 0.3 : 1.6, w ? 0.35 : 2.7, w ? 1.6 : 0.3); p.up = Math.abs(wave(s)) * 0.06 * k; }
        else if (a.dance === 2) { set(2.3, 1.0, 2.3, 1.0); p.lean = 0.12 + wave(s / 2) * 0.22 * k; p.lookTo = wave(s / 2) * 0.5 * k; }
        else { set(1.25, 0.95 + wave(s) * 0.35 * k, 1.25, 0.95 + wave(s) * 0.35 * k); p.up = Math.abs(wave(s)) * 0.08 * k; }
        return;
      }
      case 'groom': { const late = Math.sin(clock * 0.8) > -0.2; set(0.55, 1.0, late ? 0.95 : 0.55, late ? 1.75 : 1.0); p.nod = late ? 0.42 : -0.05; p.lookTo = late ? 0.25 : Math.sin(clock * 2.1) * 0.7; return; } // looks at his watch, then round
      case 'police': if (a.pose === 'halt') { set(1.15, 1.95, 2.05, 0.1); p.nod = -0.1; } else if (a.pose === 'wave') set(0.3, 1.6, 1.5 + wave(clock * 6) * 0.5 * k, 0.4 + hits(clock * 6) * k); return;
      default:
    }
    if (a.pose === 'steer') set(0.98, 0.42, 0.98, 0.42);
    else if (a.pose === 'hold') { const left = a.k % 2; set(left ? 2.75 : 0.9, left ? 0.15 : 0.7, left ? 0.9 : 2.75, left ? 0.7 : 0.15); }
    else if (a.pose === 'hail') { set(0.02, 0.16, 1.95 + wave(clock * 5) * 0.2 * k, 0.45); }
  }
  // Who somebody from the sums is: made up the first time they are asked for
  function meet(a) {
    let p = known.get(a);
    if (!p) { let k = Math.floor(a.seed * 1e6) + 7; const rnd = () => { k = (k * 1664525 + 1013904223) >>> 0; return k / 4294967296; }; for (let n = 0; n < 5; n++) rnd(); p = new Person((LOOKS[a.role] ?? LOOKS.other)(rnd), a.seed); p.seen = clock; known.set(a, p); }
    return p;
  }
  return {
    group: folk.group, ready: folk.ready,
    begin(dt) { clock += dt; rows = 0; for (const k of KINDS) for (const l of lists[k]) l.length = 0; },
    // a: somebody from the sums. fine: 0 far off to 2 close by. allowed: says whether this shape may be drawn in detail too
    add(a, dt, fine, allowed) {
      if (rows >= most) return;
      const p = meet(a);
      p.seen = clock;
      const sits = /sit|steer|hold|ride/.test(a.pose);
      Object.assign(p, { x: a.v, y: a.y, z: -a.u, turn: Math.atan2(Math.sin(a.h), -Math.cos(a.h)), pose: sits ? 'sit' : a.pose === 'cook' ? 'cook' : 'easy' });
      const dances = a.role === 'guest' || a.role === 'aunt';
      p.animate(dt, sits ? 0 : Math.max(a.pace, dances && !a.open ? (calm ? 0.1 : 0.75) : 0));
      pose(p, a);
      p.write(folk.table, rows, 0, 0);
      if (a.limbs) { folk.table.set(a.limbs, rows * WIDE * 4 + 4); folk.table[rows * WIDE * 4 + 27] = a.sink; } // a dive: legs, arms, the lean, and how far the hips are down
      lists[p.kind][fine && allowed(p.kind) ? fine : 0].push(rows++);
    },
    // Triangles of somebody that fine. The shapes stand in folk.group in the order they are made in: far ones each with their shadow, then the finer ones
    cost(a, fine) { const k = KINDS.indexOf(meet(a).kind), n = KINDS.length; return folk.group.children[fine ? (fine + 1) * n + k : k * 2]?.userData.triangles ?? 0; },
    end(rowsUsed = Array.from({ length: rows }, (_, k) => k)) { folk.show(lists, dark, rowsUsed, null); for (const [a, p] of known) if (clock - p.seen > 1) known.delete(a); return folk.triangles; },
    rest() { known.clear(); },
    dispose() { for (const m of folk.group.children) { m.geometry.dispose(); m.dispose(); } for (const m of folk.materials) m.dispose(); },
  };
}
