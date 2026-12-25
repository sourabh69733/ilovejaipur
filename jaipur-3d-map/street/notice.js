// People on the street notice you. Some turn their head when you come near, a few say one short line in a small bubble, then they
// go on with what they were doing. One bubble at a time, nobody speaks twice, and it keeps off the buttons and the edges.
import { Vector3 } from '../vendor/three-0.187.0.c1c8ac9e.min.js';

// What they say. when: the hours it fits, from and to. run: only while you run. Made up, like the people. Keep out prices, real
// shops and anything a visitor could take for a fact and plan by.
const LINES = [
  { text: 'First time in Jaipur?' }, { text: 'You look lost. Hawa Mahal is the big pink one.' }, { text: 'Careful, the scooters come from everywhere.' },
  { text: 'I am only waiting for a friend. As always.' }, { text: 'Go on, take your photo. I can wait.' }, { text: 'So many windows. I lose count every time.' },
  { text: 'Look up. Everybody forgets to look up.' }, { text: 'Oh! I thought you were somebody I know.' }, { text: 'You walk like you have the whole day. Good.' },
  { text: 'We came for one thing. We have six bags.' }, { text: 'Have you seen a boy with a red kite?' }, { text: 'My feet say sit. My family says shop.' },
  { text: 'I told them, meet at the gate. Which gate? They did not ask.' }, { text: 'Nice day to do nothing.' },
  { text: 'Is my scooter still there? I cannot look.' }, { text: 'Hello! Enjoy the walk.' }, { text: 'Mind the step. I did not, this morning.' },
  { text: 'Good morning!', when: [5, 11] }, { text: 'You are up early.', when: [4, 8.5] }, { text: 'Best time of the day, before everybody comes.', when: [5, 9] }, { text: 'I need my tea before I talk.', when: [5, 10] },
  { text: 'Find some shade, that is my advice.', when: [11.5, 15.5] }, { text: 'Lunch first, then everything else.', when: [12, 14.5] },
  { text: 'Good evening!', when: [17, 23] }, { text: 'It all looks better with the lamps on.', when: [18, 24] }, { text: 'Busy tonight!', when: [18, 21.5] }, { text: 'Still out? So am I.', when: [21.5, 24] },
  { text: 'What is the hurry?', run: true }, { text: 'Slowly! The street is not going away.', run: true }, { text: 'Somebody is late.', run: true },
];
const NEAR = 7, SEEN = 11, HAIL = 20, GAP = [9, 17]; // metres they notice you from, metres a bubble stays up to, metres the first line may come from, seconds between two lines
const shortest = (a) => ((a % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI;

// crowd: people/crowd.js. id: whose people. box: where the bubble goes. screen: what it keeps off, a list of elements.
export function createNotice({ crowd, id, camera, canvas, box, screen, street, announce, rnd = Math.random }) {
  const bubble = document.createElement('p'), at = new Vector3(), eye = new Vector3();
  bubble.className = 'remark'; bubble.hidden = true;
  box.append(bubble);
  for (const p of crowd.list(id)) p.heed = 0; // from now on they look at you only when it is said here
  let quiet = 2.5, met = false, alone = 0, deck = [], now = null, wide = 0, high = 0, taken = [], stale = 0, lost = 0, place = 0;

  const said = []; // the last eight
  function pick(hour, running) { // a line that fits, and none of the last eight. Nothing left: nobody speaks
    const fits = (l) => !said.includes(l) && (running ? l.run : !l.run) && (!l.when || (hour >= l.when[0] && hour < l.when[1]));
    let k = deck.findIndex(fits);
    if (k < 0) { deck.push(...LINES.map((l) => [rnd(), l]).sort((a, b) => a[0] - b[0]).map((l) => l[1]).filter((l) => !deck.includes(l))); k = deck.findIndex(fits); }
    return k < 0 ? null : deck.splice(k, 1)[0];
  }
  // Where the bubble can be for somebody: over the head, or over it and to one side. null if there is no room, or they are out of sight
  const SIDES = [0.5, 0.12, 0.88];
  function spot(p) {
    const W = canvas.clientWidth, H = canvas.clientHeight;
    at.set(p.x, p.y + 1.84 * p.scale, p.z).project(camera);
    if (at.z >= 1 || Math.abs(at.x) > 0.98 || Math.abs(at.y) > 0.98) return null;
    const x = (at.x + 1) / 2 * W, y = (1 - at.y) / 2 * H;
    for (const k of [place, 0, 1, 2]) {
      const left = Math.min(W - wide - 8, Math.max(8, x - wide * SIDES[k])), top = y - high - 12, tail = x - left;
      if (top < 8 || tail < 16 || tail > wide - 16 || taken.some((r) => left < r.right + 6 && left + wide > r.left - 6 && top < r.bottom + 6 && top + high + 10 > r.top - 6)) continue;
      place = k;
      return [left, top, tail];
    }
    return null;
  }
  function look() { // the buttons and panels as they are now
    const o = canvas.getBoundingClientRect();
    taken = screen().filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { left: r.left - o.left, right: r.right - o.left, top: r.top - o.top, bottom: r.bottom - o.top }; });
    stale = 0.25;
  }
  const hidden = (p, me) => { // a wall between the camera and their face, or your own back
    eye.copy(camera.position);
    const ax = me.x - eye.x, az = me.z - eye.z, bx = p.x - eye.x, bz = p.z - eye.z, a = Math.hypot(ax, az), b = Math.hypot(bx, bz);
    if (a > 1 && b > a && Math.abs(ax * bz - az * bx) / b < 0.42 && ax * bx + az * bz > 0) return true;
    for (let k = 1; k < 8; k++) { const t = k / 8; if (street.wall(eye.x + (p.x - eye.x) * t, eye.y + (p.y + 1.6 - eye.y) * t, eye.z + (p.z - eye.z) * t)) return true; }
    return false;
  };
  function say(p, me, hour) {
    const line = pick(hour, me.speed > 2.5);
    if (!line) return false;
    bubble.textContent = line.text;
    bubble.style.opacity = 0; bubble.hidden = false;
    wide = bubble.offsetWidth; high = bubble.offsetHeight; place = 0;
    look();
    camera.updateMatrixWorld();
    if (hidden(p, me) || !spot(p)) { bubble.hidden = true; deck.unshift(line); quiet = 0.4; return false; }
    p.spoke = met = true; said.push(line); if (said.length > 8) said.shift();
    const stands = !p.path && !(p.lane && !(p.wait > 0)), left = 2.2 + line.text.length * 0.055;
    now = { p, left, far: Math.max(SEEN, Math.hypot(p.x - me.x, p.z - me.z) + 5), was: stands ? { face: p.face, pose: p.pose } : null };
    p.heed = Math.max(p.heed, left);
    if (stands) { // they turn to you, and back afterwards. Who walks says it on the way
      p.face = now.face = Math.atan2(me.x - p.x, me.z - p.z);
      if (/easy|behind|hips/.test(p.pose)) p.pose = 'talk';
      p.wait = Math.max(p.wait, left + 0.5);
    }
    announce(`Somebody says: ${line.text}`);
    return true;
  }
  function done() {
    if (!now) return;
    const { p, was, face } = now;
    if (was) { if (p.face === face) p.face = was.face; if (p.pose === 'talk') p.pose = was.pose; }
    now = null; bubble.hidden = true;
    quiet = GAP[0] + rnd() * (GAP[1] - GAP[0]);
  }
  // The first line does not wait for luck: the nearest one you can see says it. Nobody there: somebody comes past you
  function first(me, hour) {
    quiet = 0.4;
    camera.updateMatrixWorld();
    const seen = crowd.here(id).map((p) => [Math.hypot(p.x - me.x, p.z - me.z), p]).filter(([d, p]) => d > 1.1 && d < HAIL && !p.spoke && !hidden(p, me) && at.set(p.x, p.y + 1.7, p.z).project(camera).z < 1 && Math.abs(at.x) < 0.9 && Math.abs(at.y) < 0.9).sort((a, b) => a[0] - b[0]);
    for (const [, p] of seen.slice(0, 4)) if (say(p, me, hour)) { p.looks = (p.looks ?? 0) + 1; p.mull = p.heed + 9 + rnd() * 14; return; }
    if (++alone % 6 !== 3 || alone > 27) return; // after a second and a half, then every few seconds, five at most
    const m = camera.matrixWorld.elements, turn = Math.atan2(-m[8], -m[10]);
    let to = null;
    for (let k = 0; k < 40 && !to; k++) { // off the road, where you look and where you will be
      const d = 3.5 + Math.floor(k / 5) * 2, a = turn + [0, 0.13, -0.13, 0.24, -0.24][k % 5], x = me.x + Math.sin(a) * d + (me.vx ?? 0) * 3, z = me.z + Math.cos(a) * d + (me.vz ?? 0) * 3;
      if (!street.road(...street.local(x, z)) && street.walk.room(x, z) > 0.5 && !street.wall(x, 1.5, z)) to = { x, z };
    }
    if (!to) return;
    crowd.here(id).filter((p) => !p.lane && !p.fixed && !p.path && !p.spoke).map((p) => [Math.hypot(p.x - to.x, p.z - to.z), p]).filter(([d]) => d > 3 && d < 32).sort((a, b) => a[0] - b[0]).slice(0, 3).some(([, p]) => crowd.call(id, p, to.x, to.z));
  }
  return {
    get now() { return now; }, bubble,
    // me: { x, z, speed }. free: you are on foot here with nothing else open. busy: a talk or a ride is on offer, so nobody else speaks
    step(dt, { me, hour, free, busy }) {
      if (!free) { done(); return; }
      quiet -= dt;
      for (const p of crowd.here(id)) {
        const d = Math.hypot(p.x - me.x, p.z - me.z);
        if (d > NEAR || p.need > 1) continue;
        p.mull = (p.mull ?? rnd() * 0.8) - dt;
        if (p.mull < 0) {
          const looks = p.looks ?? 0, sees = Math.abs(shortest(Math.atan2(me.x - p.x, me.z - p.z) - p.turn)) < 1.9;
          if (!sees || rnd() > (d < 2.6 ? 0.8 : 0.5) / (1 + looks)) { p.mull = 2 + rnd() * 4; continue; } // not everybody, and less each time
          p.heed = 2 + rnd() * 2.5; p.looks = looks + 1; p.mull = p.heed + 9 + rnd() * 14;
        }
        if (p.heed > 0 && !now && !busy && quiet < 0 && !p.spoke && d > 1.1) say(p, me, hour);
      }
      if (!met && !now && !busy && quiet < 0) first(me, hour);
      if (!now) return;
      now.left -= dt; stale -= dt;
      if (now.left < 0 || busy || Math.hypot(now.p.x - me.x, now.p.z - me.z) > now.far) done();
    },
    // Just before a frame, with the camera as it will be drawn
    draw(dt) {
      if (!now) return;
      if (stale <= 0) look();
      const s = spot(now.p);
      if (!s) { bubble.style.opacity = 0; lost += dt; if (lost > 0.7) done(); return; }
      lost = 0;
      bubble.style.opacity = 1;
      bubble.style.transform = `translate(${s[0].toFixed(1)}px, ${s[1].toFixed(1)}px)`;
      bubble.style.setProperty('--tail', `${s[2].toFixed(1)}px`);
    },
    rest() { done(); for (const p of crowd.list(id)) p.heed = 0; }, // nothing moves any more
  };
}
