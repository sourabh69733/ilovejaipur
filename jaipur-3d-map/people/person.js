// One person: what they wear, and how their joints move as they walk, run, stand, take a photo or talk.
import { EXTRAS } from './body.js';
import { WIDE } from './draw.js';

const number = (hex) => parseInt(hex.slice(1), 16);
export const SKINS = ['#CF9872', '#B78260', '#A06E4C', '#87593C', '#D9A884', '#66432E'];
const HAIRS = ['#1A1411', '#14100E', '#2A1E17', '#1A1411', '#1D1613', '#2F2019', '#14100E', '#6E6963'];
const SHIRTS = ['#D3D7DB', '#EDE7DB', '#2F4168', '#6C8FB5', '#8A343C', '#55664C', '#D9C49A', '#8D939C', '#C4603F', '#3A3E47', '#A6BCCB', '#E2A24A'];
const BRIGHT = ['#C22C44', '#E08A2B', '#1F8574', '#96307A', '#DB6396', '#E6B733', '#3564AB', '#C24B30', '#6E9B3C', '#F0E4CF'];
const KURTAS = ['#F0EADC', '#E7D9BE', '#C9D3DC', '#DCA04A', '#7F99B8', '#B9C4A0', '#E9E4DA', '#A44A3F'];
const TROUSERS = ['#2A3552', '#363A42', '#51627F', '#93866F', '#23252B', '#646B76'];
const SHOES = ['#2C231D', '#DEDAD0', '#6A452E', '#3A3A3E'];
export const DYES = { bright: BRIGHT, kurta: KURTAS, shirt: SHIRTS, trousers: TROUSERS };
export const bits = (...names) => names.reduce((sum, n) => sum + 2 ** (EXTRAS[n] - 1), 0);

// Clothes for a stranger, from a source of random numbers
export function dressed(rnd) {
  const any = (l) => l[Math.floor(rnd() * l.length)], woman = rnd() < 0.48, r = rnd();
  const kind = woman ? (r < 0.4 ? 'sari' : r < 0.78 ? 'womanKurta' : 'womanShirt') : r < 0.72 ? 'shirt' : 'kurta', extras = [];
  if (woman) { if (rnd() < 0.5) extras.push('bun'); if (kind === 'womanKurta' && rnd() < 0.8) extras.push('scarf'); if (kind === 'womanShirt' && rnd() < 0.35) extras.push('hat'); }
  else { if (rnd() < 0.38) extras.push('moustache'); if (rnd() < (kind === 'kurta' ? 0.4 : 0.05)) extras.push('turban'); else if (rnd() < 0.08) extras.push('hat'); }
  if (/hirt/.test(kind) && rnd() < 0.34) extras.push('pack');
  if (/hirt/.test(kind) && rnd() < 0.16) extras.push('glasses');
  const top = any(kind === 'shirt' ? SHIRTS : kind === 'kurta' ? KURTAS : BRIGHT);
  return {
    kind, extras, top, low: any(kind === 'sari' ? BRIGHT : kind === 'womanKurta' ? [...KURTAS, ...TROUSERS] : kind === 'kurta' ? ['#EDE6D6', '#E5DCC8', '#51627F'] : TROUSERS), skin: SKINS[Math.floor(rnd() * 5)], hair: any(HAIRS), shoe: any(SHOES),
    accent: any(extras.includes('turban') || woman ? BRIGHT : extras.includes('pack') ? TROUSERS : ['#D9C49A', '#EDE7DB']), sleeves: kind === 'kurta' || (kind !== 'sari' && rnd() < 0.35), tall: (woman ? 0.93 : 1) * (0.955 + rnd() * 0.09), broad: 0.94 + rnd() * 0.15,
  };
}

const ease = (now, to, rate, dt) => now + (to - now) * (1 - Math.exp(-rate * dt));
const LEG = 0.88;
// Standing about: angles of the left shoulder and elbow, then the right ones, a bow of the head and the extra in hand
const POSES = {
  easy: [0.02, 0.16, 0.02, 0.16, 0], photo: [1.08, 0.95, 1.08, 0.95, -0.12, 'phone'], text: [0.05, 0.2, 0.42, 1.55, 0.42, 'phone'],
  behind: [-0.42, 0.42, -0.42, 0.42, -0.03], hips: [0.0, 0.18, 0.28, 1.5, 0], point: [0.02, 0.16, 1.5, 0.08, -0.1], talk: [0.28, 1.25, 0.5, 1.15, 0.02],
  string: [1.18, 0.75, 1.5, 0.5, -0.3], haul: [0.86, 1.45, 1.05, 1.7, -0.3], // a kite's string, let out and pulled in
  hail: [0.02, 0.16, 1.95, 0.55, -0.05], // an arm out for an auto
  sit: [0.5, 1.05, 0.55, 1.1, -0.16], cook: [0.5, 0.95, 0.62, 0.85, -0.22],
};

