// Listens to the sounds of the ride (jaipur-3d-map/sound/) by numbers, in Chrome: is each one there, not too loud, over when it should
// be, does nothing pile up in two minutes of riding, what does it cost, and is it silent when it has to be. Numbers cannot tell whether
// a cow sounds like a cow, or a spoken line is funny. Nothing is spoken aloud here: every line is made silent first. To hear it open jaipur-3d-map/sound/test/ and listen.
//
//   node tools/3d-tiles/check-sound.mjs               everything, the parts at the same time, about half a minute
//   node tools/3d-tiles/check-sound.mjs sounds        one part only: sounds, ride, page or talk
//   node tools/3d-tiles/check-sound.mjs sounds cow    only the sounds with "cow" in their name
//
// Needs Node 22 and Google Chrome.
import { browser, check, main, wait, click, BASE } from './browser.mjs';

const [part, only = ''] = process.argv.slice(2), does = (name) => !part || part === name, PAGE = `${BASE}sound/test/`, CEILING = 0.83;
// How loud each should be, in LUFS over its loudest 0.4 s, and seconds from the first sound to the last
const SHOULD = {
  horn: [-19, 0.1, 0.8], 'horn-car': [-20, 0.2, 1.2], 'horn-scooter': [-21, 0.1, 1.1], 'horn-bulb': [-20, 0.2, 1.2], 'horn-truck': [-18, 0.9, 1.9], 'horn-bus': [-18, 0.9, 2],
  tyres: [-21, 0.3, 1.3], scrape: [-21, 0.2, 1], crate: [-19, 0.1, 1.2], fruit: [-21, 0.4, 1.7], near: [-21, 0.3, 0.9], coins: [-25, 0.15, 1.1], tip: [-21, 0.4, 1.8], backfire: [-18, 0.05, 0.8],
  cow: [-19, 1, 2.6], dog: [-20, 0.3, 2.4], monkey: [-21, 0.4, 2.1], pigeons: [-25, 0.9, 2.6], whistle: [-23, 0.6, 1.5], band: [-17, 4.2, 5.8],
  crash: [-13, 1.2, 3.2], topple: [-14, 0.6, 2.2], slide: [-17, 0.5, 1.3], scooters: [-15, 1.2, 4], railing: [-17, 0.8, 2], 'horn-stuck': [-20, 4.5, 6.9],
  kerb: [-16, 0.3, 1.2], chairs: [-19, 0.4, 1.6], pots: [-19, 0.3, 1.8], cloth: [-21, 0.3, 0.9], steel: [-20, 0.8, 2.6], 'fruit-roll': [-24, 0.9, 2.3], splash: [-19, 0.5, 1.6],
  'chappal-slap': [-17, 0.1, 0.9], 'chappal-fly': [-20, 0.3, 0.8], 'crowd-comes': [-21, 1.9, 3.4], 'crowd-ooh': [-19, 0.9, 2.2], 'crowd-roar': [-16, 1.9, 3.4], 'crowd-laugh': [-18, 1.2, 4], 'dhol-win': [-16, 1.1, 2.9], 'trumpet-loss': [-19, 1.5, 2.9],
  ...Object.fromEntries(['passenger', 'uncle', 'aunty', 'driver', 'police', 'boy'].map((who) => [`talk-${who}`, [-20, 0.4, 3.4]])),
};

// In the page: a clock that runs as fast as it can, and an ear made of sums
const TOOLS = `
  const { createDesk, SOUNDS, MOST } = await import('${BASE}sound/desk.js'), RATE = 48000, dB = (x) => 10 * Math.log10(x + 1e-12);
  const dice = (a) => () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  // step(desk, t) is called every so many seconds
  async function record(seconds, seed, step, every = 0.1) {
    const ctx = new OfflineAudioContext(2, seconds * RATE, RATE), desk = createDesk(ctx, dice(seed));
    for (let t = every; t < seconds - 0.01; t += every) { const at = t; ctx.suspend(at).then(() => { step(desk, at); desk.tick(); ctx.resume(); }); }
    step(desk, 0);
    const from = performance.now(), sound = await ctx.startRendering();
    return { desk, ms: performance.now() - from, L: sound.getChannelData(0), R: sound.getChannelData(1) };
  }
  const biquad = (x, [b0, b1, b2, a1, a2]) => { const y = new Float32Array(x.length); let p = 0, q = 0, r = 0, s = 0; for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * p + b2 * q - a1 * r - a2 * s; q = p; p = x[i]; s = r; r = v; y[i] = v; } return y; };
  const ear = (x) => biquad(biquad(x, [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585]), [1, -2, 1, -1.99004745483398, 0.99007225036621]); // ITU-R BS.1770 at 48 kHz
  const above = (x, f) => { const w = 2 * Math.PI * f / RATE, c = Math.cos(w), a = Math.sin(w) / 1.4142, n = 1 + a, k = [(1 + c) / 2 / n, -(1 + c) / n, (1 + c) / 2 / n, -2 * c / n, (1 - a) / n]; return biquad(biquad(x, k), k); };
  // The mean square of both sides in steps of 0.1 s, and the loudest 0.4 s
  function loudness(L, R) {
    const n = RATE / 10, m = Math.floor(L.length / n), e = Array(m).fill(0);
    for (let k = 0; k < m; k++) { for (let i = k * n; i < (k + 1) * n; i++) e[k] += L[i] * L[i] + R[i] * R[i]; e[k] /= n; }
    const w = e.slice(0, -3).map((_, i) => (e[i] + e[i + 1] + e[i + 2] + e[i + 3]) / 4);
    return { most: -0.691 + dB(Math.max(...w)), all: w.map((x) => -0.691 + dB(x)) };
  }
  const peak = (x, from = 0) => { let p = 0; for (let i = Math.floor(from * RATE); i < x.length; i++) p = Math.max(p, Math.abs(x[i])); return p; };
  const squashed = (x) => { let n = 0; for (const v of x) if (Math.abs(v) > 0.61) n++; return n / x.length; };`;

