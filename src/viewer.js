import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { loader, library, metal, prepared, centered, angles, v, ceramic, onyx, chrome, brass } from './assets'

let source
async function geometry(p, models, material, signal) {
  if (models[p.model]) return prepared(models[p.model], material, angles[p.model] || 0)
  const map = await (source ??= fetch('/geometry.json')
    .then((r) => r.json())
    .catch((e) => {
      source = undefined
      throw e
    }))
  let obj
  if (map[p.model]) {
    const [file, offset, length] = map[p.model]
    const res = await fetch('/models/' + file + '.bin', {
      headers: { Range: 'bytes=' + offset + '-' + (offset + length - 1) },
      signal,
    })
    if (!res.ok) throw Error('Model unavailable')
    let buffer = await res.arrayBuffer()
    if (res.status === 200 && buffer.byteLength !== length) buffer = buffer.slice(offset, offset + length)
    obj = await loader.parseAsync(buffer, '')
  } else {
    const r = await fetch('/api/geometry?id=' + p.model, { signal })
    if (!r.ok) throw Error('Model unavailable')
    obj = await loader.parseAsync(await r.arrayBuffer(), '')
  }
  const group = centered(obj.scene)
  const [x, y, z] = group.userData.size
  if (!Number.isFinite(x + y + z) || !Math.max(x, y, z)) throw Error('Invalid model')
  const rotation =
    ((p.category === 'Baths' || p.category === 'Basins' || p.category === 'Whirlpools') && z > x * 1.12) ||
    (p.category === 'Sanitaryware' && x > z * 1.18) ||
    (p.category === 'Faucets' && x > z * 1.55)
      ? 1
      : 0
  return prepared(group, material, rotation)
}
function finish(p) {
  if (p.category === 'Enclosures' && /tray|ledge/i.test(p.name)) return metal(p.hue, 0.28, 0.03)
  if (['Sanitaryware', 'Basins', 'Baths', 'Spas', 'Whirlpools', 'Water heaters'].includes(p.category))
    return metal(p.hue, p.code === 'WHT' ? 0.18 : 0.3, 0.025)
  return metal(p.hue, /matt|satin/i.test(p.finish) ? 0.36 : 0.15, /black matt/i.test(p.finish) ? 0.63 : 0.96)
}
// The manufacturers' CAD exports use different forward axes. Centre the
// column of a deck-mounted mixer behind the spout for its opening view.
function faceSpout(model, p) {
  if (
    !p.match ||
    p.category !== 'Faucets' ||
    !/basin mixer|sink mixer|sensor faucet|pillar cock|tall boy|sink cock/i.test(p.name) ||
    /wall|concealed|exposed/i.test(p.name)
  )
    return
  const bounds = new T.Box3().setFromObject(model, true)
  const size = bounds.getSize(v()),
    foot = new T.Box3(),
    point = v()
  const width = Math.max(size.x, size.z)
  if (size.y < 0.56 * width) return
  model.traverse((o) => {
    if (!o.isMesh) return
    const pos = o.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      point.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld)
      if (point.y < bounds.min.y + 0.075 * size.y) foot.expandByPoint(point)
    }
  })
  const { x, z } = foot.getCenter(v())
  if (Math.hypot(x, z) > width * 0.12) model.rotation.y += 0.32 - Math.atan2(-x, -z)
}

export async function productModel(p, signal) {
  const { env, models } = await library()
  signal.throwIfAborted()
  const material = finish(p)
  let model
  if (p.match) model = await geometry(p, models, material, signal)
  else model = (await import('./estimate')).reference(p, material)
  faceSpout(model, p)
  const release = () => {
    const materials = new Set([material])
    model.traverse((o) => {
      if (!o.isMesh) return
      if (!models[p.model]) o.geometry.dispose()
      if (![ceramic, onyx, chrome, brass].includes(o.material)) materials.add(o.material)
    })
    materials.forEach((m) => m.dispose())
  }
  if (signal.aborted) {
    release()
    signal.throwIfAborted()
  }
  return { model, release, env }
}
export async function viewer(canvas, p, signal) {
  const { model, release, env } = await productModel(p, signal)
  if (signal.aborted) {
    release()
    return
  }
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.94
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(33, 1, 0.018, 80)
  scene.environment = env
  scene.environmentIntensity = 0.78
  scene.environmentRotation.y = 0.9
  const rim = new T.DirectionalLight(0xffedd9, 1.28)
  rim.position.set(2, 4, -4)
  scene.add(rim)
  const key = new T.DirectionalLight(0xfff9f4, 0.91)
  key.position.set(-3, 4, 3)
  scene.add(key)
  scene.add(model)
  const b = new T.Box3().setFromObject(model, true),
    size = b.getSize(v()),
    scale = 2 / Math.max(...size.toArray())
  if (!Number.isFinite(scale)) throw Error('Invalid model scale')
  model.scale.multiplyScalar(scale)
  model.position.sub(b.getCenter(v()).multiplyScalar(scale))
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.minDistance = 0.82
  controls.maxDistance = 11
  controls.minPolarAngle = 0.02
  controls.maxPolarAngle = Math.PI - 0.02
  const render = () => renderer.render(scene, camera)
  function reset() {
    const direction = (
      p.category === 'Showers' && size.y * 3 < size.x ? v(0.26, -0.88, 0.77) : v(-0.64, 0.47, 1)
    ).normalize()
    // Fit the projected silhouette inside the viewer, clear of the tab
    // bar and the bottom row of rotation controls on narrow screens.
    camera.position.copy(direction)
    camera.lookAt(0, 0, 0)
    const inverse = camera.quaternion.clone().invert()
    const halfY = Math.tan(T.MathUtils.degToRad(camera.fov / 2))
    const slopeX = halfY * camera.aspect * 0.82
    const slopeY = halfY * T.MathUtils.clamp(1 - 126 / Math.max(1, canvas.clientHeight), 0.52, 0.74)
    let d = 3.35
    const point = v()
    model.updateMatrixWorld(true)
    model.traverse((o) => {
      if (!o.isMesh) return
      const pos = o.geometry.attributes.position
      for (let i = 0; i < pos.count; i++) {
        point.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).applyQuaternion(inverse)
        d = Math.max(d, point.z + Math.abs(point.x) / slopeX, point.z + Math.abs(point.y) / slopeY)
      }
    })
    controls.maxDistance = Math.max(11, d * 1.95)
    camera.position.copy(direction.multiplyScalar(d))
    camera.lookAt(0, 0, 0)
    controls.update()
    render()
  }
  const resize = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    reset()
  }
  const ro = new ResizeObserver(resize)
  ro.observe(canvas)
  controls.addEventListener('change', render)
  resize()
  signal.addEventListener(
    'abort',
    () => {
      controls.dispose()
      ro.disconnect()
      release()
      renderer.dispose()
      renderer.forceContextLoss()
    },
    { once: true },
  )
  return {
    reset,
    zoom(factor) {
      camera.position.setLength(
        T.MathUtils.clamp(camera.position.length() * factor, 0.9, controls.maxDistance),
      )
      controls.update()
      render()
    },
  }
}
