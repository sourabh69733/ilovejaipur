// A postcard: you, the place, its light and the time in Jaipur, with the credits on the picture itself. Loaded only when asked for.
// Nothing is uploaded or kept. The picture is made on this device and stays here until you save or share it.
import { clock } from '../sun.js';

// What each place owes a name to. tools/3d-tiles/check-credits.py compares these with the credits page. CC0 photos need none.
export const CREDITS = {
  map: 'Map: © OpenStreetMap contributors, Overture Maps Foundation, Google Open Buildings (CC BY 4.0), Microsoft ML Buildings (ODbL).',
  hills: 'Hills: produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.',
  'hawa-mahal': 'Auto-rickshaw by bhagathartworks and depths from MegaScenes by Tung et al., CC BY 4.0.',
  'jal-mahal': 'Palace front from photos by Noon Plastic and Utkarsh Goel, CC BY 4.0.',
  'jantar-mantar': 'Stone from photos by Ninara and Güldem Üstün, CC BY 2.0, and by Srilakshmi1991 and Gerd Eichmann, CC BY 4.0.',
  end: 'Changed. Links and details: ilovejaipur.in/jaipur-3d-map/credits',
};
const SIZES = { tall: [1080, 1440], wide: [1500, 1080] }, EDGE = 28;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const style = make('link', { rel: 'stylesheet', href: new URL('card.css', import.meta.url).href }), styled = new Promise((done) => { style.onload = style.onerror = done; });

