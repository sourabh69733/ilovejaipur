// The land between the ten places: hills and lakes from Copernicus GLO-30 (places/LICENSE.txt). One coarse ground for all of
// Jaipur, and a finer one around a place that has its own. Units as in map.js: metres, x east, y up, z south.
import { Group, Mesh, BufferGeometry, BufferAttribute, MeshLambertMaterial, ShaderMaterial, Color, Box3, Sphere, Vector3 } from './vendor/three-0.187.0.c1c8ac9e.min.js';
import { get } from './get.js';

const APRON = 25000; // the coarse ground's edge runs on flat to the horizon

// Reads a ground file made by tools/3d-tiles/terrain.py.
export async function readGround(name) {
  const blob = await get(name), data = await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = new DataView(data).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, n)));
  const cells = head.nx * head.ny;
  return { ...head, heights: new Int16Array(data, 4 + n, cells), kinds: new Uint8Array(data, 4 + n + cells * 2, cells), bytes: blob.size };
}

const heightIn = (g, x, z) => { // bilinear, or null outside
  const fx = (x - g.x0) / g.step, fy = (-z - g.y0) / g.step;
  if (fx < 0 || fy < 0 || fx > g.nx - 1 || fy > g.ny - 1) return null;
  const i = Math.min(g.nx - 2, Math.floor(fx)), j = Math.min(g.ny - 2, Math.floor(fy)), a = fx - i, b = fy - j, h = (p, q) => g.heights[(j + q) * g.nx + i + p] / 10;
  return (h(0, 0) * (1 - a) + h(1, 0) * a) * (1 - b) + (h(0, 1) * (1 - a) + h(1, 1) * a) * b;
};

// A mesh for a ground. edge: 'apron' runs on to the horizon, 'skirt' hangs down so no gap shows where it meets the coarse one.
function groundMesh(g, material, edge, blocks) {
  const W = g.nx + 2, H = g.ny + 2, position = new Float32Array(W * H * 3), normal = new Int8Array(W * H * 4), kind = new Uint8Array(W * H * 2);
  const h = (i, j) => g.heights[Math.min(g.ny - 1, Math.max(0, j)) * g.nx + Math.min(g.nx - 1, Math.max(0, i))] / 10;
  // Height over the lake a point belongs to, for the shore. Far from water it reads as high and dry.
  const over = (x, y, up) => {
    let least = 9;
    for (const { box: [x0, y0, x1, y1], level } of g.lakes) {
      const out = Math.hypot(Math.max(0, x0 - x, x - x1), Math.max(0, y0 - y, y - y1));
      if (!out) return up - level;
      least = Math.min(least, Math.max(0.6, up - level) + out * 0.04);
    }
    return least;
  };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const ci = Math.min(g.nx - 1, Math.max(0, i - 1)), cj = Math.min(g.ny - 1, Math.max(0, j - 1)), outer = i === 0 || j === 0 || i === W - 1 || j === H - 1, k = j * W + i;
    let x = g.x0 + ci * g.step, y = g.y0 + cj * g.step, up = h(ci, cj);
    // Hills at the edge of the coarse ground sink into the plain, so nothing past the haze stands against the sky
    if (edge === 'apron') { const k = Math.min(1, Math.min(ci, cj, g.nx - 1 - ci, g.ny - 1 - cj) / 8); up = Math.min(up, 10 + (up - 10) * k); }
    if (outer && edge === 'apron') { x += (i === 0 ? -APRON : i === W - 1 ? APRON : 0); y += (j === 0 ? -APRON : j === H - 1 ? APRON : 0); up = Math.min(up, 10); } // the plain beyond, not a shelf at the hills' height
    if (outer && edge === 'skirt') up -= 12;
    position.set([x, up, -y], k * 3);
    const dx = (h(ci + 1, cj) - h(ci - 1, cj)) / (2 * g.step), dy = (h(ci, cj + 1) - h(ci, cj - 1)) / (2 * g.step), l = Math.hypot(dx, dy, 1);
    normal.set([-dx / l * 127, 1 / l * 127, dy / l * 127, 0], k * 4);
    kind.set([g.kinds[cj * g.nx + ci] === 2 ? 1 : 0, Math.min(255, Math.max(0, (over(x, y, up) + 3) * 20))], k * 2); // town, and height over the water in twentieths from 3 m below
  }
  // In blocks, so the ground behind you is not drawn
  const group = new Group(), corners = { position: new BufferAttribute(position, 3), normal: new BufferAttribute(normal, 4, true), kind: new BufferAttribute(kind, 2) }, cut = (k, n) => Math.round((n - 1) * k / blocks);
  group.userData = { bytes: position.byteLength + normal.byteLength + kind.byteLength, triangles: (W - 1) * (H - 1) * 2 };
  for (let v = 0; v < blocks; v++) for (let u = 0; u < blocks; u++) {
    const [i0, i1, j0, j1] = [cut(u, W), cut(u + 1, W), cut(v, H), cut(v + 1, H)], index = new (W * H > 65535 ? Uint32Array : Uint16Array)((i1 - i0) * (j1 - j0) * 6), box = new Box3(), at = new Vector3();
    let n = 0;
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; index.set([a, b, c, b, d, c], n); n += 6; }
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) box.expandByPoint(at.fromArray(position, (j * W + i) * 3));
    const geometry = new BufferGeometry();
    for (const [name, a] of Object.entries(corners)) geometry.setAttribute(name, a);
    geometry.setIndex(new BufferAttribute(index, 1));
    geometry.boundingSphere = box.getBoundingSphere(new Sphere());
    const mesh = new Mesh(geometry, material);
    mesh.receiveShadow = true;
    mesh.renderOrder = -4;
    group.userData.bytes += index.byteLength;
    group.add(mesh);
  }
  return group;
}

