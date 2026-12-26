// Draws all stalls of a ride as one mesh, so in one draw call: every part has a number, and the graphics card looks up where it is
// in a small picture. Which stalls, and how fine, is a list of triangles that is put together again when that changes.
import { Mesh, MeshLambertMaterial, BufferGeometry, BufferAttribute, DataTexture, Group, DoubleSide } from '../vendor/three-0.187.0.c1c8ac9e.min.js';
import { Kit } from '../events/kit.js';
import { lent } from '../events/skin.js';
import { SHAPES } from './shapes.js';

const FLOAT = 1015, NEAREST = 1003, ACROSS = 128; // numbers of three's that are not in the bundled part, and how wide the picture is
const known = new Map(); // each shape once
function shapeOf(o) {
  const key = `${o.look} ${o.base} ${o.size}${o.full ? ' full' : ''}${o.red ? ' red' : ''}`;
  if (!known.has(key)) { const K = new Kit(); SHAPES[o.look](K, o.base, o); if (o.size !== 1) K.p = K.p.map((x) => x * o.size); known.set(key, K); }
  return known.get(key);
}

export function createDrawing({ shared: given, phone = false, calm = false }) {
  const group = new Group(), shared = lent(given), clock = { value: 0 }, table = { value: null }, FAR = phone ? 75 : 150, FINE = phone ? 32 : 60, BACK = 13;
  const material = new MeshLambertMaterial({ side: DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uNight: shared.uNight, uParts: table, uClock: clock });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', /* glsl */`#include <common>
      attribute vec4 paint; attribute float part; uniform highp sampler2D uParts; uniform float uClock; varying vec3 vPaint; varying float vGlow;
      void put(out vec3 p, out vec3 n) {
        int k = int(part + .5); ivec2 at = ivec2((k % ${ACROSS / 2}) * 2, k / ${ACROSS / 2});
        vec4 a = texelFetch(uParts, at, 0), b = texelFetch(uParts, at + ivec2(1, 0), 0); float code = floor(paint.w * 255. + .5);
        p = position; n = normal;
        if (code == 5. || code == 6.) p.x += (sin(uClock * 1.9 + a.x * 2. + p.y * 3.) * .09 + .03) * clamp(.6 - p.y, 0., 1.3); // hangs
        if (code == 7. || code == 8.) p.y += sin(uClock * 21. + p.x * 4.5) * .10 * smoothstep(-.6, -2., p.x) + sin(uClock * 15. + p.z * 7.) * .012; // streams
        if (code == 9. || code == 10.) { // wings: on the back, or beating
          float z = abs(p.z), w = sign(p.z), b1 = sin(uClock * 27. + part * 2.4) * 1.05 + .2;
          p = mix(vec3(p.x - z * .5, p.y - z * .14, w * (.055 + z * .05)), vec3(p.x, p.y + sin(b1) * z, w * cos(b1) * z), clamp(a.w - 1., 0., 1.));
        }
        p *= min(a.w, 1.);
        float c = cos(b.x), s = sin(b.x); p.xz = vec2(c * p.x + s * p.z, -s * p.x + c * p.z); n.xz = vec2(c * n.x + s * n.z, -s * n.x + c * n.z);
        vec3 k3 = vec3(-cos(b.z), 0., -sin(b.z)); c = cos(b.y); s = sin(b.y); // over a level line, towards b.z
        p = p * c + cross(k3, p) * s + k3 * dot(k3, p) * (1. - c); n = n * c + cross(k3, n) * s + k3 * dot(k3, n) * (1. - c);
        p += a.xyz; vPaint = pow(paint.rgb, vec3(2.2));
        if (code == 1. || code == 6. || code == 7. || code == 9.) vPaint *= pow(vec3(floor(b.w / 65536.), mod(floor(b.w / 256.), 256.), mod(b.w, 256.)) / 255., vec3(2.2));
        vGlow = code == 2. ? 1.4 : 0.;
      }`)
      .replace('#include <beginnormal_vertex>', 'vec3 placed, objectNormal; put(placed, objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed = placed;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPaint; varying float vGlow; uniform float uNight;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb = vPaint;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vPaint * (vGlow * (.5 + uNight) + vec3(1., .62, .30) * .42 * uNight);');
  };
  material.customProgramCacheKey = () => 'footpath';
  let mesh = null, ranges = [], all = null, picture = null, key = '', triangles = 0, start = false;

  function write(o) {
    const k = o.id * 8, d = picture.image.data;
    d[k] = o.v; d[k + 1] = o.y; d[k + 2] = -o.u; d[k + 3] = o.hide ? 0 : 1 + (o.flap ?? 0); d[k + 4] = Math.PI / 2 - o.h; d[k + 5] = o.tilt; d[k + 6] = o.axis; d[k + 7] = parseInt((o.dye ?? '#FFFFFF').slice(1), 16);
  }
  function drop() { if (!mesh) return; mesh.removeFromParent(); mesh.geometry.dispose(); picture.dispose(); mesh = null; }
  return {
    group, get triangles() { return group.visible ? triangles : 0; }, get memory() { return mesh ? Object.values(mesh.geometry.attributes).reduce((n, a) => n + a.array.byteLength, mesh.geometry.index.array.byteLength + all.byteLength) : 0; },
    // At the start of a ride
    build(stalls) {
      drop();
      let corners = 0, count = 0, n = 0;
      const rank = (o) => (o.later ? 2 : o.small ? 1 : 0), list = stalls.map((s) => [...s.parts].sort((a, b) => rank(a) - rank(b)));
      for (const parts of list) for (const o of parts) { const K = shapeOf(o); corners += K.p.length / 3; count += K.i.length; o.id = n++; }
      const p = new Float32Array(corners * 3), nn = new Int8Array(corners * 4), c = new Uint8Array(corners * 4), id = new Float32Array(corners), Index = corners > 65535 ? Uint32Array : Uint16Array; all = new Index(count);
      let at = 0, i = 0; ranges = [];
      for (const parts of list) { const r = [i, i, i, i]; for (const o of parts) { const K = shapeOf(o); p.set(K.p, at * 3); nn.set(K.n, at * 4); c.set(K.c, at * 4); id.fill(o.id, at, at + K.p.length / 3); for (const e of K.i) all[i++] = e + at; at += K.p.length / 3; for (let q = rank(o) + 1; q < 4; q++) r[q] = i; } ranges.push(r); }
      const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(p, 3)); g.setAttribute('normal', new BufferAttribute(nn, 4, true)); g.setAttribute('paint', new BufferAttribute(c, 4, true)); g.setAttribute('part', new BufferAttribute(id, 1)); g.setIndex(new BufferAttribute(new Index(count), 1));
      const rows = Math.ceil(n * 2 / ACROSS) || 1; picture = new DataTexture(new Float32Array(ACROSS * rows * 4), ACROSS, rows); Object.assign(picture, { type: FLOAT, minFilter: NEAREST, magFilter: NEAREST, generateMipmaps: false, internalFormat: 'RGBA32F', needsUpdate: true }); table.value = picture;
      for (const s of stalls) for (const o of s.parts) write(o);
      mesh = new Mesh(g, material); Object.assign(mesh, { frustumCulled: false, receiveShadow: true, castShadow: false }); group.add(mesh); key = ''; start = true; group.visible = false;
    },
    show(stalls, me, dt, view = me.h) {
      if (!mesh) return;
      clock.value += dt * (calm ? 0.3 : 1);
      const c = Math.cos(view), e = Math.sin(view), drawn = stalls.map((s) => { const x = s.u - me.u, y = s.v - me.v, on = x * c + y * e, far = Math.hypot(x, y); return far > FAR || on < -BACK || Math.abs(y * c - x * e) > 14 + Math.max(0, on + 9) * 1.1 ? 0 : far > FINE ? 1 : s.hit ? 3 : 2; }), now = drawn.join('') + stalls.map((s) => s.version).join('');
      if (now !== key) {
        key = now; const index = mesh.geometry.index; let n = 0;
        drawn.forEach((level, k) => { if (level) { const part = all.subarray(ranges[k][0], ranges[k][level]); index.array.set(part, n); n += part.length; } });
        index.needsUpdate = true; mesh.geometry.setDrawRange(0, n); triangles = n / 3; group.visible = n > 0;
      }
      let moved = start; start = false;
      for (const s of stalls) if (s.awake && (s.live || (s.hit && s.t < 14))) { moved = true; for (const o of s.parts) write(o); }
      if (moved) picture.needsUpdate = true;
    },
    rest() { group.visible = false; key = ''; triangles = 0; }, dispose() { drop(); material.dispose(); group.removeFromParent(); },
  };
}
