// The people in every place, and you. Strangers stand about, stroll from one spot to the next, keep clear of walls, of each
// other and of you, and get pushed aside if you run into them. Everything here is in metres on the map, x east and z south.
import { createFolk } from './draw.js';
import { Person, dressed } from './person.js';
import { KINDS } from './body.js';
import { slide } from '../nav.js';

const TAU = Math.PI * 2;
const shortest = (a) => ((a % TAU) + TAU * 1.5) % TAU - Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const SIZE = 0.27; // how wide a person is from the middle
const IDLE = ['easy', 'easy', 'easy', 'behind', 'hips', 'text', 'photo', 'talk'];

export function createCrowd({ shared, phone, outfit }) {
  const most = phone ? 230 : 420, folk = createFolk({ shared, phone, most }), places = new Map();
  const me = new Person(outfit), REACH = phone ? [9, 24, 170] : [14, 46, 380], SHADOW = phone ? 26 : 70;
  let life = 1, near = [], lastPaths = 0, cars = [], middling = folk.room[1], reach = REACH[2], shaded = SHADOW;
  me.on = me.body = false;
  const lens = [{ vx: 0, vz: 0 }, { vx: 0, vz: 0 }]; // the camera behind you and the middle of the way there: people walk round those too

  // people: [how busy it must be, x, z, turn] each. roam: how many of them stroll. lanes: [x0, z0, x1, z1] lines to walk along,
  // with so many people each. A fifth value { pose, y } is for someone who keeps their place, such as a cook or an eater on a
  // stool: they are not moved to open ground and never leave. It can have an outfit too. walk: the place's ways, for finding a path.
  function add(id, { people, y, walk, roam = 0, lanes = [], perLane = 0, seed = 7 }) {
    let s = seed;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const list = people.map(([need, x, z, turn, fixed]) => {
      const p = new Person(fixed?.outfit ?? dressed(rnd), rnd());
      if (fixed) return Object.assign(p, { need, x, z, y: fixed.y, home: [x, z], turn, face: turn, fixed: true, pose: fixed.pose, glance: rnd() * 6 });
      const n = walk?.walk?.nearest(x, z); // not inside a stall or a wall
      if (n && n.off < 2) { x = n.x; z = n.z; }
      Object.assign(p, { need: n && n.off >= 2 ? 9 : need, x, z, y: walk?.floor?.(x, z) ?? y, home: [x, z], turn: turn ?? rnd() * TAU, pace: 0.95 + rnd() * 0.45, walks: rnd() < roam, wait: rnd() * 9, path: null, i: 0, stuck: 0, pose: IDLE[Math.floor(rnd() * IDLE.length)], glance: rnd() * 6 });
      p.face = p.turn;
      if (p.pose === 'photo' && turn === undefined) p.pose = 'easy';
      return p;
    });
    for (const lane of lanes) for (let k = 0; k < perLane; k++) {
      const p = new Person(dressed(rnd), rnd()), t = (k + rnd()) / perLane, back = rnd() < 0.5, [x0, z0, x1, z1] = lane, l = Math.hypot(x1 - x0, z1 - z0), aside = (rnd() - 0.5) * 0.7;
      Object.assign(p, { need: 0.02 + rnd() * 0.98, y, pace: 1 + rnd() * 0.5, lane, dir: back ? -1 : 1, aside, stuck: 0, glance: rnd() * 6, wait: 0, path: null, x: x0 + (x1 - x0) * t - (z1 - z0) / l * aside, z: z0 + (z1 - z0) * t + (x1 - x0) / l * aside });
      p.turn = Math.atan2((x1 - x0) * p.dir, (z1 - z0) * p.dir);
      list.push(p);
    }
    // Nobody stands just in front of the places you are put down at, or between there and the camera behind you
    const views = Object.values(walk?.STANDS ?? {}).map(({ u, v, turn }) => [...walk.world(u, v), -Math.sin(turn * Math.PI / 180), -Math.cos(turn * Math.PI / 180)]);
    const inWay = (x, z) => views.some(([sx, sz, dx, dz]) => { const on = (x - sx) * dx + (z - sz) * dz + 4, off = Math.abs((x - sx) * dz - (z - sz) * dx); return on > -0.5 && on < 8 && off < 0.8 + on * 0.35; });
    for (const p of list) if (!p.fixed && !p.lane && inWay(p.x, p.z)) p.need = 9;
    places.set(id, { list, walk, y, inWay, spots: people.filter((p) => !p[4] && !inWay(p[1], p[2])).map((p) => [p[1], p[2]]), rnd, open: true });
  }
  const remove = (id) => places.delete(id);

  // Where someone goes next: another spot in the place, by a path round what is in the way. One search a step at most.
  function send(p, place) {
    if (lastPaths > 0) return;
    lastPaths = 1;
    const { walk } = place;
    let goal = null;
    for (let k = 0; k < 8 && !goal; k++) { // near where somebody stood at first, so near something worth seeing
      const s = place.spots[Math.floor(place.rnd() * place.spots.length)], a = place.rnd() * TAU, r = 1 + place.rnd() * 1.5, n = walk.nearest(...walk.local(s[0] + Math.cos(a) * r, s[1] + Math.sin(a) * r)), [x, z] = walk.world(n.u, n.v), d = Math.hypot(x - p.x, z - p.z);
      if (d > 6 && d < 45 && !place.list.some((q) => q !== p && Math.hypot(q.x - x, q.z - z) < 0.9)) goal = [x, z];
    }
    if (!goal) { p.wait = 2; return; }
    p.path = walk.path(walk.local(p.x, p.z), walk.local(...goal))?.map(([u, v]) => walk.world(u, v)) ?? null;
    if (!p.path) { p.wait = 3; return; }
    p.i = 1; p.stuck = 0; p.next = -1; p.home = goal;
  }

  function step(p, dt, place, others) {
    if (p.fixed) { if (!p.own) look(p, dt, place, 0); return; } // own: somebody you are talking to
    let wx = 0, wz = 0, pace = p.pace;
    if (p.lane) {
      const [x0, z0, x1, z1] = p.lane, l = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l, s = (p.x - x0) * ux + (p.z - z0) * uz, d = -(p.x - x0) * uz + (p.z - z0) * ux;
      if (s < (place.turn ?? 1)) p.dir = 1; else if (s > l - (place.turn ? place.turn + 5 : 1)) p.dir = -1;
      if (p.wait > 0) { p.wait -= dt; pace = 0; } else if (place.rnd() < dt / 45) { p.wait = 2 + place.rnd() * 5; p.pose = IDLE[Math.floor(place.rnd() * IDLE.length)]; }
      if (p.beside && p.beside.need <= life) { // two who stroll together: side by side, and they stop together
        const q = p.beside, behind = ((q.x - p.x) * ux + (q.z - p.z) * uz) * q.dir;
        p.dir = q.dir; p.wait = q.wait;
        pace = q.wait > 0 ? 0 : clamp(q.pace + behind * 0.9, 0.25, 1.9);
        if (q.wait > 0) { p.face = Math.atan2(q.x - p.x, q.z - p.z); q.face = p.face + Math.PI; }
      }
      const side = clamp((p.aside + p.dir * 0.22 - d) * 0.8, -0.6, 0.6); // keep left, like everybody here
      wx = (ux * p.dir - uz * side) * pace; wz = (uz * p.dir + ux * side) * pace;
    } else if (p.path) {
      const [tx, tz] = p.path[p.i], dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), last = p.i === p.path.length - 1;
      if (d < (last ? 0.35 : 0.6)) {
        if (last) { p.path = null; p.wait = 5 + place.rnd() * 16; p.pose = p.then?.[1] ?? IDLE[Math.floor(place.rnd() * IDLE.length)]; p.face = p.then?.[0] ?? p.turn + (place.rnd() - 0.5) * 1.6; p.then = null; } else p.i++;
      } else { wx = dx / d * pace; wz = dz / d * pace; }
      p.stuck = Math.hypot(p.vx, p.vz) < 0.15 ? p.stuck + dt : 0;
      if (p.next !== p.i || d < p.close - 0.15) { p.next = p.i; p.close = d; p.late = 0; } else p.late += dt; // no nearer for a while: something is in the way
      if (p.stuck > 2.5 || p.late > 5) { p.path = null; p.wait = 1; p.home = [p.x, p.z]; p.face = p.turn; }
    } else {
      p.wait -= dt;
      const dx = p.home[0] - p.x, dz = p.home[1] - p.z, d = Math.hypot(dx, dz); // back to their spot after being pushed
      if (d > 0.25) { wx = dx / d * Math.min(0.8, d); wz = dz / d * Math.min(0.8, d); }
      p.stuck = d > 0.25 && Math.hypot(p.vx, p.vz) < 0.1 ? p.stuck + dt : 0;
      if (p.stuck > 1.5) { p.home = [p.x, p.z]; p.stuck = 0; } // something is in the way: here is fine too
      if (p.walks && p.wait < 0) send(p, place);
    }
    const going0 = me.space && place.walk ? Math.hypot(wx, wz) : 0;
    // You want the view to yourself, to fly a kite: who is in it walks out to the side, and nobody comes in
    const out = place.walk && me.space?.(p.x, p.z), soon = going0 > 0.1 && !out ? me.space?.(p.x + wx / going0 * 1.2, p.z + wz / going0 * 1.2) : null;
    if (out) { wx = out[0] * 1.7; wz = out[1] * 1.7; p.path = null; p.home = [p.x + out[0], p.z + out[1]]; p.wait = 2; p.startled = 0.3; if (p.lane) p.dir = p.lane[2] * out[0] + p.lane[3] * out[1] > p.lane[0] * out[0] + p.lane[1] * out[1] ? 1 : -1; }
    else if (soon) { wx = wz = 0; if (p.lane) p.dir = -p.dir; else { p.path = null; p.home = [p.x, p.z]; p.wait = 3; p.face = p.turn + 2.4; } }
    // A vehicle comes: out of its line in good time, off the road, or to the side they are on
    const x0 = p.x, z0 = p.z;
    let clear = false;
    if (p.far < 70) for (const [x, z, dx, dz, l, w, far = 10] of cars) {
      const ox = p.x - x, oz = p.z - z;
      if (Math.abs(ox) + Math.abs(oz) > 16) continue;
      const on = ox * dx + oz * dz, off = oz * dx - ox * dz, room = w + 0.55 - Math.abs(off);
      if (on < -l - 0.6 || on > l + far) continue;
      const gap = w + 0.12 - Math.abs(off); // it touches them: aside at once
      if (gap > 0 && on > -l && on < l + 0.3) { const e = off > 0 ? gap : -gap; p.x -= dz * e; p.z += dx * e; }
      if (room > 0) { const { walk } = place, road = (e) => !!walk?.road?.(...walk.local(p.x - dz * e * 2, p.z + dx * e * 2)), a = road(1), way = a !== road(-1) ? (a ? -1 : 1) : off > 0 ? 1 : -1, k = 1.3 + room * 1.5; wx = -dz * way * k; wz = dx * way * k; p.startled = 0.4; clear = true; } else if (room > -1.2 && (-wx * dz + wz * dx) * Math.sign(off) < 0) { const c = -wx * dz + wz * dx; wx += dz * c; wz -= dx * c; } // not towards it
    }
    // Look ahead: step to the side of whoever would be in the way in the next two seconds
    const going = Math.hypot(wx, wz), brisk = me.on ? Math.hypot(me.vx, me.vz) : 0;
    for (const q of others) {
      if (q === p) continue;
      const dx = q.x - p.x, dz = q.z - p.z, d2 = dx * dx + dz * dz;
      if (d2 > 9 || q.y - p.y > 1.5) continue;
      const d = Math.sqrt(d2) || 0.01, wide = q === me || lens.includes(q) ? 0.85 : 0.68;
      if (going > 0.1) {
        const rx = q.vx - wx, rz = q.vz - wz, v2 = rx * rx + rz * rz, t = v2 > 0.01 ? clamp(-(dx * rx + dz * rz) / v2, 0, 2.2) : 0, cx = dx + rx * t, cz = dz + rz * t, c = Math.hypot(cx, cz);
        if (t > 0 && c < wide) {
          const px = wz / going, pz = -wx / going, way = cx * px + cz * pz > 0 ? -1 : 1, k = (1 - c / wide) * (1 - t / 2.4) * 1.7; // to the freer side, left if it is dead ahead
          wx += px * way * k; wz += pz * way * k;
        }
      }
      if (q === me && brisk > 0.4) { // on your way: a quick step aside, out of your line
        const t = -(dx * me.vx + dz * me.vz) / brisk ** 2, off = (dz * me.vx - dx * me.vz) / brisk; // when you pass, and how far to one side
        if (t > -0.1 && t < 1.1 && Math.abs(off) < 0.8) { const way = off > 0 ? 1 : -1, k = (0.8 - Math.abs(off)) * 3.4 + 0.5; wx += me.vz / brisk * way * k; wz -= me.vx / brisk * way * k; p.startled = 1.4; }
      }
      const gap = SIZE * 2 - d; // never inside one another
      if (gap > 0) { const push = q === me ? 1 : 0.5; p.x -= dx / d * gap * push; p.z -= dz / d * gap * push; if (q === me) p.startled = 1.4; }
    }
    if (place.walk && (p.x !== x0 || p.z !== z0)) [p.x, p.z] = slide(place.walk, x0, z0, p.x, p.z); // nor pushed into a wall
    // Nobody changes speed at once
    const ax = wx - p.vx, az = wz - p.vz, a = Math.hypot(ax, az), k = Math.min(1, (p.startled ? 11 : 4.2) * dt / (a || 1));
    p.vx += ax * k; p.vz += az * k;
    let nx = p.x + p.vx * dt, nz = p.z + p.vz * dt;
    if (p.lane) {
      const [x0, z0, x1, z1] = p.lane, l = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l, d = -(nx - x0) * uz + (nz - z0) * ux, over = clear ? 0 : clamp(d - clamp(d, -0.6, 0.6), -1.2 * dt, 1.2 * dt);
      nx += uz * over; nz -= ux * over;
    }
    if (place.walk && (p.walks || p.lane || p.startled || Math.hypot(p.vx, p.vz) > 0.02)) { // walls: slide along them
      const [sx, sz] = slide(place.walk, p.x, p.z, nx, nz), off = Math.hypot(sx - nx, sz - nz);
      if (off > 0.001 && off < 3) { p.vx = (sx - p.x) / dt; p.vz = (sz - p.z) / dt; const v = Math.hypot(p.vx, p.vz); if (v > 1.6) { p.vx *= 1.6 / v; p.vz *= 1.6 / v; } nx = sx; nz = sz; }
    }
    for (const [x, z, dx, dz, l, w] of p.far < 70 ? cars : []) { // whoever walked on into its side: out again, the short way
      const ox = nx - x, oz = nz - z, on = ox * dx + oz * dz, off = oz * dx - ox * dz, a = l + 0.27 - Math.abs(on), b = w + 0.27 - Math.abs(off);
      if (a <= 0 || b <= 0) continue;
      const e = a < b ? [dx * a * Math.sign(on || 1), dz * a * Math.sign(on || 1)] : [-dz * b * Math.sign(off || 1), dx * b * Math.sign(off || 1)];
      [nx, nz] = place.walk ? slide(place.walk, nx, nz, nx + e[0], nz + e[1]) : [nx + e[0], nz + e[1]];
    }
    p.x = nx; p.z = nz;
    if (place.walk?.floor && (p.vx || p.vz)) p.y += (place.walk.floor(nx, nz) - p.y) * Math.min(1, dt * 12); // up and down kerbs
    const v = Math.hypot(p.vx, p.vz), to = v > 0.25 ? Math.atan2(p.vx, p.vz) : p.face ?? p.turn;
    p.turn += clamp(shortest(to - p.turn) * Math.min(1, dt * 6), -4 * dt, 4 * dt);
    look(p, dt, place, v);
  }
  // Eyes: at you when you come close, else here and there
  function look(p, dt, place, v) {
    const mx = me.x - p.x, mz = me.z - p.z, md = Math.hypot(mx, mz), at = shortest(Math.atan2(mx, mz) - p.turn);
    p.startled = Math.max(0, (p.startled ?? 0) - dt);
    p.glance -= dt;
    const heeds = p.heed === undefined ? md < 2.6 : p.heed > 0; // heed: seconds they still look at you, where street/notice.js decides who does
    if (p.heed > 0) p.heed -= dt;
    if (me.on && ((p.startled && md < 6) || heeds) && Math.abs(at) < 1.9) p.lookTo = clamp(at, -1.1, 1.1);
    else if (p.glance < 0) { p.glance = 1.5 + place.rnd() * 5; p.lookTo = (place.rnd() - 0.5) * (v > 0.3 ? 0.7 : 1.5); }
    p.animate(dt, v);
  }

  const lists = Object.fromEntries(KINDS.map((k) => [k, [[], [], []]])), dark = Object.fromEntries(KINDS.map((k) => [k, []]));
  const here = (place) => { const m = life * (place.open ? 1 : 0); return place.list.filter((p) => p.need <= m); };
  return {
    group: folk.group, folk, me, memory: folk.memory, ready: folk.ready, materials: folk.materials, add, remove,
    setLife(crowd) { life = crowd; },
    setOpen(id, on) { const p = places.get(id); if (p) p.open = on; },
    get triangles() { return folk.triangles; },
    get count() { return near.length; },
    list: (id) => places.get(id)?.list ?? [],
    here: (id) => (places.has(id) ? here(places.get(id)) : []), // those of them who are out at this hour
    // For a street full of people: how many at most have the middle shape, the rest beyond them have the simplest, how far off they are drawn, and up to where they have a shadow of their own
    simpler(many, far, dark) { shaded = dark; middling = Math.min(many, folk.room[1]); reach = Math.min(far, REACH[2]); },
    get life() { return life; }, // how busy it is now, 0 to 1
    clear: (id, x, z) => !places.get(id).inWay(x, z), // not in front of the places you are put down at
    // Somebody walks to a place on the map, and stands there with this turn and pose. Returns false if there is no way there that keeps off the road
    call(id, p, x, z, turn, pose) {
      const { walk } = places.get(id), way = walk.path(walk.local(p.x, p.z), walk.local(x, z));
      if (!way || way.some(([u, v], k) => { const [a, b] = way[Math.max(0, k - 1)], n = Math.ceil(Math.hypot(u - a, v - b) / 1.5); for (let i = 0; i <= n; i++) if (walk.road?.(a + (u - a) * i / (n || 1), b + (v - b) * i / (n || 1))) return true; return false; })) return false;
      Object.assign(p, { path: way.map(([u, v]) => walk.world(u, v)), i: 1, stuck: 0, next: -1, home: [x, z], then: turn === undefined ? null : [turn, pose] });
      return true;
    },
    turnAt(id, metres) { const place = places.get(id); place.turn = metres; for (const p of place.list) if (p.lane) { const [x0, z0, x1, z1] = p.lane, l = Math.hypot(x1 - x0, z1 - z0), s = ((p.x - x0) * (x1 - x0) + (p.z - z0) * (z1 - z0)) / l; if (s < metres) { p.x += (x1 - x0) / l * (metres - s); p.z += (z1 - z0) / l * (metres - s); } } }, // strollers turn so far from the start of their line, and a little more before its end
    set cars(list) { cars = list; }, // what drives there, to step aside for: [x, z, dx, dz, half length, half width, metres ahead: 10] each. dx, dz: where it is going
    // You bump into somebody: they give way for the most part, you a little
    bump(x, z) {
      for (const p of near) { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < SIZE * 2 && d > 0.001) { const k = (SIZE * 2 - d) * 0.35 / d; x += dx * k; z += dz * k; } }
      return [x, z];
    },
    near: (camera) => [...places.values()].some((p) => p.list.length && Math.hypot(p.list[0].x - camera.position.x, p.list[0].z - camera.position.z) < 420),
    within: (x, z, r) => [...places.values()].flatMap((place) => here(place).filter((p) => Math.abs(p.x - x) < r && Math.abs(p.z - z) < r)), // whoever is that near
    // One step in time, then a new picture of everybody. seconds 0: only draw.
    // alone: nobody between you and the camera is drawn, for a picture of you
    move(seconds, { camera, sun, y, alone = false }) {
      const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z, dt = Math.min(0.06, seconds), all = [];
      lastPaths = 0;
      near = [];
      const cells = new Map(), key = (x, z) => `${Math.floor(x / 3)},${Math.floor(z / 3)}`;
      for (const place of places.values()) for (const p of here(place)) {
        const d = Math.hypot(p.x - cx, p.y - cy, p.z - cz);
        if (d > reach) continue;
        p.far = d;
        all.push([p, place]);
        if (me.on && Math.hypot(p.x - me.x, p.z - me.z) < 4) near.push(p);
        const k = key(p.x, p.z);
        if (cells.has(k)) cells.get(k).push(p); else cells.set(k, [p]);
      }
      const behind = me.on && Math.hypot(cx - me.x, cz - me.z) > 1.2;
      lens.forEach((q, k) => { const t = k ? 0.5 : 1; q.x = me.x + (cx - me.x) * t; q.z = me.z + (cz - me.z) * t; q.y = me.y; });
      if (dt > 0) for (const [p, place] of all) {
        const others = me.on ? (behind ? [me, ...lens] : [me]) : [], i = Math.floor(p.x / 3), j = Math.floor(p.z / 3);
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const c = cells.get(`${i + a},${j + b}`); if (c) others.push(...c); }
        step(p, dt, place, others);
      }
      // Who is in view, how finely, and who throws a shadow
      camera.updateMatrixWorld();
      const m = camera.matrixWorld.elements, fx = -m[8], fy = -m[9], fz = -m[10], ox = Math.round(cx), oz = Math.round(cz), wide = Math.atan(Math.tan(camera.fov * Math.PI / 360) * Math.hypot(1, camera.aspect)) + 0.06, edge = Math.cos(Math.min(1.5, wide));
      folk.group.position.set(ox, 0, oz);
      folk.group.updateMatrixWorld();
      for (const k of KINDS) { for (const l of lists[k]) l.length = 0; dark[k].length = 0; }
      all.sort((a, b) => a[0].far - b[0].far);
      const rows = [], left = [Infinity, middling, phone ? 1 : 14];
      let row = 0;
      const put = (p, fine, solid) => {
        p.write(folk.table, row, ox, oz);
        if (solid) lists[p.kind][fine].push(row);
        if (p.far < shaded) dark[p.kind].push(row);
        rows.push(row++);
      };
      if (me.on) { me.y = y; me.far = 0; put(me, 2, me.body); }
      for (const [p] of all) {
        if (row >= most) break;
        const dx = p.x - cx, dy = p.y + 0.9 - cy, dz = p.z - cz;
        if (behind && Math.hypot(dx, dz) < 0.5) continue; // right at the lens
        if (alone) { const ax = me.x - cx, az = me.z - cz, t = clamp((dx * ax + dz * az) / (ax * ax + az * az || 1), 0, 1.1); if (Math.hypot(dx - ax * t, dz - az * t) < 0.75) continue; }
        if (p.far > 5 && (dx * fx + dy * fy + dz * fz) / p.far < edge - 2.2 / p.far) continue;
        const fine = p.far < REACH[0] && left[2] > 0 ? 2 : p.far < REACH[1] && left[1] > 0 ? 1 : 0;
        left[fine]--;
        put(p, fine, true);
      }
      folk.show(lists, dark, rows, sun);
    },
  };
}
