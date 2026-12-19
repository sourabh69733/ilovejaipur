// The numbers shown on screen. Everything here is measured on this device, in this visit.
const $ = (s) => document.querySelector(s);
export const percentile = (list, p) => { if (!list.length) return 0; const s = [...list].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };

export function createReadout({ renderer, totals }) {
  const box = $('#readout'), panel = $('#stats');
  let gaps = [], cpu = [], frames = 0, shadows = 0, first = 0, longest = 0, state = {}, render = {}, shown = 0, peak = { triangles: 0, calls: 0 }, message = '';
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) longest = Math.max(longest, e.duration); }).observe({ type: 'longtask', buffered: true }); } catch { /* not in every browser */ }

  const page = () => performance.getEntriesByType('resource').reduce((sum, e) => sum + (/\.bin\.gz/.test(e.name) ? 0 : e.encodedBodySize), 0);
  const numbers = () => ({
    movingP50: +percentile(gaps, 0.5).toFixed(1), movingP95: +percentile(gaps, 0.95).toFixed(1), movingFrames: gaps.length,
    cpuP95: +percentile(cpu, 0.95).toFixed(1), frames, shadowDraws: shadows, triangles: render.triangles, calls: render.calls,
    peakTriangles: peak.triangles, peakCalls: peak.calls, level: state.level, resolution: +(state.res ?? 0).toFixed(2), shadows: state.shadows,
    tiles: `${totals.loaded}/${totals.count}`, tileKB: Math.round(totals.bytes / 1024), fileKB: Math.round(page() / 1024),
    geometryMB: +(totals.memory / 1048576).toFixed(1), slowestTileMs: +totals.slowestTile.toFixed(1), firstViewMs: Math.round(first),
    longestTaskMs: Math.round(longest), heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
    glObjects: { geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures },
  });
  function draw() {
    if (!panel.open) return;
    const n = numbers();
    box.textContent = [
      `moving    ${n.movingP50} ms, 95% under ${n.movingP95} ms`,
      `frames    ${n.frames} drawn${state.moving ? '' : ', resting'}`,
      `triangles ${(n.triangles / 1000).toFixed(0)}k in ${n.calls} calls`,
      `quality   step ${n.level}, ${n.resolution}x, shadows ${n.shadows ? 'on' : 'off'}`,
      `tiles     ${n.tiles}, ${n.tileKB} KB`,
      `files     ${n.fileKB} KB`,
      `memory    ${n.geometryMB} MB shapes${n.heapMB ? `, ${n.heapMB} MB heap` : ''}`,
      `first     ${n.firstViewMs} ms after tap`,
      `longest   ${n.longestTaskMs} ms task`,
      ...(message ? ['', message] : []),
    ].join('\n');
  }
  $('#copy').addEventListener('click', async (e) => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(JSON.stringify(window.testResult ?? numbers(), null, 1)); b.textContent = 'Copied'; } catch { b.textContent = 'Copy failed'; }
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
    first(ms) { first = ms; },
    state(s) { state = { ...s }; const now = performance.now(); if (now - shown > 400) { shown = now; draw(); } },
    rest() { state.moving = false; draw(); },
    say(text) { message = text; draw(); },
    reset() { gaps = []; cpu = []; peak = { triangles: 0, calls: 0 }; },
    numbers,
  };
}
