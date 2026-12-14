import * as T from 'three'
import { build } from './architecture'
import { v, brass, onyx } from './assets'
import { areas, displaySKU } from './tour'

const clamp = T.MathUtils.clamp
const near = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a))
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
function clearPath(a, b) {
  for (let k = 0; k <= 40; k++) {
    let p = a.clone().lerp(b, k / 40)
    if (Math.abs(p.x) < 1.78 && p.z < 0.56 && p.z > -1.81) return false
  }
  return true
}
function route(a, b) {
  const points = [a, b, ...[-1.99, 1.99].flatMap((x) => [-2.04, 0.84].map((z) => v(x, 1.48, z)))]
  let best = null,
    cost = 1e5
  function visit(path, dist) {
    let p = path.at(-1)
    if (dist >= cost) return
    if (p === b) {
      cost = dist
      best = path
      return
    }
    for (let q of points)
      if (!path.includes(q) && clearPath(p, q)) visit([...path, q], dist + q.distanceTo(p))
  }
  visit([a], 0)
  const route = new T.CurvePath(),
    nodes = best || [a, b]
  nodes.slice(1).forEach((p, i) => route.add(new T.LineCurve3(nodes[i], p)))
  return route
}

export async function start(canvas, layer, select, notify, lost) {
  const small = matchMedia('(pointer:coarse)').matches || innerWidth < 700
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.94
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(60, 1, 0.04, 28)
  camera.rotation.order = 'YXZ'
  const { items, features, ground, mirror, originals, finishes } = await build(scene, small)
  let frame = 0,
    dirty = true,
    moving = false,
    lastTime = 0,
    anim = null,
    zoom = 1,
    active = true,
    show = true,
    drag = null,
    lastHover = null
  const keys = new Set(),
    mouse = new T.Vector2(),
    ray = new T.Raycaster()
  const ctl = new AbortController(),
    listen = (el, event, fn, options = {}) =>
      el.addEventListener(event, fn, { ...options, signal: ctl.signal })
  let display = null
  const point = (item) =>
    item.sku
      ? select(item.sku)
      : select(displaySKU[item.id], item.mat === brass ? 'gold' : item.mat === onyx ? 'black' : '')
  for (let item of features) {
    const pin = document.createElement('button')
    pin.setAttribute('aria-label', 'Inspect ' + displaySKU[item.id])
    pin.className = 'marker'
    pin.innerHTML = '<span></span>'
    pin.dataset.sku = displaySKU[item.id]
    listen(pin, 'click', () => point(item))
    layer.append(pin)
    item.pin = pin
  }
  const targets = items.map((e) => e.g)
  const sideTargets = targets.filter((g) => g.parent !== originals)
  function clearDisplay() {
    display?.dispose()
    display = null
    originals.visible = true
    dirty = true
    request()
  }
  function focus() {
    if (!display) return
    const { target, size, large } = display
    const half = Math.tan(T.MathUtils.degToRad(camera.fov / 2))
    const distance = Math.max(
      large ? 2.2 : 1.29,
      (0.7 * size.x + 0.26 * size.z) / (camera.aspect * half) + 0.36 * size.z,
      (0.8 * size.y + 0.24 * size.z) / half + 0.27 * size.z,
    )
    go(1, false, {
      to: v(
        -Math.min(1.05, distance * 0.317),
        Math.min(1.69, target.y + (large ? 0.73 : 0.38)),
        Math.min(3.38, target.z + distance),
      ),
      tgt: target.toArray(),
    })
  }
  async function stage(p, signal) {
    const { exhibit } = await import('./display')
    const next = await exhibit(p, finishes, signal)
    if (signal.aborted) {
      next.dispose()
      return
    }
    clearDisplay()
    display = next
    originals.visible = false
    next.product.traverse((o) => {
      if (o.isMesh) o.userData.item = { sku: p.sku }
    })
    scene.add(next.root)
    focus()
  }
  function project() {
    const used = [],
      W = innerWidth,
      H = innerHeight
    for (let f of features) {
      let q = f.point.clone()
      if (f.id === 372) q.y += 0.045
      if (f.id === 617) q.y += 0.29
      if (f.id === 761) q.y += 0.11
      const d = q.distanceTo(camera.position)
      q.project(camera)
      const x = ((q.x + 1) * W) / 2,
        y = ((1 - q.y) * H) / 2
      const ok =
        show &&
        (!display || f.g.parent !== originals) &&
        q.z < 1 &&
        q.z > 0 &&
        x > 26 &&
        y > (small ? 92 : 98) &&
        x < W - 26 &&
        y < H - (small ? 148 : 125) &&
        d < 6.1 &&
        !used.some((u) => Math.hypot(x - u[0], y - u[1]) < (small ? 77 : 96))
      if (ok) {
        used.push([x, y])
        f.pin.style.transform = 'translate3d(' + Math.round(x - 22) + 'px,' + Math.round(y - 22) + 'px,0)'
      }
      f.pin.hidden = !ok
    }
  }
  function size() {
    const ratio = innerWidth / innerHeight
    camera.aspect = ratio
    camera.fov = clamp(
      (2 * Math.atan((Math.tan(0.54) * 1.77) / ratio) * 180) / Math.PI,
      51,
      ratio < 0.77 ? 76 : 64,
    )
    camera.zoom = zoom
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, small ? 1.65 : 1.7, Math.sqrt(3550000 / (innerWidth * innerHeight))),
    )
    renderer.setSize(innerWidth, innerHeight, false)
    dirty = true
    request()
  }
  function go(index, instant = false, custom) {
    if (!custom && display) clearDisplay()
    let [, pos, tgt] = areas[index]
    const to = v(...pos),
      dest = camera.clone()
    if (innerWidth / innerHeight < 0.77) {
      if (index === 1) {
        to.x = -0.52
        to.z = 2.57
      }
      if (index === 2) {
        to.x = -1.19
        to.z = 2.03
      }
      if (index === 3) {
        to.x = 1.04
        tgt = [3.57, 1.34, -2.7]
      }
      if (index === 4) tgt = [3.5, 0.71, 2.3]
      if (index === 2) tgt = [-3.51, 1.26, 2.61]
    }
    if (custom) {
      to.copy(custom.to)
      tgt = custom.tgt
    }
    dest.position.copy(to)
    dest.lookAt(...tgt)
    zoom = 1
    camera.zoom = zoom
    camera.updateProjectionMatrix()
    anim = null
    if (instant || reduce || to.distanceTo(camera.position) < 0.06) {
      camera.position.copy(to)
      camera.rotation.copy(dest.rotation)
    } else
      anim = {
        time: performance.now(),
        duration: Math.min(1680, 820 + to.distanceTo(camera.position) * 128),
        path: route(camera.position.clone(), to),
        yaw: camera.rotation.y,
        pitch: camera.rotation.x,
        x: dest.rotation.x,
        y: near(camera.rotation.y, dest.rotation.y),
      }
    dirty = true
    request()
  }
  function stride(dx, dz) {
    let p = camera.position,
      x = p.x + Math.cos(camera.rotation.y) * dx + Math.sin(camera.rotation.y) * dz,
      z = p.z + Math.cos(camera.rotation.y) * dz - Math.sin(camera.rotation.y) * dx
    if (Math.abs(x) > 1.76 || p.z > 0.55 || p.z < -1.81) p.x = clamp(x, -2.93, 2.4)
    if (Math.abs(p.x) > 1.76 || z > 0.55 || z < -1.81) p.z = clamp(z, -2.54, 3.44)
    dirty = true
  }
  function request() {
    if (!frame && active) frame = requestAnimationFrame(draw)
  }
  let stick = [0, 0],
    reset = 0
  function draw(now) {
    frame = 0
    const dt = Math.min((now - lastTime) * 0.001, 0.065)
    lastTime = now
    if (!active) return
    if (anim) {
      let a = anim,
        t = clamp((now - a.time) / a.duration, 0, 1)
      t = t * t * (3 - 2 * t)
      camera.position.copy(a.path.getPointAt(t))
      camera.rotation.y = a.yaw + (a.y - a.yaw) * t
      camera.rotation.x = a.pitch + (a.x - a.pitch) * t
      if (t >= 1) anim = null
      dirty = true
    }
    if (keys.size || stick[0] || stick[1]) {
      const has = (...ids) => (ids.some((k) => keys.has(k)) ? 1 : 0)
      camera.rotation.y += (has('ArrowLeft') - has('ArrowRight')) * dt * 1.5
      stride(
        (has('KeyD') - has('KeyA') + stick[0]) * dt * 1.78,
        (has('KeyS', 'ArrowDown') - has('KeyW', 'ArrowUp') + stick[1]) * dt * 1.78,
      )
    }
    const dynamic = !!(anim || keys.size || stick[0] || stick[1] || drag?.moved || performance.now() < reset)
    if (dynamic !== moving) {
      moving = dynamic
      const px = Math.min(
        devicePixelRatio,
        small ? 1.65 : 1.7,
        Math.sqrt(3550000 / (innerWidth * innerHeight)),
      )
      renderer.setPixelRatio(moving ? Math.min(px, small ? 1 : 0.91) : px)
      dirty = true
    }
    if (dirty) {
      renderer.render(scene, camera)
      project()
      dirty = false
    }
    if (dynamic) request()
  }
  // The floor uses the previous reflection while moving on phones.
  const reflectFloor = ground.onBeforeRender
  ground.onBeforeRender = function (r, s, c) {
    if (c === mirror.camera || (small && moving)) return
    reflectFloor.call(this, r, s, c)
  }
  function aim(e) {
    mouse.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2)
    ray.setFromCamera(mouse, camera)
  }
  function hit(e) {
    aim(e)
    return ray.intersectObjects(display ? [...sideTargets, display.root] : targets, true)[0]?.object.userData
      .item
  }
  listen(canvas, 'pointerdown', (e) => {
    if (!active || !e.isPrimary) return
    canvas.setPointerCapture(e.pointerId)
    anim = null
    drag = { x: e.clientX, y: e.clientY, yaw: camera.rotation.y, pitch: camera.rotation.x, moved: false }
  })
  let overTime = 0
  listen(canvas, 'pointermove', (e) => {
    if (!active || !e.isPrimary) return
    if (drag) {
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y
      drag.moved ||= Math.hypot(dx, dy) > 5
      if (drag.moved) {
        camera.rotation.y = drag.yaw + (dx * (small ? 0.0046 : 0.0031)) / zoom
        camera.rotation.x = clamp(drag.pitch + (dy * 0.0031) / zoom, -1.19, 0.94)
        dirty = true
        request()
      }
    } else if (e.pointerType === 'mouse' && e.timeStamp - overTime > 62) {
      overTime = e.timeStamp
      const item = hit(e)
      if (item !== lastHover) {
        canvas.style.cursor = item ? 'pointer' : 'grab'
        lastHover = item
      }
    }
  })
  listen(canvas, 'pointerup', (e) => {
    if (!drag || !e.isPrimary) return
    const click = !drag.moved
    drag = null
    request()
    if (!click) return
    const item = hit(e)
    if (item) return point(item)
    const loc = ray.ray.intersectPlane(new T.Plane(v(0, 1, 0), 0), v())
    if (!loc || loc.distanceTo(camera.position) > 12) return
    loc.x = clamp(loc.x, -2.93, 2.4)
    loc.z = clamp(loc.z, -2.54, 3.44)
    if (Math.abs(loc.x) < 1.76 && loc.z < 0.55 && loc.z > -1.81) {
      if (Math.abs(camera.position.x) > 1.76) loc.x = Math.sign(camera.position.x) * 1.98
      else loc.z = camera.position.z > 0 ? 0.87 : -2.08
    }
    loc.y = camera.position.y
    const dist = camera.position.distanceTo(loc)
    if (dist > 0.03) {
      if (reduce) camera.position.copy(loc)
      else
        anim = {
          time: performance.now(),
          duration: clamp(dist * 278, 360, 1400),
          path: route(camera.position.clone(), loc),
          yaw: camera.rotation.y,
          y: camera.rotation.y,
          pitch: camera.rotation.x,
          x: camera.rotation.x,
        }
      dirty = true
      request()
    }
  })
  listen(canvas, 'pointercancel', () => {
    drag = null
    request()
  })
  listen(
    canvas,
    'wheel',
    (e) => {
      e.preventDefault()
      anim = null
      if (e.ctrlKey) {
        zoom = clamp(zoom - e.deltaY * 0.008, 0.86, 2.3)
        camera.zoom = zoom
        camera.updateProjectionMatrix()
        dirty = true
      } else stride(0, clamp(-e.deltaY * 0.004, -0.47, 0.47))
      reset = performance.now() + 160
      request()
    },
    { passive: false },
  )
  listen(window, 'keydown', (e) => {
    if (!active || e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input,textarea,select')) return
    if (
      ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)
    ) {
      e.preventDefault()
      anim = null
      keys.add(e.code)
      request()
    }
  })
  listen(window, 'keyup', (e) => {
    keys.delete(e.code)
  })
  listen(window, 'blur', () => {
    keys.clear()
    drag = null
    stick = [0, 0]
    request()
  })
  listen(window, 'resize', size)
  listen(canvas, 'webglcontextlost', (e) => {
    e.preventDefault()
    active = false
    lost()
  })
  size()
  go(0, true)
  draw(performance.now())
  notify()
  return {
    go,
    stage,
    focus,
    move(x, z) {
      anim = null
      stick = [x, z]
      request()
    },
    toggle(x) {
      show = x
      project()
    },
    pause(p) {
      active = !p
      keys.clear()
      stick = [0, 0]
      drag = null
      if (active) {
        dirty = true
        request()
      }
    },
    destroy() {
      active = false
      clearDisplay()
      ctl.abort()
      cancelAnimationFrame(frame)
      layer.replaceChildren()
      mirror.dispose()
      ground.dispose()
      renderer.dispose()
    },
  }
}
