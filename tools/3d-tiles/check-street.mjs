// Walks about on the street by Hawa Mahal in Chrome, at several hours, on a phone and a laptop, and checks every step:
// nobody is inside a wall or stuck, what people say stays on the screen, off the buttons, and nobody speaks twice. The pigeons and
// the litter are never in walls, vehicles, people or the camera, and the pigeons do fly up and settle again.
//
//   node tools/3d-tiles/check-street.mjs          3 minutes of street at each hour and size, about a minute in all
//   node tools/3d-tiles/check-street.mjs 10       as many minutes as you like
//
// Needs Node 22 and Google Chrome. The street runs as fast as it can be worked out, not in real time.
import { check, main, open, site, wait, walk } from './browser.mjs';

const minutes = +(process.argv[2] ?? 3);
const STREET = `
  const { nav, camera: cam } = jaipur, S = nav.street, { crowd } = jaipur.places, life = jaipur.places.lively(), road = jaipur.places.traffic(), N = life.notice, HOUR = hourNow;
  const out = { wrong: {}, walked: 0, flights: 0, landed: 0, stirred: 0, birds: 0, brushed: 0, onYou: 0, lines: [], looks: 0, near: 0, people: 0, buttons: 0 }, dt = 1 / 30, buttons = [...document.querySelectorAll('#map button, #map .panel, #mini, #hint, #pad, #stats, #map .credit, .talkmark')];
  let q = SEED; const rnd = () => { q = (q * 1664525 + 1013904223) >>> 0; return q / 4294967296; };
  let t = 0, clock = performance.now() + 1e6, last = null, turn = 0, left = 0, how = 'walk', put = 0, from = null; // from: where each person stood, to see who is stuck
  const air = new Map(), blown = new Map(), wrong = (what, more = '') => { out.wrong[what] ??= what + ' after ' + t.toFixed(0) + ' s ' + more; }, spoke = new Set(), hold = (k, on) => nav.hold(k, on);
  const here = () => crowd.here('hawa-mahal').filter((p) => p.need <= 1), was = new Map(here().map((p) => [p, S.walk.room(p.x, p.z)]));
  if (CALM) { // less motion is asked for while birds and leaves are in the air: they come down at once
    const go = (calm) => life.step(dt, dt, { me: nav.me, hour: HOUR, here: true, free: false, busy: false, calm }), up = () => [life.birds.list.filter((o) => o.state === 'fly').length, life.litter.list.filter((o) => o.up).length];
    go(false); for (const o of life.birds.list) o.alarm = 0.01; for (const o of life.litter.list) Object.assign(o, { up: true, y: o.y + 0.5, vx: 1 }); go(false); go(false);
    const [a, b] = up(); if (!a || !b) wrong('nothing was in the air to begin with', a + ' ' + b);
    go(true); const [c, d] = up(); if (c || d) wrong('left in the air when less motion is asked for', c + ' birds, ' + d + ' leaves');
  }
  { const [x, z] = S.world(100, 0), all = here(), near = all.filter((p) => Math.hypot(p.x - x, p.z - z) < 45); out.about = near.length; out.grouped = near.filter((p) => near.some((o) => o !== p && Math.hypot(o.x - p.x, o.z - p.z) < 1.3)).length; } // round Hawa Mahal
  while (t < SECONDS) {
    if (left <= 0) { // a new thing to do: walk somewhere, run, stand about, or go up to somebody
      const r = rnd(), me = nav.me;
      hold('ArrowUp', false); hold('Shift', false); how = r < 0.35 ? 'walk' : r < 0.45 ? 'run' : r < 0.65 ? 'stand' : 'meet'; left = 3 + rnd() * 6;
      let [x, z] = [me.x, me.z]; turn += (rnd() - 0.5) * 200;
      if (rnd() < 0.3 || S.walk.room(x, z) < 0.05) { const all = here(), p = all[Math.floor(rnd() * all.length)], n = S.walk.nearest(p.x + rnd() * 8 - 4, p.z + rnd() * 8 - 4); x = n.x; z = n.z; } // near somebody else
      const list = here().filter((p) => Math.hypot(p.x - x, p.z - z) < 20);
      if (how === 'meet' && list.length) { const p = list[Math.floor(rnd() * list.length)]; turn = Math.atan2(-(p.x - x), -(p.z - z)) * 180 / Math.PI; }
      nav.carry(x, z, turn, 94); put = t;
      if (how !== 'stand') hold('ArrowUp', true); if (how === 'run') hold('Shift', true);
    }
    left -= dt; t += dt; clock += dt * 1000;
    nav.frame(clock, dt); cam.updateMatrixWorld();
    const me = nav.me; Object.assign(crowd.me, { x: me.x, z: me.z, vx: me.vx, vz: me.vz, on: true, body: true });
    if (how === 'meet') for (const p of here()) if (Math.hypot(p.x - me.x, p.z - me.z) < 1.6) hold('ArrowUp', false);
    const busy = !document.querySelector('#talkto').hidden;
    road.drive(dt, me, cam.position); life.step(dt, dt, { me, hour: HOUR, here: true, free: true, busy, calm: CALM }); out.walked += me.speed * dt; crowd.move(dt, { camera: cam, y: me.y, sun: null }); life.draw(dt, true, 1);
    const near = here().filter((p) => Math.hypot(p.x - me.x, p.z - me.z) < 7);
    out.near += near.length; out.looks += near.filter((p) => p.heed > 0).length; out.people = Math.max(out.people, near.length);
    if (N.now && N.now !== last) { out.lines.push(N.bubble.textContent); if (spoke.has(N.now.p)) wrong('somebody speaks twice'); spoke.add(N.now.p); if (busy) wrong('a line while a button to talk is there'); }
    last = N.now;
    if (N.now && !N.bubble.hidden && N.bubble.style.opacity === '1') {
      const r = N.bubble.getBoundingClientRect(), o = jaipur.renderer.domElement.getBoundingClientRect();
      if (r.left < o.left || r.right > o.right || r.top < o.top || r.bottom > o.bottom) wrong('a bubble off the screen', JSON.stringify(r));
      if (!r.width) wrong('a bubble without a size');
      for (const e of buttons) { const b = e.getBoundingClientRect(); if (b.width && e.checkVisibility({ contentVisibilityAuto: true }) && r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top) wrong('a bubble over a button', e.id || e.className || e.textContent); out.buttons++; }
    }
    for (const p of here()) if (Math.hypot(p.x - me.x, p.z - me.z) < 60) {
      const room = S.walk.room(p.x, p.z);
      if (room < 0.02 && !(was.get(p) < 0.05)) wrong('somebody inside a wall', S.local(p.x, p.z).map((c) => c.toFixed(1)) + (p.lane ? ' stroller' : ' ' + p.pose));
      if ([[0, 0], [0.15, 0], [-0.15, 0], [0, 0.15], [0, -0.15]].every(([a, b]) => S.wall(p.x + a, p.y + 1.2, p.z + b)) && /* deeper than a sleeve */ !(was.get(p) < 0.05)) wrong('somebody in something solid', S.local(p.x, p.z).map((c) => c.toFixed(1)).join() + (p.lane ? ' stroller' : ' ' + p.pose) + ', at home at ' + (p.home ? S.local(...p.home).map((c) => c.toFixed(1)) : '') + (p.path ? ' walking' : ''));
    }
    if (!from || t - from.t > 20) { // who has somewhere to go gets there
      if (from) for (const [p, x, z] of from.list) if (p.path && p.path === from.path.get(p) && Math.hypot(p.x - me.x, p.z - me.z) < 60 && Math.hypot(p.x - from.x, p.z - from.z) < 60 && Math.hypot(p.x - x, p.z - z) < 0.5) wrong('somebody stuck', S.local(p.x, p.z).map((c) => c.toFixed(1)).join());
      from = { t, x: me.x, z: me.z, list: here().map((p) => [p, p.x, p.z]), path: new Map(here().map((p) => [p, p.path])) };
    }
    const { birds, litter } = life, cars = life.traffic(), inside = (x, y, z, by = 0) => y < 1.7 && cars.some(([a, b, dx, dz, l, w]) => { const ox = x - a, oz = z - b; return Math.abs(ox * dx + oz * dz) < l - by && Math.abs(oz * dx - ox * dz) < w - by; });
    for (const p of here()) if (inside(p.x, 0, p.z, 0.1)) wrong('somebody inside a vehicle', S.local(p.x, p.z).map((c) => c.toFixed(1)) + (p.lane ? ' stroller' : p.path ? ' walking' : ' standing'));
    out.birds = Math.max(out.birds, birds.list.filter((o) => o.state !== 'away').length);
    const folk = here().filter((p) => Math.hypot(p.x - me.x, p.z - me.z) < 62);
    for (const o of birds.list) {
      const flies = o.state === 'fly', flew = air.get(o); if (flies && !flew) out.flights++; if (flew && !flies) out.landed++; air.set(o, flies);
      if (o.state === 'away') continue;
      const up = o.y - S.floor(o.x, o.z), at = S.local(o.x, o.z).map((c) => c.toFixed(1)) + ' ' + o.state + ' ' + up.toFixed(2) + ' m up', close = (p) => Math.hypot(p.x - o.x, p.z - o.z);
      if (flies && up > 0.4 ? S.wall(o.x, o.y, o.z) : S.walk.room(o.x, o.z) < 0.04) wrong('a bird inside a wall', at);
      if (flies && up < 1.7 && S.walk.room(o.x, o.z) < 0.02) wrong('a bird through something parked', at);
      if (!flies && Math.abs(up) > 0.05) wrong('a bird off the ground', at);
      if (inside(o.x, up, o.z)) wrong('a bird inside a vehicle', at);
      if (up < 1.6 && folk.some((p) => close(p) < 0.16)) out.brushed += dt;
      if (up < 1.6 && close(me) < 0.2 && t - put > 0.6) out.onYou += dt; // not when you were just put down on them
      if (flies && o.shown && Math.hypot(o.shown[0] - cam.position.x, o.shown[1] - cam.position.y, o.shown[2] - cam.position.z) < 0.9) wrong('a bird in the camera', at);
    }
    for (const o of litter.list) { if (!o.on) continue; if (o.up) { if (t - (blown.get(o) ?? -9) > 1) out.stirred++; blown.set(o, t); } if (S.walk.room(o.x, o.z) < 0.02) wrong('litter inside a wall'); if (o.y - S.floor(o.x, o.z) > 1.2) wrong('litter up in the air'); }
  }
  hold('ArrowUp', false); hold('Shift', false); life.rest();
  if (!N.bubble.hidden) wrong('a bubble left behind');
  if (life.birds.list.some((o) => o.state === 'fly') || life.litter.list.some((o) => o.up)) wrong('something hangs in the air at rest');
  return out;`;

