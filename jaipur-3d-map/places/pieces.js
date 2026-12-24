// Draws a part of a place in the pieces its worker cut it into (cutUp in real/stone.js), so what is out of view costs nothing.
// Its shadow has a simpler list of its own, drawn only into the shadow picture.
import { Mesh, BufferGeometry, BufferAttribute, Sphere, Vector3 } from '../vendor/three-0.187.0.c1c8ac9e.min.js';

export function inPieces(part, whole, material, shadow) {
  const make = (index, [from, count, x, y, z, r]) => {
    const g = new BufferGeometry();
    for (const [name, a] of Object.entries(whole.attributes)) g.setAttribute(name, a);
    g.setIndex(new BufferAttribute(index.subarray(from, from + count), 1));
    g.boundingSphere = new Sphere(new Vector3(x, y, z), r);
    const m = new Mesh(g, material);
    m.receiveShadow = true;
    return m;
  };
  const list = part.pieces.map((p) => { const m = make(part.index, p); m.userData.coarse = p[6]; return m; });
  if (shadow) for (const p of part.castPieces) {
    const m = make(part.castIndex, p);
    m.userData.shadow = m.castShadow = true;
    m.userData.triangles = p[1] / 3;
    m.geometry.setDrawRange(0, 0);
    m.onBeforeShadow = () => m.geometry.setDrawRange(0, p[1]);
    m.onAfterShadow = () => m.geometry.setDrawRange(0, 0);
    list.push(m);
  }
  return list;
}
// Pieces more than 120 m away leave out their triangles under 0.03 square metres, about a dot on a phone.
export function coarsen(meshes, group, camera) {
  for (const { userData: { coarse }, geometry: g } of meshes) if (coarse !== undefined) g.setDrawRange(0, at.copy(g.boundingSphere.center).add(group.position).distanceTo(camera.position) - g.boundingSphere.radius > 120 ? coarse : Infinity);
}
const at = new Vector3();
// Triangles a mesh draws, and those it casts
export const drawnBy = (m) => Math.min(m.geometry.index.count, m.geometry.drawRange.count) / 3;
export const castBy = (m) => m.userData.triangles ?? drawnBy(m);
