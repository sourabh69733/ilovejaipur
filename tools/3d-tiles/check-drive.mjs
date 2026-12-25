// Drives the auto by Hawa Mahal in Chrome, on the real street with the real crowd, badly, and checks every step:
// it touches no vehicle and no person, stays on the road, never gets stuck, and the camera is never inside anything.
//
//   node tools/3d-tiles/check-drive.mjs          20 rides, about two minutes
//   node tools/3d-tiles/check-drive.mjs 60       as many as you like
//
// Needs Node 22 and Google Chrome. The rides run as fast as they can be worked out. drive-rides.mjs is the same without a browser.
import { check, wait, main, open, walk, BASE } from './browser.mjs';

const rides = +(process.argv[2] ?? 20);
const DRIVE = `
  const { gapOf } = await import('${BASE}drive/ride.js'), D = jaipur.places.drive(), S = jaipur.nav.street, { crowd } = jaipur.places, cam = jaipur.camera;
  const DRIVERS = {
    'hands off': () => [], 'hard left': () => ['a'], 'hard right': () => ['d'], 'hard left, fast': () => ['a', 'w'], 'hard right, fast': () => ['d', 'w'],
    zigzag: (t) => [Math.sin(t * 2.2) > 0 ? 'a' : 'd', 'w'], 'always braking': (t) => (t % 3 < 1.5 ? ['s'] : []), 'keeps stopping': (t) => [t % 4 < 2 ? 'a' : 'd', ...(t % 9 > 6.5 ? ['s'] : [])],
    jittery: () => [['a', 'd', 'w', 's', 'q'][Math.floor(Math.random() * 5)]], 'left, then right': (t) => [t % 16 < 8 ? 'a' : 'd'],
  };
  const send = (type, key) => dispatchEvent(new KeyboardEvent(type, { key, bubbles: true, cancelable: true }));
  let down = [];
  const keys = (now) => { for (const k of down) if (!now.includes(k)) send('keyup', k); for (const k of now) if (!down.includes(k)) send('keydown', k); down = now; };
  const name = Object.keys(DRIVERS)[NUMBER % Object.keys(DRIVERS).length], dt = [1 / 60, 1 / 30, 0.045][NUMBER % 3], out = { name, wrong: {}, near: 9, person: 9, still: 0, cars: 0 };
  if (D.ride.stage === 'done') D.begin();
  let t = 0, stopped = 0, mark = [0, 0];
  const wrong = (what, more = '') => { out.wrong[what] ??= what + ' at ' + D.ride.me.s.toFixed(0) + ' m after ' + t.toFixed(0) + ' s ' + more; };
  while (D.ride.stage !== 'done' && t < 700) {
    const { ride } = D, hand = DRIVERS[name](t); keys(hand);
    D.frame(dt); crowd.move(dt, { camera: cam, y: 0, sun: null }); t += dt;
    const { me } = ride, box = ride.box(me), [x, z] = S.world(me.u, me.v), moving = me.speed > 0.05;
    for (const o of ride.cars) if (Math.abs(o.u - me.u) + Math.abs(o.v - me.v) < 9) { const g = gapOf(box, ride.box(o)); out.near = Math.min(out.near, g); if (g < 0) wrong('touches a ' + o.kind); }
    for (const p of crowd.within(x, z, 5)) { if (p === D.person) continue; const [u, v] = S.local(p.x, p.z), g = gapOf(box, [u, v, me.h, 0.2, 0.2]); if (moving) out.person = Math.min(out.person, g); if (g < 0) wrong('touches somebody', p.pose + (p.lane ? ' strolling' : '')); }
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 1], [0, -1]]) { const [cx, cz] = S.world(me.u + Math.cos(me.h) * 1.32 * a - Math.sin(me.h) * 0.7 * b, me.v + Math.sin(me.h) * 1.32 * a + Math.cos(me.h) * 0.7 * b); if (S.walk.room(cx, cz) < 0.02) wrong('runs into something'); if (S.floor(cx, cz) > 0.12) wrong('is up on a kerb'); }
    const c = cam.position; if (S.wall(c.x, c.y, c.z)) wrong('camera inside something');
    for (const o of ride.cars) { const [u, v] = S.local(c.x, c.z); if (c.y < 2.1 && Math.hypot(o.u - u, o.v - v) < 1) wrong('camera inside a vehicle'); }
    stopped = me.speed < 0.3 && !hand.includes('s') && /pickup|ride/.test(ride.stage) ? stopped + dt : 0;
    if (stopped > out.still) { out.still = stopped; if (stopped > 6) out.stuck = JSON.stringify({ s: me.s, d: me.d, off: me.off, cars: ride.cars.map((o) => [o.kind, D.route.ahead(me.s, o.s), o.d, o.speed].map((q) => (q.toFixed ? +q.toFixed(2) : q))).filter((o) => Math.abs(o[1]) < 9), people: crowd.within(x, z, 9).map((p) => { const q = D.route.find(...S.local(p.x, p.z), me.s, 20); return [+D.route.ahead(me.s, q.s).toFixed(1), +q.d.toFixed(1), p.pose, !!p.lane, !!p.fixed]; }) }); }
    if (hand.includes('s') || !/pickup|ride/.test(ride.stage) || Math.abs(D.route.ahead(mark[0], me.s)) > 2) mark = [me.s, t];
    if (t - mark[1] > 8) wrong('gets no further');
    out.cars = ride.cars.length;
  }
  keys([]);
  if (D.ride.stage !== 'done') wrong('does not get there');
  out.time = D.ride.time; out.all = t;
  return out;`;

await main(async (b) => {
  for (const [w, h, mobile, time] of [[390, 844, true, '17:00'], [1280, 740, false, '20:00']]) {
    await b.size(w, h, mobile);
    await open(b, 'hawa-mahal');
    await b.run(`jaipur.setTime('${time === '20:00' ? 'night' : 'midday'}')`);
    await walk(b);
    await b.run('jaipur.places.goDrive()');
    if (!await b.until('jaipur.places.drive()', 'the auto', 20)) return;
    console.log(`\n${w}x${h}${mobile ? ', phone' : ''}, ${time === '20:00' ? 'night' : 'midday'}\n${'driver'.padEnd(19)}ride   nearest vehicle  nearest person  longest stop`);
    for (let k = 0; k < rides / 2; k++) {
      const o = await b.run(DRIVE.replaceAll('NUMBER', String(k)));
      console.log(`${o.name.padEnd(19)}${`${o.time.toFixed(0)} s`.padEnd(7)}${`${o.near.toFixed(2)} m`.padEnd(17)}${`${o.person.toFixed(2)} m`.padEnd(16)}${o.still.toFixed(1)} s`);
      const wrong = Object.values(o.wrong);
      check(!wrong.length, `${o.name}: ${wrong.join('; ')}`);
      check(o.still < 6, `${o.name}: stuck for ${o.still.toFixed(0)} s ${o.stuck ?? ''}`);
      await wait(50);
    }
    await b.run("document.querySelector('#drive').hidden || dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }))");
    await b.until("document.querySelector('#drive').hidden && jaipur.nav.foot", 'on foot again', 5);
  }
});
