// Drives the auto by Hawa Mahal in Chrome, on the real street with the real crowd, badly, and checks every step:
// it touches no vehicle and no person, stays on the road, never gets stuck, and the camera is never inside anything.
// In manual it crashes: there it checks that nobody on foot is touched, that you are never held up for more than 3 seconds and that
// you can still get there.
// It also steers with a thumb and with the keys, as people do, and measures how much the auto and the view sway.
//
//   node tools/3d-tiles/check-drive.mjs          20 rides, about two minutes
//   node tools/3d-tiles/check-drive.mjs 60       as many as you like
//   node tools/3d-tiles/check-drive.mjs 20 manual    only the rides in manual, for while you work
//   FROM=14 TO=16 node tools/3d-tiles/check-drive.mjs 20 manual phone    two of them: 10 to 19 are those in manual
//   node tools/3d-tiles/check-drive.mjs 20 manual off   manual with data-crash="off", which touches nothing
//   node tools/3d-tiles/check-drive.mjs 20 sway      one part only: sway, phone, laptop or lines. They can run at the same time
//
// Needs Node 22 and Google Chrome. The rides run as fast as they can be worked out. drive-rides.mjs is the same without a browser.
import { site, check, wait, main, open, walk, BASE } from './browser.mjs';
import { swings } from './swings.mjs';
import { manualDrivers } from './drivers.mjs';

