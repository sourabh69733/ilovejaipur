// The people you can talk to: where they stand, what they wear, and the mark over them. What they say is in a file of their own,
// loaded with talk.js when you start talking. Another person needs a row here and that file.
import { Vector3 } from '../vendor/three-0.187.0.c1c8ac9e.min.js';

// at: where they stand and you: where you do, in the place's own [u, v]. sight: what they point at, on the map [x, y, z].
export const WHO = [
  {
    id: 'madan', name: 'Madan ji', place: 'hawa-mahal', at: [81.25, 14.25], you: [81.25, 12.5], sight: [2159.4, 9, -2100.8], keep: 3.4, // keep: metres to each side that others leave free
    outfit: { kind: 'kurta', extras: ['turban', 'moustache'], top: '#2C7566', low: '#EDE6D6', skin: '#A06E4C', hair: '#6E6963', shoe: '#6A452E', accent: '#E08A2B', sleeves: true, tall: 1, broad: 1.08 },
  },
];
const NEAR = 3.6, SEEN = 28;

// The mark over whoever you can talk to, and over an auto you can drive, and the button once you are close. who: rows as above, or
// { id, button, said }. person(w): their Person, or any { x, y, z }, or null
export function createMarks({ who = WHO, box, button, camera, canvas, person, announce }) {
  const at = new Vector3(), marks = who.map((w) => { const e = document.createElement('i'); e.className = 'talkmark'; e.hidden = true; box.append(e); return { w, e }; });
  let close = null;
  return {
    get close() { return close; },
    draw(me, show) { // me: where you are, show: whether you are free to talk at all
      let now = null;
      for (const { w, e } of marks) {
        const p = show ? person(w) : null, d = p ? Math.hypot(p.x - me.x, p.z - me.z) : Infinity;
        if (d < NEAR) now = w;
        if (d < SEEN) at.set(p.x, p.y + 2.12, p.z).project(camera);
        const seen = d < SEEN && at.z < 1 && Math.abs(at.x) < 1.05 && Math.abs(at.y) < 1.05;
        if (e.hidden === seen) e.hidden = !seen;
        if (seen) e.style.transform = `translate(${((at.x + 1) / 2 * canvas.clientWidth).toFixed(1)}px, ${((1 - at.y) / 2 * canvas.clientHeight).toFixed(1)}px) scale(${Math.min(1, Math.max(0.55, 5 / d)).toFixed(3)})`;
      }
      if (now === close) return;
      close = now;
      button.hidden = !now;
      if (now) { button.firstChild.textContent = now.button ?? `Talk to ${now.name}`; announce(now.said ?? `${now.name} is here. Press E to talk.`); }
    },
  };
}
