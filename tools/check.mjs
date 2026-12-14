import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { Box3, Vector3 } from 'three'
import { displaySKU } from '../src/tour.js'
const read = (name) => JSON.parse(readFileSync(name, 'utf8'))
const rows = read('public/products.json'),
  index = read('public/geometry.json'),
  photos = read('data/photos.json'),
  models = read('data/models.json')
const unique = new Set()
let missing = 0
for (const [id, sku, title, desc, category, path, image, model, type] of rows) {
  assert(!unique.has(sku), sku)
  unique.add(sku)
  assert(id && title && path && category, sku)
  if (!image) missing++
  assert.equal(photos[id], image)
  if (type) assert(models[model], sku)
}
for (const sku of Object.values(displaySKU)) {
  if (!unique.has(sku)) console.log('Display requires an alternate finish', sku)
}
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const group = new Map()
for (const [id, [file, start, size]] of Object.entries(index)) {
  if (!group.has(file)) group.set(file, [])
  group.get(file).push([id, start, size])
}
const errors = []
let count = 0
for (let [file, entries] of group) {
  const buf = readFileSync('public/models/' + file + '.bin')
  for (let [id, start, size] of entries) {
    try {
      assert.equal(buf.readUInt32LE(start + 8), size)
      assert.equal(buf.toString('ascii', start, start + 4), 'glTF')
      if (!process.argv.includes('--quick')) {
        const { scene } = await loader.parseAsync(
          buf.buffer.slice(buf.byteOffset + start, buf.byteOffset + start + size),
          '',
        )
        const v = new Box3().setFromObject(scene, true).getSize(new Vector3())
        assert(v.length() > 0 && Number.isFinite(v.length()))
        scene.traverse((o) => {
          if (o.isMesh) o.geometry.dispose()
        })
      }
      count++
    } catch (e) {
      errors.push([id, e.message])
    }
  }
}
console.log({
  products: rows.length,
  photographs: rows.length - missing,
  exact: rows.filter((p) => p[8] === 2).length,
  finish: rows.filter((p) => p[8] === 1).length,
  illustrative: rows.filter((p) => !p[8]).length,
  bundled: count,
  sourceGeometries: Object.keys(models).length,
  errors,
})
if (errors.length) process.exitCode = 1
