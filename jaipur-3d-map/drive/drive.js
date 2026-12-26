// Driving an auto-rickshaw by Hawa Mahal: what you see and what you do. How it moves is in ride.js, the way round in route.js.
// Loaded only when somebody asks for it. While it is open its own traffic is on the road in place of the usual one.
import { Group, InstancedMesh, BufferGeometry, BufferAttribute, Matrix4, Vector3, Sphere, Frustum, Mesh, ShaderMaterial, Color } from '../vendor/three-0.187.0.c1c8ac9e.min.js';
import { createRoute, HALF } from './route.js';
import { createRide, KINDS, FAST, BAY } from './ride.js';
import { createSway } from './sway.js';
import { createWreck } from './wreck.js';
import FARES from './fares.js';
import { createCompany, STALLS } from './company.js';
import { createParked } from './parked.js';
import { createWish, TIP } from './wishes.js';
import { levels, LEVELS } from './levels.js';

const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), shortest = (a) => ((a % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
const MISSED = { text: 'Arey! Arey ruk! Main peeche hoon!', meaning: 'Hey! HEY! Stop! I am back here!' }; // whoever you drove past
const DIVIDER = -1.45, CONSTABLE = { kind: 'kurta', extras: ['turban', 'moustache'], top: '#F4F1EA', low: '#A08456', skin: '#8F5E3F', hair: '#1A1411', shoe: '#2C231D', accent: '#7A2430', sleeves: true, tall: 1.03, broad: 1.12 }; // the middle of the divider, v, and who stands on it
const METER = 60; // rupees for the way, however you drive
const UNSAID = 1.2; // seconds more for a line that no voice says: muted, no voice on the device, or an iPhone on silent
const style = make('link', { rel: 'stylesheet', href: new URL('drive.css', import.meta.url).href }), styled = new Promise((done) => { style.onload = style.onerror = done; });
let turnOf = 0, way = null, manual = null; // whose turn it is to ride, the way round, worked out once, and whether you drive all of it yourself: from the start if you can crash. Kept until the page is closed

// crash: whether you can hit things in manual. traffic: how busy the hour is, 0 to 1. wake(): draw again after a rest. onLeave(where): put the page back, you at [u, v, turn, tilt]. onCard(): make a postcard of it
// hour(): 0 to 24, for the sound of the street. What people say, what you hear, what happens on the street, the small map and the fight come through company.js
// ground(): the shapes of the map around you, for the small map. What you earn over the rides is in levels.js
export async function createDrive({ crash = false, hour = () => 12, sound = null, ground: shapes = null, box, stretch, street, camera, canvas, nav, crowd, phone, touch, traffic, reduced, announce, wake, onLeave, onCard }) {
  if (!style.isConnected) document.head.append(style);
  await styled;
  manual ??= crash;
  const still = reduced.matches, route = way ??= createRoute(), many = Math.round((phone ? 52 : 76) * clamp(traffic, 0.45, 1)), lent = stretch.lend(), group = new Group();
  const worldTurn = (h) => { const [x, z] = street.world(Math.cos(h), Math.sin(h)), [x0, z0] = street.world(0, 0); return Math.atan2(-(x - x0), -(z - z0)) * 180 / Math.PI; };
  const facing = (h) => (worldTurn(h) + 180) * Math.PI / 180; // for somebody on foot
  lent.group.add(group);
  const company = await createCompany({ sound, street: crash, route, group, phone, calm: still, hour, busy: clamp(traffic, 0, 1), keep: createRide({ route, rnd: Math.random, many: 0 }).keep, site: street, ground: shapes, fights: (kind) => levels.fights(kind), bikes: { meshes: stretch.group.children.filter((m) => /ikes/.test(m.userData.layer ?? '')), standing: stretch.standing } }), fight = company.fight;

  /* ---------- what is drawn ---------- */
  const matrix = new Matrix4(), ONE = new Matrix4(), fleet = {};
  const add = (geometry, material, count, to) => { const m = new InstancedMesh(geometry, material, count); m.frustumCulled = false; m.receiveShadow = true; m.setMatrixAt(0, ONE); to.add(m); return m; };
  for (const kind of Object.keys(KINDS)) if (lent.shapes[kind]) fleet[kind] = add(lent.shapes[kind].geometry, lent.shapes[kind].material, many, group);
  // The same for soft.js, which draws the dark patch under them and their lamps: also those just out of view. Yours first, as there is room for so many lamps
  const under = (name, count) => ({ visible: true, count: 0, geometry: lent.shapes[name].geometry, instanceMatrix: { array: new Float32Array(count * 16) }, matrixWorld: lent.group.matrixWorld, userData: { name } });
  const underMine = under('auto', 1), underRest = Object.fromEntries(Object.keys(fleet).map((kind) => [kind, under(kind, many)]));
  lent.onRoad([underMine, ...Object.values(underRest)]);
  // Yours in parts: what leans, and the front wheel
  const mine = new Group(), body = new Group(), fork = new Group(), own = lent.shapes.auto, parts = { body: [], fork: [] };
  { const { position } = own.geometry.attributes, index = own.geometry.index.array, all = (k, f) => f(k) && f(k + 1) && f(k + 2);
    for (let k = 0; k < index.length; k += 3) {
      const part = own.fine && all(k, (i) => position.getX(index[i]) > 0.9 && position.getY(index[i]) < 0.6) ? 'fork' : 'body';
      parts[part].push(index[k], index[k + 1], index[k + 2]);
    } }
  const FORK = 1.08, pieces = [];
  for (const [part, to] of [['body', body], ['fork', fork]]) {
    if (!parts[part].length) continue;
    const g = new BufferGeometry();
    for (const [name, a] of Object.entries(own.geometry.attributes)) g.setAttribute(name, a);
    g.setIndex(new BufferAttribute(new Uint16Array(parts[part]), 1));
    pieces.push(add(g, own.material, 1, to));
    if (part === 'fork') pieces.at(-1).position.x = -FORK;
  }
  fork.position.x = FORK;
  body.add(fork); mine.add(body); group.add(mine);
  // In manual: the place by the kerb to stop in, painted on the road. Yellow, and green once you are in it
  const bay = new Mesh(new BufferGeometry(), new ShaderMaterial({
    uniforms: { tone: { value: new Color() } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 tone; void main() { gl_FragColor = vec4(tone, .92);\n#include <colorspace_fragment>\n}',
  }));
  { const l = BAY.along + HALF.long, w0 = -0.75, w1 = BAY.aside + HALF.wide, b = 0.16, p = [], i = []; // x to the right of its middle at the kerb, z back along the road
    for (const [x0, z0, x1, z1] of [[w0, -l, w1, -l + b], [w0, l - b, w1, l], [w0, -l, w0 + b, l], [w1 - b, -l, w1, l], [w0, -l + 0.9, w1, -l + 0.9 + b]]) { const o = p.length / 3; p.push(x0, 0.03, z0, x0, 0.03, z1, x1, 0.03, z1, x1, 0.03, z0); i.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    bay.geometry.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); bay.geometry.setIndex(new BufferAttribute(new Uint16Array(i), 1)); }
  const wreck = crash ? createWreck({ phone, still, group, mine: body, geometry: pieces[0].geometry }) : null; // the dents, the sparks and what lies by the road
  if (wreck) wreck.from = (x, z) => { const [u, v] = street.local(x, z); return [v, -u]; };
  Object.assign(bay, { visible: false, frustumCulled: false, renderOrder: 2 });
  group.add(bay);

  /* ---------- a ride ---------- */
  let ride, fare, wish, person, stage, told, gone = false, clock = 0, rested = 0, shown = 0, lines = [];
  const eye = { back: 6, up: 0, low: 0, gone: 9, first: true }; // up: 0 on the road to 1 off it, where it looks from higher up. low: metres it is lower, under an awning
  const ground = crash ? { room: (u, v) => street.walk.bare(...street.world(u, v)), height: (u, v) => street.walk.height(...street.world(u, v)), solid: (u, v, y) => { const [x, z] = street.world(u, v); return street.wall(x, y, z); } } : null; // where you can drive: wherever one can walk
  const open = company.footpath ? createParked({ ground, list: company.footpath.bikes.bikes }) : ground; // the parked scooters are no wall: they fall
  let leapt = null; // the passenger, thrown out: since when, from where and to where
  let sway, facing_ = null; // facing_: which way the view looks while you are thrown, and until it is back behind you
  const SEAT = -0.62, DOOR = 1.15; // metres behind the middle, and to the kerb side
  function begin() {
    ride = createRide({ route, rnd: Math.random, many, crash, calm: still, aboard: crash && manual, ground: open });
    wreck?.reset(); hold = slow = 0; slowed = false; thudded = -9; facing_ = leapt = null; popped = 0; pop.hidden = true; lastSaid = [-9, 0]; run = null;
    sway = createSway({ still });
    { const open = crash ? FARES.filter((f) => levels.rides(f.who)) : FARES; fare = open[turnOf++ % open.length]; } // who gets in yet
    company.begin(ride.stage === 'ride' ? fare.who : null, crash ? levels.level : undefined); best = fought = null; fighting = false; box.classList.remove('fighting'); fastFor = 0; lastFast = -99; company.said.length = 0; pending = null; spoke = {}; opening = clock + 4.5; note.hidden = false; wish = crash ? createWish(fare.who) : null; meter.hidden = true; rests = false;
    stage = ''; told = new Set(); lines = []; words.hidden = true; eye.first = true; helped = 0;
    crowd.remove('fare'); posted();
    const [a] = route.sides(ride.stops.pickup), [u, v, h] = route.at(ride.stops.pickup, a - 1.75), [x, z] = street.world(u, v);
    crowd.add('fare', { y: 0, people: [[0, x, z, facing(h + Math.PI / 2), { pose: 'hail', y: street.floor(x, z), outfit: fare.outfit }]] });
    person = crowd.list('fare')[0];
    person.own = true;
    box.replaceChildren(...[company.map, goal, hoot, pop, leaveButton, loud, choice, where, meter, note, words, how, brake, gas, horn, fight.panel].filter(Boolean)); // the map first: what lies beside it makes room
    explain(); showSound(); showNote();
    announce(`You are driving. ${manual ? 'Manual.' : 'Automatic.'} ${how.textContent} ${ride.stage === 'ride' ? `${fare.name} sits in the back and wants to go to Hawa Mahal.` : 'Somebody waits for you a little ahead.'}`);
    brake.focus({ preventScroll: true });
  }
  // The constable on the divider, beside one of its gaps: go through there and he has seen it (ride.js)
  function posted() {
    crowd.remove('constable'); if (ride.guard === null) return;
    const [x, z] = street.world(ride.guard, DIVIDER), h = ride.guard < 0 ? 0 : Math.PI; // his back to the pool
    crowd.add('constable', { y: 0, people: [[0, x, z, facing(h), { pose: 'easy', y: Math.max(street.floor(x, z), 0.28), outfit: CONSTABLE }]] });
  }
  // Which buttons there are, and what the line at the bottom says
  function explain() {
    how.textContent = manual ? (touch() ? 'Hold Gas, drag with the other thumb to steer. Brake stops, then goes back.' : 'W is gas, A and D steer, Space brakes. S goes back. H is the horn.')
      : touch() ? 'Drag left or right to steer. It drives by itself.' : 'A and D steer. It drives by itself. S brakes, W goes faster, H is the horn.';
    how.classList.remove('gone'); said = clock; helped = 0;
    box.classList.toggle('manual', manual);
    gas.hidden = !manual;
    for (const [b, on] of [[automatic, !manual], [byHand, manual]]) b.setAttribute('aria-pressed', String(on));
  }
  function choose(on) {
    if (on !== manual) { manual = on; let_go(); explain(); announce(`${manual ? 'Manual' : 'Automatic'}. ${how.textContent}`); }
    rested = 0; wake();
    brake.focus({ preventScroll: true }); // so that Space is the brake again
  }
  const tell = (text, meaning = '', name = fare.name) => { lines.push({ text, meaning, name }); };
  /* ---------- what happened (manual, with crashes) ---------- */
  const SLOWMO = 1.3, SLOWLY = 0.28; // the first big crash of a ride: for so many seconds, at this speed
  let slow = 0, slowed = false, thudded = -9;
  let hold = 0, popped = 0, lastSaid = [-9, 0], scraped = 0; // hold: for how long everything stands still, at the moment of a hit. lastSaid: when, and how much it mattered
  let best = null, fastFor = 0, lastFast = -99, rests = false, fought = null, fighting = false; // best: the line of the ride for the card at the end. fought: how the fight went, if there was one. fighting: whether one is on the screen
  let pending = null, spoke = {}, opening = 0; // pending: about the street, and somebody is still speaking: in a moment. spoke: when a small thing last had a line. opening: until when only the note about the jokes is there
  const MATTERS = { 'convoy-gap': 9, 'shortcut-caught': 5, shortcut: 3.5, won: 6, lost: 6, crash: 4, wish: 4, start: 4, broke: 3, bump: 1.5 }, ALWAYS = new Set(['convoy-gap', 'won', 'lost', 'wish', 'start']); // always: whatever else is being said
  const STREET = /^(cow|baraat|convoy|pothole|scooter|erickshaw|monkey|ambulance|footpath)/, ASIDE = /^footpath-(dive|hang|fist|sari|last-pot|chappal|hen|uncle|scooter)$/, SELDOM = { bump: 14, near: 9, speeding: 20, still: 8, 'footpath-dive': 12, 'footpath-fist': 12, 'footpath-scooter': 9 }; // what happens on the street comes before crashes and bumps. seldom: seconds until such a thing has a line again
  // The one place for everything that happens. Whoever wants to speak does, unless somebody just did
  function react(moment, facts = {}) {
    const street = STREET.test(moment) && !ASIDE.test(moment), matters = MATTERS[moment] ?? (street ? (moment.includes('-') ? 4.5 : 5) : 1), busy = lines.length > 0 || !words.hidden;
    const quiet = !!facts.quiet || (!ALWAYS.has(moment) && (ride.stage === 'done' || clock < opening || clock - (spoke[moment] ?? -99) < (SELDOM[moment] ?? 0) || (busy ? matters <= lastSaid[1] : false) || clock - lastSaid[0] < (matters > lastSaid[1] ? 0.8 : street ? 2 : 4)));
    if (quiet && street && !facts.quiet) { const last = pending; if (!pending || matters >= pending.matters) pending = { moment, matters, until: clock + 5 }; else unsaid({ moment }); if (last && last !== pending) unsaid(last); return; } // counted when it is said
    const all = company.react(moment, { ...facts, victim: facts.victim?.key ?? facts.victim, quiet });
    if (!all.length) return;
    spoke[moment] = clock;
    lastSaid = [clock, matters]; lines = all;
    if (matters > 1 && !/start|wish|convoy/.test(moment) && matters >= (best?.matters ?? 0)) best = { ...all[0], matters };
    next();
  }
  const unsaid = ({ moment }) => { if (/^footpath/.test(moment)) company.react(moment, { quiet: true }); }; // a stall nobody had time for still counts
  // The next line in the box: who says it, what, and what it means
  function next() {
    const l = lines.shift(); words.hidden = !l; if (!l) return;
    words.firstChild.textContent = l.name; saying.textContent = l.text; saying.lang = l.meaning ? 'hi-Latn' : 'en'; meaning.textContent = l.meaning ?? ''; meaning.hidden = !l.meaning;
    const spoken = l.who ? company.voice(l)?.on : true; // true: somebody says it. A line that nobody can say stays longer, to be read
    shown = 1.5 + Math.max(l.text.length, (l.meaning ?? '').length) * 0.05 + (spoken ? 0 : UNSAID);
    announce(`${l.name}: ${l.meaning || l.text}`);
  }
  // A step of what is on the street. Thrown, you go one way and look another: what lies in your way goes down all the same
  function along(dt) {
    const { me } = ride; if (!me.wreck) return company.step(dt, me, ride.cars, sway.view);
    const fast = Math.hypot(me.ku, me.kv), you = { ...me, h: fast > 0.5 ? Math.atan2(me.kv, me.ku) : me.h, speed: fast }, out = company.step(dt, you, ride.cars, sway.view), k = fast > 0.1 ? you.speed / fast : 1;
    me.wreck.speed[0] *= k; me.wreck.speed[2] *= k; me.ku *= k; me.kv *= k;
    return out;
  }
  const show = (text, bad = false) => { pop.textContent = text; pop.classList.toggle('bad', bad); pop.hidden = false; popped = 1.3; if (!still) { pop.style.animation = 'none'; void pop.offsetWidth; pop.style.animation = ''; } };
  function happened() {
    const { me } = ride, inMine = (u, v) => [u * Math.cos(me.h) + v * Math.sin(me.h), v * Math.cos(me.h) - u * Math.sin(me.h)]; // ahead and to the right
    for (const e of ride.events.splice(0)) {
      if (ride.stage === 'ride' && (told.has('wish') || !manual)) wish?.happened(e.what, e.fast);
      const settles = !!wish?.news.some((n) => n === 'won' || n === 'lost'); // then that is what is talked about
      const from = e.at && inMine(e.at[0] - me.u, e.at[1] - me.v), way = e.n && inMine(...e.n);
      const facts = { fast: e.fast ?? Math.abs(me.speed), at: e.at, side: from ? clamp(from[1], -1, 1) : 0, victim: e.o ?? null, times: e.times, quiet: settles }, times = e.times > 1 ? ` x${e.times}` : '';
      if (e.what === 'near') { show(`${e.oncoming ? 'Head-on!' : 'Close!'}${times}  +₹${e.points}`); company.hear('near', facts); react('near', facts); }
      if (e.what === 'scrape' && clock - scraped > 0.09 && Math.abs(me.speed) > 1.5) { scraped = clock; wreck.puff(e.at, 2, false, 2); company.hear('scrape', facts); }
      if (e.what === 'bump') { wreck.puff(e.at, 7, false, 2.5); wreck.jolt(e.fast, way, e.fast > 2.5 ? 0.3 : 0); if (!still && e.fast > 2.5) hold = 0.05; company.hear('bump', { ...facts, name: e.o ? '' : 'kerb' }); react('bump', facts); }
      if (e.what === 'crash') { wreck.puff(e.at, 26, false, 5); wreck.puff(e.at, 12, true, 3); wreck.jolt(e.fast, way, 0.8); wreck.dent(from, [-way[0], -way[1]], e.fast); if (!still) hold = 0.09; show('Crash!', true); company.hear('crash', facts); react('crash', fight.crashed(e, ride) ? { ...facts, quiet: true } : facts); } // if their driver gets out, he has the word
      if (e.what === 'big') { hold = 0.17; if (!slowed) { slowed = true; slow = SLOWMO; } wreck.puff(e.at, 30, false, 7); wreck.puff(e.at, 14, true, 4); wreck.jolt(0, [0, 0], 1); show('CRASH!', true); company.hear('crash', { ...facts, fast: 14 }); }
      if (e.what === 'thud') { wreck.puff(e.at, 10, false, Math.min(6, e.fast)); wreck.puff(e.at, 8, true, 3); wreck.jolt(0, [0, 0], Math.min(0.6, e.fast * 0.1)); if (clock - thudded > 0.12) { thudded = clock; company.hear(e.fast > 3 ? 'crash' : 'bump', facts); } }
      if (e.what === 'falls') { wreck.puff(e.at, 14, true, 3); company.hear('crash', { ...facts, fast: 7 }); }
      if (e.what === 'pile') { show(`Pile-up x${e.many}! +₹${e.points}`); wreck.puff(e.at, 20, false, 5); }
      if (e.what === 'up') { wreck.puff([me.u, me.v], 10, true, 2); wreck.jolt(3, [1, 0], 0.2); company.hear('bump', { ...facts, name: 'kerb' }); }
      if (e.thing) { const heavy = e.thing.kind === 'barricade'; wreck.puff(e.at, 5, true, 2.5); wreck.jolt(heavy ? 4 : 1.2, [1, 0], heavy ? 0.2 : 0); if (heavy) wreck.puff(e.at, 8, false, 3); if (popped < 0.5) show(`+₹${e.points}`); company.hear('broke', { ...facts, name: e.thing.name }); react('broke', { ...facts, victim: undefined, what: e.thing.name }); }
      if (e.what === 'kerb') { wreck.puff(e.at, 6, true, 2); wreck.jolt(Math.min(9, e.fast) * 0.5, [1, 0.3], 0.3); company.hear('bump', { ...facts, name: 'kerb' }); if (e.fast > 4) react('bump', { ...facts, victim: null }); }
      if (e.what === 'land') { wreck.puff(e.at, 10, true, 3); wreck.jolt(e.fast * 1.6, [1, 0.2], 0.4); company.hear('bump', { ...facts, name: 'kerb' }); }
      if (e.what === 'hole') { wreck.puff(e.at, 8, true, 2); wreck.jolt(e.fast * 0.6, [1, 0.4], 0.4); company.hear('bump', { ...facts, name: 'kerb' }); react('bump', { ...facts, victim: null }); }
      if (e.what === 'stopped' && e.fast > 3) company.hear('tyres', facts);
      if (e.what === 'wrong') react('wrongSide', facts);
      if (e.what === 'shortcut') { show(`Shortcut! ${e.saved} m less`); react('shortcut', facts); }
      if (e.what === 'caught') { show(`Caught! -₹${e.fine}`, true); company.hear('whistle', facts); react('shortcut-caught', facts); }
      if (e.what === 'still') react('still', { ...facts, seconds: 6 });
    }
  }
  // What went down on the footpath since the last frame (footpath/): a stall is a hit like any other, a scooter a smaller one
  let run = null; // { name, sum, until }: what is on the screen about it, while more of it falls
  function smashed() {
    const { me } = ride, all = company.broke.splice(0), fast = Math.abs(me.speed), { broken } = ride.score, hit = company.hits.splice(0), fell = all.filter((c) => c.kind === 'scooter');
    for (const kind of hit) {
      const name = STALLS[kind]; broken[name] = (broken[name] ?? 0) + 1; run = { name, sum: 0, until: clock + 3 };
      wreck.puff([me.u + Math.cos(me.h) * HALF.long, me.v + Math.sin(me.h) * HALF.long], 14, true, 3); wreck.jolt(Math.min(9, fast) * 0.7, [1, 0.3], 0.4); if (!still) hold = 0.05;
      if (ride.stage === 'ride' && told.has('wish')) wish?.happened('bump', fast);
    }
    if (fell.length) { broken.scooter = (broken.scooter ?? 0) + fell.length; wreck.jolt(fast * 0.4, [1, 0.3], 0.2); if (!run || clock > run.until) run = { name: 'scooters', sum: 0, until: clock + 3 }; }
    for (const { u, v } of all.slice(0, 6)) wreck.puff([u, v], 4, true, 2);
    if (!all.length && !hit.length) return;
    if (run && clock < run.until) { run.sum += all.reduce((n, c) => n + c.cost, 0); const text = `${run.name[0].toUpperCase()}${run.name.slice(1)}!${run.sum ? ` ₹${run.sum}` : ''}`; if (hit.length || fell.length) show(text); else { pop.textContent = text; popped = Math.max(popped, 0.8); } }
  }
  // What people say about the street, and about how fast you go
  function around(dt, now) {
    for (const { moment } of company.said.splice(0)) react(moment);
    if (pending && clock > pending.until) { unsaid(pending); pending = null; } else if (pending && words.hidden && clock - lastSaid[0] > 2) { const { moment } = pending; pending = null; react(moment); }
    if (!note.hidden && ride.stage !== 'pickup' && clock > opening) note.hidden = true;
    const { me } = ride;
    fastFor = me.speed > 11 && ride.stage === 'ride' ? fastFor + dt : 0;
    if (fastFor > 2.5 && clock - lastFast > 25) { lastFast = clock; react('speeding'); }
    if ((now.brake || now.halt) && !braking && me.speed > 7) company.hear('tyres', { fast: me.speed });
    braking = !!(now.brake || now.halt);
    if (!fight.holds) for (const s of ride.said) if (s.text !== 'Go ahead') company.toot(s.from);
  }
  // What the passenger wants and how it goes. The first seconds in large letters
  function wishing(dt) {
    const on = !!wish && manual && ride.stage === 'ride';
    if (wish && ride.stage === 'ride') { wish.step(ride.time, ride.rest); for (const mood of wish.news.splice(0)) { if (mood === 'won') { ride.score.points += TIP; show(`${wish.title}! +₹${TIP}`); company.hear('tip'); } if (manual) react(mood, {}); } }
    meter.hidden = !on;
    if (!on) return;
    const gap = !words.hidden && lastSaid[1] >= 9; // the gap in the convoy is only there for a moment
    if (!told.has('wish') && clock > opening && ride.time > 3.2 && !gap) { told.add('wish'); react('wish'); } // the first thing you hear, before anything is won or lost
    const fresh = ride.time < 4.5, text = fresh ? wish.goal : `${wish.label}: ${wish.text}`;
    if (wanted.textContent !== text) wanted.textContent = text;
    meter.classList.toggle('new', fresh);
    for (const s of ['won', 'lost']) meter.classList.toggle(s, wish.state === s);
    bar.style.transform = `scaleX(${wish.value.toFixed(3)})`;
  }
  const rupees = (n, sign = false) => `${n < 0 ? '-' : sign ? '+' : ''}₹${Math.abs(n)}`;
  const MANY = { mango: 'mangoes', tomato: 'tomatoes', 'stack of crates': 'stacks of crates' }, some = (n, one) => `${n} ${n === 1 ? one : MANY[one] ?? `${one}s`}`;
  // For the card at the end: near misses, crashes and what is broken
  function tally() {
    const { near, best: row, points, crashes, bumps, broken, shortcut } = ride.score, { dents, bar, roof } = wreck?.damage ?? {};
    if (!near && !crashes && !bumps && !Object.keys(broken).length && !fought && !company.bill && !shortcut) return [];
    const rows = [['Earned', rupees(METER + points)], ...(fought ? [['The fight', fought.left ? `drove off from ${fought.name}` : `${fought.won ? 'won against' : 'lost to'} ${fought.name}, ${rupees(fought.rupees, true)}`]] : []), ...(shortcut ? [['Shortcut', `${shortcut.saved} m less, ${shortcut.fine ? `fined ${rupees(shortcut.fine)}` : 'and nobody saw it'}`]] : []), ['Near misses', near ? `${near}${row > 1 ? `, best row ${row}` : ''}` : 'none'], ['Crashes', `${crashes || 'none'}${bumps ? ` and ${some(bumps, 'bump')}` : ''}`], ...(company.bill ? [['Damage', `${rupees(company.bill)}, and they all know your number`]] : []), ['Knocked over', Object.entries(broken).map(([name, n]) => some(n, name)).join(', ') || 'nothing'], ['Your auto', roof ? 'roof loose, back bar hanging, many dents' : bar ? 'back bar hanging, dents' : dents ? 'a dent' : 'not a scratch']];
    return [make('dl', { className: 'tally' }, ...rows.flatMap(([a, b]) => [make('dt', { textContent: a }), make('dd', { textContent: b })]))];
  }
  // The passenger: at the kerb, getting in, on the back seat, getting out
  function passenger(dt) {
    const { me } = ride, at = (along, aside) => [me.u + Math.cos(me.h) * along - Math.sin(me.h) * aside, me.v + Math.sin(me.h) * along + Math.cos(me.h) * aside];
    person.aboard = false; // the patch under them (soft.js): none while they sit
    const walk = (goal, speed) => {
      const [x, z] = street.world(...goal), dx = x - person.x, dz = z - person.z, d = Math.hypot(dx, dz), step = Math.min(d, speed * dt);
      if (d > 0.02) { person.x += dx / d * step; person.z += dz / d * step; person.turn += shortest(Math.atan2(dx, dz) - person.turn) * Math.min(1, dt * 9); }
      person.y = street.floor(person.x, person.z);
      person.animate(dt, d > 0.05 ? speed : 0);
      return d;
    };
    // Thrown: they jump clear to the side at once, stand up, run after the auto and get in as it stands again
    if (me.wreck && (person.pose === 'sit' || leapt)) {
      if (!leapt) { const h = me.wreck.came, way = me.wreck.spin[1] > 0 ? 1 : -1, clear = [way, -way].find((s) => street.walk.room(...street.world(me.u - Math.sin(h) * 2.6 * s, me.v + Math.cos(h) * 2.6 * s)) > 0.4) ?? way; leapt = { t: 0, from: street.world(...at(SEAT, 0)), to: street.world(me.u - Math.sin(h) * 2.6 * clear, me.v + Math.cos(h) * 2.6 * clear) }; person.pose = 'easy'; person.act = [1.9, 0.5, 2.1, 0.4, -0.2]; }
      const k = clamp((leapt.t += dt) / 0.55, 0, 1);
      if (k < 1) { const [x0, z0] = leapt.from, [x1, z1] = leapt.to; Object.assign(person, { x: x0 + (x1 - x0) * k, z: z0 + (z1 - z0) * k, y: street.floor(x1, z1) + 0.5 * (1 - k) + Math.sin(k * Math.PI) * 0.7, turn: Math.atan2(x1 - x0, z1 - z0) }); person.animate(dt, 5); } else {
        const [x, z] = street.world(me.u, me.v), near = Math.hypot(x - person.x, z - person.z) < 2.4, lifts = me.wreck.phase !== 'fly';
        person.act = lifts && near ? [1.35, 0.5, 1.4, 0.5, 0, null, 0.25] : null; if (near || !lifts) { person.turn += shortest(Math.atan2(x - person.x, z - person.z) - person.turn) * Math.min(1, dt * 9); person.animate(dt, 0); } else walk(at(SEAT, -1.9), 7.5);
      }
      return;
    }
    if (leapt) { leapt = null; person.act = null; }
    if (ride.runner !== null && ride.stage === 'pickup') { // you drove past: they run after you, along the kerb
      const [x, z] = street.world(...route.at(ride.runner, route.sides(ride.runner)[0] - 0.9)), d = Math.hypot(x - person.x, z - person.z);
      if (d > 0.02) person.turn += shortest(Math.atan2(x - person.x, z - person.z) - person.turn) * Math.min(1, dt * 12);
      Object.assign(person, { x, z, y: street.floor(x, z), pose: 'easy' });
      person.animate(dt, Math.min(7, d / Math.max(dt, 0.001)));
    } else if (ride.stage === 'pickup') {
      const [x, z] = street.world(me.u, me.v), near = Math.abs(ride.rest) < 45;
      person.pose = near ? 'hail' : 'easy';
      person.turn += shortest(Math.atan2(x - person.x, z - person.z) - person.turn) * Math.min(1, dt * 3);
      person.animate(dt, 0);
    } else if (ride.stage === 'board' && ride.waited < ride.boarding - 0.7) { person.pose = 'easy'; walk(at(SEAT, -DOOR), ride.late ? 8 : manual ? 2.7 : 1.9); } else if (ride.stage === 'board' || ride.stage === 'ride' || (ride.stage === 'leave' && ride.waited < 0.5)) {
      const [x, z] = street.world(...at(SEAT, -0.05));
      if (person.pose !== 'sit') { person.pose = 'easy'; person.animate(0.5, 0); }
      Object.assign(person, { x, z, y: 0.16 + body.position.y, turn: facing(me.h), pose: 'sit', vx: 0, vz: 0, aboard: true });
    } else {
      if (person.pose === 'sit') { [person.x, person.z] = street.world(...at(SEAT, -DOOR)); person.pose = 'easy'; }
      walk(at(SEAT + 0.6, -2.5), 1.4);
    }
  }
  // Your level on the card: the rank, how far it is to the next, and what a new one opens
  function rank(gain) {
    const { next } = levels, fill = make('i'), line = make('p', { className: 'reach' }, fill);
    fill.style.transform = `scaleX(${(next ? clamp(next.part, 0, 1) : 1).toFixed(3)})`; line.setAttribute('aria-hidden', 'true');
    return make('div', { className: `rank${gain.up ? ' up' : ''}` }, ...(gain.up ? [make('p', { className: 'levelup', textContent: 'Level up!' })] : []),
      make('p', { className: 'title' }, make('b', { textContent: levels.name, lang: 'hi-Latn' }), make('span', { textContent: `Level ${levels.level} of ${LEVELS.length}: ${levels.meaning}` })), line,
      make('p', { className: 'left', textContent: next ? `${rupees(next.left)} to ${next.name}` : 'The top. All of Jaipur is yours.' }),
      ...(gain.opens.length ? [make('ul', { className: 'opens' }, ...gain.opens.map((textContent) => make('li', { textContent })))] : []));
  }
  // The fight is over: what it brought or cost, and your best answer for the card
  function settle(r) {
    fought = r; ride.score.points += r.rupees;
    if (r.won && r.best) best = { name: 'You', text: r.best.text, meaning: r.best.meaning, matters: 99 };
  }
  function finish() {
    const s = Math.round(ride.time), text = s < 60 ? `${s} seconds` : `${Math.floor(s / 60)} min ${s % 60} s`, how = wish && manual ? wish.end() : null, title = make('h2', { textContent: how ? wish.title : 'You are at Hawa Mahal', tabIndex: -1 });
    const button = (textContent, onclick, className = '') => make('button', { type: 'button', textContent, onclick, className });
    const again = () => { const b = button('', () => { company.clean = !company.clean; b.textContent = company.clean ? 'Allow gaali' : 'Shareef mode'; }); b.textContent = company.clean ? 'Allow gaali' : 'Shareef mode'; return b; };
    let_go();
    { const r = fight.take(); if (r) settle(r); }
    for (const mood of wish?.news.splice(0) ?? []) { if (mood === 'won') ride.score.points += TIP; if (manual) company.react(mood, { quiet: true }); }
    const end = company.react(ride.score.crashes || company.bill ? 'arriveBad' : 'arriveGood', { fare: METER + ride.score.points }).at(-1) ?? { text: fare.end, name: fare.name }, [sign] = company.react('headline');
    const quote = (l) => make('p', { className: 'quote' }, make('b', { textContent: `${l.name}: ` }), make('span', { textContent: l.text, lang: l.meaning ? 'hi-Latn' : 'en' }), ...(l.meaning ? [make('i', { textContent: l.meaning })] : []));
    const gain = crash ? levels.earn(METER + ride.score.points) : null, grade = gain ? [rank(gain)] : []; // the rupees of this ride go on the level
    company.over(); company.hear(wish?.state === 'won' ? 'tip' : 'coins'); company.voice(end); lines = []; words.hidden = true; box.classList.remove('fighting');
    if (gain?.up) { company.hear('dhol-win'); company.hear('crowd-roar'); announce(`Level up! You are ${gain.name} now. ${gain.opens.join('. ')}.`); }
    box.replaceChildren(make('section', { className: 'drivecard' }, title, ...(gain?.up ? grade : []), ...(sign ? [make('p', { className: 'sign' }, make('span', { textContent: sign.text, lang: 'hi-Latn' }), make('i', { textContent: sign.meaning }))] : []), ...(best && best.text !== end.text ? [quote(best)] : []), quote(end), make('p', { textContent: `${how ? `The wish: ${wish.goal}. ` : ''}The ride took ${text}.` }), ...tally(), ...(gain?.up ? [] : grade),
      make('p', { className: 'row' }, button('Again', begin, 'main'), button('Postcard', () => onCard()), button('Leave', leave), ...(crash ? [again()] : []))));
    title.focus({ preventScroll: true });
  }

  /* ---------- on the screen ---------- */
  const goal = make('p', { className: 'goal', hidden: true }), hoot = make('p', { className: 'hoot', hidden: true }), pop = make('p', { className: 'pop', hidden: true }), leaveButton = make('button', { type: 'button', className: 'stop', textContent: '✕ Leave', onclick: leave });
  const far = make('b'), to = make('span'), where = make('p', { className: 'where' }, far, to), saying = make('span'), meaning = make('i'), words = make('p', { className: 'fare', hidden: true }, make('b'), saying, meaning), wanted = make('span'), bar = make('i'), meter = make('p', { className: 'wish', hidden: true }, wanted, bar);
  const how = make('p', { className: 'how' }), brake = make('button', { type: 'button', className: 'brake', textContent: 'Brake' }), gas = make('button', { type: 'button', className: 'gas', textContent: 'Gas' });
  const automatic = make('button', { type: 'button', textContent: 'Automatic', onclick: () => choose(false) }), byHand = make('button', { type: 'button', textContent: 'Manual', onclick: () => choose(true) }), choice = make('div', { className: 'choice', role: 'group', ariaLabel: 'How the auto drives' }, automatic, byHand);
  // The horn, the sound, and what kind of jokes. The sound begins with your first tap: a browser lets no page make a noise before that
  const horn = make('button', { type: 'button', className: 'horn', textContent: 'Horn' }), loud = make('button', { type: 'button', className: 'loud', onclick: () => { company.loud = !company.loud; showSound(); show(company.loud ? 'Sound on' : 'Sound off'); } });
  loud.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500z" fill="currentColor"/><path class="waves" d="M15.500 9a4.300 4.300 0 0 1 0 6M18.300 6.300a8 8 0 0 1 0 11.400"/><path class="cross" d="M16 9.500l5 5M21 9.500l-5 5"/></svg><span></span>';
  const showSound = () => { loud.setAttribute('aria-pressed', String(company.loud)); loud.setAttribute('aria-label', 'Sound'); loud.lastChild.textContent = company.loud ? 'Sound on' : 'Sound off'; };
  const kind = make('b'), other = make('button', { type: 'button', onclick: () => { company.clean = !company.clean; showNote(); } }), note = make('p', { className: 'note' }, kind, other);
  const showNote = () => { note.hidden ||= !crash; kind.textContent = company.clean ? 'Shareef: clean jokes' : '18+: gaali and adult jokes'; other.textContent = company.clean ? 'Allow gaali' : 'Shareef mode'; };
  function hooting(on) { if (on === !!horn.classList.contains('on')) return; horn.classList.toggle('on', on); if (on) { stir(); ride.hoot(); } company.horn(on); }
  for (const e of [goal, hoot, pop, where]) e.setAttribute('aria-hidden', 'true');
  const at = new Vector3(), pinned = (e, u, v, y) => {
    const [x, z] = street.world(u, v), w = canvas.clientWidth;
    at.set(x, y, z).project(camera);
    const on = at.z < 1 && Math.abs(at.x) < 1.1 && Math.abs(at.y) < 1;
    e.hidden = !on;
    if (on) e.style.transform = `translate(${clamp((at.x + 1) / 2 * w, 70, w - 70).toFixed(1)}px, ${((1 - at.y) / 2 * canvas.clientHeight).toFixed(1)}px) translate(-50%, -130%)`;
  };
  let hooter = null, helped = 0, said = 0; // said: when the line at the bottom came up

  /* ---------- the controls: a thumb or the mouse anywhere, or the keys ---------- */
  const keys = new Set(), NAMES = { a: 'left', ArrowLeft: 'left', d: 'right', ArrowRight: 'right', s: 'brake', ArrowDown: 'brake', ' ': 'halt', w: 'fast', ArrowUp: 'fast', h: 'horn' };
  let thumb = null, foot = null; // the pointer that steers, and the one on a pedal: { id, on: 'brake' or 'gas' }
  let honking = null, braking = false; // honking: the pointer on the horn
  const FULL = touch() ? 62 : 110; // how far you drag for all of it
  const hand = () => {
    const x = thumb ? clamp((thumb.x - thumb.from) / FULL, -1, 1) : 0, keyed = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0);
    const steer = keyed || Math.sign(x) * Math.abs(x) ** 1.25, slow = keys.has('brake') || foot?.on === 'brake', halt = keys.has('halt'), go = keys.has('fast');
    return manual ? { manual, steer, gas: go || foot?.on === 'gas', brake: slow, halt } : { steer, brake: slow || halt, fast: go };
  };
  const pedals = () => { const now = hand(); brake.classList.toggle('on', !!(now.brake || now.halt)); gas.classList.toggle('on', !!now.gas); };
  const let_go = () => { keys.clear(); thumb = foot = honking = null; pedals(); hooting(false); };
  const stir = () => { if (rested > 0 && ride.stage !== 'done') { rested = 0; wake(); } }; // it wakes up when you touch something
  const press = (e) => {
    company.unlock(); // also as the finger comes down: who holds Gas from the start lifts it much later
    if (e.button > 0 || ride.stage === 'done' || fight.holds) return; // during a fight its own buttons are all there is
    stir();
    if (e.target === brake || e.target === gas) { foot = { id: e.pointerId, on: e.target === gas ? 'gas' : 'brake' }; pedals(); e.preventDefault(); return; }
    if (e.target === horn) { honking = e.pointerId; hooting(true); e.preventDefault(); return; }
    if (e.target.closest('button') || thumb) return;
    e.preventDefault();
    thumb = { id: e.pointerId, from: e.clientX, x: e.clientX };
  };
  const drag = (e) => {
    if (foot?.id === e.pointerId && manual) { // a thumb slides from one pedal to the other
      const a = brake.getBoundingClientRect(), b = gas.getBoundingClientRect(), on = Math.abs(e.clientX - (a.left + a.right) / 2) <= Math.abs(e.clientX - (b.left + b.right) / 2) ? 'brake' : 'gas';
      if (on !== foot.on) { foot.on = on; pedals(); }
    }
    if (thumb?.id !== e.pointerId) return; thumb.x = e.clientX; thumb.from = clamp(thumb.from, thumb.x - FULL, thumb.x + FULL); // the middle comes along, so turning back works at once
  };
  const lift = (e) => { company.unlock(); if (honking === e.pointerId) { honking = null; hooting(false); } if (thumb?.id === e.pointerId) thumb = null; if (foot?.id === e.pointerId) { foot = null; pedals(); } };
  const keydown = (e) => {
    if (box.closest('.carding') || e.ctrlKey || e.metaKey || e.altKey || fight.holds) return; // a fight has the keys: Escape leaves it, not the ride
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); leave(); return; }
    const name = NAMES[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (!name || ride.stage === 'done' || (e.key === ' ' && e.target.closest?.('button') && e.target !== brake && e.target !== gas && e.target !== horn)) return;
    e.preventDefault(); e.stopPropagation(); stir(); company.unlock();
    if (name === 'horn' || (e.key === ' ' && e.target === horn)) { hooting(true); return; }
    keys.add(e.key === ' ' && e.target === gas ? 'fast' : name); // Space on the Gas button is the gas, for whoever goes from button to button
    pedals();
  };
  const keyup = (e) => { const name = NAMES[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (!name) return; if (name === 'horn' || (e.key === ' ' && e.target === horn)) { hooting(false); if (e.key === ' ') e.preventDefault(); return; } keys.delete(name); if (e.key === ' ') { if (e.target === gas) keys.delete('fast'); if (e.target === brake || e.target === gas) e.preventDefault(); } pedals(); };
  const menu = (e) => e.preventDefault();
  box.addEventListener('pointerdown', press); box.addEventListener('contextmenu', menu);
  for (const [name, f] of [['pointermove', drag], ['pointerup', lift], ['pointercancel', lift], ['blur', let_go]]) addEventListener(name, f);
  addEventListener('keydown', keydown, true); addEventListener('keyup', keyup, true);

  /* ---------- people keep off the road you are on ---------- */
  crowd.me.space = (x, z) => {
    const { me } = ride, [u, v] = street.local(x, z);
    if (Math.abs(u - me.u) + Math.abs(v - me.v) > 90) return null;
    const p = route.find(u, v, me.s, 64), [a, b] = route.sides(p.s);
    if (p.off > 12 || p.d < a - 1.5 || p.d > b + 1.5) return null;
    const h = route.at(p.s)[2], way = p.d > b - 0.6 ? 1 : -1, [x0, z0] = street.world(0, 0), [x1, z1] = street.world(-Math.sin(h) * way, Math.cos(h) * way);
    return [x1 - x0, z1 - z0];
  };

  /* ---------- the camera ---------- */
  // Behind and above, higher than any vehicle, so it cannot end up in one. Which way it looks is in sway.js: the horizon stays level.
  function look(dt) {
    const { me } = ride, tall = camera.aspect < 0.8, long = tall ? 6.6 : 5.9, high = tall ? 3.5 : 2.95, fast = still ? 0 : clamp((me.speed - 5) / (FAST - 5), 0, 1), { view, aside } = sway; // it only comes alive above 18 km/h
    if (eye.first) { eye.back = long; eye.gone = 9; }
    eye.first = false;
    eye.back += ((still ? long : long + (me.speed - sway.pull) * 0.12 + fast * 0.5) - eye.back) * (still ? 1 : 1 - Math.exp(-dt * 4));
    eye.up += (clamp(me.away / 1.5, 0, 1) - eye.up) * (1 - Math.exp(-dt * 2.2));
    let back = eye.back + eye.up * 1.3;
    const full = high + eye.up * 1.5 + company.lift * 0.4, UNDER = 2.85; // under: below the crown of a tree
    const place = (b, y = full - eye.low) => { const [x, z] = street.world(me.u - Math.cos(view) * b - Math.sin(view) * aside, me.v - Math.sin(view) * b + Math.cos(view) * aside); return [x, y, z]; };
    const reach = (y) => { for (let b = 0.2; ; b = Math.min(b + 0.3, back)) { if (street.wall(...place(b, y))) return b - 0.3; if (b >= back) return b; } }; // how far back it can be at that height
    // Above whatever is in the way, or below it, whichever leaves it further back
    if (ground) {
      const over = reach(full), under = over < back - 0.2 ? reach(UNDER) : 0, to = under > over + (eye.low > 0.1 ? -0.5 : 0.5) ? Math.max(0, full - UNDER) : 0;
      back = Math.min(to ? under : over, eye.gone + dt * 7); eye.low += clamp(to - eye.low, -dt * 1.8, dt * 6);
      if (back < 0 || street.wall(...place(Math.max(back, 0.2)))) eye.low = to; // no time for that
      while (back > 0.3 && street.wall(...place(back))) back -= 0.1; // something thin between two looks
      back = Math.max(0.2, back); if (street.wall(...place(back))) eye.low = full - 5.1; // shut in: from right above it all
      eye.gone = back; // close at once, and back again little by little
    } else back = Math.max(0.2, reach(full));
    camera.position.set(...place(back));
    const lead = 7 + fast * 2 - eye.up * 2.2, [x, z] = street.world(me.u + Math.cos(view) * lead, me.v + Math.sin(view) * lead);
    camera.fov = (tall ? 66 : 52) + fast * 7;
    camera.lookAt(...fight.aim(camera, [x, tall ? 0.75 : 1.05, z], dt)); // to a fight while it holds, and back
    if (wreck) { const [roll, pitch, yaw] = wreck.shake; if (roll || pitch || yaw) { camera.rotateY(yaw); camera.rotateX(pitch); camera.rotateZ(roll); } }
    camera.updateMatrixWorld();
  }

  /* ---------- drawing ---------- */
  const ROUND = mine.quaternion.clone().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2), tumbled = ROUND.clone(); // from the axes of tumble.js to those of the group
  const frustum = new Frustum(), view = new Matrix4(), ball = new Sphere(new Vector3(), 2.3);
  // away: nobody within so many metres of here, [u, v, metres], for a picture
  function draw(away = null) {
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const most = phone ? 150 : 280, count = Object.fromEntries(Object.keys(fleet).map((k) => [k, 0]));
    const put = (r, m) => m.toArray(r.instanceMatrix.array, r.count++ * 16);
    for (const r of [underMine, ...Object.values(underRest)]) r.count = 0;
    const room = !phone ? Infinity : camera.aspect > 1 ? 10000 : 13000; // triangles for the traffic, the nearest first: a phone held sideways sees a lot of street already
    let left = room;
    const near = [];
    for (const o of ride.cars) {
      const [x, z] = street.world(o.u, o.v), far = Math.hypot(x - camera.position.x, z - camera.position.z);
      if (fleet[o.kind] && far < most && !(away && Math.hypot(o.u - away[0], o.v - away[1]) < away[2])) near.push([far - (o.drawn ? 12 : 0), o, x, z]); // those drawn a moment ago first, so none flickers at the limit
    }
    for (const [, o, x, z] of near.sort((a, b) => a[0] - b[0])) {
      const mesh = fleet[o.kind], cost = mesh.geometry.index.count / 3;
      ball.center.set(x, 1, z);
      const seen = frustum.intersectsSphere(ball);
      o.drawn = seen && left >= cost;
      if (seen && left < cost) continue;
      matrix.makeRotationY(Math.atan2(Math.cos(o.h), Math.sin(o.h))).setPosition(o.v, 0, -o.u);
      if (o.heel) { const w = o.wide * Math.sign(o.heel); matrix.multiply(view.makeTranslation(0, 0, w)).multiply(view.makeRotationX(o.heel)).multiply(view.makeTranslation(0, 0, -w)); } // it is over on two wheels, or on its side
      if (o.dent) { const { long, wide, on, off, lean } = o.dent; matrix.multiply(view.set(1 - long, long * 0.35 * -on, 0, -on * long * o.long, 0, 1 - (long + wide) * 0.25, lean, 0, 0, wide * 0.35 * -off, 1 - wide, -off * wide * o.wide, 0, 0, 0, 1)); } // pushed in where it was hit
      if (o.hitAt > 0 && !still) { const ago = ride.now - o.hitAt; if (ago < 1) { matrix.multiply(view.makeRotationX(Math.sin(ago * 17) * 0.13 * (1 - ago) ** 2)); if (o.hop && ago < 0.45) matrix.elements[13] = Math.sin(ago / 0.45 * Math.PI) * o.hop; } } // it rocks, and hops after a hard one
      put(underRest[o.kind], matrix);
      if (!seen) continue;
      left -= cost;
      mesh.setMatrixAt(count[o.kind]++, matrix);
    }
    let sum = pieces.reduce((t, m) => t + m.geometry.index.count / 3, 0);
    for (const [kind, mesh] of Object.entries(fleet)) { mesh.count = count[kind]; mesh.visible = mesh.count > 0; mesh.instanceMatrix.needsUpdate = true; sum += mesh.count * mesh.geometry.index.count / 3; }
    if (wreck) sum += wreck.draw(manual ? ride.things : null, camera, ride.me.speed / 6);
    lent.drawn(sum + company.triangles);
    const { me } = ride;
    const flat = Math.atan2(Math.cos(me.h), Math.sin(me.h));
    if (me.wreck) { const [u, y, v] = me.wreck.foot; mine.position.set(v, y, -u); mine.quaternion.copy(ROUND).multiply(tumbled.set(...me.wreck.q)); } else { mine.position.set(me.v, me.y, -me.u); mine.rotation.set(0, flat, 0); }
    put(underMine, matrix.makeRotationY(flat).setPosition(me.v, me.wreck ? 0 : me.y, -me.u));
  }
  // It leans out of a bend, dips when it brakes and shakes with its engine (sway.js)
  function lean(dt) {
    const { me } = ride;
    // Thrown: the view does not turn round with it. It looks where you go, slowly, and stays until you stand
    if (me.wreck) { const [a, , b] = me.wreck.speed; facing_ ??= me.wreck.came; if (Math.hypot(a, b) > 2.5) facing_ += clamp(shortest(Math.atan2(b, a) - facing_), -0.7 * dt, 0.7 * dt); } else if (facing_ !== null) { facing_ += clamp(shortest(me.h - facing_), -2.4 * dt, 2.4 * dt); if (Math.abs(shortest(me.h - facing_)) < 0.05) facing_ = null; }
    sway.step(dt, facing_ === null ? me : { ...me, h: facing_ }, route.at(me.s)[2], route.at(me.s + me.speed * 0.4)[2]);
    if (me.wreck) { body.rotation.set(0, 0, 0); body.position.y = 0; wreck.step(dt); return; }
    body.rotation.set(sway.roll, 0, sway.pitch + me.tip);
    body.position.y = sway.lift + company.lift;
    if (wreck) { wreck.step(dt); body.rotation.x += wreck.roll; body.rotation.z += wreck.pitch; body.position.y += wreck.lift; }
    fork.rotation.y += (-clamp(me.steer * 0.42 + me.turning * 0.15, -0.6, 0.6) - fork.rotation.y) * Math.min(1, dt * 12);
  }

  function leave() {
    if (gone) return;
    gone = true;
    let_go();
    box.removeEventListener('pointerdown', press); box.removeEventListener('contextmenu', menu);
    for (const [name, f] of [['pointermove', drag], ['pointerup', lift], ['pointercancel', lift], ['blur', let_go]]) removeEventListener(name, f);
    removeEventListener('keydown', keydown, true); removeEventListener('keyup', keyup, true);
    box.hidden = true; box.replaceChildren(); box.classList.remove('fighting');
    crowd.me.space = null; crowd.cars = [];
    crowd.remove('fare'); crowd.remove('constable');
    const out = ride.stage === 'done' ? street.STANDS.hawa : kerb();
    group.removeFromParent();
    for (const m of Object.values(fleet)) m.dispose();
    bay.geometry.dispose(); bay.material.dispose();
    wreck?.dispose();
    for (const m of pieces) { if (!wreck || m !== pieces[0]) m.geometry.deleteAttribute('position'); m.dispose(); m.geometry.dispose(); }
    company.leave();
    lent.back();
    onLeave(out);
  }
  // A clear spot beside the road, near the auto, looking the way it went
  function kerb() {
    let best = null, most = -Infinity;
    for (const along of [0, 3, -3, 6, -6, 10, -10]) {
      const s = ride.me.s + along, [a] = route.sides(s), [u, v, h] = route.at(s, a - 1.6), n = street.nearest(u, v), [x, z] = street.world(n.u, n.v), others = crowd.within(x, z, 3).reduce((d, p) => Math.min(d, Math.hypot(p.x - x, p.z - z)), 3), free = others - n.off * 2 - Math.abs(along) * 0.05;
      if (free > most) { most = free; best = { u: n.u, v: n.v, turn: worldTurn(h), tilt: 91 }; }
    }
    return best;
  }

  box.hidden = false;
  begin();
  return {
    leave,
    begin,
    focus: () => (box.querySelector('h2') ?? brake).focus({ preventScroll: true }),
    get ride() { return ride; }, get person() { return person; }, get many() { return many; }, get manual() { return manual; }, choose, get hand() { return hand(); }, get sway() { return sway; }, get wreck() { return wreck; }, route, company, levels, ground: open,
    // For a postcard: you across the road from Hawa Mahal, where the auto has stopped
    get you() { const { u, v } = street.STANDS.hawa, [x, z] = street.world(u, v); return { x, y: street.floor(x, z), z }; },
    get turn() { return street.STANDS.hawa.turn; },
    paint() { const { u, v } = street.STANDS.hawa; draw([u, v, 9]); },
    // One step. It places the camera last.
    frame(dt) {
      if (gone) return false;
      if (hold > 0) { hold -= dt; dt *= 0.02; } else if (slow > 0) { slow -= dt; if (!ride.me.wreck) slow = 0; else dt *= SLOWLY + (1 - SLOWLY) * clamp(1 - slow / 0.3, 0, 1); } // the moment of a hit, and the slow motion after a big one
      const { me } = ride, was = ride.stage;
      clock += dt;
      const held = fight.holds, halt = manual ? { manual, steer: 0, halt: true } : { steer: 0, brake: true }; // held: a fight, and the ride stands still. halt: just before it you brake
      const [x0, z0] = street.world(me.u, me.v), people = crowd.within(x0, z0, 22).filter((p) => p !== person).map((p) => street.local(p.x, p.z)), now = fight.due ? halt : hand();
      if (ride.runner !== null) people.push(street.local(person.x, person.z));
      // Nothing moves any more a while after the ride, or when you stand and do nothing in manual
      const idle = manual && Math.abs(me.speed) < 0.01 && !now.gas && !now.brake && !now.halt && !now.steer && !thumb && /pickup|ride/.test(was);
      rested = (was === 'done' || idle) && !held && !fight.due ? rested + dt : 0;
      if (!held && clock > 0.6 && rested < 45) for (let left = Math.min(dt, 0.05); left > 1e-4; left -= 0.026) { const step = Math.min(left, 0.026); const { boxes, more } = was === 'done' ? { boxes: [], more: {} } : along(step); ride.step(step, now, people, boxes, slow > 0 ? { ...more, push: 2.6 } : more); }
      if (wreck) { smashed(); happened(); }
      company.fighting(dt, me, ride.stage);
      if (fight.holds !== fighting) { // it begins: nothing of the ride is on the screen. It ends, maybe by a key between two frames: the bill stays a moment, so nobody talks over it
        fighting = fight.holds; box.classList.toggle('fighting', fighting); hooting(false); // what you hold stays held: gas kept down through it drives on
        if (!fighting) { opening = Math.max(opening, clock + 1.8); brake.focus({ preventScroll: true }); } else { lines = []; words.hidden = true; pending = null; }
      }
      { const r = fight.take(); if (r) settle(r); }
      if (!held) { around(dt, now); wishing(dt); } // the wish and the clock wait
      if (rested >= 45) { if (!rests) { rests = true; company.rest(); } } else if (ride.stage !== 'done') { rests = false; company.drive(held ? 0 : me.speed, held ? 0 : manual ? (now.gas ? 1 : 0) : me.slowing ? 0 : 0.5); }
      passenger(dt);
      lean(Math.min(dt, 0.035));
      const [x, z] = street.world(me.u, me.v);
      if (me.wreck) { const fast = Math.max(0.01, Math.hypot(me.ku, me.kv)), [x1, z1] = street.world(me.u + me.ku / fast, me.v + me.kv / fast), l = Math.hypot(x1 - x, z1 - z); crowd.cars = [[x, z, (x1 - x) / l, (z1 - z) / l, HALF.long, HALF.long, Math.min(15, fast * 1.6)]]; } else { const go = me.speed < 0 ? -1 : 1, [x1, z1] = street.world(me.u + Math.cos(me.h) * go, me.v + Math.sin(me.h) * go), l = Math.hypot(x1 - x, z1 - z); crowd.cars = ground && manual ? [[x, z, (x1 - x) / l, (z1 - z) / l, HALF.long, HALF.wide, Math.min(15, Math.abs(me.speed) * 1.4)]] : []; } // they jump out of your way
      if (rested < 45) nav.carry(x, z, worldTurn(me.h)); // it asks for another frame each time, so not at rest
      look(dt);
      draw();

      // What is said and shown
      if (ride.stage !== stage) {
        stage = ride.stage;
        if (stage === 'board') { note.hidden = true; told.add('start'); company.board(fare.who); if (crash) react('start'); else tell(fare.start); }
        if (stage === 'ride' && wish && manual) announce(`${fare.name} wants: ${wish.goal}.`);
        if (stage === 'done') finish();
      }
      if (stage === 'ride' && !crash) {
        const left = ride.rest;
        for (const [key, from] of [['middle', 235], ['near', 62]]) if (left < from && !told.has(key)) { told.add(key); tell(fare[key]); }
      }
      if (words.hidden ? lines.length : (shown -= dt) <= 0) next();
      if (!held) for (const s of ride.said) { hooter = { from: s.from, left: 1.8 }; hoot.textContent = s.text; }
      if (popped > 0 && (popped -= dt) <= 0) pop.hidden = true;
      if (hooter && (hooter.left -= dt) > 0) pinned(hoot, hooter.from.u, hooter.from.v, 2.1); else { hooter = null; hoot.hidden = true; }
      if (stage === 'pickup' || stage === 'ride') {
        const stop = stage === 'pickup' ? ride.stops.pickup : ride.stops.drop, [a] = route.sides(stop), [u, v, h] = route.at(stop, a - 1.2), text = ride.late || (crash && manual && me.inBay) ? 'Stop!' : `${Math.max(0, Math.round(ride.rest / 5) * 5)} m`;
        bay.visible = manual && !ride.late && Math.abs(ride.rest) < 120;
        if (ride.late && !told.has(stage)) { told.add(stage); if (stage === 'pickup') { note.hidden = true; lines = [{ ...MISSED, who: fare.who, name: fare.name }]; next(); } announce(`You are past it. Stop anywhere.${stage === 'pickup' ? ` The passenger runs after you: ${MISSED.meaning}` : ''}`); }
        if (bay.visible) {
          const [bu, bv] = route.at(stop, a);
          bay.position.set(bv, 0, -bu); bay.rotation.y = -h;
          bay.material.uniforms.tone.value.set(me.inBay ? '#5BD08A' : '#F2B92B');
        }
        if (far.textContent !== text) far.textContent = text;
        const name = ride.late || (crash && manual && me.inBay) ? 'Anywhere is fine' : stage === 'pickup' ? 'Pick up' : 'Hawa Mahal'; if (to.textContent !== name) to.textContent = name;
        goal.textContent = !manual || Math.abs(ride.rest) > 30 ? to.textContent : me.inBay ? 'Stop, anywhere here' : 'Hawa Mahal';
        if (ride.rest < 90 && !ride.late) pinned(goal, u, v, 2.35); else goal.hidden = true;
        company.chart(facing_ === null ? me : { ...me, h: facing_ }, { u, v, kind: stage === 'pickup' ? 'pickup' : 'drop', name: to.textContent, far: far.textContent });
      } else { goal.hidden = true; bay.visible = false; if (stage !== 'done') company.chart(me, null); }
      where.hidden = stage !== 'pickup' && stage !== 'ride';
      if (now.steer) helped += dt;
      if (manual ? clock - said > 12 : helped > 1.6 || clock - said > 14) how.classList.add('gone');
      return rested < 45;
    },
  };
}