const SOUND = (name, how) => `${TOOLS}
  const long = /band|stuck/.test('${name}') ? 9 : 5, out = [];
  for (let seed = 1; seed <= 6; seed++) {
    let end = 0, left = 0;
    const { L, R, desk } = await record(long, seed, (d, t) => { if (!t) end = d.play('${name}', ${JSON.stringify(how ?? {})}).end; left = d.count.voices; });
    let first = 0, last = L.length - 1; const p = Math.max(peak(L), peak(R)), quiet = p * 0.01; while (first < last && Math.abs(L[first]) < quiet) first++; while (last > first && Math.abs(L[last]) < quiet) last--;
    const heard = loudness(ear(L), ear(R)).most, phone = loudness(ear(above(L, 400)), ear(above(R, 400))).most;
    let up = 0; for (let i = first + 1; i <= last; i++) if (L[i - 1] < 0 !== L[i] < 0) up++;
    out.push({ heard, phone, peak: p, squashed: squashed(L), long: (last - first) / RATE, end: end || long, tail: dB(peak(L, Math.min(long - 0.2, (end || 9) + 1)) ** 2), left, nodes: desk.count.nodes, edges: up / ((last - first) / RATE) / 2, first: first / RATE });
  }
  return out;`;

async function sounds(b, names) {
  const lines = [];
  for (const name of names) {
    const [loud, short, long] = SHOULD[name], all = await b.run(SOUND(name)), mean = (key) => all.reduce((s, o) => s + o[key], 0) / all.length, least = (key) => Math.min(...all.map((o) => o[key])), most = (key) => Math.max(...all.map((o) => o[key]));
    lines.push(`${name.padEnd(16)}${mean('heard').toFixed(1).padEnd(8)}${`${least('heard').toFixed(1)} to ${most('heard').toFixed(1)}`.padEnd(18)}${most('peak').toFixed(2).padEnd(7)}${`${least('long').toFixed(2)} to ${most('long').toFixed(2)} s`.padEnd(17)}${(mean('phone') - mean('heard')).toFixed(1)}`);
    check(least('heard') > -40, `${name}: silent`);
    check(Math.abs(mean('heard') - loud) <= 1.5 && most('heard') - least('heard') < 7, `${name}: ${mean('heard').toFixed(1)} LUFS (${least('heard').toFixed(1)} to ${most('heard').toFixed(1)}), should be about ${loud}`);
    check(most('peak') < CEILING && most('squashed') < 0.01, `${name}: too loud, peak ${most('peak').toFixed(2)}, ${(most('squashed') * 100).toFixed(1)}% rounded off`);
    check(least('long') >= short && most('long') <= long, `${name}: ${least('long').toFixed(2)} to ${most('long').toFixed(2)} s long, should be ${short} to ${long}`);
    check(most('tail') < -60 && !most('left'), `${name}: does not end, ${most('tail').toFixed(0)} dB a second after its end`);
    check(all.every((o) => o.first < 0.09), `${name}: comes ${(most('first') * 1000).toFixed(0)} ms late`);
    check(mean('phone') - mean('heard') > -9, `${name}: hardly there on the small speaker of a phone`);
    check(new Set(all.map((o) => o.heard.toFixed(3))).size > 3, `${name}: the same every time`);
  }
  return lines;
}

// Two minutes of a ride that is much too full, as fast as Chrome can work it out
const RIDE = `${TOOLS}
  const rnd = dice(77), names = Object.keys(SOUNDS).filter((n) => n !== 'band'), long = 128; let next = 1, voices = 0, nodes = 0, crowded = 0, after = 0, plays = 0;
  const empty = createDesk(new OfflineAudioContext(2, RATE, RATE)).count.nodes;
  const { L, R, ms, desk } = await record(long, 5, (d, t) => {
    if (t < 120) {
      const v = Math.max(0, 6 + 5 * Math.sin(t * 0.5)); d.engine(v, Math.cos(t * 0.5) > 0 ? 1 : 0); d.street(17 + t / 30, 0.9);
      if (t > next) { next = t + rnd() * 1.3; d.play(names[Math.floor(rnd() * names.length)], { loud: 0.4 + rnd() * 0.6, side: rnd() * 2 - 1, chars: 25 }); plays++; }
      if (t > 40 && t < 75) d.play('band', { loud: Math.sin((t - 40) / 35 * Math.PI), side: -Math.cos((t - 40) / 35 * Math.PI) });
      if (Math.abs(t - 100) < 0.02) for (const n of names) { d.play(n, {}); plays++; } // everything at once
    }
    voices = Math.max(voices, d.count.voices); if (t < 99.9 || t > 101) nodes = Math.max(nodes, d.count.nodes); else crowded = Math.max(crowded, d.count.nodes); after = d.count.nodes;
  }, 0.05);
  const heard = loudness(ear(L), ear(R));
  return { ms, long, voices, MOST, nodes, crowded, after, empty, plays, peak: Math.max(peak(L), peak(R)), squashed: squashed(L), heard: heard.most, middle: heard.all.slice(0, 1190).sort((a, b) => a - b)[595], tail: dB(peak(L, 126) ** 2) };`;
