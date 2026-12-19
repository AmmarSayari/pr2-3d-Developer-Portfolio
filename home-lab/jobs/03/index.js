const key = 'amar9dev.portfolio.language.v1'
const root = document.documentElement
const title = document.querySelector('h1')
const toggle = document.querySelector('button')
const nav = document.querySelector('nav')
const portrait = document.querySelector('img')
const canvas = document.querySelector('.plate canvas')
const caption = document.querySelector('figcaption strong')
const number = document.querySelector('figcaption span')
const copy = [...document.querySelectorAll('[data-ar]')].map(node => ({
  node, en: node === portrait ? node.alt : node.textContent
}))
const plates = [
  [portrait.src, 'عمار الصيعري', 'Ammar Al-sayari'],
  ['/src/assets/kaubul.jpg', 'King Abdulaziz University', 'جامعة الملك عبدالعزيز'],
  ['/assets/experience/iei/expo/images/iei-expo-01.jpg', 'International Schools Expo', 'معرض المدارس الدولية'],
  ['/src/assets/projects/sawlah/honey-board-phone.jpg', 'Sawlah / Honey Board', 'صَوْلة / لوحة الحروف'],
  [portrait.src, 'Ammar Al-sayari', 'عمار الصيعري']
]
let current = 0
function label() {
  number.textContent = 'FIG. 0' + current
  caption.textContent = plates[current][root.lang === 'ar' ? 2 : 1]
  caption.lang = current === 0 ? (root.lang === 'ar' ? 'en' : 'ar') : root.lang
}
function fit() {
  const line = title.firstElementChild
  line.style.fontSize = ''
  line.style.transform = ''
  const ratio = title.clientWidth / line.offsetWidth
  if (root.lang === 'ar') {
    if (ratio < 1) line.style.fontSize = (ratio * 99) + '%'
  } else {
    line.style.transform = 'scaleX(' + ratio + ')'
  }
}
function language(lang) {
  const arabic = lang === 'ar'
  root.lang = lang
  root.dir = arabic ? 'rtl' : 'ltr'
  for (const {node, en} of copy) {
    node[node === portrait ? 'alt' : 'textContent'] = arabic ? node.dataset.ar : en
  }
  toggle.setAttribute('aria-label', arabic ? 'التبديل إلى الإنجليزية' : 'Switch to Arabic')
  nav.setAttribute('aria-label', arabic ? 'فهرس الأعمال' : 'Portfolio index')
  label()
  fit()
}
let initial = 'en'
try { if (localStorage.getItem(key) === 'ar') initial = 'ar' } catch {}
language(initial)
toggle.onclick = () => {
  language(root.lang === 'ar' ? 'en' : 'ar')
  try { localStorage.setItem(key, root.lang) } catch {}
}
window.addEventListener('resize', fit)
document.fonts.addEventListener('loadingdone', fit)

// Sample the photograph through a diagonal screen. Retain some continuous
// tone so glasses, fabric and fine lettering survive at phone sizes.
const size = 960
canvas.width = canvas.height = size
const ctx = canvas.getContext('2d')
function print(image, id) {
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = size
  const ink = sheet.getContext('2d', {willReadFrequently: true})
  const face = id === 0 || id === 4
  const ratio = image.naturalWidth / image.naturalHeight
  const h = face ? size * (id ? 1.44 : 1) : Math.max(size, size / ratio)
  const w = h * ratio
  ink.drawImage(image, (size-w)/2, face ? -h*.014 : (size-h)/2, w, h)
  const pixels = ink.getImageData(0, 0, size, size)
  const data = pixels.data
  const pitch = id === 3 ? 6 : 10
  const wave = Float32Array.from({length: size * 2}, (_, n) =>
    Math.cos(n * Math.SQRT2 * Math.PI / pitch))
  for (let y = 0, i = 0; y < size; y++) {
    for (let x = 0; x < size; x++, i += 4) {
      if (!data[i+3]) continue
      const lum = (data[i]*.3 + data[i+1]*.59 + data[i+2]*.11)/255
      const tone = Math.min(1, Math.max(0, (lum-.12)*1.18))
      const threshold = .5 + .245*(wave[x+y]+wave[x-y+size])
      const light = .36*tone + .64*Math.min(1,Math.max(0,(tone-threshold)*10+.5))
      const tint = light*(1-light)
      data[i] = 2 + 242*light - 128*tint
      data[i+1] = 9 + 232*light + 48*tint
      data[i+2] = 15 + 207*light + 115*tint
    }
  }
  ink.putImageData(pixels,0,0)
  if (!face) {
    ink.globalCompositeOperation = 'destination-in'
    ink.beginPath()
    ink.arc(480,480,416,0,2*Math.PI)
    ink.fill()
  }
  return sheet
}

const cache = new Map()
let timer
let wanted = 0
async function reveal(id) {
  if (document.hidden) return
  try {
    if (!cache.has(id)) {
      const image = new Image()
      image.src = plates[id][0]
      await image.decode()
      if (wanted !== id || document.hidden) return
      cache.set(id, print(image,id))
    }
    ctx.clearRect(0,0,size,size)
    ctx.drawImage(cache.get(id),0,0)
    portrait.hidden = true
    current = id
    label()
    canvas.classList.remove('changing')
  } catch {
    canvas.classList.remove('changing')
  }
}
function select(id) {
  wanted = id
  clearTimeout(timer)
  canvas.classList.toggle('changing', current !== id)
  timer = setTimeout(() => reveal(id), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 110)
}
const links = [...nav.querySelectorAll('a')]
links.forEach((link,index) => {
  link.addEventListener('pointerenter', e => {
    if (e.pointerType === 'mouse') select(index+1)
  })
  link.addEventListener('focus', () => select(index+1))
})
nav.addEventListener('pointerleave', () => select(links.indexOf(document.activeElement)+1))
nav.addEventListener('focusout', () => select(0))
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) reveal(wanted)
})
reveal(0)
