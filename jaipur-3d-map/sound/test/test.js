// A button for every sound. Not linked from anywhere, and not for search engines.
import { createSound } from '../sound.js';
import { SOUNDS } from '../desk.js';
import { LINES, SCENES, act } from './scenes.js';
import { voiceCheck } from './voice.js';

const $ = (id) => document.getElementById(id), value = (id) => +$(id).value, told = [], sound = createSound({ note: (what, detail) => told.forEach((f) => f(what, detail)) });
window.sound = sound; // for the check
voiceCheck(sound, told);
const pressed = (b, on) => b.setAttribute('aria-pressed', String(on)), is = (b) => b.getAttribute('aria-pressed') === 'true';
let scene = '', from = 0, going = 0, bandFrom = 0, seen = new Set();
const show = (name) => { scene = name; for (const id in SCENES) pressed($(id), id === name); };

for (const name of Object.keys(SOUNDS)) {
  if (name === 'horn' || name === 'band' || name.startsWith('talk-')) continue;
  const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.dataset.play = name;
  b.onclick = () => { sound.unlock(); sound.play(name, { loud: value('loud'), side: value('side') }); };
  $('all').append(b);
}
for (const line of Object.values(LINES)) {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = `${line.who}: ${line.text}`; b.dataset.say = line.who;
  b.onclick = () => { sound.unlock(); $('by').textContent = sound.say({ ...line, loud: value('loud') }).by ?? 'nobody'; };
  $('people').append(b);
}
$('voice').onchange = () => { sound.unlock(); sound.voice = $('voice').value; };
let held = null;
const press = () => { sound.unlock(); held?.stop(); held = sound.play('horn', { hold: true }); }, lift = () => { sound.unlock(); if (held && !held.on && sound.on) sound.play('horn'); held?.stop(); held = null; }; // on a phone the first press is only heard when the finger lifts
$('horn').onpointerdown = press; for (const type of ['pointerup', 'pointercancel', 'blur']) addEventListener(type, lift);
$('horn').onclick = (e) => { if (!e.detail) { sound.unlock(); sound.play('horn'); } }; // from the keyboard
$('mute').onclick = () => { sound.set(!sound.on); pressed($('mute'), !sound.on); };
$('rest').onclick = () => { $('engine').checked = $('street').checked = false; show(''); pressed($('band'), false); sound.rest(); };
for (const id of ['engine', 'street']) $(id).onchange = () => sound.unlock();
for (const id in SCENES) $(id).onclick = () => { show(scene === id ? '' : id); from = performance.now(); seen = new Set(); sound.unlock(); };
$('band').onclick = () => { const on = !is($('band')); pressed($('band'), on); bandFrom = performance.now(); sound.unlock(); if (!on) sound.play('band', { loud: 0 }); };

setInterval(() => {
  const now = performance.now();
  for (const id of ['speed', 'gas', 'hour', 'busy', 'loud', 'side']) $(`${id}-is`).textContent = value(id).toFixed(id === 'speed' || id === 'hour' ? 1 : 2);
  const t = (now - from) / 1000;
  if (scene) { act(sound, SCENES[scene], t, seen); if (t > SCENES[scene].long) show(''); }
  if (scene === 'ride') {
    const stop = t % 14 > 11.5, v = Math.max(0, t < 1 ? 0 : t > 33.6 && t < 36 ? 0 : 7.5 + 2.5 * Math.sin(t * 0.4) - (stop ? 6 : 0));
    going += (v - going) * 0.06; $('speed').value = going; $('gas').value = v > going ? 0.85 : 0.1;
    sound.engine(value('speed'), value('gas')); sound.street(value('hour'), value('busy'));
  } else {
    if ($('engine').checked) sound.engine(value('speed'), value('gas'));
    if ($('street').checked) sound.street(value('hour'), value('busy'));
  }
  const beat = now / 600 % 1; $('beat').textContent = is($('band')) && beat < 0.25 ? '●' : '○'; // the dancers
  if (is($('band'))) { const t = (now - bandFrom) / 30000; if (t >= 1) { pressed($('band'), false); sound.play('band', { loud: 0 }); } else sound.play('band', { loud: 0.04 + 0.96 * Math.sin(Math.PI * t) ** 2, side: -Math.cos(Math.PI * t) * 0.8, beat }); }
  $('speaks').textContent = sound.speaks ? 'There is a voice on this device' : sound.on && sound.voice === 'speech' ? 'No voice on this device for them' : 'No voice wanted';
  const { voices, nodes } = sound.count;
  $('state').textContent = !sound.on ? 'Muted' : !sound.unlocked ? 'Tap any sound to begin' : `${sound.playing ? 'Playing' : 'Quiet'}: ${voices} sounds, ${nodes} audio parts`;
}, 33);
