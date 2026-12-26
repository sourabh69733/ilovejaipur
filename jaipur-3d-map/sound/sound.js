// The sound of the ride. Made in code while it plays: no recordings, no downloads, nothing stored.
//
//   const sound = createSound();
//   button.onclick = () => sound.unlock();        // from the first tap. Before it, everything below does nothing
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
//   sound.play('talk-uncle', { chars: 30 })        // as long as the line in the bubble
//   sound.rest()                                   // silence at once. The next call of engine, street or play wakes it
//
// Engine and street stop by themselves about a second after nobody asks for them any more, and the audio hardware is let go soon after.
//
// Safari on iPhone starts sound only from a finger that lifts (touchend, pointerup, click) or a key, and takes it away for a call or
// another app ("interrupted"). So after unlock() every later tap tries again if it should be playing and is not. The ring switch of the
// phone mutes it, as it does any web page that has not asked to play like a music app. That is meant.
import { createDesk } from './desk.js';

const TICK = 120, LINGER = 4000; // ms between looks at the desk, and how long it stays awake with nothing to do
const NONE = Object.freeze({ on: false, end: 0, set() {}, stop() {} });

export function createSound({ rnd = Math.random } = {}) {
  let ctx = null, desk = null, on = true, timer = 0, waking = 0, idle = 0;
  const running = () => ctx?.state === 'running';
  function wake() {
    waking = performance.now();
    // Safari can refuse, or never answer. The next tap tries again
    ctx.resume()?.catch?.(() => {});
    timer ||= setInterval(tick, TICK); idle = waking;
  }
  function sleep() {
    clearInterval(timer); timer = 0; waking = 0;
    desk?.clear();
    if (ctx && ctx.state !== 'closed') ctx.suspend()?.catch?.(() => {});
  }
  function tick() {
    if (!running()) { if (performance.now() - waking > 1500) sleep(); return; }
    desk.tick();
    if (desk.busy) idle = performance.now(); else if (performance.now() - idle > LINGER) sleep();
  }
  // May it be heard now? A sound asked for while the clock stands still would come late, all of them at once
  function ready() {
    if (!ctx || !on || document.hidden) return false;
    if (running() && timer) return true;
    if (!timer) wake();
    return performance.now() - waking < 400;
  }
  function again() { if (ctx && on && !document.hidden && !running() && (timer || ctx.state === 'interrupted')) wake(); }

  return {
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
        const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); s.connect(ctx.destination); s.start(); // an iPhone is awake once something has played from a tap
        for (const type of ['touchend', 'pointerup', 'click', 'keydown']) addEventListener(type, again, { capture: true, passive: true });
        document.addEventListener('visibilitychange', () => { if (document.hidden) sleep(); });
        addEventListener('pagehide', sleep);
        ctx.addEventListener('statechange', () => { if (ctx.state === 'interrupted') desk.clear(); });
      }
      if (!running() || !timer) wake();
    },
    set(want) { on = !!want; if (on) this.unlock(); else sleep(); return on; },
    play(name, how) { return ready() ? desk.play(name, how) : NONE; },
    engine(speed, gas) { if (ready()) desk.engine(speed, gas); },
    street(hour, busy) { if (ready()) desk.street(hour, busy); },
    rest() { sleep(); },
  };
}
