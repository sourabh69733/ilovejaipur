// A fixed camera run, so two devices or two versions can be compared. Results go on screen and to the console.
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function runTest(map) {
  const { readout, VIEWS } = map, parts = {};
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
  const steps = [
    ['low, midday', 'midday', 5, (t) => ({ target: [2196 - t * 95, 4, -2205 + t * 370], distance: 64, tilt: 77, turn: 168 + t * 12 })],
    ['Hawa Mahal, sunset', 'sunset', 5, (t) => ({ ...VIEWS.hawa, turn: 30 + t * 80 })],
    ['middle, midday', 'midday', 5, (t) => ({ target: [2100 - t * 700, 0, -1900], distance: 480, tilt: 60, turn: t * 90 })],
    ['fast pan, midday', 'midday', 4, (t) => ({ target: [300 + t * 3000, 0, -900 - t * 1600], distance: 520, tilt: 58, turn: 40 })],
    ['high, midday', 'midday', 4, (t) => ({ ...VIEWS.city, turn: 20 + t * 60 })],
    ['low, night', 'night', 4, (t) => ({ target: [2196 - t * 95, 4, -2205 + t * 370], distance: 64, tilt: 77, turn: 168 + t * 12 })],
  ];
  for (const [name, time, seconds, path] of steps) {
    readout.say(`Testing: ${name}`);
    map.setTime(time);
    map.place(path(0));
    map.invalidate();
    if (!name.startsWith('fast')) await settle();
    readout.reset();
    await run(seconds, path);
    const n = readout.numbers();
    parts[name] = { p50: n.movingP50, p95: n.movingP95, frames: n.movingFrames, cpuP95: n.cpuP95, triangles: n.peakTriangles, calls: n.peakCalls, step: n.level, resolution: n.resolution };
  }
  await settle();
  const before = readout.numbers().frames;
  await wait(4000);
  const idle = readout.numbers().frames - before;
  const gpu = (() => { const gl = document.createElement('canvas').getContext('webgl2'), x = gl?.getExtension('WEBGL_debug_renderer_info'); const name = x && gl.getParameter(x.UNMASKED_RENDERER_WEBGL); gl?.getExtension('WEBGL_lose_context')?.loseContext(); return name; })();
  const result = { device: navigator.userAgent, gpu, screen: [innerWidth, innerHeight, devicePixelRatio], ...map.info(), parts, idleFrames: idle, end: readout.numbers() };
  window.testResult = result;
  console.log('TEST RESULT', JSON.stringify(result));
  readout.say(`Test done. Idle frames: ${idle}\n` + Object.entries(parts).map(([k, v]) => `${k}: 95% ${v.p95} ms, step ${v.step}`).join('\n'));
  return result;
}
