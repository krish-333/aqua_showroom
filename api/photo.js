import { readFileSync } from 'node:fs'
const photos = JSON.parse(readFileSync(new URL('../data/photos.json', import.meta.url)))
export default async function photo(req, res) {
  const { id, full } = req.query
  const name = Object.hasOwn(photos, id) && photos[id]
  if (!name || !/^\d+_[^/]+\.(jpeg|jpg|png|webp)$/i.test(name)) return res.status(404).end()
  const sizes = [...new Set([name.replace(/_\d+(?=\.\w+$)/, full === '1' ? '_960' : '_300'), name])]
  for (const f of sizes) {
    try {
      const src = await fetch('https://www.jaquar.com/images/thumbs/' + f, {
        signal: AbortSignal.timeout(7000),
      })
      if (!src.ok || !src.headers.get('content-type')?.startsWith('image/')) continue
      res.setHeader('Content-Type', src.headers.get('content-type'))
      res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000')
      return res.end(Buffer.from(await src.arrayBuffer()))
    } catch {}
  }
  res.status(502).end()
}
