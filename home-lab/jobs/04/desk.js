const root = document.documentElement
const language = document.querySelector('header > button')
const key = 'amar9dev.portfolio.language.v1'
const translations = [...document.querySelectorAll('[data-ar]')]
for (const node of translations) node.dataset.en = node.innerHTML

function setLanguage(lang) {
  const arabic = lang === 'ar'
  root.lang = lang
  root.dir = arabic ? 'rtl' : 'ltr'
  language.setAttribute('aria-label', arabic ? 'التبديل إلى الإنجليزية' : 'Switch to Arabic')
  document.querySelector('main nav').setAttribute('aria-label', arabic ? 'وجهات معرض الأعمال' : 'Portfolio')
  for (const node of translations) node.innerHTML = node.dataset[lang]
  document.title = '04 Signal Desk — ' + document.querySelector('h1').textContent
}
let initial = 'en'
try { if (localStorage.getItem(key) === 'ar') initial = 'ar' } catch {}
setLanguage(initial)
language.onclick = () => {
  setLanguage(root.lang === 'ar' ? 'en' : 'ar')
  try { localStorage.setItem(key, root.lang) } catch {}
}

const [gain, tuning] = document.querySelectorAll('input')
const canvas = document.querySelector('.scope canvas')
const ctx = canvas.getContext('2d')
const meter = document.querySelector('.meter')
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const numbers = document.querySelector('.numbers')
for (let i = 88; i <= 108; i += 2) {
  const number = document.createElement('span')
  number.textContent = i
  numbers.append(number)
}

let phase = 0
let frequency = Number(tuning.value)
let pointer = .5
let width, height
function draw() {
  if (!width || document.hidden) return
  const level = Number(gain.value)
  const pitch = (frequency - 88) / 20
  const mid = height / 2
  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = '#70e8ff66'
  ctx.fillRect(0, mid, width, 1)
  ctx.fillRect(width / 2, 0, 1, height)
  for (let i = 1; i < 100; i++) {
    let size = i % 10 ? 2 : 5
    ctx.fillRect(i * width / 100, mid - size, 1, size * 2)
  }
  // Adjacent traces vary in phase and amplitude like persistence on a CRT.
  ctx.globalCompositeOperation = 'lighter'
  const steps = Math.ceil(width / 1.35)
  for (let trace = 22; trace >= 0; trace--) {
    const offset = trace / 22
    ctx.beginPath()
    for (let i = 0; i <= steps; i++) {
      const x = i / steps
      const d = x - pointer
      const envelope = Math.exp(-17 * d * d)
      const beat = .84 + .16 * Math.cos(phase * 1.7 + d * 15)
      const amplitude = (.035 + .93 * envelope * beat) * (.23 + level * .077)
      const angle = x * (17 + pitch * 36) + phase + offset * (2.8 + 3 * Math.sin(x * 8 + phase * .32))
      const signal = .82 * Math.sin(angle) + .18 * Math.sin(angle * 2.05 + phase)
      ctx.lineTo(x * width, mid + mid * amplitude * signal * (1 - .44 * offset))
    }
    ctx.strokeStyle = trace ? 'rgba(30,187,215,.19)' : '#acf6ff'
    ctx.lineWidth = trace ? 1 : 2
    if (!trace) {
      ctx.shadowColor = '#1ebbd7'
      ctx.shadowBlur = 9
    }
    ctx.stroke()
    ctx.shadowBlur = 0
  }
  ctx.globalCompositeOperation = 'source-over'
  meter.style.clipPath = 'inset(0 ' + (84 - 7 * level + 6 * Math.sin(phase * 4)) + '% 0 0)'
}
new ResizeObserver(() => {
  width = canvas.clientWidth
  height = canvas.clientHeight
  const ratio = Math.min(devicePixelRatio, 1.6)
  canvas.width = width * ratio
  canvas.height = height * ratio
  ctx.scale(ratio, ratio)
  draw()
}).observe(canvas)

const previews = new Map()
const stations = [90.4, 95.2, 101.6, 106.8]
document.querySelectorAll('main nav a').forEach((link, index) => {
  function preview(source, active) {
    previews.delete(source)
    if (active) previews.set(source, stations[index])
    update()
  }
  link.onpointerenter = event => {
    if (event.pointerType !== 'touch') preview('hover', true)
  }
  link.onpointerleave = () => preview('hover', false)
  link.onfocus = () => preview('focus', true)
  link.onblur = () => preview('focus', false)
})

function update() {
  frequency = [...previews.values()].at(-1) ?? Number(tuning.value)
  for (const control of [gain, tuning]) {
    const value = control === tuning ? frequency : control.value
    const ratio = (value - control.min) / (control.max - control.min)
    control.parentElement.style.setProperty('--angle', (ratio * 270 - 135) + 'deg')
  }
  tuning.setAttribute('aria-valuetext', Number(tuning.value).toFixed(1) + ' MHz')
  document.querySelector('em').textContent = frequency.toFixed(1)
  document.querySelector('.needle').style.left = (frequency - 88) * 5 + '%'
  draw()
}
gain.oninput = tuning.oninput = () => {
  previews.clear()
  update()
}
update()
canvas.onpointermove = event => {
  pointer = .25 + .5 * event.offsetX / width
  draw()
}
canvas.onpointerleave = () => { pointer = .5; draw() }

let timer
function run() {
  clearInterval(timer)
  if (document.hidden) return
  draw()
  if (!reduce.matches) timer = setInterval(() => {
    phase += .055
    draw()
  }, 50)
}
document.addEventListener('visibilitychange', run)
reduce.addEventListener('change', run)
run()