// Somebody says something now, if there is anybody. Then it has to go when something else opens
const SAY = `const { nav } = jaipur, S = nav.street, N = jaipur.places.lively().notice, list = jaipur.places.crowd.here('hawa-mahal').filter((p) => p.need <= 1);
  for (let k = 0; k < 40 && !N.now; k++) { const p = list[k * 7 % list.length], n = S.walk.nearest(p.x + Math.sin(p.turn) * 2.6, p.z + Math.cos(p.turn) * 2.6); nav.carry(n.x, n.z, Math.atan2(-(p.x - n.x), -(p.z - n.z)) * 180 / Math.PI, 94); for (let i = 0; i < 20 && !N.now; i++) await new Promise((r) => setTimeout(r, 100)); }
  return !!N.now && !N.bubble.hidden;`;
const SILENT = "jaipur.places.lively().notice.bubble.hidden";
// The lamps far down the roads at night: they come and go slowly, stay beyond where the real vehicles turn round, and rest with them
const FAR = `const { nav, camera: cam } = jaipur, S = nav.street, life = jaipur.places.lively(), { far } = life, wrong = {}, dt = 1 / 60, say = (what, more = '') => { wrong[what] ??= what + ' ' + more; };
  let most = 0, least = 1e9, both = [0, 0];
  for (const [u, v, a, b] of [[150, 2.5, 600, -4], [-60, 0, -600, 0], [0.5, 60, 6, 600], [-4, -60, -18, -500]]) {
    const n = S.nearest ? S.nearest(u, v) : { u, v }, [x, z] = S.world(n.u, n.v), [c, d] = S.world(a, b); nav.carry(x, z, Math.atan2(-(c - x), -(d - z)) * 180 / Math.PI, 91); nav.frame(performance.now(), dt); cam.updateMatrixWorld();
    let was = null;
    for (let k = 0; k < 60 * 90; k++) {
      far.step(dt); far.draw(1);
      const now = new Map(far.spots.map((s) => [s[6], s]));
      if (was) for (const car of new Set([...was.keys(), ...now.keys()])) { const p = was.get(car)?.[5] ?? 0, q = now.get(car)?.[5] ?? 0; if (Math.abs(p - q) > 0.12) say('a far lamp pops', p.toFixed(2) + ' to ' + q.toFixed(2)); }
      for (const s of far.spots) { const [e, f] = S.local(s[0], s[2]); if (e < 240 && e > -140 && Math.abs(f) < 146) say('a far lamp among the real vehicles', e.toFixed(0) + ',' + f.toFixed(0)); both[+(s[5] > 0)]++; }
      most = Math.max(most, far.spots.length); least = Math.min(least, far.spots.length); was = now;
    }
  }
  const still = JSON.stringify(far.spots.map((s) => s.slice(0, 6))); far.step(0); far.draw(1); if (JSON.stringify(far.spots.map((s) => s.slice(0, 6))) !== still) say('the far lamps move while the traffic stands');
  far.draw(0); if (far.spots.length) say('far lamps by day'); if (least < 20) say('hardly any far lamps', least); if (!both[0] || !both[1]) say('only head lamps or only tail lamps');
  return { wrong: Object.values(wrong), most, least };`;

