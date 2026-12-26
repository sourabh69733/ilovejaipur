// The small map of the ride: the roads and houses around you, you in the middle, the way to the passenger or the drop, and what is going on.
// One 2D canvas, no WebGL. The ground is painted once and then only turned and moved. It draws only when something on it has moved.
//
//   const map = createMinimap({ route, buildings, places, calm });
//   box.prepend(map.el);                         // first in #drive, so that messages lie over it
//   map.step(me, { goal, marks });               // every frame of the ride
//   map.big(true); map.rest();                   // what a tap does, and the end of a ride
//
// route: as drive/route.js gives it. buildings: what readGround (ground.js) gives, or null for the bare road. places: [{ name, u, v, sign }].
// calm: true for north up, no turning. me: { u, v, h }. goal: { u, v, kind: 'pickup' or 'drop', name, far } or null, far being a text like "740 m".
// marks: [{ kind, u, v }], kind being one of KINDS in signs.js. Any other gets a plain "!". The boxes of events/ can be given as they are.
import { paintGround } from './ground.js';
import { createWay, onMap, kept, shortest, NORTH } from './way.js';
import { createSigns } from './signs.js';

const COLOURS = { land: '#3A1A24', roofs: '#502B35', far: '#76535A', paved: '#6A464E', roads: '#B79C97', hawa: '#E07F6C', water: '#6FB4B8', way: '#F2B92B', edge: '#2A1118', name: '#FFF6E9' };
export const PLACES = [{ name: 'Hawa Mahal', u: 98.5, v: -25, sign: 'hawa' }, { name: 'Badi Chaupar', u: 0, v: 0 }];
const EVERY = 30; // milliseconds: it draws at most every second frame, as nobody sees more on something so small
const NEAR = 30; // metres within which marks of one kind are one mark, as a procession is many boxes
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

const style = make('link', { rel: 'stylesheet', href: new URL('minimap.css', import.meta.url).href });