// The same ground for a drive, in one draw call: as it is around x and z, and beyond that, where all is haze, one cell for each 4 by 4
function farMesh(g, whole, x, z, round) {
  const { attributes } = whole.children[0].geometry, W = g.nx + 2, H = g.ny + 2, BIG = 4, index = [], at = attributes.position;
  const cell = (i0, j0, i1, j1) => { const a = j0 * W + i0, b = j0 * W + i1, c = j1 * W + i0, d = j1 * W + i1; index.push(a, b, c, b, d, c); };
  for (let j = 0; j < H - 1; j += BIG) for (let i = 0; i < W - 1; i += BIG) {
    const i1 = Math.min(W - 1, i + BIG), j1 = Math.min(H - 1, j + BIG), a = j * W + i, d = j1 * W + i1;
    const out = Math.hypot(Math.max(0, at.getX(a) - x, x - at.getX(d)), Math.max(0, z - at.getZ(a), at.getZ(d) - z)); // z runs the other way
    if (out > round) cell(i, j, i1, j1); else for (let q = j; q < j1; q++) for (let p = i; p < i1; p++) cell(p, q, p + 1, q + 1);
  }
  const geometry = new BufferGeometry();
  for (const [name, a] of Object.entries(attributes)) geometry.setAttribute(name, a);
  geometry.setIndex(index);
  return Object.assign(new Mesh(geometry, whole.children[0].material), { receiveShadow: true, renderOrder: -4, frustumCulled: false, userData: { x, z } });
}

// Where a place digs into the ground: up to six boxes [west, north, east, south] in x and z
const NONE = new Array(24).fill(1e9), pits = { value: NONE };

