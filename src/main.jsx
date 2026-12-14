import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Box,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Copy,
  Download,
  Heart,
  Image as PhotoIcon,
  Layers,
  LayoutGrid,
  Maximize,
  Minimize,
  Minus,
  Mouse,
  Move,
  Move3d,
  Plus,
  RotateCcw,
  Search,
  ShoppingBag,
  Share2,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react'
import { areas } from './tour'
import { list, photo, direct, normalize } from './catalogue'
import '@fontsource/cormorant-garamond/latin-500.css'
import './style.css'

const load = (key, def) => {
  try {
    return JSON.parse(localStorage.getItem('gallery-' + key)) ?? def
  } catch {
    return def
  }
}
const save = (key, value) => {
  try {
    localStorage.setItem('gallery-' + key, JSON.stringify(value))
  } catch {}
}
const num = (i) => String(i).padStart(2, '0')
const title = (p) => p.name.replace(/\s+-\s+[^-]*$/, '').replace(/^Exposed Parts? (?:Kit )?of /i, '')
const button = (fn, label, icon, cls = 'circle') => (
  <button title={label} aria-label={label} className={cls} onClick={fn}>
    {icon}
  </button>
)
function Photo({ p, full = false }) {
  const [bad, set] = useState(0)
  return bad > 1 || !p.image ? (
    <div className="image-fail">
      <PhotoIcon />
      {p.sku}
    </div>
  ) : (
    <img
      loading={full ? 'eager' : 'lazy'}
      src={bad ? direct(p) : photo(p, full)}
      alt={p.name}
      onError={() => set((n) => n + 1)}
    />
  )
}
function Viewer({ p, onError }) {
  const canvas = useRef(),
    control = useRef()
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const abort = new AbortController()
    import('./viewer')
      .then((m) => m.viewer(canvas.current, p, abort.signal))
      .then((c) => {
        if (!abort.signal.aborted) {
          control.current = c
          setReady(true)
        }
      })
      .catch(() => {
        if (!abort.signal.aborted) onError()
      })
    return () => abort.abort()
  }, [p])
  return (
    <div className="spin">
      <canvas ref={canvas} aria-label={'Three-dimensional view of ' + p.name} />
      {!ready && <div className="spinLoad">Preparing 3D view…</div>}
      <div className="viewerControls">
        {button(() => control.current?.zoom(1.22), 'Zoom out', <Minus />)}
        {button(() => control.current?.reset(), 'Reset view', <RotateCcw />)}
        {button(() => control.current?.zoom(0.8), 'Zoom in', <Plus />)}
      </div>
      <div className="rotate">
        <Move3d /> Drag to rotate
      </div>
    </div>
  )
}
function Detail({ p, variants, pick, like, saved, add, inBag, showBag, share, stage }) {
  const [placing, setPlacing] = useState(false)
  const [issue, setIssue] = useState(false)
  const task = useRef()
  useEffect(() => () => task.current?.abort(), [])
  async function place() {
    const controller = new AbortController()
    task.current = controller
    setIssue(false)
    setPlacing(true)
    try {
      await stage(p, controller.signal)
    } catch {
      if (!controller.signal.aborted) {
        setIssue(true)
        setPlacing(false)
      }
    }
  }
  const [mode, setMode] = useState(p.match ? '3d' : 'photo'),
    [failed, setFailed] = useState(false)
  const [source, setSource] = useState()
  useEffect(() => {
    if (p.match)
      fetch('/provenance.json')
        .then((r) => r.json())
        .then((m) => setSource(m[p.model]))
        .catch(() => {})
  }, [p])
  return (
    <article className="product">
      <div className="studio">
        <div className="tabs">
          <button
            aria-pressed={mode === '3d'}
            onClick={() => {
              setFailed(false)
              setMode('3d')
            }}
          >
            <Box /> {p.match ? '3D view' : '3D estimate'}
          </button>
          {p.image && (
            <button aria-pressed={mode === 'photo'} onClick={() => setMode('photo')}>
              <PhotoIcon /> Photo
            </button>
          )}
        </div>
        {mode === '3d' ? (
          <Viewer
            p={p}
            onError={() => {
              setMode('photo')
              setFailed(true)
            }}
          />
        ) : (
          <div className="bigphoto">
            <Photo p={p} full />
          </div>
        )}
      </div>
      <div className="info">
        <div className="eyebrow">{p.category}</div>
        <h2>{title(p)}</h2>
        <div className="sku">{p.sku}</div>
        {failed && (
          <p role="status">The model couldn’t load. Use the Jaquar link below to confirm the product.</p>
        )}
        {mode === '3d' && (
          <div className="provenance">
            {p.match ? (
              <a
                target="_blank"
                rel="noreferrer"
                href={
                  source
                    ? 'https://3dwarehouse.sketchup.com/model/' + source[0]
                    : 'https://3dwarehouse.sketchup.com/by/jaquar'
                }
              >
                {p.match === 2 ? 'Jaquar 3D model' : 'Jaquar model with a simulated finish'} <ArrowUpRight />
              </a>
            ) : (
              <span>Illustrative model based on the listing. Check the photo for the exact shape.</span>
            )}
          </div>
        )}
        {stage && (
          <button className="place" disabled={placing} onClick={place}>
            <Box />
            {placing ? 'Preparing display…' : p.match ? 'View in showroom' : 'View estimate in showroom'}
            <ArrowRight />
          </button>
        )}
        {issue && <p role="alert">Couldn’t load this fitting. Try again or check the photo.</p>}
        <div className="row">
          <strong>Finish</strong>
          <span>{p.finish}</span>
        </div>
        <div className="finishes">
          {variants.map((q) => (
            <button
              key={q.id}
              onClick={() => pick(q)}
              title={q.sku + ' · ' + q.finish}
              aria-label={q.finish + ' ' + q.sku}
              aria-pressed={q.id === p.id}
            >
              <i style={{ backgroundColor: q.hue }} />
            </button>
          ))}
        </div>
        <p>{p.desc || p.name}</p>
        <a className="external" href={p.url} target="_blank" rel="noreferrer">
          View on Jaquar <ArrowUpRight />
        </a>
        <div className="actions">
          <button className="primary" onClick={inBag ? showBag : () => add(p)}>
            {inBag ? <Check /> : <ShoppingBag />}
            {inBag ? 'View bag' : 'Add to bag'}
          </button>
          {button(
            () => like(p),
            saved ? 'Remove from saved' : 'Save product',
            <Heart fill={saved ? 'currentColor' : 'none'} />,
          )}
          {button(() => share(p), 'Share product', <Share2 />)}
        </div>
      </div>
    </article>
  )
}
function Stick({ walk }) {
  const [pos, setPos] = useState([0, 0])
  function move(e) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const r = e.currentTarget.getBoundingClientRect()
    let x = e.clientX - r.left - r.width / 2,
      z = e.clientY - r.top - r.height / 2,
      d = Math.max(23, Math.hypot(x, z))
    setPos([(x * 22) / d, (z * 22) / d])
    walk.current?.move(x / d, z / d)
  }
  function stop() {
    setPos([0, 0])
    walk.current?.move(0, 0)
  }
  return (
    <div
      aria-label="Drag to walk"
      className="stick"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        move(e)
      }}
      onPointerMove={move}
      onPointerUp={stop}
      onLostPointerCapture={stop}
      onPointerCancel={stop}
    >
      <span style={{ transform: 'translate(' + pos[0] + 'px,' + pos[1] + 'px)' }}>
        <Move />
      </span>
    </div>
  )
}
function App() {
  const canvas = useRef(),
    layer = useRef(),
    walk = useRef(),
    dialog = useRef(),
    timer = useRef(),
    search = useRef()
  const [products, setProducts] = useState([]),
    [visible, setVisible] = useState(false),
    [still, setStill] = useState(false)
  const [display, setDisplay] = useState(null)
  const arrival = useRef(0)
  const [area, setArea] = useState(0),
    [panel, setPanel] = useState(''),
    [current, setCurrent] = useState(null)
  const [query, setQuery] = useState(''),
    [cat, setCat] = useState('All'),
    [limit, setLimit] = useState(24),
    [cad, setCad] = useState(false)
  const [saved, setSaved] = useState(() => load('hearts', [])),
    [bag, setBag] = useState(() => load('bag', {}))
  const [notice, setNotice] = useState(''),
    [full, setFull] = useState(false)
  const [openError, setError] = useState(false)
  const notify = (msg) => {
    clearTimeout(timer.current)
    setNotice(msg)
    timer.current = setTimeout(() => setNotice(''), 2700)
  }
  const overlay = !!(panel || current)
  const scroll = useRef(0)
  const total = Object.values(bag).reduce((a, b) => a + b, 0)
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products])
  const go = (n) => {
    n = (n + areas.length) % areas.length
    arrival.current = n
    setDisplay(null)
    setArea(n)
    walk.current?.go(n)
    setPanel('')
    setCurrent(null)
  }
  const pick = (p) => {
    if (p && !current) scroll.current = dialog.current.scrollTop
    setCurrent(p)
    history.replaceState(null, '', p ? '?sku=' + encodeURIComponent(p.sku) : location.pathname)
  }
  const stage = async (p, signal) => {
    await walk.current.stage(p, signal)
    if (signal.aborted) return
    setDisplay(p)
    setArea(1)
    setPanel('')
    pick(null)
  }
  const hide = () => {
    if (current) pick(null)
    else setPanel('')
  }
  const open = (tab, focus = false) => {
    scroll.current = 0
    pick(null)
    setPanel(tab)
    if (tab === 'catalogue') {
      setQuery('')
      setCat('All')
      setLimit(24)
      setCad(false)
      if (focus) setTimeout(() => search.current?.focus(), 120)
    }
  }
  const like = (p) => setSaved((s) => (s.includes(p.id) ? s.filter((k) => k !== p.id) : [p.id, ...s]))
  const change = (p, n) =>
    setBag((prev) => {
      let b = { ...prev }
      b[p.id] = Math.max(0, Math.min(99, (b[p.id] || 0) + n))
      if (!b[p.id]) delete b[p.id]
      return b
    })
  const add = (p) => {
    change(p, 1)
    notify('Added to your bag')
  }
  const bagItems = Object.keys(bag)
    .map((id) => byId.get(id))
    .filter(Boolean)
  const selection = () =>
    [
      'Jaquar bath selection',
      'Please confirm availability and a quotation for the following items.',
      '',
      ...bagItems.map(
        (p, i) => i + 1 + '. ' + bag[p.id] + ' × ' + p.name + '\n' + p.sku + '\n' + p.url + '\n',
      ),
    ].join('\n')
  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text)
      notify('Copied to clipboard')
    } catch {
      const t = document.createElement('textarea')
      t.value = text
      dialog.current.append(t)
      t.select()
      notify(document.execCommand('copy') ? 'Copied to clipboard' : 'Copy is unavailable')
      t.remove()
    }
  }
  function download() {
    let a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([selection()], { type: 'text/plain;charset=utf-8' }))
    a.download = 'Jaquar-selection.txt'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 500)
  }
  useEffect(() => {
    save('hearts', saved)
  }, [saved])
  useEffect(() => {
    save('bag', bag)
  }, [bag])
  useEffect(() => {
    const fallback = () => {
      setDisplay(null)
      setStill(true)
      window.done = true
    }
    list
      .then((items) => {
        setProducts(items)
        const sku = new URLSearchParams(location.search).get('sku')
        if (sku) setCurrent(items.find((p) => p.sku === sku) || null)
      })
      .catch(() => setError(true))
    import('./walk')
      .then((m) =>
        m.start(
          canvas.current,
          layer.current,
          async (sku, tint) => {
            const items = await list
            let p =
              items.find((x) => x.sku === sku) ||
              items.find((x) => x.family === sku.replace(/-[A-Z]{3}-/, '-'))
            if (p) {
              if (tint)
                p = items.find((x) => x.family === p.family && x.finish.toLowerCase().includes(tint)) || p
              pick(p)
            } else open('catalogue')
          },
          () => {
            setVisible(true)
            window.done = true
          },
          fallback,
        ),
      )
      .then((w) => {
        walk.current = w
        if (arrival.current) w.go(arrival.current, true)
        w.pause(dialog.current.open)
      })
      .catch(fallback)
    const fs = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', fs)
    return () => {
      document.removeEventListener('fullscreenchange', fs)
      walk.current?.destroy()
    }
  }, [])
  useEffect(() => {
    let d = dialog.current
    if (overlay && !d.open) d.showModal()
    if (!overlay && d.open) d.close()
    walk.current?.pause(overlay)
    if (current) d.scrollTop = 0
    else if (overlay) d.scrollTop = scroll.current
  }, [overlay, current])
  const categories = useMemo(() => ['All', ...new Set(products.map((p) => p.category).sort())], [products])
  const results = useMemo(() => {
    if (panel === 'saved') return saved.map((id) => byId.get(id)).filter(Boolean)
    if (panel !== 'catalogue') return []
    const words = query.trim().split(/\s+/).map(normalize)
    return products.filter(
      (p) =>
        (cat === 'All' || p.category === cat) &&
        (!cad || p.match) &&
        words.every((word) => p.key.includes(word)),
    )
  }, [panel, byId, products, query, cat, cad, saved])
  const cards = useMemo(() => {
    if (panel === 'saved' || !results.length) return results
    const groups = new Map()
    for (let p of results) {
      const key = p.family
      if (!groups.has(key)) groups.set(key, { ...p, variants: 0 })
      groups.get(key).variants++
    }
    return [...groups.values()]
  }, [results, panel])
  const modal = current ? 'detail' : panel
  const labels = {
    catalogue: 'Catalogue',
    saved: 'Saved pieces',
    bag: 'Your bag',
    rooms: 'Explore the showroom',
    help: 'How to explore',
    detail: 'Product details',
  }
  const poster = '/scene' + area + '.webp'
  return (
    <>
      <main className="tour">
        <picture className="poster">
          <source media="(max-aspect-ratio: 3/4)" srcSet={'/scenem' + area + '.webp'} />
          <img src={poster} alt={areas[area][0]} />
        </picture>
        <canvas
          ref={canvas}
          className={'world ' + (visible && !still ? 'ready' : '')}
          aria-label="Virtual showroom. Use WASD to walk, drag to look around."
        />
        <div className="veil" />
        <div className="pins" style={{ display: still ? 'none' : '' }} ref={layer} />
        <header>
          <button className="logo" aria-label="Return to entrance" onClick={() => go(0)}>
            <img src="/jaquar.svg" alt="Jaquar" />
          </button>
          <nav>
            <button aria-pressed="true" onClick={() => open('rooms')}>
              <Box />
              Showroom
            </button>
            <button onClick={() => open('catalogue')}>
              <LayoutGrid />
              Catalogue
            </button>
          </nav>
          <div className="tools">
            {button(() => open('catalogue', true), 'Search catalogue', <Search />, 'tool searchIcon')}
            {button(
              () => open('saved'),
              'Saved products',
              <>
                <Heart />
                {saved.length > 0 && <b>{saved.length}</b>}
              </>,
              'tool',
            )}
            {button(
              () => open('bag'),
              'Shopping bag',
              <>
                <ShoppingBag />
                {total > 0 && <b>{total}</b>}
              </>,
              'tool',
            )}
          </div>
        </header>
        <footer>
          {display ? (
            <section className="caption display" aria-live="polite">
              <div className="modelType">
                {display.match === 2 ? 'Jaquar model' : display.match ? 'Simulated finish' : '3D estimate'} ·
                Display scale
              </div>
              <h1>{title(display)}</h1>
              <div className="identity">
                {display.sku} · {display.finish}
              </div>
              <div className="directions">
                <button className="rooms" onClick={() => pick(display)}>
                  Details <ArrowRight />
                </button>
                {button(() => walk.current.focus(), 'Centre product', <Move3d />)}
                {button(() => go(0), 'Restore original display', <X />)}
              </div>
            </section>
          ) : (
            <section className="caption" aria-live="polite">
              <div className="steps">
                <span>{num(area + 1)}</span>
                <div>
                  {areas.map((v, i) => (
                    <i key={i} className={i === area ? 'here' : ''} />
                  ))}
                </div>
                <span>{num(areas.length)}</span>
              </div>
              <h1>{areas[area][0]}</h1>
              <div className="directions">
                {button(() => go(area - 1), 'Previous display', <ChevronLeft />)}
                {button(() => go(area + 1), 'Next display', <ChevronRight />)}
                <button className="rooms" onClick={() => open('rooms')}>
                  <Layers /> All displays
                </button>
              </div>
            </section>
          )}
          {still ? (
            <button className="hint" onClick={() => open('catalogue')}>
              <LayoutGrid />
              Browse products
            </button>
          ) : (
            <button className="hint" onClick={() => open('help')}>
              {visible ? (
                <>
                  <Mouse />
                  Drag to look <i /> Click to walk
                </>
              ) : (
                <>
                  <i className="pulse" /> Loading 3D showroom
                </>
              )}
            </button>
          )}
          <div className="utility">
            {!still && <Stick walk={walk} />}
            {button(() => open('help'), 'Controls', <CircleHelp />)}
            {document.fullscreenEnabled &&
              button(
                () =>
                  document.fullscreenElement
                    ? document.exitFullscreen()
                    : document.documentElement
                        .requestFullscreen()
                        .catch(() => notify('Fullscreen unavailable')),
                'Toggle fullscreen',
                full ? <Minimize /> : <Maximize />,
                'circle fs',
              )}
          </div>
        </footer>
      </main>
      <dialog
        ref={dialog}
        aria-label={labels[modal] || 'Showroom'}
        className={'drawer ' + modal}
        onCancel={(e) => {
          e.preventDefault()
          hide()
        }}
        onClick={(e) => {
          if (e.target === dialog.current && e.clientX < dialog.current.getBoundingClientRect().left) {
            pick(null)
            setPanel('')
          }
        }}
      >
        <div className="drawerHead">
          {current && panel ? button(hide, 'Back', <ArrowLeft />) : null}
          <h2>{labels[modal]}</h2>
          {button(
            () => {
              pick(null)
              setPanel('')
            },
            'Close',
            <X />,
          )}
        </div>
        {current ? (
          <Detail
            key={current.id}
            p={current}
            stage={visible && !still ? stage : undefined}
            variants={products.filter((p) => p.family === current.family)}
            pick={pick}
            like={like}
            saved={saved.includes(current.id)}
            add={add}
            inBag={!!bag[current.id]}
            showBag={() => open('bag')}
            share={() => copy(location.href)}
          />
        ) : (
          <>
            {(panel === 'saved' || panel === 'catalogue') && (
              <div className="index">
                {panel === 'catalogue' && (
                  <>
                    <div className="search">
                      <Search />
                      <input
                        ref={search}
                        placeholder="Search by product, range or code"
                        aria-label="Search"
                        value={query}
                        onChange={(e) => {
                          setQuery(e.target.value)
                          setLimit(24)
                        }}
                      />
                      {query && button(() => setQuery(''), 'Clear search', <X />)}
                    </div>
                    <div className="filters">
                      <label>
                        <SlidersHorizontal />
                        <select
                          aria-label="Filter by category"
                          value={cat}
                          onChange={(e) => {
                            setCat(e.target.value)
                            setLimit(24)
                          }}
                        >
                          {categories.map((c) => (
                            <option key={c} value={c}>
                              {c === 'All' ? 'All categories' : c}
                            </option>
                          ))}
                        </select>
                        <ChevronDown />
                      </label>
                      <label>
                        <input type="checkbox" checked={cad} onChange={(e) => setCad(e.target.checked)} />
                        Jaquar 3D
                      </label>
                      <span>{results.length.toLocaleString('en-IN')} products</span>
                    </div>
                  </>
                )}
                <div className="grid">
                  {cards.slice(0, limit).map((p) => (
                    <article key={p.id}>
                      <button className="card" onClick={() => pick(p)}>
                        <div className="visual">
                          <Photo p={p} />
                          {!!p.match && <Box />}
                          {p.variants > 1 && <span className="count">{p.variants} finishes</span>}
                        </div>
                        <div className="itemname">{p.variants > 1 ? title(p) : p.name}</div>
                        <small>{p.sku}</small>
                      </button>
                      {button(
                        () => like(p),
                        saved.includes(p.id) ? 'Unsave' : 'Save',
                        <Heart fill={saved.includes(p.id) ? 'currentColor' : 'none'} />,
                        'fave',
                      )}
                    </article>
                  ))}
                </div>
                {!results.length && (
                  <div className="empty">
                    {panel === 'saved' ? <Heart /> : <Search />}
                    <h3>
                      {openError
                        ? 'Catalogue unavailable'
                        : !products.length
                          ? 'Loading products…'
                          : panel === 'saved'
                            ? 'Save your favourites'
                            : 'No matching products'}
                    </h3>
                    <p>
                      {panel === 'saved'
                        ? 'Use the heart on any product to keep it here.'
                        : 'Try a different product code or clear your filters.'}
                    </p>
                    <button
                      className="primary"
                      onClick={() => (openError ? location.reload() : open('catalogue'))}
                    >
                      {openError ? 'Reload' : 'Browse all products'}
                    </button>
                  </div>
                )}
                {cards.length > limit && (
                  <button className="more" onClick={() => setLimit((n) => n + 36)}>
                    Show more <ChevronDown />
                  </button>
                )}
              </div>
            )}
            {panel === 'rooms' && (
              <div className="roomgrid">
                {areas.map(([name], index) => (
                  <button key={name} onClick={() => go(index)} aria-pressed={area === index}>
                    <img src={'/scene' + index + '.webp'} alt="" />
                    <span>
                      {num(index + 1)} / {name}
                    </span>
                    {index === area ? <Check /> : <ArrowRight />}
                  </button>
                ))}
              </div>
            )}
            {panel === 'bag' &&
              (bagItems.length ? (
                <div className="bagBody">
                  <p>
                    Save this list for a dealer quotation. Your dealer can confirm pricing and availability.
                  </p>
                  {bagItems.map((p) => (
                    <div className="bagRow" key={p.id}>
                      <button onClick={() => pick(p)}>
                        <Photo p={p} />
                      </button>
                      <div className="bagItem">
                        <button onClick={() => pick(p)}>{p.name}</button>
                        <small>{p.sku}</small>
                        <div className="qty">
                          {button(() => change(p, -1), 'Decrease quantity', <Minus />)}
                          {bag[p.id]}
                          {button(() => change(p, 1), 'Increase quantity', <Plus />)}
                        </div>
                      </div>
                      {button(() => change(p, -99), 'Remove product', <Trash2 />)}
                    </div>
                  ))}
                  <div className="actions">
                    <button className="primary" onClick={download}>
                      <Download />
                      Download list ({total})
                    </button>
                    {button(() => copy(selection()), 'Copy quotation request', <Copy />)}
                  </div>
                  <a
                    className="external"
                    target="_blank"
                    rel="noreferrer"
                    href="https://www.jaquar.com/en/find-dealers"
                  >
                    Find a Jaquar dealer <ArrowUpRight />
                  </a>
                </div>
              ) : (
                <div className="empty">
                  <ShoppingBag />
                  <h3>Your bag is empty</h3>
                  <p>Add products to create a list for your dealer.</p>
                  <button className="primary" onClick={() => open('catalogue')}>
                    Browse catalogue
                  </button>
                </div>
              ))}
            {panel === 'help' && (
              <div className="helpBody">
                {still ? (
                  <p>This device is showing still views. Use All displays or open the catalogue.</p>
                ) : (
                  <>
                    <h3>
                      <Mouse />
                      Look around
                    </h3>
                    <p>
                      Drag anywhere in the room to turn. Tap a plus marker or a fitting to see product
                      details.
                    </p>
                    <h3>
                      <Move />
                      Walk through the store
                    </h3>
                    <p>
                      Tap the floor to walk there. On a keyboard, use W A S D or the arrow keys. On a phone,
                      drag the round control.
                    </p>
                  </>
                )}
                <h3>
                  <Layers />
                  Jump to a display
                </h3>
                <p>Use the arrows to change views. Tap the Jaquar logo to return to the entrance.</p>
                <button className="primary" onClick={() => open('rooms')}>
                  All displays <ArrowRight />
                </button>
                <p className="source">
                  Virtual showroom concept. Product photos and specifications from Jaquar India. Manufacturer
                  geometry from Jaquar on 3D Warehouse. Finish colours and illustrative models are visual
                  references.
                </p>
              </div>
            )}
          </>
        )}
        {notice && (
          <div className="toast" role="status">
            <Check />
            {notice}
          </div>
        )}
      </dialog>
    </>
  )
}
createRoot(document.getElementById('root')).render(<App />)
