// Checks the small map of the ride (jaipur-3d-map/minimap/): that the roads, you and the goal are where they really are, that it covers no
// button and not the road ahead, that a tap and a drag do what they should, what it costs, and that it rests.
//   node tools/3d-tiles/check-minimap.mjs            all of it, about a minute
//   node tools/3d-tiles/check-minimap.mjs sums       one part only: sums (no browser), page (the test page), cost, or ride (in the real 3D ride)
// Needs Node 22 and Google Chrome. In the real ride it looks at the ride's own map, and joins one in this browser if drive/ has none.
import { check, wait, main, open, walk, BASE } from './browser.mjs';
import { createRoute } from '../../jaipur-3d-map/drive/route.js';
import { createWay, onMap, kept, NORTH } from '../../jaipur-3d-map/minimap/way.js';

const asked = process.argv.slice(2), does = (part) => !asked.length || asked.includes(part), route = createRoute();
const say = (...a) => console.log('  ', ...a);

/* ---------- the sums ---------- */
function sums() {
  const way = createWay(route); let worst = 0;
  for (const aside of [0, -3, 3, -7]) { way.forget(); for (let s = 0; s < route.length * 2; s += 1.7) { const [u, v] = route.at(s, aside), off = Math.abs(route.ahead(s, way.along(u, v))); if (Math.abs(route.bend(s)) < 0.02) worst = Math.max(worst, off); } }
  check(worst < 4, `where you are on the way is ${worst.toFixed(1)} m off`);
  check(Math.abs(way.left(10, 40) - 30) < 1e-6 && Math.abs(way.left(40, 30) + 10) < 1e-6 && way.left(100, 40) > 500, 'the metres to go are wrong');
  check(Math.abs(way.left(route.length - 5, 10) - 15) < 1e-6, 'the metres to go are wrong where the way round begins again');
  const me = { u: 5, v: 7 };
  for (const h of [0, 1, 2.5, -2]) {
    const ahead = onMap(5 + Math.cos(h) * 9, 7 + Math.sin(h) * 9, me, h, 2), right = onMap(5 - Math.sin(h) * 9, 7 + Math.cos(h) * 9, me, h, 2);
    check(Math.hypot(ahead[0], ahead[1] + 18) < 1e-6 && Math.hypot(right[0] - 18, right[1]) < 1e-6, 'ahead is not up, or right is not right');
  }
  const north = onMap(5 + 0.969 * 9, 7 - 0.246 * 9, me, NORTH, 1); check(Math.abs(north[0]) < 0.01 && north[1] < 0, 'north is not up');
  const box = [-50, -40, 50, 20];
  for (let a = 0; a < 6.28; a += 0.1) { const [x, y, off] = kept(Math.cos(a) * 300, Math.sin(a) * 300, box); check(off && x >= -50.01 && x <= 50.01 && y >= -40.01 && y <= 20.01 && Math.abs(Math.atan2(y, x) - Math.atan2(Math.sin(a), Math.cos(a))) < 1e-6, 'a sign at the edge points the wrong way'); }
  check(!kept(10, 10, box)[2], 'a place on the map is put at its edge');
  say(`the sums are right, you are found on the way within ${worst.toFixed(1)} m`);
}

/* ---------- the test page ---------- */
const SIZES = [...[320, 344, 360, 390, 412, 430, 480, 540, 600, 620].flatMap((w) => [[w, 800], [w, 640]]), ...[568, 640, 667, 740, 812, 844, 915, 932].map((w) => [w, 375]), [844, 390], [844, 340], [640, 740], [700, 740], [768, 1024], [820, 1180], [960, 740], [961, 740], [1024, 768], [1100, 740], [1200, 740], [1201, 740], [1280, 740], [1440, 900], [1920, 1080]];
const LAID = `const { map } = test, all = ['.stop', '.choice', '.fare', '.how', '.brake', '.gas', '.credit'].map((s) => [s, document.querySelector(s).getBoundingClientRect()]), out = [], r = map.el.getBoundingClientRect(), W = innerWidth, H = innerHeight;
  if (r.left < 0 || r.top < 0 || r.right > W || r.bottom > H) out.push('is partly off the screen'); if (r.width < 90 || r.height < 90) out.push('is too small');
  for (const [s, q] of all) if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 0.5 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 0.5) out.push('covers ' + s);
  if (r.left < W * 0.6 && r.bottom > H * 0.4) out.push('covers the road ahead');
  const s = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!map.el.contains(s)) out.push('cannot be tapped'); return out;`;
