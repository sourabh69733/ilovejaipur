// The ten places: their pins over the map, the list, and the card with hours, prices and links. Everything shown comes
// from places.json, which tools/3d-tiles/check-places.py checks against the site's own guides.
import { Vector3 } from './vendor/three-0.187.0.c1c8ac9e.min.js';
import { hourAt, clock } from './sun.js';

const $ = (s) => document.querySelector(s);
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

// Open or closed by the listed hours, in Jaipur time
export function openNow(place, ms = Date.now()) {
  if (!place.open) return null;
  const minute = hourAt(ms) * 60;
  return place.open.some(([a, b]) => minute >= a && minute < b);
}

// What the card and a screen reader say of it. It names the time it means, as the light shown can be of another
export const sayOpen = (place, ms = Date.now()) => { const now = openNow(place, ms); return now === null ? '' : `${now ? 'Open now' : 'Closed now'} (${clock(ms)} in Jaipur), by listed hours`; };

// onGo(place, how): the visitor chose a place. how: 'list', 'pin', 'step' or 'url'. hidden: ids of places switched off.
// failed(id): its 3D could not be loaded.
export function createPlaces({ data, hidden, failed, camera, canvas, onGo, onOverview, onKite, onTalk, onDrive }) {
  const places = data.places.filter((p) => !hidden.has(p.id)), byId = new Map(places.map((p) => [p.id, p])), at = new Vector3();
  const pinBox = $('#pins'), card = $('#card'), list = $('#list');
  let shown = null;

  /* ---------- pins ---------- */
  const pins = places.map((p) => {
    const b = make('button', { type: 'button', className: 'mark' }, make('span', { textContent: p.name }));
    b.setAttribute('aria-label', p.name); // the name can be hidden
    b.addEventListener('click', () => onGo(p, 'pin'));
    pinBox.append(b);
    return { p, b, y: 0 };
  });
  // Drawn with each frame while seen from high up. A name that would cover another keeps only its dot.
  function draw({ heightAt, span, foot, near }) {
    const show = !foot && span > 700;
    pinBox.hidden = !show;
    if (!show) return;
    const w = canvas.clientWidth, h = canvas.clientHeight, taken = [];
    const order = pins.map((pin) => {
      const [x, y] = pin.p.at;
      at.set(x, heightAt(x, -y) + 25, -y).project(camera);
      return { pin, x: (at.x + 1) / 2 * w, y: (1 - at.y) / 2 * h, z: at.z };
    }).sort((a, b) => b.y - a.y);
    for (const { pin, x, y, z } of order) {
      const off = z > 1 || x < 8 || x > w - 8 || y < 70 || y > h - 60 || (pin.p.id === near && span < 1400);
      pin.b.hidden = off;
      if (off) continue;
      const wide = pin.p.name.length * 7.4 + 20, flip = x + wide > w, box = flip ? [x - wide, y - 24, x + 6, y + 4] : [x - 6, y - 24, x + wide, y + 4]; // by the right edge the name goes on the left
      const crowded = taken.some((t) => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1]);
      pin.b.classList.toggle('dot', crowded);
      if (!crowded) taken.push(box);
      pin.b.classList.toggle('flip', flip && !crowded);
      pin.b.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)${flip && !crowded ? ' translate(calc(16px - 100%))' : ''}`;
    }
  }

  /* ---------- the list ---------- */
  for (const p of places) {
    const b = make('button', { type: 'button' }, make('b', { textContent: p.name }), make('span', { textContent: `${p.kind}${p.model === '3d' ? ' · 3D' : ''}` }));
    b.addEventListener('click', () => { openList(false); onGo(p, 'list'); });
    list.querySelector('ol').append(make('li', {}, b));
  }
  const openList = (open) => { list.hidden = !open; $('#places').setAttribute('aria-expanded', String(open)); };
  const back = () => { openList(false); $('#places').focus({ preventScroll: true }); };
  $('#places').addEventListener('click', () => {
    if (!list.hidden) { openList(false); return; }
    openList(true);
    card.hidden = true;
    onOverview();
    list.querySelector('ol button').focus({ preventScroll: true });
  });
  list.querySelector('.shut').addEventListener('click', back);
  list.addEventListener('keydown', (e) => { if (e.key === 'Escape') back(); });

  /* ---------- the card ---------- */
  function fill(p) {
    shown = p;
    const now = openNow(p), k = places.indexOf(p), prev = places[(k + places.length - 1) % places.length], next = places[(k + 1) % places.length];
    const line = (label, text) => text && make('p', {}, make('b', { textContent: `${label} ` }), text);
    const price = p.entry ?? (p.indian === p.international ? p.indian : p.indian ? `Indian visitors ${p.indian}, foreign visitors ${p.international}` : null);
    const guide = make('a', { href: `..${p.source}`, textContent: 'Read the guide', target: '_blank', rel: 'noopener' });
    const road = make('a', { href: `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`, textContent: 'Directions', target: '_blank', rel: 'noopener' });
    card.replaceChildren(
      make('header', {},
        make('h2', { textContent: p.name, tabIndex: -1 }),
        make('p', { className: 'kind', textContent: `${p.kind} · ${p.note ? 'Illustration in 3D' : p.model === '3d' ? 'In 3D' : 'On the map, not built in 3D yet'}` }),
        make('button', { type: 'button', className: 'shut', ariaLabel: 'Close the card', textContent: '✕', onclick: () => { card.hidden = true; $('#places').focus({ preventScroll: true }); } })),
      ...[
        line('Hours', p.hours ?? 'Not confirmed. Check before you go.'),
        now !== null && make('p', { className: now ? 'open' : 'closed', textContent: sayOpen(p) }),
        price && line('Price', price),
        p.best && line('Best time', p.best),
        p.tip && line('Tip', p.tip),
        failed(p.id) && make('p', { className: 'note', textContent: 'Its 3D view did not load.' }),
        p.note && make('p', { className: 'note', textContent: p.note }), // what is not as it is there
        p.id === 'hawa-mahal' && onTalk && p.model === '3d' && make('button', { type: 'button', className: 'fly', textContent: 'Talk to a shopkeeper', onclick: () => onTalk() }),
        p.id === 'hawa-mahal' && onDrive && p.model === '3d' && make('button', { type: 'button', className: 'fly', textContent: 'Drive an auto', onclick: () => onDrive() }),
        p.id === 'jal-mahal' && onKite && p.model === '3d' && make('button', { type: 'button', className: 'fly', textContent: 'Fly a kite', onclick: onKite }),
      ].filter(Boolean),
      make('p', { className: 'links' }, guide, road),
      make('p', { className: 'steps' },
        make('button', { type: 'button', textContent: `← ${prev.name}`, onclick: () => onGo(prev, 'step') }),
        make('button', { type: 'button', textContent: `${next.name} →`, onclick: () => onGo(next, 'step') })),
    );
    card.hidden = false;
  }
  // Times on the card follow the clock
  setInterval(() => { if (shown && !card.hidden && !document.hidden) fill(shown); }, 60000);

  return {
    places, byId, draw,
    all: new Map(data.places.map((p) => [p.id, p])), // with those switched off, for where they are
    refresh() { if (shown && !card.hidden) fill(shown); },
    show(p, focus) { openList(false); fill(p); if (focus) card.querySelector('h2').focus({ preventScroll: true }); },
    hide() { card.hidden = true; openList(false); },
    get open() { return !card.hidden; },
  };
}