export class Person {
  x = 0; y = 0; z = 0; vx = 0; vz = 0; turn = 0; // turn: 0 faces +z, growing towards +x
  step = 0; swing = 0; run = 0; look = 0; lookTo = 0; nod = 0; pose = 'easy'; arms = [0.02, 0.16, 0.02, 0.16]; lean = 0; up = 0; age = 0;
  act = null; shake = 0; // while talking: a pose of its own with a lean at the end, and the head turning from side to side
  constructor(outfit, seed = 0) { this.age = seed * 40; this.step = seed * 6.28; this.wear(outfit); }
  wear(o) {
    this.outfit = o; this.kind = o.kind; this.scale = o.tall;
    this.extras = bits(...o.extras.filter((e) => e !== 'phone'));
    this.dyes = [o.top, o.low, o.skin, o.hair, o.shoe, o.accent].map(number);
  }
  // Moves the joints. speed: metres a second over the ground.
  animate(dt, speed) {
    const sari = this.kind === 'sari';
    this.age += dt;
    const run = Math.min(1, Math.max(0, (speed - 2.3) / 2.2)), walk = speed / this.scale;
    this.run = ease(this.run, run, 8, dt);
    const reach = Math.min(1, walk / 1.3) * 0.40 + Math.min(1, Math.max(0, (walk - 1.3) / 3.5)) * 0.32;
    this.swing = ease(this.swing, speed < 0.06 ? 0 : sari ? Math.min(0.3, reach) : reach, 9, dt);
    const A = this.swing, cycle = Math.max(0.42, 4 * LEG * Math.sin(Math.max(0.1, A)) * (1 + this.run * 0.75)); // metres for two steps, so the feet do not slide
    if (speed > 0.03) this.step += speed * dt / this.scale / cycle * Math.PI * 2;
    const p = this.act ?? POSES[this.pose] ?? POSES.easy, rest = 1 - Math.min(1, A / 0.2), breath = Math.sin(this.age * 1.7) * 0.018 * rest;
    for (let k = 0; k < 4; k++) this.arms[k] = ease(this.arms[k], (p[k] - POSES.easy[k]) * rest + (k % 2 ? 0.16 + 0.12 * (1 - rest) + this.run * 1.25 : 0.02 - this.run * 0.22), 6, dt);
    this.nod = ease(this.nod, p[4] * rest, 5, dt);
    this.look = ease(this.look, this.lookTo + this.shake, this.shake ? 14 : 5, dt);
    this.lean = ease(this.lean, 0.02 + this.run * 0.13 + Math.min(1, walk / 1.3) * 0.035 + (this.act?.[6] ?? 0), 6, dt);
    this.breath = breath;
    if (this.pose === 'sit') { const bite = Math.max(0, Math.sin(this.age * 0.9)) ** 6; this.arms[2] += (0.95 - this.arms[2]) * bite * 0.3; this.arms[3] += (2.35 - this.arms[3]) * bite * 0.3; } // a hand to the mouth now and then
    if (this.pose === 'cook') { this.arms[2] += Math.sin(this.age * 3.1) * 0.012; this.arms[3] += Math.cos(this.age * 3.1) * 0.02; } // stirring
    this.holds = p[5] && rest > 0.5 ? bits(p[5]) : 0;
  }
  // Writes this person into a row of the table. ox, oz: the point the table's places are measured from.
  write(table, row, ox, oz) {
    const s = Math.sin(this.step), c = Math.cos(this.step), A = this.swing, R = this.run, knee = A * (1.55 + R * 0.75), bent = 0.05 + R * 0.2, o = row * WIDE * 4, swingArm = A * (0.8 - R * 0.22), idle = 1 - Math.min(1, A / 0.2), shift = Math.sin(this.age * 0.4) * 0.02 * idle;
    const hop = -LEG * (1 - Math.cos(A * s)) * (1 - R) + R * (0.05 * (s * s) - 0.045), [d0, d1, d2, d3, d4, d5] = this.dyes, w = this.outfit;
    if (this.pose === 'sit') { this.sit(table, o, ox, oz); return; }
    table.set([
      this.x - ox, this.y, this.z - oz, this.turn,
      A * s + bent * 0.5, bent + knee * Math.max(0, c), -A * s + bent * 0.5, bent + knee * Math.max(0, -c),
      this.arms[0] - swingArm * s + this.breath, this.arms[1] + A * 0.35 * Math.max(0, -s), this.arms[2] + swingArm * s + this.breath, this.arms[3] + A * 0.35 * Math.max(0, s),
      this.lean + shift, A * 0.16 * s, this.look, this.nod,
      d0, d1, d2, d3,
      d4, d5, this.extras + this.holds, this.scale,
      0.03 + this.breath * 0.4, this.kind === 'sari' ? 0.92 : 0.86, w.broad, hop * this.scale - (this.kind === 'sari' ? 0 : 0.003) + this.up,
      w.sleeves ? 1 : 0, 0, 0, 0,
    ], o);
  }
  sit(table, o, ox, oz) { // on a stool 0.45 m high, whatever their height
    const [d0, d1, d2, d3, d4, d5] = this.dyes, w = this.outfit, a = this.arms, sari = this.kind === 'sari';
    table.set([
      this.x - ox, this.y, this.z - oz, this.turn, 1.42, 1.38, 1.46, 1.5, a[0] + this.breath, a[1], a[2] + this.breath, a[3], 0.1 + this.breath, 0, this.look, this.nod,
      d0, d1, d2, d3, d4, d5, this.extras, this.scale, 0.04 + this.breath * 0.4, sari ? 0.95 : 0.92, w.broad, 0.53 - 0.93 * this.scale, w.sleeves ? 1 : 0, 0, this.aboard ? 1 : 0, 0,
    ], o);
  }
}
