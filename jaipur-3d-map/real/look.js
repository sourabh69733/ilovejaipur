// Materials, sky and light for the real look. The pictures are painted in code by paint.js.
import {
  Color, Vector3, Mesh, MeshLambertMaterial, PlaneGeometry, ShaderMaterial, SphereGeometry, Texture, DataTexture,
  BackSide, DoubleSide, AdditiveBlending, SRGBColorSpace, RepeatWrapping, LinearFilter, LinearMipmapLinearFilter, ACESFilmicToneMapping,
} from '../vendor/three-0.187.0.c1c8ac9e.min.js';
import { STREET_LAMPS, SHORE_LAMPS, CITY_LAMPS } from './lamps.js';

const atlas = new Texture(), mask = new Texture(), noise = new DataTexture(new Uint8Array([128, 128, 128, 128]), 1, 1);
export const shared = {
  uNight: { value: 0 }, uLow: { value: 0 }, uOpen: { value: 1 }, uPixel: { value: 1 }, uAtlas: { value: atlas }, uMask: { value: mask }, uNoise: { value: noise },
  uSelf: { value: new Vector3() }, uUp: { value: new Vector3() }, // your chest and the way up, as the camera sees them
};

// The atlas arrives from the worker. Until then nothing that needs it is on screen.
export function setPictures([colours, where], grain, sharp) {
  for (const [texture, image] of [[atlas, colours], [mask, where]]) {
    texture.image = image;
    texture.flipY = false;
    texture.generateMipmaps = true;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.anisotropy = sharp;
    texture.needsUpdate = true;
  }
  atlas.colorSpace = SRGBColorSpace;
  noise.image = { data: grain, width: 256, height: 256 };
  noise.wrapS = noise.wrapT = RepeatWrapping;
  noise.magFilter = LinearFilter;
  noise.minFilter = LinearMipmapLinearFilter;
  noise.generateMipmaps = true;
  noise.anisotropy = sharp;
  noise.dispose();
  noise.needsUpdate = true;
  return [atlas, mask, noise];
}

export function setup(renderer) {
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
}

const PICTURES = /* glsl */`
  uniform sampler2D uAtlas, uMask, uNoise; uniform float uNight;
  float hash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  vec3 spill(float up) { return vec3(1., .62, .30) * (exp(-up * .34) + .16 * exp(-up * .09)); }`;

