// What the sounds are built from. A voice is one sound while it plays: a few Web Audio nodes that end in `out`, all of them
// known by name so that they can be taken apart again. Times are seconds of the audio clock.
//
// Two rules keep it the same in Safari and Chrome: a level goes up and down only with setTargetAtTime (hit, hold), which starts from
// wherever it is and so never clicks, and a glide is one setValueAtTime with straight lines after it.
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const semis = (n) => 2 ** (n / 12);

// Stretches of noise and the bends of a distortion: made once, kept as long as the page
export function createShelf(ctx, rnd) {
  const kept = {}, rate = ctx.sampleRate;
  const keep = (name, make) => (kept[name] ??= make());
  const buffer = (seconds, fill) => { const b = ctx.createBuffer(1, Math.round(seconds * rate), rate); fill(b.getChannelData(0), rate); return b; };
  return {
    keep, buffer,
    white: () => keep('white', () => buffer(2, (d) => { for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; })),
    pink: () => keep('pink', () => buffer(4, (d) => { // white noise through three slow filters (Paul Kellet's sums)
      let a = 0, b = 0, c = 0;
      const seam = Math.round(rate * 0.1), next = () => { const w = rnd() * 2 - 1; a = 0.99765 * a + w * 0.099; b = 0.963 * b + w * 0.2965; c = 0.57 * c + w * 1.0527; return (a + b + c + w * 0.1848) * 0.2; };
      for (let i = 0; i < d.length; i++) d[i] = next();
      for (let i = 0; i < seam; i++) { const x = i / seam * Math.PI / 2; d[i] = next() * Math.cos(x) + d[i] * Math.sin(x); } // what would come after the end fades into the start: no tick and no gap
    })),
    bend: (much) => keep(`bend${much}`, () => Float32Array.from({ length: 513 }, (_, i) => Math.tanh((i / 256 - 1) * much) / Math.tanh(much))),
  };
}

export function createVoice(ctx, shelf, rnd) {
  const nodes = [], sources = [];
  const add = (node) => { nodes.push(node); return node; };
  const out = add(ctx.createGain());
  const run = (source, from, to) => { source.stop(to); sources.push(add(source)); k.end = Math.max(k.end, to); return source; };
  const k = {
    ctx, shelf, rnd, out, nodes, end: 0,
    between: (a, b) => a + (b - a) * rnd(),
    vary: (x, by = 0.05) => x * (1 + (rnd() * 2 - 1) * by),
    pick: (list) => list[Math.min(list.length - 1, Math.floor(rnd() * list.length))],
    chance: (p) => rnd() < p,

    osc(type, f, from, to) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.start(from); return run(o, from, to); },
    noise(from, to, kind = 'white') { const s = ctx.createBufferSource(); s.buffer = shelf[kind](); s.loop = true; s.start(from, rnd() * 1.9); return run(s, from, to); },
    loop(buffer, from, to) { const s = ctx.createBufferSource(); s.buffer = buffer; s.loop = true; s.start(from); return run(s, from, to); },
    gain(v = 0) { const g = add(ctx.createGain()); g.gain.value = v; return g; },
    filter(type, f, q = 0.7) { const n = add(ctx.createBiquadFilter()); n.type = type; n.frequency.value = f; n.Q.value = q; return n; },
    bend(much) { const n = add(ctx.createWaveShaper()); n.curve = shelf.bend(much); return n; },
    line(...all) { for (let i = 1; i < all.length; i++) all[i - 1].connect(all[i]); return all.at(-1); },

    // Levels: a hit that dies away by itself, and a note that is held for so long
    hit(param, t, peak, up, away) { param.setTargetAtTime(peak, t, up / 3); param.setTargetAtTime(0, t + up, away); },
    hold(param, t, long, level, up = 0.006, down = 0.015) { param.setTargetAtTime(level, t, up); param.setTargetAtTime(0, t + long, down); },
    glide(param, points) { points.forEach(([t, v], i) => (i ? param.linearRampToValueAtTime(v, t) : param.setValueAtTime(v, t))); },
    // An unsteady pitch: slow noise added to a frequency
    shake(param, from, to, much, quick) { const g = k.gain(much); k.line(k.noise(from, to), k.filter('lowpass', quick), g); g.connect(param); },

    // A throat and a mouth: three bands that move. shapes: [time, [f1, f2, f3]] in Hz
    mouth(source, shapes, loud = [1, 0.5, 0.22], q = [5, 9, 11]) {
      const g = k.gain(1);
      loud.forEach((level, i) => {
        const f = k.filter('bandpass', shapes[0][1][i], q[i]);
        k.glide(f.frequency, shapes.map(([t, s]) => [t, s[i]]));
        k.line(source, f, k.gain(level), g);
      });
      return g;
    },
    // Stops it now, without a click
    cut(t, quick = 0.02) {
      out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0, t, quick);
      k.end = Math.min(k.end, t + quick * 7);
      for (const s of sources) try { s.stop(k.end); } catch { /* it has ended */ }
    },
    free() { for (const n of nodes) n.disconnect(); for (const s of sources) try { s.stop(); } catch { /* it has ended */ } nodes.length = sources.length = 0; },
  };
  return k;
}

// Struck metal: a few pitches that do not belong together. strikes: [time, how hard, how long it rings]
export function metal(k, f, ratios, strikes, end, to = k.out) {
  const from = strikes[0][0];
  ratios.forEach((r, i) => {
    const g = k.gain(); k.line(k.osc(i % 2 ? 'sine' : 'triangle', f * r, from, end), g, to);
    for (const [t, hard, ring] of strikes) k.hit(g.gain, t, hard / (1 + i * 0.35), 0.002, ring / (1 + i * 0.4));
  });
}
// A thing that comes to rest: each time sooner than the last
export const spinDown = (t, gap, less, n) => Array.from({ length: n }, () => { const at = t; t += gap; gap *= less; return at; });
