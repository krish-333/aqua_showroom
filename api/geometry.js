import { readFileSync } from 'node:fs'
import { pipeline } from 'node:stream/promises'
import { Readable } from 'node:stream'
const models = JSON.parse(readFileSync(new URL('../data/models.json', import.meta.url)))
export default async function geometry(req, res) {
  let id = req.query.id
  if (!Object.hasOwn(models, id)) return res.status(404).end()
  const [file, , , bytes] = models[id]
  const result = await fetch(
    'https://download-warehouse.sketchup.com/warehouse/v1.0/content/public/' + file,
    { signal: AbortSignal.timeout(40000) },
  )
  if (!result.ok || Number(result.headers.get('content-length')) !== bytes) return res.status(502).end()
  res.setHeader('Content-Type', 'model/gltf-binary')
  res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000')
  await pipeline(Readable.fromWeb(result.body), res)
}