const LEVEL = (what) => `${TOOLS} const { L, R } = await record(9, 3, (d) => { ${what} }, 0.05); const all = loudness(ear(L), ear(R)).all.slice(40).sort((a, b) => a - b); return { heard: all[Math.floor(all.length / 2)], phone: loudness(ear(above(L, 400)), ear(above(R, 400))).all.slice(40).sort((a, b) => a - b)[Math.floor(all.length / 2)] };`;
const tidy = async (b) => { for (let i = 0; i < 3; i++) { await b.send('HeapProfiler.collectGarbage'); await wait(150); } };

// Other programs on this computer make everything slower, so a plain sum of 16 tones is timed right after it, and that is the measure
const TONES = `const ctx = new OfflineAudioContext(2, 480000, 48000); for (let i = 0; i < 16; i++) { const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = 100 + i * 9; g.gain.value = 0.01; f.frequency.setValueAtTime(300, 0); f.frequency.linearRampToValueAtTime(3000, 10); o.connect(f); f.connect(g); g.connect(ctx.destination); o.start(); } const from = performance.now(); await ctx.startRendering(); return performance.now() - from;`;
async function timed(b, js, times = 3) { const all = []; for (let i = 0; i < times; i++) { const o = await b.run(js), tones = await b.run(TONES); all.push({ ...o, tones }); } return { ...all[0], ms: Math.min(...all.map((o) => o.ms)), tones: Math.min(...all.map((o) => o.tones)) }; }
async function ride(b) {
  const lines = [];
  for (const [name, what, from, to] of [['engine, standing', 'd.engine(0, 0)', -36, -27], ['engine, half speed', 'd.engine(5, 0.4)', -31, -23], ['engine, flat out', 'd.engine(10, 1)', -28, -21], ['street, noon', 'd.street(12, 0.6)', -46, -34], ['street, 7 pm', 'd.street(19, 1)', -44, -32], ['street, 2 at night', 'd.street(2, 0.05)', -58, -36]]) {
    const o = await b.run(LEVEL(what)); lines.push(`${name.padEnd(22)}${o.heard.toFixed(1)} LUFS, on a phone speaker ${(o.phone - o.heard).toFixed(1)}`);
    check(o.heard > from && o.heard < to, `${name}: ${o.heard.toFixed(1)} LUFS, should be ${from} to ${to}`);
  }
  const [plain, under] = [await b.run(LEVEL('d.engine(5, 0.4); d.street(18, 1)')), await b.run(LEVEL('d.engine(5, 0.4); d.street(18, 1); d.hush(true)'))]; lines.push(`engine and street under a spoken line: ${(under.heard - plain.heard).toFixed(1)}`); check(Math.abs(under.heard - plain.heard + 4.4) < 1, 'engine and street do not step back for a line');
  // The band and the dancers: they start in the middle of a beat, and later the dancers' clock jumps by a quarter of a second. The cymbals say where the beat is
  const [start, later] = await b.run(`${TOOLS}
    const jump = (t) => t + 0.37 + (t > 9 ? 0.25 : 0), { L } = await record(24, 6, (d, t) => d.play('band', { beat: jump(t) / 0.6 % 1 }), 0.05), high = above(above(L, 7000), 7000), n = RATE / 200, e = Array.from({ length: Math.floor(high.length / n) }, (_, i) => { let s = 0; for (let j = i * n; j < i * n + n; j++) s += high[j] ** 2; return s; });
    const off = (from, to) => { let x = 0, y = 0; for (let i = from * 200; i < to * 200; i++) { const rise = Math.max(0, e[i] - e[i - 1]), a = jump(i / 200) / 0.6 * 2 * Math.PI; x += rise * Math.cos(a); y += rise * Math.sin(a); } return Math.atan2(y, x) / 2 / Math.PI * 600; };
    return [off(1, 8), off(16, 23)];`);
  lines.push(`band against the dancers: ${start.toFixed(0)} ms at the start, ${later.toFixed(0)} ms some bars after their clock has jumped`); check(Math.abs(start) < 45 && Math.abs(later) < 45, `the band is not on the beat: ${start.toFixed(0)} and ${later.toFixed(0)} ms`);
  // The procession comes nearer, and left is left
  const [far, half, here] = await b.run(`${TOOLS} const l = []; for (const loud of [0.15, 0.5, 1]) { const { L, R } = await record(6, 4, (d) => d.play('band', { loud })); l.push(loudness(ear(L), ear(R)).most); } return l;`);
  lines.push(`band far, nearer, here: ${[far, half, here].map((x) => x.toFixed(1)).join(', ')} LUFS`); check(half - far > 6 && here - half > 3 && far > -42, 'the band does not come nearer');
  const [l, r] = await b.run(`${TOOLS} const { L, R } = await record(3, 4, (d, t) => { if (!t) d.play('horn-car', { side: -0.8 }); }); return [peak(L), peak(R)];`); check(l > r * 2, `a horn on the left: ${l.toFixed(2)} left, ${r.toFixed(2)} right`);
  // The fullest moment there is: a crash with everything, on top of engine, street and band
  const c = await timed(b, `${TOOLS} const { SCENES, act } = await import('${BASE}sound/test/scenes.js'), seen = new Set(); let nodes = 0;
    const { L, R, ms } = await record(10, 8, (d, t) => { d.engine(t < 1.2 ? 9 : 0, 0.5); d.street(18, 1); d.play('band', { loud: 0.4 }); act(d, SCENES.crash, t, seen); nodes = Math.max(nodes, d.count.nodes); }, 0.05);
    return { ms, nodes, heard: loudness(ear(L), ear(R)).most, peak: Math.max(peak(L), peak(R)), squashed: squashed(L) };`);
  lines.push(`a crash with everything: ${c.nodes} audio parts, ${c.heard.toFixed(1)} LUFS, peak ${c.peak.toFixed(2)}, ${(c.ms / 100).toFixed(1)}% of one processor, ${(c.ms / 25).toFixed(1)}% of one that is 4 times slower, ${(c.ms / c.tones).toFixed(2)} times 16 plain tones`);
  check(c.nodes < 450 && c.ms / c.tones < 2.6 && c.peak < CEILING && c.squashed < 0.02 && c.heard < -11, 'the crash with everything is too much');
  const o = await timed(b, RIDE, 2);
  lines.push(`two minutes, ${o.plays} sounds asked for: at most ${o.voices} at once and ${o.nodes} audio parts, ${o.crowded} when all are asked for in one moment, ${o.after} left (${o.empty} are the desk). Loudest ${o.heard.toFixed(1)} LUFS, mostly ${o.middle.toFixed(1)}, peak ${o.peak.toFixed(2)}, ${(o.squashed * 100).toFixed(2)}% rounded off`,
    `working out ${o.long} s took ${(o.ms / 1000).toFixed(1)} s: ${(o.ms / o.long / 10).toFixed(1)}% of one processor, ${(o.ms / o.long / 2.5).toFixed(1)}% of one that is 4 times slower, ${(o.ms / o.long * 10 / o.tones).toFixed(2)} times 16 plain tones`);
  check(o.voices <= o.MOST, `${o.voices} sounds at once`); check(o.nodes < 450 && o.crowded < 600, `${o.nodes} and ${o.crowded} audio parts at once`); check(o.after === o.empty, `${o.after - o.empty} audio parts are left after the ride`);
  check(o.peak < CEILING && o.squashed < 0.02 && o.heard < -11, `the ride is too loud: peak ${o.peak.toFixed(2)}, ${o.heard.toFixed(1)} LUFS, ${(o.squashed * 100).toFixed(1)}% rounded off`);
  check(o.tail < -60, 'the ride does not end in silence'); check(o.ms / o.long * 10 / o.tones < 2.6, 'too much work for a slow phone');
  return lines;
}