// Dry ground: sandy on the plain, scrub and rock on the hills. hole: where a finer ground is drawn instead.
function groundMaterial(shared, hole) {
  const material = new MeshLambertMaterial({ color: '#8B8072' }); // no polygon offset: it would let the lakes' water cover the shore in high views
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, { uHole: hole ?? { value: [1e9, 1e9, 1e9, 1e9] }, uPits: pits });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 kind;\nvarying float vOver;\nvarying float vTown;\nvarying vec3 vAt;\nvarying float vSteep;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOver = kind.y / 20. - 3.;\nvTown = kind.x;\nvAt = (modelMatrix * vec4(position, 1.)).xyz;\nvSteep = 1. - normal.y;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uNoise; uniform vec4 uHole; uniform vec4 uPits[6]; varying float vOver; varying float vTown; varying vec3 vAt; varying float vSteep;`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfor (int k = 0; k < 6; k++) if (vAt.x > uPits[k].x && vAt.x < uPits[k].z && vAt.z > uPits[k].y && vAt.z < uPits[k].w) discard;\nfloat over = vOver + (texture2D(uNoise, vAt.xz * .031).g - .5) * .9 + (texture2D(uNoise, vAt.xz * .17).r - .5) * .35;   // an uneven shore\nif (vOver < -.02 || over < -.12 || (vAt.x > uHole.x && vAt.x < uHole.z && vAt.z > uHole.y && vAt.z < uHole.w)) discard;') // under a lake no ground is drawn, so a palace's reflection shows
      .replace('#include <color_fragment>', /* glsl */`
        vec4 a = texture2D(uNoise, vAt.xz * .023), b = texture2D(uNoise, vAt.xz * .0021);
        vec3 sand = diffuse * (.70 + .30 * a.r + .55 * (b.g - .3));
        vec3 scrub = mix(vec3(.30, .29, .19), vec3(.42, .37, .26), b.r) * (.75 + .5 * a.g);   // dry Aravalli bush
        vec3 rock = vec3(.50, .44, .36) * (.8 + .4 * a.b);
        float hill = smoothstep(.035, .12, vSteep + .04 * b.b) * (1. - vTown);
        vec3 c = mix(sand, mix(scrub, rock, smoothstep(.25, .55, vSteep + .2 * a.a)), hill);
        float green = smoothstep(.25, .7, over) * (1. - smoothstep(2.2, 6., over));   // grass and reeds along the water, then a strip of wet mud
        c = mix(c, vec3(.27, .31, .15) * (.6 + .8 * a.g), green * .8);
        c = mix(vec3(.20, .17, .12) * (.8 + .4 * a.r), c, smoothstep(.02, .4, over));
        diffuseColor.rgb = c;`);
  };
  material.customProgramCacheKey = () => 'ground';
  return material;
}

// Water: the sky's colour at a glancing look, the lake's own darker colour straight down, ripples that move only while the
// map is drawing, and a glint of the sun.
function waterMaterial(sky) {
  const uniforms = {
    top: sky.top, low: sky.low, glow: sky.glow, sun: sky.sun, uTime: { value: 0 }, uDay: { value: 1 }, uNoise: sky.uNoise,
    fogColor: { value: new Color() }, fogNear: { value: 1 }, fogFar: { value: 2000 },
  };
  return new ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, fog: true,
    vertexShader: /* glsl */`
      #include <fog_pars_vertex>
      varying vec3 vAt;
      void main() {
        vAt = (modelMatrix * vec4(position, 1.)).xyz;
        vec4 mvPosition = viewMatrix * vec4(vAt, 1.);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      #include <fog_pars_fragment>
      uniform vec3 top, low, glow, sun; uniform float uTime, uDay; uniform sampler2D uNoise; varying vec3 vAt;
      void main() {
        vec2 p = vAt.xz;
        vec4 a = texture2D(uNoise, p * .045 + vec2(uTime * .010, uTime * .006)), b = texture2D(uNoise, p * .11 - vec2(uTime * .013, -uTime * .009));
        vec3 n = normalize(vec3((a.r + b.g - 1.) * .10, 1., (a.g + b.r - 1.) * .10));
        vec3 v = normalize(cameraPosition - vAt), r = reflect(-v, n);
        float fresnel = .04 + .96 * pow(1. - max(dot(n, v), 0.), 5.);
        vec3 seen = mix(low, top, smoothstep(0., .5, r.y)) + glow * pow(max(dot(r, sun), 0.), 260.) * 4. * step(0., sun.y);
        vec3 deep = vec3(.10, .17, .16) * (.35 + .65 * uDay);
        vec3 c = mix(deep, seen, .25 + .7 * fresnel);
        // Nothing is drawn under the water but a palace upside down, which shows through as its reflection, most at a low angle.
        gl_FragColor = vec4(c, .74 - .36 * fresnel);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}

// sky: the sky's uniforms, so the water shows the same colours
export function createWorld({ scene, shared, sky, phone = false }) {
  const hole = { value: [1e9, 1e9, 1e9, 1e9] }, dry = groundMaterial(shared, hole), finer = groundMaterial(shared, null), wet = waterMaterial(sky);
  let coarse = null, fine = null, fineMesh = null, coarseMesh = null, plain = null;
  const waters = [], memory = { bytes: 0 }; let shown = true;
  const lake = (l) => {
    const [x0, y0, x1, y1] = l.box, g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array([x0, l.level, -y0, x1, l.level, -y0, x1, l.level, -y1, x0, l.level, -y1]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.computeBoundingSphere();
    const m = new Mesh(g, wet);
    m.renderOrder = 2;
    m.userData.level = l.level;
    m.userData.box = l.box;
    return m;
  };
  return {
    get ready() { return !!coarse; },
    get grid() { return coarse; },
    memory, materials: [dry, wet, finer],
    async load() {
      coarse = await readGround('places/terrain.bin.gz');
      coarseMesh = groundMesh(coarse, dry, 'apron', phone ? 2 : 4); // a phone does better with a few more triangles than with 16 draw calls
      memory.bytes += coarseMesh.userData.bytes;
      scene.add(coarseMesh);
      for (const l of coarse.lakes) { const m = lake(l); waters.push(m); scene.add(m); }
      return coarse.bytes;
    },
    // A finer ground for one place. The coarse one is cut away under it.
    // Returns the bytes it holds.
    setFine(g) {
      if (fineMesh) { scene.remove(fineMesh); for (const m of fineMesh.children) m.geometry.dispose(); fineMesh = null; }
      fine = g;
      hole.value = [1e9, 1e9, 1e9, 1e9];
      if (!g) return 0;
      fineMesh = groundMesh(g, finer, 'skirt', 1); // its own material: the hole in the coarse ground is where this one is
      scene.add(fineMesh);
      const e = g.step * 0.5; // the coarse ground stops just inside the fine one's edge
      hole.value = [g.x0 + e, -(g.y0 + (g.ny - 1) * g.step) + e, g.x0 + (g.nx - 1) * g.step - e, -g.y0 - e];
      return fineMesh.userData.bytes;
    },
    setPits(boxes) { pits.value = boxes ? [...boxes.flat(), ...NONE].slice(0, 24) : NONE; },
    // Ground or water height at a point, in metres
    heightAt(x, z) {
      const land = (fine && heightIn(fine, x, z)) ?? (coarse && heightIn(coarse, x, z)) ?? 0;
      let top = land;
      for (const m of waters) { const [x0, y0, x1, y1] = m.userData.box; if (x > x0 && x < x1 && -z > y0 && -z < y1) top = Math.max(top, m.userData.level); }
      return top;
    },
    lakeAt(x, z) { return waters.find((m) => { const [x0, y0, x1, y1] = m.userData.box; return x > x0 && x < x1 && -z > y0 && -z < y1; })?.userData.level ?? null; },
    tick(now, day) { wet.uniforms.uTime.value = now / 1000; wet.uniforms.uDay.value = day; },
    get triangles() { return (coarseMesh?.userData.triangles ?? 0) + (fineMesh?.userData.triangles ?? 0) + waters.length * 2; },
    show(on) { shown = on; for (const m of [coarseMesh, fineMesh, ...waters]) if (m) m.visible = on; },
    // While you drive: far fewer triangles, all of them saved where the haze hides it
    driving(on, x, z, far) {
      if (!coarseMesh) return;
      if (plain && (!on || Math.hypot(plain.userData.x - x, plain.userData.z - z) > 300)) { scene.remove(plain); plain.geometry.dispose(); plain = null; }
      if (on && !plain) { plain = farMesh(coarse, coarseMesh, x, z, far + 350); scene.add(plain); }
      if (plain) plain.visible = shown;
      coarseMesh.visible = shown && !plain;
    },
    haze(x, z, far) { for (const m of waters) { const [x0, y0, x1, y1] = m.userData.box; m.visible = shown && Math.hypot(Math.max(0, x0 - x, x - x1), Math.max(0, y0 + z, -z - y1)) < far * 1.6; } }, // a lake that is all haze is not drawn
  };
}