async function page(b) {
  await b.size(390, 844, true); await b.go(`${BASE}minimap/?paused`); await b.until('window.test', 'the test page', 20);
  await b.run("window.broken = []; document.addEventListener('securitypolicyviolation', (e) => broken.push(e.violatedDirective + ' ' + e.blockedURI))");
  // The ground against places known from elsewhere: the way round, the pool, Hawa Mahal's front in street.json, the houses beside the road
  const ground = await b.run(`const { paintGround, readGround, BOX } = await import('./ground.js'), { route, meshes } = test, C = { land: '#000000', roofs: '#0000ff', far: '#00ff00', paved: '#ffff00', roads: '#ff0000', hawa: '#ff00ff', water: '#00ffff' }, { canvas } = paintGround(readGround(meshes), route, C), g = canvas.getContext('2d'), all = g.getImageData(0, 0, canvas.width, canvas.height), k = canvas.width / (BOX.v1 - BOX.v0);
    const at = (u, v) => { const o = (Math.floor((BOX.u1 - u) * k) * all.width + Math.floor((v - BOX.v0) * k)) * 4, hex = '#' + [...all.data.slice(o, o + 3)].map((c) => (c > 127 ? 'ff' : '00')).join(''); return Object.keys(C).find((n) => C[n] === hex); };
    const { hawa } = await (await fetch('../real/street.json')).json(), count = {}; for (const [u, v] of route.points) { const n = at(u, v); count[n] = (count[n] ?? 0) + 1; }
    return { count, pool: at(0, 0), hawa: [0.1, 0.5, 0.9].map((t) => at(hawa[0] + (hawa[1] - hawa[0]) * t, -24)), beside: [150, 200].map((u) => at(u, -29)).concat([150, 200].map((u) => at(u, 20))), foot: [at(60, -14), at(150, -14), at(40, 40)] };`);
  check((ground.count.roads ?? 0) / route.points.length > 0.9 && !ground.count.roofs && !ground.count.land, `the way round is not on the roads: ${JSON.stringify(ground.count)}`);
  check(ground.pool === 'water' && ground.hawa.every((n) => n === 'hawa') && ground.beside.every((n) => n === 'roofs') && ground.foot.every((n) => n === 'paved'), `the ground is not where it is in the street: ${JSON.stringify(ground)}`);
  say(`the ground fits: ${Math.round(ground.count.roads / route.points.length * 100)}% of the way round on asphalt, the pool, Hawa Mahal and the houses in place`);

  // You and the goal: looked for in the picture itself, by their colour
  const wrong = await b.run(`const { map, route, goals } = test, canvas = map.el.querySelector('canvas'), g = canvas.getContext('2d'), out = []; let most = 0, n = 0;
    for (const large of [false, true]) { map.big(large); await new Promise((r) => setTimeout(r, 80)); for (const stage of ['pickup', 'drop']) for (let s = 0; s < route.length; s += 37) for (const [aside, turn] of [[0, 0], [-8, 0.6], [2, -1.9]]) {
      const [u, v, h] = route.at(s, aside), me = { u, v, h: h + turn }, goal = goals[stage]; map.rest(); if (large) map.big(true); await 0;
      map.step(me, { goal }); const { size: [w, hi], scale, goal: at } = map.seen, cy = Math.min(hi * 0.6, hi - 46), dx = goal.u - u, dy = goal.v - v, x = w / 2 + (dy * Math.cos(me.h) - dx * Math.sin(me.h)) * scale, y = Math.round(cy) - (dx * Math.cos(me.h) + dy * Math.sin(me.h)) * scale, inside = x >= 18 && y >= 18 && x <= w - 18 && y <= hi - 18;
      n++; if (at.off === inside) out.push('at ' + s + ' m: ' + (inside ? 'on the map but shown at its edge' : 'off the map but not at its edge'));
      if (inside) most = Math.max(most, Math.hypot(at.x - x, at.y - y)); else { const a = Math.atan2(x - w / 2, Math.round(cy) - y), c = Math.atan2(at.x - w / 2, Math.round(cy) - at.y); if (Math.abs(Math.atan2(Math.sin(a - c), Math.cos(a - c))) > 0.01) out.push('at ' + s + ' m: the edge mark points the wrong way'); if (at.x < 17 || at.y < 17 || at.x > w - 17 || at.y > hi - 17) out.push('at ' + s + ' m: the edge mark is cut off'); }
      const k = canvas.width / w, P = (X, Y) => [...g.getImageData(Math.round(X * k), Math.round(Y * k), 1, 1).data.slice(0, 3)], yellow = P(at.x + 7.5, at.y), you = P(w / 2, cy - 2), far = Math.hypot(at.x + 7.5 - w / 2, at.y - cy) > 16;
      if (far && !(yellow[0] > 200 && yellow[1] > 150 && yellow[2] < 90)) out.push('at ' + s + ' m: no goal in the picture where it should be, ' + yellow); if (!(you[0] > 230 && you[2] > 200)) out.push('at ' + s + ' m: no arrow in the middle, ' + you);
    } } map.big(false); return { out: out.slice(0, 6), bad: out.length, most, n };`);
  check(!wrong.bad, `${wrong.bad} times wrong: ${wrong.out.join('; ')}`); check(wrong.most < 0.6, `the goal is up to ${wrong.most.toFixed(1)} px off`);
  say(`the arrow and the goal agree with the street at ${wrong.n} places`);

  // Where it lies
  const bad = new Map();
  for (const [w, h] of SIZES) { await b.size(w, h); for (const large of [false, true]) for (const what of await b.run(`test.map.big(${large}); await new Promise(requestAnimationFrame); ${LAID}`)) { const k = `${large ? 'big' : 'small'} it ${what}`; bad.set(k, [...(bad.get(k) ?? []), `${w}x${h}`]); } }
  for (const [what, at] of bad) check(false, `${what} at ${at.join(', ')}`);
  if (!bad.size) { check(true); say(`it covers no button, no line of text and not the road ahead at ${SIZES.length} sizes, small and big`); }
  await b.size(390, 844, true); await b.run('test.map.big(false)');

  // Fingers, keys and what a screen reader hears
  const hands = await b.run(`const { map } = test, el = map.el, out = [], r = () => { const q = el.getBoundingClientRect(); return [q.left + 40, q.top + 40]; }, wide = () => el.classList.contains('big'), box = document.querySelector('#drive'); let through = 0; box.addEventListener('pointerdown', (e) => { if (!e.target.closest('button')) through++; });
    const p = (type, id, dx = 0) => { const [x, y] = r(); el.dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: x + dx, clientY: y, bubbles: true, cancelable: true, isPrimary: id === 1 })); }, click = () => el.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    p('pointerdown', 1); p('pointerup', 1); click(); if (!wide()) out.push('a tap does not make it big'); p('pointerdown', 2); p('pointerup', 2); if (wide()) out.push('a tap with a second finger does not make it small');
    p('pointerdown', 1); p('pointermove', 1, 50); p('pointerup', 1, 50); click(); if (wide()) out.push('a drag that begins on it makes it big'); if (through !== 3) out.push('a drag that begins on it does not reach the wheel');
    await new Promise((r) => setTimeout(r, 750)); el.click(); if (!wide()) out.push('a click from a screen reader does nothing');
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); if (wide()) out.push('Enter does nothing');
    if (el.getAttribute('role') !== 'button' || el.tabIndex !== 0 || !/^Map of the ride/.test(el.getAttribute('aria-label')) || el.getAttribute('aria-expanded') !== 'false') out.push('it has no name or role');
    if (document.querySelector('.minimap [aria-live], .minimap[aria-live]') || [...el.children].some((c) => c.getAttribute('aria-hidden') !== 'true')) out.push('it is read out');
    let said = 0; const watch = new MutationObserver((l) => { said += l.length; }); watch.observe(el, { attributes: true, attributeFilter: ['aria-label', 'aria-expanded', 'title'] });
    for (let s = 500; s < 700; s++) { const [u, v, h] = test.route.at(s); test.at({ u, v, h }, 'drop'); } await 0; if (said) out.push('its label changes ' + said + ' times in 200 m');
    el.focus(); if (!/^Map of the ride\\. Hawa Mahal is \\d+ metres off, /.test(el.getAttribute('aria-label'))) out.push('it does not say where the goal is: ' + el.getAttribute('aria-label'));
    for (let k = 0; k < 40; k++) { test.show(); await new Promise((r) => setTimeout(r, 30)); } const was = map.seen.drawn; for (let k = 0; k < 200; k++) test.show(); if (map.seen.drawn !== was) out.push('it draws at rest');
    map.rest(); if (!el.hidden || map.seen.goal) out.push('rest() leaves it there'); map.step(test.me, {}); if (el.hidden || map.seen.goal) out.push('without a goal it does not work');
    for (const kind of ['cow', 'baraat', 'convoy', 'pothole', 'police', 'something new']) map.step({ u: 100, v: 3, h: 0 }, { marks: [{ kind, u: 110, v: 3 }] });
    if (broken.length) out.push('against the content policy: ' + broken); if (localStorage.length || sessionStorage.length || document.cookie) out.push('it stores something'); return out;`);
  for (const what of hands) check(false, what); if (!hands.length) { check(true); say('taps, drags, keys and the label are right, and it rests'); }

  // North up for less motion, and a road without houses when there is no ground
  await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }); await b.go(`${BASE}minimap/?paused&bare`); await b.until('window.test', 'the bare page', 20);
  const calm = await b.run('const ups = new Set(); for (let s = 0; s < 700; s += 50) { const [u, v, h] = test.route.at(s); test.at({ u, v, h }, "drop"); ups.add(test.map.seen.up); } return [...ups]');
  check(calm.length === 1 && Math.abs(calm[0] - NORTH) < 1e-9, 'with less motion it turns'); await b.send('Emulation.setEmulatedMedia', { features: [] });
}

