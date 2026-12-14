import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { metal, chrome, centered, ceramic, v, onyx } from './assets.js'

/** Dimension-based visual references for listings without a directly linked CAD model. */
export function reference(p, finish) {
  const root = new T.Group(),
    kind = p.category,
    s = (p.name + ' ' + p.desc).toLowerCase()
  const test = (r) => r.test(s)
  const named = (r) => r.test(p.name.toLowerCase())
  const dims = (s.match(/(\d{2,4})\s*[x×*]\s*(\d{2,4})(?:\s*[x×*]\s*(\d{2,4}))?\s*(cm|mm)?/i) || []).slice(1)
  const units = dims.pop() === 'cm' ? 100 : 1000
  for (let i = 0; i < dims.length; i++) dims[i] = Number(dims[i] || 0) / units
  const shape = test(/square|rectang|kubix|quadrant/),
    PI = Math.PI
  const white = /WHT|WHM|BLM/.test(p.code) ? finish : ceramic
  const glass = new T.MeshPhysicalMaterial({
    color: 0xadd5ce,
    transparent: true,
    opacity: 0.24,
    roughness: 0.09,
    metalness: 0.22,
    side: T.DoubleSide,
    depthWrite: false,
  })
  function mesh(g, m, x, y, z, rx = 0, rz = 0) {
    let o = new T.Mesh(g, m)
    root.add(o)
    o.position.set(x, y, z)
    o.rotation.set(rx, 0, rz)
    return o
  }
  const cube = (w, h, d, x, y, z, m = finish, r = 0.008) =>
    mesh(new RoundedBoxGeometry(w, h, d, 4, r), m, x, y, z)
  const disk = (r, h, x, y, z, m = finish, rx = 0, rz = 0) =>
    mesh(new T.CylinderGeometry(r, r, h, 64), m, x, y, z, rx, rz)
  const tube = (pts, r, m = finish) =>
    mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((a) => v(...a))), 80, r, 18, false), m, 0, 0, 0)
  function basin(w, d, h, round = 2, m = white, base = 0) {
    let N = 96,
      rings = [
        [0.03, 0],
        [0.71, 0],
        [0.78, 0.014],
        [0.82, 0.05],
        [0.85, 0.13],
        [0.97, 0.76],
        [0.997, 0.95],
        [1, 0.99],
        [0.991, 1],
        [0.95, 1],
        [0.943, 0.99],
        [0.922, 0.9],
        [0.814, 0.37],
        [0.766, 0.28],
        [0.68, 0.195],
        [0.57, 0.17],
        [0.18, 0.118],
        [0.055, 0.11],
      ]
    const pts = [],
      idx = []
    const curve = (x) => Math.sign(x) * Math.pow(Math.abs(x), 2 / round)
    for (let j = 0; j < rings.length; j++) {
      let [r, y] = rings[j]
      for (let i = 0; i < N; i++) {
        let a = (2 * PI * i) / N
        pts.push(w * 0.5 * r * curve(Math.cos(a)), h * y + base, d * 0.5 * r * curve(Math.sin(a)))
        const k = j * N + i,
          l = j * N + ((i + 1) % N)
        if (j) idx.push(k - N, k, l, l, l - N, k - N)
      }
    }
    let g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    mesh(g, m, 0, 0, 0)
    disk(0.034, 0.009, 0, base + 0.113 * h, 0, chrome)
    mesh(new T.TorusGeometry(0.037, 0.0018, 10, 54), onyx, 0, base + 0.117 * h, 0, PI / 2)
  }
  function head(y, z, size = 0.235) {
    let r = size / 2
    if (shape) cube(size, 0.017, size, 0, y, z)
    else disk(r, 0.018, 0, y, z)
    disk(0.021, 0.044, 0, y + 0.023, z)
    for (let i = -5; i <= 5; i++)
      for (let j = -5; j <= 5; j++) {
        if (!shape && Math.hypot(i, j) > 5.42) continue
        disk(r * 0.024, 0.006, r * i * 0.165, y - 0.01, z + r * j * 0.165, onyx)
      }
  }
  function tap() {
    const high = test(/tall|extension|sink|swan|kitchen/),
      h = high ? 0.295 : 0.156
    disk(0.029, 0.007, 0, 0.0035, 0)
    if (shape) cube(0.048, h, 0.044, 0, h / 2, 0)
    else disk(0.024, h, 0, h / 2, 0)
    if (test(/swan|sink|swing|goose/)) {
      tube(
        [
          [0, h * 0.52, 0],
          [0, h, 0],
          [0, h + 0.088, 0.079],
          [0, h + 0.068, 0.153],
          [0, h, 0.174],
        ],
        0.012,
      )
      disk(0.014, 0.022, 0, h - 0.014, 0.174)
    } else {
      cube(0.037, 0.019, 0.16, 0, h - 0.039, 0.072, finish, 0.006)
      disk(0.013, 0.007, 0, h - 0.051, 0.132)
      disk(0.011, 0.003, 0, h - 0.055, 0.132, onyx)
    }
    if (test(/sensor/)) cube(0.019, 0.031, 0.004, 0, 0.056, 0.024, onyx)
    else {
      disk(0.021, 0.007, 0, h + 0.002, 0, onyx)
      disk(0.025, 0.023, 0, h + 0.016, 0)
      cube(0.032, 0.009, 0.114, 0, h + 0.03, 0.033)
    }
  }
  const tub = kind === 'Baths' || kind === 'Whirlpools' || kind === 'Spas' || kind === 'Wellness'
  if (kind === 'Bathroom sets') {
    basin(0.57, 0.43, 0.16, shape ? 5.6 : 2.2, ceramic, 0.78)
    cube(1.3, 0.084, 0.64, 0, 0.74, 0, metal(0xa08e7e, 0.4, 0.04))
    cube(1.26, 0.37, 0.58, 0, 0.53, 0, metal(0x564835, 0.5, 0.03))
    disk(0.35, 0.034, 0, 1.49, -0.28, chrome, PI / 2)
    tube(
      [
        [0.245, 0.78, -0.18],
        [0.245, 1.05, -0.18],
        [0.2, 1.09, -0.095],
        [0.2, 1.05, 0],
      ],
      0.019,
      chrome,
    )
  } else if (test(/pedestal/) && !test(/basin with|basin,|basin size|with 1 tap/)) {
    const h = test(/half/) ? 0.32 : 0.68
    cube(0.189, h, 0.213, 0, h / 2, 0, white, 0.054)
    cube(0.223, 0.072, 0.234, 0, h - 0.024, 0, white, 0.024)
  } else if (
    kind === 'Basins' ||
    tub ||
    (named(/bidet/) && !named(/wc|water closet/) && kind === 'Sanitaryware')
  ) {
    let w = dims[0] || (tub ? 1.74 : 0.55),
      d = dims[1] || (tub ? 0.8 : 0.4),
      h = dims[2] || (tub ? 0.56 : 0.16)
    const stand = test(/pedestal|floor standing/) ? 0.66 : 0
    if (stand) {
      h = Math.min(h, 0.21)
      cube(0.187, 0.68, 0.198, 0, 0.34, 0, white, 0.068)
    }
    if (named(/bidet/) && !named(/wc|water closet/)) {
      h = 0.38
      d = 0.56
      w = 0.36
    }
    basin(w, d, h, shape ? 5.6 : 2.15, white, stand)
    if (kind === 'Whirlpools' || kind === 'Spas')
      for (let side of [-1, 1])
        for (let i = -2; i <= 2; i++)
          disk(0.03, 0.054, i * w * 0.142, h * 0.55, side * d * 0.414, chrome, PI / 2)
  } else if (kind === 'Sanitaryware') {
    let urinal = test(/urinal/),
      height = test(/floor|piece/) ? 0.39 : 0.326,
      w = dims[0] || 0.365,
      d = dims[1] || 0.54
    if (w > 0.57 && d < 0.52) [w, d] = [d, w]
    if (urinal) {
      cube(0.34, 0.63, 0.23, 0, 0.35, -0.09, white, 0.1)
      basin(0.31, 0.36, 0.26, 2.55)
    } else {
      cube(w * 0.9, height * 0.9, d * 0.88, 0, height * 0.456, -d * 0.04, white, 0.109)
      cube(w * 0.83, height * 0.92, d * 0.48, 0, height * 0.46, -d * 0.26, white, 0.033)
      cube(w, 0.15, d, 0, height - 0.073, 0, white, 0.073)
      cube(w * 0.985, 0.029, d * 0.96, 0, height + 0.026, 0.008, white, 0.014)
      if (test(/cistern|single piece|two piece/)) {
        cube(w, 0.41, 0.176, 0, height + 0.192, -d * 0.61, white, 0.043)
        cube(w * 0.99, 0.028, 0.175, 0, height + 0.401, -d * 0.61, white, 0.01)
        disk(0.024, 0.009, 0, height + 0.42, -d * 0.61, chrome)
      }
    }
  } else if (kind === 'Showers' && !test(/hand shower/)) {
    const sz = Number(s.match(/(\d{3})\s*(?:mm|x|dia)/)?.[1] || 250) / 1000
    head(0, 0, sz)
    disk(0.018, 0.08, 0, 0.039, 0)
    root.rotation.x = -1.65
  } else if (kind === 'Enclosures' || kind === 'Steam rooms' || kind === 'Saunas') {
    if (test(/tray|ledge/)) cube(dims[0] || 0.9, 0.065, dims[1] || 0.9, 0, 0, 0, white, 0.027)
    else {
      const w = Math.min(3.6, dims[0] || Number(s.match(/(?:w\s*:?\s*)(\d{3,4})/)?.[1] || 1250) / 1000),
        h = dims[2] || Number(s.match(/(?:h\s*:?\s*)(\d{3,4})/)?.[1] || 2020) / 1000,
        sauna = kind === 'Saunas',
        screen = named(/bath screen/),
        d = screen ? 0.13 : dims[1] || 1,
        front = d / 2 - 0.01,
        wood = metal(0xb38458, 0.67, 0.02)
      const panels = Math.max(1, Number(s.match(/(\d)\s*part/)?.[1] || (screen ? 1 : 2)))
      for (let i = 0; i < panels; i++) {
        cube(w / panels - 0.005, h, 0.011, ((i + 0.5) * w) / panels - w / 2, h / 2, front, glass)
        if (i) cube(0.012, h, 0.026, (i / panels - 0.5) * w, h / 2, front)
      }
      if (!screen) cube(w, 0.046, d, 0, 0, 0, sauna ? wood : white)
      for (let i of [-1, 1]) {
        if (!screen) cube(0.014, h, d - 0.02, i * w * 0.5, h / 2, 0, sauna ? wood : glass)
        for (let z of screen ? [front] : [-front, front]) cube(0.024, h, 0.025, i * w * 0.5, h / 2, z)
      }
      for (let y of [0.013, h]) cube(w, 0.032, 0.038, 0, y, front)
      if (!screen || test(/openable|pivot|swing|sliding/)) {
        const x = screen ? w * 0.4 : -0.068
        for (let y of [0.83, 1.16]) disk(0.013, 0.078, x, y, front + 0.03, finish, PI / 2)
        disk(0.012, 0.36, x, 0.995, front + 0.067)
      }
      if (sauna) {
        for (let i = 0; i < 19; i++) cube(w, h / 19 - 0.004, 0.053, 0, ((i + 0.5) * h) / 19, -front, wood)
        for (let i = 0; i < 6; i++) cube(w, 0.048, 0.066, 0, 0.498, -front + 0.085 + i * 0.073, wood)
        for (let x of [-w * 0.42, 0, w * 0.42]) cube(0.064, 0.474, 0.43, x, 0.237, -front + 0.26, wood)
        cube(w, 0.07, d, 0, h, 0, wood)
      }
    }
  } else if (kind === 'Water heaters') {
    let h = 0.47 + Math.min(0.36, Number(s.match(/(\d+)\s*(litre|ltr)/)?.[1] || 15) * 0.006)
    if (test(/instant|square|cube/)) cube(0.382, h, 0.276, 0, 0, 0, white, 0.074)
    else {
      disk(0.194, h, 0, 0, 0, white)
      disk(0.195, 0.032, 0, -h / 2, 0, onyx)
      disk(0.194, 0.024, 0, h / 2, 0, white)
    }
    for (let x of [-0.076, 0.076]) disk(0.014, 0.085, x, -h / 2 - 0.047, 0, chrome)
    disk(0.059, 0.023, 0, -0.08, 0.192, onyx, PI / 2)
    disk(0.035, 0.031, 0, -0.08, 0.2, chrome, PI / 2)
  } else if (kind === 'Shower panels' || test(/shower pipe/)) {
    cube(0.195, 1.37, 0.057, 0, 0.75, 0, finish, 0.025)
    cube(0.195, 0.055, 0.52, 0, 1.425, 0.23, finish, 0.017)
    head(1.389, 0.349, 0.17)
    for (let y of [0.28, 0.48, 0.81, 1.02]) disk(0.041, 0.026, 0, y, 0.041, chrome, PI / 2)
    tube(
      [
        [0.079, 0.4, 0],
        [0.15, 0.09, 0.105],
        [0.26, 0.034, 0.13],
        [0.255, 0.88, 0.108],
      ],
      0.009,
      chrome,
    )
    disk(0.018, 0.263, 0.255, 0.91, 0.108, chrome)
  } else if (kind === 'Bath fillers') {
    tube(
      [
        [0, 0, 0],
        [0, 0.93, 0],
        [0, 1.1, 0.114],
        [0, 1.08, 0.24],
        [0, 0.986, 0.267],
      ],
      0.024,
    )
    disk(0.083, 0.017, 0, 0, 0)
    disk(0.03, 0.117, 0.044, 0.787, 0, finish, 0, PI / 2)
  } else if (test(/rack bolt|fixing bolt/)) {
    for (const x of [-0.042, 0.042]) {
      disk(0.008, 0.185, x, 0, 0)
      disk(0.021, 0.007, x, 0.07, 0)
      mesh(new T.CylinderGeometry(0.015, 0.015, 0.016, 6), chrome, x, 0.08, 0)
      for (let i = 0; i < 27; i++) disk(0.009, 0.001, x, -0.09 + i * 0.0041, 0)
    }
  } else if (named(/seal|gasket/)) {
    mesh(new T.TorusGeometry(0.068, 0.013, 12, 80), onyx, 0, 0, 0)
  } else if (named(/shower arm|pan connector|drain pipe|vario bend/)) {
    const arm = test(/shower arm/),
      r = arm ? 0.014 : 0.042
    disk(r * 1.64, 0.009, 0, 0, 0, finish, PI / 2)
    tube(
      [
        [0, 0, 0],
        [0, 0, 0.184],
        [0, -0.007, 0.227],
        [0, -0.052, 0.25],
      ],
      r,
    )
    disk(r * 1.08, 0.024, 0, -0.059, 0.249)
    disk(r * 0.9, 0.002, 0, -0.072, 0.249, onyx)
  } else if (test(/infra.?red|paper towel|hand dryer/)) {
    cube(0.258, 0.301, 0.154, 0, 0, 0, white, 0.05)
    cube(0.172, 0.041, 0.06, 0, -0.141, 0.012, onyx)
    disk(0.014, 0.01, 0, -0.086, 0.076, onyx, PI / 2)
  } else if (test(/hose/) && !test(/mixer|hand shower|cock|wall flange|faucet/)) {
    tube(
      [
        [0, 0.3, 0],
        [0.1, 0, 0],
        [0.27, 0, 0],
        [0.36, 0.3, 0],
      ],
      0.008,
    )
    for (let x of [0, 0.36]) disk(0.017, 0.048, x, 0.312, 0)
  } else if (test(/swivel mirror/)) {
    disk(0.115, 0.018, 0, 0, 0, finish, PI / 2)
    disk(0.109, 0.019, 0, 0, 0.003, chrome, PI / 2)
    tube(
      [
        [0, 0.012, -0.007],
        [0.025, 0, -0.13],
        [0.22, 0, -0.09],
      ],
      0.009,
    )
  } else if (kind === 'Accessories' && named(/rail|rack|grab bar|holder|towel|handle|basket/)) {
    const w = dims[0] || 0.486
    for (let x of [-w / 2, w / 2]) {
      disk(0.033, 0.009, x, 0, 0, finish, PI / 2)
      disk(0.012, 0.074, x, 0, 0.037, finish, PI / 2)
    }
    disk(0.011, w + 0.03, 0, 0, 0.074, finish, 0, PI / 2)
    if (test(/ring/)) mesh(new T.TorusGeometry(0.095, 0.009, 15, 80), finish, 0, -0.088, 0.071)
  } else if (named(/hand shower/)) {
    disk(0.016, 0.18, 0, -0.131, 0)
    disk(0.058, 0.032, 0, 0, 0, finish, PI / 2)
    disk(0.052, 0.008, 0, 0, 0.018, onyx, PI / 2)
  } else if (
    named(/concealed body|regular body|concealed installation|in-wall|mixer body/) ||
    (test(/concealed body|regular body|concealed installation|in-wall/) &&
      !test(/exposed part|thermostatic|diverter|lever/))
  ) {
    const alloy = metal(0xb69858, 0.4)
    disk(0.047, 0.076, 0, 0, 0, alloy, PI / 2)
    disk(0.028, 0.078, 0, 0, 0.055, chrome, PI / 2)
    for (let q of [0, 1, 2, 3]) {
      const x = Math.cos((q * PI) / 2),
        y = Math.sin((q * PI) / 2)
      disk(0.016, 0.051, x * 0.054, y * 0.054, 0, alloy, 0, ((q + 1) * PI) / 2)
      mesh(
        new T.CylinderGeometry(0.024, 0.024, 0.025, 6),
        alloy,
        x * 0.074,
        y * 0.074,
        0,
        0,
        ((q + 1) * PI) / 2,
      )
      disk(0.014, 0.006, x * 0.085, y * 0.085, 0, onyx, 0, ((q + 1) * PI) / 2)
    }
  } else if (kind === 'Cloud showers') {
    const ports = Number(s.match(/(\d) outlets?/)?.[1] || 2)
    cube(0.27, 0.122, 0.025, 0, 0, 0, finish, 0.012)
    cube(0.26, 0.113, 0.009, 0, 0, 0.014, onyx, 0.004)
    for (let i = 0; i < ports; i++) {
      const x = -0.104 + i * 0.038
      disk(0.014, 0.004, x, 0.022, 0.02, finish, PI / 2)
      disk(0.011, 0.004, x, 0.022, 0.021, onyx, PI / 2)
      cube(0.018, 0.003, 0.002, x, -0.003, 0.02, ceramic)
    }
    disk(0.038, 0.035, 0.08, 0, 0.031, finish, PI / 2)
    disk(0.029, 0.004, 0.08, 0, 0.049, onyx, PI / 2)
    cube(0.002, 0.01, 0.006, 0.08, 0.026, 0.05, ceramic)
  } else if (named(/exposed (thermostatic |bath |bath & |thermostatic bath & )*shower mixer|wall mixer/)) {
    disk(0.024, 0.28, 0, 0, 0.079, finish, 0, PI / 2)
    for (const side of [-1, 1]) {
      disk(0.031, 0.011, 0.075 * side, 0, 0, finish, PI / 2)
      disk(0.015, 0.08, 0.075 * side, 0, 0.04, finish, PI / 2)
      disk(0.025, 0.004, side * 0.105, 0, 0.079, onyx, 0, PI / 2)
      cube(0.025, 0.012, 0.016, side * 0.121, 0.023, 0.079)
    }
    if (test(/spout/)) {
      cube(0.04, 0.024, 0.124, 0, 0, 0.15)
      disk(0.013, 0.012, 0, -0.014, 0.19, onyx)
    }
    disk(0.012, 0.027, 0.043, -0.032, 0.079)
  } else if (test(/bib cock|angular stop|tub spout|bath spout/)) {
    const len = test(/spout/) ? 0.18 : 0.107
    disk(0.033, 0.008, 0, 0, 0, finish, PI / 2)
    tube(
      [
        [0, 0, 0],
        [0, 0, len * 0.77],
        [0, -0.004, len],
        [0, -0.029, len + 0.008],
      ],
      0.015,
    )
    disk(0.013, 0.01, 0, -0.033, len + 0.008)
    if (!test(/tub spout/)) {
      disk(0.021, 0.06, 0, 0.028, 0.071)
      cube(0.027, 0.012, 0.08, 0, 0.06, 0.087)
    }
  } else if (
    kind === 'Faucets' &&
    !test(/valve|diverter|concealed|wall mount|exposed|mixer body|thermostatic|wall mixer/)
  )
    tap()
  else if (kind === 'Accessories' && test(/soap|dispenser|tumbler/)) {
    disk(0.04, 0.15, 0, 0, 0, ceramic)
    disk(0.023, 0.038, 0, 0.091, 0)
    cube(0.022, 0.011, 0.096, 0, 0.113, 0.03)
  } else if (kind === 'Flushing' && test(/cistern/)) {
    cube(0.45, 0.54, 0.074, 0, 0, 0, white, 0.031)
    disk(0.055, 0.25, 0, -0.327, 0)
    cube(0.246, 0.151, 0.023, 0, 0.088, 0.052, chrome)
  } else {
    const flush = kind === 'Flushing',
      twin = test(/thermostatic|aquamax/) || kind === 'Thermostats',
      width = flush ? 0.246 : twin ? 0.235 : 0.195
    if (shape || flush || twin || test(/spout|wall mount/)) cube(width, 0.152, 0.014, 0, 0, 0)
    else disk(0.08, 0.014, 0, 0, 0, finish, PI / 2)
    if (flush) {
      for (let x of [-0.044, 0.044]) disk(x < 0 ? 0.044 : 0.029, 0.009, x, 0, 0.011, finish, PI / 2)
    } else {
      if (!twin && test(/diverter|button assembly/)) {
        disk(0.012, 0.041, 0, 0.055, 0.024, finish, PI / 2)
        disk(0.016, 0.013, 0, 0.055, 0.052, finish, PI / 2)
      }
      for (let x of twin ? [-0.056, 0.056] : [0]) {
        disk(0.031, 0.06, x, 0, 0.038, finish, PI / 2)
        disk(0.027, 0.004, x, 0, 0.068, onyx, PI / 2)
        disk(0.032, 0.02, x, 0, 0.079, finish, PI / 2)
        cube(0.019, 0.09, 0.009, x, -0.025, 0.094)
      }
      if (test(/spout|wall mount/))
        tube(
          [
            [-0.072, 0, 0.011],
            [-0.072, 0, 0.158],
            [-0.072, -0.032, 0.177],
          ],
          0.012,
        )
    }
  }
  return centered(root)
}
