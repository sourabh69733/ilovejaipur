// Flying a kite from the promenade at Jal Mahal: the start, the one control, what you are told, and the end. Loaded only when somebody asks for it.
import { Vector3 } from '../vendor/three-0.187.0.c1c8ac9e.min.js';
import { createFlight, LONG, GUST, KITES } from './flight.js';
import { createSky, OTHERS, reach } from './sky.js';

// The one place for the festival's date. The line goes by itself once the day is over. Take it out here if the date changes.
const FESTIVAL = { until: '2027-01-15T00:00+05:30', text: 'The kite festival is here at Jal Mahal on 14 January 2027.' };
const RAD = Math.PI / 180;
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const shortest = (from, to) => ((to - from) % 360 + 540) % 360 - 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const style = make('link', { rel: 'stylesheet', href: new URL('kite.css', import.meta.url).href }), styled = new Promise((done) => { style.onload = style.onerror = done; });

// turn: the way to the palace. onLeave(): put the page back. onCard(metres): make a postcard of it
export async function createGame({ box, scene, camera, canvas, nav, me, reduced, announce, night, turn, onLeave, onCard }) {
  if (!style.isConnected) document.head.append(style);
  await styled;
  const still = reduced.matches, sky = createSky({ camera, canvas, still }), hand = new Vector3();
  scene.add(sky.group);
  // People keep out of the picture: a box from behind the camera to the railing, as wide as the view is there. ahead and aside: from you
  const wide = Math.tan(camera.fov / 2 * RAD) * camera.aspect * 9 + 1.5, look = [-Math.sin(turn * RAD), -Math.cos(turn * RAD)];
  me.space = (x, z) => { const dx = x - nav.me.x, dz = z - nav.me.z, ahead = dx * look[0] + dz * look[1], aside = -dx * look[1] + dz * look[0]; return ahead > -5 && ahead < 9 && Math.abs(aside) < wide ? (aside < 0 ? [look[1], -look[0]] : [-look[1], look[0]]) : null; };
  let flight = createFlight(), stage = 'ready', holding = false, byTap = false, time = 0, tilt = null, passed = 0, shown = '', shine = 0, paint = () => {}, praised = null, praise = '', helped = still;

  /* ---------- counted here one day: the three moments ---------- */
  function begin() {
    flight = createFlight(); stage = 'flying'; passed = 0; shown = praise = ''; praised = null; shine = 0; pull(false);
    show(play);
    puller.focus({ preventScroll: true });
    announce(`${byTap ? 'Press Space to pull, and again to let go' : 'Hold Space to pull, let go to give string'}. ${LONG} seconds.`);
  }
  function finish() {
    stage = 'done'; pull(false);
    const metres = Math.round(flight.best);
    result.textContent = `Your kite climbed to ${metres}\u00a0m`;
    beaten.textContent = passed ? `Higher than ${passed === OTHERS.length ? `all ${passed}` : `${passed} of the ${OTHERS.length}`} other kites over the lake.` : 'Hold in the calm, and let go just as a gust comes.';
    copied.textContent = '';
    show(end);
    result.focus({ preventScroll: true });
  }
  const words = () => `My kite climbed to ${Math.round(flight.best)} m over Jal Mahal in Jaipur. Fly one too: ${location.origin}${location.pathname}?place=jal-mahal`;
  async function share() {
    try { await navigator.share({ text: words() }); } catch (error) { if (error.name !== 'AbortError') copy(); }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(words()); copied.textContent = 'Copied.'; } catch { copied.textContent = words(); } // then it can be copied by hand
  }

  /* ---------- on the screen ---------- */
  const button = (textContent, onclick, className = '') => make('button', { type: 'button', textContent, onclick, className });
  const way = button('Tap instead of holding', () => { byTap = !byTap; way.setAttribute('aria-pressed', String(byTap)); pull(false); });
  way.setAttribute('aria-pressed', 'false');
  const ready = make('section', { className: 'kitecard' },
    make('h2', { textContent: 'Fly a kite', tabIndex: -1 }),
    make('p', {}, make('b', { textContent: 'Gust: let go.' }), ' The cotton string runs out and the kite climbs.'),
    make('p', {}, make('b', { textContent: 'Calm: hold.' }), ' Your pull keeps it up. Let go just as the gust comes, and it jumps.'),
    make('p', { className: 'small', textContent: `See how high it gets in ${LONG} seconds. Hold anywhere on the screen, or the Space key.` }),
    make('p', { className: 'row' }, button('Start', begin, 'main'), way, button('Not now', leave)));
  const metres = make('b'), rising = make('i'), left = make('span'), passing = make('p', { className: 'passing' }), wave = make('canvas');
  const puller = button('', null, 'puller');
  const play = make('div', { className: 'kiteplay' },
    make('p', { className: 'metres' }, metres, rising, left), button('✕ Stop', leave, 'stop'), make('div', { className: 'kitelow' }, passing, wave, puller));
  for (const e of [metres.parentNode, passing, wave]) e.setAttribute('aria-hidden', 'true'); // said in words instead, now and then
  const result = make('h2', { tabIndex: -1 }), beaten = make('p'), copied = make('p', { className: 'small' });
  copied.setAttribute('role', 'status');
  const end = make('section', { className: 'kitecard' }, result, beaten,
    ...(Date.now() < Date.parse(FESTIVAL.until) ? [make('p', { textContent: FESTIVAL.text })] : []),
    make('p', { className: 'row' }, button('Fly again', begin, 'main'), ...(navigator.share ? [button('Share', share)] : []), button('Postcard', () => onCard(Math.round(flight.best))), button('Copy result', copy), button('Back', leave)), copied,
    make('p', {}, make('a', { href: '../best-time-to-visit-jaipur/', target: '_blank', rel: 'noopener', textContent: 'Best time to visit Jaipur' })));
  const show = (part) => box.replaceChildren(part);
  show(ready);
  box.hidden = false;
  ready.firstChild.focus({ preventScroll: true });

  /* ---------- the one control ---------- */
  function pull(on) {
    holding = on && stage === 'flying';
    puller.textContent = holding ? (byTap ? 'Pulling. Tap to let go' : 'Pulling') : byTap ? 'Tap to pull' : 'Hold to pull';
    puller.setAttribute('aria-pressed', String(holding));
    puller.classList.toggle('on', holding);
  }
  const ours = (e) => stage === 'flying' && (e.target === puller || !e.target.closest?.('button, a'));
  const press = (e) => { if (!ours(e) || e.button > 0) return; e.preventDefault(); pull(byTap ? !holding : true); };
  const free = () => { if (!byTap) pull(false); };
  const keydown = (e) => {
    if (box.closest('.carding')) return; // the postcard is over it
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); leave(); return; }
    if (e.key === ' ' && ours(e)) { e.preventDefault(); if (!e.repeat) pull(byTap ? !holding : true); }
  };
  const keyup = (e) => { if (e.key === ' ' && ours(e)) { e.preventDefault(); free(); } }; // or the button would count it as a click too
  puller.addEventListener('click', (e) => { if (!e.detail) { helped = true; pull(!holding); } }); // Enter, or a screen reader's own press: on and off
  const away = () => pull(false), menu = (e) => e.preventDefault();
  box.addEventListener('pointerdown', press);
  for (const [name, f] of [['pointerup', free], ['pointercancel', free], ['blur', away]]) addEventListener(name, f);
  addEventListener('keydown', keydown, true); addEventListener('keyup', keyup, true);
  document.addEventListener('visibilitychange', away);
  box.addEventListener('contextmenu', menu);

  // The wind that is coming, as a wave that moves to the line "now". What to do is written in it.
  const pen = wave.getContext('2d');
  function drawWave() {
    const w = wave.clientWidth, h = wave.clientHeight, k = Math.min(2, devicePixelRatio), t = flight.t, NOW = 0.2, SPAN = 5;
    if (!w) return;
    if (wave.width !== Math.round(w * k)) { wave.width = Math.round(w * k); wave.height = Math.round(h * k); }
    pen.setTransform(k, 0, 0, k, 0, 0);
    pen.clearRect(0, 0, w, h);
    const timeAt = (x) => t + (x / w - NOW) * SPAN, topAt = (x) => h - 8 - flight.windAt(timeAt(x)) * (h - 18);
    const words = helped || byTap ? 1 : clamp((23 - t) / 4, 0, 1); // they fade once you know the colours, but not for who may need them
    pen.font = "600 15px 'DM Sans', system-ui, sans-serif"; pen.textAlign = 'center'; pen.textBaseline = 'middle';
    for (let x = 0; x < w;) {
      const gust = flight.windAt(timeAt(x)) >= GUST, from = x;
      pen.beginPath(); pen.moveTo(x, h);
      for (; x <= w && flight.windAt(timeAt(x)) >= GUST === gust; x += 2) pen.lineTo(x, topAt(x));
      pen.lineTo(x, topAt(Math.min(x, w))); pen.lineTo(x, h); pen.closePath();
      pen.fillStyle = gust ? '#B8445A' : '#E3C9A4'; pen.fill();
      const start = Math.max(from, w * NOW); // written after the line, never across it
      if (words && x - start > 50) { pen.globalAlpha = words; pen.fillStyle = gust ? '#FFF6E9' : '#4B1727'; pen.fillText(gust ? 'let go' : 'hold', (start + x) / 2, gust ? h * 0.6 : h * 0.42); pen.globalAlpha = 1; }
    }
    pen.fillStyle = '#4B1727'; pen.fillRect(w * NOW - 1.5, 0, 3, h);
  }

  function tell(text, good = false) { passing.textContent = text; passing.classList.toggle('good', good); passing.classList.remove('new'); void passing.offsetWidth; passing.classList.add('new'); }

  let gone = false;
  function leave() {
    if (gone) return;
    gone = true;
    for (const [name, f] of [['pointerup', free], ['pointercancel', free], ['blur', away]]) removeEventListener(name, f);
    removeEventListener('keydown', keydown, true); removeEventListener('keyup', keyup, true);
    document.removeEventListener('visibilitychange', away);
    box.removeEventListener('pointerdown', press); box.removeEventListener('contextmenu', menu);
    box.hidden = true; box.replaceChildren();
    me.pose = 'easy'; me.space = null;
    sky.dispose();
    onLeave();
  }

  return {
    leave, turn,
    paint: (tall) => paint(tall), // once more, for a picture that many pixels high
    focus: () => result.focus({ preventScroll: true }),
    get state() { return { stage, holding, height: flight.height, best: flight.best, t: flight.t, wind: flight.wind, windIn: (s) => flight.windAt(flight.t + s), release: flight.release, shine, next: flight.windAt(flight.t + 0.3), passed }; },
    // One step, before the view is moved. It turns the view so that the kite and the palace are both in it.
    frame(dt) {
      if (gone) return false;
      time += dt;
      if (stage !== 'ready') flight.step(dt, holding);
      if (stage === 'flying' && flight.over) finish();
      const { height, pull: tight, wind, t } = flight, rise = Math.atan2(height, reach(height)) / RAD, narrow = camera.aspect < 0.8;
      const to = still ? 99 : 96.5 + clamp(rise * 0.1, 0, 3.5), aside = narrow ? 0 : -4; // hardly up at all, or the railing would hide the palace
      tilt = tilt === null || still ? to : tilt + (to - tilt) * (1 - Math.exp(-dt * 2));
      if (nav.foot && !nav.flying) {
        const now = nav.look(), ease = still ? 1 : 1 - Math.exp(-dt * 3);
        nav.gaze(now.turn + shortest(now.turn, turn + aside) * ease, now.tilt + (tilt - now.tilt) * ease);
        nav.me.turn = turn;
        me.pose = tight > 0.5 ? 'haul' : 'string';
      }
      const a = turn * RAD, { x, y, z } = nav.me;
      hand.set(x - Math.sin(a) * 0.42 + Math.cos(a) * 0.1, y + 1.62 - tight * 0.14, z - Math.cos(a) * 0.42 - Math.sin(a) * 0.1);
      const half = Math.atan(Math.tan(camera.fov / 2 * RAD) * camera.aspect) / RAD;
      shine = Math.max(0, shine - dt * 0.75);
      paint = (tall) => sky.draw({ shine, time, height, pull: tight, wind, hand, base: y, turn, half: Math.min(34, half), night: night(), tall });
      paint();

      if (stage === 'flying') {
        const text = `${Math.round(height)}`, secs = Math.max(0, Math.ceil(LONG - t));
        metres.textContent = `${text} m`;
        rising.textContent = flight.speed + flight.jump > 0.5 ? '▲' : flight.speed < -0.4 ? '▼' : '';
        left.textContent = `${secs} s left`;
        while (passed < OTHERS.length && flight.best > KITES[passed]) tell(`Above the ${OTHERS[passed++][0]} kite`);
        const r = flight.release;
        if (r && r !== praised) { // how well timed that was
          praised = r;
          praise = r.good > 0.75 ? 'Great release' : r.good > 0.45 ? 'Good release' : '';
          if (praise) { shine = r.good; tell(`${praise}, up ${Math.round(r.metres)} m`, true); } else if (Math.abs(r.off) < 1.6) tell(r.off < 0 ? 'A little early' : 'A little late');
        }
        const next = flight.windAt(t + 1.4) >= GUST ? 'Let go' : 'Hold'; // said a moment before, as saying it takes time
        if (next !== shown && t > 1) { shown = next; announce(`${praise ? `${praise}. ` : ''}${next}. ${text} metres.`); praise = ''; }
        drawWave();
      }
      return true;
    },
  };
}
