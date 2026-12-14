import { defineConfig } from 'vite'
import photo from './api/photo.js'
import geometry from './api/geometry.js'
function api(server) {
  server.middlewares.use((req, res, next) => {
    const u = new URL(req.url, 'http://localhost')
    const handler = u.pathname === '/api/photo' ? photo : u.pathname === '/api/geometry' ? geometry : null
    if (!handler) return next()
    req.query = Object.fromEntries(u.searchParams)
    res.status = (code) => {
      res.statusCode = code
      return res
    }
    handler(req, res).catch(() => res.status(502).end())
  })
}
export default defineConfig({
  plugins: [{ name: 'jaquar-api', configureServer: api, configurePreviewServer: api }],
  optimizeDeps: {
    include: [
      'three/addons/controls/OrbitControls.js',
      'three/addons/loaders/GLTFLoader.js',
      'three/addons/loaders/HDRLoader.js',
      'three/addons/libs/meshopt_decoder.module.js',
      'three/addons/objects/Reflector.js',
      'three/addons/geometries/RoundedBoxGeometry.js',
      'three/addons/utils/BufferGeometryUtils.js',
    ],
  },
  build: { chunkSizeWarningLimit: 700 },
})
