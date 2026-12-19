// A fixed exposure. Most of the dust sits in a narrow band behind the portrait.
const sky = document.querySelector('#sky')
const ctx = sky.getContext('2d')
let seed
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}
function expose() {
  if (document.hidden) return
  const w = sky.clientWidth, h = sky.clientHeight
  const scale = Math.min(2, devicePixelRatio)
  sky.width = Math.round(w * scale)
  sky.height = Math.round(h * scale)
  ctx.scale(scale,scale)
  seed = 3911
  const rtl = document.documentElement.dir === 'rtl'
  for (let i = 0; i < w*h/720; i++) {
    const y = random()*h
    const dust = i % 2
    const spread = random()+random()+random()-1.5
    const x = dust ? w*(.52-.53*y/h+.19*spread) : random()*w
    const intensity = random()**4
    const radius = .28 + intensity*(dust ? .45 : .84)
    ctx.fillStyle = '#f4f1de'
    ctx.globalAlpha = (dust ? .09 : .2) + intensity*(dust ? .33 : .67)
    ctx.beginPath()
    ctx.arc(rtl ? w-x : x,y,radius,0,Math.PI*2)
    ctx.fill()
  }
  for (const [u,v,r] of [[.025,.36,5],[.41,.48,7],[.074,.82,4],[.91,.28,4],[.645,.052,3]]) {
    const x = (rtl ? 1-u : u)*w, y = v*h
    ctx.globalAlpha = 1
    const glow = ctx.createRadialGradient(x,y,0,x,y,r*3)
    glow.addColorStop(0,'#f4f1de')
    glow.addColorStop(.09,'#c5f8ff80')
    glow.addColorStop(.3,'#1ebbd72b')
    glow.addColorStop(1,'#1ebbd700')
    ctx.fillStyle = glow
    ctx.fillRect(x-3*r,y-3*r,6*r,6*r)
    ctx.fillStyle = '#f4f1de'
    ctx.beginPath()
    ctx.moveTo(x,y-r*1.4)
    for (const [dx,dy] of [[.1,-.1],[1,0],[.1,.1],[0,1.4],[-.1,.1],[-1,0],[-.1,-.1]]) {
      ctx.lineTo(x+dx*r,y+dy*r)
    }
    ctx.fill()
  }
}
new ResizeObserver(expose).observe(sky)
new MutationObserver(expose).observe(document.documentElement,{attributes:true,attributeFilter:['dir']})
document.addEventListener('visibilitychange',expose)