async function around(b) {
  await b.size(1280, 740);
  await open(b, 'hawa-mahal', '17:35'); await b.until('jaipur.places.lively()', 'the street comes alive', 20); await walk(b);
  for (const [what, start, on, end] of [
    ['a talk', 'jaipur.places.meet()', "jaipur.places.talk()", "document.querySelector('#talk .leave, #talk .stop, #talk button')"], ['a ride', 'jaipur.places.goDrive()', "jaipur.places.drive()"], ['the postcard', "document.querySelector('#card3d').click()", "document.querySelector('#postcard:not([hidden]) canvas, #postcard:not([hidden]) img')"]]) {
    check(await b.run(SAY), `nobody says anything before ${what}`);
    await b.run(`${start}; return 1`); await b.until(on, what, 20); await wait(300);
    check(await b.run(`return ${SILENT}`), `a bubble stays during ${what}`);
    await wait(1500);
    check(await b.run(`return ${SILENT}`), `somebody speaks during ${what}`);
    for (let k = 0; k < 4 && await b.run("return document.querySelector('#map').classList.contains('playing')"); k++) { await b.key('Escape'); await wait(900); }
    await b.until("!document.querySelector('#map').classList.contains('playing') && jaipur.nav.foot", `leaving ${what}`, 8);
  }
  check(await b.run(SAY), 'nobody says anything before the traffic stops');
  await b.run("document.querySelector('#traffic').click()"); await wait(4000);
  check(await b.run(`return ${SILENT}`), 'a bubble stays when the traffic stops');
  const drawn = await b.run("const f = jaipur.renderer.info.render.frame; await new Promise((r) => setTimeout(r, 3000)); return jaipur.renderer.info.render.frame - f;");
  { const { wrong, most, least } = await b.run(FAR); check(!wrong.length, wrong.join('; ')); console.log(`lamps far down the roads: ${least} to ${most}`); }
  check(drawn === 0, `${drawn} frames drawn at rest with the traffic off`);
  site.switches = { street: 'off' };
  await open(b, 'hawa-mahal', '17:35'); await walk(b); await wait(2500);
  check(await b.run("return !jaipur.places.lively() && !document.querySelector('.remark') && !performance.getEntriesByType('resource').some((e) => /\\/street\\//.test(e.name)) && jaipur.places.crowd.list('hawa-mahal').every((p) => p.heed === undefined)"), 'with the switch off something of it is still there');
  site.switches = {};
}