const rides = +(process.argv[2] ?? 20), asked = process.argv.slice(3), only = asked.includes('manual'), parts = asked.filter((a) => a !== 'manual' && a !== 'off'), does = (part) => !parts.length || parts.includes(part);
const from = +(process.env.FROM ?? (only ? rides / 2 : 0)), to = +(process.env.TO ?? rides);
if (asked.includes('off')) site.switches.crash = 'off';
const DRIVE = `
  const { gapOf } = await import('${BASE}drive/ride.js'), D = jaipur.places.drive(), S = jaipur.nav.street, { crowd } = jaipur.places, cam = jaipur.camera;
  const MANUAL = MANUALLY && (${manualDrivers})(D.route), mind = {};
  const DRIVERS = MANUAL || {
    'hands off': () => [], 'hard left': () => ['a'], 'hard right': () => ['d'], 'hard left, fast': () => ['a', 'w'], 'hard right, fast': () => ['d', 'w'],
    zigzag: (t) => [Math.sin(t * 2.2) > 0 ? 'a' : 'd', 'w'], 'always braking': (t) => (t % 3 < 1.5 ? ['s'] : []), 'keeps stopping': (t) => [t % 4 < 2 ? 'a' : 'd', ...(t % 9 > 6.5 ? ['s'] : [])],
    jittery: () => [['a', 'd', 'w', 's', 'q'][Math.floor(Math.random() * 5)]], 'left, then right': (t) => [t % 16 < 8 ? 'a' : 'd'],
  };
  const send = (type, key) => dispatchEvent(new KeyboardEvent(type, { key, bubbles: true, cancelable: true }));
  let down = [];
  const keys = (now) => { for (const k of down) if (!now.includes(k)) send('keyup', k); for (const k of now) if (!down.includes(k)) send('keydown', k); down = now; };
  const name = Object.keys(DRIVERS)[NUMBER % Object.keys(DRIVERS).length], dt = [1 / 60, 1 / 30, 0.045][NUMBER % 3], rnd = Math.random, stops = (h) => (MANUAL ? h.brake || h.halt || !h.gas : h.includes('s')), out = { name, wrong: {}, near: 9, person: 9, still: 0, cars: 0, held: 0 }, WILD = !!MANUAL && document.documentElement.dataset.crash !== 'off';
  if (D.ride.stage === 'done') D.begin();
  D.choose(!!MANUAL);
  let t = 0, stopped = 0, mark = [0, 0], held = [0, 0, 0], busy = 0; // busy: until when something on the street (events/) may hold everybody up
  const wrong = (what, more = '') => { out.wrong[what] ??= what + ' at ' + D.ride.me.s.toFixed(0) + ' m after ' + t.toFixed(0) + ' s ' + more; };
  let owed = 0;
  const pressed = (h) => { // the wheel by tapping keys, as it is on a keyboard
    if (D.manual !== (h.manual !== false)) D.choose(h.manual !== false);
    owed = Math.max(-1.5, Math.min(1.5, owed + h.steer)); const way = Math.abs(owed) > 0.5 ? Math.sign(owed) : 0; owed -= way;
    return [...(way ? [way < 0 ? 'a' : 'd'] : []), ...(h.gas ? ['w'] : []), ...(h.brake ? ['s'] : []), ...(h.halt ? [' '] : [])];
  };
  while (D.ride.stage !== 'done' && t < 700) {
    const { ride } = D, hand = DRIVERS[name](t, rnd, ride, mind); keys(MANUAL ? pressed(hand) : hand);
    D.frame(dt); crowd.move(dt, { camera: cam, y: 0, sun: null }); t += dt;
    const { me } = ride, box = ride.box(me), [x, z] = S.world(me.u, me.v), moving = Math.abs(me.speed) > 0.05;
    for (const o of ride.cars) if (Math.abs(o.u - me.u) + Math.abs(o.v - me.v) < 9) { const g = gapOf(box, ride.box(o)); out.near = Math.min(out.near, g); if (g < 0 && !WILD) wrong('touches a ' + o.kind); }
    for (const p of crowd.within(x, z, 5)) { if (p === D.person) continue; const [u, v] = S.local(p.x, p.z), g = gapOf(box, [u, v, me.h, 0.2, 0.2]); if (moving) out.person = Math.min(out.person, g); if (g < 0) wrong('touches somebody', p.pose + (p.lane ? ' strolling' : '')); }
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 1], [0, -1]]) { const L = WILD ? 1.27 : 1.32, W = WILD ? 0.65 : 0.7, [cx, cz] = S.world(me.u + Math.cos(me.h) * L * a - Math.sin(me.h) * W * b, me.v + Math.sin(me.h) * L * a + Math.cos(me.h) * W * b); /* in manual it may touch: 5 cm */ if ((WILD && D.ground ? D.ground.room(...S.local(cx, cz)) : S.walk.room(cx, cz)) < (WILD ? 0.005 : 0.02)) wrong('runs into something'); if (S.floor(cx, cz) > 0.12 && !WILD) wrong('is up on a kerb'); }
    const c = cam.position; if (S.wall(c.x, c.y, c.z)) wrong('camera inside something');
    for (const o of ride.cars) { const [u, v] = S.local(c.x, c.z); if (c.y < 2.1 && Math.hypot(o.u - u, o.v - v) < 1) wrong('camera inside a vehicle'); }
    if (D.company.events?.active.some((e) => { const on = D.route.ahead(me.s, e.s); return on > -8 && on < 50; })) busy = t + 4;
    stopped = t > busy && Math.abs(me.speed) < 0.3 && !stops(hand) && /pickup|ride/.test(ride.stage) ? stopped + dt : 0;
    if (stopped > out.still) { out.still = stopped; if (stopped > 6) out.stuck = JSON.stringify({ s: me.s, d: me.d, off: me.off, cars: ride.cars.map((o) => [o.kind, D.route.ahead(me.s, o.s), o.d, o.speed].map((q) => (q.toFixed ? +q.toFixed(2) : q))).filter((o) => Math.abs(o[1]) < 9), people: crowd.within(x, z, 9).map((p) => { const q = D.route.find(...S.local(p.x, p.z), me.s, 20); return [+D.route.ahead(me.s, q.s).toFixed(1), +q.d.toFixed(1), p.pose, !!p.lane, !!p.fixed]; }) }); }
    if (!(hand.gas || hand.brake) || D.manual !== !!MANUAL || !/pickup|ride/.test(ride.stage) || Math.hypot(me.u - held[0], me.v - held[1]) > 0.5) held = [me.u, me.v, 0]; else out.held = Math.max(out.held, held[2] += t < busy ? dt / 4 : dt); // a cow takes its time
    if (WILD && out.held > 3.2) wrong('held up for more than 3 seconds');
    if (stops(hand) || !/pickup|ride/.test(ride.stage) || Math.abs(D.route.ahead(mark[0], me.s)) > 2) mark = [me.s, t];
    if (t - mark[1] > (t < busy ? 40 : WILD ? 20 : 8)) wrong('gets no further');
    out.cars = ride.cars.length;
  }
  keys([]);
  if (D.ride.stage !== 'done') wrong('does not get there');
  out.time = D.ride.time; out.all = t; if (WILD) { const { crashes, bumps, near, broken } = D.ride.score; out.score = [crashes, bumps, near, Object.values(broken).reduce((a, b) => a + b, 0)].join(', '); }
  return out;`;