// The spoken lines. First with voices that are made up, so that it is the same on every computer, then with those of this one, silently
const SILENT = 'if (!window.quiet) { window.quiet = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = (u) => { u.volume = 0; quiet(u); }; }';
const FAKE = `const { createSound } = await import('${BASE}sound/sound.js'), { NAMES } = await import('${BASE}sound/speech.js'), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const V = (name, lang, localService = true) => ({ name, lang, localService, voiceURI: name });
  const ALL = [V('Google हिन्दी', 'hi-IN', false), V('Google en', 'en-IN', false), V('Grandma', 'en-IN'), V('Lekha', 'hi-IN'), V('Rishi', 'en-IN'), V('Samantha', 'en-US')];
  window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  function device(list, { takes = 1000, starts = true, error, after = 5, dumb } = {}) { // what it was asked to say, and how it went
    const said = [], cancels = [], heard = {}; let current = null;
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { said, cancels, get talking() { return !!current; }, getVoices: () => list, addEventListener: (type, f) => { heard[type] = f; }, change(to) { list = to; heard.voiceschanged(); },
      speak(u) { said.push(u); if (u.text === ' ') return; current = u; if (dumb?.test(u.lang)) { setTimeout(() => { if (current === u) { u.onstart?.({}); current = null; u.onend?.({}); } }, after); return; } if (error) { setTimeout(() => u.onerror?.({ error }), 5); return; } if (!starts) return; setTimeout(() => { if (current === u) u.onstart?.({}); }, after);
        for (let t = 300; t < takes; t += 300) setTimeout(() => { if (current === u) u.onboundary?.({ charIndex: t / 300 }); }, t); setTimeout(() => { if (current === u) { current = null; u.onend?.({}); } }, after + takes); },
      cancel() { cancels.push(performance.now()); const u = current; current = null; if (u) setTimeout(() => u.onerror?.({ error: 'interrupted' }), 2); } } });
    return speechSynthesis;
  }
  const TEXT = 'Teen, bhenchod! Sabko chai!', DEVA = 'तीन, बहनचोद! सबको चाय!', words = (d) => d.said.filter((u) => u.text !== ' ');`;