// Every ordinary building. Windows come from the atlas, chosen per bay, so no picture is stored per building.
export function buildingMaterial() {
  const material = new MeshLambertMaterial({ side: DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 tint;\nattribute vec4 wall;\nvarying vec4 vTint;\nvarying vec4 vWall;\nvarying vec2 vFlat;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTint = tint;\nvWall = wall * .1;\nvFlat = position.xz * .2;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec4 vTint;\nvarying vec4 vWall;\nvarying vec2 vFlat;\n${PICTURES}`)
      .replace('#include <color_fragment>', /* glsl */`
        vec3 base = vTint.rgb, glow = vec3(0.);
        float seed = floor(vTint.a * 255. + .5);
        bool bazaar = mod(seed, 2.) > .5;
        bool isWall = vWall.w > .05 && vWall.z > .05;
        vec4 n = texture2D(uNoise, isWall ? vec2((vWall.x + seed) * .06, vWall.y * .05) : vFlat * .045);
        if (isWall) {
          base *= .80 + .30 * n.g;
          base *= 1. - .38 * n.b * smoothstep(vWall.w - 4., vWall.w, vWall.y);      // rain streaks from the top
          base *= .55 + .45 * smoothstep(0., 2.6, vWall.y);                          // dirt and shade at the foot
          float body = vWall.w - .9;
          if (gl_FrontFacing && vWall.z > 2.6 && vWall.w > 2.6 && vWall.y < body) {
            float floors = max(1., floor(body / 3.1 + .4)), bays = max(1., floor(vWall.z / 3.4 + .2));
            vec2 size = vec2(vWall.z / bays, body / floors), at = vWall.xy / size, k = floor(at), q = at - k;
            float pick = hash(k + vec2(seed, seed * 1.7)), side = hash(vec2(seed, floor(vWall.z * 7.)));
            bool ground = k.y < .5;
            float cell = bazaar
              ? (ground ? 8. + floor(pick * 6.) : (side < .25 ? 3. : floor(pick * 5.)))
              : (ground ? (pick < .16 ? 11. : pick < .42 ? 14. : pick < .7 ? 15. : 6.) : (pick < .30 ? 15. : 5. + floor(pick * 2.99)));
            if (side > .62 && !bazaar) cell = 15.;
            vec2 grid = vec2(8., 4.), from = vec2(mod(cell, 8.), floor(cell / 8.));
            vec2 uv = (from + clamp(vec2(q.x, 1. - q.y), .012, .988)) / grid;
            vec2 dx = dFdx(vWall.xy / size) / grid, dy = dFdy(vWall.xy / size) / grid;
            vec3 art = textureGrad(uAtlas, uv, dx, dy).rgb, m = textureGrad(uMask, uv, dx, dy).rgb;
            base = mix(art * (.78 + .22 * n.g), base * art * 1.45, m.g);
            float lit = step(ground && bazaar ? .25 : .60, hash(k * 1.3 + vec2(seed * 2.1, 7.)));
            glow = mix(vec3(1., .58, .22), vec3(1., .86, .66), step(.6, pick)) * art * m.r * lit * uNight * 2.2 + vec3(1., .6, .25) * m.r * lit * uNight * .10;
            if (bazaar) glow += base * spill(vWall.y) * uNight * .35;
          } else if (gl_FrontFacing && vWall.y >= body && vWall.w > 2.6) {
            base *= vWall.y > vWall.w - .14 ? 1.12 : vWall.y < body + .12 ? .62 : .96;   // coping, and the shade line under the parapet
          } else if (!gl_FrontFacing) base *= .72;
        } else {
          base *= .62 + .62 * n.g;
          base = mix(base, base * vec3(.50, .47, .45), smoothstep(.55, 1., n.a) * .65);
        }
        diffuseColor.rgb = base;`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += glow;');
  };
  return material;
}

// Roads and ground everywhere. A street's tint alpha says how much lamp light it gets.
const GROUND = /* glsl */`
  uniform float uLow;
  vec3 asphalt(vec2 p, vec3 tone) {
    vec4 a = texture2D(uNoise, p * .31), b = texture2D(uNoise, p * .021);
    float worn = smoothstep(.35, .95, b.a);
    return tone * (.80 + .36 * a.r + .20 * (b.g - .5)) * (1. + .14 * worn) * mix(vec3(1.), vec3(2.05, 1.8, 1.55), uLow); // with a low sun the bright sky lies on it
  }
  vec3 dusty(vec2 p, vec3 tone) {
    vec4 a = texture2D(uNoise, p * .23), b = texture2D(uNoise, p * .013);
    return tone * (.70 + .30 * a.r + .55 * (b.g - .3)) * mix(vec3(1.), vec3(.74, .74, .78), smoothstep(.4, 1., b.a));
  }`;

export function streetMaterial() {
  const material = new MeshLambertMaterial({ depthWrite: false });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 tint;\nvarying vec4 vTint;\nvarying vec2 vFlat;\nvarying vec2 vPost;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);')
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position.x, 0., position.z); // its height holds the metres along the street\nvPost = vec2(position.y * .05, tint.a * 255. - 254.);\nvTint = tint;\nvFlat = (modelMatrix * vec4(transformed, 1.)).xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec4 vTint;\nvarying vec2 vFlat;\nvarying vec2 vPost;\n${PICTURES}${GROUND}${CITY_LAMPS}`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb = asphalt(vFlat, vTint.rgb);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .74, .48) * uNight * (vTint.a > .9 ? .34 + 2.6 * lampsAt(vPost) : .16);');
  };
  return material;
}