// The same three ways to steer with a thumb and with the keys. Real events, 60 steps a second
const SWAY = `
  const swings = ${swings}, D = jaipur.places.drive(), { crowd } = jaipur.places, cam = jaipur.camera, box = document.querySelector('#drive'), DEG = 180 / Math.PI, dt = 1 / 60, FULL = THUMB ? 62 : 0, out = {};
  const WAYS = { tapped: (t) => (t % 1.6 < 0.35 ? (Math.floor(t / 1.6) % 2 ? -1 : 1) : 0), 'held 1.5 s': (t) => (t % 5 < 1.5 ? (Math.floor(t / 5) % 2 ? -1 : 1) : 0), 'hands off': () => 0, ...(FULL && { dragged: (t) => Math.sin(t * 1.3) * 0.7 }) };
  const point = (type, x) => (type === 'pointerdown' ? box : window).dispatchEvent(new PointerEvent(type, { pointerId: 7, clientX: x, clientY: 300, bubbles: true, cancelable: true })), send = (type, key) => dispatchEvent(new KeyboardEvent(type, { key, bubbles: true, cancelable: true }));
  let down = false, last = 0;
  const steer = (to, name) => {
    if (THUMB) { const on = to !== 0 || name === 'dragged'; if (on && !down) point('pointerdown', 180); if (on) point('pointermove', 180 + to * FULL); if (!on && down) point('pointerup', 180); down = on; return; }
    if (to === last) return; if (last) send('keyup', last < 0 ? 'a' : 'd'); if (to) send('keydown', to < 0 ? 'a' : 'd'); last = to;
  };
  for (const [name, f] of Object.entries(WAYS)) {
    D.choose(false); D.begin(); down = false; let t = 0, lean = 0, tilt = 0; const body = [];
    while (D.ride.stage !== 'done' && t < 200) {
      steer(f(t), name); D.frame(dt); crowd.move(dt, { camera: cam, y: 0, sun: null }); t += dt;
      tilt = Math.max(tilt, Math.abs(cam.matrixWorld.elements[1])); // how far the horizon is from level
      if (D.ride.stage === 'ride') { body.push(D.sway.roll * DEG); lean = Math.max(lean, Math.abs(D.sway.roll) * DEG); }
    }
    steer(0, ''); out[name] = { lean, often: swings(body, 0.5) / body.length * 600, tilt: tilt * DEG, done: D.ride.stage === 'done' };
  }
  D.begin(); return out;`;