async function talk(b) {
  const lines = [], t = async (js, what) => check(await b.run(`${FAKE} ${js}`), what);
  await b.run(SILENT);
  await t(`const d = device(ALL), s = createSound(); s.say({ who: 'driver', text: TEXT }); await sleep(50); return !d.said.length`, 'it speaks before the first tap');
  await t(`const d = device(ALL), s = createSound(); s.unlock(); return d.said.length === 1 && d.said[0].volume === 0 && d.said[0].text === ' '`, 'the tap does not open the voice of an iPhone');
  await t(`const d = device(ALL), s = createSound(); s.unlock(); for (const who of [...NAMES, 'somebody']) for (const devanagari of [undefined, DEVA]) s.say({ who, text: TEXT, devanagari }); s.say({ who: 'tourist', text: 'Hello', lang: 'en' }); await sleep(100);
    return d.said.every((u) => u.text === ' ' || u.voice.localService && u.voice.name !== 'Grandma')`, 'a network voice, or a joke voice, is used');
  await t(`for (const list of [ALL.slice(0, 3), ALL.slice(0, 3).map((v) => ({ ...v, localService: undefined })), []]) { const d = device(list), s = createSound(); s.unlock(); if (s.speaks || s.say({ who: 'aunty', text: TEXT, devanagari: DEVA }).on || words(d).length) return false; } return true`, 'without a voice on the device it does not say so, or it speaks');
  await t(`const d = device([]), s = createSound(); s.unlock(); if (s.speaks) return false; d.change(ALL); return s.speaks && s.say({ who: 'driver', text: TEXT }).on`, 'voices that come late are not noticed');
  await t(`const d = device(ALL), s = createSound(); s.unlock(); const by = (l) => s.say({ text: TEXT, ...l }).by; return by({ who: 'driver', devanagari: DEVA }) === 'Rishi' && by({ who: 'aunty', devanagari: DEVA }) === 'Lekha' && by({ who: 'aunty' }) === 'Rishi' && by({ who: 'tourist', lang: 'en' }) === 'Samantha'`, 'the wrong voice for a man, a woman or a tourist');
  await t(`const d = device([V('Lekha', 'hi-IN')]), s = createSound(); s.unlock(); return !s.say({ who: 'driver', text: TEXT }).on && s.say({ who: 'driver', text: TEXT, devanagari: DEVA }).on && words(d).every((u) => u.text === DEVA)`, 'a Hindi voice is given Latin letters');
  await t(`const d = device(ALL), s = createSound(); s.unlock(); for (const who of NAMES) { s.say({ who, text: TEXT }); await sleep(70); } const all = words(d).map((u) => u.pitch.toFixed(2) + u.rate.toFixed(2)); return all.length === NAMES.length && new Set(all).size === all.length && words(d).every((u) => u.pitch >= 0.5 && u.pitch <= 2 && u.rate >= 0.8 && u.rate <= 1.6)`, 'two people have the same voice, or one that is not possible');
  await t(`const d = device(ALL), s = createSound(); s.unlock(); const a = s.say({ who: 'driver', text: TEXT }); await sleep(100); const c = s.say({ who: 'uncles', text: TEXT }); const cut = !a.on && d.cancels.length === 1 && c.on; await sleep(200); const going = c.on; await sleep(1000); return cut && going && !c.on && d.cancels.length === 1`, 'a new line does not cut the old one off, or is cut itself');
  for (const [name, js] of [['rest()', 's.rest()'], ['the mute', 's.set(false)'], ['stop()', 'h.stop()'], ["voice 'off'", "s.voice = 'off'"]]) await t(`const d = device(ALL), s = createSound(); s.unlock(); const h = s.say({ who: 'driver', text: TEXT }); await sleep(60); ${js}; return !d.talking && !h.on && !s.speaking`, `${name} does not silence the line at once`);
  await t(`const d = device(ALL), s = createSound(); s.unlock(); s.say({ who: 'driver', text: TEXT }); await sleep(100); s.say({ who: 'uncles', text: TEXT }); s.rest(); await sleep(200); return !d.talking && words(d).length === 1`, 'a line that waits for the last one to end is spoken after rest()');
  await t(`const d = device(ALL), s = createSound(); s.unlock(); s.set(false); return !s.speaks && !s.say({ who: 'driver', text: TEXT }).on && !words(d).length`, 'it speaks while it is muted');
  await t(`const d = device(ALL, { takes: 9000 }), s = createSound(); s.unlock(); const from = performance.now(), h = s.say({ who: 'driver', text: TEXT }); while (h.on) await sleep(20); const ms = performance.now() - from; return !d.talking && ms > 2350 && ms < 2850`, 'a long line is not cut after about 2.5 s, at a word');
  await t(`const d = device(ALL, { takes: 2950 }), s = createSound(); s.unlock(); const from = performance.now(), h = s.say({ who: 'driver', text: 'Ab hil mat!' }); while (h.on) await sleep(20); return !d.cancels.length && performance.now() - from > 2900`, 'the last word is cut off');
  await t(`const d = device(ALL, { takes: 9000 }), s = createSound(); s.unlock(); const from = performance.now(), h = s.say({ who: 'driver', text: 'Ab hil mat!' }); while (h.on) await sleep(20); return d.cancels.length === 1 && performance.now() - from < 3500`, 'a line has no end');
  await t(`const d = device(ALL, { starts: false }), s = createSound(); s.unlock(); for (let i = 0; i < 3; i++) { const h = s.say({ who: 'driver', text: TEXT }); await sleep(2100); if (h.on) return false; } if (s.speaks) return false; const now = performance.now.bind(performance); performance.now = () => now() + 31000; const later = s.speaks; delete performance.now; return later`, 'a voice that never begins, as on a silent iPhone, is not given up, or for good');
  await t(`const d = device(ALL, { error: 'synthesis-failed' }), s = createSound(); s.unlock(); s.say({ who: 'driver', text: TEXT }); await sleep(30); return s.say({ who: 'driver', text: TEXT }).by !== 'Rishi'`, 'a broken voice is tried again');
  await t(`const d = device(ALL), s = createSound({ voice: 'blips' }); s.unlock(); await sleep(300); s.say({ who: 'aunty', text: TEXT }); const old = s.count.voices === 1 && !words(d).length && !s.speaks; s.rest(); s.unlock(); s.voice = 'speech'; await sleep(300); return old && !s.play('talk-aunty', {}).on && s.count.voices === 0`, "the blips do not come with voice 'blips', or come without it");
  // Android: a language and no voice, whatever the list says, and patience
  const phone = (js, what) => t(`const HI = V('Hindi India', 'hi_IN'), EN = V('English India', 'en_IN'), UK = V('English United Kingdom', 'en_GB'), LIST = [UK, EN, HI], line = { who: 'driver', text: TEXT, devanagari: DEVA };
    Object.defineProperty(navigator, 'userAgent', { configurable: true, get: () => 'Mozilla/5.0 (Linux; Android 10; K) Chrome/143.0 Mobile Safari/537.36' }); try { ${js} } finally { delete navigator.userAgent; }`, `Android: ${what}`);
  await phone(`const got = (list, l) => { const d = device(list), s = createSound(); s.unlock(); const h = s.say({ text: TEXT, ...l }), u = d.said[0]; return h.on && d.said.length === 1 && !u.voice ? u.lang + (u.text === DEVA ? ' deva' : '') : 'nobody'; }, a = { who: 'aunty', devanagari: DEVA };
    return [got(LIST, a), got(LIST, { who: 'driver' }), got([UK, HI], { who: 'driver' }), got([UK, EN], a), got([UK], a), got([], a), got([], { who: 'driver' }), got(LIST, { who: 'tourist', lang: 'en' }), got([], { who: 'tourist', lang: 'en' })].join() === 'hi-IN deva,en-IN,en-IN,en-IN,en-IN,hi-IN deva,en-IN,en-GB,en-US'`, 'it does not name the language, without a voice and without a silent line before');
  await phone(`const d = device([]), s = createSound(); s.unlock(); if (!s.speaks) return false; const h = s.say(line); await sleep(100); return h.on && d.talking && d.said[0].lang === 'hi-IN' && !d.said[0].voice`, 'silent when there are no voices at all');
  await phone(`const d = device([]), s = createSound(); s.unlock(); const a = s.say({ ...line, devanagari: undefined }); setTimeout(() => d.change([UK, EN]), 2000); await sleep(1100); const early = !a.on && d.said.length === 1; await sleep(1100); const c = s.say(line); return early && c.on && c.by === 'English India' && d.said[1].lang === 'en-IN' && d.said[1].text === TEXT`, 'voices that come after two seconds are not noticed, or nothing is said before');
  await phone(`const d = device(LIST, { after: 4000 }), s = createSound(); s.unlock(); const a = s.say(line); await sleep(2500); const c = s.say({ ...line, who: 'aunty' }), waits = a.on && !c.on && !d.cancels.length; await sleep(1700); const speaks = a.on && d.talking; await sleep(1200); return waits && speaks && !a.on && !d.cancels.length && d.said.length === 1 && s.speaks`, 'a first line that begins after four seconds is cut off');
  await phone(`const d = device([V('Hindi India', 'hi_IN', false), V('English India', 'en_IN', false)]), s = createSound(); s.unlock(); const h = s.say(line); await sleep(50); return s.speaks && h.on && d.talking && d.said[0].lang === 'hi-IN'`, 'silent when no voice says that it is on the device');
  await phone(`const d = device(LIST, { dumb: /^hi/ }), s = createSound(); s.unlock(); const h = s.say(line); await sleep(100); const again = h.on && d.said.length === 2 && d.said[1].lang === 'en-IN' && d.said[1].text === TEXT; s.rest(); await sleep(200); s.say(line); return again && d.said.length === 3 && d.said[2].lang === 'en-IN'`, 'a line that Hindi cannot say does not come again in Latin letters, or Hindi is asked again');
  await phone(`const d = device(LIST, { error: 'synthesis-failed' }), s = createSound(); s.unlock(); s.say(line); await sleep(100); return d.said.length === 2 && !s.speaking && s.speaks`, 'a line that fails is not tried once more, or for ever');
  await phone(`const d = device(LIST), s = createSound(); s.unlock(); s.say(line); await sleep(100); const from = performance.now(); s.say(line); let at = 0; while (!at && performance.now() - from < 500) { await sleep(5); if (d.said.length === 2) at = performance.now() - from; } return d.cancels.length === 1 && at >= 145`, 'a line comes too soon after cancel()');
  await phone(`const d = device(LIST, { starts: false }), s = createSound(); s.unlock(); const h = s.say(line); await sleep(9500); const on = h.on; await sleep(700); return on && !h.on && d.cancels.length === 1 && s.speaks && s.say(line).on`, 'a phone that does not begin is given up, or waited for too long');
  await phone(`const d = device(LIST), s = createSound(); return s.say(line).on && s.unlocked && d.said.length === 1`, 'after a tap elsewhere on the page the first line is lost');
  await t(`const d = device(ALL, { takes: 40 }), s = createSound(); s.unlock(); s.say({ who: 'aunty', text: TEXT, devanagari: DEVA }); await sleep(100); return s.say({ who: 'aunty', text: TEXT, devanagari: DEVA }).by === 'Rishi'`, 'a voice that is over at once, as it is not installed, is asked again');
  await t(`const d = device([...ALL, V('Aman', 'en-IN'), V('Neel', 'hi-IN'), V('Isha', 'en-IN')]), s = createSound(); s.unlock(); const by = (who, devanagari) => s.say({ who, text: TEXT, devanagari }).by, men = ['driver', 'others', 'constable', 'uncles'];
    return new Set(men.map((w) => by(w))).size === 2 && new Set(men.map((w) => by(w, DEVA))).size === 3 && by('driver') === by('driver') && by('aunty') === 'Isha' && by('aunty', DEVA) !== by('sabziwali', DEVA)`, 'not every Indian voice of the device is used');
  await t(`const vendor = navigator.vendor, rate = () => { const d = device(ALL), s = createSound(); s.unlock(); s.say({ who: 'student', text: TEXT }); return words(d)[0].rate; }, chrome = rate(); Object.defineProperty(navigator, 'vendor', { configurable: true, value: 'Apple Computer, Inc.' }); const safari = rate(); Object.defineProperty(navigator, 'vendor', { configurable: true, value: vendor }); return Math.abs((chrome - 1) / (safari - 1) - 3) < 0.01`, 'on an iPhone the lines are three times too quick');
  // The voices of this computer. Up to three times, as other programs can hold one up
  await b.go(`${BASE}credits/`); await b.go(PAGE); await b.run(SILENT);
  const real = await b.run(`const { LINES } = await import('${BASE}sound/test/scenes.js'), sleep = (ms) => new Promise((r) => setTimeout(r, ms)); sound.unlock(); for (let i = 0; i < 20 && !sound.speaks; i++) await sleep(100); if (!sound.speaks) return null; const out = [];
    for (const l of Object.values(LINES)) { let ms = 9999, by; for (let i = 0; i < 3 && ms > 3000; i++) { const from = performance.now(), h = sound.say(l); by = h.by; while (h.on) await sleep(10); ms = Math.min(ms, performance.now() - from); await sleep(150); } out.push([l.who, by, ms]); } return out;`);
  if (!real) lines.push('no voice on this computer to try the lines with');
  else { lines.push(`spoken here: ${real.map(([who, by, ms]) => `${who} by ${by} ${(ms / 1000).toFixed(1)} s`).join(', ')}`); for (const [who, by, ms] of real) check(by && ms > 500 && ms < 3200, `${who}: ${by ?? 'nobody'}, ${(ms / 1000).toFixed(1)} s`); }
  return lines;
}

