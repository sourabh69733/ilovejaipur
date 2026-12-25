// Head and tail lamps far down the four roads at night, so that they do not end in black. Only points of light, drawn together with
// the lamps of the vehicles near you (real/soft.js), so they cost no draw call. They come up slowly beyond where the real vehicles
// turn round and go out slowly at the far end, so none ever appears or goes at once.
// The carriageways as they are on the map, [u, v] from Badi Chaupar, each in the direction the traffic goes.
const ROADS = [
  [[242, -6.7], [351, -8.6], [431, -10], [495, -12.5], [581, -13.9], [704, -16.7]], [[704, -7.9], [594, -5.4], [575, -5], [430, 1.9], [350, 2.1], [242, 2.9]],
  [[-138, 3.6], [-229, 3.4], [-350, 3.1], [-467, 3.5], [-584, 4], [-705, 5]], [[-705, -4.7], [-585, -4.9], [-463, -4.6], [-408, -7.3], [-352, -10.1], [-287, -8.3], [-228, -5.8], [-138, -6.6]],
  [[6, 146], [4, 176], [4, 205], [7, 292], [10, 405], [11, 500], [11, 561], [15, 704]], [[6, 704], [2, 562], [0, 405], [-3, 292], [-6, 201], [-6, 146]],
  [[-11, -146], [-11, -170], [-12, -233], [-13, -296], [-18, -423], [-19, -459], [-23, -561], [-25, -620]], [[-15, -619], [-8, -438], [-8, -423], [-3, -297], [-1, -170], [1, -146]],
];
const NEAR = [12, 90], FAR = 110; // metres from the near end in which they come up, and before the far end
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

export function createFar({ street, camera, phone }) {
  let seed = 90210, clock = 0;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, spots = [], each = phone ? 11 : 16;
  const roads = ROADS.map((line, k) => {
    const points = line.map(([u, v]) => street.world(u, v)), at = [0];
    points.forEach((p, i) => { if (i) at.push(at[i - 1] + Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1])); });
    const length = at.at(-1), cars = Array.from({ length: each }, (_, i) => ({ s: (i + rnd() * 0.8) / each * length, aside: rnd() < 0.5 ? -1.7 : 1.7, power: 0.8 + rnd() * 0.5, need: (i * 7 % each + 0.5) / each }));
    return { points, at, length, cars, speed: 5.4 + (k * 3 % 4) * 0.5, out: k % 2 === 0 };
  });
  return {
    spots, roads,
    step(dt) { clock += dt; },
    // How each shows from the camera now: [x, y, z, dx, dz, power, whose], power below zero for a tail lamp. traffic: how much there is, 0 to 1
    draw(traffic) {
      spots.length = 0;
      if (!traffic) return;
      const { x: cx, y: cy, z: cz } = camera.position, low = 1 - smooth((cy - 14) / 40); // from above the roads are seen to be empty
      if (!low) return;
      for (const { points, at, length, cars, speed, out } of roads) {
        let i = 0;
        for (const car of cars) {
          const s = (car.s + clock * speed) % length, near = out ? s : length - s, k = smooth((near - NEAR[0]) / (NEAR[1] - NEAR[0])) * smooth((length - near) / FAR) * low * smooth((traffic - car.need) * 8 + 1);
          if (k < 0.01) continue;
          i = 0; while (i < at.length - 2 && at[i + 1] < s) i++;
          const a = points[i], b = points[i + 1], l = at[i + 1] - at[i], t = (s - at[i]) / l, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, x = a[0] + (b[0] - a[0]) * t - dz * car.aside, z = a[1] + (b[1] - a[1]) * t + dx * car.aside;
          const glare = Math.min(6, Math.max(1, Math.hypot(cx - x, cz - z) / 95)) * k; // a lamp far off still dazzles, though the lamp itself is less than a pixel
          if (dx * (cx - x) + dz * (cz - z) > 0) spots.push([x, 0.8, z, dx, dz, car.power * glare, car]); else spots.push([x, 0.75, z, -dx, -dz, -1.7 * glare, car]);
        }
      }
    },
  };
}
