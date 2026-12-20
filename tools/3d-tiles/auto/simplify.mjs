// node simplify.mjs <folder with pos.f32 and idx.u32> <triangles>...   Needs meshoptimizer 0.25.0 in that folder's node_modules.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const [dir, ...sizes] = process.argv.slice(2);
const { MeshoptSimplifier: m } = await import(pathToFileURL(`${dir}/node_modules/meshoptimizer/index.js`));
await m.ready;
const read = (name, Type) => { const b = readFileSync(`${dir}/${name}`); return new Type(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const points = read('pos.f32', Float32Array), index = read('idx.u32', Uint32Array);
for (const n of sizes) {
  const [out, error] = m.simplify(index, points, 3, n * 3, 0.5, []);
  writeFileSync(`${dir}/${n}.u32`, new Uint8Array(out.buffer, out.byteOffset, out.byteLength));
  console.log(n, 'asked,', out.length / 3, 'triangles, error', error.toFixed(4));
}