// Does the street get its lines? Three rides from the start, and three in which you never stop for the passenger. Then: does it end where you stop, short of the box?
const LINES = `
  const D = jaipur.places.drive(), { crowd } = jaipur.places, cam = jaipur.camera, C = D.company, was = C.react, dt = 1 / 60, M = (${manualDrivers})(D.route), out = [];
  const send = (type, key) => dispatchEvent(new KeyboardEvent(type, { key, bubbles: true, cancelable: true }));
  let down = [], owed = 0; const keys = (now) => { for (const k of down) if (!now.includes(k)) send('keyup', k); for (const k of now) if (!down.includes(k)) send('keydown', k); down = now; };
  const go = (h) => { owed = Math.max(-1.5, Math.min(1.5, owed + h.steer)); const way = Math.abs(owed) > 0.5 ? Math.sign(owed) : 0; owed -= way; keys([...(way ? [way < 0 ? 'a' : 'd'] : []), ...(h.gas ? ['w'] : []), ...(h.brake ? ['s'] : []), ...(h.halt ? [' '] : [])]); D.frame(dt); crowd.move(dt, { camera: cam, y: 0, sun: null }); };
  for (let n = 0; n < 6; n++) {
    const alone = n > 2, mind = {}, near = {}, said = {}; let t = 0, first = 0, bumps = 0; const order = [];
    C.react = (m, f) => { const l = was(m, f); if (l.length && !f?.quiet) { first ||= t; order.push(m); if (m === 'bump') bumps++; const kind = m.split('-')[0]; said[kind] = (said[kind] ?? 0) + 1; } return l; };
    D.choose(!alone); D.begin(); D.choose(true); const start = D.ride.stage;
    while (D.ride.stage === start && t < (alone ? 60 : 200) && !(start === 'ride' && D.ride.rest < 18)) {
      go(M[alone ? 'gas, no steering' : 'sensible'](t, Math.random, D.ride, mind)); t += dt;
      for (const e of D.company.events?.active ?? []) if (Math.abs(D.route.ahead(D.ride.me.s, e.s)) < 20) near[e.kind] = (near[e.kind] ?? 0) + dt;
    }
    let stop = 0; if (!alone) while (D.ride.stage === 'ride' && stop < 10) { go({ steer: 0, halt: true }); stop += dt; }
    keys([]); out.push({ start, end: D.ride.stage, t, first, stop, order, near: Object.keys(near).filter((k) => near[k] > 6), said, bumps, hit: D.ride.score.bumps });
  }
  C.react = was; D.choose(true); D.begin(); return out;`;