// The test page as a visitor has it: taps, mute, another tab, rest, and the cost while it plays
async function page(b) {
  await b.size(390, 844, true); await b.go(PAGE); await b.until("document.querySelectorAll('#all button').length > 20", 'the test page');
  await b.run('const A = AudioContext; window.AudioContext = class extends A { constructor(...a) { super(...a); window.ctx = this; } }; window.moves = async () => { if (!window.ctx) return false; const t = ctx.currentTime; await new Promise((r) => setTimeout(r, 300)); return ctx.currentTime > t; };');
  const is = async (js, what) => check(await b.run(`return !!(${js})`), what), playing = (what) => b.until('sound.playing && ctx.state === "running"', what, 3), silent = async (what) => check(!await b.run('return moves()') && await b.run('return sound.count.voices === 0'), what);
  await b.run(SILENT);
  const press = (id) => click(`#${id}`), noisy = "sound.engine(5, 1); sound.street(18, 1); sound.play('crash');";
  check(await b.run("return document.querySelector('meta[name=robots]').content.includes('noindex')"), 'the test page may be found by search engines');
  check(await b.run('return document.documentElement.scrollWidth <= innerWidth'), 'the test page is wider than a phone');
  await b.run(noisy); await is('!window.ctx && !sound.unlocked', 'it starts something before the first tap');
  await b.run(press('mute')); await b.run(`sound.unlock(); ${noisy}`); await is('!window.ctx', 'muted, and a tap unlocks it'); await b.run(press('mute')); await is('sound.on && sound.unlocked', 'the mute does not unlock when it is taken off');
  await b.run("document.querySelector('#engine').click(); document.querySelector('#street').click(); sound.play('crash')"); await playing('sound after the first tap');
  await b.run(press('mute')); await silent('muted and it still plays'); await wait(500); await silent('the engine undoes the mute'); await b.run(press('mute')); await playing('sound after the mute is off');
  // Chrome without a window has no other tab to go to, so the page is told that it is hidden
  const hide = (on) => b.run(`Object.defineProperty(document, 'hidden', { value: ${on}, configurable: true }); document.dispatchEvent(new Event('visibilitychange'));`);
  await hide(true); await silent('in another tab and it still plays'); await wait(400); await silent('the engine wakes it in another tab'); await hide(false); await playing('sound back in the tab');
  await b.run("sound.play('horn-truck'); sound.play('band')"); await b.run(press('rest')); await silent('it goes on after rest()'); await wait(400); await silent('it comes back after rest() by itself');
  await b.run("document.querySelector('[data-play=cow]').click()"); await playing('a sound after rest()');
  await b.run('sound.rest(); document.querySelector("#crash").click()'); let most = 0; for (let i = 0; i < 12; i++) { await wait(300); most = Math.max(most, await b.run('return sound.count.voices')); } check(most >= 4, `the crash on the test page: only ${most} sounds at once`);
  await b.run("document.querySelector('#rest').click(); sound.play('slide')"); await wait(400); await is("sound.play('slide', { loud: 0.5 }).on", 'the slide stops while it is asked for'); await wait(1100); await is('sound.count.voices === 0', 'the slide goes on though nobody asks for it');
  await b.run("window.h = sound.play('horn', { hold: true })"); await wait(1500); await is('h.on', 'the held horn stops by itself'); await b.run('h.stop()'); await wait(500); await is('!h.on', 'the held horn does not stop');
  await b.run('sound.engine(5, 1)'); await wait(2600); await is('!sound.playing', 'the engine goes on though nobody asks for it'); await b.until('ctx.state === "suspended"', 'the audio hardware let go when nothing plays', 8);
  await is("sound.play('no-such-sound').on === false && sound.play('cow', { loud: NaN, side: 'x' })", 'a wrong name or number breaks it');
  await is('!localStorage.length && !sessionStorage.length && !document.cookie', 'something is stored'); await is("performance.getEntriesByType('resource').every((r) => !/\\.(mp3|ogg|wav|m4a|webm|aac)/.test(r.name))", 'a recording is loaded');
  await b.send('Performance.enable'); const alive = async () => (await b.send('Performance.getMetrics')).result.metrics.find((m) => m.name === 'AudioHandlers').value;
  await b.run("sound.unlock(); for (const n of ['crash', 'cow', 'horn-truck', 'talk-uncle']) sound.play(n); sound.engine(5, 1)"); await wait(300); const much = await alive(); await b.run('sound.rest(); sound.unlock()'); await wait(700); await tidy(b); const few = await alive(); // Chrome clears away only while its clock runs
  check(much > 60 && few < 30, `Chrome counts ${much} audio parts while it plays and ${few} after rest() and a tap`);
  // What it costs the page, with the processor 4 times slower
  await b.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const o = await b.run(`sound.rest(); sound.unlock(); const names = [...document.querySelectorAll('[data-play]')].map((e) => e.dataset.play), took = { frame: [], play: [] }, time = (list, f) => { const t = performance.now(); f(); list.push(performance.now() - t); };
    const from = performance.now(); let last = from, n = 0;
    await new Promise((done) => { const f = () => { const now = performance.now(), t = (now - from) / 1000; time(took.frame, () => { sound.engine(5 + 5 * Math.sin(t), Math.cos(t) > 0 ? 1 : 0); sound.street(18, 1); sound.play('band', { loud: 0.6 }); }); if (now - last > 240) { last = now; time(took.play, () => sound.play(names[n++ % names.length])); } if (t < 12) requestAnimationFrame(f); else done(); }; f(); });
    const s = (l) => { l.sort((a, b) => a - b); return [l[Math.floor(l.length / 2)], l[Math.floor(l.length * 0.95)], l.at(-1)]; }; return { frame: s(took.frame), play: s(took.play), count: sound.count };`);
  await b.send('Emulation.setCPUThrottlingRate', { rate: 1 }); await b.run('sound.rest()');
  const ms = ([a, c, d]) => `${a.toFixed(2)} ms, 95% within ${c.toFixed(2)}, most ${d.toFixed(2)}`;
  check(o.frame[1] < 1 && o.play[1] < 6, `it holds the page up: a frame ${ms(o.frame)}; a sound ${ms(o.play)}`);
  return [`Chrome's own count of audio parts on the page: ${much} while it plays, ${few} after rest() and a tap`, `processor 4 times slower: engine, street and band in a frame ${ms(o.frame)}`, `starting a sound ${ms(o.play)}`];
}

