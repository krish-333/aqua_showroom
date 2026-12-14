import { readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

// A compact request list for the dealer, plus a complete code-level audit.
// Generated with each snapshot so a later CAD import removes resolved rows.
const read = async (file) => JSON.parse(await readFile('dist/' + file + '.json', 'utf8'))
const rows = await read('products')
const models = await read('provenance')
const requests = new Map()
const audit = [
  [
    'Category',
    'Jaquar product code',
    'Product',
    '3D source',
    'Manufacturer model code',
    'Manufacturer geometry',
    'Photo reference',
    'Jaquar listing',
  ],
]
for (const [, sku, name, , category, path, image, key, match, family] of rows) {
  const page = 'https://www.jaquar.com/en/jaquar-products/' + path
  const info = models[key]
  if (match) assert(info, sku)
  audit.push([
    category,
    sku,
    name,
    ['Estimate', 'Same family, simulated finish', 'Exact code match'][match],
    info?.[1] || '',
    info ? 'https://3dwarehouse.sketchup.com/model/' + info[0] : '',
    image ? 'https://www.jaquar.com/images/thumbs/' + image : '',
    page,
  ])
  if (!match) {
    if (!requests.has(family)) requests.set(family, { codes: [], name, category, page })
    requests.get(family).codes.push(sku)
  }
}
const missing = [
  [
    'Category',
    'Product family',
    'Example product',
    'Number of codes',
    'Jaquar codes needing CAD',
    'Example Jaquar listing',
  ],
]
for (const [key, { codes, name, category, page }] of requests)
  missing.push([category, key, name, codes.length, codes.join(' | '), page])
function field(v) {
  const s = String(v)
    .replace(/[\r\n]+/g, ' ')
    .trim()
  return '"' + (/^[=+@-]/.test(s) ? "'" : '') + s.replaceAll('"', '""') + '"'
}
async function csv(file, table) {
  const [header, ...data] = table
  data.sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]))
  await writeFile(
    'dist/' + file + '.csv',
    '\ufeff' + [header, ...data].map((row) => row.map(field).join(',')).join('\r\n') + '\r\n',
  )
}
await csv('cad-request', missing)
await csv('model-coverage', audit)
console.log('CAD requests by family', requests.size)
