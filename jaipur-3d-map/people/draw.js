// Draws everybody: a few shapes, repeated on the graphics card. Each person is one row of numbers in a small picture (place,
// joint angles, colours) which the vertex shader reads, so moving a crowd costs one small upload a frame.
import { Group, InstancedMesh, BufferGeometry, BufferAttribute, DataTexture, Matrix4, MeshLambertMaterial, DoubleSide } from '../vendor/three-0.187.0.c1c8ac9e.min.js';
import { makeBody, KINDS } from './body.js';

export const WIDE = 8; // numbers of four in a row
const FLOAT = 1015, NEAREST = 1003, NOT_EQUAL = 517, REPLACE = 7681; // three's names for these are not in the bundled part

const POSE = /* glsl */`
  attribute vec4 part; attribute float row;
  uniform highp sampler2D uFolk; uniform vec3 uSun;
  varying vec3 vDye; varying vec3 vRest; varying float vUp;
  vec4 told(int k) { return texelFetch(uFolk, ivec2(k, int(row + .5)), 0); }
  vec3 dye(float v) { vec3 c = vec3(floor(v / 65536.), mod(floor(v / 256.), 256.), mod(v, 256.)) / 255.; return pow(c, vec3(2.2)); }
  // Turns about a line across the body at height y and depth z. Forward for what hangs below it, backward for what stands on it.
  void bend(inout vec3 p, inout vec3 n, float y, float z, float a) {
    float c = cos(a), s = sin(a); vec2 q = vec2(p.y - y, p.z - z);
    p.yz = vec2(y + c * q.x + s * q.y, z - s * q.x + c * q.y);
    n.yz = vec2(c * n.y + s * n.z, -s * n.y + c * n.z);
  }
  void spin(inout vec3 p, inout vec3 n, float a) { float c = cos(a), s = sin(a); p.xz = vec2(c * p.x + s * p.z, -s * p.x + c * p.z); n.xz = vec2(c * n.x + s * n.z, -s * n.x + c * n.z); }
  void stand(out vec3 p, out vec3 n, out float ground) {
    p = position; n = normal;
    vec4 at = told(0), legs = told(1), arms = told(2), trunk = told(3), size = told(5), more = told(6);
    float move = floor(part.x + .5), extra = floor(part.z + .5), left = step(0., p.x), y0 = p.y;
    vec2 leg = mix(legs.zw, legs.xy, left), arm = mix(arms.zw, arms.xy, left);
    float has = extra > 15.5 ? 0. : extra;
    if (move == 2.) {
      bend(p, n, .49, .0, -leg.y * smoothstep(.57, .41, y0));
      bend(p, n, .92, .0, leg.x * smoothstep(.99, .85, y0));
    } else if (move == 4.) {
      float low = smoothstep(1., .62, y0), a = mix(legs.z, legs.x, smoothstep(-.12, .12, p.x)), ahead = max(legs.x, legs.z), behind = min(legs.x, legs.z);
      bend(p, n, .49, .0, -max(0., min(legs.y, legs.w) - .4) * smoothstep(.6, .4, y0)); // seated: the skirt falls from the knee
      a = mix(a, p.z > 0. ? ahead : behind, .55 * smoothstep(.02, .10, abs(p.z)));
      bend(p, n, .94, .0, a * low * more.y);
    }
    if (move == 3.) {
      float side = left * 2. - 1., in_ = smoothstep(.7, 1.5, arm.y);
      vec3 q = p; bend(p, n, 1.115, .0, arm.y * smoothstep(1.16, 1.07, y0));
      p.x -= side * in_ * .55 * max(0., length(p.yz - vec2(1.115, 0.)) - .03) * smoothstep(1.14, 1.06, y0);
      float whole = smoothstep(1.43, 1.33, y0);
      bend(p, n, 1.385, -.005, arm.x * mix(.35, 1., whole));
      p.x += side * more.x * max(0., 1.39 - p.y);
    }
    if (move == 1.) { float w = smoothstep(1.4, 1.53, y0); bend(p, n, 1.49, -.01, -trunk.w * w); spin(p, n, trunk.z * w); }
    if (move != 2. && move != 4.) { float w = smoothstep(.92, 1.12, y0); spin(p, n, trunk.y * w); bend(p, n, .95, 0., -trunk.x * w); }
    if (extra > .5) { // things not worn or carried
      float mask = size.z, on = extra > 15.5 ? 1. - mod(floor(mask / 128.), 2.) : mod(floor(mask / exp2(extra - 1.)), 2.);
      if (extra > 15.5 && mod(mask, 4.) > .5) on = 1.;
      if (on < .5) p = vec3(0., 1., 0.);
    }
    p.y *= size.w; p.xz *= mix(1., size.w, .6) * more.z;
    spin(p, n, at.w);
    ground = at.y; p += at.xyz; p.y += more.w;
    vRest = vec3(position.x, y0, position.z);
    float slot = floor(part.y + .5);
    vec4 dyes = told(4), last = told(7);
    vDye = slot < .5 ? dye(dyes.x) : slot < 1.5 ? dye(dyes.y) : slot < 2.5 ? dye(dyes.z) : slot < 3.5 ? dye(dyes.w) : slot < 4.5 ? dye(last.x > .5 ? dyes.x : dyes.z) : slot < 5.5 ? dye(size.x) : slot < 6.5 ? dye(size.y) : slot < 7.5 ? vec3(.8) : vec3(.014);
    vDye *= part.w / 200.;
    vUp = max(0., p.y - ground);
  }`;