await main(async (first) => {
  const names = Object.keys(SHOULD).filter((n) => n.includes(only)), SHARES = 5, others = [], jobs = [];
  const known = async (b) => { await b.go(PAGE); const all = await b.run(`return Object.keys((await import('${BASE}sound/desk.js')).SOUNDS)`); check(all.length === Object.keys(SHOULD).length && all.every((n) => SHOULD[n]), 'this check does not know every sound'); };
  await known(first);
  const run = async (part, i) => { const b = i ? await browser() : first; if (i) { others.push(b); await b.go(PAGE); } try { return await part(b); } catch (e) { check(false, `stopped: ${e.message}`); return []; } };
  if (does('sounds')) for (let i = 0; i < SHARES; i++) jobs.push((b) => sounds(b, names.filter((_, k) => k % SHARES === i)));
  if (does('page')) jobs.push(page);
  if (does('talk')) jobs.push(talk);
  // The ride measures the processor, so it waits until the crowd of browsers is gone
  const going = jobs.map(run); if (does('ride')) going.splice(does('sounds') ? SHARES : 0, 0, Promise.all(going.slice(0, does('sounds') ? SHARES : 0)).then(() => run(ride, jobs.length)));
  const said = await Promise.all(going);
  await Promise.all(others.map((b) => b.close()));
  if (does('sounds')) console.log(`\n${'sound'.padEnd(16)}LUFS    from, to          peak   long             on a phone speaker`);
  for (const lines of said) for (const line of lines) console.log(line);
});
