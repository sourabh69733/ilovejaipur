// Jantar Mantar on the main thread: its stone, the lawns and paths, and the walk through the whole site.
import { Group, Mesh, MeshLambertMaterial, BufferGeometry, BufferAttribute, DataTexture, Texture, Box3, Vector3, DoubleSide, SRGBColorSpace, LinearMipmapLinearFilter } from '../vendor/three-0.187.0.min.js';
import { createGround, measured } from '../walk.js';
import { inPieces, coarsen, drawnBy, castBy } from './pieces.js';

const MIDDLE = [1920, 2195]; // map metres, as in the worker
const RAD = Math.PI / 180, OPEN = [9, 19]; // visitors are there only between these hours
// The mean colour of each repeating picture on the stone sheet, printed by tools/3d-tiles/jantar-photos.py. Shown far away.
const MEANS = [[0.78, 0.55, 0.27], [0.74, 0.5, 0.22], [0.64, 0.35, 0.1], [0.25, 0.105, 0.075], [0.52, 0.43, 0.33], [0.42, 0.33, 0.24], [0.74, 0.69, 0.62], [0.74, 0.69, 0.62]];
const SIZES = [[7.2, 7.2], [1.3, 1.85], [1.05, 4.4], [2.6, 2.2], [1.2, 1.0], [1.25, 1.1], [1.6, 1.2], [1, 1]]; // metres one picture covers

