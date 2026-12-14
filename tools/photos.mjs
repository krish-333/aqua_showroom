import { mkdir, readFile, writeFile } from 'node:fs/promises'
import photo from '../api/photo.js'
// Prime the most frequently seen pictures. Other photos are served through
// the same allowlisted resolver and cached at the edge on first request.
if (process.env.VERCEL) {
  const rows = JSON.parse(await readFile('dist/products.json', 'utf8'))
  const families = new Map()
  for (let row of rows) if (!families.has(row[9])) families.set(row[9], row)
  const featured = [...families.values()]
  const ids = [
    ...new Set(
      [...featured.slice(0, 32).map((x) => x[0]), ...new Set(rows.map((x) => x[4]))].flatMap((key) =>
        /^\d+$/.test(key)
          ? key
          : featured
              .filter((r) => r[4] === key)
              .slice(0, 2)
              .map((r) => r[0]),
      ),
    ),
  ]
  let tasks = ids
    .map((id) => ({ id, full: '0' }))
    .concat(
      featured
        .filter((r) => [372, 617, 525, 524, 613, 15, 14, 27, 761, 8, 247, 523, 245, 10].includes(r[7]))
        .slice(0, 21)
        .map((r) => ({ id: r[0], full: '1' })),
    )
  let total = tasks.length,
    done = 0,
    deadline = Date.now() + 59000
  await mkdir('dist/pictures', { recursive: true })
  const worker = async () => {
    while (tasks.length && Date.now() < deadline) {
      const query = tasks.shift()
      await photo(
        { query },
        {
          status() {
            return this
          },
          setHeader() {},
          async end(b) {
            if (!b || b.length < 500) return
            const ext =
              b[0] === 255 ? 'jpg' : b[0] === 137 ? 'png' : b.toString('ascii', 0, 4) === 'RIFF' ? 'webp' : ''
            if (!ext) return
            const name = query.id + '-' + query.full
            await writeFile('dist/pictures/' + name + '.' + ext, b)
            ready[name] = ext
            done++
          },
        },
      )
      await new Promise((resolve) => setTimeout(resolve, 210))
    }
  }
  const ready = {}
  await Promise.all(Array.from({ length: 4 }, worker))
  console.log('Cached', done, 'of', total, 'Jaquar photographs')
  await writeFile('dist/photos.json', JSON.stringify(ready))
}
