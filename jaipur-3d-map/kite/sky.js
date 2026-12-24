// What is drawn for the kite game: your kite, a few others, their strings, and the wind as thin streaks. All of it goes when you leave.
import { KITES } from './flight.js';
import { Group, Mesh, BufferGeometry, BufferAttribute, PlaneGeometry, ShaderMaterial, Matrix4, Vector3, Color, DoubleSide } from '../vendor/three-0.187.0.c1c8ac9e.min.js';

const RAD = Math.PI / 180, STRING = 18, STREAK = 10; // pieces in a string and in a streak
export const reach = (height) => 66 + 1.2 * height; // how far out over the lake a kite at this height is
// Higher and higher, so that you pass them one by one: name, colours, which way, how much farther off. Their heights are in flight.js
export const OTHERS = [
  ['yellow', '#F2B92B', '#FFF3D6', -0.62, 1.5], ['green', '#1F9A6D', '#FFF3D6', 0.72, 1.7], ['blue', '#2A5FC4', '#F2B92B', -0.86, 1.4],
  ['orange', '#EF7A1A', '#4B1727', 0.5, 1.8], ['purple', '#7D3BA8', '#FFF3D6', -0.4, 1.6], ['white', '#FFFFFF', '#C73446', 0.7, 1.5],
];

