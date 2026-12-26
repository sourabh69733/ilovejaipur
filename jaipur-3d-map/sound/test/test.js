// A button for every sound. Not linked from anywhere, and not for search engines.
import { createSound } from '../sound.js';
import { SOUNDS } from '../desk.js';

const $ = (id) => document.getElementById(id), value = (id) => +$(id).value, sound = createSound();
window.sound = sound; // for the check
const pressed = (b, on) => b.setAttribute('aria-pressed', String(on)), is = (b) => b.getAttribute('aria-pressed') === 'true';
let rideFrom = 0, going = 0, bandFrom = 0, seen = new Set();

for (const name of Object.keys(SOUNDS)) {
  if (name === 'horn' || name === 'band') continue;
  const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.dataset.play = name;
  b.onclick = () => { sound.unlock(); sound.play(name, { loud: value('loud'), side: value('side') }); };
  $('all').append(b);
}
let held = null;
const press = () => { sound.unlock(); held?.stop(); held = sound.play('horn', { hold: true }); }, lift = () => { sound.unlock(); if (held && !held.on && sound.on) sound.play('horn'); held?.stop(); held = null; }; // on a phone the first press is only heard when the finger lifts
$('horn').onpointerdown = press; for (const type of ['pointerup', 'pointercancel', 'blur']) addEventListener(type, lift);
$('horn').onclick = (e) => { if (!e.detail) { sound.unlock(); sound.play('horn'); } }; // from the keyboard
$('mute').onclick = () => { sound.set(!sound.on); pressed($('mute'), !sound.on); };
$('rest').onclick = () => { $('engine').checked = $('street').checked = false; for (const id of ['ride', 'band']) pressed($(id), false); sound.rest(); };
for (const id of ['engine', 'street']) $(id).onchange = () => sound.unlock();
$('ride').onclick = () => { const on = !is($('ride')); pressed($('ride'), on); rideFrom = performance.now(); seen = new Set(); sound.unlock(); };
$('band').onclick = () => { const on = !is($('band')); pressed($('band'), on); bandFrom = performance.now(); sound.unlock(); if (!on) sound.play('band', { loud: 0 }); };

// A minute of what may happen: [second, sound, how]
const RIDE = [[0.5, 'tip', { loud: 0.6 }], [2, 'talk-passenger', { chars: 30 }], [5, 'horn-scooter', { loud: 0.7, side: -0.5 }], [6, 'near', { side: -0.8 }], [7, 'talk-driver', { chars: 24, side: -0.6 }], [9, 'horn'], [11, 'horn-truck', { loud: 0.8, side: 0.4 }], [14, 'tyres'], [14.5, 'crate'], [14.7, 'fruit', { side: 0.4 }], [15.5, 'talk-uncle', { chars: 40, side: 0.5 }], [19, 'cow', { loud: 0.8 }], [21, 'horn'], [21.4, 'horn'], [22, 'cow'], [24, 'talk-aunty', { chars: 34 }],
  [28, 'pigeons', { side: 0.6 }], [30, 'horn-bus', { loud: 0.9, side: -0.4 }], [32, 'scrape', { side: -0.6 }], [33, 'tyres'], [33.6, 'crash'], [35, 'talk-police', { chars: 30 }], [35.2, 'whistle', { loud: 0.7 }], [38, 'coins'], [41, 'monkey', { side: -0.4 }], [43, 'dog', { side: 0.6, loud: 0.7 }], [46, 'horn-bulb'], [48, 'horn-car', { side: 0.7, loud: 0.8 }], [50, 'near', { side: 0.7 }], [52, 'talk-boy', { chars: 22 }], [57, 'tip']];
setInterval(() => {
  const now = performance.now();
  for (const id of ['speed', 'gas', 'hour', 'busy', 'loud', 'side']) $(`${id}-is`).textContent = value(id).toFixed(id === 'speed' || id === 'hour' ? 1 : 2);
  if (is($('ride'))) {
    const t = (now - rideFrom) / 1000, stop = t % 14 > 11.5, v = Math.max(0, t < 1 ? 0 : t > 33.6 && t < 36 ? 0 : 7.5 + 2.5 * Math.sin(t * 0.4) - (stop ? 6 : 0));
    going += (v - going) * 0.06; $('speed').value = going; $('gas').value = v > going ? 0.85 : 0.1;
    sound.engine(value('speed'), value('gas')); sound.street(value('hour'), value('busy'));
    RIDE.forEach(([at, name, how], i) => { if (t >= at && !seen.has(i)) { seen.add(i); sound.play(name, how); } });
    if (t > 60) pressed($('ride'), false);
  } else {
    if ($('engine').checked) sound.engine(value('speed'), value('gas'));
    if ($('street').checked) sound.street(value('hour'), value('busy'));
  }
  if (is($('band'))) { const t = (now - bandFrom) / 30000; if (t >= 1) { pressed($('band'), false); sound.play('band', { loud: 0 }); } else sound.play('band', { loud: 0.04 + 0.96 * Math.sin(Math.PI * t) ** 2, side: -Math.cos(Math.PI * t) * 0.8 }); }
  const { voices, nodes } = sound.count;
  $('state').textContent = !sound.on ? 'Muted' : !sound.unlocked ? 'Tap any sound to begin' : `${sound.playing ? 'Playing' : 'Quiet'}: ${voices} sounds, ${nodes} audio parts`;
}, 33);
