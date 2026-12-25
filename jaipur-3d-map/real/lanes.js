// Where everything goes on the roads round Badi Chaupar, in the street's own [u, v]: u along the Hawa Mahal road, v across it.
// The traffic (stretch.js) and the auto you drive (drive/) both read it.
// Closed loops of [u, v], traffic keeping left and going round Badi Chaupar clockwise.
export const LOOPS = [
  [[-128, -8.2], [-40, -8], [-27, -15], [-12, -25], [8, -27], [26, -15], [40, -8], [230, -8.2], [234.5, -2], [230, 4.4], [40, 5.6], [26, 14], [10, 25.5], [-12, 25], [-27, 14], [-40, 5.4], [-128, 5], [-132.5, -2]],
  [[-128, -5], [-40, -4.9], [-24, -12], [-9, -22.5], [8, -23.5], [23, -12], [40, -5], [230, -5.2], [236.5, -2], [230, 1.2], [40, 2.4], [23, 11], [9, 22.5], [-11, 22], [-23, 11], [-40, 2.2], [-128, 2.2], [-134.5, -2]],
  [[-0.5, -138], [3.6, -42], [13, -27], [25, -14], [28, 0], [23, 16], [12, 27], [6.2, 42], [7, 138], [1, 142], [-5, 138], [-5.8, 42], [-13, 26], [-25, 13], [-28, 0], [-24, -15], [-14, -26], [-7.6, -42], [-11.6, -138], [-6, -142]],
];
export const SPEED = [6.2, 5, 5.4];
// Auto-rickshaws waiting at the kerb: [u, v, turn]
export const PARKED = [[66, -13.2, 1.57], [71, -13.3, 1.5], [44, -19, 0.4], [47, -16, 0.5], [-42, 22, 2.4], [-40, 26, 2.2], [26, 40, 3.2], [30, 41, 3], [-30, -42, 0], [-33, -39, 0.2], [121, 10, 1.6], [180, -13.4, 1.6]];
// The one you can drive, in a gap between the scooters across from Hawa Mahal
export const STAND = [109.3, 9.6, 1.57];
// Lines along both sides of the roads where people stroll, just off the kerb and clear of the traffic: [u, v, u, v]
export const STROLLS = [[34, -10.3, 238, -10.5], [34, 7.6, 238, 6.2], [-34, -10.1, -134, -10.3], [-34, 7.4, -134, 7.2], [5.7, -34, 1.4, -142], [-9.9, -34, -14, -142], [8.3, 34, 9.3, 142], [-8.5, 34, -8.2, 142]];

// A closed loop with bends made round: its points, the metres to each, the direction at each and its length
export function smoothed(points) {
  const smooth = [];
  points.forEach((p, i) => { // Hermite, 8 steps between points. The pull at each end is as long as the piece itself, or a short piece next to a long one would loop back
    const n = points.length, a = points[(i - 1 + n) % n], b = points[(i + 1) % n], c = points[(i + 2) % n], long = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const pull = (from, to) => { const l = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1; return [(to[0] - from[0]) / l * long, (to[1] - from[1]) / l * long]; }, m = pull(a, b), q = pull(p, c);
    for (let k = 0; k < 8; k++) { const t = k / 8, t2 = t * t, t3 = t2 * t; smooth.push([0, 1].map((j) => (2 * t3 - 3 * t2 + 1) * p[j] + (t3 - 2 * t2 + t) * m[j] + (3 * t2 - 2 * t3) * b[j] + (t3 - t2) * q[j])); }
  });
  const at = [0];
  smooth.forEach((p, i) => { const q = smooth[(i + 1) % smooth.length]; at.push(at[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); });
  const way = smooth.map((p, i) => { const n = smooth.length, a = smooth[(i - 1 + n) % n], b = smooth[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }); // the direction at each point, so bends are smooth
  return { smooth, at, way, length: at[at.length - 1] };
}
