import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import {
  v,
  texture,
  loader,
  centered,
  metal,
  brass,
  chrome,
  onyx,
  ceramic,
  library,
  prepared,
  angles,
} from './assets'

const PI = Math.PI,
  HALF = PI / 2
const basic = (color, map = null) => new T.MeshBasicMaterial({ color, map, toneMapped: false })
const smooth = (x, z, r) => Math.exp(-(x * x + z * z) / (r * r))
function floor(scene, map, small) {
  const shader = Reflector.ReflectorShader
  const ground = new Reflector(new T.PlaneGeometry(8, 9), {
    textureWidth: small ? 320 : 720,
    textureHeight: small ? 384 : 448,
    multisample: 0,
    shader: {
      ...shader,
      vertexShader:
        'varying vec3 wp;\n' +
        shader.vertexShader.replace('vUv =', 'wp = (modelMatrix * vec4(position,1.)).xyz; vUv ='),
      fragmentShader: `
      varying vec3 wp;
      varying vec4 vUv;
      uniform sampler2D tDiffuse, slab;
      float shape(vec2 a,vec2 dims){vec2 q=abs(a)-dims;return length(max(q,0.))+min(max(q.x,q.y),0.);}
      void main(){
        vec2 p=wp.xz,coord=vUv.xy/vUv.w;
        vec3 s=texture2D(slab,p*.26).rgb;
        vec2 cell=abs(fract(p/1.25+.5)-.5);
        float grout=smoothstep(.497-fwidth(cell.x)*.45,.5,cell.x)+smoothstep(.497-fwidth(cell.y)*.45,.5,cell.y);
        vec3 c=mix(vec3(.237,.19,.145),s*vec3(.88,.81,.72),.26);
        float wall=min(3.86-abs(p.x),4.22-abs(p.y));
        float base=shape(p-vec2(0.,-.62),vec2(1.39,.776))-.16;
        float sides=shape(vec2(abs(p.x)-3.69,p.y+1.1),vec2(.38,2.46));
        float ao=min(min(wall,base),sides);
        vec3 reflected=texture2D(tDiffuse,coord+(s.rr-.35)*.004,2.7).rgb;
        float glancing=1.-abs(normalize(cameraPosition-wp).y);
        c*=.61+.32*cos(p.y*.84)+.14*cos(p.x*2.22);
        c*=.43+.57*smoothstep(-.1,.68,ao);
        c+=vec3(1.,.57,.235)*(.45*exp(-abs(base)*6.2)+.21*exp(-abs(sides)*4.1));
        c=mix(c,reflected,.082+pow(glancing,2.)*.44);
        gl_FragColor=vec4(c*(1.-.28*grout),1.);
        #include <colorspace_fragment>
      }`,
    },
  })
  ground.material.uniforms.slab = { value: map }
  const target = ground.getRenderTarget()
  target.texture.minFilter = T.LinearMipmapLinearFilter
  target.texture.generateMipmaps = true
  ground.rotation.x = -HALF
  scene.add(ground)
  return ground
}
export async function build(scene, small) {
  const [{ env, models }, marble, walnut, stone, pots] = await Promise.all([
    library(),
    texture('calacatta.webp'),
    texture('walnut.webp'),
    texture('stone.webp'),
    loader.loadAsync('/foliage.glb'),
  ])
  scene.environment = env
  scene.environmentIntensity = 0.58
  scene.environmentRotation.y = -0.8
  const wash = new T.DirectionalLight(0xffe7cf, 1.28)
  wash.position.set(-4, 6, 1.5)
  scene.add(wash)
  const world = new T.Group()
  scene.add(world)
  const ground = floor(scene, stone, small)
  const items = [],
    features = [],
    fixed = [],
    discs = []
  const carbon = basic(0x181713),
    oak = basic(0xcba68b, walnut),
    shadowWood = basic(0x87614c, walnut),
    edge = basic(0x362e26)
  const light = basic(0xfff1c5),
    warm = basic(0xffcf85),
    stoneSide = basic(0x746752, marble),
    top = basic(0xb8a992, marble)
  const frame = metal(0x9e784b, 0.36),
    black = metal(0x252325, 0.48, 0.45),
    milk = basic(0xfff8e3)
  const porcelain = metal(0xede7d9, 0.25, 0.03)
  const wallGlass = new T.MeshStandardMaterial({
    color: 0xbad9d1,
    metalness: 0.52,
    roughness: 0.06,
    transparent: true,
    opacity: 0.17,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const glint = new T.MeshBasicMaterial({
    color: 0xffedd0,
    opacity: 0.31,
    transparent: true,
    depthWrite: false,
  })
  const group = (p, x = 0, y = 0, z = 0, ry = 0) => {
    const g = new T.Group()
    p.add(g)
    g.position.set(x, y, z)
    g.rotation.y = ry
    return g
  }
  function object(p, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) {
    const o = new T.Mesh(geo, m)
    o.position.set(x, y, z)
    o.rotation.set(rx, ry, rz)
    p.add(o)
    if (!m.transparent) fixed.push(o)
    return o
  }
  const box = (p, x, y, z, w, h, d, m, r = 0) =>
    object(p, r ? new RoundedBoxGeometry(w, h, d, 3, r) : new T.BoxGeometry(w, h, d), m, x, y, z)
  const rod = (p, x, y, z, r, h, m, rx = 0, rz = 0) =>
    object(p, new T.CylinderGeometry(r, r, h, 32), m, x, y, z, rx, 0, rz)
  const ring = (p, x, y, z, r, t, m) => object(p, new T.TorusGeometry(r, t, 8, 80), m, x, y, z)
  const shade = (p, x, y, z, w, d, alpha = 0.72, vertical = false, glow = false) => {
    const geo = new T.PlaneGeometry(w, d)
    const m = new T.MeshBasicMaterial({
      map: fade,
      transparent: true,
      color: glow ? 0xffb65d : 0x1c1009,
      blending: glow ? T.AdditiveBlending : T.NormalBlending,
      opacity: alpha,
      depthWrite: false,
      toneMapped: false,
    })
    return object(p, geo, m, x, y, z, vertical ? 0 : -HALF)
  }
  let cn = document.createElement('canvas')
  cn.width = cn.height = 128
  const ctx = cn.getContext('2d'),
    gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (let [t, a] of [
    [0, 1],
    [0.38, 0.71],
    [0.72, 0.21],
    [1, 0],
  ])
    gradient.addColorStop(t, 'rgba(255,255,255,' + a + ')')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  const fade = new T.CanvasTexture(cn)
  const mats = new Map()
  // Bake wall washers and contact falloff into the architecture vertices.
  function panel(p, x, y, z, w, h, map, color, pools = 1, led = 0, rx = 0, repeat = 1) {
    if (!mats.has(map)) mats.set(map, new T.MeshBasicMaterial({ map, vertexColors: true, toneMapped: false }))
    let geo = new T.PlaneGeometry(w, h, Math.ceil(w * 18), Math.ceil(h * 18)),
      pos = geo.attributes.position,
      uv = geo.attributes.uv,
      colors = []
    const tint = new T.Color(color)
    for (let i = 0; i < pos.count; i++) {
      let u = uv.getX(i),
        v = uv.getY(i),
        dx = Math.min(u, 1 - u) * w,
        dy = (1 - v) * h
      let d = ((((u * pools) % 1) - 0.5) * w) / Math.max(1, pools)
      let wash = pools === 0 ? 0 : smooth(d / (0.31 + dy * 0.39), dy - 0.87, 1.26)
      let ao =
        (0.54 + 0.46 * Math.min(1, dx * 4)) *
        (0.27 + 0.73 * Math.min(1, v * 3)) *
        (0.7 + 0.3 * Math.min(1, dy * 7))
      let strip = led * (Math.exp(-dx * 6) + 0.52 * Math.exp(-dy * 4))
      let base = (0.26 + 0.21 * v + 1.42 * wash) * ao
      colors.push(
        tint.r * (base + strip),
        tint.g * (base * 0.94 + strip * 0.58),
        tint.b * (base * 0.85 + strip * 0.26),
      )
      uv.setXY(i, u * repeat, ((v * h) / w) * repeat)
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    return object(p, geo, mats.get(map), x, y, z, rx)
  }
  function slats(p, x, z, w, h = 3.42) {
    box(p, x, h / 2, z - 0.025, w, h, 0.05, carbon)
    let count = Math.round(w / 0.056)
    for (let i = 0; i < count; i++)
      box(p, x - w / 2 + ((i + 0.5) * w) / count, h / 2, z + 0.018, 0.036, h, 0.04, i % 3 ? oak : shadowWood)
  }
  function put(p, id, x, y, z, mat = ceramic, ry = angles[id] || 0, tag = false) {
    const g = prepared(models[id], mat, ry)
    if (mat === ceramic) {
      // Warm reflected light along the rim, occlusion along the foot.
      const high = g.userData.size[1]
      g.updateMatrixWorld(true)
      g.traverse((o) => {
        if (!o.isMesh) return
        const pos = o.geometry.attributes.position,
          colors = []
        for (let k = 0; k < pos.count; k++) {
          let a = v().fromBufferAttribute(pos, k).applyMatrix4(o.matrixWorld)
          let t = a.y / high + 0.5
          let shading =
            (0.3 + 0.58 * t + 0.12 * Math.cos(a.x * 5)) * (1 - 0.36 * Math.exp(-Math.max(t, 0) * 14))
          colors.push(shading * 1.04, shading, shading * 0.955)
        }
        const geo = o.geometry.clone()
        geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
        o.geometry = geo
        o.material = ceramic.clone()
        o.material.vertexColors = true
        o.material.envMapIntensity = 0.61
      })
    }
    p.add(g)
    g.position.set(x, y + g.userData.size[1] / 2, z)
    const e = { g, id, mat, tag }
    items.push(e)
    if (tag) features.push(e)
    return g
  }
  const plants = [...pots.scene.children].map((n) => centered(n))
  function pot(p, i, x, y, z, height, turn = 0) {
    const tree = plants[i].clone(),
      scale = height / tree.userData.size[1]
    tree.traverse((o) => {
      if (o.isMesh) {
        o.material.color.set(0x8a8073)
        o.material.envMapIntensity = 0.58
      }
    })
    tree.scale.setScalar(scale)
    tree.position.set(x, y + height / 2, z)
    tree.rotation.y = turn
    p.add(tree)
    shade(p, x, y + 0.003, z, height * 0.72, height * 0.63, 0.93)
  }
  function bottles(p, x, y, z) {
    const amber = metal(0x59321a, 0.26, 0.1)
    for (let i = 0; i < 2; i++) {
      let h = 0.138 - i * 0.025,
        X = x + i * 0.094
      rod(p, X, y + h / 2, z, 0.04, h, amber)
      rod(p, X, y + h * 0.52, z, 0.0402, 0.064, porcelain)
      rod(p, X, y + h + 0.009, z, 0.019, 0.024, black)
      rod(p, X, y + h + 0.031, z, 0.006, 0.03, frame)
      box(p, X + 0.014, y + h + 0.047, z, 0.051, 0.007, 0.01, black)
    }
    shade(p, x + 0.05, y + 0.002, z, 0.38, 0.16, 0.68)
  }
  const rear = group(world, 0, 0, -4.18)
  box(rear, 0, 1.75, -0.12, 8.1, 3.5, 0.2, carbon)
  for (let side of [-1, 1]) {
    slats(rear, side * 2.22, 0.062, 0.99)
    panel(rear, side * 3.38, 1.72, 0.04, 1.32, 3.44, marble, 0xb1a18c, 1, 1.6)
    box(rear, side * 1.76, 1.72, 0.145, 0.017, 3.44, 0.04, warm)
    box(rear, side * 2.72, 1.72, 0.13, 0.017, 3.44, 0.04, warm)
    pot(rear, side < 0 ? 0 : 1, side * 2.49, 0.005, 0.89, side < 0 ? 2.28 : 1.47, side * 0.9)
  }
  box(rear, 0, 1.72, 0.08, 3.42, 3.44, 0.23, carbon)
  panel(rear, 0, 1.72, 0.203, 3.42, 3.44, marble, 0x403b38, 3, 2.1)
  for (let side of [-1, 1]) box(rear, side * 1.697, 1.72, 0.21, 0.017, 3.44, 0.032, brass)
  const crisp = await fetch('/jaquar.svg').then((r) => r.text())
  const mark = await new T.TextureLoader().loadAsync(
    'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(crisp.replace('width="163" height="60"', 'width="978" height="360"')),
  )
  const sign = object(
    rear,
    new T.PlaneGeometry(1.81, 0.667),
    new T.MeshBasicMaterial({
      map: mark,
      transparent: true,
      alphaTest: 0.02,
      color: 0xffe8b5,
      toneMapped: false,
    }),
    0,
    2.005,
    0.241,
  )
  sign.material.onBeforeCompile = (s) =>
    (s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      'diffuseColor.a *= texture2D(map,vMapUv).a;',
    ))
  shade(rear, 0, 2.03, 0.222, 3.1, 1.18, 0.14, true, true)
  box(rear, 0, 0.26, 0.43, 3.46, 0.48, 0.53, shadowWood)
  box(rear, 0, 0.518, 0.435, 3.48, 0.052, 0.57, stoneSide)
  box(rear, 0, 0.064, 0.7, 3.44, 0.012, 0.009, warm)
  for (let k = 0; k < 3; k++) box(rear, 1.11, 0.58 + k * 0.078, 0.46, 0.54, 0.081, 0.38, porcelain, 0.037)
  bottles(rear, -1.24, 0.546, 0.47)
  // A lit two-level plinth for the Laguna bath.
  const island = group(world, 0, 0, -0.62)
  box(island, 0, 0.047, 0, 2.99, 0.093, 1.765, edge, 0.04)
  box(island, 0, 0.089, 0, 3.062, 0.035, 1.796, warm, 0.01)
  box(island, 0, 0.148, 0, 3.11, 0.103, 1.87, top, 0.026)
  box(island, 0, 0.202, 0, 3.095, 0.008, 1.85, top, 0.003)
  const originals = group(island, 0, 0, 0)
  shade(originals, 0, 0.21, 0, 2.94, 1.66, 0.98)
  shade(originals, 0, 0.212, 0, 2.63, 1.42, 0.99)
  put(originals, 372, 0, 0.208, 0.058, ceramic, 0, true)
  put(originals, 617, 1.038, 0.206, -0.126, brass, 0, true)
  shade(originals, 1.14, 0.21, -0.126, 0.31, 0.3)
  for (let i = 0; i < 3; i++) {
    let x = -1.32 + i * 0.175,
      y = [2.03, 2.36, 2.58][i],
      z = -0.57 + i * 0.144
    rod(island, x, (3.45 + y) / 2, z, 0.006, 3.45 - y, black)
    rod(island, x, y + 0.07, z, 0.033, 0.21, frame)
    rod(island, x, y - 0.155, z, 0.029, 0.25, milk)
    rod(island, x, y - 0.289, z, 0.031, 0.016, frame)
    shade(island, x, y - 0.155, z + 0.038, 0.34, 0.78, 0.22, true, true)
  }
  const left = group(world, -3.89, 0, 0, HALF),
    right = group(world, 3.89, 0, 0, -HALF)
  for (let p of [left, right]) {
    box(p, 0, 1.73, -0.072, 8.96, 3.46, 0.13, carbon)
    for (let x of [-3.91, -0.37, 3.6]) slats(p, x, 0.025, 0.68)
    for (let x of [-2.01, 1.61]) {
      panel(p, x, 1.735, 0.05, 3.11, 3.47, marble, p === left ? 0xe1d2bd : 0x817463, 2, 0.85)
      for (let sign of [-1, 1]) {
        box(p, x + sign * 1.55, 1.72, 0.094, 0.022, 3.44, 0.028, frame)
        box(p, x + sign * 1.52, 1.72, 0.074, 0.012, 3.44, 0.024, light)
      }
    }
  }
  function vanity(p, x, basin, mixer, width = 3.02) {
    const g = group(p, x, 0, 0.05)
    box(g, 0, 0.523, 0.296, width, 0.405, 0.558, shadowWood, 0.008)
    box(g, 0, 0.344, 0.52, width - 0.07, 0.02, 0.024, warm)
    for (let i = 0; i < 4; i++)
      box(g, ((i - 1.5) * width) / 4, 0.54, 0.581, width / 4 - 0.012, 0.36, 0.025, oak, 0.003)
    box(g, 0, 0.748, 0.329, width + 0.02, 0.085, 0.647, top, 0.007)
    for (let s of [-1, 1]) {
      let xx = s * width * 0.234
      const mirror = basic(0x786351)
      mirror.envMapIntensity = 0.59
      shade(g, xx, 1.756, 0.009, 1.76, 1.76, 0.7, true, true)
      rod(g, xx, 1.756, 0.068, 0.558, 0.05, warm, HALF)
      rod(g, xx, 1.756, 0.101, 0.542, 0.022, frame, HALF)
      discs.push(new T.CircleGeometry(0.529, 72).translate(xx + x, 1.756, 0))
      ring(g, xx, 1.756, 0.122, 0.509, 0.006, milk)
      let chosen = s < 0 ? basin : 613
      shade(g, xx, 0.794, 0.377, 0.86, 0.64, 0.88)
      put(g, chosen, xx, 0.793, 0.383, ceramic, angles[chosen] || 0, true)
      if (mixer === 27) put(g, 27, xx, 1.035, 0.103, s < 0 ? brass : chrome, 0, true)
      else put(g, mixer, xx, 0.793, 0.143, s < 0 ? chrome : onyx, 1, s > 0)
    }
    bottles(g, -0.09, 0.795, 0.35)
    pot(g, 1, -width * 0.425, 0.793, 0.29, 0.437)
  }
  vanity(left, 1.61, 524, 15)
  vanity(left, -2.01, 525, 27)
  const mirror = new Reflector(mergeGeometries(discs), {
    textureWidth: small ? 320 : 704,
    textureHeight: small ? 320 : 484,
    multisample: 0,
    color: 0xada69d,
  })
  mirror.position.z = 0.167
  left.add(mirror)
  const reflect = mirror.onBeforeRender
  mirror.onBeforeRender = function (r, s, c) {
    if (c === ground.camera) return
    reflect.call(this, r, s, c)
  }
  // Individual shower bays with frameless glass returns.
  const wet = group(right, -2.01, 0, 0.055)
  box(wet, 0, 0.049, 0.575, 3.08, 0.098, 1.133, stoneSide, 0.018)
  for (let x of [-1.488, 0, 1.488]) {
    box(wet, x, 1.26, 0.55, 0.016, 2.32, 1.09, wallGlass)
    box(wet, x, 1.26, 1.1, 0.016, 2.32, 0.017, glint)
    box(wet, x, 2.42, 0.55, 0.018, 0.017, 1.11, frame)
    box(wet, x, 1.26, 0.032, 0.036, 2.32, 0.044, frame)
  }
  put(wet, 761, -0.76, 0.702, 0.27, chrome, 0, true)
  put(wet, 247, 0.746, 2.334, 0.566, brass, 0, true)
  rod(wet, 0.746, 2.88, 0.566, 0.026, 1.08, brass)
  put(wet, 8, 0.73, 1.07, 0.045, brass, 0, true)
  for (let s of [-1, 1]) box(wet, s * 0.745, 0.1, 0.245, 0.66, 0.006, 0.046, black)
  // Concealed cistern wall.
  const wc = group(right, 1.61, 0, 0.052)
  box(wc, 0, 0.594, 0.144, 3.04, 1.188, 0.285, edge)
  panel(wc, 0, 0.6, 0.29, 3.04, 1.2, stone, 0x8e837a, 2, 0.08)
  box(wc, 0, 1.208, 0.16, 3.072, 0.045, 0.315, stoneSide)
  box(wc, 0, 1.2, 0.312, 3.06, 0.011, 0.01, light)
  for (let s of [-1, 1]) {
    put(wc, s === 1 ? 245 : 523, s * 0.704, 0.111, 0.29 + (s === 1 ? 0.31 : 0.26), ceramic, s, true)
    shade(wc, s * 0.704, 0.008, 0.53, 0.93, 1.16, 0.98)
    if (s < 0) {
      box(wc, -0.704, 0.94, 0.31, 0.264, 0.156, 0.02, frame, 0.009)
      for (let j of [0, 1]) rod(wc, -0.767 + j * 0.115, 0.94, 0.324, 0.044 - j * 0.01, 0.008, black, HALF)
    }
  }
  pot(wc, 0, 0.06, 1.23, 0.16, 0.48)
  // Samples counter and back wall.
  const entry = group(world, 0, 0, 4.39, PI)
  box(entry, 0, 1.736, -0.07, 8, 3.5, 0.13, carbon)
  slats(entry, -3.34, 0.01, 1.32)
  slats(entry, 3.34, 0.01, 1.32)
  panel(entry, 0, 1.727, 0.11, 5.38, 3.45, stone, 0xc5b39d, 7, 1.25)
  for (let y of [0.9, 1.58]) {
    box(entry, 0, y, 0.285, 5.23, 0.09, 0.41, shadowWood, 0.01)
    box(entry, 0, y - 0.041, 0.467, 5.14, 0.013, 0.03, warm)
    box(entry, 0, y + 0.046, 0.306, 5.19, 0.009, 0.36, stoneSide)
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 0.73
      box(entry, x, y + 0.071, 0.313, 0.33, 0.045, 0.28, carbon, 0.006)
      box(entry, x, y + 0.095, 0.313, 0.324, 0.008, 0.273, frame)
      shade(entry, x, y + 0.101, 0.312, 0.27, 0.24, 0.85)
      shade(entry, x, y + 0.177, 0.119, 0.78, 0.87, 0.29, true, true)
    }
    for (let i = 0; i < 7; i++) {
      const id = [14, 15, 10, 15, 14, 15, 10][i]
      put(
        entry,
        id,
        (i - 3) * 0.73,
        y + 0.101,
        0.321,
        [chrome, brass, onyx][(i + (y < 1 ? 1 : 0)) % 3],
        0.55,
        i > 1 && i < 5,
      )
      shade(entry, (i - 3) * 0.73, y + 0.048, 0.286, 0.39, 0.31, 0.85)
    }
  }
  for (let i = -3; i <= 3; i++) {
    const x = 0.73 * i
    for (let y of [1.58, 2.26]) {
      box(entry, x, y - 0.074, 0.3, 0.51, 0.014, 0.026, warm)
    }
  }
  box(entry, 0, 2.246, 0.258, 5.24, 0.056, 0.316, shadowWood)
  // Recessed ceiling and perimeter tracks.
  box(world, 0, 3.59, 0, 8.1, 0.14, 9.08, carbon)
  panel(world, 0, 3.498, 0, 7.72, 8.71, stone, 0x625954, 0, 1.45, HALF, 2)
  for (let s of [-1, 1]) {
    box(world, s * 3.68, 3.395, 0, 0.422, 0.137, 8.76, edge)
    box(world, s * 3.465, 3.41, 0, 0.036, 0.038, 8.78, warm)
    box(world, 0, 3.395, s * 4.04, 7.26, 0.137, 0.41, edge)
    box(world, 0, 3.41, s * 3.826, 7.08, 0.038, 0.04, warm)
    for (let x of [1.72, 3.08]) {
      box(world, x * s, 3.468, 0, 0.079, 0.05, 8.21, carbon)
      for (let z = -3.49; z < 4; z += 1.54) {
        rod(world, x * s, 3.369, z, 0.06, 0.173, black)
        rod(world, x * s, 3.278, z, 0.046, 0.011, milk)
        shade(world, x * s, 3.27, z, 0.54, 0.54, 0.28, true, true)
      }
    }
    box(world, s * 1.637, 3.461, 0, 0.017, 0.023, 7.67, light)
  }
  // Consolidate fixed architecture into one draw per finish.
  scene.updateMatrixWorld(true)
  const batches = new Map()
  for (let o of fixed) {
    const m = o.material
    if (!batches.has(m)) batches.set(m, [])
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    batches.get(m).push(geo.applyMatrix4(o.matrixWorld))
    o.removeFromParent()
    o.geometry.dispose()
  }
  for (let [m, geos] of batches) {
    let mesh = new T.Mesh(mergeGeometries(geos), m)
    world.add(mesh)
    geos.forEach((g) => g.dispose())
  }
  scene.updateMatrixWorld(true)
  for (let item of items) {
    item.point = item.g.getWorldPosition(v())
    item.g.traverse((o) => {
      if (o.isMesh) o.userData.item = item
    })
  }
  return { world, items, features, ground, mirror, originals, finishes: { fade, marble } }
}
