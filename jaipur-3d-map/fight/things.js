// What flies about in the fight: chappals and money, and the soft dark under everybody. One draw call each, however many there are.
import { InstancedMesh, MeshLambertMaterial, ShaderMaterial, BufferGeometry, BufferAttribute, Matrix4, Color, DoubleSide } from '../vendor/three-0.187.0.c1c8ac9e.min.js';

const paint = (hex) => { const c = new Color(hex); return [c.r, c.g, c.b]; };
export const WHAT = { chappal: 0, note: 1, glass: 2 };

// All of them in one shape. which: the thing a corner belongs to. dyed: 1 where a copy has its own colour. z is ahead, y up, in metres
function shapes() {
  const p = [], c = [], w = [], i = [];
  const corner = (at, colour, which, dyed) => { p.push(...at); c.push(...paint(colour)); w.push(which, dyed); return p.length / 3 - 1; };
  const quad = (a, b, d, e, colour, which, dyed = 0) => { const k = [a, b, d, e].map((q) => corner(q, colour, which, dyed)); i.push(k[0], k[1], k[2], k[0], k[2], k[3]); };
  // A chappal, a good deal bigger than life, so that you see it on a phone: the sole with a waist, and a Y of straps
  const foot = [[-0.2, 0.05], [-0.16, 0.075], [-0.06, 0.066], [0.04, 0.07], [0.12, 0.088], [0.18, 0.074], [0.21, 0.03]];
  for (let k = 0; k < foot.length - 1; k++) {
    const [z0, w0] = foot[k], [z1, w1] = foot[k + 1];
    quad([-w0, 0.035, z0], [w0, 0.035, z0], [w1, 0.035, z1], [-w1, 0.035, z1], '#F3EBDD', WHAT.chappal); quad([-w0, 0, z0], [w0, 0, z0], [w1, 0, z1], [-w1, 0, z1], '#FFFFFF', WHAT.chappal, 1);
    for (const e of [-1, 1]) quad([e * w0, 0, z0], [e * w0, 0.035, z0], [e * w1, 0.035, z1], [e * w1, 0, z1], '#FFFFFF', WHAT.chappal, 1);
  }
  for (const e of [-1, 1]) { quad([e * 0.066, 0.034, -0.05], [e * 0.07, 0.034, -0.005], [e * 0.012, 0.085, 0.075], [0, 0.078, 0.045], '#FFFFFF', WHAT.chappal, 1); quad([0, 0.078, 0.045], [e * 0.012, 0.085, 0.075], [e * 0.008, 0.035, 0.14], [0, 0.035, 0.125], '#FFFFFF', WHAT.chappal, 1); }
  // A note, a little bent
  quad([-0.045, 0, -0.1], [0.045, 0, -0.1], [0.045, 0.02, 0], [-0.045, 0.02, 0], '#B58CC4', WHAT.note); quad([-0.045, 0.02, 0], [0.045, 0.02, 0], [0.045, 0, 0.1], [-0.045, 0, 0.1], '#C9A2D6', WHAT.note);
  // A small glass of chai
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, b = (k + 1) / 6 * Math.PI * 2, at = (t, r, y) => [Math.cos(t) * r, y, Math.sin(t) * r]; quad(at(a, 0.03, 0), at(b, 0.03, 0), at(b, 0.038, 0.085), at(a, 0.038, 0.085), '#A5622C', WHAT.glass); quad(at(a, 0.038, 0.085), at(b, 0.038, 0.085), at(b, 0.04, 0.11), at(a, 0.04, 0.11), '#E8E4DA', WHAT.glass); }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('paint', new BufferAttribute(new Float32Array(c), 3)); g.setAttribute('which', new BufferAttribute(new Float32Array(w), 2)); g.setIndex(i);
  g.computeVertexNormals();
  return g;
}

export function createThings({ shared, most = 40, patches = 34 }) {
  const geometry = shapes(), material = new MeshLambertMaterial({ side: DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = shared.uNight;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 paint; attribute vec2 which; attribute vec4 dye; varying vec3 vPaint;')
      .replace('#include <begin_vertex>', 'vec3 transformed = abs(which.x - dye.w) < .5 ? position : vec3(0.); vPaint = mix(paint, dye.rgb, which.y);');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPaint; uniform float uNight;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb = vPaint;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vPaint * (.12 + .5 * uNight);');
  };
  material.customProgramCacheKey = () => 'fightthings';
  const mesh = new InstancedMesh(geometry, material, most), Row = mesh.instanceMatrix.constructor, dye = new Row(new Float32Array(most * 4), 4);
  mesh.setMatrixAt(0, new Matrix4()); geometry.setAttribute('dye', dye);
  const flat = new BufferGeometry(); flat.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1]), 3)); flat.setIndex([0, 1, 2, 0, 2, 3]);
  const dark = new ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'varying vec2 vAt; void main() { vAt = position.xz; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 vAt; void main() { gl_FragColor = vec4(.02, .02, .03, smoothstep(0., .75, 1. - min(1., length(vAt))) * .55); }',
  });
  const shade = new InstancedMesh(flat, dark, patches), matrix = new Matrix4();
  shade.setMatrixAt(0, matrix);
  for (const m of [mesh, shade]) Object.assign(m, { frustumCulled: false, visible: false, count: 0 });
  shade.renderOrder = 1;
  let n = 0, k = 0;
  return {
    meshes: [mesh, shade],
    begin() { n = k = 0; },
    // m: 16 numbers, a matrix. tint: [red, green, blue]
    add(what, m, tint = [1, 1, 1]) { if (n >= most) return; mesh.instanceMatrix.array.set(m, n * 16); dye.array.set([...tint, WHAT[what]], n * 4); n++; },
    under(x, y, z, wide) { if (k >= patches) return; matrix.makeScale(wide, 1, wide).setPosition(x, y + 0.03, z).toArray(shade.instanceMatrix.array, k++ * 16); },
    end() { for (const [m, c] of [[mesh, n], [shade, k]]) { m.count = c; m.visible = c > 0; if (c) m.instanceMatrix.needsUpdate = true; } dye.needsUpdate = n > 0; return n * geometry.index.count / 3 + k * 2; },
    dispose() { geometry.dispose(); flat.dispose(); material.dispose(); dark.dispose(); mesh.dispose(); shade.dispose(); },
  };
}
