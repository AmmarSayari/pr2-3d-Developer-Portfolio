// Static sky and a grazing view over a planet's night side.
const sky = document.getElementById('orbit')
const brush = sky.getContext('2d', { alpha: false })
let seed = 13
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}
const field = Float32Array.from({length:65536}, random)
function noise(x,y) {
  const i = Math.floor(x), j = Math.floor(y)
  const k = (i + 256*j) & 65535
  let a = x-i, b = y-j
  a *= a*(3-2*a)
  b *= b*(3-2*b)
  return (1-b)*(field[k]*(1-a)+field[(k+1)&65535]*a)
       + b*(field[(k+256)&65535]*(1-a)+field[(k+257)&65535]*a)
}
function clouds(x,y) {
  let value = 0
  for (let weight=.52; weight>.02; weight*=.53) {
    value += weight * noise(x,y)
    const u = 1.72*x - 1.15*y
    y = 1.15*x + 1.72*y
    x = u
  }
  return value
}

function paint() {
  if (document.hidden) return
  const ratio = Math.min(devicePixelRatio, 1.65, 2100 / innerWidth)
  const w = sky.width = Math.round(innerWidth*ratio)
  const h = sky.height = Math.round(innerHeight*ratio)
  const narrow = w < h
  const image = brush.createImageData(w,h)
  const pixels = image.data
  const rim = x => h * (narrow ? .69 + .19*(x-.31)**2 : .47 + .94*(x-.38)**2)
  seed = 19
  for (let x=0; x<w; x++) {
    const u = x/w
    const edge = rim(u)
    const sun = Math.exp(-(((u-.074)/.085)**2))
    const light = .44 + .6*sun + .23*u
    for (let y=0; y<h; y++) {
      const d = (y-edge)/h
      const i = (y*w+x)*4
      let r=0,g=0,b=0
      if (d < 0) {
        const lane = y/h - .31 + .47*u
        const density = Math.exp(-12*lane*lane)
        const dust = density>.015 ? clouds(x/h*4, y/h*5) : 0
        const nebula = density * Math.max(0,dust-.31)**2 * 86
        r=nebula*.48
        g=nebula
        b=nebula*1.55
      } else if (d<.43) {
        const latitude = Math.sqrt(d)*48
        const vapor = clouds(x/h*19 + 2*noise(u*20,latitude*.28),latitude)
        const texture = Math.max(0,vapor-.38)**2 * 540 + random()*6
        const surface = light*(texture+12)*Math.exp(-d*10)
        r=surface*.56
        g=surface*.92
        b=surface*1.25
      }
      const atmosphere = light * (Math.exp(-Math.abs(d)*15)*43 + Math.exp(-Math.abs(d)*94)*139)
      const line = Math.exp(-Math.abs(d)*530)*222
      const dawn = sun * Math.exp(-Math.abs(d)*54)*140
      pixels[i] = r + atmosphere*.23 + line*.84 + dawn
      pixels[i+1] = g + atmosphere*.84 + line + dawn
      pixels[i+2] = b + atmosphere*1.22 + line + dawn
      pixels[i+3] = 255
    }
  }
  brush.putImageData(image,0,0)
  for (let i=0;i<w*h/(ratio*ratio*420);i++) {
    const x=random()*w,y=random()*h
    if (y>rim(x/w)-2) continue
    const power=random()**5
    const radius=(.27+power*.92)*ratio
    brush.fillStyle = 'rgba(244,241,222,'+(.22+.75*random())+')'
    brush.beginPath()
    brush.arc(x,y,radius,0,2*Math.PI)
    brush.fill()
    if (power>.94) {
      const halo=brush.createRadialGradient(x,y,0,x,y,9*ratio)
      halo.addColorStop(0,'#fffcebcc')
      halo.addColorStop(.22,'#a4dfff47')
      halo.addColorStop(1,'#69baff00')
      brush.fillStyle=halo
      brush.fillRect(x-10*ratio,y-10*ratio,20*ratio,20*ratio)
      brush.fillRect(x-.35*ratio,y-7*ratio,.7*ratio,14*ratio)
      brush.fillRect(x-6*ratio,y-.35*ratio,12*ratio,.7*ratio)
    }
  }
}
let pending
function schedule() {
  clearTimeout(pending)
  pending=setTimeout(paint,160)
}
addEventListener('resize',schedule)
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !sky.width) paint()
})
if (document.hidden) sky.width=0
else paint()