/* ---------- what it costs, with the processor slowed 4 times ---------- */
async function cost(b) {
  for (const [w, h, big] of [[390, 844, false], [844, 390, true]]) {
    await b.size(w, h, true); await b.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2.6, mobile: true });
    await b.go(`${BASE}minimap/?paused`); await b.until('window.test', 'the test page', 20); await b.run(`test.map.big(${big}); const c = window.view = document.createElement('canvas'); c.width = 300; c.height = 200; document.body.prepend(c); window.paint = (s) => { const g = c.getContext('2d'); g.fillStyle = s % 2 < 1 ? '#445' : '#454'; g.fillRect(0, 0, 300, 200); };`); await wait(400); // a canvas that changes every frame, as the ride's own does
    await b.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const busy = async () => { const m = (await b.send('Performance.getMetrics')).result.metrics; return m.find((x) => x.name === 'TaskDuration').value * 1000; };
    await b.send('Performance.enable');
    const first = await b.run("const { readGround, paintGround } = await import('./ground.js'), t = performance.now(), { canvas } = paintGround(readGround(test.meshes), test.route, {}); canvas.getContext('2d').getImageData(0, 0, 1, 1); return performance.now() - t");
    check(first < 200, `reading and painting the ground takes ${first.toFixed(0)} ms`); if (!big) say(`the ground is read and painted once, in ${first.toFixed(0)} ms`);
    // The same drive in turns of 48 frames, with the map and with only the sums of the ride. The second quickest of each counts, as whatever else this computer does only ever adds
    const frames = (on) => b.run(`const { route, map, goals, marks } = test, times = [], was = map.seen.drawn; let s = window.driven ?? 560; await new Promise((done) => { const f = () => { s += 8 / 60; const [u, v, h] = route.at(s, Math.sin(s / 9)), me = { u, v, h: h + Math.cos(s / 9) * 0.12 }, t = (paint(s), performance.now()); if (${on}) map.step(me, { goal: { ...goals.drop, far: Math.round((1003 - s) / 5) * 5 + ' m' }, marks }); times.push(performance.now() - t); if (times.length < 48) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); }); if (${on}) window.driven = s; return { times, drawn: map.seen.drawn - was };`);
    const quick = (l) => [...l].sort((a, b) => a - b)[1], what = `${w}x${h} ${big ? 'big' : 'small'}`;
    await frames(true); await frames(false);
    let step, whole;
    for (let go = 0; go < 2 && !(whole < 0.5 && step < 0.3); go++) { // once more if it is too much: a busy computer can double it
    const costs = { true: [], false: [] }, means = [], all = []; let drawn = 0;
    for (let k = 0; k < 12; k++) { const on = k % 2 === 0, a = await busy(), { times, drawn: d } = await frames(on), c = await busy(); costs[on].push((c - a) / 48); if (on) { all.push(...times); means.push(times.reduce((p, q) => p + q, 0) / 48); drawn += d; } }
    whole = quick(costs.true) - quick(costs.false); step = quick(means); all.sort((a, b) => a - b);
    say(`${what}: step ${step.toFixed(2)} ms a frame, 95% within ${all[Math.floor(all.length * 0.95)].toFixed(1)}. All it adds to the page ${whole.toFixed(2)} ms a frame. Drawn in ${drawn} of ${all.length} frames`);
    }
    check(step < 0.3, `${what}: step takes ${step.toFixed(2)} ms a frame`); check(whole < 0.5, `${what}: it adds ${whole.toFixed(2)} ms a frame`);
    await b.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  }
}

