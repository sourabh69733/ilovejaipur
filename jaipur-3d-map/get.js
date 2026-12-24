// Downloads for the map. Whatever fails is tried once more, a moment later. Then the caller has to say so.
import { FILES } from './files.js';

// job(true) is the second try. It must go past the browser's cache: a fingerprinted name that was missing while a new version of the
// site was going out is kept as missing for a year.
const again = (job) => job(false).catch(() => new Promise((done) => setTimeout(done, 700)).then(() => job(true)));

// Where a file is. Data files carry a fingerprint in their name: tiles/0_0.bin.gz is tiles/0_0.1a2b3c4d.bin.gz
export const urlOf = (name) => new URL(name.replace(/(\.[a-z.]+)$/, (end) => (FILES[name] ? `.${FILES[name]}${end}` : end)), import.meta.url).href;

export const get = (name) => again(async (second) => {
  const r = await fetch(urlOf(name), { cache: second ? 'reload' : 'default' });
  if (!r.ok) throw new Error(`${r.status} for ${name}`);
  return r.blob();
});
export const getJson = async (name) => JSON.parse(await (await get(name)).text());

// Starts a worker, hands it the message (or what a promise of one gives) and resolves with its one answer.
export const work = (name, message) => again(async () => {
  const input = await message;
  return new Promise((done, fail) => {
    const worker = new Worker(new URL(name, import.meta.url));
    worker.onmessage = ({ data }) => { worker.terminate(); if (data.error) fail(new Error(data.error)); else done(data); };
    worker.onerror = (e) => { worker.terminate(); fail(new Error(e.message || `${name} did not start`)); };
    worker.postMessage(input);
  });
});

// Code for one place. Some browsers remember that a module failed, so the second try has another address.
let tries = 0;
export const code = (name) => again((second) => import(new URL(second ? `${name}?again=${++tries}` : name, import.meta.url).href));
