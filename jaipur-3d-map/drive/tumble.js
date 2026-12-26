// A hard crash throws your auto: until it lies still it is a free body that flips, lands on its corners, slides and bounces. Then it is
// put back on its wheels. What it runs into on the way is still crash.js, on the ground: that moves me.u, me.v, me.ku and me.kv, and this
// turns it over. Only sums, so that Node can test it. Three axes: along u, up, along v. Its own: ahead, up, to the right.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), hypot = Math.hypot;
const MID = 0.62; // how high its middle of weight is
const CORNERS = [[1.25, 0, 0.35], [1.25, 0, -0.35], [-1.25, 0, 0.62], [-1.25, 0, -0.62], [0.55, 1.62, 0.5], [0.55, 1.62, -0.5], [-1.1, 1.62, 0.5], [-1.1, 1.62, -0.5], [1.3, 0.75, 0.3], [1.3, 0.75, -0.3], [-1.3, 0.8, 0.62], [-1.3, 0.8, -0.62]].map(([a, b, c]) => [a, b - MID, c]);
const SLOW = [0.36, 0.7, 0.8]; // how hard it is to roll, to turn and to flip, for one kilo
const LONGEST = 2.3, LIES = 0.5, LIFTS = 0.6; // seconds: it lies still after that at the latest, for how long, and how long they need to put it up

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const rotate = ([x, y, z, w], v) => { const t = cross([x, y, z], v).map((c) => c * 2), s = cross([x, y, z], t); return v.map((c, k) => c + w * t[k] + s[k]); };
const back = ([x, y, z, w]) => [-x, -y, -z, w];
export const level = (h) => [0, Math.sin(-h / 2), 0, Math.cos(h / 2)]; // on its wheels, looking along h
const unit = (q) => { const l = hypot(...q); return q.map((c) => c / l); };

// height(u, v): the ground there. A body that is thrown: u, v, h as it stands, go: [u, up, v] metres a second, turn: [u, up, v] radians a second
export function createTumble({ height, u, v, y = 0, h, go, turn }) {
  const at = [u, y + MID, v], speed = [...go], spin = [...turn];
  let q = level(h), phase = 'fly', t = 0, calm = 0, from = null, to = null, heading = h, takes = LIFTS;
  const slower = (a) => rotate(q, rotate(back(q), a).map((c, k) => c / SLOW[k])); // how a push that turns it does turn it
  const push = (r, j) => { const s = slower(cross(r, j)); for (let k = 0; k < 3; k++) { speed[k] += j[k]; spin[k] += s[k]; } };
  const ease = (x) => x * x * (3 - 2 * x);
  const body = {
    get q() { return q; }, get at() { return at; }, get phase() { return phase; }, get time() { return t; }, get speed() { return speed; }, get spin() { return spin; },
    get heading() { return heading; }, // which way it points, seen from above
    get foot() { const [a, b, c] = rotate(q, [0, -MID, 0]); return [at[0] + a, at[1] + b, at[2] + c]; }, // where the ground under it would be, for whoever draws it
    get low() { return Math.min(...CORNERS.map((c) => rotate(q, c)[1])) + at[1] - Math.max(0, height(at[0], at[2])); }, // how high it is off the ground
    // One step. force: [u, v] metres a second a second, from the wheel and the pedals. Gives how hard it hit the ground, or 0
    step(dt, force = [0, 0]) {
      let hit = 0; t += dt;
      if (phase === 'fly') for (let left = dt; left > 1e-6; left -= 1 / 120) {
        const d = Math.min(left, 1 / 120); let down = 0, deep = 0;
        speed[0] += force[0] * d; speed[2] += force[1] * d; speed[1] -= 9.8 * d;
        for (let k = 0; k < 3; k++) at[k] += speed[k] * d;
        const [a, b, c] = spin, [x, y1, z, w] = q; // q grows by half of spin times q
        q = unit([x + (a * w + b * z - c * y1) * d / 2, y1 + (b * w + c * x - a * z) * d / 2, z + (c * w + a * y1 - b * x) * d / 2, w - (a * x + b * y1 + c * z) * d / 2]);
        for (const corner of CORNERS) {
          const r = rotate(q, corner), under = Math.max(0, height(at[0] + r[0], at[2] + r[2])) - at[1] - r[1];
          if (under <= 0) continue;
          down++; deep = Math.max(deep, under);
          const vel = cross(spin, r).map((s, k) => s + speed[k]);
          if (vel[1] >= 0) continue;
          const n = [0, 1, 0], j = -(vel[1] < -1.2 ? 1.32 : 1) * vel[1] / (1 + dot(cross(slower(cross(r, n)), r), n)), slide = hypot(vel[0], vel[2]);
          hit = Math.max(hit, -vel[1]); push(r, [0, j, 0]);
          if (slide > 0.01) { const f = [-vel[0] / slide, 0, -vel[2] / slide]; push(r, f.map((c1) => c1 * Math.min(0.42 * j, slide / (1 + dot(cross(slower(cross(r, f)), r), f))))); }
        }
        if (deep) at[1] += deep * 0.5;
        const tired = t > 1.5 ? 5 : 0, k = Math.exp(-d * ((down ? 1.6 : 0.1) + tired)); for (let i = 0; i < 3; i++) spin[i] *= k;
        if (down && tired) { speed[0] *= k; speed[2] *= k; }
        const most = hypot(...spin); if (most > 11) for (let i = 0; i < 3; i++) spin[i] *= 11 / most;
        calm = down && hypot(...speed) < 0.7 && hypot(...spin) < 1 ? calm + d : 0;
      }
      const ahead = rotate(q, [1, 0, 0]); if (phase === 'fly' && hypot(ahead[0], ahead[2]) > 0.35) heading = Math.atan2(ahead[2], ahead[0]);
      if (phase === 'fly' && (calm > 0.1 || t > LONGEST)) { phase = 'lie'; t = 0; speed.fill(0); spin.fill(0); if (rotate(q, [0, 1, 0])[1] > 0.93) { t = LIES; takes = 0.2; } }
      else if (phase === 'lie' && t >= LIES) { phase = 'lift'; t = 0; from = [q, at[1]]; }
      else if (phase === 'lift') {
        const k = ease(clamp(t / takes, 0, 1)), p = from[0], end = level(to ?? heading), same = p.reduce((s, c, i) => s + c * end[i], 0) < 0 ? -1 : 1, floor = Math.max(0, height(at[0], at[2]));
        const angle = Math.acos(clamp(p.reduce((s, c, i) => s + c * end[i] * same, 0), -1, 1)), x = Math.sin(angle);
        q = unit(p.map((c, i) => (x < 1e-3 ? c + (end[i] * same - c) * k : (c * Math.sin((1 - k) * angle) + end[i] * same * Math.sin(k * angle)) / x)));
        at[1] = from[1] + (floor + MID - from[1]) * k + Math.sin(k * Math.PI) * 0.12 * (angle > 0.4);
        if (t >= takes) { phase = 'done'; heading = to ?? heading; }
      }
      return hit;
    },
    aim(h1) { to = h1; }, // which way it looks once it stands again
  };
  return body;
}
// How a hit throws you. n: [u, v] the way you hit it, fast: how hard, spin: how it turns you. Its top goes on over what stopped its wheels
export const thrown = (n, fast, spin) => { const k = clamp(2.2 + fast * 0.24, 3, 7); return { up: clamp(1.9 + fast * 0.2, 3, 5.6), turn: [n[1] * k, -spin * 1.4, -n[0] * k] }; };