// The switch, two thumbs at once, and what it does when nobody does anything
const point = (type, id, x, y) => `document.elementFromPoint(${x}, ${y}).dispatchEvent(new PointerEvent('${type}', { pointerId: ${id}, clientX: ${x}, clientY: ${y}, bubbles: true, cancelable: true }));`;
const middle = (sel) => `(() => { const r = document.querySelector('${sel}').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`;
async function hands(b, w, h) {
  const at = `${w}x${h}, manual: `, me = () => b.run('const { me } = jaipur.places.drive().ride; return { v: me.speed, h: me.h, d: me.d, steer: me.steer }'), pressed = () => b.run("return [...document.querySelectorAll('#drive .choice button')].map((e) => e.getAttribute('aria-pressed')).join()");
  check(await pressed() === (asked.includes('off') ? 'true,false' : 'false,true'), `${at}a ride does not begin in ${asked.includes('off') ? 'automatic' : 'manual'}`);
  await b.run("document.querySelectorAll('#drive .choice button')[0].click()"); check(await pressed() === 'true,false', `${at}the switch does not go to automatic`);
  { const l = "document.querySelector('#drive .loud')"; await b.run(`${l}.click()`); check(await b.run(`return ${l}.getAttribute('aria-pressed') === 'false' && !jaipur.places.drive().company.loud`), `${at}the sound button does not switch it off`); await b.run(`${l}.click()`); check(await b.run(`return ${l}.getAttribute('aria-pressed') === 'true' && jaipur.places.drive().company.loud`), `${at}the sound button does not switch it on`); }
  check(await b.run("return document.querySelector('#drive .note').hidden") === asked.includes('off'), `${at}the note about the jokes`);
  await b.run("document.querySelectorAll('#drive .choice button')[1].click()");
  check(await pressed() === 'false,true' && await b.run("return !document.querySelector('#drive .gas').hidden && document.activeElement.className === 'brake' && /Gas|gas/.test(document.querySelector('.how').textContent)"), `${at}the switch does not switch`);
  await b.until('Math.abs(jaipur.places.drive().ride.me.speed) < 0.01', `${at}it does not stand still without gas`, 12);
  const gas = await b.run(`return ${middle('#drive .gas')}`), brake = await b.run(`return ${middle('#drive .brake')}`), x = Math.round(w * 0.6), y = Math.round(h * 0.55);
  await b.run(point('pointerdown', 1, ...gas) + point('pointerdown', 2, x, y) + point('pointermove', 2, x + 120, y)); await b.until('jaipur.places.drive().ride.me.speed > 1 && jaipur.places.drive().ride.me.steer > 0.4 && Math.abs(jaipur.places.drive().ride.me.off) > 0.02', `${at}gas under one thumb and the wheel under the other`, 5);
  await b.run(point('pointermove', 1, ...brake)); await wait(1200); // slides to the brake
  check((await me()).v < 0.1, `${at}the thumb slid from Gas to Brake and it still goes`);
  await b.until('jaipur.places.drive().ride.me.speed < -0.5', `${at}Brake held while it stands does not go back`, 4); // not at one moment: it may just have backed into the kerb
  await b.run(point('pointerup', 1, ...brake) + point('pointerup', 2, x, y)); await wait(900);
  check(Math.abs((await me()).v) < 0.05, `${at}it goes on after both thumbs are up`);
  // Space brakes and does not go back
  await b.run("const s = (t, key) => document.activeElement.dispatchEvent(new KeyboardEvent(t, { key, bubbles: true, cancelable: true })); s('keydown', 'w'); await new Promise((r) => setTimeout(r, 900)); s('keyup', 'w'); s('keydown', ' '); window.release = () => s('keyup', ' ');"); await wait(1800);
  check(Math.abs((await me()).v) < 0.01, `${at}Space held: it should stand, it does ${(await me()).v.toFixed(2)} m/s`); await b.run('release()');
}
async function rest(b) { // needs about two minutes
  await b.run('jaipur.places.drive().begin(); jaipur.places.drive().choose(true)');
  const drawn = (ms) => b.run(`const F = () => jaipur.renderer.info.render.frame, a = F(); await new Promise((r) => setTimeout(r, ${ms})); return F() - a`);
  await wait(100000); let still = false; for (let k = 0; k < 20 && !still; k++) still = await drawn(2000) === 0;
  check(still, 'manual: left alone it still draws after 140 s');
  await b.run("dispatchEvent(new KeyboardEvent('keydown', { key: 'w', bubbles: true, cancelable: true }))");
  check(await drawn(1000) > 20 && await b.run('return jaipur.places.drive().ride.me.speed > 0.5'), 'manual: it does not wake up for a key');
  await b.run("dispatchEvent(new KeyboardEvent('keyup', { key: 'w', bubbles: true, cancelable: true }))");
}