await main(async (b) => {
  console.log('with a talk, a ride, a postcard, at rest and switched off');
  await around(b);
  for (const [w, h, mobile] of [[390, 844, true], [844, 390, true], [1280, 740, false]]) {
    await b.size(w, h, mobile);
    console.log(`\n${w}x${h}${mobile ? ', phone' : ''}\nhour   people near  looking at you  lines  you walked  birds  flights  litter stirred`);
    const about = {};
    for (const [k, time] of [...['07:00', '12:30', '17:35', '20:00'], ...(w === 1280 ? ['12:31'] : [])].entries()) {
      const calm = time === '12:31'; // once more, for somebody who asks for less motion: no bird flies up
      if (calm) console.log('with less motion');
      await open(b, 'hawa-mahal', time);
      if (!await b.until('jaipur.places.lively()', 'the street comes alive', 20)) return;
      await walk(b);
      const o = await b.run(STREET.replace('hourNow', String(+time.slice(0, 2) + time.slice(3) / 60)).replaceAll('CALM', String(calm)).replace('SEED', String(k * 77 + w)).replace('SECONDS', String(minutes * 60)));
      console.log(`${time}  ${`at most ${o.people}`.padEnd(13)}${`${o.near ? Math.round(o.looks / o.near * 100) : 0}% of the time`.padEnd(16)}${String(o.lines.length).padEnd(7)}${`${o.walked.toFixed(0)} m`.padEnd(12)}${String(o.birds).padEnd(7)}${String(o.flights).padEnd(9)}${String(o.stirred).padEnd(8)}${o.about} round Hawa Mahal, ${o.grouped} in company`);
      check(o.lines.every((l, i) => !o.lines.slice(Math.max(0, i - 8), i).includes(l)), `${w}x${h} at ${time}: a line is said again too soon`);
      about[time] = o.about;
      check(o.about < 20 || o.grouped > o.about * 0.5, `${w}x${h} at ${time}: only ${o.grouped} of ${o.about} people are in company`);
      const wrong = Object.values(o.wrong);
      check(!wrong.length, `${w}x${h} at ${time}: ${wrong.join('; ')}`);
      check(time === '07:00' || minutes < 3 || o.lines.length, `${w}x${h} at ${time}: nobody said anything`);
      check(o.lines.length <= minutes * 60 / 9 + 1, `${w}x${h} at ${time}: too many lines`);
      check(o.walked > minutes * 20, `${w}x${h} at ${time}: walked only ${o.walked.toFixed(0)} m`);
      check(calm ? o.birds > 6 && !o.flights : time === '20:00' ? !o.birds : o.birds > 6 && o.flights > minutes && o.landed > o.flights * 0.8, `${w}x${h} at ${time}: ${o.birds} birds, ${o.flights} flights, ${o.landed} landed`);
      check(calm ? !o.stirred : o.stirred > 0, `${w}x${h} at ${time}: the litter stirred ${o.stirred} times`);
      check(o.brushed < o.birds * 0.2 + 0.1 && o.onYou < 0.5, `${w}x${h} at ${time}: birds stand in people for ${o.brushed.toFixed(1)} s, in you for ${o.onYou.toFixed(1)} s`);
      check(!o.near || o.looks < o.near * 0.7, `${w}x${h} at ${time}: everybody stares`);
    }
    check(about['07:00'] < 15 && about['20:00'] > about['07:00'] * 4 && about['17:35'] > about['12:30'], `${w}x${h}: not quiet early and full in the evening: ${JSON.stringify(about)}`);
  }
});
