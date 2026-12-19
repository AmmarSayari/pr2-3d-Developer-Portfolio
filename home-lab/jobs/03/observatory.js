const $ = selector => document.querySelector(selector)
const root = document.documentElement
const key = 'amar9dev.portfolio.language.v1'
const words = [...document.querySelectorAll('[data-ar]')].map(node => [node,node.textContent])
function language(lang) {
  const ar = lang === 'ar'
  root.lang = lang
  root.dir = ar ? 'rtl' : 'ltr'
  for (const [node,en] of words) node.textContent = ar ? node.dataset.ar : en
  $('button').setAttribute('aria-label',ar ? 'التبديل إلى الإنجليزية' : 'Switch to Arabic')
  $('nav').setAttribute('aria-label',ar ? 'أقسام الموقع' : 'Portfolio')
}
let start = 'en'
try { if (localStorage.getItem(key)==='ar') start='ar' } catch {}
language(start)
$('button').onclick = () => {
  language(root.lang==='en'?'ar':'en')
  try { localStorage.setItem(key,root.lang) } catch {}
}

import {maps, routes, star} from './atlas.js'
function drawMap(svg,index) {
  const [points,strokes,bright] = maps[index]
  const path = routes(strokes).map(ids => 'M'+ids.map(i=>points[i].join(',')).join('L')).join('')
  const id = 'bloom'+index
  svg.innerHTML = `<defs><radialGradient id="${id}"><stop stop-color="#e5ffff"/><stop offset=".18" stop-color="#74eaff" stop-opacity=".68"/><stop offset="1" stop-color="#1ebbd7" stop-opacity="0"/></radialGradient></defs>
    <path class="thread" d="${path}"/><path class="trace" pathLength="100" d="${path}"/>` +
    points.map(([x,y],i)=>{
      const guide = bright.includes(i)
      const r = guide ? 2.2+i%3*.35 : 1.65
      return `<g transform="translate(${x} ${y})">
        <circle r="${r*5}" fill="url(#${id})"/>
        ${guide ? `<path class="flare" style="--phase:${i*.13}s" d="M0-13 1.2-1.3 10 0 1.2 1.3 0 13 -1.2 1.3 -10 0 -1.2-1.3Z"/>` : ''}
        <circle r="${r}" fill="#fffff4"/></g>`
    }).join('')
}
document.querySelectorAll('nav svg').forEach(drawMap)

