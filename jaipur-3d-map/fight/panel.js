// What you read and press during the fight: their line, your two answers with the time running out, the crowd's marks, and the way out.
// Keys: 1 and 2 (3), Tab and Enter, and W, up or Escape to drive off. A screen reader hears the line and the answers in one go.
import { SLAP, FREEZE } from './bout.js';

const TURN = 0.4, STAYS = 1.6; // seconds of a won end in which you still see your last answer, and for which the bill stays once you may drive
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const style = make('link', { rel: 'stylesheet', href: new URL('fight.css', import.meta.url).href }), styled = new Promise((done) => { style.onload = style.onerror = done; });

// answer(n), leave() and wait() as in bout.js
export function createPanel({ answer, leave, wait, rnd = Math.random }) {
  document.head.append(style);
  const bubble = () => { const who = make('b'), text = make('p', { lang: 'hi-Latn' }), meaning = make('small'); return { box: make('div', { className: 'bubble' }, who, text, meaning), who, text, meaning }; };
  const they = bubble(), mark = make('b'), shout = make('span', { lang: 'hi-Latn' }), marks = make('p', { className: 'marks' }, mark, shout), blow = make('b', { lang: 'hi-Latn' }), hit = make('p', { className: 'hit' }, blow), time = make('i'), clock = make('p', { className: 'time' }, time), replies = make('div', { className: 'replies' }), watching = make('b'), live = make('p', { className: 'live' }, 'LIVE ', watching);
  const runs = make('small'), go = make('span', { lang: 'hi-Latn' });
  const run = make('button', { type: 'button', className: 'run', onclick: () => leave() }, go, runs);
  const heard = make('p', { className: 'heard' }), box = make('section', { id: 'fight', hidden: true, tabIndex: -1, ariaLabel: 'A fight on the road' }, live, they.box, marks, hit, make('div', { className: 'foot' }, clock, replies, run), heard);
  heard.setAttribute('role', 'status');
  for (const e of [live, marks, hit, clock]) e.setAttribute('aria-hidden', 'true');
  let shown = '', count = 0, before = null;

  const keydown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (/^[1-3]$/.test(k)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) answer(+k); return; }
    if (k === 'w' || k === 'ArrowUp' || k === 'Escape') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) leave(); return; } // the gas. Still held from before the crash it does nothing
    if (/^[asd ]$|^Arrow/.test(k) && !(k === ' ' && e.target.closest?.('#fight button'))) { e.preventDefault(); e.stopPropagation(); } // nothing to steer now
  };
  box.addEventListener('focusin', (e) => { if (e.target.closest('.replies')) wait(); }); // reads the answers one by one: the time starts again
  const fill = (b, name, l) => { b.who.textContent = name; b.text.textContent = l.text; b.meaning.textContent = l.meaning ?? ''; };
  const button = ({ text, meaning }, k) => make('button', { type: 'button', onclick: () => answer(k + 1) }, make('kbd', { textContent: String(k + 1), ariaHidden: 'true' }), make('span', {}, make('b', { textContent: text, lang: 'hi-Latn' }), make('small', { textContent: meaning })));

  const watched = (n) => { count = n; watching.textContent = n > 999 ? `${(n / 1000).toFixed(1)}k` : String(n); };
  // Your answer, and what the crowd gives it. Stays on the screen while the next line is already there
  function judge({ pick, good, mark: n, shout: s, asked }) {
    [...replies.children].forEach((b, k) => { b.disabled = true; b.classList.add(asked.replies[k] === pick ? (good ? 'good' : 'weak') : 'other'); });
    clock.hidden = true; marks.hidden = false; marks.className = `marks ${good ? 'good' : 'weak'}`;
    mark.textContent = `${n}/10`; shout.textContent = s; heard.textContent = `${s} ${n} out of 10.`;
    watched(Math.max(3, Math.round(good ? count * 3.4 + 200 : count * 0.6)));
    if (replies.contains(document.activeElement) || document.activeElement === document.body) box.focus({ preventScroll: true });
  }
  // The end in up to three steps: your last answer, then the blow with what they say to it, then the bill
  function finish({ closing, result, name }, step) {
    const { won, uncle } = closing, { rupees } = result;
    hit.hidden = won || step !== 'told'; blow.textContent = closing.hit;
    marks.hidden = !won && step === 'told';
    marks.className = `marks sum ${won ? 'good' : 'weak'}`; mark.textContent = `${rupees < 0 ? '-' : '+'}₹${Math.abs(rupees)}`; shout.textContent = won ? 'Jeet gaye!' : 'Hisaab!';
    if (step !== 'told') return;
    they.box.className = `bubble ${won ? 'lost' : 'won'}`; fill(they, name, closing);
    const says = bubble(); fill(says, 'Chai wale uncle', uncle); says.box.classList.add('uncle'); replies.replaceChildren(says.box);
    watched(won ? count * 6 : count * 9); // a slap is what they came for
    heard.textContent = `${won ? 'You won' : `${closing.hit} You lost`}, ${Math.abs(rupees)} rupees. ${closing.text} ${closing.meaning}`;
  }
  function enter(bout, step) {
    const { state, now, cheer, name } = bout;
    if (state === 'end' && step) { finish(bout, step); return; }
    if (state === 'react' && box.dataset.state === 'react') { fill(they, name, now); return; } // they have the next one ready
    box.dataset.state = state;
    if (state === 'out') { they.box.className = 'bubble'; they.box.hidden = !now; if (now) fill(they, name, now); marks.hidden = clock.hidden = hit.hidden = true; replies.replaceChildren(); go.textContent = 'Bhaag!'; runs.textContent = 'Drive off'; if (!now) watched(40 + Math.floor(rnd() * 60)); heard.textContent = `${name} gets out. A crowd comes.`; }
    if (state === 'ask') {
      they.box.className = 'bubble'; they.box.hidden = clock.hidden = false;
      fill(they, name, now); replies.replaceChildren(...now.replies.map(button));
      heard.textContent = `${cheer ? `${cheer.shout} ${cheer.mark} out of 10. ` : ''}${now.text} ${now.meaning} ${now.replies.map((r, k) => `${k + 1}: ${r.text} ${r.meaning}`).join(' ')}`;
    }
    if (state === 'react' || state === 'end') judge(bout.answered);
    live.hidden = state === 'out';
    if (state === 'end') { go.textContent = 'Chalo!'; runs.textContent = 'Drive on'; }
  }
  function open() { before = document.activeElement; box.hidden = false; addEventListener('keydown', keydown, true); box.focus({ preventScroll: true }); }
  // You drive: the keys are yours again, but the bill and what they said stay a moment
  function after(bout) { if (box.dataset.state === 'over') return; if (!/told|bill/.test(shown.slice(-4))) { close(); return; } finish(bout, 'bill'); free(); box.dataset.state = 'over'; }
  function free() {
    const mine = box.contains(document.activeElement);
    removeEventListener('keydown', keydown, true);
    if (mine && before?.isConnected) before.focus({ preventScroll: true });
    before = null;
  }
  function close() { if (box.hidden) return; box.hidden = true; free(); box.dataset.state = shown = heard.textContent = ''; }
  return {
    box, styled,
    show(bout) {
      const { state, time: t, closing } = bout;
      if (state === 'over' && t < STAYS && !box.hidden) { after(bout); return; }
      if (!bout.holds) { close(); return; }
      if (box.hidden) open();
      const step = state !== 'end' ? '' : closing.won ? (t < TURN ? '' : 'told') : t < SLAP ? '' : t < SLAP + FREEZE ? 'told' : 'bill', key = `${state}${bout.round}${bout.now?.text}${step}`;
      if (key !== shown) { shown = key; enter(bout, step); }
      if (state === 'ask') marks.hidden = !bout.cheer;
      if (state === 'ask') { const { left } = bout; time.style.transform = `scaleX(${left.toFixed(3)})`; clock.classList.toggle('late', left < 0.34); }
    },
    dispose() { close(); box.remove(); },
  };
}