// Stone from the sheet, by the number in the tint's fourth part. 12 white plaster, 13 grass, 14 hedge, 15 dark,
// 16 red paving and 17 cement are made here.
function stoneMaterial(shared) {
  const blank = new DataTexture(new Uint8Array([205, 180, 140, 255]), 1, 1);
  blank.colorSpace = SRGBColorSpace;
  blank.needsUpdate = true;
  const own = { uStone: { value: blank }, uSheet: { value: 0 } }, material = new MeshLambertMaterial({ side: DoubleSide });
  const list = (rows) => rows.map((r) => `vec${r.length}(${r.map((v) => v.toFixed(3)).join()})`).join();
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, own);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 tint;\nattribute vec4 pic;\nvarying vec4 vTint;\nvarying vec4 vPic;\nvarying vec3 vAt;\nvarying float vSide;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTint = tint;\nvPic = pic;\nvAt = position;\nvSide = 1. - abs(normal.y);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uStone, uNoise; uniform float uNight, uSheet;
        varying vec4 vTint; varying vec4 vPic; varying vec3 vAt; varying float vSide;
        const vec2 SIZES[8] = vec2[8](${list(SIZES)});
        const vec3 MEANS[8] = vec3[8](${list(MEANS)});`)
      .replace('#include <color_fragment>', /* glsl */`
        int kind = int(vTint.a * 255. + .5);
        vec2 metres = vPic.xy * 256.;
        vec4 n = texture2D(uNoise, vec2(vAt.x + vAt.z, vAt.y - vAt.z * .4) * .043), fine = texture2D(uNoise, vAt.xz * .37 + vAt.y * .29);
        vec3 base;
        if (kind < 12 || kind == 18) {
          bool lines = kind == 18; vec2 fifteen = metres;                       // the bowls: marble with a line every 15 degrees
          if (lines) { kind = 6; metres *= .62; }
          vec2 q = kind < 8 ? metres / SIZES[kind] : metres, dx = dFdx(q), dy = dFdy(q), k = floor(q), f = q - k;
          if (kind < 8) f = mix(f, 1. - f, mod(k, 2.));                         // every second copy is mirrored
          vec2 grid = vec2(4., 3.), at = (vec2(mod(float(kind), 4.), floor(float(kind) / 4.)) + clamp(f, .006, .994)) / grid;
          base = textureGrad(uStone, at, dx / grid, dy / grid).rgb;
          if (kind < 7 && kind != 3) {                                          // a second reading in patches, so no pattern repeats
            vec2 q2 = q * .87 + vec2(.37, .61), k2 = floor(q2), f2 = mix(q2 - k2, 1. - q2 + k2, mod(k2, 2.));
            at = (vec2(mod(float(kind), 4.), floor(float(kind) / 4.)) + clamp(f2, .006, .994)) / grid;
            base = mix(base, textureGrad(uStone, at, dx / grid, dy / grid).rgb, smoothstep(.47, .53, texture2D(uNoise, metres * .083).g));
          }
          if (kind == 4 || kind == 5) base = mix(base, MEANS[kind], .4);
          if (kind < 8) base = mix(MEANS[kind], base, uSheet * (1. - smoothstep(.05, .22, max(length(dx), length(dy)))));
          else if (uSheet < .5) base = vec3(.25, .16, .12);
          base *= 1.25 * (.82 + .34 * n.g);
          if (lines) {                                                          // hour lines and circles about the pole, then height and compass lines
            vec2 a = fifteen * .2617994; float tilt = 0.469930;
            vec3 v = vec3(sin(a.x) * sin(a.y - 3.14159265), -cos(a.x) * sin(tilt) - sin(a.x) * cos(a.y - 3.14159265) * cos(tilt), -cos(a.x) * cos(tilt) + sin(a.x) * cos(a.y - 3.14159265) * sin(tilt));
            vec2 sky = vec2(asin(clamp(-v.y, -1., 1.)), atan(v.x, v.z)) / .2617994, ds = vec2(length(vec2(dFdx(sky.x), dFdy(sky.x))), min(length(vec2(dFdx(sky.y), dFdy(sky.y))), .6));
            vec2 e = abs(fract(fifteen + .5) - .5), w = fwidth(fifteen), e2 = abs(fract(sky + .5) - .5), e3 = abs(fract(fifteen * 3. + .5) - .5);
            float far = 1. - smoothstep(.12, .5, max(w.x, w.y)), one = max(1. - smoothstep(w.x * .4, w.x * 1.2 + .006, e.x), 1. - smoothstep(w.y * .4, w.y * 1.2 + .006, e.y)), two = max(1. - smoothstep(ds.x * .3, ds.x * 1.1 + .005, e2.x), 1. - smoothstep(ds.y * .3, ds.y * 1.1 + .005, e2.y)) * step(sky.x, 5.6), few = max(1. - smoothstep(w.x * .9, w.x * 3., e3.x), 1. - smoothstep(w.y * .9, w.y * 3., e3.y)) * (1. - smoothstep(.03, .09, max(w.x, w.y)));
            float vein = 1. - smoothstep(.0, .055, abs(texture2D(uNoise, metres * .17 + fine.rg * .05).g - .5));
            base = mix(vec3(dot(base, vec3(.35, .5, .15))) * vec3(1.03, 1., .95), base, .3) * (1. - .22 * vein);
            base *= 1. - max(max(one * .42, two * .34), few * .12) * far;
          }
          if (kind < 4) {                                                       // weather: rain leaves dark streaks, most of all under the top
            vec4 run = texture2D(uNoise, vec2(metres.x * .24, metres.y * .012)), thin = texture2D(uNoise, vec2(metres.x * .93 + .3, metres.y * .021)), blot = texture2D(uNoise, metres * .045), grit = texture2D(uNoise, metres * .7);
            float top = 1. - vPic.w, soft = kind < 3 ? 1. : .45;
            base = mix(base, base * vec3(.86, .79, .68), smoothstep(.42, .72, blot.g) * .5 * soft);                   // old and newer coats of limewash
            float old = smoothstep(.36, .62, texture2D(uNoise, vAt.xz * .021 + .4).g);                                // some walls are far dirtier than others
            float reach = clamp(.12 + .2 * old + 1.3 * (run.g - .34) + .5 * (thin.r - .5), .05, 1.);                  // how far down each streak runs
            float streak = smoothstep(1. - reach, 1.12 - .22 * old, top) * (.55 + 1.05 * smoothstep(.2, .8, thin.g) * smoothstep(.15, .75, run.r) + .5 * (grit.g - .4));
            float faint = smoothstep(.38, .82, thin.g * .5 + run.g * .35 + grit.g * .15) * smoothstep(.25, .75, blot.a) * (.26 + .5 * old); // and older ones all the way down
            float dark = streak + faint + smoothstep(.88, 1., top + (grit.g - .5) * .25) * .5;
            base = mix(base, dot(base, vec3(.4, .45, .15)) * vec3(.20, .178, .152), clamp(dark, 0., .86) * soft * vSide);
            base *= 1. - .22 * smoothstep(.5, .8, grit.r) * vSide * soft;
          }
        } else if (kind == 12) base = vec3(.80, .79, .76) * 1.25 * (.9 + .2 * n.g);
        else if (kind == 13) base = mix(vec3(.085, .13, .035), vec3(.17, .20, .07), fine.g) * 1.25 * (.65 + .6 * n.g);
        else if (kind == 14) base = mix(vec3(.028, .062, .016), vec3(.13, .20, .05), smoothstep(.25, .8, fine.r * .6 + fine.g * .4)) * 1.25;
        else if (kind == 15) base = vec3(1.25);
        else {
          vec4 wide = texture2D(uNoise, vAt.xz * .019);
          bool red = kind == 16;
          vec2 slab = vAt.xz / (red ? vec2(1.55, .95) : vec2(4.6, 3.8)); slab.x += red ? .37 * floor(slab.y) : 0.;
          vec2 id = floor(slab), edge = abs(fract(slab) - .5), w = fwidth(vAt.xz) / (red ? vec2(1.55, .95) : vec2(4.6, 3.8));
          float luck = fract(sin(dot(id, vec2(12.99, 78.23))) * 437.58);
          float joint = max(smoothstep(.488 - w.x, .5, edge.x), smoothstep(.482 - w.y, .5, edge.y)) * (1. - smoothstep(.08, .4, max(w.x, w.y)));
          base = red ? mix(vec3(.33, .165, .125), vec3(.43, .235, .185), luck) : vec3(.40, .315, .245);
          base *= 1.12 * (.78 + .26 * fine.r + .26 * wide.g) * (1. - (red ? .28 : .10) * joint);
          base = mix(base, vec3(.47, .40, .34), smoothstep(.45, .95, wide.a) * .35);   // dust
        }
        base *= vTint.rgb * vPic.z;
        vec3 glow = base * vec3(1., .66, .34) * uNight * (kind == 13 || kind == 14 ? .25 : .30 + 1.1 * exp(-max(0., vAt.y) * .16) * vSide);`) // floodlit from the ground
      .replace('#include <emissivemap_fragment>', 'diffuseColor.rgb = base;\ntotalEmissiveRadiance += glow;');
  };
  material.customProgramCacheKey = () => 'stone';
  material.userData.show = (image, sharp) => {
    const picture = new Texture();
    Object.assign(picture, { image, flipY: false, colorSpace: SRGBColorSpace, minFilter: LinearMipmapLinearFilter, anisotropy: sharp, needsUpdate: true });
    blank.dispose();
    own.uStone.value = picture; own.uSheet.value = 1;
    return picture;
  };
  return material;
}

export function createPlace({ renderer, phone, world, look, onChange }) {
  const group = new Group(), mirror = new Group();
  group.position.set(MIDDLE[0], 0, -MIDDLE[1]);
  const materials = { stone: stoneMaterial(look.shared), solid: look.stretchMaterial(), holes: look.stretchMaterial(true), };
  const meshes = [], memory = { bytes: 0, download: 0, gz: 0 };
  let walk = null, people = null, disposed = false, timing = 0, picture = null, built = false;

  const shape = ({ position, normal, pic, tint, index }) => {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(position, 3));
    if (normal) g.setAttribute('normal', new BufferAttribute(normal, 4, true));
    g.setAttribute('pic', new BufferAttribute(pic, normal ? 4 : 2, !!normal));
    g.setAttribute('tint', new BufferAttribute(tint, 4, true));
    g.setIndex(new BufferAttribute(index, 1));
    for (const a of [position, normal, pic, tint, index]) memory.bytes += a?.byteLength ?? 0;
    g.computeBoundingSphere();
    return g;
  };
  const add = (part, material, shadow) => {
    const whole = shape(part), list = part.pieces ? inPieces(part, whole, material, shadow) : [new Mesh(whole, material)];
    if (!part.pieces) { list[0].receiveShadow = true; list[0].castShadow = list[0].userData.shadow = shadow; }
    for (const m of list) { group.add(m); meshes.push(m); }
    memory.bytes += part.castIndex?.byteLength ?? 0;
    return list;
  };
  async function photo() {
    for (const name of [phone ? 'stone-1024.avif' : 'stone-2048.avif', 'stone-1024.webp']) { // the second for browsers that cannot read AVIF
      try {
        const r = await fetch(new URL(`./jantar-mantar/${name}`, import.meta.url));
        if (!r.ok) throw new Error(`${r.status} for ${name}`);
        const blob = await r.blob(), image = await createImageBitmap(blob, { colorSpaceConversion: 'none' });
        if (disposed) { image.close(); return; }
        memory.download += blob.size;
        picture = materials.stone.userData.show(image, phone ? 4 : 8);
        renderer.initTexture(picture);
        onChange();
        return;
      } catch (error) { console.warn(error); }
    }
  }

  const ready = (async () => {
    const t0 = performance.now(), pictures = photo();
    const { parts, map, stands, site, pits, people: list } = await new Promise((done, fail) => {
      const worker = new Worker(new URL('./jantar-mantar-worker.js', import.meta.url));
      worker.onmessage = ({ data }) => { worker.terminate(); if (data.error) fail(new Error(data.error)); else done(data); };
      worker.onerror = (e) => { worker.terminate(); fail(new Error(e.message)); };
      worker.postMessage({ phone });
    });
    await Promise.race([pictures, new Promise((done) => setTimeout(done, 1500))]); // plain colours only if the picture is slow
    if (disposed) return;
    add(parts.stone, materials.stone, true);
    add(parts.solid, materials.solid, true);
    add(parts.holes, materials.holes, true);
    world.setPits(pits.map(([x0, n0, x1, n1]) => [MIDDLE[0] + x0, -MIDDLE[1] - n1, MIDDLE[0] + x1, -MIDDLE[1] - n0]));
    walk = grounds(createGround(map, (x, z) => [x - MIDDLE[0], z + MIDDLE[1]], (x, z) => [x + MIDDLE[0], z - MIDDLE[1]]), stands, site);
    memory.bytes += walk.walk.bytes;
    people = { list: list.map(([need, x, n, turn]) => [need, MIDDLE[0] + x, -MIDDLE[1] - n, turn]), y: walk.ground, roam: 0.6, hours: OPEN };
    group.updateMatrixWorld(true);
    timing = performance.now() - t0;
    built = true;
    onChange();
  })();

  /* ---------- walking the site ---------- */
  // u: metres east of the middle, v: metres north
  function grounds(under, stands, site) {
    const local = (x, z) => [x - MIDDLE[0], -z - MIDDLE[1]], world = (u, v) => [MIDDLE[0] + u, -MIDDLE[1] - v];
    const spots = Object.fromEntries(Object.entries(stands).map(([k, { p, to, tilt }]) => [k, { u: p[0], v: p[1], turn: Math.atan2(-to[0], to[1]) / RAD, tilt }]));
    const box = [Math.min(...site.map((p) => p[0])), Math.min(...site.map((p) => p[1])), Math.max(...site.map((p) => p[0])), Math.max(...site.map((p) => p[1]))];
    const paths = [[1841, 2208.4, 1917, 2211.6], [1920, 2206, 1986, 2208], [1919, 2192.2, 1984, 2195.4], [1959.6, 2210, 1962.6, 2233], [1885, 2157, 1919, 2182], [1914, 2184, 1919, 2207], [1946, 2140, 1984, 2146], [1911, 2243, 1957, 2248], [1836, 2182, 1880, 2186]];
    return {
      eye: 1.74, ground: 0.04, HOME: spots.sundial, STANDS: spots, local, world, walk: under,
      nearest(u, v) { const n = under.nearest(...world(u, v)), [a, b] = local(n.x, n.z); return { u: a, v: b, off: n.off }; },
      floor: under.height,
      AREAS: paths.map(([a, b, c, d]) => [[a, b], [c, b], [c, d], [a, d]].map(([x, y]) => [x - MIDDLE[0], y - MIDDLE[1]])),
      LANDMARK: new Box3(new Vector3(1940, 0, -2193), new Vector3(1983, 24, -2148)),
      wall: under.solid, // for the camera behind you
      off(x, z) { // how far from open ground, so the view keeps above the walls. Over the big sundial it counts as far.
        const u = x - MIDDLE[0], v = -z - MIDDLE[1], out = Math.hypot(Math.max(0, box[0] - u, u - box[2]), Math.max(0, box[1] - v, v - box[3]));
        return out || (u > 19 && u < 64 && v > -48 && v < 0 ? 12 : 0);
      },
      along(u, v, turn) { // the clearest of eight ways to look, the one nearest the present turn if several are clear
        let best = turn, most = -1;
        for (let k = 0; k < 8; k++) {
          const t = turn + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 45, d = [-Math.sin(t * RAD), Math.cos(t * RAD)];
          let r = 0;
          while (r < 12 && under.room(...world(u + d[0] * r, v + d[1] * r)) > 0.25) r += 0.3;
          if (r > most + 2) { most = r; best = t; }
        }
        return best;
      },
      path(a, b) { const line = under.route(world(...a), world(...b)); return line ? measured(line.map((p) => local(...p))) : null; },
    };
  }

  const spot = new Vector3(MIDDLE[0], 0, -MIDDLE[1]);
  return {
    id: 'jantar-mantar', group, mirror, ready, memory,
    get walk() { return walk; },
    get people() { return people; },
    get timing() { return timing; },
    get built() { return built; },
    distanceTo: (p) => spot.distanceTo(p),
    detail(camera) { coarsen(meshes, group, camera); },
    triangles() {
      let t = 0;
      for (const m of meshes) if (m.visible) t += drawnBy(m);
      return t;
    },
    casters(on) { // how many triangles now cast a shadow
      let t = 0;
      for (const m of meshes) if ((m.castShadow = on && !!m.userData.shadow)) t += castBy(m);
      return t;
    },
    dispose() {
      disposed = true;
      world.setPits(null);
      group.removeFromParent();
      for (const m of meshes) m.geometry.dispose();
      for (const m of Object.values(materials)) m.dispose();
      picture?.dispose();
    },
  };
}