export function createSky({ camera, canvas, still }) {
  const group = new Group(), paper = new PlaneGeometry(2, 2.5, 6, 6);
  paper.translate(0, -0.25, 0);
  // A patang: a paper diamond on a spine and a bow, with a small tail. It is lit from within a little, so it shows against any sky.
  const make = (a, b, mine) => {
    const m = new Mesh(paper, new ShaderMaterial({
      side: DoubleSide, uniforms: { uA: { value: new Color().setStyle(a, '') }, uB: { value: new Color().setStyle(b, '') }, uFlap: { value: 0 }, uShine: { value: 0 }, uTime: { value: 0 }, uMine: { value: mine ? 1 : 0 } },
      vertexShader: 'uniform float uFlap, uTime; varying vec2 p; void main() { p = position.xy; vec3 q = position; q.z -= .30 * p.x * p.x - uFlap * .10 * sin(p.x * 5. + p.y * 4. - uTime * 17.); gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.); }',
      fragmentShader: `uniform vec3 uA, uB; uniform float uMine, uShine; varying vec2 p;
        void main() {
          float d = abs(p.x) + abs(p.y), tail = p.y < -.86 ? abs(p.x) - (-.80 - p.y) * .62 : 1.;
          if (d > 1. && (tail > 0. || p.y < -1.45)) discard;
          vec3 c = p.y > 0. ? uA : uB;
          if (uMine > .5) { if (length(p - vec2(0., .02)) < .30) c = p.y > .02 ? uB : uA; } else if (abs(p.x) < .17) c = uA;
          if (d > 1.) c = uA;
          float bow = abs(p.y - .42 + p.x * p.x * .62);
          if (d < 1. && (abs(p.x) < .022 || bow < .022)) c *= .55;
          if (d < 1. && d > .90) c = mix(c, vec3(.29, .09, .15), .85); // a dark edge for bright skies, light paper for dark ones
          if (d < 1.) c = mix(c, vec3(1., .84, .36), uShine * smoothstep(.45, .9, d)); // gold from the edges in, after a good release
          gl_FragColor = vec4(c, 1.);
        }`,
    }));
    m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 6;
    group.add(m);
    return m;
  };
  const mine = make('#D11F4B', '#FFF3D6', true), others = OTHERS.map(([, a, b, side, far], k) => ({ mesh: make(a, b, false), height: KITES[k], side, far, k, at: new Vector3() }));

  // Strings and streaks are thin bands turned to the camera, all in one shape that is written anew for each frame
  const streaks = still ? [] : Array.from({ length: 9 }, (_, k) => ({ k, s: k / 9, up: 0, side: 0 }));
  const bands = 3 + others.length, points = bands * (STRING + 1) + streaks.length * (STREAK + 1), position = new Float32Array(points * 6), tint = new Float32Array(points * 8), index = [];
  for (let b = 0, at = 0; b < bands + streaks.length; b++) { const n = b < bands ? STRING : STREAK; for (let k = 0; k < n; k++, at += 2) index.push(at, at + 1, at + 2, at + 1, at + 3, at + 2); at += 2; }
  const thread = new BufferGeometry();
  thread.setAttribute('position', new BufferAttribute(position, 3)); thread.setAttribute('tint', new BufferAttribute(tint, 4)); thread.setIndex(index);
  const lines = new Mesh(thread, new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide,
    vertexShader: 'attribute vec4 tint; varying vec4 c; void main() { c = tint; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec4 c; void main() { gl_FragColor = c; }',
  }));
  lines.frustumCulled = false; lines.renderOrder = 5;
  group.add(lines);

  const p = new Vector3(), q = new Vector3(), side = new Vector3(), up = new Vector3(), to = new Vector3(), x = new Vector3(), y = new Vector3(), m = new Matrix4();
  let row = 0, pixel = 0;
  function band(n, pointAt, wide, colour, alphaAt) {
    pointAt(0, p);
    for (let k = 0; k <= n; k++) {
      pointAt(Math.min(1, (k + 1) / n), q);
      if (k < n) side.copy(q).sub(p).cross(to.copy(p).sub(camera.position)).normalize();
      const half = p.distanceTo(camera.position) * pixel * (wide.call ? wide(k / n) : wide) / 2, a = alphaAt(k / n), paint = colour.call ? colour(k / n) : colour;
      for (const s of [-1, 1]) {
        position.set([p.x + side.x * half * s, p.y + side.y * half * s, p.z + side.z * half * s], row * 3);
        tint.set([...paint, a], row * 4);
        row++;
      }
      p.copy(q);
    }
  }
  // Faces whoever holds the string, leaning back on the wind
  function hang(mesh, at, from, size, roll, time, flap) {
    to.copy(from).sub(at).normalize();
    x.set(0, 1, 0).cross(to).normalize(); y.copy(to).cross(x);
    const c = Math.cos(roll), s = Math.sin(roll);
    side.copy(x).multiplyScalar(c).addScaledVector(y, s); up.copy(y).multiplyScalar(c).addScaledVector(x, -s);
    m.makeBasis(side.multiplyScalar(size), up.multiplyScalar(size), to.multiplyScalar(size)).setPosition(at);
    mesh.matrix.copy(m); mesh.matrixWorldNeedsUpdate = true;
    mesh.material.uniforms.uTime.value = time; mesh.material.uniforms.uFlap.value = flap;
  }

  const kite = new Vector3(), GOLD = [1, 0.84, 0.36], trail = [];
  let last = -1;
  return {
    group, kite,
    // hand: where the string starts. base: the height of the ground. turn: the compass turn the wind blows to. half: half the width of the view in degrees
    // shine: from 1 down to 0 after a good release. A light runs up the string, the kite turns gold and leaves two lines behind it
    draw({ shine = 0, time, height, pull, wind, hand, base, turn, half, night, tall = canvas.clientHeight }) {
      row = 0;
      pixel = 2 * Math.tan(camera.fov / 2 * RAD) / tall;
      const loose = 1 - pull, place = (out, high, way, far = 1) => { const a = (turn - way) * RAD, r = reach(high) * far; return out.set(hand.x - Math.sin(a) * r, base + 1.5 + high * far, hand.z - Math.cos(a) * r); };
      const swing = still ? 0 : Math.sin(time * 0.9) * (0.25 + loose * 0.75), roll = still ? 0 : (Math.cos(time * 0.9) * (0.08 + loose * 0.5) + Math.sin(time * 2.3) * 0.07 * loose) * (1 - shine); // it straightens up and shoots
      place(kite, height, swing * half * 0.24);
      const far = kite.distanceTo(hand);
      hang(mine, kite, hand, far * (0.062 - Math.min(0.014, far * 0.00009)) * (still ? 1 : 1 + shine * 0.16), roll, time, still ? 0 : 0.35 + wind);
      const white = night > 0.4 ? [1, 0.95, 0.84] : [1, 1, 1], sag = far * (0.02 + loose * 0.13 * (1.15 - wind)) * (1 - shine * 0.8), lit = (t) => (still ? shine : shine * Math.max(0, 1 - Math.abs(t - (1 - shine) * 1.7) * 3.2));
      mine.material.uniforms.uShine.value = Math.min(1, shine * 1.3);
      band(STRING, (t, out) => { out.copy(hand).lerp(kite, t); out.y = Math.max(out.y - Math.sin(Math.PI * t) * sag, base + 1.5 + t * 8); }, (t) => 1.6 + pull * 0.6 + lit(t) * 3.4, (t) => { const k = lit(t); return white.map((v, i) => v + (GOLD[i] - v) * k); }, () => 0.95);
      if (time !== last) { last = time; trail.unshift(kite.clone()); if (trail.length > 26) trail.pop(); }
      const wing = far * 0.034;
      for (const s of [-1, 1]) band(STRING, (t, out) => { out.copy(trail[Math.min(trail.length - 1, Math.round(t * 25))]); out.x += Math.cos(turn * RAD) * wing * s; out.z -= Math.sin(turn * RAD) * wing * s; out.y -= wing * 0.6; }, 2.4, GOLD, (t) => (still ? 0 : shine * 0.85 * (1 - t)));
      for (const o of others) {
        const slow = still ? 0 : Math.sin(time * (0.35 + o.k * 0.05) + o.k * 2);
        place(o.at, o.height + slow * 1.2, o.side * half + slow * half * 0.07, o.far);
        hang(o.mesh, o.at, hand, o.at.distanceTo(hand) * 0.024, slow * 0.3 + o.side * 0.2, time + o.k, still ? 0 : 0.6);
        // Their strings go down to somebody on the shore, and fade before they get there
        band(STRING, (t, out) => { place(out, 2, o.side * half * 1.6, o.far * 0.8).lerp(o.at, t); out.y -= Math.sin(Math.PI * t) * 7; }, 0.8, white, (t) => 0.7 * t * t);
      }
      for (const s of streaks) {
        const was = s.s;
        s.s = (time * 0.16 + s.k / streaks.length * 3.7) % 1;
        if (s.s < was || !s.up) { s.up = 6 + ((s.k * 37 + Math.floor(time) * 13) % 50) / 50 * (height + 14); s.side = ((s.k * 53 + Math.floor(time) * 29) % 100) / 100 - 0.5; }
        const strong = Math.max(0, wind - 0.3) * 0.85;
        band(STREAK, (t, out) => { const go = s.s * 1.5 - 0.75 + (t - 1) * 0.22; place(out, s.up + Math.sin(go * 9 + s.k) * 1.6, (s.side + go) * half * 1.5, 0.75 + go * 0.25); }, 1.8, white, (t) => strong * Math.sin(Math.PI * t) * Math.sin(Math.PI * s.s));
      }
      thread.attributes.position.needsUpdate = thread.attributes.tint.needsUpdate = true;
    },
    dispose() { group.removeFromParent(); group.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); },
  };
}
