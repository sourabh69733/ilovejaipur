// The fight after a hard crash, a gaali muqabla: the other driver gets out, a crowd comes, and you trade insults, best of three.
//
//   const fight = createFight({ rnd, calm, phone, mode, shared, free });      // one for the page
//   street.add(fight.group); box.append(fight.panel); await fight.ready;
//   if (fight.start({ kind: 'car', at: other, me, damage: 0.6 })) ...         // false if there was one already in this ride
//   fight.step(dt, me);                                                       // every frame, also while you drive off
//   if (fight.holds) { the auto stands still, the camera goes to fight.view(aspect) }
//   fight.rest();                                                             // the ride is over or left. The next ride may have one again
//
// The rules are in bout.js, the words in words.js, who stands where in scene.js, how it looks in draw.js, what you press in panel.js.
import { createBout } from './bout.js';
import { createScene } from './scene.js';
import { createDrawing } from './draw.js';
import { createPanel } from './panel.js';

// calm: reduced motion, and twice the time to answer. phone: less detail. mode: 'full' or 'shareef'. shared: the map's uniforms (real/look.js), for the night
// free(u, v): whether somebody can stand there. words: other words, in the shape of words.js
export function createFight({ rnd = Math.random, calm = false, phone = false, mode = 'full', shared, free, words } = {}) {
  const bout = createBout({ rnd, calm, mode, words }), scene = createScene({ rnd, calm, people: phone ? 14 : 22, free }), drawing = createDrawing({ shared, phone, calm });
  const now = (done) => { if (done) panel.show(bout); return done; }, answer = (n) => now(bout.answer(n)), leave = () => now(bout.leave()), panel = createPanel({ answer, leave, wait: () => bout.wait(), rnd });
  let heard = [];
  const where = { them: () => scene.them, you: () => scene.you, uncles: () => scene.stage, crowd: () => scene.stage };
  return {
    group: drawing.group, panel: panel.box, ready: Promise.all([drawing.ready, panel.styled]),
    // kind: what the ride calls the vehicle. at: that vehicle, { u, v, h, long, wide }. me: { u, v, h }. damage: how hard it was, 0 to 1
    start({ kind, at, me, damage }) {
      if (!bout.start(kind, damage)) return false;
      scene.start(at, me, bout.who); panel.show(bout);
      return true;
    },
    answer, leave,
    step(dt, me) {
      if (Math.abs(me.speed ?? 0) > 1.5 && bout.holds && bout.state !== 'out') bout.leave(); // you drove off without a word
      bout.step(dt); scene.step(dt, bout, me); drawing.show(scene, bout, dt); panel.show(bout);
      heard = bout.heard.map(({ at, ...h }) => { const a = where[at]?.() ?? scene.stage ?? me; return { ...h, u: a.u, v: a.v }; });
    },
    get state() { return bout.state; }, // idle, out, ask, react, end, over, chase
    get holds() { return bout.holds; }, // you cannot drive and the traffic waits
    get said() { return bout.said; }, // { moment, who, text, meaning }, new each step: fight-says, fight-good, fight-weak, fight-late, fight-won, fight-lost, fight-ran
    get heard() { return heard; }, // { name, u, v, loud, chars }, new each step
    get result() { return bout.result; }, // null, or { won, left, rupees, who, kind, name, how, marks, best: { says, text, meaning } }
    // What the traffic must not drive into: all of them as one box, alive
    get boxes() { const { stage } = scene; return stage && bout.holds ? [{ u: stage.u + stage.a[0], v: stage.v + stage.a[1], h: Math.atan2(stage.a[1], stage.a[0]), long: 3.4, wide: 3.7, kind: 'fight', soft: true, wait: true, speed: 0 }] : []; },
    view: (aspect) => scene.view(aspect, bout), // { eye, at, fov }, places as [u, v, height]
    get mode() { return bout.mode; }, set mode(m) { bout.mode = m; },
    get triangles() { return drawing.triangles; }, bout, scene,
    rest() { bout.rest(); scene.step(0, bout, { u: 0, v: 0, h: 0 }); drawing.rest(); panel.show(bout); heard = []; },
    dispose() { this.rest(); drawing.dispose(); panel.dispose(); },
  };
}
