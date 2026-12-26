// The mixing desk: who may play, how loud, and one road out with a limiter at the end. It works on any audio clock, also on one
// that runs faster than real time (tools/3d-tiles/check-sound.mjs). When it may be heard at all is in sound.js.
import { clamp, createShelf, createVoice } from './kit.js';
import { createEngine } from './engine.js';
import { createHum } from './hum.js';
import horns from './horns.js';
import hits from './hits.js';
import wrecks from './wrecks.js';
import footpath from './footpath.js';
import fight from './fight.js';
import beings from './beings.js';
import band from './band.js';

// make: builds it. level: brings all of them to about the loudness they should have (measured by tools/3d-tiles/check-sound.mjs). rank: who stays when
// it gets crowded. most: how many of it at once. gap: seconds before it may come again. fresh: does not wear off when repeated.
// stays: asked for again while it plays, it goes on and moves. linger: seconds it goes on after nobody asks. duck: engine and street step back
// for it, to this share. group: one of these at a time.
// close: right beside you, so the houses do not answer
export const SOUNDS = { ...horns, ...hits, ...wrecks, ...footpath, ...fight, ...beings, ...band };
export const MOST = 8; // at once, without engine and street
const LEVELS = { engine: 0.26, hum: 0.06 }, TRIM = 0.6, CEILING = 0.82, HUSH = 0.6;
const number = (x, or) => (Number.isFinite(x) ? x : or), DUMB = Object.freeze({ on: false, end: 0, set() {}, stop() {} });

