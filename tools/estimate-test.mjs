import { readFileSync } from 'node:fs'
import { reference } from '../src/estimate.js'
import { chrome } from '../src/assets.js'
import { Box3, Vector3 } from 'three'
import assert from 'node:assert/strict'
let total = 0
for (const [, sku, name, desc, category, , , model, type] of JSON.parse(
  readFileSync('public/products.json'),
)) {
  if (type) continue
  const g = reference({ name, desc, category, code: sku.split('-')[1] }, chrome)
  const size = new Box3().setFromObject(g, true).getSize(new Vector3())
  assert(size.length() > 0 && Number.isFinite(size.length()), sku)
  g.traverse((o) => {
    if (o.isMesh) o.geometry.dispose()
  })
  total++
}
console.log('Valid illustrative meshes', total)
