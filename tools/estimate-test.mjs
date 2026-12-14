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
  if (category === 'Saunas') {
    assert(
      size.x > 0.8 && size.x < 2 && size.y > 1.8 && size.y < 2.3 && size.z > 0.95,
      'Sauna dimensions ' + sku,
    )
  }
  if (sku === 'OPP-CHR-15065MKPM') {
    assert(g.children[0].children.length >= 6 && size.z > 0.08, 'Diverter must include lever and button')
  }
  if (sku === 'ALP-BLM-WT10P1P900CL20') assert(size.z < 0.15, 'Flat bath screen')
  g.traverse((o) => {
    if (o.isMesh) o.geometry.dispose()
  })
  total++
}
console.log('Valid illustrative meshes', total)
