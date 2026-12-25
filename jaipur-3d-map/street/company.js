// People keep company: in twos and threes they stand and talk, look at what a shop has out, or take a picture of Hawa Mahal, and
// now and then a group goes on to the next shop. Nobody is added: the same people as before stand closer together where there is
// something to see. Most groups need a busy street, so it is quiet early in the morning and full in the evening.
const NEAR = [44, 178], KEEP = 22; // the stretch most of them are on, along the street. The first ones on the list stand by the carts

export function createCompany({ crowd, id, street, camera, phone }) {
  let seed = 4711, next = 6;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, any = (l) => l[Math.floor(rnd() * l.length)], between = (a, b) => a + (b - a) * rnd();
  const list = crowd.list(id), taken = [], groups = [], plans = new Map(), corners = [[81.25, 12.6, 4.5], [109.3, 9.6, 3.2]]; // Madan ji's table and the auto stay free
  const lines = street.LANES, offLine = (u, v) => Math.min(...lines.map(([a, b, c, d]) => { const x = c - a, y = d - b, t = Math.min(1, Math.max(0, ((u - a) * x + (v - b) * y) / (x * x + y * y))); return Math.hypot(u - a - x * t, v - b - y * t); }));
  const room = (u, v) => street.walk.room(...street.world(u, v)), turnTo = (u, v) => { const [x0, z0] = street.world(0, 0), [x, z] = street.world(u, v); return Math.atan2(x - x0, z - z0); }; // the turn that looks along [u, v]
  const free = (u, v, r) => !street.road(u, v) && offLine(u, v) > 1 && !corners.some(([a, b, far]) => Math.hypot(u - a, v - b) < far) && !taken.some((t) => Math.hypot(u - t[0], v - t[1]) < r) && crowd.clear(id, ...street.world(u, v));

  // The places in front of the shops: [u, v, side], a step away from whatever stands out there
  const fronts = [];
  for (const side of [1, -1]) for (let u = 45; u < 236; u += 2.2) {
    let v = 0;
    for (let k = 11; k < 24 && !v; k += 0.15) { const [x, z] = street.world(u, k * side); if (street.wall(x, 1.2, z) && street.wall(x, 1.9, z)) v = k; }
    for (let k = v; v && k > v - 2.6; k -= 0.1) if (room(u, k * side) > 0.42 && street.floor(...street.world(u, k * side)) < 0.3) { fronts.push([u, k * side, side]); break; }
  }
  // Where each of so many people of a group stands: [u, v, turn, pose]
  function atShop(n, [u, v, side]) {
    const look = turnTo(0, side), out = [];
    for (let k = 0; k < n; k++) { const e = (k - (n - 1) / 2) * 0.68; out.push([u + e, v - side * (k % 2) * 0.12, look + between(-0.25, 0.25) - e * 0.3 * side, k ? any(['easy', 'behind', 'hips']) : any(['easy', 'point', 'easy'])]); }
    return out;
  }
  function inRing(n, u, v) {
    const a0 = rnd() * 6.28, r = n === 2 ? 0.42 : 0.56;
    return Array.from({ length: n }, (_, k) => { const a = a0 + k / n * Math.PI * 2, du = Math.cos(a) * r, dv = Math.sin(a) * r; return [u + du, v + dv, turnTo(-du, -dv) + between(-0.2, 0.2), any(k ? ['talk', 'easy', 'hips', 'easy'] : ['talk', 'talk', 'behind'])]; });
  }
  const watching = (n, u, v) => Array.from({ length: n }, (_, k) => [u + (k - (n - 1) / 2) * 0.72, v + between(-0.15, 0.15), turnTo(94 - u, -22 - v) + between(-0.1, 0.1), k === 0 ? 'photo' : any(['easy', 'point', 'hips'])]);
  const fits = (spots) => spots.every(([u, v]) => { const [x, z] = street.world(u, v); return room(u, v) > 0.32 && [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].every(([a, b]) => !street.wall(x + a, 1.2, z + b)) && !street.wall(x, 1.6, z) && Math.abs(street.floor(x, z)) < 0.3; });
  function shopFor(n, u0, u1, side) { // a free place at the shops
    for (let k = 0; k < 14; k++) { const f = any(fronts); if (f[0] < u0 || f[0] > u1 || (side && f[2] !== side) || !free(f[0], f[1], 2.3)) continue; const spots = atShop(n, f); if (fits(spots)) return { kind: 'shop', at: f, spots }; }
    return null;
  }
  function placeFor(n) {
    const r = rnd(), [u0, u1] = rnd() < 0.78 ? NEAR : [44, 236];
    if (r < 0.45 && fronts.length) { const s = shopFor(n, u0, u1); if (s) return s; }
    for (let k = 0; k < 30; k++) {
      const see = r > 0.8, side = rnd() < 0.5 ? 1 : -1, u = see ? between(66, 122) : between(u0, u1), v = side > 0 ? between(8.6, 14) : -between(11.6, see ? 13.2 : 19);
      if (room(u, v) < 0.85 || !free(u, v, 2.4)) continue;
      const spots = see && side > 0 ? watching(n, u, v) : inRing(n, u, v);
      if (fits(spots)) return { kind: 'stand', at: [u, v], spots };
    }
    return null;
  }

  const some = list.slice(KEEP).filter((p) => !p.fixed && !p.lane && p.need <= 1), move = Math.round(some.length * 0.66);
  for (let k = 0; k < move;) {
    const n = Math.min(move - k, rnd() < 0.58 ? 2 : 3), place = n > 1 && placeFor(n);
    if (!place) { k += n; continue; }
    const need = 0.24 + rnd() * 0.74, people = some.slice(k, k + n);
    taken.push(place.at);
    groups.push({ people, place, need });
    people.forEach((p, i) => plans.set(p, { spot: place.spots[i], need }));
    k += n;
  }
  // Who strolls: most of them two by two
  for (let k = 0; k < list.length; k++) { const p = list[k], q = list[k + 1]; if (p.lane && q?.lane === p.lane && !p.beside && rnd() < 0.7) { plans.set(q, { beside: p, need: p.need }); k++; } }

  const seen = (x, z) => { const m = camera.matrixWorld.elements, dx = x - m[12], dz = z - m[14], d = Math.hypot(dx, dz) || 1; return d < 6 || (d < 60 && (-dx * m[8] - dz * m[10]) / d > 0.4); };
  function settle(all) { // they change places while you do not look
    for (const [p, { spot, beside, need }] of plans) {
      const [x, z] = spot ? street.world(spot[0], spot[1]) : [beside.x, beside.z];
      if (!all && (seen(p.x, p.z) || seen(x, z))) continue;
      p.need = need;
      if (beside) { // the second one on the side away from the road
        const [x0, z0, x1, z1] = beside.lane, l = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / l, nz = (x1 - x0) / l, out = street.road(...street.local(beside.x + nx * 2.5, beside.z + nz * 2.5)) ? -1 : 1;
        beside.aside = out * -0.05;
        Object.assign(p, { beside, dir: beside.dir, aside: out * 0.57, x: beside.x + nx * out * 0.6, z: beside.z + nz * out * 0.6 });
      }
      else Object.assign(p, { x, z, y: street.floor(x, z), home: [x, z], turn: spot[2], face: spot[2], pose: spot[3], vx: 0, vz: 0, path: null });
      plans.delete(p);
    }
  }
  if (phone) crowd.simpler(7, 115, 16); // more of them are near you, so fewer in full
  settle(camera.position.y > 12);
  return {
    groups, fronts, get left() { return plans.size; },
    step(dt, you) {
      if (plans.size) settle(false);
      if ((next -= dt) > 0) return;
      next = 5 + rnd() * 6; // a group near you has seen enough and goes on to another shop
      const near = groups.filter((g) => g.need <= crowd.life && g.people.every((p) => !plans.has(p) && !p.path && !(p.heed > 0)) && (([x, z]) => { const d = Math.hypot(x - you.x, z - you.z); return d > 5 && d < 40; })(street.world(...g.place.at))), g = near.length ? any(near) : null;
      if (!g) return;
      const [u] = g.place.at, to = shopFor(g.people.length, u - 22, u + 22, Math.sign(g.place.at[1]));
      if (!to || !g.people.every((p, k) => crowd.call(id, p, ...street.world(to.spots[k][0], to.spots[k][1]), to.spots[k][2], to.spots[k][3]))) return;
      taken.splice(taken.indexOf(g.place.at), 1, to.at);
      g.place = to;
    },
  };
}
