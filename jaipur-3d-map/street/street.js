// What makes the street by Hawa Mahal a place where things happen. Loaded once the map is up. Everything here moves only while the
// traffic and the people do, so nothing is drawn at rest. Turn it off with data-street="off" on <html> in index.html.
import { createNotice } from './notice.js';

export function createStreetLife(o) {
  const notice = createNotice(o);
  return {
    notice,
    step(dt, now) { notice.step(dt, now); },
    draw(dt) { notice.draw(dt); },
    rest() { notice.rest(); },
  };
}
