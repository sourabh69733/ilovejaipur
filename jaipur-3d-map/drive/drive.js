// Driving an auto-rickshaw by Hawa Mahal: what you see and what you do. How it moves is in ride.js, the way round in route.js.
// Loaded only when somebody asks for it. While it is open its own traffic is on the road in place of the usual one.
import { Group, InstancedMesh, BufferGeometry, BufferAttribute, Matrix4, Vector3, Sphere, Frustum, Mesh, ShaderMaterial, Color } from '../vendor/three-0.187.0.c1c8ac9e.min.js';
import { createRoute, HALF } from './route.js';
import { createRide, KINDS, FAST, BAY } from './ride.js';
import { createSway } from './sway.js';
import { createWreck } from './wreck.js';
import FARES from './fares.js';
import { createLines } from './lines.js';
import { createWish, TIP } from './wishes.js';

const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), shortest = (a) => ((a % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
const MISSED = 'Hey! HEY! I am back here! Stop!'; // whoever you drove past
const style = make('link', { rel: 'stylesheet', href: new URL('drive.css', import.meta.url).href }), styled = new Promise((done) => { style.onload = style.onerror = done; });
let turnOf = 0, way = null, manual = null; // whose turn it is to ride, the way round, worked out once, and whether you drive all of it yourself: from the start if you can crash. Kept until the page is closed

// crash: whether you can hit things in manual. traffic: how busy the hour is, 0 to 1. wake(): draw again after a rest. onLeave(where): put the page back, you at [u, v, turn, tilt]. onCard(): make a postcard of it
// For what is built next to this. lines: who says what, { begin(who), react(moment, facts) }, as in lines.js. heard(moment, facts): called once for everything that happens, for the sounds:
// near, bump, crash, scrape, broke, stopped, wrongSide, still, arriveGood, arriveBad, with { fast, side, what, victim, at }. outside(dt, me, cars): one step of what else is on the road, gives its boxes (step in ride.js)
export async function createDrive({ crash = false, lines: talk = createLines(), heard = () => {}, outside = () => [], box, stretch, street, camera, canvas, nav, crowd, phone, touch, traffic, reduced, announce, wake, onLeave, onCard }) {
  if (!style.isConnected) document.head.append(style);
  await styled;
  manual ??= crash;
  const still = reduced.matches, route = way ??= createRoute(), many = Math.round((phone ? 52 : 76) * clamp(traffic, 0.45, 1)), lent = stretch.lend(), group = new Group();
  const worldTurn = (h) => { const [x, z] = street.world(Math.cos(h), Math.sin(h)), [x0, z0] = street.world(0, 0); return Math.atan2(-(x - x0), -(z - z0)) * 180 / Math.PI; };
  const facing = (h) => (worldTurn(h) + 180) * Math.PI / 180; // for somebody on foot
  lent.group.add(group);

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
  const eye = { back: 6, first: true };
  let sway;
  const SEAT = -0.62, DOOR = 1.15; // metres behind the middle, and to the kerb side
  function begin() {
    ride = createRide({ route, rnd: Math.random, many, crash, calm: still });
    wreck?.reset(); hold = 0; popped = 0; pop.hidden = true; lastSaid = [-9, 0];
    sway = createSway({ still });
    fare = FARES[turnOf++ % FARES.length]; talk.begin(fare.who); wish = crash ? createWish(fare.who) : null; meter.hidden = true; words.firstChild.textContent = fare.name;
    stage = ''; told = new Set(); lines = []; words.hidden = true; eye.first = true; helped = 0;
    crowd.remove('fare');
    const [a] = route.sides(ride.stops.pickup), [u, v, h] = route.at(ride.stops.pickup, a - 1.75), [x, z] = street.world(u, v);
    crowd.add('fare', { y: 0, people: [[0, x, z, facing(h + Math.PI / 2), { pose: 'hail', y: street.floor(x, z), outfit: fare.outfit }]] });
    person = crowd.list('fare')[0];
    person.own = true;
    box.replaceChildren(goal, hoot, pop, leaveButton, choice, where, meter, words, how, brake, gas);
    explain();
    announce(`You are driving. ${manual ? 'Manual.' : 'Automatic.'} ${how.textContent} Somebody waits for you a little ahead.`);
    brake.focus({ preventScroll: true });
  }
  // Which buttons there are, and what the line at the bottom says
  function explain() {
    how.textContent = manual ? (touch() ? 'Hold Gas, drag with the other thumb to steer. Brake stops, then goes back.' : 'W is gas, A and D steer, Space brakes. S brakes and then goes back.')
      : touch() ? 'Drag left or right to steer. It drives by itself.' : 'A and D steer. It drives by itself. S brakes, W goes faster.';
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
  const tell = (text) => { lines.push(text); };
  /* ---------- what happened (manual, with crashes) ---------- */
  let hold = 0, popped = 0, lastSaid = [-9, 0], scraped = 0; // hold: for how long everything stands still, at the moment of a hit. lastSaid: when, and how much it mattered
  const MATTERS = { crash: 4, broke: 3, bump: 2 };
  // The one place for everything that happens. Whoever wants to speak does, unless somebody just did
  function react(moment, facts = {}) {
    const matters = MATTERS[moment] ?? 1, quiet = ride.stage !== 'ride' || clock - lastSaid[0] < (matters > lastSaid[1] ? 0.8 : 4);
    heard(moment, facts);
    for (const { who, text } of talk.react(moment, { ...facts, quiet })) {
      if (who === 'others' && facts.victim) { hooter = { from: facts.victim, left: 2 }; hoot.textContent = text; } else { lastSaid = [clock, matters]; say(text); }
    }
  }
  const say = (text) => { saying.textContent = text; words.hidden = false; shown = 1.7 + text.length * 0.05; announce(`Passenger: ${text}`); };
  const show = (text, bad = false) => { pop.textContent = text; pop.classList.toggle('bad', bad); pop.hidden = false; popped = 1.3; if (!still) { pop.style.animation = 'none'; void pop.offsetWidth; pop.style.animation = ''; } };
  function happened() {
    const { me } = ride, inMine = (u, v) => [u * Math.cos(me.h) + v * Math.sin(me.h), v * Math.cos(me.h) - u * Math.sin(me.h)]; // ahead and to the right
    for (const e of ride.events.splice(0)) {
      if (ride.stage === 'ride') wish?.happened(e.what, e.fast);
      const from = e.at && inMine(e.at[0] - me.u, e.at[1] - me.v), way = e.n && inMine(...e.n);
      const facts = { fast: e.fast ?? Math.abs(me.speed), at: e.at, side: from ? clamp(from[1], -1, 1) : 0, victim: e.o ?? null }, times = e.times > 1 ? ` x${e.times}` : '';
      if (e.what === 'near') { show(`${e.oncoming ? 'Head-on!' : 'Close!'}${times}  +₹${e.points}`); react('near', facts); }
      if (e.what === 'scrape' && clock - scraped > 0.09 && Math.abs(me.speed) > 1.5) { scraped = clock; wreck.puff(e.at, 2, false, 2); heard('scrape', facts); }
      if (e.what === 'bump') { wreck.puff(e.at, 7, false, 2.5); wreck.jolt(e.fast, way, e.fast > 2.5 ? 0.3 : 0); if (!still && e.fast > 2.5) hold = 0.05; react('bump', facts); }
      if (e.what === 'crash') { wreck.puff(e.at, 26, false, 5); wreck.puff(e.at, 12, true, 3); wreck.jolt(e.fast, way, 0.8); wreck.dent(from, [-way[0], -way[1]], e.fast); if (!still) hold = 0.09; show('Crash!', true); react('crash', facts); }
      if (e.thing) { const heavy = e.thing.kind === 'barricade'; wreck.puff(e.at, 5, true, 2.5); wreck.jolt(heavy ? 4 : 1.2, [1, 0], heavy ? 0.2 : 0); if (heavy) wreck.puff(e.at, 8, false, 3); if (popped < 0.5) show(`+₹${e.points}`); react('broke', { ...facts, what: e.thing.name }); }
      if (e.what === 'hole') { wreck.puff(e.at, 8, true, 2); wreck.jolt(e.fast * 0.6, [1, 0.4], 0.4); react('bump', { ...facts, victim: null }); }
      if (e.what === 'stopped') heard('stopped', { ...facts, what: e.box.kind });
      if (e.what === 'wrong') react('wrongSide', facts);
      if (e.what === 'still') react('still', { ...facts, seconds: 6 });
    }
  }
  // What the passenger wants and how it goes. The first seconds in large letters
  function wishing(dt) {
    const on = !!wish && manual && ride.stage === 'ride';
    if (wish && ride.stage === 'ride') { wish.step(ride.time, ride.rest); for (const mood of wish.news.splice(0)) { if (mood === 'won') { ride.score.points += TIP; show(`${wish.title}! +₹${TIP}`); } if (manual) react(mood, {}); } }
    meter.hidden = !on;
    if (!on) return;
    const fresh = ride.time < 4.5, text = fresh ? wish.goal : `${wish.label}: ${wish.text}`;
    if (wanted.textContent !== text) wanted.textContent = text;
    meter.classList.toggle('new', fresh);
    for (const s of ['won', 'lost']) meter.classList.toggle(s, wish.state === s);
    bar.style.transform = `scaleX(${wish.value.toFixed(3)})`;
  }
  const MANY = { mango: 'mangoes', tomato: 'tomatoes' }, some = (n, one) => `${n} ${n === 1 ? one : MANY[one] ?? `${one}s`}`;
  // For the card at the end: near misses, crashes and what is broken
  function tally() {
    const { near, best, points, crashes, bumps, broken } = ride.score, { dents, bar, roof } = wreck?.damage ?? {};
    if (!near && !crashes && !bumps && !Object.keys(broken).length) return [];
    const rows = [['Earned', `₹${points}`], ['Near misses', near ? `${near}${best > 1 ? `, best row ${best}` : ''}` : 'none'], ['Crashes', `${crashes || 'none'}${bumps ? ` and ${some(bumps, 'bump')}` : ''}`], ['Knocked over', Object.entries(broken).map(([name, n]) => some(n, name)).join(', ') || 'nothing'], ['Your auto', roof ? 'roof loose, back bar hanging, many dents' : bar ? 'back bar hanging, dents' : dents ? 'a dent' : 'not a scratch']];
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
  function finish() {
    const s = Math.round(ride.time), text = s < 60 ? `${s} seconds` : `${Math.floor(s / 60)} min ${s % 60} s`, how = wish && manual ? wish.end() : null, title = make('h2', { textContent: how ? wish.title : 'You are at Hawa Mahal', tabIndex: -1 });
    const button = (textContent, onclick, className = '') => make('button', { type: 'button', textContent, onclick, className });
    let_go();
    for (const mood of wish?.news.splice(0) ?? []) { if (mood === 'won') ride.score.points += TIP; if (manual) talk.react(mood, { quiet: true }); }
    const last = ride.score.crashes ? 'arriveBad' : 'arriveGood', facts = { fare: ride.score.points }, end = talk.react(last, facts).at(-1)?.text ?? fare.end;
    heard(last, facts);
    box.replaceChildren(make('section', { className: 'drivecard' }, title, make('p', { textContent: `“${end}”` }), make('p', { textContent: `${how ? `The wish: ${wish.goal}. ` : ''}The ride took ${text}.` }), ...tally(),
      make('p', { className: 'row' }, button('Again', begin, 'main'), button('Postcard', () => onCard()), button('Leave', leave))));
    title.focus({ preventScroll: true });
  }

  /* ---------- on the screen ---------- */
  const goal = make('p', { className: 'goal', hidden: true }), hoot = make('p', { className: 'hoot', hidden: true }), pop = make('p', { className: 'pop', hidden: true }), leaveButton = make('button', { type: 'button', className: 'stop', textContent: '✕ Leave', onclick: leave });
  const far = make('b'), to = make('span'), where = make('p', { className: 'where' }, far, to), saying = make('span'), words = make('p', { className: 'fare', hidden: true }, make('b', { textContent: 'Passenger' }), saying), wanted = make('span'), bar = make('i'), meter = make('p', { className: 'wish', hidden: true }, wanted, bar);
  const how = make('p', { className: 'how' }), brake = make('button', { type: 'button', className: 'brake', textContent: 'Brake' }), gas = make('button', { type: 'button', className: 'gas', textContent: 'Gas' });
  const automatic = make('button', { type: 'button', textContent: 'Automatic', onclick: () => choose(false) }), byHand = make('button', { type: 'button', textContent: 'Manual', onclick: () => choose(true) }), choice = make('div', { className: 'choice', role: 'group', ariaLabel: 'How the auto drives' }, automatic, byHand);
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
  const keys = new Set(), NAMES = { a: 'left', ArrowLeft: 'left', d: 'right', ArrowRight: 'right', s: 'brake', ArrowDown: 'brake', ' ': 'halt', w: 'fast', ArrowUp: 'fast' };
  let thumb = null, foot = null; // the pointer that steers, and the one on a pedal: { id, on: 'brake' or 'gas' }
  const FULL = touch() ? 62 : 110; // how far you drag for all of it
  const hand = () => {
    const x = thumb ? clamp((thumb.x - thumb.from) / FULL, -1, 1) : 0, keyed = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0);
    const steer = keyed || Math.sign(x) * Math.abs(x) ** 1.25, slow = keys.has('brake') || foot?.on === 'brake', halt = keys.has('halt'), go = keys.has('fast');
    return manual ? { manual, steer, gas: go || foot?.on === 'gas', brake: slow, halt } : { steer, brake: slow || halt, fast: go };
  };
  const pedals = () => { const now = hand(); brake.classList.toggle('on', !!(now.brake || now.halt)); gas.classList.toggle('on', !!now.gas); };
  const let_go = () => { keys.clear(); thumb = foot = null; pedals(); };
  const stir = () => { if (rested > 0 && ride.stage !== 'done') { rested = 0; wake(); } }; // it wakes up when you touch something
  const press = (e) => {
    if (e.button > 0 || ride.stage === 'done') return;
    stir();
    if (e.target === brake || e.target === gas) { foot = { id: e.pointerId, on: e.target === gas ? 'gas' : 'brake' }; pedals(); e.preventDefault(); return; }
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
  const lift = (e) => { if (thumb?.id === e.pointerId) thumb = null; if (foot?.id === e.pointerId) { foot = null; pedals(); } };
  const keydown = (e) => {
    if (box.closest('.carding') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); leave(); return; }
    const name = NAMES[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (!name || ride.stage === 'done' || (e.key === ' ' && e.target.closest?.('button') && e.target !== brake && e.target !== gas)) return;
    e.preventDefault(); e.stopPropagation(); stir();
    keys.add(e.key === ' ' && e.target === gas ? 'fast' : name); // Space on the Gas button is the gas, for whoever goes from button to button
    pedals();
  };
  const keyup = (e) => { const name = NAMES[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (!name) return; keys.delete(name); if (e.key === ' ') { if (e.target === gas) keys.delete('fast'); if (e.target === brake || e.target === gas) e.preventDefault(); } pedals(); };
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
    if (eye.first) eye.back = long;
    eye.first = false;
    eye.back += ((still ? long : long + (me.speed - sway.pull) * 0.12 + fast * 0.5) - eye.back) * (still ? 1 : 1 - Math.exp(-dt * 4));
    let back = eye.back;
    const place = (b) => { const [x, z] = street.world(me.u - Math.cos(view) * b - Math.sin(view) * aside, me.v - Math.sin(view) * b + Math.cos(view) * aside); return [x, high, z]; };
    for (let b = 0.4; b <= back; b += 0.3) if (street.wall(...place(b))) { back = Math.max(0.2, b - 0.4); break; } // up to right above it, when it stands with its back to something
    camera.position.set(...place(back));
    const lead = 7 + fast * 2, [x, z] = street.world(me.u + Math.cos(view) * lead, me.v + Math.sin(view) * lead);
    camera.fov = (tall ? 66 : 52) + fast * 7;
    camera.lookAt(x, tall ? 0.75 : 1.05, z);
    if (wreck) { const [roll, pitch, yaw] = wreck.shake; if (roll || pitch || yaw) { camera.rotateY(yaw); camera.rotateX(pitch); camera.rotateZ(roll); } }
    camera.updateMatrixWorld();
  }

  /* ---------- drawing ---------- */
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
      if (o.hitAt > 0 && !still) { const ago = ride.now - o.hitAt; if (ago < 1) { matrix.multiply(view.makeRotationX(Math.sin(ago * 17) * 0.13 * (1 - ago) ** 2)); if (o.hop && ago < 0.45) matrix.elements[13] = Math.sin(ago / 0.45 * Math.PI) * o.hop; } } // it rocks, and hops after a hard one
      put(underRest[o.kind], matrix);
      if (!seen) continue;
      left -= cost;
      mesh.setMatrixAt(count[o.kind]++, matrix);
    }
    let sum = pieces.reduce((t, m) => t + m.geometry.index.count / 3, 0);
    for (const [kind, mesh] of Object.entries(fleet)) { mesh.count = count[kind]; mesh.visible = mesh.count > 0; mesh.instanceMatrix.needsUpdate = true; sum += mesh.count * mesh.geometry.index.count / 3; }
    if (wreck) sum += wreck.draw(manual ? ride.things : null, camera, ride.me.speed / 6);
    lent.drawn(sum);
    const { me } = ride;
    mine.position.set(me.v, 0, -me.u);
    mine.rotation.y = Math.atan2(Math.cos(me.h), Math.sin(me.h));
    put(underMine, matrix.makeRotationY(mine.rotation.y).setPosition(mine.position));
  }
  // It leans out of a bend, dips when it brakes and shakes with its engine (sway.js)
  function lean(dt) {
    const { me } = ride;
    sway.step(dt, me, route.at(me.s)[2], route.at(me.s + me.speed * 0.4)[2]);
    body.rotation.set(sway.roll, 0, sway.pitch);
    body.position.y = sway.lift;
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
    box.hidden = true; box.replaceChildren();
    crowd.me.space = null;
    crowd.remove('fare');
    const out = ride.stage === 'done' ? street.STANDS.hawa : kerb();
    group.removeFromParent();
    for (const m of Object.values(fleet)) m.dispose();
    bay.geometry.dispose(); bay.material.dispose();
    wreck?.dispose();
    for (const m of pieces) { if (!wreck || m !== pieces[0]) m.geometry.deleteAttribute('position'); m.dispose(); m.geometry.dispose(); }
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
    get ride() { return ride; }, get person() { return person; }, get many() { return many; }, get manual() { return manual; }, choose, get hand() { return hand(); }, get sway() { return sway; }, get wreck() { return wreck; }, route,
    // For a postcard: you across the road from Hawa Mahal, where the auto has stopped
    get you() { const { u, v } = street.STANDS.hawa, [x, z] = street.world(u, v); return { x, y: street.floor(x, z), z }; },
    get turn() { return street.STANDS.hawa.turn; },
    paint() { const { u, v } = street.STANDS.hawa; draw([u, v, 9]); },
    // One step. It places the camera last.
    frame(dt) {
      if (gone) return false;
      if (hold > 0) { hold -= dt; dt *= 0.02; } // the moment of a hit
      const { me } = ride, was = ride.stage;
      clock += dt;
      const [x0, z0] = street.world(me.u, me.v), people = crowd.within(x0, z0, 22).filter((p) => p !== person).map((p) => street.local(p.x, p.z)), now = hand();
      if (ride.runner !== null) people.push(street.local(person.x, person.z));
      // Nothing moves any more a while after the ride, or when you stand and do nothing in manual
      const idle = manual && Math.abs(me.speed) < 0.01 && !now.gas && !now.brake && !now.halt && !now.steer && !thumb && /pickup|ride/.test(was);
      rested = was === 'done' || idle ? rested + dt : 0;
      if (clock > 0.6 && rested < 45) for (let left = Math.min(dt, 0.05); left > 1e-4; left -= 0.026) { const step = Math.min(left, 0.026); ride.step(step, now, people, outside(step, me, ride.cars)); }
      if (wreck) happened();
      wishing(dt);
      passenger(dt);
      lean(Math.min(dt, 0.035));
      const [x, z] = street.world(me.u, me.v);
      if (rested < 45) nav.carry(x, z, worldTurn(me.h)); // it asks for another frame each time, so not at rest
      look(dt);
      draw();

      // What is said and shown
      if (ride.stage !== stage) {
        stage = ride.stage;
        if (stage === 'board') tell(fare.start);
        if (stage === 'ride' && wish && manual) announce(`${fare.name} wants: ${wish.goal}.`);
        if (stage === 'done') finish();
      }
      if (stage === 'ride') {
        const left = ride.rest;
        for (const [key, from] of [['middle', 235], ['near', 62]]) if (left < from && !told.has(key)) { told.add(key); tell(fare[key]); }
      }
      if (lines.length && (shown <= 0 || words.hidden)) { saying.textContent = lines.shift(); words.hidden = false; shown = 2.2 + saying.textContent.length * 0.055; announce(`Passenger: ${saying.textContent}`); }
      else if (!words.hidden && (shown -= dt) <= 0) words.hidden = true;
      for (const s of ride.said) { hooter = { from: s.from, left: 1.8 }; hoot.textContent = s.text; }
      if (popped > 0 && (popped -= dt) <= 0) pop.hidden = true;
      if (hooter && (hooter.left -= dt) > 0) pinned(hoot, hooter.from.u, hooter.from.v, 2.1); else { hooter = null; hoot.hidden = true; }
      if (stage === 'pickup' || stage === 'ride') {
        const stop = stage === 'pickup' ? ride.stops.pickup : ride.stops.drop, [a] = route.sides(stop), [u, v, h] = route.at(stop, a - 1.2), text = ride.late ? 'Stop!' : `${Math.max(0, Math.round(ride.rest / 5) * 5)} m`;
        bay.visible = manual && !ride.late && Math.abs(ride.rest) < 120;
        if (ride.late && !told.has(stage)) { told.add(stage); if (stage === 'pickup') { words.hidden = false; saying.textContent = MISSED; shown = 3.5; } announce(`You are past it. Stop anywhere.${stage === 'pickup' ? ` The passenger runs after you: ${MISSED}` : ''}`); }
        if (bay.visible) {
          const [bu, bv] = route.at(stop, a);
          bay.position.set(bv, 0, -bu); bay.rotation.y = -h;
          bay.material.uniforms.tone.value.set(me.inBay ? '#5BD08A' : '#F2B92B');
        }
        if (far.textContent !== text) far.textContent = text;
        const name = ride.late ? 'Anywhere is fine' : stage === 'pickup' ? 'Pick up' : 'Hawa Mahal'; if (to.textContent !== name) to.textContent = name;
        goal.textContent = !manual || Math.abs(ride.rest) > 30 ? to.textContent : me.inBay ? 'Stand still here' : 'Stop in the box';
        if (ride.rest < 90 && !ride.late) pinned(goal, u, v, 2.35); else goal.hidden = true;
      } else { goal.hidden = true; bay.visible = false; }
      where.hidden = stage !== 'pickup' && stage !== 'ride';
      if (now.steer) helped += dt;
      if (manual ? clock - said > 12 : helped > 1.6 || clock - said > 14) how.classList.add('gone');
      return rested < 45;
    },
  };
}
