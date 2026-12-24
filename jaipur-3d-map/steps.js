// The browser's Back button. Opening the 3D view adds a step to its history, and so do a place you go to and whatever takes over
// the screen: a talk, the kite game, a postcard. Back takes the last one away. Closing something by its own button takes its step
// away too, so that no press of Back does nothing. history.state is { at: how many steps into the 3D view, open: ids of what is open }.
let inside = false, at = 0, last = location.href, open = [], ids = 0, waiting = null, onLeft = () => {}, onPlace = () => {};

// Going back takes the browser a moment, so all that follows waits for it
const queue = [];
const next = () => { while (!waiting && queue.length) queue.shift()(); };
const run = (job) => { queue.push(job); next(); };
const depth = () => history.state?.at ?? 0;
const back = (count, then) => run(() => {
  const n = count();
  if (n <= 0) { then?.(); return; }
  const done = () => { clearTimeout(timer); waiting = null; then?.(); next(); }, timer = setTimeout(done, 1500);
  waiting = done;
  history.go(-n);
});
const write = (how, step, url) => {
  try { history[how]({ at: step, open: open.map((l) => l.id) }, '', url); } catch { return false; } // Safari allows 100 in half a minute
  at = step; last = location.href;
  return true;
};
const home = () => { at = 0; history.replaceState(null, '', last); }; // back on the page, whose button names the place you were at

// Makes what is open match the step the browser is at
function settle() {
  const to = depth(), here = history.state?.open ?? [];
  if (!inside) { if (to) back(() => depth(), home); return; } // Forward, to a 3D view that is closed
  const gone = here.filter((id) => !open.some((l) => l.id === id)).length;
  if (gone) { back(() => gone, settle); return; } // Forward, to something that is closed
  const closed = open.filter((l) => !here.includes(l.id)).reverse(), went = at - to;
  open = open.filter((l) => here.includes(l.id));
  at = to;
  for (const l of closed) { l.open = false; l.close(); }
  if (!to) { inside = false; home(); onLeft(); return; }
  last = location.href;
  if (went !== closed.length) onPlace();
}
addEventListener('popstate', () => { if (waiting) waiting(); else settle(); });

// Loaded again in the middle of the 3D view, or come back to from another page: the page shows, so go to its step
if (depth()) {
  waiting = () => {};
  const go = () => { const rest = queue.splice(0); waiting = null; back(depth, home); queue.push(...rest); next(); }; // before all else
  if (document.readyState === 'complete') go(); else addEventListener('load', () => setTimeout(go), { once: true });
}

export const steps = {
  // The 3D view opens. left: Back has closed it. place: Back or Forward has gone to another place, now in the address
  enter(left, place) { inside = true; onLeft = left; onPlace = place; run(() => { at = 0; write('pushState', 1, location.href); }); },
  // It was closed by its button. then: once the address is the page's again
  leave(then) { if (!inside) { then?.(); return; } inside = false; open = []; back(() => at, () => { home(); then?.(); }); },
  // The address for where you are now, as a step of its own (own) or in place of this one. The same place twice is one step.
  place(own, url) { run(() => { if (!inside) return; const to = url(), more = own && to !== location.href; write(more ? 'pushState' : 'replaceState', more ? at + 1 : at, to); }); },
  // Something takes over the screen. close: what Back does. done(): it was closed in another way
  layer(close) {
    const l = { id: `${Date.now()}.${++ids}`, open: true, pushed: false, close, done() { if (!l.open) return; l.open = false; open = open.filter((o) => o !== l); back(() => (l.pushed && inside ? 1 : 0), () => { at = depth(); }); } };
    run(() => { if (!l.open || !inside) return; open.push(l); l.pushed = write('pushState', at + 1, location.href); });
    return l;
  },
};
