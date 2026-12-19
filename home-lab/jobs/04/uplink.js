import { landscape } from './terminator.js'
import { satellite } from './relay.js'

const root=document.documentElement
const language=document.querySelector('header > button')
const key='amar9dev.portfolio.language.v1'
const copy=document.querySelectorAll('[data-ar]')
for(const el of copy)el.dataset.en=el.innerHTML
function translate(lang){
  const ar=lang==='ar'
  root.lang=lang
  root.dir=ar?'rtl':'ltr'
  for(const el of copy)el.innerHTML=el.dataset[lang]
  language.setAttribute('aria-label',ar?'التبديل إلى الإنجليزية':'Switch to Arabic')
  document.querySelector('nav').setAttribute('aria-label',ar?'أقسام الموقع':'Portfolio')
  document.title='04 · '+(ar?'عمار الصيعري':'Ammar Al-sayari')+' | '+(ar?'من جدة إلى المدار':'Jeddah to Orbit')
}
try {translate(localStorage.getItem(key)==='ar'?'ar':'en')}catch{translate('en')}
language.onclick=()=>{
  translate(root.lang==='ar'?'en':'ar')
  try{localStorage.setItem(key,root.lang)}catch{}
  measure()
  render()
}

const view=document.querySelector('main')
const craft=document.getElementById('sat')
const wires=document.getElementById('links')
const stars=document.getElementById('stars')
const ctx=stars.getContext('2d')
const mobile=matchMedia('(max-aspect-ratio:11/10),(max-width:690px)')
const still=matchMedia('(prefers-reduced-motion: reduce)')
const shuttle=satellite(craft.querySelector('canvas'))
const dots=Array.from({length:180},()=>[Math.random(),Math.random()*.63,Math.random()**3,Math.random()*9])
const inactive=()=>document.hidden || (root.dataset.chapter && root.dataset.chapter!=='hero')
const links=[...document.querySelectorAll('nav a')].map((a,i)=>{
  function path(cls){
    const line=document.createElementNS('http://www.w3.org/2000/svg','path')
    line.setAttribute('pathLength','100')
    line.setAttribute('class',cls)
    wires.append(line)
    return line
  }
  const line=path(''),pulse=path('pulse')
  const mark=()=>line.classList.toggle('selected',a.matches(':hover,:focus-visible'))
  for(const event of ['pointerenter','pointerleave','focus','blur'])a.addEventListener(event,mark)
  return {a,line,pulse,i}
})
let w,h,baseX,baseY,size,elapsed=0,last=0,frame,resizeTimer
function measure(){
  w=view.clientWidth
  h=view.clientHeight
  size=craft.clientWidth
  baseX=craft.offsetLeft
  baseY=craft.offsetTop
  for(const item of links){
    const bounds=item.a.querySelector('i').getBoundingClientRect()
    item.x=bounds.x+bounds.width/2+scrollX
    item.y=bounds.y+bounds.height/2+scrollY
  }
}
function render(){
  if(inactive()||!w)return
  const t=elapsed
  const [px,py]=shuttle(t)
  const dx=w*(mobile.matches?.082:.061)*Math.sin(t*.21-.6)
  const dy=h*.021*Math.sin(t*.39)
  craft.style.transform='translate(-50%,-50%) translate('+dx+'px,'+dy+'px)'
  const x=baseX+dx+(px-.5)*size,y=baseY+dy+(py-.5)*size/1.75
  for(const link of links){
    const {line,pulse,i}=link
    let path='M'+x+' '+y+' L'+link.x+' '+link.y
    if(mobile.matches && i>=2){
      const edge=(i===2?-.075:1.075)*w
      path='M'+x+' '+y+' C'+edge+' '+(.46*h)+' '+edge+' '+(.68*h)+' '+link.x+' '+link.y
    }
    line.setAttribute('d',path)
    pulse.setAttribute('d',path)
    pulse.style.strokeDashoffset=-(t*31+i*22)%100
  }
  ctx.clearRect(0,0,w,h)
  for(let n=0;n<Math.min(dots.length,45+w*.096);n++){
    const [u,v,r,s]=dots[n]
    const x=(u+t*(.0014+.004*r))%1*w
    const y=(v+.008*Math.sin(t*.09+s))*h
    ctx.fillStyle=s<3?'#afd8ff':s<5?'#ffdfb8':'#f4f1de'
    ctx.globalAlpha=(.39+.42*r+.09*Math.sin(t*(.5+r)+s))*Math.min(1,Math.min(x,w-x)/24)
    ctx.beginPath()
    ctx.arc(x,y,r*.68+.43,0,Math.PI*2)
    ctx.fill()
    if(r>.81){
      const halo=ctx.createRadialGradient(x,y,0,x,y,5.5*r)
      halo.addColorStop(0,'#c2dfff74')
      halo.addColorStop(.28,'#a7ceff26')
      halo.addColorStop(1,'#83b3ff00')
      ctx.fillStyle=halo
      ctx.fillRect(x-9,y-9,18,18)
    }
  }
}
function tick(now){
  if(now-last>=1000/30-1){
    elapsed+=Math.min(.07,(now-last)/1000)
    last=now
    render()
  }
  frame=requestAnimationFrame(tick)
}
function resize(){
  if(inactive())return
  measure()
  stars.width=w
  stars.height=h
  landscape(w,h,mobile.matches)
  render()
}
function play(){
  cancelAnimationFrame(frame)
  view.classList.toggle('paused',!!inactive())
  if(inactive())return
  if(stars.width!==view.clientWidth||stars.height!==view.clientHeight)resize()
  else render()
  last=performance.now()
  if(!still.matches)frame=requestAnimationFrame(tick)
}
addEventListener('resize',()=>{
  clearTimeout(resizeTimer)
  resizeTimer=setTimeout(resize,150)
})
document.fonts.ready.then(()=>{if(!inactive()){measure();render()}})
new MutationObserver(play).observe(root,{attributes:true,attributeFilter:['data-chapter']})
still.addEventListener('change',play)
document.addEventListener('visibilitychange',play)
play()
