// Albert Hall, the garden round it and Masala Chowk on the main thread: their stone, the lamps, and the walk between them.
// One area for two places on the list: `guest` is what Masala Chowk has of its own.
import { Group, Mesh, Points, MeshLambertMaterial, BufferGeometry, BufferAttribute, DataTexture, Texture, Box3, Vector2, Vector3, DoubleSide, SRGBColorSpace, LinearMipmapLinearFilter } from '../vendor/three-0.187.0.c1c8ac9e.min.js';
import { get, work } from '../get.js';
import { createGround, measured } from '../walk.js';
import { inPieces, coarsen, drawnBy, castBy } from './pieces.js';

const MIDDLE = [1480, 690]; // map metres, as in the worker
const RAD = Math.PI / 180;
// The mean colour of each picture on the sheet, printed by tools/3d-tiles/ram-niwas-photos.py. Shown far away.
const MEANS = [[0.36, 0.235, 0.165], [0.53, 0.52, 0.47], [0.155, 0.131, 0.125], [0.25, 0.117, 0.067], [0.522, 0.444, 0.407], [0.521, 0.49, 0.426], [0.402, 0.356, 0.291], [0.107, 0.033, 0.013], [0.305, 0.114, 0.079], [0.462, 0.368, 0.247], [0.749, 0.638, 0.372], [0.746, 0.635, 0.369], [0.523, 0.429, 0.346], [0.417, 0.408, 0.339], [0.478, 0.374, 0.289], [0.543, 0.361, 0.224]];

