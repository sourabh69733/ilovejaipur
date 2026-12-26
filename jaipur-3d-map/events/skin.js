// How the shapes of kit.js are drawn: one material for all of them, in many copies. Each copy has
//   pose: [step or how far the wheels have turned, head to the side, head down, how much of the other pose]
//   state: [red, green, blue of what is dyed, version]
// Also the soft dark patch under everything.
import { InstancedMesh, MeshLambertMaterial, ShaderMaterial, BufferGeometry, BufferAttribute, DataTexture, Matrix4, DoubleSide } from '../vendor/three-0.187.0.c1c8ac9e.min.js';

// uNight and uNoise come from the map (real/look.js) when it lends them. Without it: noon, and a plain grey
export const lent = (shared) => { const grey = new DataTexture(new Uint8Array([128, 128, 128, 128]), 1, 1); grey.needsUpdate = true; return { uNight: { value: 0 }, uNoise: { value: grey }, ...shared }; };

export function createSkin(shared, clock) {
  const material = new MeshLambertMaterial({ side: DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uNight: shared.uNight, uClock: clock });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', /* glsl */`#include <common>
      attribute vec4 paint, joint, pose, state; attribute vec3 lie; uniform float uClock;
      varying vec3 vPaint; varying vec2 vFlat; varying float vGlow; varying float vWater;
      void turnUp(inout vec2 p, inout vec2 n, vec2 at, float a) { float c = cos(a), s = sin(a); p -= at; p = at + vec2(c * p.x - s * p.y, s * p.x + c * p.y); n = vec2(c * n.x - s * n.y, s * n.x + c * n.y); }
      void place(out vec3 p, out vec3 n) {
        p = mix(position, lie, pose.w); n = normal;
        vec2 at = joint.xy;
        if (joint.z > 3.5) turnUp(p.xy, n.xy, at, -pose.x);
        else if (joint.z > 2.5) p.z += sin(uClock * 1.7 + state.w + instanceMatrix[3].x) * .22 * joint.w * clamp(at.y - p.y, 0., .8);
        else if (joint.z > 1.5) {
          at.y -= pose.w * .6; float k = smoothstep(at.x - .1, at.x + .3, p.x + max(0., p.y - at.y) * .5) * joint.w;
          turnUp(p.xy, n.xy, at, -pose.z * k);
          float a = -pose.y * k, c = cos(a), s = sin(a); p.x -= at.x; p.xz = vec2(c * p.x + s * p.z, -s * p.x + c * p.z); p.x += at.x; n.xz = vec2(c * n.x + s * n.z, -s * n.x + c * n.z);
        } else if (joint.z > .5) turnUp(p.xy, n.xy, at, sin(pose.x) * .42 * joint.w * (1. - pose.w));
        float code = floor(paint.w * 255. + .5), kind = code < 9.5 ? 0. : floor(code / 10.), only = mod(code, 10.);
        if ((kind > .5 && abs(only - state.w) > .5) || (code == 5. && abs(state.w - 1.) < .5)) p = vec3(0., -9., 0.);
        vPaint = pow(paint.rgb, vec3(2.2)); if (code == 1.) vPaint *= state.rgb;
        vGlow = code == 2. ? .9 : kind == 2. ? 1.5 : kind == 3. ? 2.2 * step(.5, fract(uClock * 2.2 + (paint.b > paint.r ? .5 : 0.))) : code == 7. ? pose.z * 1.6 : 0.;
        vWater = code == 4. ? 1. : 0.;
      }`)
      .replace('#include <beginnormal_vertex>', 'vec3 placed, objectNormal; place(placed, objectNormal);')
      .replace('#include <begin_vertex>', 'vec3 transformed = placed; vFlat = placed.xz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPaint; varying vec2 vFlat; varying float vGlow; varying float vWater; uniform float uNight, uClock;')
      .replace('#include <color_fragment>', /* glsl */`
        vec3 base = vPaint, glow = vPaint * vGlow * (.55 + .9 * uNight);
        if (vWater > .5) { // muddy water, with the sky in it where you look along it
          vec2 q = vFlat + .22 * sin(vFlat.yx * 3.7 + uClock * vec2(.7, -.5)); float r = sin(dot(q, vec2(5.1, 2.3)) + uClock * 1.6) * sin(dot(q, vec2(-1.9, 7.9)) - uClock * 1.3) * (.6 + .4 * sin(dot(q, vec2(2.7, -3.3)))), flatly = 1. - abs(normalize(vViewPosition).y);
          base = mix(vPaint, vec3(.22, .30, .38) * (1. - .85 * uNight), clamp(.35 + .6 * flatly * flatly + r * .13, 0., .92));
          glow = vec3(.3) * smoothstep(.6, 1., r) * (1. - uNight);
        } else glow += base * vec3(1., .62, .30) * .42 * uNight; // the light of the street
        diffuseColor.rgb = base;`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += glow;');
  };
  material.customProgramCacheKey = () => 'events';
  return material;
}

const matrix = new Matrix4();
// Copies of one shape. begin(), add() for each, end()
export function createCopies(geometry, material, most, order = 0) {
  const mesh = new InstancedMesh(geometry, material, most), Row = mesh.instanceMatrix.constructor, pose = new Row(new Float32Array(most * 4), 4), state = new Row(new Float32Array(most * 4), 4);
  mesh.setMatrixAt(0, matrix.makeRotationY(0));
  geometry.setAttribute('pose', pose); geometry.setAttribute('state', state);
  Object.assign(mesh, { frustumCulled: false, receiveShadow: true, visible: false, count: 0, renderOrder: order });
  let n = 0;
  return {
    mesh, get count() { return n; },
    begin() { n = 0; },
    // u, v and h as on the road. The street's own frame has x = v and z = -u (real/stretch.js)
    add(o, y, posed, dyed, size = 1, tilt = 0) {
      if (n >= most) return;
      matrix.makeRotationY(Math.PI / 2 - o.h);
      const e = matrix.elements;
      if (tilt) { const c = Math.cos(tilt), s = Math.sin(tilt), up = [0, 1, 0], z = [e[8], e[9], e[10]]; for (let k = 0; k < 3; k++) { e[4 + k] = up[k] * c + z[k] * s; e[8 + k] = z[k] * c - up[k] * s; } } // leans to a side
      for (let k = 0; k < 11; k++) e[k] *= size;
      e[12] = o.v; e[13] = y; e[14] = -o.u;
      matrix.toArray(mesh.instanceMatrix.array, n * 16);
      pose.array.set(posed, n * 4); state.array.set(dyed, n * 4); n++;
    },
    end() { mesh.count = n; mesh.visible = n > 0; if (n) for (const a of [mesh.instanceMatrix, pose, state]) a.needsUpdate = true; return n * geometry.index.count / 3; },
    dispose() { geometry.dispose(); mesh.dispose(); },
  };
}

// The dark under things: one flat square each, darkest in the middle. pose: how dark
export function createShade(most) {
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'attribute vec4 pose; varying vec2 vAt; varying float vDark; void main() { vAt = position.xz; vDark = pose.z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position * vec3(pose.x, 1., pose.y), 1.); }',
    fragmentShader: 'varying vec2 vAt; varying float vDark; void main() { float r = 1. - min(1., length(vAt)); gl_FragColor = vec4(.02, .02, .03, smoothstep(0., .75, r) * vDark); }',
  });
  return createCopies(g, material, most, 1);
}
