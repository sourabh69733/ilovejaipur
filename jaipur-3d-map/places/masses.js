// The first, plain version of each place in 3D: a few blocks of the right size in the right spot. They stand there until the
// place itself is built, and stay if it cannot be. Map metres.
import { Group, Mesh, BufferGeometry, BufferAttribute } from '../vendor/three-0.187.0.c1c8ac9e.min.js';

// Per place: its colour, its middle [x, y], the way its width runs [east, north], then the blocks:
// [across, back, wide, deep, from, to, how much of its width the top keeps]
const MASSES = {
  'hawa-mahal': ['#C9785C', [2154.6, 2102], [-0.246, 0.969], [[0, 0, 31, 7, 0, 15, 1], [0, 0, 23, 6, 15, 20, 1], [0, 0, 12, 5, 20, 26, 0.6]]],
  'jantar-mantar': ['#CDA873', [1961, 2170], [0, 1], [[-14, 0, 14, 4, 0, 9, 1], [0, 0, 14, 4, 0, 16, 1], [14, 0, 14, 4, 0, 23, 0.8], [0, 0, 34, 40, 0, 1.2, 1]]],
  'albert-hall': ['#D6BC94', [1434.7, 749.7], [0.979, 0.206], [[0, 0, 67, 52, 0, 9, 1], [0, 0, 42, 30, 9, 15, 1], [0, 0, 16, 16, 15, 25, 0.35]]],
  'masala-chowk': ['#A9583F', [1543.7, 598], [0.983, 0.186], [[0, 15, 34, 5, 0, 3.6, 1], [-15, 0, 5, 24, 0, 3.6, 1], [15, 0, 5, 24, 0, 3.6, 1]]],
  'jal-mahal': ['#C99566', [4049, 5393], [0.13, -0.99], [[0, 0, 66, 66, -1, 9, 1], [-28, -28, 10, 10, 9, 16, 0.4], [28, -28, 10, 10, 9, 16, 0.4], [-28, 28, 10, 10, 9, 16, 0.4], [28, 28, 10, 10, 9, 16, 0.4]]],
};
const rgb = (hex) => [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return Math.round((c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) * 255); });

// material: the plain buildings' one. floor: the height of the ground at x, z.
export function createMasses({ ids, material, floor }) {
  const group = new Group(), all = new Map();
  for (const id of ids) {
    const [hex, [mx, my], [e, n], blocks] = MASSES[id], p = [], normal = [], index = [], colour = rgb(hex);
    for (const [s, d, w, l, from, to, keep] of blocks) {
      const at = (a, b, y, k = 1) => { const u = s + a * w / 2 * k, v = d + b * l / 2 * k; return [u * e - v * n, y, -(u * n + v * e)]; };
      const face = (list, [nx, ny, nz]) => { const o = p.length / 3; for (const q of list) { p.push(...q); normal.push(nx * 127, ny * 127, nz * 127, 0); } index.push(o, o + 1, o + 2, o, o + 2, o + 3); };
      for (const [a, b, a2, b2] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { const u = (a + a2) / 2, v = (b + b2) / 2; face([at(a, b, from), at(a2, b2, from), at(a2, b2, to, keep), at(a, b, to, keep)], [u * e - v * n, 0, -(u * n + v * e)]); }
      face([at(-1, -1, to, keep), at(1, -1, to, keep), at(1, 1, to, keep), at(-1, 1, to, keep)], [0, 1, 0]);
    }
    const g = new BufferGeometry(), count = p.length / 3;
    g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
    g.setAttribute('normal', new BufferAttribute(new Int8Array(normal), 4, true));
    g.setAttribute('tint', new BufferAttribute(new Uint8Array(Array(count).fill([...colour, 0]).flat()), 4, true));
    g.setAttribute('wall', new BufferAttribute(new Uint16Array(count * 4), 4));
    g.setIndex(new BufferAttribute(new Uint16Array(index), 1));
    const m = new Mesh(g, material);
    m.receiveShadow = true;
    m.position.set(mx, 0, -my);
    all.set(id, m);
    group.add(m);
  }
  return { group, show(id, on) { const m = all.get(id); if (!m) return; if (on) m.position.y = floor(m.position.x, m.position.z); m.visible = on; } };
}
