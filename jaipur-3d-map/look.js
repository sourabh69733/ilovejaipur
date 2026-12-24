// Materials, sky and light. Windows, floor lines and lit rooms are drawn by the wall shader, so there are no image files.
import {
  Color, Mesh, MeshLambertMaterial, PlaneGeometry, ShaderMaterial, SphereGeometry, BackSide, AdditiveBlending,
} from './vendor/three-0.187.0.c1c8ac9e.min.js';

export const shared = { uNight: { value: 0 }, uPixel: { value: 1 } };

const WALL_GLSL = /* glsl */`
  varying vec4 vTint;
  varying vec4 vWall;
  uniform float uNight;
  float hash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  // Signed distance to an arched opening: w half width, s height where the arch starts.
  float archway(vec2 q, float w, float s) { return q.y < s ? max(abs(q.x) - w, -q.y) : length(vec2(q.x, q.y - s)) - w; }
`;

export function buildingMaterial() {
  const material = new MeshLambertMaterial();
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 tint;\nattribute vec4 wall;\nvarying vec4 vTint;\nvarying vec4 vWall;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTint = tint;\nvWall = wall * .1;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${WALL_GLSL}`)
      .replace('#include <color_fragment>', /* glsl */`
        vec3 base = vTint.rgb;
        vec3 glow = vec3(0.);
        float px = max(max(fwidth(vWall.x), fwidth(vWall.y)), .001);
        if (vWall.z > 2.4 && vWall.w > 2.3) {
          vec3 pale = vec3(.96, .80, .66), dark = vec3(.105, .014, .028);
          float near = 1. - smoothstep(.3, 1.1, px);
          float floors = max(1., floor(vWall.w / 3.1 + .35)), bays = max(1., floor(vWall.z / 2.7));
          vec2 size = vec2(vWall.z / bays, vWall.w / floors);
          vec2 cell = floor(vec2(vWall.x, vWall.y) / size);
          vec2 q = vec2(vWall.x, vWall.y) - (cell + vec2(.5, 0.)) * size;
          float seed = vTint.a * 255.;
          float pick = hash(cell + vec2(seed, seed * 1.7));
          bool door = cell.y < .5 && pick > .45;
          float w = door ? min(.82, size.x * .34) : min(.46, size.x * .24);
          vec2 o = q - vec2(0., door ? 0. : .95);
          float rise = door ? 1.5 : min(.95, size.y - 2.);
          float d = archway(o, w, max(.35, rise));
          float soft = px * .75;
          float frame = 1. - smoothstep(.13 - soft, .13 + soft, d);
          float hole = 1. - smoothstep(-soft, soft, d);
          float line = 1. - smoothstep(.1 - soft, .1 + soft, min(q.y, size.y - q.y));
          float cap = smoothstep(vWall.w - .38 - soft, vWall.w - .38 + soft, vWall.y);
          vec3 drawn = mix(base, pale, max(frame, max(line * .75, cap)));
          drawn = mix(drawn, dark, hole);
          base = mix(base * .9, drawn, near);
          float lit = step(.62, hash(cell * 1.3 + vec2(seed * 2.1, 7.))) * step(floor(vWall.w / 3.1), 40.);
          vec3 warm = mix(vec3(1., .50, .13), vec3(1., .68, .30), pick);
          glow = warm * uNight * mix(.075, hole * lit * 1.15, near);
        }
        diffuseColor.rgb = base;`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += glow;');
  };
  return material;
}

// Streets and ground. A street's tint alpha says how much lamp light it gets.
export function streetMaterial() {
  const material = new MeshLambertMaterial({ depthWrite: false });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 tint;\nvarying vec4 vTint;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTint = tint;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vTint;\nuniform float uNight;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb = vTint.rgb;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(1., .47, .16) * uNight * vTint.a * vTint.a * .17;');
  };
  return material;
}

// The hand-built monument: plain colours by corner, lit from below at night.
export function monumentMaterial() {
  const material = new MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vUp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvUp = position.y;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vUp;\nuniform float uNight;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .60, .34) * uNight * (.42 + .75 * exp(-vUp * .09));');
  };
  return material;
}

export function lampMaterial() {
  return new ShaderMaterial({
    uniforms: shared, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: /* glsl */`
      uniform float uPixel; varying float vFade;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.);
        gl_Position = projectionMatrix * p;
        float s = uPixel * 5.5 / -p.z;
        vFade = min(1., s / 2.5);
        gl_PointSize = clamp(s, 2.5, 90.);
      }`,
    fragmentShader: /* glsl */`
      uniform float uNight; varying float vFade;
      void main() {
        float d = length(gl_PointCoord - .5) * 2.;
        float a = pow(max(0., 1. - d), 2.2) * .55 + (1. - smoothstep(.1, .2, d)) * .8;
        gl_FragColor = vec4(vec3(1., .72, .38) * a * vFade * uNight, 1.);
      }`,
  });
}

export function makeGround() {
  const ground = new Mesh(new PlaneGeometry(16000, 16000), new MeshLambertMaterial({ color: '#EBD3AF', depthWrite: false }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.renderOrder = -5;
  return ground;
}

export function makeSky() {
  const uniforms = { top: { value: new Color() }, low: { value: new Color() }, glow: { value: new Color() }, sun: { value: null }, uNight: shared.uNight };
  const sky = new Mesh(new SphereGeometry(6000, 24, 12), new ShaderMaterial({
    uniforms, side: BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */`
      varying vec3 vDir; uniform vec3 top, low, glow, sun; uniform float uNight;
      float hash(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      void main() {
        vec3 d = normalize(vDir);
        vec3 c = mix(low, top, smoothstep(0., .42, d.y));
        float s = max(0., dot(d, sun));
        c += glow * (pow(s, 12.) * .22 + pow(s, 180.) * .5 + smoothstep(.99975, .99985, s) * 2.);
        vec3 g = floor(d * 150.), f = fract(d * 150.) - .5;
        c += step(.994, hash(g)) * smoothstep(.32, .1, length(f)) * smoothstep(.06, .3, d.y) * uNight * .6;
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  return sky;
}

// Light by the sun's height in degrees. Values between rows are blended.
const ROWS = [
  //  up   sky top    horizon    from above  from below  amount  sun colour  sun  night
  [-12, '#070B22', '#1D1A3E', '#4A55A0', '#33203F', 0.62, '#FF9A5A', 0.0, 1.0],
  [-5, '#262759', '#A5557A', '#7A70B4', '#5A3350', 0.85, '#FF8A4A', 0.0, 0.9],
  [-0.8, '#4B4A86', '#EE9268', '#C4A2BC', '#8A5560', 1.4, '#FF8A4A', 0.0, 0.45],
  [3, '#6C82B4', '#FFC08C', '#E6C9C6', '#A56C60', 1.75, '#FF9C58', 2.0, 0.0],
  [12, '#79AFD4', '#FFE0BC', '#E6E4E6', '#B97A64', 1.65, '#FFCF9A', 2.7, 0.0],
  [35, '#69ADD8', '#F8E9D4', '#F6F2EA', '#C08870', 1.55, '#FFF0DA', 3.0, 0.0],
].map((r) => r.map((v) => (typeof v === 'string' ? new Color(v) : v)));

export function lightAt(elevation) {
  let i = 0;
  while (i < ROWS.length - 2 && elevation > ROWS[i + 1][0]) i++;
  const a = ROWS[i], b = ROWS[i + 1], t = Math.min(1, Math.max(0, (elevation - a[0]) / (b[0] - a[0])));
  const [, top, low, above, below, amount, sunColour, sun, night] = a.map((v, k) => (v.isColor ? v.clone().lerp(b[k], t) : v + (b[k] - v) * t));
  return { top, low, above, below, amount, sunColour, sun, night };
}
