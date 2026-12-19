// The numbers shown on screen. Everything here is measured on this device, in this visit.
const $ = (s) => document.querySelector(s);
export const percentile = (list, p) => { if (!list.length) return 0; const s = [...list].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };

// The clipboard API needs https, and tests over Wi-Fi run on plain http.
async function copy(text) {
  if (navigator.clipboard) try { await navigator.clipboard.writeText(text); return true; } catch { /* try the old way */ }
  const box = document.createElement('textarea'), was = document.activeElement;
  box.value = text;
  box.readOnly = true;
  box.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
  document.body.append(box);
  box.select();
  const done = document.execCommand('copy');
  box.remove();
  was?.focus({ preventScroll: true });
  return done;
}

export function createReadout({ renderer, totals, watch }) {
  const box = $('#readout'), panel = $('#stats');
  let gaps = [], cpu = [], frames = 0, shadows = 0, first = 0, firstBytes = 0, state = {}, render = {}, shown = 0, peak = { triangles: 0, calls: 0 };
  // Long tasks are times the page could not react. Only Chrome and its relatives report them, so elsewhere this stays null.
  const tasks = [], canTime = !!window.PerformanceObserver?.supportedEntryTypes?.includes('longtask');
  if (canTime) new PerformanceObserver((l) => { for (const e of l.getEntries()) tasks.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true });
  const longestTask = (from = 0, to = Infinity) => (canTime ? Math.round(tasks.reduce((m, [at, time]) => (at + time > from && at < to ? Math.max(m, time) : m), 0)) : null);
  const chip = (() => {
    const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'), name = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    return (/^ANGLE \([^,]+, (.+), [^,]+\)$/.exec(name)?.[1] ?? name).replace('ANGLE Metal Renderer: ', '').replace(/ ?\(TM\)/g, '');
  })();

  const page = () => [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')].reduce((sum, e) => sum + (/\.bin\.gz/.test(e.name) ? 0 : e.encodedBodySize), 0);
  const numbers = () => ({
    movingP50: +percentile(gaps, 0.5).toFixed(1), movingP95: +percentile(gaps, 0.95).toFixed(1), movingFrames: gaps.length,
    cpuP95: +percentile(cpu, 0.95).toFixed(1), movingWorst: +(gaps.length ? Math.max(...gaps) : 0).toFixed(1), frames, shadowDraws: shadows, triangles: render.triangles, calls: render.calls,
    peakTriangles: peak.triangles, peakCalls: peak.calls, level: state.level, resolution: +(state.res ?? 0).toFixed(2), shadows: state.shadows,
    tiles: `${totals.loaded}/${totals.count}`, tileKB: Math.round(totals.bytes / 1024), fileKB: Math.round(page() / 1024),
    geometryMB: +(totals.memory / 1048576).toFixed(1), slowestTileMs: +totals.slowestTile.toFixed(1), firstViewMs: Math.round(first),
    firstViewKB: Math.round(firstBytes / 1024), longestTaskMs: longestTask(watch.start), loadLongestTaskMs: longestTask(watch.start, watch.end), loadLongestWaitMs: Math.round(watch.worst), heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
    glObjects: { geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures },
  });
  function draw() {
    if (!panel.open) return;
    const n = numbers();
    box.textContent = [
      `chip      ${chip}`,
      `moving    ${n.movingP50} ms, 95% under ${n.movingP95} ms`,
      `frames    ${n.frames} drawn${state.moving ? '' : ', resting'}`,
      `triangles ${(n.triangles / 1000).toFixed(0)}k in ${n.calls} calls`,
      `quality   step ${n.level}, ${n.resolution}x, shadows ${n.shadows ? 'on' : 'off'}`,
      `download  ${n.tileKB + n.fileKB} KB, ${n.tiles} tiles`,
      `memory    ${n.geometryMB} MB shapes${n.heapMB ? `, ${n.heapMB} MB heap` : ''}`,
      `first     ${n.firstViewMs} ms, ${n.firstViewKB} KB`,
      `freeze    ${n.longestTaskMs === null ? 'not measured here' : `${n.longestTaskMs} ms longest`}`,
    ].join('\n');
  }
  $('#copy').addEventListener('click', async (e) => {
    const b = e.currentTarget;
    b.textContent = await copy(JSON.stringify(window.testResult ?? { chip, ...numbers() }, null, 1)) ? 'Copied' : 'Copy failed';
    setTimeout(() => { b.textContent = 'Copy'; }, 1500);
  });
  return {
    gap(ms) { gaps.push(ms); if (gaps.length > 3000) gaps.shift(); },
    frame(ms, info) {
      frames++; cpu.push(ms); if (cpu.length > 3000) cpu.shift();
      render = { triangles: info.triangles, calls: info.calls };
      peak.triangles = Math.max(peak.triangles, info.triangles); peak.calls = Math.max(peak.calls, info.calls);
    },
    shadow() { shadows++; },
    first(ms) { first = ms; firstBytes = page() + totals.bytes; },
    chip, longestTask,
    state(s) { state = { ...s }; const now = performance.now(); if (now - shown > 400) { shown = now; draw(); } },
    rest() { state.moving = false; draw(); },
    reset() { gaps = []; cpu = []; peak = { triangles: 0, calls: 0 }; },
    numbers,
  };
}
