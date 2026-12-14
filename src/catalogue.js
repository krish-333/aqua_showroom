const base = 'https://www.jaquar.com/en/jaquar-products/'
export const options = {
  IBM: ['Ice blue matt', '#cbdce1'],
  BEM: ['Beige matt', '#c6b1a1'],
  GRM: ['Grey matt', '#908d89'],
  SLV: ['Silver', '#bdbebe'],
  BLK: ['Black', '#282827'],
  BBC: ['Black chrome / black matt', '#302e2a'],
  GMG: ['Gold bright / gold matt', '#c39956'],
  BGE: ['Beige', '#bba99a'],
  DGM: ['Dark grey mesh', '#524d48'],
  GBL: ['Galaxy black', '#222126'],
  GMS: ['Grey mesh', '#8b8882'],
  GRY: ['Grey', '#797978'],
  CHR: ['Chrome', '#bdc3c7'],
  BCH: ['Black chrome', '#4a4844'],
  BLM: ['Black matt', '#242426'],
  WHT: ['White', '#f8f7f3'],
  WHM: ['White matt', '#eeeae4'],
  GMP: ['Gold matt', '#d2a458'],
  GBP: ['Gold bright', '#e7be65'],
  BGP: ['Blush gold', '#e7af83'],
  BGM: ['Blush gold matt', '#cd906e'],
  GRF: ['Graphite', '#63605c'],
  ACR: ['Antique copper', '#975a40'],
  ABR: ['Antique bronze', '#9b774c'],
  STL: ['Steel', '#b0b1b3'],
  SSF: ['Stainless steel', '#b7b8b9'],
  GLD: ['Gold', '#d9ae60'],
  BBR: ['Bronze', '#8e6e4f'],
}
export const normalize = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
export function product([id, sku, name, desc, category, path, image, model, match, family, price]) {
  let code = sku.split('-')[1]
  let [finish, hue] = options[code] || [name.split(' - ')[1] || 'Standard', '#c2b9b0']
  if (name.includes(' | Body:')) finish = name.split(' - ').at(-1)
  let series = path
    .split('/')[1]
    .replace(
      /(sanitaryware-|jaquar-|bathroom-accessories-)|-(faucets?|sanitaryware|range|bathroom-fittings).*/g,
      '',
    )
    .replaceAll('-', ' ')
  return {
    id,
    sku,
    name,
    desc,
    category,
    url: base + path,
    image,
    model,
    match,
    family,
    series,
    price,
    finish,
    hue,
    code,
    key: normalize([sku, name, desc, category, series, finish].join(' ')),
  }
}
const shots = fetch('/photos.json')
  .then((r) => r.json())
  .catch(() => ({}))
let cache = {}
export const list = Promise.all([fetch('/products.json').then((r) => r.json()), shots]).then(
  ([rows, images]) => {
    cache = images
    return rows.map(product)
  },
)
export const photo = (p, full = false) => {
  const key = p.id + '-' + Number(full)
  return cache[key]
    ? '/pictures/' + key + '.' + cache[key]
    : '/api/photo?id=' + p.id + (full ? '&full=1' : '')
}
export const direct = (p) => 'https://www.jaquar.com/images/thumbs/' + p.image
