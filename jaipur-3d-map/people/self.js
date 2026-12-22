// Your character: how you look and how you see. A sheet to change both, kept in this browser for the next visit.
import { DYES, SKINS } from './person.js';

const KEY = 'jaipur-3d-me';
const LOOKS = {
  traveller: { name: 'Traveller', kind: 'shirt', extras: ['pack', 'hat'], top: '#6C8FB5', low: '#93866F', accent: '#D9C49A', shoe: '#6A452E' },
  kurta: { name: 'Kurta and turban', kind: 'kurta', extras: ['turban', 'moustache'], top: '#F0EADC', low: '#EDE6D6', accent: '#C22C44', shoe: '#6A452E', sleeves: true },
  sari: { name: 'Sari', kind: 'sari', extras: ['bun'], top: '#E6B733', low: '#C22C44', accent: '#E6B733', shoe: '#6A452E' },
  salwar: { name: 'Salwar kameez', kind: 'womanKurta', extras: ['scarf'], top: '#1F8574', low: '#F0EADC', accent: '#E08A2B', shoe: '#6A452E', sleeves: true },
  student: { name: 'Jeans and pack', kind: 'womanShirt', extras: ['pack', 'glasses'], top: '#DB6396', low: '#2A3552', accent: '#3564AB', shoe: '#DEDAD0' },
};
const COLOURS = ['#F0EADC', ...DYES.bright.slice(0, 7), '#6C8FB5', '#2F4168', '#3A3E47'];
const HAIRS = ['#1A1411', '#4A2F1E', '#8A5A30', '#75706A'];

const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
const saved = read(), one = (v, list, other) => (list.includes(v) ? v : other);
const state = { look: one(saved.look, Object.keys(LOOKS), 'traveller'), skin: one(saved.skin, SKINS, SKINS[1]), hair: one(saved.hair, HAIRS, HAIRS[0]), top: one(saved.top, COLOURS, null), low: one(saved.low, COLOURS, null), back: saved.back >= 0 && saved.back <= 7 ? saved.back : 3.8, field: saved.field >= 40 && saved.field <= 95 ? saved.field : 60 };
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private browsing: it lasts for this visit */ } };

export const pov = { back: state.back, field: state.field };
export function outfit() {
  const l = LOOKS[state.look], woman = l.kind !== 'shirt' && l.kind !== 'kurta';
  return { shoe: '#2C231D', sleeves: false, broad: 1.02, tall: woman ? 0.95 : 1, ...l, skin: state.skin, hair: state.hair, top: state.top ?? l.top, low: state.low ?? l.low };
}

export function createSelf({ sheet, button, nav, wear, onShow }) {
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const press = (b, on) => b.setAttribute('aria-pressed', String(on)), marks = [];
  const pick = (label, list, get, set, body) => {
    const row = make('div', { className: 'row' });
    row.setAttribute('role', 'group'); row.setAttribute('aria-label', label);
    for (const v of list) { const b = body(v); b.type = 'button'; b.addEventListener('click', () => { set(v); keep(); mark(); }); marks.push(() => press(b, get() === v)); row.append(b); }
    return [make('h3', { textContent: label }), row];
  };
  const swatch = (name) => (hex) => { const b = make('button', { className: 'swatch', title: hex ?? 'As it comes' }); b.setAttribute('aria-label', hex ? `${name} ${1 + (name === 'Skin' ? SKINS : name === 'Hair' ? HAIRS : COLOURS).indexOf(hex)}` : `${name} as it comes`); if (hex) b.style.background = hex; else b.textContent = '↺'; return b; };
  const dress = () => { wear(outfit()); nav.pose(true); };
  const views = [[0, 'My eyes'], [3.8, 'Behind me'], [6.5, 'Farther back']], near = (back) => views.reduce((a, b) => (Math.abs(b[0] - back) < Math.abs(a[0] - back) ? b : a))[0];
  const range = make('input', { type: 'range', min: 40, max: 95, step: 1, id: 'field' }), degrees = make('output');
  range.addEventListener('input', () => nav.setPov({ field: +range.value }));
  const shut = make('button', { type: 'button', className: 'shut', textContent: '✕' });
  shut.setAttribute('aria-label', 'Close');
  sheet.append(
    make('header', {}, make('h2', { textContent: 'My character' }), shut),
    ...pick('Clothes', Object.keys(LOOKS), () => state.look, (v) => { state.look = v; state.top = state.low = null; dress(); }, (v) => make('button', { textContent: LOOKS[v].name })),
    ...pick('Upper colour', [null, ...COLOURS], () => state.top, (v) => { state.top = v; dress(); }, swatch('Upper colour')),
    ...pick('Lower colour', [null, ...COLOURS], () => state.low, (v) => { state.low = v; dress(); }, swatch('Lower colour')),
    ...pick('Skin', SKINS, () => state.skin, (v) => { state.skin = v; dress(); }, swatch('Skin')),
    ...pick('Hair', HAIRS, () => state.hair, (v) => { state.hair = v; dress(); }, swatch('Hair')),
    ...pick('Point of view', views.map((v) => v[0]), () => near(nav.pov.back), (v) => { nav.pose(false); nav.setPov({ back: v }); }, (v) => make('button', { textContent: views.find((q) => q[0] === v)[1] })),
    make('h3', {}, make('label', { htmlFor: 'field', textContent: 'Field of view ' }), degrees), range,
  );
  function mark() {
    const { back, field } = nav.pov;
    Object.assign(state, { back, field });
    range.value = field; degrees.textContent = `${Math.round(field)}°`;
    for (const m of marks) m();
  }
  let later = 0;
  const show = (on) => {
    if (sheet.hidden !== on) return;
    sheet.hidden = !on;
    button.setAttribute('aria-expanded', String(on));
    onShow(on);
    nav.pose(on);
    if (on) { mark(); sheet.scrollTop = 0; shut.focus({ preventScroll: true }); } else if (sheet.contains(document.activeElement) || document.activeElement === document.body) button.focus({ preventScroll: true });
  };
  button.addEventListener('click', () => show(sheet.hidden));
  shut.addEventListener('click', () => show(false));
  sheet.addEventListener('keydown', (e) => { if (e.key === 'Escape') { show(false); e.stopPropagation(); } });
  mark();
  return { hide: () => show(false), changed() { mark(); clearTimeout(later); later = setTimeout(keep, 400); } };
}

// The thumb pad on touch screens: push it the way you want to go, to its edge to run
export function createPad(pad, nav, onUse) {
  const knob = pad.firstElementChild;
  let id = null;
  const set = (x, y) => { knob.style.transform = `translate(${x * 34}px, ${-y * 34}px)`; nav.steer(x, y); };
  const move = (e) => {
    const r = pad.getBoundingClientRect(), half = r.width / 2 - 14;
    let x = (e.clientX - r.left - r.width / 2) / half, y = -(e.clientY - r.top - r.height / 2) / half;
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    set(x, y);
  };
  pad.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; try { pad.setPointerCapture(id); } catch { /* it is gone already */ } e.preventDefault(); move(e); onUse(); });
  pad.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(name, (e) => { if (e.pointerId === id) { id = null; set(0, 0); } });
  pad.addEventListener('contextmenu', (e) => e.preventDefault());
}