export function makeGround() {
  const material = new MeshLambertMaterial({ color: '#8B8072', depthWrite: false });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vFlat;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlat = (modelMatrix * vec4(position, 1.)).xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vFlat;\n${PICTURES}${GROUND}`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb = dusty(vFlat, diffuse);');
  };
  const ground = new Mesh(new PlaneGeometry(16000, 16000), material);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.renderOrder = -5;
  return ground;
}

const clear = []; // the same two materials, seen through where they stand in your way
// Vehicles, drawn many at a time, are brighter in the lamps' light. Everything else stands still and is lit by its height.
const LAMPED = `#ifdef USE_INSTANCING\nvarying float vLamp;\n${STREET_LAMPS}\n#endif`;
const VARIED = '#ifdef USE_INSTANCING\nvarying float vLamp;\n#endif';
const LAMPLIT = '#ifdef USE_INSTANCING\nvLamp = lampsAt((instanceMatrix * vec4(position, 1.)).xz) * (.55 + .45 * normal.y);\n#endif';
const INSTANCES = '#ifdef USE_INSTANCING\nglow = glow * .8 + base * vec3(1., .78, .52) * vLamp * uNight * 1.5;\n#endif';
// The detailed stretch: atlas pictures by corner, with a colour for the parts that take one. holes: railings, leaves, parapet teeth.
// Shop fronts show shutters when the share of shops open (uOpen) is below what they need. near: people and small things fade
// out close to the eye, so nobody fills the screen when you walk through them. see: what stands between the camera and you fades out.
export function stretchMaterial(holes = false, near = false, see = false) {
  const material = new MeshLambertMaterial({ side: DoubleSide, alphaTest: holes ? 0.42 : 0 });
  material.alphaToCoverage = false;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${LAMPED}\nattribute vec4 tint;\nattribute vec4 pic;\nuniform float uOpen;\nvarying vec4 vTint;\nvarying vec4 vPic;\nvarying vec3 vAt;\nvarying float vSide;\nvarying float vShut;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvTint = tint;\nvPic = pic;\nvAt = position;\nvSide = 1. - abs(normal.y);\nfloat when = floor(tint.a * 255. + .5);\n${LAMPLIT}\nvShut = when > 128.5 && when < 254.5 && (when - 130.) / 118. > uOpen ? 1. : 0.;${near ? '\nif (vShut > .5) transformed = vec3(0.); // goods put away' : ''}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${VARIED}\nvarying vec4 vTint;\nvarying vec4 vPic;\nvarying vec3 vAt;\nvarying float vSide;\nvarying float vShut;\n${see ? 'uniform vec3 uSelf, uUp;\n' : ''}${PICTURES}`)
      .replace('#include <color_fragment>', /* glsl */`
        ${near ? 'vec2 cell = mod(floor(gl_FragCoord.xy), 4.); float order = (mod(cell.x + cell.y * 2., 4.) * 4. + mod(cell.y + cell.x * 2., 4.) + .5) / 16.;\n        if (order > smoothstep(.7, 1.9, length(vViewPosition))) discard;' : ''}
        ${see ? `vec2 cell = mod(floor(gl_FragCoord.xy), 4.); float order = (mod(cell.x + cell.y * 2., 4.) * 4. + mod(cell.y + cell.x * 2., 4.) + .5) / 16.;
        float along = clamp(-dot(vViewPosition, uSelf) / dot(uSelf, uSelf), 0., 1.), wide = mix(1.2, .4, along);
        vec3 off = -vViewPosition - uSelf * along; float high = dot(-vViewPosition - uSelf, uUp);
        if (vSide > .7 && high > -.2) off -= uUp * dot(off, uUp); // a post goes to its very top, a roof only where it touches the line
        if (along < .88 && order > smoothstep(wide * .55, wide, length(off))) discard;` : ''}
        vec2 at = vShut > .5 ? (vec2(3., 1.) + fract(vPic.xy * vec2(8., 4.))) / vec2(8., 4.) : vPic.xy; // the shuttered cell
        vec4 art = texture2D(uAtlas, at);
        ${holes ? 'diffuseColor.a = art.a; art.rgb /= max(art.a, .3);' : ''}
        vec3 m = texture2D(uMask, at).rgb;
        vec4 n = texture2D(uNoise, vec2((vAt.x + vAt.z) * .11, vAt.y * .07));
        vec3 base = mix(art.rgb, vTint.rgb * art.rgb * 1.4, m.g) * vPic.z;
        base *= .84 + .28 * n.g;
        base *= 1. - .16 * n.b * vSide;
        vec3 glow = art.rgb * m.r * vec3(1., .80, .56) * 2.6 * uNight * vPic.w * (1. - .85 * vShut) + base * spill(max(0., vAt.y - 1.)) * uNight * .55;`)
      .replace('#include <emissivemap_fragment>', `diffuseColor.rgb = base;\n${INSTANCES}\ntotalEmissiveRadiance += glow;`)
      .replace('#include <alphatest_fragment>', holes ? '#include <alphatest_fragment>' : '');
  };
  if (near) material.customProgramCacheKey = () => 'near';
  if (see) material.customProgramCacheKey = () => 'see' + holes;
  else if (!near) material.userData.clear = () => clear[+holes] ??= stretchMaterial(holes, false, true);
  return material;
}

// Floodlight on Hawa Mahal: warm, from below.
export function monumentMaterial() {
  const material = stretchMaterial();
  material.userData.clear = null;
  const inner = material.onBeforeCompile;
  material.onBeforeCompile = (shader) => {
    inner(shader);
    shader.fragmentShader = shader.fragmentShader.replace('base * spill(max(0., vAt.y - 1.)) * uNight * .55', 'base * vec3(1., .60, .24) * uNight * (.40 + 1.75 * exp(-max(0., vAt.y) * .085)) * (.35 + .65 * smoothstep(-.6, .5, -normalize(vNormal).y + .6))');
  };
  material.customProgramCacheKey = () => 'flood';
  return material;
}

// Real photos on walls. cutout: the front of Hawa Mahal, whose sky is see-through. Plain terracotta until the picture arrives.
export function photoMaterial(cutout = false) {
  const blank = new DataTexture(new Uint8Array([168, 106, 84, 255]), 1, 1);
  blank.colorSpace = SRGBColorSpace;
  blank.needsUpdate = true;
  const own = { uPhoto: { value: blank } }, material = new MeshLambertMaterial({ side: DoubleSide, alphaTest: cutout ? 0.5 : 0 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, own);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${LAMPED}\nattribute vec4 tint;\nattribute vec4 pic;\nvarying vec4 vTint;\nvarying vec4 vPic;\nvarying vec3 vAt;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvTint = tint;\nvPic = pic;\nvAt = position;\n${LAMPLIT}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${VARIED}\nuniform sampler2D uPhoto;\nvarying vec4 vTint;\nvarying vec4 vPic;\nvarying vec3 vAt;\n${PICTURES}`)
      .replace('#include <color_fragment>', /* glsl */`
        vec4 art = texture2D(uPhoto, vPic.xy);
        ${cutout ? 'diffuseColor.a = art.a;' : ''}
        vec3 base = art.rgb * vTint.rgb * vPic.z;
        ${cutout ? 'base = max(vec3(0.), mix(vec3(dot(base, vec3(.3, .59, .11))), base, 1.1)) * .97;' : 'base *= 1.08;'}
        float up = max(0., vAt.y - 1.);
        ${cutout
    ? 'vec3 glow = base * vec3(1., .60, .24) * uNight * (.45 + 1.9 * exp(-up * .085));'
    : 'float dark = 1. - smoothstep(.015, .07, dot(art.rgb, vec3(.333)));\nvec3 glow = base * spill(up) * uNight * .55 + vec3(1., .66, .34) * dark * vPic.w * uNight * .9;'}`)
      .replace('#include <emissivemap_fragment>', `diffuseColor.rgb = base;\n${INSTANCES}\ntotalEmissiveRadiance += glow;`);
  };
  material.customProgramCacheKey = () => `photo${cutout}`;
  material.userData.show = (image, sharp) => {
    const picture = new Texture(), old = own.uPhoto.value;
    picture.image = image;
    picture.flipY = false;
    picture.colorSpace = SRGBColorSpace;
    picture.minFilter = LinearMipmapLinearFilter;
    picture.anisotropy = sharp;
    picture.needsUpdate = true;
    own.uPhoto.value = picture;
    old.dispose();
    return picture;
  };
  return material;
}