// place: { id, name }. near: ids of the places built round you. ms: the time whose light is shown, live: whether that is now.
// take(w, h, view): draws the map that size and returns its canvas. view: { turn, tilt, face }. kite: metres, after a game. told: { line, text } after a talk: for the picture, and to share.
export async function createCard({ box, place, near, ms, live, look, kite = null, told = null, narrow, take, announce, onClose }) {
  if (!style.isConnected) document.head.append(style);
  await styled;
  await Promise.all(["600 54px 'Fraunces'", "400 17px 'DM Sans'", "600 27px 'DM Sans'"].map((f) => document.fonts.load(f).catch(() => {})));
  const view = { turn: look.turn, tilt: clamp(look.tilt, 90, 114), face: kite === null }, picture = make('canvas', { className: 'card' }), pen = picture.getContext('2d');
  let shape = narrow ? 'tall' : 'wide', file = null, making = null, drawn = 0, gone = false;
  const day = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'long', year: 'numeric' }).format(ms);
  const when = live ? `${day}, ${clock(ms)} in Jaipur` : `In the light of ${clock(ms)}, Jaipur time`, credit = [CREDITS.map, CREDITS.hills, ...near.map((id) => CREDITS[id]).filter(Boolean), CREDITS.end].join(' ');
  const words = () => told ? `${told.text}: ${location.origin}${location.pathname}?place=${place.id}` : `${kite === null ? `Me at ${place.name} in the 3D map of Jaipur.` : `My kite climbed to ${kite} m over Jal Mahal in Jaipur.`} ${kite === null ? 'Walk there too' : 'Fly one too'}: ${location.origin}${location.pathname}?place=${place.id}`;

  function lines(text, wide) {
    const all = [];
    let line = '';
    for (const word of text.split(' ')) { const next = line ? `${line} ${word}` : word; if (pen.measureText(next).width > wide && line) { all.push(line); line = word; } else line = next; }
    return [...all, line];
  }
  function draw(quick = false) {
    const [w, h] = SIZES[shape], wide = w - EDGE * 2;
    if (picture.width !== w || picture.height !== h) { picture.width = w; picture.height = h; }
    pen.font = "400 17px 'DM Sans', system-ui, sans-serif";
    const small = lines(credit, wide), foot = 116 + small.length * 23 + 14, high = h - EDGE - foot, k = quick ? 0.5 : 1;
    const shot = take(Math.round(wide * k), Math.round(high * k), view);
    pen.fillStyle = '#FFF6E9'; pen.fillRect(0, 0, w, h);
    pen.drawImage(shot, EDGE, EDGE, wide, high);
    pen.textBaseline = 'alphabetic'; pen.textAlign = 'left'; pen.fillStyle = '#6D4A4F';
    small.forEach((line, n) => pen.fillText(line, EDGE, EDGE + high + 136 + n * 23));
    pen.fillStyle = '#4B1727'; pen.font = "600 54px 'Fraunces', Georgia, serif";
    pen.fillText(`${place.name}, Jaipur`, EDGE, EDGE + high + 62);
    pen.font = "600 27px 'DM Sans', system-ui, sans-serif"; pen.fillStyle = '#2A1118';
    pen.fillText(told ? `${told.line} ${when}` : kite === null ? when : `My kite climbed to ${kite} m. ${when}`, EDGE, EDGE + high + 102);
    { pen.textAlign = 'right'; pen.fillStyle = '#B04A56'; pen.fillText('ilovejaipur.in', w - EDGE, EDGE + high + 58); }
    picture.setAttribute('aria-label', `Postcard: ${kite === null ? 'you' : 'you and your kite'} at ${place.name}. ${when}.`);
    file = null;
    clearTimeout(making);
    if (!quick) making = setTimeout(prepare, 200); // made ahead, as a share must follow the tap at once
  }
  const prepare = () => file ?? (file = new Promise((done) => picture.toBlob(done, 'image/jpeg', 0.9)).then((blob) => (file = new File([blob], `${place.id}-${new Date(ms + 198e5).toISOString().slice(0, 10)}.jpg`, { type: 'image/jpeg' }))));
  const soon = (quick) => { cancelAnimationFrame(drawn); drawn = requestAnimationFrame(() => { if (!gone) draw(quick); }); };

  /* ---------- the ways out ---------- */
  async function share() { // counted here one day
    try { await navigator.share({ files: [file instanceof File ? file : await prepare()], text: words() }); } catch (error) { if (error.name !== 'AbortError') say('Sharing did not work here. You can save the picture instead.'); }
  }
  async function shareText() { try { await navigator.share({ text: words() }); } catch (error) { if (error.name !== 'AbortError') copy(); } }
  async function save() {
    const f = await prepare(), url = URL.createObjectURL(f);
    make('a', { href: url, download: f.name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    say(`Saved as ${f.name}.`);
  }
  async function copy() { try { await navigator.clipboard.writeText(words()); say('Text copied.'); } catch { say(words()); } } // then it can be copied by hand

  /* ---------- on the screen ---------- */
  const button = (textContent, onclick, label) => { const b = make('button', { type: 'button', textContent, onclick }); if (label) b.setAttribute('aria-label', label); return b; };
  const status = make('p', { className: 'status' }), say = (text) => { status.textContent = text; };
  status.setAttribute('role', 'status');
  const press = (b, on) => { b.setAttribute('aria-pressed', String(on)); return b; };
  const turnBy = (by) => () => { view.turn += by; draw(); };
  const face = press(button('Face the camera', () => { view.face = !view.face; press(face, view.face); draw(); }), view.face);
  const wide = press(button('Wide', () => { shape = shape === 'wide' ? 'tall' : 'wide'; press(wide, shape === 'wide'); draw(); }), shape === 'wide');
  let files = false;
  try { files = !!navigator.canShare?.({ files: [new File([new Blob(['x'])], 'x.jpg', { type: 'image/jpeg' })] }); } catch { /* then it can be saved */ }
  picture.setAttribute('role', 'img');
  const title = make('h2', { textContent: 'Postcard', tabIndex: -1 }), main = files ? button('Share picture', share) : button('Save picture', save);
  main.className = 'main';
  box.replaceChildren(
    make('header', {}, title, button('✕', () => close(), 'Close the postcard')),
    make('div', { className: 'frame' }, picture),
    make('p', { className: 'row' }, button('↺', turnBy(12), 'Turn the picture left'), button('↻', turnBy(-12), 'Turn the picture right'), ...(kite === null ? [face] : []), wide),
    make('p', { className: 'row' }, main, ...(files ? [button('Save picture', save)] : []), ...(navigator.share ? [button('Share text', shareText)] : []), button('Copy text', copy)),
    status);
  say('Drag the picture to turn it.');

  let from = null;
  picture.addEventListener('pointerdown', (e) => { from = [e.clientX, e.clientY]; picture.setPointerCapture(e.pointerId); });
  picture.addEventListener('pointermove', (e) => {
    if (!from) return;
    view.turn -= (e.clientX - from[0]) * 0.16; view.tilt = clamp(view.tilt - (e.clientY - from[1]) * 0.12, 78, 122); // to the right looks right, as on foot
    from = [e.clientX, e.clientY];
    soon(true);
  });
  for (const name of ['pointerup', 'pointercancel']) picture.addEventListener(name, () => { if (from) { from = null; soon(false); } });
  const keydown = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
  addEventListener('keydown', keydown, true);

  function close() {
    if (gone) return;
    gone = true;
    clearTimeout(making); cancelAnimationFrame(drawn);
    removeEventListener('keydown', keydown, true);
    box.hidden = true; box.replaceChildren();
    onClose();
  }
  draw();
  box.hidden = false;
  title.focus({ preventScroll: true });
  announce(picture.getAttribute('aria-label'));
  return { close, view, get file() { return file; } };
}
