import { copyFile, mkdir } from 'node:fs/promises';

const output = new URL('../public/vendor/', import.meta.url);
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