export function createDesk(ctx, rnd = Math.random) {
  const shelf = createShelf(ctx, rnd), voices = [], worn = new Map(), last = new Map(), unknown = new Set(), fixed = [];
  const add = (node) => { fixed.push(node); return node; };
  const bus = add(ctx.createGain()), bed = add(ctx.createGain()), under = add(ctx.createGain()), low = add(ctx.createBiquadFilter()), limit = add(ctx.createDynamicsCompressor()), trim = add(ctx.createGain()), lid = add(ctx.createWaveShaper());
  const wall = add(ctx.createDelay(0.5)), back = add(ctx.createGain()), dull = add(ctx.createBiquadFilter()), again = add(ctx.createGain()); // the houses across the road answer
  low.type = 'highpass'; low.frequency.value = 45;
  for (const [name, value] of Object.entries({ threshold: -9, knee: 6, ratio: 14, attack: 0.002, release: 0.16 })) limit[name].value = value;
  // Whatever gets past the limiter is rounded off below the ceiling: nothing can come out louder than that
  lid.curve = Float32Array.from({ length: 1025 }, (_, i) => { const x = (i / 512 - 1) * 2, a = Math.abs(x), knee = 0.6; return Math.sign(x) * (a < knee ? a : knee + (CEILING - knee) * Math.tanh((a - knee) / (CEILING - knee))); });
  trim.gain.value = TRIM * 0.5; // the curve above is for -2 to 2
  wall.delayTime.value = 0.13; dull.type = 'lowpass'; dull.frequency.value = 1500; back.gain.value = 0.12; again.gain.value = 0.2;
  bed.connect(under); under.connect(low); bus.connect(low); low.connect(limit); limit.connect(trim); trim.connect(lid); lid.connect(ctx.destination);
  bus.connect(back); back.connect(dull); dull.connect(wall); wall.connect(low); wall.connect(again); again.connect(wall);

  // loud goes from 0 to 1, and what is far is dull as well as quiet
  const open = (loud) => 500 + 15000 * loud ** 1.3;
  function start(name, what, { loud, side }, to, make) {
    const k = createVoice(ctx, shelf, rnd), t = ctx.currentTime + 0.012, tone = ctx.createBiquadFilter(), pan = ctx.createStereoPanner();
    k.nodes.push(tone, pan);
    tone.type = 'lowpass'; tone.Q.value = 0.5; tone.frequency.value = open(loud); pan.pan.value = side;
    k.out.gain.value = loud * what.level; k.line(k.out, tone, pan, to);
    const part = make(k, t);
    return { name, what, k, tone, pan, part, asked: t, began: t };
  }
  const drop = (v) => { const i = voices.indexOf(v); if (i >= 0) voices.splice(i, 1); v.k.free(); };
  const cut = (v, quick) => { v.cut = true; v.k.cut(ctx.currentTime, quick); };
  const move = (v, { loud, side }) => {
    const now = ctx.currentTime; if (v.cut) return;
    if (loud !== undefined && loud !== v.loud) { v.loud = loud; v.k.out.gain.setTargetAtTime(loud * v.what.level * v.wear, now, 0.08); v.tone.frequency.setTargetAtTime(open(loud), now, 0.08); }
    if (side !== undefined && side !== v.side) { v.side = side; v.pan.pan.setTargetAtTime(side, now, 0.05); }
  };
  const handle = (v) => ({ get on() { return !v.cut && voices.includes(v); }, get end() { return v.k.end; }, set: ({ loud, side } = {}) => move(v, { loud: loud === undefined ? loud : clamp(number(loud, 1), 0, 1), side: side === undefined ? side : clamp(number(side, 0), -1, 1) }), stop: () => { if (!v.cut) cut(v, v.what.stays ? 0.12 : 0.02); } });

  /* ---------- engine and street, which go on for as long as somebody asks ---------- */
  let motor = null, hum = null, around = { hour: 12, busy: 0.5 }, gasWas = 0, tuned = -1;
  const lay = (name, make) => { const v = start(name, { level: LEVELS[name] }, { loud: 1, side: 0 }, bed, make); v.k.out.gain.value = 0; v.k.out.gain.setTargetAtTime(LEVELS[name], ctx.currentTime, 0.15); return v; };
  const leave = (v) => { v.k.cut(ctx.currentTime, 0.15); voices.push(Object.assign(v, { cut: true, what: { level: 1, rank: -1 } })); return null; };

  const desk = {
    get busy() { return voices.length > 0 || !!motor || !!hum; },
    get count() { return { voices: voices.filter((v) => !v.cut).length, nodes: fixed.length + [...voices, motor, hum].reduce((n, v) => n + (v ? v.k.nodes.length : 0), 0) }; },
    play(name, { loud = 1, side = 0, ...how } = {}, far = false) { // how: what this one sound can be told: hold, chars, count, every, beat
      const what = SOUNDS[name], now = ctx.currentTime;
      if (!what) { if (!unknown.has(name)) console.warn(`no sound called ${name}`); unknown.add(name); return DUMB; }
      loud = clamp(number(loud, 1), 0, 1); side = clamp(number(side, 0), -1, 1);
      const same = voices.filter((v) => !v.cut && (v.name === name || (what.group && v.what.group === what.group)));
      if (what.stays && same[0]) { if (loud < 0.01) cut(same[0], 0.25); else { same[0].asked = now; same[0].k.follow?.(how.beat); move(same[0], { loud, side }); } return handle(same[0]); }
      if (loud < 0.01 || now - (last.get(name) ?? -9) < (what.gap ?? 0.07)) return DUMB;
      const rank = far ? 0 : what.rank, playing = voices.filter((v) => !v.cut);
      if (same.length >= (what.most ?? 2)) { if (far) return DUMB; cut(same[0]); } else if (playing.length >= MOST) {
        const least = playing.reduce((a, b) => (b.rank < a.rank ? b : a)); // the least important, and of those the oldest
        if (least.rank > rank) return DUMB;
        cut(least);
      }
      last.set(name, now);
      // The same thing again and again gets quieter, down to a half, and is itself again after some seconds
      const w = worn.get(name) ?? { much: 0, at: now }, much = w.much * Math.exp((w.at - now) / 5), wear = what.fresh || far ? 1 : 0.5 + 0.5 * 0.82 ** much;
      if (!far) worn.set(name, { much: much + 1, at: now });
      const v = start(name, { ...what, level: what.level * wear }, { loud, side }, what.close ? low : bus, (k, t) => what.make(k, t, how));
      Object.assign(v, { what, rank, loud, side, wear }); voices.push(v);
      if (what.duck) { const p = bed.gain; p.cancelScheduledValues(now); p.setTargetAtTime(what.duck, now, what.duck < 0.5 ? 0.015 : 0.05); p.setTargetAtTime(1, v.k.end, 0.25); }
      return handle(v);
    },
    engine(speed = 0, gas = 0) {
      const now = ctx.currentTime; speed = number(speed, 0); gas = clamp(number(+gas, 0), 0, 1);
      motor ??= lay('engine', createEngine); motor.asked = now;
      if (gasWas > 0.6 && gas < 0.2 && Math.abs(speed) > 5 && rnd() < 0.25) desk.play('backfire', { loud: 0.8 });
      gasWas = gas;
      if (now - tuned >= 0.05 || now < tuned) { tuned = now; motor.part.set(speed, gas, now); }
    },
    street(hour = 12, busy = 0.5) {
      around = { hour: ((number(hour, 12) % 24) + 24) % 24, busy: clamp(number(busy, 0.5), 0, 1) };
      hum ??= lay('hum', createHum); hum.asked = ctx.currentTime; hum.part.set(around.hour, around.busy, ctx.currentTime);
    },
    // Engine and street under a spoken line
    hush(on) { under.gain.setTargetAtTime(on ? HUSH : 1, ctx.currentTime, on ? 0.05 : 0.25); },
    // A few times a second: takes away what has ended, lets the band play on, hoots far away
    tick() {
      const now = ctx.currentTime;
      for (const v of [...voices]) { if (!v.cut) { v.k.more?.(now, now - v.asked < 1); if (v.what.linger && now - v.asked > v.what.linger) cut(v, 0.09); } if (now > v.k.end + 0.05) drop(v); }
      if (motor && now - motor.asked > 1.2) motor = leave(motor);
      if (hum && now - hum.asked > 1.2) hum = leave(hum);
      const far = hum?.part.far(now, around.hour, around.busy);
      if (far) desk.play(far[0], { loud: far[1], side: far[2] }, true);
    },
    clear() { for (const v of [...voices, motor, hum]) if (v) v.k.free(); voices.length = 0; motor = hum = null; tuned = -1; gasWas = 0; last.clear(); worn.clear(); for (const { gain } of [bed, under]) { gain.cancelScheduledValues(0); gain.value = 1; } },
  };
  return desk;
}
