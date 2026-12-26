// The street without a browser: runs real/street-worker.js in Node, with its pictures left out, and gives the ground as walk.js
// reads it. For check-footpath.mjs, which places things on it and drives over it.
import vm from 'node:vm';
import { serialize, deserialize } from 'node:v8';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createGround } from '../../jaipur-3d-map/walk.js';

const REAL = fileURLToPath(new URL('../../jaipur-3d-map/real/', import.meta.url));
// It takes 15 seconds. keep: a file to write it to, for other processes, which find it in the variable GROUND
export async function streetOf(keep = null) {
  const d = process.env.GROUND ? deserialize(readFileSync(process.env.GROUND)) : await build();
  if (keep) writeFileSync(keep, serialize({ map: d.map, things: d.things, parked: d.parked, people: d.people }));
  const g = createGround(d.map, (u, v) => [v, -u], (x, z) => [-z, x]); // walk.js with u, v for the page's x, z
  g.setThings(d.things);
  return { ground: { room: g.room, height: g.height, solid: (u, v, y) => g.solid(u, y, v) }, standing: d.parked, people: d.people.map(([, x, z]) => [-z, x]), things: d.things };
}
async function build() {
  let done; const answer = new Promise((r) => { done = r; });
  const c = { console, performance, setTimeout, postMessage: (d) => done(d), fetch: async () => ({ ok: true, json: async () => JSON.parse(readFileSync(`${REAL}street.json`, 'utf8')) }) };
  c.self = c; vm.createContext(c);
  c.importScripts = (...files) => { for (const f of files) vm.runInContext(readFileSync(REAL + f, 'utf8'), c, { filename: f }); };
  vm.runInContext(readFileSync(`${REAL}street-worker.js`, 'utf8').replace(/paintAtlas\(\)/g, '[]').replace(/paintNoise\(\)/g, '({ buffer: null })'), c, { filename: 'street-worker.js' });
  c.onmessage({ data: { url: 'street.json', stall: true } });
  const d = await answer;
  if (d.error) throw new Error(d.error);
  return d;
}
