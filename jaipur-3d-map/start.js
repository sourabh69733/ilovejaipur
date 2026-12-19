// Loads nothing heavy until the visitor taps Start.
const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);

const supported = (() => {
  if (!('DecompressionStream' in window) || !('Worker' in window)) return false;
  const gl = document.createElement('canvas').getContext('webgl2');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return !!gl;
})();

function fail(text) {
  $('#startline').textContent = text;
  $('#startnote').hidden = true;
}

let map;
async function start() {
  const button = $('#start');
  button.disabled = true;
  button.textContent = 'Loading…';
  const tapped = performance.now();
  try {
    const { openMap } = map ?? await import('./map.js');
    map = { openMap };
    $('#intro').hidden = true;
    $('#map').hidden = false;
    document.documentElement.classList.add('mapping');
    await openMap({ tapped, params, onClose: close });
    $('#view').focus({ preventScroll: true });
  } catch (error) {
    console.error(error);
    close();
    fail('The 3D map could not load. Please reload the page to try again.');
  }
}

function close() {
  $('#map').hidden = true;
  $('#intro').hidden = false;
  document.documentElement.classList.remove('mapping');
  const button = $('#start');
  if (!button) return;
  button.disabled = false;
  button.textContent = 'Start exploring';
  button.focus();
}

if (!supported) fail('This browser cannot show the 3D map.');
else {
  $('#start').addEventListener('click', start);
  if (params.has('start')) start();
}