/* ---------- in the real ride ---------- */
export const JOIN = `const { createMinimap } = await import('${BASE}minimap/minimap.js'), { readGround } = await import('${BASE}minimap/ground.js'), D = jaipur.places.drive(), S = jaipur.nav.street, tiles = [];
  jaipur.scene.traverse((m) => { if (m.isMesh && m.geometry.attributes.position?.array instanceof Int16Array && m.geometry.attributes.tint) tiles.push(m); });
  const t0 = performance.now(), ground = readGround({ city: tiles.filter((m) => m.geometry.attributes.wall), streets: tiles.filter((m) => !m.geometry.attributes.wall), stretch: jaipur.places.traffic().group.children, local: (x, z) => S.local(x, z) }), took = performance.now() - t0, own = D.company.minimap, map = window.mini = own ?? createMinimap({ route: D.route, buildings: ground });
  if (!own) document.querySelector('#drive').prepend(map.el); // the ride has its own by now (drive/company.js): then that one is looked at, and the ride steps it
  window.ministep = own ? () => {} : () => { const { ride } = D, on = { pickup: 'pickup', ride: 'drop' }[ride.stage]; let goal = null; if (on) { const s = ride.stops[on], [a] = D.route.sides(s), [u, v] = D.route.at(s, a - 1.2); goal = { u, v, kind: on, name: on === 'pickup' ? 'Pick up' : 'Hawa Mahal', far: document.querySelector('#drive .where b').textContent }; } map.step(ride.me, { goal }); };`;
