// Talking to somebody, as games do it: you face each other, the camera comes in over your shoulder, they say a line or two, and
// you pick an answer. What is said comes from the person's own file (madan.js). Loaded only when you start talking.
import { Mesh, BufferGeometry, BufferAttribute, MeshLambertMaterial } from '../vendor/three-0.187.0.c1c8ac9e.min.js';

const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);
const shortest = (a) => ((a % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
const style = make('link', { rel: 'stylesheet', href: new URL('talk.css', import.meta.url).href }), styled = new Promise((done) => { style.onload = style.onerror = done; });
const LETTERS = 62; // a second

// How the body goes with the words: the left shoulder and elbow, the right ones, a bow of the head. The faces have no expressions.
const REST = [0.06, 0.3, 0.06, 0.3, 0], SPEAK = [0.34, 1.15, 0.5, 1.2, 0.02];
const GESTURES = {
  namaste: [0.62, 1.95, 0.62, 1.95, 0.2], open: [0.62, 0.95, 0.62, 0.95, -0.04], point: [0.06, 0.3, 1.42, 0.12, -0.08], show: [0.3, 0.6, 0.72, 0.5, 0.3], heart: [0.06, 0.3, 0.56, 2.1, 0.08],
  think: [0.3, 1.5, 0.72, 2.25, 0.14], shake: [0.3, 1.0, 0.3, 1.0, 0.04], nod: [0.34, 1.1, 0.34, 1.1, 0.04], laugh: [0.3, 1.35, 0.3, 1.35, -0.16], give: [1.0, 0.45, 1.0, 0.45, 0.14], stop: [0.06, 0.3, 1.1, 1.05, -0.04], stamp: [0.55, 0.9, 0.7, 1.0, 0.3],
};

// who: their row in who.js. script: their file. person, you: the two on the street. at, you0: where they stand and where you are to
// stand, [x, z]. from: where you came from. last: how it ended before, if it did.
export async function createTalk({ box, scene, camera, who, script, person, you, y, at, spot, from, last = null, reduced, announce, onLeave, onCard }) {
  if (!style.isConnected) document.head.append(style);
  await styled;
  const still = reduced.matches, D = Math.hypot(spot[0] - at[0], spot[1] - at[1]), a = [(at[0] - spot[0]) / D, (at[1] - spot[1]) / D], r = [-a[1], a[0]]; // a: from you to them, r: to your right
  const from3 = (along, side, h) => [spot[0] + a[0] * along + r[0] * side, y + h, spot[1] + a[1] * along + r[1] * side];
  // Others leave the two of you some room, from the road to the shop
  you.space = (x, z) => { const dx = x - spot[0], dz = z - spot[1], on = dx * a[0] + dz * a[1], off = dx * r[0] + dz * r[1]; return on > -3.6 && on < D + 1 && Math.abs(off) < who.keep ? (off < 0 ? [-r[0], -r[1]] : r) : null; };
  let s = script.begin(last), id = '', scenes = script.scenes, stage = 'line', lines = [], n = 0, told = 0, line = null, time = 0, acted = 0, act = null, stirred = 0, gone = false, ending = null, spoke = 0, asked = 0;

  /* ---------- the two of you ---------- */
  const me = { x: from.x, z: from.z, y, turn: from.turn, goal: spot, face: Math.atan2(a[0], a[1]), speed: 0, pace: 1.9 };
  person.own = true; // moved here, not by the crowd
  const homeTurn = person.turn;
  function walkMe(dt) {
    const dx = me.goal[0] - me.x, dz = me.goal[1] - me.z, d = Math.hypot(dx, dz), v = d < 0.03 ? 0 : Math.min(me.pace, d * 5 + 0.2);
    me.speed += (v - me.speed) * (1 - Math.exp(-dt * 10));
    if (d < 0.03) { me.x = me.goal[0]; me.z = me.goal[1]; me.speed = 0; } else { const k = Math.min(1, me.speed * dt / d); me.x += dx * k; me.z += dz * k; }
    const to = d > 0.25 ? Math.atan2(dx, dz) : me.face;
    me.turn += shortest(to - me.turn) * (1 - Math.exp(-dt * 8));
    return me.speed > 0 || Math.abs(shortest(to - me.turn)) > 0.01;
  }
  function gesture(dt) {
    acted += dt;
    const speaking = stage === 'line' && told < (line?.length ?? 0), t = time, g = GESTURES[act] && acted < 2.6 ? GESTURES[act] : speaking ? SPEAK : REST, to = [...g];
    let turn = 0, lean = 0, up = 0;
    if (speaking && !still) { to[0] += Math.sin(t * 5.1) * 0.07; to[1] += Math.sin(t * 4.3) * 0.16; to[2] += Math.sin(t * 4.7 + 1) * 0.09; to[3] += Math.sin(t * 5.9) * 0.2; to[4] += Math.sin(t * 6.1) * 0.05; }
    if (acted < 1.7 && !still) {
      const f = Math.sin(Math.min(1, acted / 1.7) * Math.PI);
      if (act === 'nod') to[4] += Math.sin(acted * 11) * 0.22 * f;
      if (act === 'shake') turn = Math.sin(acted * 9) * 0.42 * f;
      if (act === 'laugh') { up = Math.abs(Math.sin(acted * 13)) * 0.014 * f; lean = -0.07 * f; }
      if (act === 'namaste') lean = 0.13 * f;
      if (act === 'stamp') to[2] += Math.sin(acted * 9) * 0.3 * f;
    }
    if (act === 'show' || act === 'give') lean = 0.07;
    person.act = [to[0], to[1], to[2], to[3], to[4], null, lean];
    person.up = up;
    person.shake = turn;
    const p = Math.atan2(me.x - person.x, me.z - person.z);
    person.turn += shortest(p - person.turn) * (1 - Math.exp(-dt * 5));
    person.lookTo = act === 'think' && acted < 1.6 ? 0.5 : clamp(shortest(p - person.turn), -1, 1);
    person.animate(dt, 0);
  }

  /* ---------- a glass of chai ---------- */
  const glass = (() => {
    const p = [], n = [], i = [], N = 10, rings = [[0, 0.026, 0], [0.012, 0.028, 0], [0.012, 0.028, 1], [0.075, 0.034, 1], [0.075, 0.034, 2], [0.076, 0.002, 2]], c = [[0.8, 0.8, 0.78], [0.62, 0.3, 0.12], [0.5, 0.2, 0.07]], tint = [];
    rings.forEach(([h, w, k], j) => { for (let q = 0; q < N; q++) { const t = q / N * Math.PI * 2; p.push(Math.cos(t) * w, h, Math.sin(t) * w); n.push(k === 2 ? 0 : Math.cos(t), k === 2 ? 1 : 0, k === 2 ? 0 : Math.sin(t)); tint.push(...c[k]); if (j % 2 === 0) { const b = j * N, m = (q + 1) % N; i.push(b + q, b + N + q, b + m, b + m, b + N + q, b + N + m); } } });
    const g = new BufferGeometry();
    for (const [name, list] of [['position', p], ['normal', n], ['color', tint]]) g.setAttribute(name, new BufferAttribute(new Float32Array(list), 3));
    g.setIndex(new BufferAttribute(new Uint16Array(i), 1));
    const m = new Mesh(g, new MeshLambertMaterial({ vertexColors: true }));
    m.position.set(...from3(D * 0.37, 0.31, 0.79));
    m.scale.setScalar(0.001); // there from the start, so its shader is made before it is needed
    scene.add(m);
    return m;
  })();

  /* ---------- the camera ---------- */
  const eyes = who.sight, narrow = () => camera.aspect < 0.8;
  const shots = {
    over: () => (narrow() ? { eye: from3(-1.55, 0.5, 1.78), at: from3(D, 0.06, 0.78), fov: 58 } : { eye: from3(-1.15, 0.78, 1.74), at: from3(D, 0.12, 1.12), fov: 44 }),
    close: () => (narrow() ? { eye: from3(D - 1.75, 0.38, 1.64), at: from3(D, 0.02, 1.12), fov: 50 } : { eye: from3(D - 1.6, 0.5, 1.64), at: from3(D, 0.02, 1.28), fov: 38 }),
    shelf: () => (narrow() ? { eye: from3(-1.35, 0, 2.3), at: from3(D * 0.62, 0, 0.35), fov: 70, alone: true } : { eye: from3(-1.9, 0.3, 2.05), at: from3(D * 0.62, 0, 0.6), fov: 54, alone: true }),
    palace: () => { // over their shoulder, at what they point to
      const dx = eyes[0] - at[0], dz = eyes[2] - at[1], l = Math.hypot(dx, dz), f = [dx / l, dz / l], w = narrow() ? 0.42 : 0.7, back = 1.15;
      return { eye: [at[0] - f[0] * back - f[1] * w, y + 1.86, at[1] - f[1] * back + f[0] * w], at: [at[0] + f[0] * l, y + (narrow() ? 3.5 : 7.5), at[1] + f[1] * l], fov: narrow() ? 68 : 52 };
    },
    away: () => (narrow() ? { eye: from3(-4.6, 1.5, 1.75), at: from3(D, 0.1, 0.55), fov: 60 } : { eye: from3(-4.4, 1.9, 1.75), at: from3(D, 0.2, 1.05), fov: 46 }),
  };
  const walker = () => { camera.updateMatrixWorld(); const m = camera.matrixWorld.elements, eye = camera.position.toArray(); return { eye, at: eye.map((v, k) => v - m[8 + k] * 4), fov: camera.fov }; }; // the view while walking, set anew before each step here
  const first = walker();
  let shot = 'over', was = first, now = first, moved = 0, takes = 1.0;
  function cut(name) {
    if (still && name !== 'palace' && name !== 'away') name = 'over';
    if (name === shot && was !== first) return;
    const far = ['palace', 'shelf', 'away'], jump = still || far.includes(name) || far.includes(shot); // only the two over the shoulder glide
    was = now; shot = name; moved = 0; takes = jump ? 0 : 0.7;
  }
  function look(dt) {
    moved += dt;
    const to = shot === 'home' ? walker() : shots[shot](), k = takes ? smooth(clamp(moved / takes, 0, 1)) : 1, mix = (p, q) => p.map((v, i) => v + (q[i] - v) * k);
    now = { eye: mix(was.eye, to.eye), at: mix(was.at, to.at), fov: was.fov + (to.fov - was.fov) * k };
    camera.position.set(...now.eye); camera.fov = now.fov;
    camera.lookAt(...now.at);
    return k < 1;
  }

  /* ---------- on the screen ---------- */
  const button = (textContent, onclick, className = '') => make('button', { type: 'button', textContent, onclick, className });
  const name = make('p', { className: 'who' }), words = make('div', { className: 'words' }), answers = make('div', { className: 'answers' }), more = button('Next', () => next(), 'more');
  const say = make('section', { className: 'say' }, name, words, answers, more), card = make('section', { className: 'talkcard', hidden: true });
  box.replaceChildren(say, card, button('✕ Leave', () => leave(), 'stop'));
  box.hidden = false;
  const fill = (text) => { const w = script.words(s); return text.replace(/\{(\w+)\}/g, (_, k) => w[k]); };
  const stir = () => { stirred = 0; wake(); };
  let wake = () => {}, shown, later;

  function put(text, mine) {
    line = text; told = 0; spoke = 0;
    shown = make('span'); later = make('span', { className: 'later', textContent: text });
    const p = make('p', { tabIndex: -1 }, shown, later); // a new one each time, so a screen reader reads it when it gets the focus
    name.textContent = mine ? 'You' : who.name;
    say.classList.toggle('mine', mine);
    words.replaceChildren(p);
    answers.replaceChildren();
    more.hidden = mine;
    p.focus({ preventScroll: true });
    if (still) reveal(text.length);
  }
  function reveal(to) {
    told = Math.min(line.length, to);
    const cutAt = told >= line.length ? line.length : line.lastIndexOf(' ', told) + 1; // whole words
    if (shown.textContent.length !== cutAt) { shown.textContent = line.slice(0, cutAt); later.textContent = line.slice(cutAt); }
  }
  // Into a scene. Those with nothing to say only lead on to the next.
  function enter(to) {
    id = to;
    const c = scenes[id];
    c.enter?.(s);
    if (c.go === 'off') { me.goal = [from3(-2.3, 0.5, 0)[0], from3(-2.3, 0.5, 0)[2]]; me.face = Math.atan2(-a[0], -a[1]); }
    if (c.go === 'back') home();
    lines = c.say ?? []; n = 0;
    if (lines.length) speak(); else after();
  }
  const home = () => { me.goal = spot; me.face = Math.atan2(a[0], a[1]); };
  function speak() {
    const [text, how = 'open', where = 'over'] = [].concat(lines[n]);
    stage = 'line'; act = how; acted = 0;
    if (id === 'wait' && n === 1) me.face = Math.atan2(a[0], a[1]); // you turn round when he calls
    cut(where);
    if (id === 'chaiYes' || id === 'chaiFree') glass.scale.setScalar(1.25);
    put(fill(text), false);
  }
  function after() {
    const c = scenes[id];
    if (c.end) finish(c.end);
    else if (c.then) enter(typeof c.then === 'function' ? c.then(s) : c.then);
    else ask(typeof c.ask === 'string' ? scenes[c.ask].ask : c.ask);
  }
  function ask(list) {
    if (document.activeElement === more) words.firstChild.focus({ preventScroll: true });
    stage = 'ask'; more.hidden = true; asked = performance.now();
    answers.replaceChildren(...list.filter(([, , , when]) => !when || when(s)).map(([text, to, change], k) => {
      const b = button('', () => answer(fill(text), to, change));
      b.append(make('kbd', { textContent: String(k + 1), ariaHidden: 'true' }), make('span', { textContent: fill(text) }));
      return b;
    }));
  }
  let going = null;
  function answer(text, to, change) {
    if (stage !== 'ask' || performance.now() - asked < 300) return; // a second tap meant for the line before
    stage = 'you'; stir();
    going = () => { change?.(s); enter(typeof to === 'function' ? to(s) : to); };
    put(text, true);
    if (to === 'walk') act = null;
  }
  // A tap, a click or a key: first the whole line, then the next one
  function next() {
    stir();
    if (stage === 'line') { if (told < line.length) reveal(line.length); else if (++n < lines.length) speak(); else after(); if (stage === 'line' || stage === 'ask') lead(); } else if (stage === 'you') { const f = going; going = null; f?.(); }
  }
  // The last line and its answers come together: no tap in between
  function lead() { if (stage === 'line' && told >= line.length && n === lines.length - 1 && scenes[id].ask) after(); }

  /* ---------- counted here one day: the start, the end and a share ---------- */
  function start() { ending = null; card.hidden = true; say.hidden = false; box.classList.remove('ended'); glass.scale.setScalar(0.001); home(); enter(script.first(s)); }
  function finish(end) {
    stage = 'end'; ending = { id, item: s.item }; act = null;
    cut('over');
    say.hidden = true; box.classList.add('ended');
    const title = make('h2', { textContent: fill(end.title), tabIndex: -1 });
    status.textContent = '';
    card.replaceChildren(title, make('p', { textContent: fill(end.text) }), make('p', { className: 'small', textContent: fill(end.hint) }),
      make('p', { className: 'row' }, button('Talk again', () => { stir(); s = script.begin({ ending: ending.id, item: ending.item }); start(); }, 'main'), ...(navigator.share ? [button('Share', share)] : []), button('Postcard', () => onCard({ line: `With ${who.name}.`, text: `Me and ${who.name} by Hawa Mahal, in the 3D map of Jaipur. Come and talk` })), button('Copy result', copy), button('Leave', () => leave())),
      status, make('p', {}, make('a', { href: '../jaipur-itinerary-3-days/', target: '_blank', rel: 'noopener', textContent: 'See Jaipur in 3 days' })), make('p', { className: 'small', textContent: script.about }));
    shared = fill(end.share);
    card.hidden = false;
    title.focus({ preventScroll: true });
  }
  let shared = '';
  const status = make('p', { className: 'small' });
  status.setAttribute('role', 'status');
  const result = () => `${shared} Talk to him: ${location.origin}${location.pathname}?place=${who.place}`;
  async function share() { try { await navigator.share({ text: result() }); } catch (error) { if (error.name !== 'AbortError') copy(); } }
  async function copy() { try { await navigator.clipboard.writeText(result()); status.textContent = 'Copied.'; } catch { status.textContent = result(); } }

  /* ---------- keys and taps ---------- */
  const keydown = (e) => {
    if (box.closest('.carding') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); leave(); return; }
    if (stage === 'end') return;
    const list = [...answers.children], k = list.indexOf(document.activeElement);
    if (stage === 'ask' && /^[1-4]$/.test(e.key)) { e.preventDefault(); if (!e.repeat) list[e.key - 1]?.click(); return; }
    if (stage === 'ask' && /^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); list[(k + (e.key === 'ArrowDown' ? 1 : k < 0 ? 0 : -1) + list.length) % list.length].focus(); return; }
    if ((e.key === ' ' || e.key === 'Enter' || e.key.toLowerCase() === 'e') && !e.target.closest?.('button, a')) { e.preventDefault(); if (!e.repeat) next(); }
  };
  const tap = (e) => { if (stage !== 'end' && !e.target.closest('button, a')) next(); };
  addEventListener('keydown', keydown, true);
  box.addEventListener('click', tap);

  function leave() { // you step back to where you stood, and the camera with you
    if (gone || stage === 'leaving') return;
    stage = 'leaving'; act = null; time = 0;
    box.hidden = true; box.replaceChildren();
    removeEventListener('keydown', keydown, true); box.removeEventListener('click', tap);
    me.goal = [from.x, from.z]; me.pace = 4.5; me.face = from.turn;
    was = now; shot = 'home'; moved = 0; takes = still ? 0 : 0.7;
    if (still) end(); else stir();
  }
  function end() {
    if (gone) return;
    gone = true;
    removeEventListener('keydown', keydown, true); box.removeEventListener('click', tap);
    box.hidden = true; box.replaceChildren();
    Object.assign(person, { act: null, own: false, shake: 0, up: 0, turn: homeTurn });
    you.space = null;
    scene.remove(glass); glass.geometry.dispose(); glass.material.dispose();
    onLeave(ending);
  }

  start();
  return {
    leave, end, you: me, who,
    set wake(f) { wake = f; },
    focus() { card.querySelector('h2')?.focus({ preventScroll: true }); },
    get alone() { return stage !== 'leaving' && !!shots[shot]?.().alone; }, // you would stand in the way of this view
    get turn() { return Math.atan2(-a[0], -a[1]) * 180 / Math.PI; }, // the way you look at them, as a view's turn
    get state() { return { stage, id, line, told, s, shot, answers: [...answers.children].map((b) => b.lastChild.textContent) }; },
    // One step, after the view is placed. True if there is something new to draw.
    frame(dt) {
      if (gone) return false;
      time += dt; stirred += dt;
      const walking = walkMe(dt), turning = look(dt);
      if (stage === 'line' && told < line.length) { spoke += dt * LETTERS; if (moved > 0.12 || takes === 0) reveal(Math.floor(spoke)); lead(); }
      if (stage === 'you') { spoke += dt; reveal(Math.floor(spoke * LETTERS * 1.4)); if (spoke > 0.55 + line.length * 0.017) next(); }
      gesture(dt);
      you.pose = stage === 'you' && !still ? 'talk' : 'easy';
      if (stage === 'leaving' && !turning && moved > 0.7) { end(); return true; }
      return walking || turning || (stage === 'line' && told < line.length) || stage === 'you' || stirred < 25; // left alone for a while, they stand still
    },
  };
}