// The stretch's ground. pic holds metres across and along; tint alpha holds what it is.
// shore: the lamps stand in one row along Jal Mahal's promenade, not in the dividers of the old city.
export function pavedMaterial(shore = false) {
  const material = new MeshLambertMaterial({ depthWrite: false });
  material.customProgramCacheKey = () => `paved${shore}`;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 tint;\nattribute vec2 pic;\nvarying vec4 vTint;\nvarying vec2 vPic;\nvarying vec2 vFlat;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTint = tint;\nvPic = pic;\nvFlat = position.xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec4 vTint;\nvarying vec2 vPic;\nvarying vec2 vFlat;\nuniform float uOpen;\n${PICTURES}${GROUND}${shore ? SHORE_LAMPS : STREET_LAMPS}`)
      .replace('#include <color_fragment>', /* glsl */`
        float kind = floor(vTint.a * 255. + .5);
        vec3 base;
        vec4 wide = texture2D(uNoise, vFlat * .017);
        if (kind < 1.5) {                                                    // 1: asphalt, pic.x is metres from the lane's middle
          base = asphalt(vFlat, vTint.rgb);
          float track = exp(-pow(abs(abs(vPic.x) - .8) * 1.5, 2.));          // wheels keep two bands darker and cleaner
          base *= 1. - .14 * track;
          base = mix(base, base * vec3(1.55, 1.42, 1.24), smoothstep(2.2, 4.2, abs(vPic.x)) * .55 * (.5 + wide.g));   // dust at the edges
          vec2 patchAt = floor(vFlat / vec2(5.5, 3.5)); float mended = step(.93, hash(patchAt));
          base *= 1. - .24 * mended;
        } else if (kind < 2.5) {                                             // 2: worn paint
          base = mix(asphalt(vFlat, vec3(.063, .063, .063)), vTint.rgb, smoothstep(.42, .80, texture2D(uNoise, vFlat * .4).r * .8 + wide.g * .55) * .62);
        } else {                                                             // 3: stone slabs, 4: rough paving
          base = dusty(vFlat, vTint.rgb);
          vec2 slab = vPic / (kind < 3.5 ? vec2(.9, .6) : vec2(.45, .3)); slab.x += .5 * mod(floor(slab.y), 2.);
          vec2 edge = abs(fract(slab) - .5), w = fwidth(slab);
          float joint = max(smoothstep(.47 - w.x, .5, edge.x), smoothstep(.45 - w.y, .5, edge.y)) * (1. - smoothstep(.15, .5, max(w.x, w.y)));
          base *= (1. - .38 * joint) * (.88 + .24 * hash(floor(slab)));
        }
        diffuseColor.rgb = base;`)
      .replace('#include <emissivemap_fragment>', /* glsl */`
        ${shore ? 'float lamp = lampsAt(vec2(kind < 1.5 ? vPic.x + 20.5 : vPic.x, vPic.y)), rest = .22;'
    : 'float lamp = lampsAt(vFlat), rest = kind < 2.5 ? .42 : .34 + .75 * uOpen * smoothstep(9., 15., min(abs(vFlat.x), abs(vFlat.y)));      // and the shops light the pavement before them'}
        totalEmissiveRadiance += diffuseColor.rgb * uNight * (vec3(1., .80, .58) * rest + vec3(1., .74, .47) * 3.2 * lamp);`);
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
        float s = uPixel * 3.6 / -p.z;
        vFade = min(1., s / 2.2);
        gl_PointSize = clamp(s, 2.2, 110.);
      }`,
    fragmentShader: /* glsl */`
      uniform float uNight; varying float vFade;
      void main() {
        float d = length(gl_PointCoord - .5) * 2.;
        float a = pow(max(0., 1. - d), 3.) * .42 + (1. - smoothstep(.05, .16, d)) * 1.;
        gl_FragColor = vec4(vec3(1., .86, .66) * a * vFade * uNight, 1.);
      }`,
  });
}