async function ride(b) {
  await b.size(390, 844, true); await open(b, 'hawa-mahal'); await walk(b); await b.run("document.querySelector('#map').classList.add('touch'); jaipur.places.goDrive()");
  if (!await b.until('jaipur.places.drive()', 'the auto', 20)) return;
  // The real wheel, with real touches: a drag that begins on the map steers, a tap on it with the other finger does not
  const joined = await b.run(`const had = performance.getEntriesByType('resource').length; ${JOIN} window.loaded = () => performance.getEntriesByType('resource').slice(had).map((e) => new URL(e.name).pathname).filter((p) => !p.includes('/minimap/') && !p.endsWith('/drive/route.js') && !p.startsWith('/img/icon-')); /* the icon of the tab is the browser's own, whenever it likes */ ministep(); await new Promise((r) => setTimeout(r, 400)); const q = map.el.getBoundingClientRect(); return { took, x: q.left + 50, y: q.top + 40 };`), { x, y } = joined;
  await b.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const touch = (type, ...points) => b.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([id, px, py]) => ({ id, x: px, y: py })) }), hand = () => b.run('return jaipur.places.drive().hand.steer'), wide = () => b.run("return mini.el.classList.contains('big')");
  await touch('touchStart', [1, x, y]); await touch('touchMove', [1, x + 60, y]); check(await hand() > 0.5, 'a drag that begins on the map does not steer'); await touch('touchEnd'); check(!await wide() && await hand() === 0, 'a drag that begins on the map makes it big');
  await touch('touchStart', [1, 200, 560]); await touch('touchStart', [1, 200, 560], [2, x, y]); await touch('touchEnd', [2, x, y]); check(await wide(), 'a tap with the other finger while steering does nothing'); await touch('touchEnd');
  await wait(800); await touch('touchStart', [1, x, y]); await touch('touchEnd'); await wait(100); check(!await wide(), 'a tap does not make it small again');
  const o = await b.run(`const D = jaipur.places.drive(), S = jaipur.nav.street, map = mini, dt = 1 / 30; let t = 0, most = 0, n = 0, there = null, spot = 0;
    D.choose(false); D.begin(); // in automatic: it drives itself, and somebody is picked up first
    ministep(); await new Promise((r) => setTimeout(r, 200));
    while (D.ride.stage !== 'done' && t < 300) { const was = map.seen.drawn; D.frame(dt); jaipur.places.crowd.move(dt, { camera: jaipur.camera, y: 0, sun: null }); ministep(); t += dt;
      const { me, stage } = D.ride, g = map.seen; if (stage === 'pickup' && g.goal && g.drawn > was) { // this runs faster than it draws. the passenger as drawn in 3D, against the sign on the map
        const [u, v] = S.local(D.person.x, D.person.z), [w, h] = g.size, c = Math.cos(g.up), s = Math.sin(g.up), cy = Math.round(Math.min(h * .6, h - 46)), x = w / 2 + ((v - me.v) * c - (u - me.u) * s) * g.scale, y = cy - ((u - me.u) * c + (v - me.v) * s) * g.scale; n++; if (!g.goal.off) most = Math.max(most, Math.hypot(g.goal.x - x, g.goal.y - y) / g.scale); }
      if (stage === 'ride') there = [me.u, me.v]; }
    const { hawa } = jaipur.nav.street.STANDS, end = Math.hypot(there[0] - 98.5, 0); return { loaded: loaded(), most, n, stage: D.ride.stage, end, t };`);
  check(o.stage === 'done', 'the ride with the map does not end'); check(o.n > 5 && o.most < 2, `the sign is ${o.most.toFixed(1)} m from the passenger`); check(o.end < 25, `the drop is ${o.end.toFixed(0)} m from Hawa Mahal`); check(!o.loaded.length, `it downloads ${o.loaded.join(', ')}`);
  say(`real ride: the sign is within ${o.most.toFixed(1)} m of the passenger in 3D (${o.n} times), the drop ${o.end.toFixed(0)} m along from Hawa Mahal's middle, nothing downloaded but its own code, the ground read in ${joined.took.toFixed(0)} ms`);
}

await main(async (b) => { if (does('sums')) sums(); if (does('page')) await page(b); if (does('cost')) await cost(b); if (does('ride')) await ride(b); });
