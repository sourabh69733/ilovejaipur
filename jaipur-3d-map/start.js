// Opens the 3D map over the page. Loads nothing heavy until the visitor asks for it. Without it, or if it fails, the page
// still has all ten places. The switches are attributes of <html> in index.html: data-3d="off" and data-hide="<ids>".
const $ = (s) => document.querySelector(s);
const root = document.documentElement, params = new URLSearchParams(location.search);
const starts = document.querySelectorAll('.go3d'), page = $('#page'), message = $('#message');

const why = (() => {
  const hidden = (root.dataset.hide ?? '').split(/\s+/), built = [...document.querySelectorAll('.go3d[data-go]')].map((b) => b.dataset.go);
  if (root.dataset['3d'] === 'off' || built.every((id) => hidden.includes(id))) return 'The 3D view is switched off for now. All the places are below.';
  const no = 'This browser cannot show the 3D map. All the places are below.';
  if (!('DecompressionStream' in window) || !('OffscreenCanvas' in window)) return no;
  const gl = document.createElement('canvas').getContext('webgl2');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return gl ? '' : no;
})();

function tell(text) { // said where the button is, which is also where the visitor lands
  message.textContent = text;
  message.hidden = !text;
}

// All the code the map starts with, asked for at once. Otherwise each file is found only after the one that uses it.
const CODE = ['vendor/three-0.187.0.c1c8ac9e.min.js', 'map.js', 'sun.js', 'readout.js', 'nav.js', 'world.js', 'get.js', 'files.js', 'places.js', 'walk.js', 'places/masses.js',
  'people/crowd.js', 'people/draw.js', 'people/body.js', 'people/person.js', 'people/self.js', 'real/look.js', 'real/stretch.js'];
const fetchAhead = () => { for (const file of CODE) document.head.append(Object.assign(document.createElement('link'), { rel: 'modulepreload', href: file })); };

let map = null, busy = false, scrolled = 0, from = null;
async function start(place, button) {
  if (busy) return;
  if (place) { const u = new URL(location.href); u.searchParams.set('place', place); history.replaceState(null, '', u); }
  if (map?.dead) { const u = new URL(location.href); u.searchParams.set('start', ''); location.assign(u); return; } // its graphics are gone: begin afresh
  busy = true;
  from = button ?? $('#start');
  tell('');
  const label = from.textContent, tapped = performance.now();
  from.textContent = 'Loading…';
  from.setAttribute('aria-disabled', 'true');
  // Watches for freezes from the tap until the first tiles are in, including while the code itself loads.
  const watch = { start: tapped, end: Infinity, worst: 0 };
  let last = 0, over = false;
  const beat = (now) => { if (watch.end < now) return; if (last && !document.hidden) watch.worst = Math.max(watch.worst, now - last); last = document.hidden ? 0 : now; requestAnimationFrame(beat); };
  requestAnimationFrame(beat);
  const onFail = (text) => {
    over = true;
    watch.end = 0;
    map = { dead: true };
    close();
    tell(`${text} You can try again. All the places are below.`);
    scrollTo(0, 0);
  };
  if (!map) fetchAhead();
  try {
    const { openMap } = await import('./map.js').catch(async () => { // once more, past the browser's cache (see get.js)
      await new Promise((done) => setTimeout(done, 700));
      await fetch(CODE[0], { cache: 'reload' });
      return import('./map.js?again');
    });
    scrolled = scrollY;
    page.hidden = true;
    $('#map').hidden = false;
    root.classList.add('mapping');
    const again = map, opened = await openMap({ tapped, watch, params: new URLSearchParams(location.search), onClose: close, onFail });
    if (!over) {
      map = opened;
      if (again && place) map.places.go(place);
      $('#view').focus({ preventScroll: true });
    }
  } catch (error) {
    console.error(error);
    if (!over) onFail('The 3D map could not load.');
  }
  from.textContent = label;
  from.removeAttribute('aria-disabled');
  busy = false;
}

function close() {
  $('#map').hidden = true;
  page.hidden = false;
  root.classList.remove('mapping');
  scrollTo(0, scrolled);
  from?.focus({ preventScroll: true });
}

if (why) tell(why);
else {
  for (const b of starts) { b.hidden = false; b.addEventListener('click', () => start(b.dataset.go, b)); }
  $('#startnote').hidden = false;
  if (params.has('start')) start();
}
