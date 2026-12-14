import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'

export const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
export const v = (...args) => new T.Vector3(...args)
export function centered(g) {
  const b = new T.Box3().setFromObject(g, true)
  g.position.sub(b.getCenter(v()))
  const wrap = new T.Group()
  wrap.add(g)
  wrap.userData.size = b.getSize(v()).toArray()
  return wrap
}
export async function texture(name) {
  const map = await new T.TextureLoader().loadAsync('/' + name)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8
  return map
}
let assets
export function library() {
  return (assets ??= Promise.all([
    loader.loadAsync('/gallery.glb'),
    new HDRLoader().loadAsync('/light.hdr'),
  ]).then(([models, env]) => {
    env.mapping = T.EquirectangularReflectionMapping
    return { env, models: Object.fromEntries([...models.scene.children].map((n) => [n.name, centered(n)])) }
  }))
}
export const metal = (color = 0xdce0e1, roughness = 0.17, metalness = 0.98) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide })
export const brass = metal(0xf1b66d, 0.24),
  chrome = metal(),
  ceramic = metal(0xf9f8f2, 0.21, 0.025),
  onyx = metal(0x262521, 0.32, 0.53)
export const angles = { 15: 1, 14: 1, 10: 1, 524: 1, 245: 1, 523: -1, 306: 1, 290: 1 }
export function prepared(src, mat, turn = 0) {
  const g = src.clone()
  g.traverse((o) => {
    if (o.isMesh) o.material = mat
  })
  g.rotation.y = (turn * Math.PI) / 2
  return g
}