const motion = matchMedia('(prefers-reduced-motion: reduce)')
const inactive = () => document.hidden || (root.dataset.chapter && root.dataset.chapter !== 'hero')
const field = $('#field'), ctx = field.getContext('2d')
const planes = [$('#gas'),$('#veil')]
let seed = 113
function rand() {
  seed = Math.imul(seed,1664525)+1013904223 | 0
  return (seed>>>0)/4294967296
}
let w,h,ratio,worker,orientation
let layers=[],beacons=[]
function scatter(depth) {
  const sheet = document.createElement('canvas')
  sheet.width = field.width
  sheet.height = field.height
  const ink = sheet.getContext('2d')
  ink.scale(ratio,ratio)
  const count = Math.max(500000,w*h)/(depth ? 710 : 190)
  const clusters = [[.13,.26],[.38,.19],[.83,.61],[.59,.83],[.075,.65],[.91,.22]]
  for(let i=0;i<count;i++) {
    let x=rand(), y=rand()
    if (i%3===0) {
      const [u,v] = clusters[Math.floor(rand()*clusters.length)]
      const angle = rand()*Math.PI*2, radius = rand()**1.4*.14
      x=u+radius*Math.cos(angle)
      y=v+radius*Math.sin(angle)
    }
    const power=rand()**6
    const tone = i%5===0 ? '#b0d7ff' : i%9===0 ? '#ffd4ad' : '#e7efff'
    const radius = .18+rand()*.28+power*(depth ? .84 : .38)
    ink.globalAlpha = (.13+rand()*.31+power*.54)*(depth?1:.88)
    if(power>.68 && depth) {
      star(ink,x*w,y*h,radius,tone,power>.98 ? 4 : 0)
      continue
    }
    ink.fillStyle = tone
    ink.beginPath()
    ink.arc(x*w,y*h,radius,0,Math.PI*2)
    ink.fill()
  }
  return sheet
}
function develop() {
  worker?.terminate()
  worker = new Worker(new URL('./emission.js',import.meta.url),{type:'module'})
  worker.onmessage = ({data:{n,w,h,pixels}})=>{
    const plane = planes[n]
    plane.width=w
    plane.height=h
    plane.getContext('2d').putImageData(new ImageData(pixels,w,h),0,0)
    plane.classList.add('exposed')
    if(n===1) {
      worker.terminate()
      worker=null
    }
  }
  const factor = Math.min(1.35,Math.sqrt(930000/(w*h)))
  worker.postMessage({w:Math.round(w*factor),h:Math.round(h*factor)})
}
function resize() {
  if(inactive()) return
  const width=field.clientWidth,height=field.clientHeight
  if(w===width && h===height) return
  w=width
  h=height
  ratio=Math.min(devicePixelRatio,1.6,Math.sqrt(2350000/(w*h)))
  field.width=Math.round(w*ratio)
  field.height=Math.round(h*ratio)
  seed=113
  layers=[scatter(0),scatter(1)]
  beacons=Array.from({length:Math.max(14,Math.floor(w*h/23900))},()=>[rand()*w,rand()*h,rand()*6,rand()**2*1.25+.65])
  if(!orientation || Math.abs(Math.log(orientation*h/w))>.32) {
    orientation=w/h
    develop()
  }
  paint()
}
let time=0, last=0, frame
function paint() {
  ctx.setTransform(1,0,0,1,0,0)
  ctx.clearRect(0,0,field.width,field.height)
  for(let i=0;i<2;i++) {
    const dx=time*ratio*(i?4.3:1.8)%field.width
    ctx.drawImage(layers[i],dx,0)
    if(dx) ctx.drawImage(layers[i],dx-field.width,0)
  }
  ctx.setTransform(ratio,0,0,ratio,0,0)
  for(const [u,y,phase,s] of beacons) {
    const x=(u+time*5.6)%(w+30)-15
    const f=Math.sin(phase+time*s*.6)*Math.cos(phase*3+time*.43)
    ctx.globalAlpha=.79+.18*f
    star(ctx,x,y,s*(1+.085*f),phase<1?'#ffd7b1':'#a2daff',s>1.54?5:0)
  }
  ctx.globalAlpha=1
  // A short streak crosses a different strip of sky on each pass.
  const cycle=Math.floor((time+8)/10)
  const t=(time+8)%10
  if(t<1.35) {
    const progress=t/1.35
    const x=w*((cycle*.381966)%1+.24-.45*progress)
    const y=h*(.06+(cycle*.618)% .52+.25*progress)
    const length=Math.min(170,w*.19)
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(-Math.atan2(.25*h,.45*w))
    const tail=ctx.createLinearGradient(0,0,length,0)
    tail.addColorStop(0,'#f4f1de')
    tail.addColorStop(.12,'#90eaff99')
    tail.addColorStop(1,'#1ebbd700')
    ctx.fillStyle=tail
    ctx.globalAlpha=Math.sin(progress*Math.PI)**2
    ctx.beginPath()
    ctx.moveTo(0,-1)
    ctx.lineTo(length,0)
    ctx.lineTo(0,1)
    ctx.fill()
    ctx.restore()
  }
}
function tick(now) {
  if(now-last>=1000/32) {
    if(last) time+=Math.min(.1,(now-last)/1000)
    last=now
    paint()
  }
  frame=requestAnimationFrame(tick)
}
function resume() {
  cancelAnimationFrame(frame)
  root.classList.toggle('asleep',!!inactive())
  last=0
  if(inactive()) {
    if(worker) {
      worker.terminate()
      worker=null
      orientation=0
      w=0
    }
    return
  }
  resize()
  if(!motion.matches) frame=requestAnimationFrame(tick)
}
new ResizeObserver(resize).observe(field)
document.addEventListener('visibilitychange',resume)
new MutationObserver(resume).observe(root,{attributes:true,attributeFilter:['data-chapter']})
motion.addEventListener('change',resume)
resume()
