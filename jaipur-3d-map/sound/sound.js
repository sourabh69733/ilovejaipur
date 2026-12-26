// The sound of the ride. Made in code while it plays: no recordings, no downloads, nothing stored.
//
//   const sound = createSound();
//   button.onclick = () => sound.unlock();        // from the first tap. Before it, everything below does nothing, but on Android any tap on the page will do
//   sound.set(false)                               // the mute. set(true) from a tap also unlocks
//   sound.engine(speed, gas)                       // metres a second and 0 to 1, every frame of the ride
//   sound.street(hour, busy)                       // 0 to 24 and 0 to 1, every frame or a few times a second
//   sound.play('crash', { loud: 0.8, side: -0.3 }) // loud 0 to 1, side -1 (left) to 1 (right). The names are in SOUNDS, desk.js
//   sound.play('horn', { hold: true }).stop()      // your horn for as long as it is pressed
//   sound.play('band', { loud, side })             // every frame while the procession is about: one band, which comes nearer and goes
//   sound.play('band', { loud, side, beat })       // beat 0 to 1, as events/ gives it: the band plays on the beat of the dancers
//   sound.play('slide', { loud })                  // every frame while the auto slides on its side, quieter as it slows down
//   sound.play('scooters', { count: 7, every: 0.2 }) // a row that falls, and seconds from one to the next. count also for chairs and pots
//   sound.play('horn-stuck')                       // after a crash. stop() if somebody pulls the wire
//   sound.say({ who, text, devanagari, lang })     // a line, spoken by the device (speech.js). The next one cuts it off. on: false if nobody can
//   sound.speaks                                   // whether there is a voice for it. If not, leave the bubble longer
//   sound.voice = 'speech'                         // or 'blips', the old talk-* sounds, which are silent otherwise, or 'off'
//   sound.rest()                                   // silence at once. The next call of engine, street or play wakes it
//
// Engine and street stop by themselves about a second after nobody asks for them any more, and the audio hardware is let go soon after.
//
// Safari on iPhone starts sound only from a finger that lifts (touchend, pointerup, click) or a key, and takes it away for a call or
// another app ("interrupted"). So after unlock() every later tap tries again if it should be playing and is not. The ring switch of the
// phone mutes it, as it does any web page that has not asked to play like a music app. That is meant.
// The spoken lines: reports say that Safari is silent then too, and on iOS 27.2.1 a line does not even begin (bugs.webkit.org 333519). It
// has not been tried on a real iPhone. 'ambient' below asks for just that: to obey the switch, and to leave the music of others alone.
import { createDesk } from './desk.js';
import { createSpeech, person } from './speech.js';

const TICK = 120, LINGER = 4000; // ms between looks at the desk, and how long it stays awake with nothing to do
const NONE = Object.freeze({ on: false, end: 0, set() {}, stop() {} });

export function createSound({ rnd = Math.random, voice = 'speech', note } = {}) {
  let ctx = null, desk = null, on = true, timer = 0, waking = 0, idle = 0;
  const running = () => ctx?.state === 'running', speech = createSpeech({ note, hush: (on) => desk?.hush(on) });
  function wake() {
    waking = performance.now();
    // Safari can refuse, or never answer. The next tap tries again
    ctx.resume()?.catch?.(() => {});
    timer ||= setInterval(tick, TICK); idle = waking;
  }
  function sleep() { speech.stop(); doze(); }
  function doze() { // a spoken line needs no audio clock, so it goes on
    clearInterval(timer); timer = 0; waking = 0;
    desk?.clear();
    if (ctx && ctx.state !== 'closed') ctx.suspend()?.catch?.(() => {});
  }
  function tick() {
    if (!running()) { if (performance.now() - waking > 1500) doze(); return; }
    desk.tick();
    if (desk.busy) idle = performance.now(); else if (performance.now() - idle > LINGER) doze();
  }
  // Chrome on Android needs no tap of its own for this, any tap on the page before will do. The ride unlocks only when a finger lifts, and
  // whoever holds the gas from the start would not hear the first lines
  const open = () => { if (!ctx && /Android/i.test(navigator.userAgent) && navigator.userActivation?.hasBeenActive) api.unlock(); };
  // May it be heard now? A sound asked for while the clock stands still would come late, all of them at once
  function ready() {
    open();
    if (!ctx || !on || document.hidden) return false;
    if (running() && timer) return true;
    if (!timer) wake();
    return performance.now() - waking < 400;
  }
  function again() { if (ctx && on && !document.hidden && voice === 'speech') speech.prime(); if (ctx && on && !document.hidden && !running() && (timer || ctx.state === 'interrupted')) wake(); }

  const api = {
    get on() { return on; }, // not muted
    get unlocked() { return !!ctx; },
    get playing() { return running() && !!desk?.busy; },
    get count() { return desk?.count ?? { voices: 0, nodes: 0 }; },
    unlock() {
      if (!on || document.hidden) return;
      if (!ctx) {
        const Context = window.AudioContext ?? window.webkitAudioContext; if (!Context) return;
        try { ctx = new Context(); } catch { return; } // no sound card, or too many pages that play
        desk = createDesk(ctx, rnd);
        try { navigator.audioSession.type = 'ambient'; } catch { /* only Safari has it */ }
        const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); s.connect(ctx.destination); s.start(); // an iPhone is awake once something has played from a tap
        for (const type of ['touchend', 'pointerup', 'click', 'keydown']) addEventListener(type, again, { capture: true, passive: true });
        document.addEventListener('visibilitychange', () => { if (document.hidden) sleep(); });
        addEventListener('pagehide', sleep);
        ctx.addEventListener('statechange', () => { if (ctx.state === 'interrupted') desk.clear(); });
      }
      if (!running() || !timer) wake();
      if (voice === 'speech') speech.prime();
    },
    set(want) { on = !!want; if (on) this.unlock(); else sleep(); return on; },
    play(name, how) { return ready() && (voice === 'blips' || !name.startsWith?.('talk-')) ? desk.play(name, how) : NONE; },
    // who: a name of speech.js, anybody else gets a voice too. text: as in the bubble. devanagari: the same, if it is there. lang: 'en' for English
    say(line) {
      if (voice === 'blips') return this.play(`talk-${person(line.who).blip ?? 'passenger'}`, { chars: line.text?.length, loud: line.loud });
      open();
      return voice === 'speech' && ctx && on && !document.hidden ? speech.say(line) : NONE;
    },
    get speaks() { return on && voice === 'speech' && speech.speaks; },
    get speaking() { return speech.busy; },
    plan: (line) => speech.plan(line), // which voice would say it, for the test page
    get voice() { return voice; },
    set voice(want) { if (!['speech', 'blips', 'off'].includes(want)) throw new Error(`No voice is called ${want}`); speech.stop(); voice = want; },
    engine(speed, gas) { if (ready()) desk.engine(speed, gas); },
    street(hour, busy) { if (ready()) desk.street(hour, busy); },
    rest() { sleep(); },
  };
  return api;
}
