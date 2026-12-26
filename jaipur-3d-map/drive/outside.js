// What events/ has on the road, as ride.js wants it. Only sums, so that Node can drive through it (tools/3d-tiles/drive-rides.mjs).
const WHEELS = /convoy|ambulance|scooter|erickshaw|cab/, AHEAD = 95, BEHIND = -45; // what drives. And metres from you: farther off it is not there for the traffic

// events: createEvents or createSums. { boxes, more }, the last two of ride.step()
export function outside(route, me, events) {
  const seen = {}, boxes = [];
  for (const b of events.boxes) {
    const on = route.ahead(me.s, b.s);
    if (on < BEHIND || on > AHEAD) continue;
    const n = seen[b.kind] = (seen[b.kind] ?? 0) + 1, wheels = WHEELS.test(b.kind);
    boxes.push({ ...b, wheels, key: (wheels && b.kind !== 'cab') || b.kind === 'cow' ? b.kind + n : null }); // key: to pass it closely counts. Not people
  }
  let { clear } = events;
  if (clear) { // the row for the convoy, as far as its first car and a little farther
    let to = route.ahead(me.s, clear.to);
    for (const b of boxes) if (b.kind === 'convoy') to = Math.max(to, route.ahead(me.s, b.s) + 35);
    clear = { ...clear, to: route.wrap(me.s + to) };
  }
  return { boxes, more: { clear, gravity: events.gravity } };
}