export function makeSky() {
  const uniforms = { top: { value: new Color() }, low: { value: new Color() }, glow: { value: new Color() }, sun: { value: null }, uNight: shared.uNight, uNoise: shared.uNoise };
  const sky = new Mesh(new SphereGeometry(6000, 32, 16), new ShaderMaterial({
    uniforms, side: BackSide, depthWrite: false, fog: false, toneMapped: true,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */`
      varying vec3 vDir; uniform vec3 top, low, glow, sun; uniform float uNight; uniform sampler2D uNoise;
      float hash(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      void main() {
        vec3 d = normalize(vDir);
        float up = max(d.y, 0.);
        vec3 c = mix(low, top, 1. - exp(-up * 5.2));
        float s = max(0., dot(d, sun));
        c += glow * (pow(s, 8.) * .16 + pow(s, 64.) * .25 + pow(s, 900.) * 1.2 + smoothstep(.99982, .9999, s) * 12.);
        vec2 q = d.xz / (d.y + .16);
        float cloud = texture2D(uNoise, q * .10).g * .6 + texture2D(uNoise, q * .31 + .3).g * .4;
        c = mix(c, mix(low * 1.12, vec3(dot(top, vec3(.5))), .25) + glow * .06, smoothstep(.52, .80, cloud) * .34 * smoothstep(.02, .3, d.y) * (1. - uNight * .8));
        // The low hills north and east of the old city, mostly lost in haze.
        float a = atan(d.x, -d.z), where = smoothstep(-1.7, -.9, a) * (1. - smoothstep(2.1, 2.7, a));
        float ridge = (.028 + .030 * texture2D(uNoise, vec2(a * .16, .37)).g + .012 * texture2D(uNoise, vec2(a * .9, .71)).g) * where;
        c = mix(c, mix(low, top * .35 + vec3(.05, .035, .025) * (1. - uNight), .34), smoothstep(.0012, -.0012, d.y - ridge) * smoothstep(-.004, .02, d.y) * .75);
        vec3 g = floor(d * 190.), f = fract(d * 190.) - .5;
        c += step(.9965, hash(g)) * smoothstep(.28, .08, length(f)) * smoothstep(.12, .5, d.y) * uNight * .35;
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  return sky;
}

// Light by the sun's height in degrees. Values between rows are blended. With a low sun the streets are all in shade, and the
// light from the sky is turned up, as eyes and cameras do.
const ROWS = [
  //  up   sky top    horizon    from above  from below  amount  sun colour  sun  night
  [-12, '#070A16', '#2B2830', '#5C6890', '#5A4A40', 1.25, '#FF9A5A', 0.0, 1.0],
  [-5, '#141B38', '#4A4150', '#5C6892', '#54443E', 1.4, '#FF8A4A', 0.0, 0.9],
  [-0.8, '#35456F', '#C98D6A', '#A0A4BE', '#75605A', 1.9, '#FF8A4A', 0.0, 0.5],
  [3, '#4C6690', '#E2B48A', '#CACCDA', '#B89C8A', 3.7, '#FFA25E', 3.0, 0.0],
  [12, '#4F7FB4', '#DCCFB8', '#D0D7E3', '#C2A892', 3.7, '#FFD6A6', 4.3, 0.0],
  [35, '#4A80BC', '#D6DADA', '#CBD8E8', '#BFA896', 3.0, '#FFF0DC', 4.9, 0.0],
].map((r) => r.map((v) => (typeof v === 'string' ? new Color(v) : v)));

export function lightAt(elevation) {
  let i = 0;
  while (i < ROWS.length - 2 && elevation > ROWS[i + 1][0]) i++;
  const a = ROWS[i], b = ROWS[i + 1], t = Math.min(1, Math.max(0, (elevation - a[0]) / (b[0] - a[0])));
  const [, top, low, above, below, amount, sunColour, sun, night] = a.map((v, k) => (v.isColor ? v.clone().lerp(b[k], t) : v + (b[k] - v) * t));
  return { top, low, above, below, amount, sunColour, sun, night };
}
