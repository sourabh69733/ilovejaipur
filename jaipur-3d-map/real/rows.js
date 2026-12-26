// The parked scooters on a phone: each one is drawn fine or simple by how near it is, or not at all out of view, not a whole row of 66 metres at once. The two
// shapes of a row are one mesh each (street-worker.js), with the same scooters in the same order, so this only picks parts of their index.
import { Vector3 } from '../vendor/three-0.187.0.c1c8ac9e.min.js';

const FINE = 780, SIMPLE = 136; // corners of one scooter, as in footpath/bike-shapes.js
const NEAR = 45, AGAIN = 3, BESIDE = 7; // metres: fine up to here, and so much further for one that is fine already. So near they are always drawn
const GONE = 1, TURNED = Math.cos(0.06), SPARE = 0.16; // it looks again when the camera has gone so many metres or turned so far, and draws a little more to each side than is seen, radians

// near, far: the two meshes of a row. Nothing if they are not what is said above
export function createRow(near, far) {
  const [n, m] = [near, far].map((mesh, k) => mesh.geometry.attributes.position.count / [FINE, SIMPLE][k]);
  if (!Number.isInteger(n) || n !== m) return null;
  const parts = [near, far].map((mesh) => { const { geometry } = mesh, all = geometry.index.array.slice(); return { mesh, geometry, all, each: all.length / n }; });
  if (!parts.every((p) => Number.isInteger(p.each))) return null;
  const place = near.geometry.attributes.position, fine = new Array(n).fill(true), last = new Vector3(1e9, 0, 0), way = new Vector3(), was = new Vector3();
  near.updateWorldMatrix(true, false);
  const at = fine.map((_, k) => { const v = new Vector3(), one = new Vector3(); for (let i = k * FINE; i < (k + 1) * FINE; i++) v.add(one.fromBufferAttribute(place, i)); return v.divideScalar(FINE).applyMatrix4(near.matrixWorld); });
  let drawn = '', wide = 0;
  return {
    get fine() { return parts[0].mesh.userData.triangles > 0; }, get simple() { return parts[1].mesh.userData.triangles > 0; },
    look(camera, trim) {
      const eye = camera.position, half = Math.atan(Math.tan(camera.fov * Math.PI / 360) * Math.max(1, camera.aspect)) + SPARE;
      camera.getWorldDirection(way);
      if (eye.distanceTo(last) < GONE && way.dot(was) > TURNED && half <= wide) return;
      last.copy(eye); was.copy(way); wide = half + 0.02;
      at.forEach((p, k) => { fine[k] = p.distanceTo(eye) < (NEAR + (fine[k] ? AGAIN : 0)) * trim; });
      // Looking down on it, all of it counts
      const flat = Math.hypot(way.x, way.z), turned = Math.atan2(way.z, way.x), seen = at.map((p) => { const x = p.x - eye.x, z = p.z - eye.z; return flat < 0.7 || Math.hypot(x, z) < BESIDE || Math.abs(Math.atan2(Math.sin(Math.atan2(z, x) - turned), Math.cos(Math.atan2(z, x) - turned))) < wide; });
      const now = fine.map((is, k) => (seen[k] ? +is : 2)).join('');
      if (now === drawn) return;
      drawn = now;
      parts.forEach(({ mesh, geometry, all, each }, which) => {
        const { index } = geometry; let to = 0;
        fine.forEach((is, k) => { if (seen[k] && is === !which) { index.array.set(all.subarray(k * each, (k + 1) * each), to); to += each; } });
        index.clearUpdateRanges(); if (to) { index.addUpdateRange(0, to); index.needsUpdate = true; }
        geometry.setDrawRange(0, to); mesh.userData.triangles = to / 3;
      });
    },
  };
}
