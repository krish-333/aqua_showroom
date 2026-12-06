import { copyFile, cp, mkdir, readFile, writeFile } from 'node:fs/promises';

import { products } from '../lib/catalog.js';

const publicFiles = new URL('../public/', import.meta.url);
const dist = new URL('../dist/', import.meta.url);
await cp(publicFiles, dist, {
  recursive: true,
  filter: source => !source.startsWith(new URL('vendor', publicFiles).pathname)
});
const entry = new URL('index.html', dist);
const template = await readFile(entry, 'utf8');
const catalogue = JSON.stringify(products).replaceAll('<', '\\u003c');
await writeFile(entry, template.replace(
  '<script type="application/json" id="catalogue-data">null</script>',
  () => '<script type="application/json" id="catalogue-data">' + catalogue + '</script>'
));

const output = new URL('vendor/', dist);
await mkdir(output, { recursive: true });

const sources = {
  'three.min.js': 'three/build/three.min.js',
  'GLTFLoader.js': 'three/examples/js/loaders/GLTFLoader.js',
  'meshopt_decoder.js': 'meshoptimizer/meshopt_decoder.js',
  'three-LICENSE.txt': 'three/LICENSE',
  'meshoptimizer-LICENSE.txt': 'meshoptimizer/LICENSE.md'
};
await Promise.all(Object.entries(sources).map(([name, path]) =>
  copyFile(new URL('../node_modules/' + path, import.meta.url), new URL(name, output))
));
