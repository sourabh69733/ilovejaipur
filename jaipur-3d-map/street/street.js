// What makes the street by Hawa Mahal a place where things happen: people in twos and threes who notice you, pigeons, a few
// leaves that stir, and at night the lamps of the traffic far down the roads. Loaded once the map is up. Everything here moves only while the traffic and the people do, so nothing is drawn
// at rest. Turn it off with data-street="off" on <html> in index.html.
import { Group } from '../vendor/three-0.187.0.c1c8ac9e.min.js';
import { createNotice } from './notice.js';
import { createBirds } from './birds.js';
import { createLitter } from './litter.js';
import { createCompany } from './company.js';
import { createFar } from './far.js';

export function createStreetLife(o) {
  const { crowd, id, vehicles } = o, group = new Group(), notice = createNotice(o), birds = createBirds(o), litter = createLitter(o), cars = [];
  group.add(birds.mesh, litter.mesh);
  crowd.turnAt(id, 9); // the lines begin where vehicles come round the square
  const company = createCompany(o), far = createFar(o);
  let hour = 12, moving = false, begun = false;
  function traffic() { // where the vehicles are now, on the map: [x, z, dx, dz, half length, half width]
    cars.length = 0;
    for (const mesh of vehicles()) {
      if (!mesh.visible || mesh.name === 'parked') continue; // those are in the walking map
      const g = mesh.geometry, a = mesh.instanceMatrix.array, w = mesh.matrixWorld.elements;
      if (!g.boundingBox) g.computeBoundingBox();
      const { min, max } = g.boundingBox;
      for (let k = 0; k < mesh.count * 16; k += 16) if (a[k + 13] > -100) cars.push([w[0] * a[k + 12] + w[8] * a[k + 14] + w[12], w[2] * a[k + 12] + w[10] * a[k + 14] + w[14], w[0] * a[k] + w[8] * a[k + 2], w[2] * a[k] + w[10] * a[k + 2], (max.x - min.x) / 2, (max.z - min.z) / 2]);
    }
    return cars;
  }
  return {
    group, notice, birds, litter, company, far, traffic,
    get begun() { return begun; }, // birds and litter have been put down
    // dt: seconds the street moves on, 0 while the traffic is off. walked: seconds you moved, for the birds you walk into then
    step(dt, walked, now) {
      hour = now.hour;
      far.step(dt);
      if (dt) notice.step(dt, now); else if (notice.now) notice.rest();
      if (!now.here) { crowd.cars = []; return; }
      const slow = now.calm || !dt, more = { you: now.me, people: crowd.here(id), traffic: traffic(), hour, slow };
      crowd.cars = dt ? cars : [];
      if (slow && moving) { birds.rest(); litter.rest(); } // calm begins: whatever is up is put down
      if (dt) company.step(dt, now.me);
      birds.step(dt || walked, more);
      litter.step(dt, more);
      moving = !slow; begun = true;
    },
    // Just before a frame. here: you are on foot by Hawa Mahal and not driving. lamps: how much traffic has its lamps on, 0 by day
    draw(dt, here, lamps) { far.draw(lamps); notice.draw(dt); birds.draw(here && birds.awake > 0); litter.draw(here); },
    rest() { notice.rest(); if (moving) { birds.rest(); litter.rest(); moving = false; } },
  };
}
