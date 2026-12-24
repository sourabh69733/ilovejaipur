// Light of the street lamps on the ground, worked out in the materials that are drawn anyway, so a pool of light costs no extra
// drawing. The posts themselves are built by the workers: divider() in street-worker.js, promenade() in jal-mahal-worker.js and
// the wide streets in tile-worker.js. Move a post there and its pool has to move here.
const FALL = /* glsl */`
  float pooled(float away2, float up) { float k = 1. / (1. + away2 / (up * up)); return k * k; } // how a lamp so high lights flat ground`;

// Hawa Mahal's roads. p: metres to the right of its road and down it, as in street-worker.js. The dividers start 38 m and 39 m from
// the middle of Badi Chaupar, and posts stand 13 m and 39 m into every 48 m.
export const STREET_LAMPS = /* glsl */`${FALL}
  float lampsAt(vec2 p) {
    vec2 t = abs(p.yx) - vec2(38., 39.), m = mod(t, 48.);
    vec2 along = mix(min(min(abs(m - 13.), abs(m - 39.)), min(m + 9., 61. - m)), 13. - t, step(t, vec2(0.)));
    vec2 across = max(abs(vec2(p.x + 1.65, p.x < 0. ? -p.y + 2.2 - (p.x + 39.) * .038 : -p.y - .3)) - 1.7, 0.); // two arms, 2 m to each side
    return max(pooled(along.x * along.x + across.x * across.x, 9.4), pooled(along.y * along.y + across.y * across.y, 9.4));
  }`;

// Jal Mahal's promenade: one row of posts every 26 m, on the side of the road. p: metres in from the water and along it.
export const SHORE_LAMPS = /* glsl */`${FALL}
  float lampsAt(vec2 p) { float s = mod(p.y, 26.) - 13., d = p.x - 10.8; return pooled(s * s + d * d, 7.6); }`;

// The city's wide streets: a post every 28 m on the left. at: metres along the street, side: 1 on the left edge, 0 on the right.
export const CITY_LAMPS = /* glsl */`${FALL}
  float lampsAt(vec2 at) { float s = mod(at.x, 28.) - 14., d = (1. - at.y) * 8.; return pooled(s * s + d * d, 8.); }`;
