// A fixed camera run, so two devices or two versions can be compared. Results go on a card made to be screenshotted.
const $ = (s) => document.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const TARGET = { firstViewMs: 3000, firstViewKB: 500, freezeMs: 50, idle: 0, p95: 33, triangles: 200e3, calls: 100 };
let runs = 0;

export async function runTest(map) {
  const { readout } = map, parts = {}, card = $('#result'), page = $('#map');
  // The same camera path for both looks. At street level the old look keeps its camera 14 m up.
  const HAWA = { target: [2158, 9, -2101], distance: 118, tilt: 70 }, CITY = { target: [1850, 0, -1900], distance: 1750, tilt: 47 };
  const street = (t) => ({ target: [2196 - t * 95, 4, -2205 + t * 370], distance: 64, tilt: 77, turn: 168 + t * 12 });
  const level = (t) => ({ target: [2178 + t * 22, 3, -2085 - t * 88], distance: 45, tilt: 88, turn: -14 + t * 20 });
  const steps = [
    ['Street level, midday', 'midday', 5, level],
    ['Street, midday', 'midday', 5, street],
    ['Hawa Mahal, sunset', 'sunset', 5, (t) => ({ ...HAWA, turn: 30 + t * 80 })],
    ['Middle, midday', 'midday', 5, (t) => ({ target: [2100 - t * 700, 0, -1900], distance: 480, tilt: 60, turn: t * 90 })],
    ['Fast pan, midday', 'midday', 4, (t) => ({ target: [300 + t * 3000, 0, -900 - t * 1600], distance: 520, tilt: 58, turn: 40 })],
    ['High, midday', 'midday', 4, (t) => ({ ...CITY, turn: 20 + t * 60 })],
    ['Street, night', 'night', 4, street],
  ];
  const before = { view: map.look(), mode: map.mode() };
  let interrupted = document.hidden;
  const hid = () => { if (document.hidden) interrupted = true; };
  document.addEventListener('visibilitychange', hid);
  const say = (text) => { card.className = 'running'; card.hidden = false; card.textContent = text; };

  // Waits between frames, also while new tiles load between the runs. This is how a freeze looks from outside.
  let beating = true, last = 0, worst = 0;
  const beat = (now) => { if (last) worst = Math.max(worst, now - last); last = now; if (beating) requestAnimationFrame(beat); };
  const settle = async () => { for (let i = 0; i < 60 && !map.settled(); i++) await wait(100); await wait(300); };
  const run = (seconds, path) => new Promise((done) => {
    let start = 0;
    map.script((now) => {
      start ||= now;
      const t = Math.min(1, (now - start) / 1000 / seconds);
      map.place(path(t));
      if (t === 1) { map.script(null); done(); }
    });
  });

  page.classList.add('testing');
  map.lock(true);
  map.resetQuality();
  const started = performance.now();
  requestAnimationFrame(beat);
  try {
    for (const [i, [name, time, seconds, path]] of steps.entries()) {
      say(`Test ${i + 1} of ${steps.length}: ${name}. Please don't touch the screen.`);
      map.setTime(time);
      map.place(path(0));
      map.invalidate();
      if (!name.startsWith('Fast')) await settle();
      readout.reset();
      await run(seconds, path);
      const n = readout.numbers();
      parts[name] = { p50: n.movingP50, p95: n.movingP95, worst: n.movingWorst, frames: n.movingFrames, cpuP95: n.cpuP95, triangles: n.peakTriangles, calls: n.peakCalls, step: n.level, resolution: n.resolution };
    }
    await settle();
    beating = false;
    say('Last check: traffic slows to a stop, then nothing should be drawn.');
    map.lock(false);
    await wait(300);
    for (let i = 0; i < 150 && !map.settled(); i++) await wait(100);
    const drawn = readout.numbers().frames;
    await wait(4000);
    const idle = readout.numbers().frames - drawn, end = readout.numbers();
    const result = {
      run: ++runs, at: new Date().toISOString(), minutesOpen: +(started / 6e4).toFixed(1), interrupted,
      chip: readout.chip, browser: navigator.userAgent, screen: [innerWidth, innerHeight, +devicePixelRatio.toFixed(2)], ...map.info(),
      parts, idleFrames: idle, testLongestWaitMs: Math.round(worst), testLongestTaskMs: readout.longestTask(started), end,
    };
    window.testResult = result;
    console.log('TEST RESULT', JSON.stringify(result));
    showCard(card, result);
    return result;
  } catch (error) {
    card.hidden = true;
    throw error;
  } finally {
    beating = false;
    document.removeEventListener('visibilitychange', hid);
    page.classList.remove('testing');
    map.script(null);
    map.lock(false);
    map.setTime(before.mode);
    map.place(before.view);
    map.invalidate();
  }
}

