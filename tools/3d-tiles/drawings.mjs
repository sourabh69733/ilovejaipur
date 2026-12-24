// Writes the drawings of js/art.js that the 3D map's page shows without JavaScript, as files.
//   node tools/3d-tiles/drawings.mjs && python3 tools/3d-tiles/fingerprint.py       from the repository root
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const OUT = 'jaipur-3d-map/pictures/';
// Which drawing, and the part of it to show: x, y, width, height
const CARDS = { 'amer-fort': ['amer', '0 160 400 300'], 'city-palace': ['city', '0 175 400 300'], 'nahargarh-fort': ['nahar', '0 200 400 300'] };
const FOOD = { lmb: 'ghewar', lassiwala: 'lassi' };

const drawn = {}, els = (key, names) => names.map((name) => ({ dataset: { [key]: name }, set innerHTML(v) { drawn[name] = v; } }));
globalThis.document = { readyState: 'complete', querySelectorAll: (q) => (q === '[data-art]' ? els('art', Object.values(CARDS).map((c) => c[0])) : q === '[data-food]' ? els('food', Object.values(FOOD)) : []) };
(0, eval)(readFileSync('js/art.js', 'utf8'));

mkdirSync(OUT, { recursive: true });
const tidy = (s) => s.replace(/\s+/g, ' ').replace(/> </g, '><');
for (const [id, [name, box]] of Object.entries(CARDS)) writeFileSync(`${OUT}${id}.svg`, tidy(drawn[name]).replace(/<svg [^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" width="640" height="480">`));
for (const [id, name] of Object.entries(FOOD)) writeFileSync(`${OUT}${id}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-48 -21 216 162" width="640" height="480"><rect x="-48" y="-21" width="216" height="162" fill="#4B1727"/>${tidy(drawn[name]).replace(/^<svg [^>]*>/, '')}`);
