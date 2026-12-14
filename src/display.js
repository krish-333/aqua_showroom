import * as T from 'three'
import { metal, v } from './assets'
import { productModel } from './viewer'

// A display scale lets small fittings and large baths share the island.
// The model is uniformly scaled and keeps its original proportions.
export async function exhibit(p, finishes, signal) {
  const { model, release } = await productModel(p, signal)
  const root = new T.Group()
  const large = [
    'Baths',
    'Spas',
    'Whirlpools',
    'Saunas',
    'Steam rooms',
    'Enclosures',
    'Shower panels',
    'Bathroom sets',
    'Wellness',
    'Bath fillers',
  ].includes(p.category)
  const mid = ['Water heaters', 'Basins', 'Sanitaryware'].includes(p.category)
  const product = new T.Group()
  product.add(model)
  const bounds = new T.Box3().setFromObject(product, true)
  const size = bounds.getSize(v())
  if (/showers/i.test(p.category) && size.y * 3 < Math.max(size.x, size.z)) {
    product.rotation.x = -Math.PI / 2
    bounds.setFromObject(product, true).getSize(size)
  }
  const scale = large
    ? Math.min(2.06 / size.x, 1.85 / size.y, 1.47 / size.z)
    : (mid ? 0.82 : 0.54) / Math.max(size.x, size.y, size.z)
  if (!Number.isFinite(scale)) {
    release()
    throw Error('Invalid product size')
  }
  size.multiplyScalar(scale)
  const base = large ? 0 : mid ? 0.49 : 0.72
  product.scale.setScalar(scale)
  product.position.copy(bounds.getCenter(v())).multiplyScalar(-scale)
  product.position.y += base + size.y / 2
  root.position.set(0, 0.208, -0.62)
  const column = new T.Group()
  root.add(column, product)
  function disc(radius, y, h, material) {
    const mesh = new T.Mesh(new T.CylinderGeometry(radius, radius, h, 80), material)
    mesh.position.y = y
    column.add(mesh)
  }
  function shadow(y, w, d, opacity, x = 0, z = 0) {
    const shade = new T.Mesh(
      new T.PlaneGeometry(w, d),
      new T.MeshBasicMaterial({
        map: finishes.fade,
        transparent: true,
        opacity,
        color: 0x21160c,
        depthWrite: false,
        toneMapped: false,
      }),
    )
    shade.rotation.x = -Math.PI / 2
    shade.position.set(x, y, z)
    column.add(shade)
  }
  if (base) {
    const r = Math.max(mid ? 0.51 : 0.3, Math.hypot(size.x, size.z) * 0.52)
    const gold = metal(0xba8752, 0.29)
    disc(r * 0.92, 0.024, 0.046, gold)
    disc(r * 0.935, base * 0.5 - 0.009, base - 0.073, metal(0x312923, 0.4, 0.49))
    disc(r * 0.974, base - 0.052, 0.014, gold)
    disc(
      r,
      base - 0.023,
      0.046,
      new T.MeshStandardMaterial({ map: finishes.marble, roughness: 0.33, color: 0xe6d8c3 }),
    )
    shadow(0.003, 3.45 * r, 3.45 * r, 0.83)
  }
  // The stem of a tap can sit far from the centre of the spout.
  // Compute its actual footprint to keep the contact shadow anchored.
  const foot = new T.Box3(),
    point = v(),
    tone = [],
    paint = p.match && ['Baths', 'Basins', 'Whirlpools', 'Sanitaryware', 'Spas'].includes(p.category)
  product.updateMatrixWorld(true)
  product.traverse((o) => {
    if (!o.isMesh) return
    const pos = o.geometry.attributes.position
    const colors = paint ? new Float32Array(pos.count * 3) : null
    for (let i = 0; i < pos.count; i++) {
      point.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld)
      const h = (point.y - base) / Math.max(0.001, size.y)
      if (h < 0.065) foot.expandByPoint(point)
      if (colors) {
        const shade =
          (0.34 + 0.58 * h + 0.1 * Math.cos(point.x * 5.3)) * (1 - 0.35 * Math.exp(-Math.max(h, 0) * 15))
        colors[i * 3] = shade * 1.04
        colors[i * 3 + 1] = shade
        colors[i * 3 + 2] = shade * 0.97
      }
    }
    if (colors) {
      const g = o.geometry
      o.geometry = g.clone()
      o.geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
      o.material.vertexColors = true
      tone.push(() => {
        o.geometry.dispose()
        o.geometry = g
      })
    }
  })
  const { x, z } = foot.getCenter(v()),
    contact = foot.getSize(v())
  const w = Math.max(0.06, contact.x),
    d = Math.max(0.06, contact.z)
  shadow(base + 0.001, Math.max(size.x, w) * 1.33, Math.max(size.z, d) * 1.31, 0.42, x * 0.6, z * 0.6)
  shadow(base + 0.002, w * 1.8, d * 1.76, 0.81, x, z)
  shadow(base + 0.003, w * 1.28, d * 1.23, 0.95, x, z)
  const target = v(0, 0.208 + base + size.y * 0.5, -0.62)
  return {
    root,
    product,
    target,
    size,
    large,
    dispose() {
      tone.forEach((f) => f())
      release()
      const materials = new Set()
      column.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose()
          materials.add(o.material)
        }
      })
      materials.forEach((m) => m.dispose())
      root.removeFromParent()
    },
  }
}