await main(async (b) => {
  console.log(`\nsteering                         most lean  swings in 10 s  horizon off level`);
  for (const [w, h, mobile] of only || !does('sway') ? [] : [[390, 844, true], [844, 390, true], [1280, 740, false]]) {
    await b.size(w, h, mobile);
    await open(b, 'hawa-mahal'); await walk(b); await b.run('jaipur.places.goDrive()');
    if (!await b.until('jaipur.places.drive()', 'the auto', 20)) return;
    for (const [name, o] of Object.entries(await b.run(SWAY.replaceAll('THUMB', String(mobile))))) {
      const what = `${w}x${h}, ${mobile ? 'thumb' : 'keys'} ${name}`;
      console.log(`${what.padEnd(33)}${o.lean.toFixed(1).padEnd(11)}${o.often.toFixed(1).padEnd(16)}${o.tilt.toFixed(2)}`);
      check(o.done, `${what}: does not get there`);
      check(o.lean <= 3 && o.often <= (name === 'hands off' ? 4 : 8) && o.tilt < 0.1, `${what}: it sways: leans ${o.lean.toFixed(1)} degrees, ${o.often.toFixed(1)} swings in 10 s, horizon ${o.tilt.toFixed(2)} degrees`);
    }
  }
  if (!only && !asked.includes('off') && does('lines')) {
    await b.size(390, 844, true); await open(b, 'hawa-mahal'); await walk(b); await b.run('jaipur.places.goDrive()');
    if (!await b.until('jaipur.places.drive()', 'the auto', 20)) return;
    console.log('\nride       first line  the street, and how many lines');
    for (const o of await b.run(LINES)) {
      const what = o.start === 'pickup' ? 'nobody in it' : 'aboard', all = Object.entries(o.said).map(([k, v]) => `${k} ${v}`).join(', ');
      console.log(`${what.padEnd(14)}${`${o.first.toFixed(0)} s`.padEnd(8)}${all}`);
      check(o.first > 0 && o.first < 12, `${what}: the first line comes after ${o.first.toFixed(0)} s`);
      for (const k of o.near) check(o.said[k], `${what}: nobody says anything about the ${k}. ${all}`);
      check(o.bumps <= 1 + o.t / 14, `${what}: ${o.bumps} lines about bumps`);
      if (o.start === 'ride') { const wish = o.order.indexOf('wish'), settled = o.order.findIndex((m) => /^(good|bad|won|lost)$/.test(m)); check(wish >= 0 && wish < 2 && (settled < 0 || wish < settled), `aboard: the wish is not said first: ${o.order.slice(0, 5).join(', ')}`); }
      if (o.start === 'ride') check(o.end !== 'ride', `stopped 18 m before Hawa Mahal: ${o.stop.toFixed(0)} s and the ride does not end`);
    }
  }
  for (const [w, h, mobile, time] of [[390, 844, true, '17:00'], [1280, 740, false, '20:00']]) {
    if (!does(mobile ? 'phone' : 'laptop')) continue;
    await b.size(w, h, mobile);
    await open(b, 'hawa-mahal');
    await b.run(`jaipur.setTime('${time === '20:00' ? 'night' : 'midday'}')`);
    await walk(b);
    await b.run('jaipur.places.goDrive()');
    if (!await b.until('jaipur.places.drive()', 'the auto', 20)) return;
    console.log(`\n${w}x${h}${mobile ? ', phone' : ''}, ${time === '20:00' ? 'night' : 'midday'}\n${'driver'.padEnd(19)}ride   nearest vehicle  nearest person  longest stop  crashes, bumps, near misses, knocked over`);
    if (only || mobile) await hands(b, w, h);
    for (let n = from; n < to; n++) { // first in automatic, then as many in manual
      const k = n % (rides / 2), o = await b.run(DRIVE.replaceAll('NUMBER', String(k)).replaceAll('MANUALLY', String(n >= rides / 2)));
      console.log(`${o.name.padEnd(19)}${`${o.time.toFixed(0)} s`.padEnd(7)}${`${o.near.toFixed(2)} m`.padEnd(17)}${`${o.person.toFixed(2)} m`.padEnd(16)}${`${o.still.toFixed(1)} s`.padEnd(14)}${o.score ?? ''}`);
      const wrong = Object.values(o.wrong);
      check(!wrong.length, `${o.name}: ${wrong.join('; ')}`);
      check(o.still < (n >= rides / 2 ? 12 : 6), `${o.name}: stuck for ${o.still.toFixed(0)} s ${o.stuck ?? ''}`);
      await wait(50);
    }
    if (mobile) { check(await b.run("const D = jaipur.places.drive(); D.choose(true); document.querySelector('.drivecard .main').click(); return D.manual && document.querySelectorAll('#drive .choice button')[1].getAttribute('aria-pressed') === 'true'"), 'Drive again does not keep manual'); await rest(b); }
    await b.run("document.querySelector('#drive').hidden || dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }))");
    await b.until("document.querySelector('#drive').hidden && jaipur.nav.foot", 'on foot again', 5);
  }
});