export function createFolk({ shared, phone, most }) {
  const group = new Group(), table = new Float32Array(WIDE * 4 * most), picture = new DataTexture(table, WIDE, most);
  Object.assign(picture, { type: FLOAT, minFilter: NEAREST, magFilter: NEAREST, generateMipmaps: false, internalFormat: 'RGBA32F' });
  const own = { uFolk: { value: picture }, uSun: { value: [0, 1, 0] } };
  const memory = { bytes: table.byteLength };

  const skin = new MeshLambertMaterial({ side: DoubleSide });
  skin.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, own);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${POSE}`)
      .replace('#include <beginnormal_vertex>', 'vec3 stood, objectNormal; float ground; stand(stood, objectNormal, ground);')
      .replace('#include <begin_vertex>', 'vec3 transformed = stood;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDye; varying vec3 vRest; varying float vUp;\nuniform sampler2D uNoise; uniform float uNight;')
      .replace('#include <color_fragment>', /* glsl */`
        // Fades out close to the eye, so nobody fills the screen when the view passes through them
        vec2 cell = mod(floor(gl_FragCoord.xy), 4.); float order = (mod(cell.x + cell.y * 2., 4.) * 4. + mod(cell.y + cell.x * 2., 4.) + .5) / 16.;
        if (order > smoothstep(.5, 1.15, length(vViewPosition))) discard;
        vec4 grain = texture2D(uNoise, vec2(vRest.x * 1.7 + vRest.z * 1.1, vRest.y * 1.3));
        vec3 base = vDye * (.90 + .2 * grain.g) * (.82 + .18 * smoothstep(0., .9, vUp));
        vec3 glow = base * vec3(1., .62, .30) * (exp(-vUp * .34) + .16) * uNight * .5;`)
      .replace('#include <emissivemap_fragment>', 'diffuseColor.rgb = base;\ntotalEmissiveRadiance += glow;');
  };
  // Everybody's shadow, laid flat on the ground away from the sun. Drawn only where the ground is lit, and only once per point.
  const shade = new MeshLambertMaterial({ side: DoubleSide, transparent: true, forceSinglePass: true, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: NOT_EQUAL, stencilZPass: REPLACE });
  shade.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, own);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${POSE}`)
      .replace('#include <beginnormal_vertex>', 'vec3 stood, objectNormal; float ground; stand(stood, objectNormal, ground); objectNormal = vec3(0., 1., 0.);\nstood.xz -= uSun.xz / max(uSun.y, .08) * (stood.y - ground); stood.y = ground + .025;')
      .replace('#include <begin_vertex>', 'vec3 transformed = stood;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', 'float lit = 1.;\n#ifdef USE_SHADOWMAP\nlit = getShadowMask();\n#endif\noutgoingLight = vec3(.05, .045, .07); diffuseColor.a = .52 * lit * smoothstep(.05, .2, uSun.y);\n#include <opaque_fragment>')
      .replace('#include <common>', '#include <common>\nuniform vec3 uSun; varying vec3 vDye; varying vec3 vRest; varying float vUp;')
      .replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>');
  };
  shade.customProgramCacheKey = () => 'folkshade';
  // A soft dark patch under everybody, also in the shade and at night
  const patch = new MeshLambertMaterial({ transparent: true, depthWrite: false });
  patch.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, own);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float row; uniform highp sampler2D uFolk; varying vec2 vAt;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);')
      .replace('#include <begin_vertex>', 'vec4 spot = texelFetch(uFolk, ivec2(0, int(row + .5)), 0); vAt = position.xz; vec3 transformed = position * .42 + spot.xyz + vec3(0., .02, 0.);');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt;')
      .replace('#include <opaque_fragment>', 'float r = min(1., length(vAt)); outgoingLight = vec3(.03); diffuseColor.a = .5 * (1. - r) * (1. - r);\n#include <opaque_fragment>');
  };
  patch.customProgramCacheKey = () => 'folkpatch';

  let Row = null; // three's class for one number per person: the bundle has it only inside InstancedMesh
  const still = new Matrix4();
  const many = (geometry, material, room, order) => {
    const m = new InstancedMesh(geometry, material, room);
    Row ??= m.instanceMatrix.constructor;
    for (let k = 0; k < room; k++) m.setMatrixAt(k, still);
    m.userData.row = new Row(new Float32Array(room), 1);
    geometry.setAttribute('row', m.userData.row);
    Object.assign(m, { frustumCulled: false, count: 0, visible: false, castShadow: false, receiveShadow: true, renderOrder: order });
    m.userData.triangles = geometry.index.count / 3;
    memory.bytes += room * 68;
    group.add(m);
    return m;
  };
  const shape = (part) => { // each mesh needs its own list of rows, the corners are shared
    const g = new BufferGeometry();
    g.setAttribute('position', part.position); g.setAttribute('normal', part.normal); g.setAttribute('part', part.part); g.setIndex(part.index);
    return g;
  };
  const ROOM = phone ? [most, 40, 8] : [most, 90, 22];
  const looks = {}, shades = {};
  let patches = null;
  const ready = (async () => { // a shape at a time, so the page never stalls
    for (const fine of [0, 1, 2]) for (const kind of KINDS) {
      const b = makeBody(kind, fine), part = { position: new BufferAttribute(b.position, 3), normal: new BufferAttribute(b.normal, 4, true), part: new BufferAttribute(b.part, 4), index: new BufferAttribute(b.index, 1) };
      for (const a of Object.values(b)) memory.bytes += a.byteLength;
      looks[`${kind}${fine}`] = many(shape(part), skin, ROOM[fine], 0);
      if (!fine) shades[kind] = many(shape(part), shade, phone ? 40 : 120, 1);
      await new Promise((done) => setTimeout(done));
    }
    const disc = new BufferGeometry(), n = 10, points = [0, 0, 0];
    for (let k = 0; k < n; k++) points.push(Math.cos(k / n * Math.PI * 2) * 1.05, 0, -Math.sin(k / n * Math.PI * 2) * 1.05);
    disc.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
    disc.setIndex(Array.from({ length: n }, (_, k) => [0, k + 1, (k + 1) % n + 1]).flat());
    patches = many(disc, patch, most, 1);
  })();

  let drawn = 0;
  const show = (mesh, rows) => {
    const list = mesh.userData.row, n = Math.min(rows.length, list.array.length);
    let same = mesh.count === n;
    for (let k = 0; k < n; k++) if (list.array[k] !== rows[k]) { list.array[k] = rows[k]; same = false; }
    if (!same) list.needsUpdate = true;
    mesh.count = n; mesh.visible = n > 0;
    drawn += n * mesh.userData.triangles;
  };
  return {
    group, table, memory, ready, materials: [skin, shade, patch], room: ROOM,
    get triangles() { return drawn; },
    // lists: for each kind three lists of rows, far to near. dark: for each kind the rows with a shadow. all: rows with a patch.
    show(lists, dark, all, sun) {
      if (!patches) return;
      drawn = 0;
      own.uSun.value = sun ?? [0, 0, 0];
      for (const kind of KINDS) { for (const fine of [0, 1, 2]) show(looks[`${kind}${fine}`], lists[kind][fine]); show(shades[kind], sun ? dark[kind] : []); }
      show(patches, all);
      picture.needsUpdate = true;
    },
  };
}
