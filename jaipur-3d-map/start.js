// Opens the 3D map over the page. Loads nothing heavy until the visitor asks for it. Without it, or if it fails, the page
// still has all ten places. The switches are attributes of <html> in index.html: data-3d="off" and data-hide="<ids>".
import { steps } from './steps.js';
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
const CODE = ['vendor/three-0.187.0.c1c8ac9e.min.js', 'map.js', 'steps.js', 'sun.js', 'readout.js', 'nav.js', 'world.js', 'get.js', 'files.js', 'places.js', 'walk.js', 'places/masses.js',
  'people/crowd.js', 'people/draw.js', 'people/body.js', 'people/person.js', 'people/self.js', 'real/look.js', 'real/stretch.js', 'real/lanes.js', 'talk/who.js'];
const fetchAhead = () => { for (const file of CODE) document.head.append(Object.assign(document.createElement('link'), { rel: 'modulepreload', href: file })); };

// The place in the address, by what this page itself says about it: named on the button, and with its picture for who followed a link
const main = $('#start'), plainText = main.textContent;
function nameStart() {
  const id = new URLSearchParams(location.search).get('place'), place = [...document.querySelectorAll('.place')].find((p) => p.id === id), hidden = (root.dataset.hide ?? '').split(/\s+/).includes(id);
  const name = place?.querySelector('h3').lastChild.textContent.trim(), built = !!place?.querySelector('[data-go]');
  main.textContent = !name || hidden ? plainText : built ? `See ${name} in 3D` : `See ${name} on the map`;
  return { id, place, name, built, hidden };
}
function greet() {
  const { id, place, name, built, hidden } = nameStart(), box = $('#linked'), [picture, text] = box.children;
  if (!id) return;
  box.hidden = false;
  if (!name || hidden) { text.textContent = name ? `Your link goes to ${name}, which is switched off for now. The other places are here.` : 'Your link names a place that is not on this map. The ones we have are below.'; return; }
  picture.src = place.querySelector('img').src;
  picture.hidden = false;
  text.append(`Your link goes to ${name}. ${built ? 'It is built in 3D.' : 'It is on the map with its hours and prices, but not built in 3D yet.'} `, Object.assign(document.createElement('a'), { href: `#${id}`, textContent: `Read about ${name}` }));
}
greet();

let map = null, busy = false, scrolled = 0, from = null, left = false; // left: closed again while it was still loading
function cover() { // the 3D view over the page
  left = false;
  scrolled = scrollY;
  steps.enter(() => { map?.hide(); left = true; close(); }, () => map?.places.follow());
  page.hidden = true;
  $('#map').hidden = false;
  root.classList.add('mapping');
}
async function start(place, button) {
  if (busy) { if (left) cover(); return; }
  if (place) { const u = new URL(location.href); u.searchParams.set('place', place); history.replaceState(null, '', u); }
  if (map?.dead) { const u = new URL(location.href); u.searchParams.set('start', ''); location.replace(u); return; } // its graphics are gone: begin afresh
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
    watch.end = scrolled = 0;
    map = { dead: true, hide() {} };
    shut();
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
    cover();
    const again = map, opened = await openMap({ tapped, watch, params: new URLSearchParams(location.search), onFail });
    if (!over) {
      map = opened;
      if (left) map.hide();
      else {
        if (again && place) map.places.go(place, 'open');
        $('#view').focus({ preventScroll: true });
        if (button && 'fly' in button.dataset) map.places.fly(); // it opens the game's first card, no more
      }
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
  nameStart(); // you may have gone somewhere else meanwhile
}
function shut() { // by its button, or because it failed
  map?.hide();
  left = true;
  close();
  steps.leave(() => { if (left) { nameStart(); scrollTo(0, scrolled); } });
}
$('#close').addEventListener('click', shut);

if (why) tell(why);
else {
  for (const b of starts) { b.hidden = false; b.addEventListener('click', () => start(b.dataset.go, b)); }
  $('#startnote').hidden = false;
  if (params.has('start')) start();
}