function showCard(card, r) {
  const make = (tag, text, cls) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; };
  const row = (cells, tag = 'td') => { const tr = make('tr'); for (const [text, good] of cells) { const c = make(tag, text, good === undefined ? '' : good ? 'good' : 'bad'); if (tag === 'th') c.scope = 'col'; tr.append(c); } return tr; };
  const table = (rows, head) => { const t = make('table'); if (head) { const h = make('thead'); h.append(row(head.map((x) => [x]), 'th')); t.append(h); } const b = make('tbody'); b.append(...rows); t.append(b); return t; };
  const e = r.end, ms = (v) => (v === null ? 'not measured here' : `${v} ms`), ok = (v, limit) => (v === null ? undefined : v <= limit);
  const browser = /(?:Chrome|Firefox|Version)\/[\d]+/.exec(r.browser)?.[0].replace('/', ' ').replace('Version', 'Safari') ?? '';
  const close = make('button', 'Done'), heading = make('h2', `3D map test, ${r.look} look, run ${r.run}`);
  close.type = 'button';
  close.addEventListener('click', () => { card.hidden = true; $('#view').focus({ preventScroll: true }); });
  heading.tabIndex = -1;
  card.className = 'done';
  card.replaceChildren(
    heading,
    make('p', `${r.chip}\n${browser}${/Android/.test(r.browser) ? ', Android' : ''}, ${r.screen[0]} x ${r.screen[1]} at ${r.screen[2]}x, open ${r.minutesOpen} min`),
    ...(r.interrupted ? [make('p', 'The screen turned off or the page was hidden, so this run does not count. Please run it again.', 'bad')] : []),
    table([
      row([['First view after Start'], [`${(e.firstViewMs / 1000).toFixed(1)} s`, ok(e.firstViewMs, TARGET.firstViewMs)], ['3 s']]),
      row([['Download to first view'], [`${e.firstViewKB} KB`, ok(e.firstViewKB, TARGET.firstViewKB)], ['500 KB']]),
      row([['Download in total'], [`${e.tileKB + e.fileKB} KB`], ['']]),
      row([['Longest freeze, loading'], [ms(e.loadLongestTaskMs), ok(e.loadLongestTaskMs, TARGET.freezeMs)], ['50 ms']]),
      row([['Longest freeze, test'], [ms(r.testLongestTaskMs), ok(r.testLongestTaskMs, TARGET.freezeMs)], ['50 ms']]),
      row([['Longest wait for a frame'], [`${e.loadLongestWaitMs} / ${r.testLongestWaitMs} ms`], ['load / test']]),
      row([['Frames drawn at rest'], [String(r.idleFrames), ok(r.idleFrames, TARGET.idle)], ['0']]),
    ], ['', 'Result', 'Target']),
    table(Object.entries(r.parts).map(([name, p]) => row([[name], [String(p.p95), ok(p.p95, TARGET.p95)], [String(p.worst)], [`${Math.round(p.triangles / 1000)}k`, ok(p.triangles, TARGET.triangles)], [String(p.calls), ok(p.calls, TARGET.calls)], [`${p.step}, ${p.resolution}x`]])), ['Moving', '95% ms', 'Worst', 'Triangles', 'Calls', 'Quality']),
    make('p', 'Phone targets: 95% under 33 ms, 200k triangles, 100 calls.', 'note'),
    close,
  );
  heading.focus({ preventScroll: true });
}
