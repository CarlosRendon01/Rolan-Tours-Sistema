import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const directory = resolve('dist');
const manifest = JSON.parse(await readFile(resolve(directory, '.vite/manifest.json'), 'utf8'));
const entry = Object.keys(manifest).find((key) => manifest[key].isEntry);
if (!entry) throw new Error('No se encontró la entrada de Vite. Ejecuta pnpm build.');
const visited = new Set();
const files = new Set();
function collect(key) {
  if (visited.has(key)) return;
  visited.add(key);
  const chunk = manifest[key];
  files.add(chunk.file);
  for (const css of chunk.css || []) files.add(css);
  for (const dependency of chunk.imports || []) collect(dependency);
}
collect(entry);
const sizes = { js: { raw: 0, gzip: 0 }, css: { raw: 0, gzip: 0 } };
for (const file of files) {
  const type = file.endsWith('.js') ? 'js' : file.endsWith('.css') ? 'css' : null;
  if (!type) continue;
  const contents = await readFile(resolve(directory, file));
  sizes[type].raw += contents.length;
  sizes[type].gzip += gzipSync(contents).length;
}
console.log('Carga inicial: entrada y dependencias estáticas; excluye módulos diferidos y recursos multimedia.');
console.table(Object.entries(sizes).map(([type, size]) => ({
  tipo: type.toUpperCase(),
  'kB sin comprimir': +(size.raw / 1000).toFixed(2),
  'kB gzip': +(size.gzip / 1000).toFixed(2),
})));
console.log(`Módulos diferidos declarados: ${Object.values(manifest).filter((chunk) => chunk.isDynamicEntry).length}`);
