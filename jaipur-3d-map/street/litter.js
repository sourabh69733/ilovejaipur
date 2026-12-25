// A few dry leaves and scraps of paper at the edge of the road. They stir when something drives past and settle again. One draw
// call. There are only as many as lie near you, so the street stays clean to look at.
import { InstancedMesh, BufferGeometry, BufferAttribute, Color, Matrix4, MeshLambertMaterial, DoubleSide } from '../vendor/three-0.187.0.c1c8ac9e.min.js';

const TINTS = ['#7A5B34', '#8C6A3A', '#6B5A2E', '#94713F', '#5F6135', '#D8D2C4', '#CFC7B4'], SEEN = 42;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function createLitter({ phone, street, camera, rnd = Math.random }) {
  const most = phone ? 26 : 48, g = new BufferGeometry(); // a small piece with a fold in the middle
  g.setAttribute('position', new BufferAttribute(new Float32Array([-0.5, 0.12, -0.6, -0.42, 0.1, 0.5, 0, 0, 0.62, 0, 0, -0.5, 0.5, 0.16, 0.42, 0.4, 0.12, -0.55]), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array([0.2, 0.97, 0, 0.2, 0.97, 0, 0, 1, 0, 0, 1, 0, -0.25, 0.96, 0, -0.25, 0.96, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4, 3, 4, 5]);
  const mesh = new InstancedMesh(g, new MeshLambertMaterial({ side: DoubleSide }), most), a = mesh.instanceMatrix.array, tint = new Color();
  Object.assign(mesh, { frustumCulled: false, count: 0, visible: false, castShadow: false, receiveShadow: true });
  const still = new Matrix4();
  const list = Array.from({ length: most }, (_, k) => {
    mesh.setMatrixAt(k, still); mesh.setColorAt(k, tint.set(TINTS[Math.floor(rnd() * TINTS.length)]));
    return { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, turn: rnd() * 6.28, roll: 0, spin: 0, size: 0.07 + rnd() * 0.07, up: false, on: false };
  });
  const open = (x, z) => street.walk.room(x, z) > 0.1;
  function drop(p, you, first) { // along the kerbs near you, not where you would see it appear
    for (let k = 0; k < 6; k++) {
      const [u0] = street.local(you.x, you.z), u = u0 + (rnd() - 0.5) * 2 * SEEN, right = rnd() < 0.5, v = (right ? 5.9 : -9.4) + (rnd() - 0.5) * 1.3 + (right ? 0.2 : 0), [x, z] = street.world(u, v), c = camera.position, m = camera.matrixWorld.elements;
      if (Math.hypot(u, v) < 32 || u < -130 || u > 236 || !open(x, z)) continue;
      if (!first && Math.hypot(x - c.x, z - c.z) < 26 && -(x - c.x) * m[8] - (z - c.z) * m[10] > 0) continue;
      Object.assign(p, { x, z, y: street.floor(x, z), vx: 0, vy: 0, vz: 0, roll: 0, up: false, on: true });
      return;
    }
  }
  let begun = false;
  return {
    mesh, list,
    step(dt, { you, traffic, slow }) {
      for (const p of list) {
        if (!p.on || Math.hypot(p.x - you.x, p.z - you.z) > SEEN + 6) drop(p, you, !begun);
        if (!p.on || slow || !dt) continue;
        for (const [x, z, dx, dz, l, w] of traffic) { // the wind of something driving past: along with it, up, and to the side
          const ox = p.x - x, oz = p.z - z; if (Math.abs(ox) + Math.abs(oz) > 6) continue;
          const on = ox * dx + oz * dz, off = oz * dx - ox * dz, gap = Math.abs(off) - w;
          if (on > l || on < -l - 1.6 || gap > (p.up ? 1.7 : 1.2)) continue;
          const k = (1 - clamp(gap, 0, 1.7) / 1.7) * dt * 17, lift = p.y - street.floor(p.x, p.z) < 0.35 ? k : 0, e = Math.sign(off) * (0.35 + 0.5 * (gap < 0.2));
          p.vx += (dx - dz * e) * k; p.vz += (dz + dx * e) * k; p.vy += lift * (0.55 + rnd() * 0.5); p.spin += (rnd() - 0.5) * k * 14; p.up = true;
        }
        if (!p.up) continue;
        const floor = street.floor(p.x, p.z), drag = Math.exp(-dt * (p.y > floor + 0.03 ? 1.5 : 5)), v = Math.hypot(p.vx, p.vz), top = v > 2.6 ? 2.6 / v : 1;
        p.vx *= drag * top; p.vz *= drag * top; p.vy = clamp(p.vy - dt * 3.2, -0.8, 1.3); p.spin *= Math.exp(-dt * 1.6);
        const x = p.x + p.vx * dt, z = p.z + p.vz * dt;
        if (open(x, z)) { p.x = x; p.z = z; } else { p.vx *= -0.3; p.vz *= -0.3; }
        p.y += p.vy * dt; p.turn += p.spin * dt; p.roll += p.spin * dt * 1.3;
        const low = street.floor(p.x, p.z);
        if (p.y <= low) { p.y = low; p.vy = 0; p.roll *= Math.exp(-dt * 12); if (Math.hypot(p.vx, p.vz) < 0.04) { p.up = false; p.roll = 0; } }
      }
      begun = true;
    },
    draw(show) {
      let n = 0;
      if (show) for (const p of list) {
        const k = n++ * 16, s = p.on ? p.size : 0, c = Math.cos(p.turn), e = Math.sin(p.turn), cr = Math.cos(p.roll), sr = Math.sin(p.roll);
        a[k] = c * cr * s; a[k + 1] = sr * s; a[k + 2] = -e * cr * s; a[k + 4] = -c * sr * s; a[k + 5] = cr * s; a[k + 6] = e * sr * s; a[k + 8] = e * s; a[k + 9] = 0; a[k + 10] = c * s;
        a[k + 12] = p.x; a[k + 13] = p.y + 0.012 + Math.abs(sr) * s * 0.5; a[k + 14] = p.z;
      }
      mesh.count = n; mesh.visible = n > 0;
      if (n) mesh.instanceMatrix.needsUpdate = true;
    },
    rest() { for (const p of list) if (p.up) { p.y = street.floor(p.x, p.z); p.vx = p.vy = p.vz = p.roll = 0; p.up = false; } },
  };
}