export function createMinimap({ route, buildings = null, places = PLACES, calm = false }) {
  if (!style.isConnected) document.head.append(style);
  const canvas = make('canvas'), far = make('b'), name = make('span'), foot = make('p', {}, far, name), el = make('div', { className: 'minimap', hidden: true }, canvas, foot);
  canvas.setAttribute('aria-hidden', 'true'); foot.setAttribute('aria-hidden', 'true');
  el.setAttribute('role', 'button'); el.tabIndex = 0;
  const g = canvas.getContext('2d', { alpha: false }), way = createWay(route), sharp = Math.min(2, devicePixelRatio || 1), signs = createSigns(sharp);
  let ground = null, large = false, size = [0, 0], up = null, then = 0, now = null, last = null, stale = true, end = null, goalAt = null, drawn = 0, drawnAt = 0;

  /* ---------- how big it is ---------- */
  const label = () => { el.setAttribute('aria-expanded', String(large)); el.setAttribute('aria-label', `Map of the ride. ${spoken()}`); };
  function big(on = !large) { large = on; el.classList.toggle('big', on); stale = true; label(); }
  new ResizeObserver(() => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || (w === size[0] && h === size[1])) return;
    size = [w, h]; canvas.width = Math.round(w * sharp); canvas.height = Math.round(h * sharp);
    stale = true;
    if (now) step(now.me, now); // also when the ride stands still
  }).observe(canvas);

  /* ---------- a tap, with any finger. A drag that begins here still steers ---------- */
  let finger = null, tapped = -1e4;
  el.addEventListener('pointerdown', (e) => { if (e.button <= 0) finger = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp }; });
  el.addEventListener('pointerup', (e) => {
    if (finger?.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - finger.x, e.clientY - finger.y) < 10 && e.timeStamp - finger.t < 500) big();
    finger = null; tapped = e.timeStamp;
  });
  el.addEventListener('pointercancel', () => { finger = null; });
  el.addEventListener('click', (e) => { if (e.timeStamp - tapped > 700) big(); }); // from a screen reader, which sends only this
  el.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); big(); } });
  // Said only to somebody who comes to it, so it never talks by itself
  el.addEventListener('focus', () => label());
  function spoken() {
    if (!now?.goal) return 'Nowhere to go just now.';
    const { me, goal } = now, [x, y] = onMap(goal.u, goal.v, me, me.h, 1), a = Math.atan2(x, -y) * 180 / Math.PI, where = Math.abs(a) < 30 ? 'ahead' : Math.abs(a) > 150 ? 'behind you' : `${Math.abs(a) > 100 ? 'behind you, ' : ''}to the ${a < 0 ? 'left' : 'right'}`;
    return `${goal.name || (goal.kind === 'drop' ? 'The drop' : 'The passenger')} is ${Math.round(Math.hypot(x, y) / 10) * 10} metres off, ${where}.`;
  }

  /* ---------- drawing ---------- */
  const text = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  // One mark for each kind that is together: the one nearest to you
  function together(marks, me) {
    const out = [];
    for (const m of marks) {
      const d = Math.hypot(m.u - me.u, m.v - me.v), same = out.find((o) => o.kind === m.kind && Math.hypot(o.u - m.u, o.v - m.v) < NEAR);
      if (!same) out.push({ kind: m.kind, u: m.u, v: m.v, d }); else if (d < same.d) Object.assign(same, { u: m.u, v: m.v, d });
    }
    return out;
  }
  function draw(me, goal, marks) {
    const [w, h] = size, scale = +getScale(), cx = w / 2, cy = Math.round(calm ? h / 2 : Math.min(h * 0.6, h - 46)), room = [-cx, -cy, w - cx, h - cy], reach = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) / scale;
    const inside = (by) => [room[0] + by, room[1] + by, room[2] - by, room[3] - by], c = Math.cos(up), s = Math.sin(up), k = scale * sharp;
    const put = (kind, x, y, wide, turn = 0) => { const image = signs(kind, wide); if (turn) { g.setTransform(Math.cos(turn), Math.sin(turn), -Math.sin(turn), Math.cos(turn), (cx + x) * sharp, (cy + y) * sharp); g.drawImage(image, -image.width / 2, -image.height / 2); g.setTransform(1, 0, 0, 1, 0, 0); } else g.drawImage(image, Math.round((cx + x) * sharp - image.width / 2), Math.round((cy + y) * sharp - image.height / 2)); };
    ground ??= paintGround(buildings, route, COLOURS);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = COLOURS.land; g.fillRect(0, 0, canvas.width, canvas.height);
    // From here x is v and y is -u, in metres
    g.setTransform(k * c, -k * s, k * s, k * c, cx * sharp - k * (me.v * c - me.u * s), cy * sharp + k * (me.u * c + me.v * s));
    { const { u1, v0, wide, high } = ground.box; g.drawImage(ground.canvas, v0, -u1, wide, high); }
    if (goal) {
      const from = way.along(me.u, me.v), left = way.left(from, end), { line, n, step: gap } = way, dir = left < 0 ? -1 : 1;
      g.beginPath(); g.moveTo(me.v, -me.u);
      let out = false;
      for (let m = 6; m < Math.abs(left) - 4; m += gap) { // on from a little ahead of you, so it does not kink at your wheels
        const i = ((Math.round((from + m * dir) / gap) % n) + n) % n, u = line[i * 2], v = line[i * 2 + 1];
        if (Math.abs(u - me.u) > reach + gap || Math.abs(v - me.v) > reach + gap) { if (!out) g.lineTo(v, -u); out = true; continue; }
        if (out) g.moveTo(v, -u); else g.lineTo(v, -u);
        out = false;
      }
      if (!out) g.lineTo(goal.v, -goal.u);
      g.lineJoin = g.lineCap = 'round';
      g.lineWidth = 6.5 / scale; g.strokeStyle = COLOURS.edge; g.stroke();
      g.lineWidth = 4 / scale; g.strokeStyle = COLOURS.way; g.stroke();
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    const sign = large ? 24 : 20;
    for (const p of places) {
      const [x, y] = onMap(p.u, p.v, me, up, scale);
      if (Math.abs(x) > w || Math.abs(y) > h) continue;
      if (p.sign) put(p.sign, x, y, sign);
      if (large) write(p.name, cx + x, cy + y + sign / 2 + 8);
    }
    for (const m of marks) { const [x, y] = onMap(m.u, m.v, me, up, scale); if (Math.abs(x) < cx + 9 && Math.abs(y) < h) put(m.kind, x, y, sign); }
    const [gx, gy] = goal ? onMap(goal.u, goal.v, me, up, scale) : [0, 0], [x, y, off] = kept(gx, gy, inside(18));
    { const a = NORTH - up, [nx, ny] = kept(Math.sin(a) * 1e3, -Math.cos(a) * 1e3, inside(10)), near = goal && Math.hypot(nx - x, ny - y) < 24 ? 1 - 26 / Math.hypot(nx, ny) : 1; write('N', cx + nx * near, cy + ny * near); } // further in when the goal is at the same spot
    if (goal) {
      const a = Math.atan2(gx, -gy);
      if (off) put('point', x + Math.sin(a) * 5, y - Math.cos(a) * 5, 26, a);
      put(goal.kind === 'drop' ? 'drop' : 'pickup', x, y, 26);
      goalAt = { x: cx + x, y: cy + y, off };
    } else goalAt = null;
    put('you', 0, 0, large ? 26 : 24, shortest(me.h - up) || 1e-6);
    drawn++;
  }
  // Words are painted once too: their outline costs more than all the rest
  const words = new Map();
  function write(t, x, y) {
    let image = words.get(t);
    if (!image) {
      words.set(t, image = make('canvas'));
      const p = image.getContext('2d'), font = `600 ${(t.length > 1 ? 13 : 12) * sharp}px 'DM Sans', system-ui, sans-serif`;
      p.font = font; image.width = Math.ceil(p.measureText(t).width + 6 * sharp); image.height = 20 * sharp;
      Object.assign(p, { font, textAlign: 'center', textBaseline: 'middle', lineJoin: 'round', lineWidth: 3.5 * sharp, strokeStyle: COLOURS.edge, fillStyle: COLOURS.name });
      p.strokeText(t, image.width / 2, image.height / 2); p.fillText(t, image.width / 2, image.height / 2);
    }
    g.drawImage(image, Math.round(x * sharp - image.width / 2), Math.round(y * sharp - image.height / 2));
  }
  let scaleAt = null;
  const getScale = () => (stale || scaleAt === null ? (scaleAt = getComputedStyle(el).getPropertyValue('--scale') || 1) : scaleAt); // pixels to a metre, from minimap.css

  function step(me, { goal = null, marks = [] } = {}) {
    now = { me, goal, marks };
    if (el.hidden) { el.hidden = false; label(); }
    if (goal && (goal.u !== last?.gu || goal.v !== last?.gv)) end = route.wrap(route.find(goal.u, goal.v).s);
    text(far, goal?.far ?? ''); text(name, goal?.name ?? '');
    if (!size[0]) return;
    // What is up follows the auto a moment later, so that a crash does not spin the map. The arrow always shows how the auto really stands
    const t = performance.now(), want = calm ? NORTH : me.h, gap = up === null ? 0 : shortest(want - up);
    up = up === null || Math.abs(gap) < 0.004 ? want : up + gap * (1 - Math.exp(-Math.min(0.1, (t - then) / 1000) * 7));
    then = t;
    if (!stale && last && t - drawnAt < EVERY && goal?.u === last.gu) return;
    const some = together(marks, me), key = some.map((m) => `${m.kind}${Math.round(m.u * 2)},${Math.round(m.v * 2)}`).join();
    if (!stale && last && Math.hypot(me.u - last.u, me.v - last.v) < 0.2 && Math.abs(shortest(up - last.up)) < 0.004 && Math.abs(shortest(me.h - last.h)) < 0.01 && goal?.u === last.gu && goal?.v === last.gv && goal?.kind === last.kind && key === last.key) return;
    draw(me, goal, some);
    drawnAt = t;
    stale = false;
    last = { u: me.u, v: me.v, h: me.h, up, gu: goal?.u, gv: goal?.v, kind: goal?.kind, key };
  }

  label();
  return {
    el, big, step,
    // The ride is over: it goes away and forgets everything, until the next step
    rest() { el.hidden = true; big(false); now = last = up = end = goalAt = null; way.forget(); },
    // For the checks: how often it has drawn, what is up, where the sign of the goal is on it, and whether that is at the edge
    get seen() { return { drawn, up, goal: goalAt, size, large, scale: +getScale() }; },
  };
}