// Finishes by the number in the tint's fourth part, as listed in ram-niwas/shapes.js: up to 15 from the sheet, the rest made here.
// holes: the carved railings, see-through where their picture is black.
function stoneMaterial(shared, own, holes) {
  const material = new MeshLambertMaterial({ side: DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, own);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 tint;\nattribute vec4 pic;\nvarying vec4 vTint;\nvarying vec4 vPic;\nvarying vec3 vAt;\nvarying vec3 vUpright;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTint = tint;\nvPic = pic;\nvAt = position;\nvUpright = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uStone, uNoise; uniform float uNight, uSheet; uniform vec2 uPosts[18];
        varying vec4 vTint; varying vec4 vPic; varying vec3 vAt; varying vec3 vUpright;
        const vec2 HALL = vec2(-45.33, -59.68);
        const vec3 MEANS[16] = vec3[16](${MEANS.map((r) => `vec3(${r.join()})`).join()});
        vec3 slabs(vec2 p, vec2 size, float shift, float gap, float dark, vec3 a, vec3 b) { // paving: two tones and its joints
          vec2 q = p / size; q.x += shift * floor(q.y);
          vec2 edge = abs(fract(q) - .5) * size, w = fwidth(p); float luck = fract(sin(dot(floor(q), vec2(12.99, 78.23))) * 437.58);
          float joint = max(smoothstep(size.x * .5 - gap - w.x, size.x * .5, edge.x), smoothstep(size.y * .5 - gap - w.y, size.y * .5, edge.y)) * (1. - smoothstep(.1, .5, max(w.x / size.x, w.y / size.y)));
          return mix(a, b, luck) * (1. - dark * joint);
        }`)
      .replace('#include <color_fragment>', /* glsl */`
        int kind = int(vTint.a * 255. + .5);
        vec2 metres = vPic.xy * 256.;
        float side = 1. - abs(vUpright.y);
        vec4 n = texture2D(uNoise, vec2(vAt.x + vAt.z, vAt.y - vAt.z * .4) * .043), fine = texture2D(uNoise, vAt.xz * .37 + vAt.y * .29);
        vec3 base; vec3 own = vec3(0.);
        if (kind < 16) {
          bool wall = kind < 2 || kind == 5 || kind == 8;
          vec2 q = wall ? metres / (kind == 0 ? 2.5 : kind == 1 ? 3. : kind == 5 ? 1.6 : 1.35) : kind == 4 ? vec2(metres.x / 1.5, metres.y / 100.) : kind == 6 ? vec2(metres.x / 2., metres.y / 100.) : metres / 100.;
          vec2 dx = dFdx(q), dy = dFdy(q), k = floor(q), f = q - k;
          if (wall) f = mix(f, 1. - f, mod(k, 2.));                             // every second copy is mirrored
          else if (kind == 4) { if (mod(k.x, 2.) > .5) f.x = 1. - f.x; if (q.y < .25) { f.x = .08 + .72 * f.x; f.y = .0875 + .65 * f.y; } }
          else if (kind != 6) f = clamp(q, 0., 1.);
          vec2 cell = vec2(mod(float(kind), 4.), floor(float(kind) / 4.));
          base = textureGrad(uStone, (cell + clamp(f, .004, .996)) / 4., dx / 4., dy / 4.).rgb;
          ${holes ? 'if (uSheet > .5 && dot(base, vec3(.333)) < .06) discard;' : ''}
          if (kind < 2) {                                                       // a second reading in patches, so no pattern repeats
            vec2 q2 = q * .87 + vec2(.37, .61), k2 = floor(q2), f2 = mix(q2 - k2, 1. - q2 + k2, mod(k2, 2.));
            base = mix(base, textureGrad(uStone, (cell + clamp(f2, .004, .996)) / 4., dx / 4., dy / 4.).rgb, smoothstep(.47, .53, texture2D(uNoise, metres * .083).g));
          }
          base = mix(MEANS[kind], base, uSheet * (wall ? 1. - smoothstep(.06, .26, max(length(dx), length(dy))) : 1.));
          if (kind == 0) base = mix(vec3(dot(base, vec3(.4, .4, .2))), base, .85) * vec3(.80, .71, .62) * (.7 + .6 * n.g);
          if (kind == 1) base *= vec3(.80, .76, .68) * (.84 + .32 * n.g);
          if (kind < 2) base *= 1. - .3 * smoothstep(.5, .85, texture2D(uNoise, vec2(metres.x * .31, metres.y * .021)).r) * smoothstep(.35, .7, n.a) * side; // rain
          base *= 1.25;
          if (kind == 5) base = mix(MEANS[5], base, .6) * vec3(.80, .77, .70);
          if (kind == 6) base *= .9;
          if (kind == 2) base *= .82;
          if (kind == 3) base *= .6;
        } else if (kind == 16) {                                                // grey flagstones, with rounds of small cobbles in a dark border
          vec2 h = vec2(dot(vAt.xz - HALL.xy, vec2(-.97851, -.2062)), dot(vAt.xz - HALL.xy, vec2(.2062, -.97851)));
          vec2 at = vec2(mod(h.x + 5.5, 11.) - 5.5, h.y - 60.5); float r = length(at), round = 1. - smoothstep(3.6, 3.64, r), rim = smoothstep(3.6, 3.64, r) * (1. - smoothstep(4.1, 4.14, r));
          float lane = smoothstep(52.6, 52.65, h.y) * (1. - smoothstep(54.4, 54.45, h.y));
          vec3 cobble = slabs(mix(h, vec2(atan(at.y, at.x) * 2.4, r), round), vec2(.15, .13), .5, .012, .55, vec3(.14, .13, .115), vec3(.24, .215, .185));
          base = slabs(h, vec2(1.5, 1.0), .5, .008, .25, vec3(.21, .195, .18), vec3(.26, .24, .215));
          base = mix(mix(base, cobble, max(round, lane)), vec3(.135, .13, .125), rim) * (.8 + .4 * fine.g);
        }
        else if (kind == 17) base = slabs(vAt.xz, vec2(.9, .9), 0., .015, .22, vec3(.40, .335, .27), vec3(.48, .41, .33)) * (.85 + .3 * fine.g);
        else if (kind == 18) { vec2 q = floor(vAt.xz / .45); base = slabs(vAt.xz, vec2(.45), 0., .008, .3, mix(vec3(.47, .44, .38), vec3(.37, .27, .21), mod(q.x + q.y, 2.)), vec3(.50, .46, .39)); }
        else if (kind == 19) base = vec3(.27, .085, .055) * (.8 + .4 * n.g);
        else if (kind == 20) base = vec3(.33, .295, .25) * (.62 + .7 * n.g) * (1. - .3 * smoothstep(.5, .8, fine.r));
        else if (kind == 21) base = vec3(.555, .525, .445) * (.80 + .36 * n.g) * (1. - .13 * smoothstep(.45, .8, texture2D(uNoise, vec2(vAt.x + vAt.z, vAt.y * .12) * .16).r));
        else if (kind == 22) base = mix(vec3(.075, .125, .03), vec3(.15, .20, .06), fine.g) * 1.25 * (.65 + .6 * n.g);
        else if (kind == 23) base = mix(vec3(.028, .062, .016), vec3(.13, .20, .05), smoothstep(.25, .8, fine.r * .6 + fine.g * .4)) * 1.25;
        else if (kind == 24) base = vec3(.66, .59, .45) * (.9 + .2 * n.g);
        else if (kind == 25) base = slabs(vAt.xz, vec2(.6, .6), .5, .012, .35, vec3(.145, .155, .165), vec3(.225, .23, .235)) * (.8 + .4 * fine.g);
        else if (kind == 26) base = slabs(vAt.xz, vec2(.42, .21), .5, .012, .32, vec3(.33, .20, .155), vec3(.43, .285, .225)) * (.8 + .4 * n.g);
        else if (kind == 27) base = vec3(1.25) * (.93 + .14 * n.g);
        else if (kind == 28) { base = vec3(.78, .72, .55); own = vec3(1., .93, .76) * 1.6 * uNight; }
        else if (kind == 29) base = vec3(.27, .235, .195);
        else if (kind == 30) { base = vec3(.80, .745, .62) * (.95 + .1 * n.g); own = base * vec3(1., .80, .52) * .05 * uNight; }
        else base = vec3(.20, .115, .06);
        ${holes ? '' : 'if (kind != 28) '}base *= vTint.rgb * vPic.z * (kind > 15 && kind != 27 ? 1.25 : 1.);
        vec3 glow, garden = vec3(0.), pools = vec3(0.);                                       // a pool of light round each lamp post. The garden has no other light
        bool chowk = vAt.z > 60. && vAt.x > 33.;
        if (uNight > 0.) {
          float pool = 0.; int from = chowk && vAt.x > 37. ? 6 : !chowk && abs(dot(vAt.xz - HALL, vec2(-.97851, -.2062))) < 46. && dot(vAt.xz - HALL, vec2(.2062, -.97851)) > -52. ? 12 : 0;
          for (int k = from; k < from + 6; k++) { vec2 to = vAt.xz - uPosts[k]; float near = 1. / (1. + dot(to, to) / 24.); pool += near * near; }
          pools = base * vec3(1., .78, .50) * pool * 1.7 * smoothstep(6., 3., vAt.y); garden = base * vec3(1., .78, .50) * .2 + pools;
        }
        if (chowk) {                                                                          // Masala Chowk: bulbs and tube lights
          bool inside = kind > 8 && kind < 16;
          glow = base * mix(garden / max(base, vec3(.001)), vec3(1., .82, .58) * (vPic.w * 1.05 + .12) * (inside ? .62 : kind == 24 ? .5 : .85 - .35 * smoothstep(3., 6., vAt.y)) + (inside ? vec3(0.) : pools / max(base, vec3(.001))) * .7, smoothstep(33., 41., vAt.x));
        } else {
          float s = abs(dot(vAt.xz - HALL, vec2(-.97851, -.2062))), d = dot(vAt.xz - HALL, vec2(.2062, -.97851)), y = vAt.y - 1.14;
          float room = max(step(s, 10.84) * step(17.7, d) * step(d, 24.9), step(10.86, s) * step(s, 27.3) * step(12.62, d) * step(d, 17.4)) * step(1.5, y) * step(y, 6.);
          bool stone = kind < 6 || kind == 20 || kind == 21 || kind == 24 || kind == 29;
          if (stone && s < 34. && d < 28.) {                                    // the shade under each eave, and of the arcades
            float a = s > 27.2 && d > 15. ? max(smoothstep(4.2, 5.9, y) * step(y, 6.1), smoothstep(7., 8.2, y) * step(y, 8.4)) : max(max(smoothstep(3.9, 5.8, y) * step(y, 6.1), smoothstep(8.6, 10.3, y) * step(y, 10.6)), max(smoothstep(12.8, 14.5, y) * step(y, 14.8), smoothstep(16.8, 18.3, y) * step(y, 18.7)));
            base *= 1. - .45 * a * side * (1. - uNight);
          }
          base *= 1. - .84 * room * (1. - uNight);
          // Floodlights at the foot of each storey throw a pale green white upwards
          float foot = s > 26. ? (y < 8.4 ? 0. : 8.4) : y < 6.2 ? 0. : y < 10.7 ? 6.2 : y < 14.9 ? 10.7 : y < 19. ? 14.9 : 19., up = y - foot;
          vec3 pale = kind == 0 ? mix(base, vec3(dot(base, vec3(.45, .45, .1))) * 1.35, .3) * (1. + .8 * (n.g - .5)) : base;
          float k = kind == 21 || kind == 1 || kind == 5 || kind == 4 ? 1. : kind == 29 ? 1.7 : kind == 0 ? 1.05 : .6;
          glow = pale * vec3(.70, 1., .80) * vPic.w * k * (.10 + 1.7 * exp(-up * .36)) * (kind > 15 && kind < 19 || kind == 22 || kind == 23 ? .14 : 1.) * (vUpright.y > .5 ? .35 : 1.);
          if (s > 26. && y > 6.1 && y < 8.45 && d > 14.) glow *= .1;           // the lamps do not reach under the balcony of the corner towers
          if (kind == 21 && y > 13.6 && s > 26.) glow *= .55;
          glow = mix(glow, base * vec3(1., .88, .62) * .75, room);               // lamps behind the arches
          if (s > 46. || d < -52.) glow = garden;
          else if (d > 27. || y < .3) glow += pools;
          else if (kind > 15 && kind < 19) glow += base * vec3(1., .5, .33) * .05;
        }
        glow = glow * uNight + own;`)
      .replace('#include <emissivemap_fragment>', 'diffuseColor.rgb = base;\ntotalEmissiveRadiance += glow;');
  };
  material.customProgramCacheKey = () => `ram${holes}`;
  return material;
}

// without: a place of the two that is switched off
export function createPlace({ renderer, phone, look, lampMaterial, onChange, onMissing, without }) {
  const group = new Group(), mirror = new Group();
  group.position.set(MIDDLE[0], 0, -MIDDLE[1]);
  const blank = new DataTexture(new Uint8Array([205, 180, 140, 255]), 1, 1), own = { uStone: { value: blank }, uSheet: { value: 0 }, uPosts: { value: Array.from({ length: 18 }, () => new Vector2(1e4, 1e4)) } };
  blank.needsUpdate = true;
  const materials = { stone: stoneMaterial(look.shared, own, false), rails: stoneMaterial(look.shared, own, true), solid: look.stretchMaterial(), holes: look.stretchMaterial(true) };
  const meshes = [], memory = { bytes: 0, download: 0, gz: 0 };
  let walk = null, people = null, guest = null, disposed = false, timing = 0, picture = null, built = false, birds = null, lamps = null, far = [];

  const shape = ({ position, normal, pic, tint, index }) => {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(position, 3));
    g.setAttribute('normal', new BufferAttribute(normal, 4, true));
    g.setAttribute('pic', new BufferAttribute(pic, 4, true));
    g.setAttribute('tint', new BufferAttribute(tint, 4, true));
    g.setIndex(new BufferAttribute(index, 1));
    for (const a of [position, normal, pic, tint, index]) memory.bytes += a.byteLength;
    g.computeBoundingSphere();
    return g;
  };
  const add = (part, material, shadow) => {
    if (!part.index.length) return [];
    const whole = shape(part), list = part.pieces ? inPieces(part, whole, material, shadow) : [new Mesh(whole, material)];
    if (!part.pieces) { list[0].receiveShadow = true; list[0].castShadow = list[0].userData.shadow = shadow; }
    for (const m of list) { group.add(m); meshes.push(m); }
    memory.bytes += part.castIndex?.byteLength ?? 0;
    return list;
  };
  async function photo() {
    for (const name of [phone ? 'stone-1024.avif' : 'stone-2048.avif', 'stone-1024.webp']) { // the second for browsers that cannot read AVIF
      try {
        const blob = await get(`places/ram-niwas/${name}`), image = await createImageBitmap(blob, { colorSpaceConversion: 'none' });
        if (disposed) { image.close(); return; }
        memory.download += blob.size;
        picture = new Texture();
        Object.assign(picture, { image, flipY: false, colorSpace: SRGBColorSpace, minFilter: LinearMipmapLinearFilter, anisotropy: phone ? 4 : 8, needsUpdate: true });
        own.uStone.value = picture; own.uSheet.value = 1;
        blank.dispose();
        renderer.initTexture(picture);
        onChange();
        return;
      } catch (error) { console.warn(error); }
    }
    if (!disposed) onMissing();
  }

  const ready = (async () => {
    const t0 = performance.now(), pictures = photo();
    const data = await work('places/ram-niwas-worker.js', { phone, without });
    await Promise.race([pictures, new Promise((done) => setTimeout(done, 1500))]); // plain colours only if the picture is slow
    if (disposed) return;
    const { parts } = data;
    for (const p of [parts.stone, parts.stone2]) add(p, materials.stone, true);
    add(parts.rails, materials.rails, false);
    far = add(parts.solid, materials.solid, true);
    add(parts.solid2, materials.solid, true);
    for (const p of [parts.holes, parts.holes2]) add(p, materials.holes, true);
    if (parts.birds.index.length) [birds] = add(parts.birds, materials.solid, false);
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(data.lamps.filter((_, k) => k % 4 < 3)), 3));
    // The lamp posts: 6 in the garden, then up to 6 in Masala Chowk and up to 6 before the hall, told by their height among all lamps
    const posts = data.posts.map((p) => [...p]), next = [data.posts.length, 6, 12];
    for (let k = 0; k < data.lamps.length; k += 4) {
      const [x, y, z] = data.lamps.subarray(k, k + 3), at = z > 60 && x > 33 ? 1 : 2;
      if (y > 3.5 && y < 5.4 && !posts.some((p) => Math.hypot(p[0] - x, p[1] - z) < 2) && next[at] < at * 6 + 6) { posts.push([x, z]); own.uPosts.value[next[at]++].set(x, z); }
    }
    data.posts.forEach((p, k) => own.uPosts.value[k].set(...p));
    group.add(lamps = new Points(g, lampMaterial));
    walk = grounds(createGround(data.map, (x, z) => [x - MIDDLE[0], z + MIDDLE[1]], (x, z) => [x + MIDDLE[0], z - MIDDLE[1]]), data);
    memory.bytes += walk.walk.bytes;
    const move = (list) => list.map(([need, x, n, turn, fixed]) => [need, MIDDLE[0] + x, -MIDDLE[1] - n, turn, fixed]);
    people = { list: move(data.people), y: walk.ground, roam: 0.6, hours: [9, 20] };
    guest = {
      walk: { ...walk, HOME: walk.STANDS.food, LANDMARK: new Box3(new Vector3(1521, 0, -622), new Vector3(1567, 5, -575)) },
      people: { list: move(data.guests), y: walk.ground, roam: 0.55, hours: [9, 22.5] },
    };
    group.updateMatrixWorld(true);
    timing = performance.now() - t0;
    built = true;
    onChange();
  })();

  /* ---------- walking ---------- */
  // u: metres east of the middle, v: metres north
  function grounds(under, { stands, outline, red }) {
    const local = (x, z) => [x - MIDDLE[0], -z - MIDDLE[1]], world = (u, v) => [MIDDLE[0] + u, -MIDDLE[1] - v];
    const spots = Object.fromEntries(Object.entries(stands).map(([k, { p, to, tilt }]) => [k, { u: p[0], v: p[1], turn: Math.atan2(-to[0], to[1]) / RAD, tilt }]));
    const outside = (u, v) => { // metres to the outline from outside it, 0 within
      let within = false, near = Infinity;
      outline.forEach(([ax, ay], k) => {
        const [bx, by] = outline[(k + 1) % outline.length], dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy || 1)));
        near = Math.min(near, Math.hypot(ax + dx * t - u, ay + dy * t - v));
        if ((ay > v) !== (by > v) && u < ax + (v - ay) / (by - ay) * dx) within = !within;
      });
      return within ? 0 : near;
    };
    return {
      eye: 1.74, ground: 0.04, HOME: spots.front, STANDS: spots, local, world, walk: under,
      nearest(u, v) { const n = under.nearest(...world(u, v)), [a, b] = local(n.x, n.z); return { u: a, v: b, off: n.off }; },
      floor: under.height,
      AREAS: red,
      LANDMARK: new Box3(new Vector3(1398, 0, -782), new Vector3(1474, 26, -722)),
      wall: under.solid, // for the camera behind you
      off(x, z) { // how far from open ground, so the view keeps above the walls. Over the hall it counts as far.
        const u = x - MIDDLE[0], v = -z - MIDDLE[1], a = u + 45.33, b = v - 59.68, s = -0.97851 * a + 0.2062 * b, d = 0.2062 * a + 0.97851 * b;
        return outside(u, v) || (Math.abs(s) < 34 && d > -34 && d < 26 ? 12 : 0);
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

  const hall = new Vector3(1434, 0, -750), food = new Vector3(1544, 0, -598);
  return {
    id: 'albert-hall', group, mirror, ready, memory,
    get walk() { return walk; },
    get people() { return people; },
    get guest() { return guest; },
    get timing() { return timing; },
    get built() { return built; },
    distanceTo: (p) => Math.min(hall.distanceTo(p), food.distanceTo(p)),
    detail(camera) { // on a phone, from among the stalls, the fences and trunks round the hall are left out: walls and roofs hide them
      const { x, y, z } = camera.position, u = (x - 1543.7) * 0.9826 + (z + 598) * 0.186, v = (x - 1543.7) * 0.186 - (z + 598) * 0.9826;
      for (const m of far) m.visible = !(phone && y < 6 && u > -13 && u < 22 && v > -13 && v < 21);
      coarsen(meshes, group, camera);
    },
    setLife({ hour }) { if (birds) birds.visible = hour > 6.5 && hour < 18; }, // pigeons sleep elsewhere
    triangles: () => meshes.reduce((t, m) => t + (m.visible ? drawnBy(m) : 0), 0),
    casters(on) { // how many triangles now cast a shadow
      for (const m of meshes) m.castShadow = on && !!m.userData.shadow;
      return meshes.reduce((t, m) => t + (m.castShadow ? castBy(m) : 0), 0);
    },
    dispose() {
      disposed = true;
      group.removeFromParent();
      for (const m of meshes) m.geometry.dispose();
      lamps?.geometry.dispose();
      for (const m of Object.values(materials)) m.dispose();
      picture?.dispose();
    },
  };
}
