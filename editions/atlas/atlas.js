import { cloud, randomSequence, drawWorld } from './worlds.js'
import { initSound } from '../sound.js'
import { createScore } from './planetarium.js'

initSound(createScore)

const root=document.documentElement
const key='amar9dev.portfolio.language.v1'
const toggle=document.querySelector('button')
const nav=document.querySelector('nav')
const worlds=[...nav.querySelectorAll('a')]
const labels=[...document.querySelectorAll('[data-ar]')]
for(const label of labels) label.dataset.en=label.textContent
function localize(language){
  const arabic=language==='ar'
  root.lang=arabic?'ar':'en'
  root.dir=arabic?'rtl':'ltr'
  toggle.ariaLabel=arabic?'Switch to English':'التبديل إلى العربية'
  nav.ariaLabel=arabic?'أقسام الموقع':'Portfolio destinations'
  for(const label of labels) label.textContent=label.dataset[root.lang]
}
let initial='en'
try { initial=localStorage.getItem(key) } catch {}
localize(initial)
toggle.onclick=()=>{
  localize(root.lang==='en'?'ar':'en')
  try { localStorage.setItem(key,root.lang) } catch {}
}
function setup(id){
  const canvas=document.getElementById(id)
  const width=canvas.clientWidth,height=canvas.clientHeight
  const ratio=Math.min(1.65,devicePixelRatio,Math.sqrt(4200000/(width*height)))
  canvas.width=Math.round(width*ratio)
  canvas.height=Math.round(height*ratio)
  const ctx=canvas.getContext('2d')
  ctx.scale(canvas.width/width,canvas.height/height)
  return {ctx,width,height}
}
function sky(){
  const {ctx,width:w,height:h}=setup('sky')
  const rng=randomSequence(91)
  const mobile=nav.clientWidth===w
  const fog=document.createElement('canvas')
  const fw=fog.width=Math.ceil(w/2.5),fh=fog.height=Math.ceil(h/2.5)
  const paint=fog.getContext('2d')
  const pixels=paint.createImageData(fw,fh)
  for(let j=0;j<fh;j++) for(let i=0;i<fw;i++){
    const x=i/fw,y=j/fh
    const u=i/125,v=j/125
    const warp=cloud(u,v)
    const distance=y-(mobile ? .87 : 1.24)+x*(mobile ? .54 : 1.12)+.32*(warp-.5)
    const veil=Math.exp(-distance*distance*37)
    const dust=veil>.004 ? cloud(u*2.7+warp*3,v*4+warp*3,7) : 0
    const amount=veil*Math.max(0,dust-.24)**2*(1-.65*Math.exp(-distance*distance*1450))
    const k=(j*fw+i)*4
    pixels.data[k]=amount*66
    pixels.data[k+1]=amount*113
    pixels.data[k+2]=amount*136
    pixels.data[k+3]=255
  }
  paint.putImageData(pixels,0,0)
  ctx.drawImage(fog,0,0,w,h)
  ctx.globalCompositeOperation='lighter'
  for(let i=0;i<w*h/174;i++){
    const x=rng()*w,y=rng()*h
    const grain=pixels.data[4*(Math.floor(y/h*fh)*fw+Math.floor(x/w*fw))+2]
    ctx.globalAlpha=Math.min(1,.11+.52*rng()**2+grain*.022)
    ctx.fillStyle=rng()<.24?'#acd6f4':'#f4f1de'
    ctx.beginPath()
    ctx.arc(x,y,.22+rng()**2*.55,0,Math.PI*2)
    ctx.fill()
  }
  return driftingStars()
}
function driftingStars(){
  const {ctx,width:w,height:h}=setup('stars')
  const rng=randomSequence(612)
  // A disk covering all four corners keeps the field continuous through a full turn.
  const radius=Math.hypot(w,h)/2
  const stars=[]
  const sprite=document.createElement('canvas')
  sprite.width=sprite.height=40
  const brush=sprite.getContext('2d')
  const glow=brush.createRadialGradient(20,20,0,20,20,20)
  glow.addColorStop(0,'#fffbed')
  glow.addColorStop(.13,'#f4f1de')
  glow.addColorStop(.23,'#d7edff43')
  glow.addColorStop(.58,'#b6d6f111')
  glow.addColorStop(1,'#afcbe900')
  brush.fillStyle=glow
  brush.fillRect(0,0,40,40)
  brush.fillStyle='#fffae852'
  brush.fillRect(19.5,1,1,38)
  brush.fillRect(6,19.5,28,1)
  for(let i=0;i<Math.min(5600,Math.PI*radius**2/890);i++){
    const t=rng()*Math.PI*2,r=radius*Math.sqrt(rng())
    stars.push({x:r*Math.cos(t),y:r*Math.sin(t),size:.57+rng()**6*1.85,
      phase:rng()*6.28,rate:.32+rng()*.72,light:.34+.64*rng(),
      color:['#fff2dd','#d1e8ff','#f4f1de','#f4f1de','#ffdbb1'][i%5],near:i%4===0})
  }
  return seconds=>{
    ctx.clearRect(0,0,w,h)
    ctx.fillStyle='#f4f1de'
    const t=seconds*.0047,c1=Math.cos(t),s1=Math.sin(t),c2=Math.cos(t*1.86),s2=Math.sin(t*1.86)
    for(const star of stars){
      const c=star.near?c2:c1,s=star.near?s2:s1
      const x=w/2+star.x*c-star.y*s,y=h/2+star.x*s+star.y*c
      if(x< -12||y< -12||x>w+12||y>h+12)continue
      const pulse=.89+.11*Math.sin(star.phase+seconds*star.rate)
      ctx.globalAlpha=star.light*pulse
      const d=star.size
      if(d>1.46){
        const r=d*((star.near?2.9:2.15)+star.light*.74)
        ctx.drawImage(sprite,x-r,y-r,2*r,2*r)
      }else {
        ctx.fillStyle=star.color
        ctx.fillRect(x-d/2,y-d/2,d,d)
      }
    }
  }
}
function dust(){
  const canvas=document.getElementById('wisp')
  const w=canvas.width=440,h=canvas.height=132
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(w,h)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const u=i/w,v=j/h,warp=cloud(5*u,3*v)
    const distance=v-.5+(warp-.48)*.52+.08*Math.sin(9*u)
    const density=cloud(7*u+warp*4,10*v+warp*4)
    const k=4*(j*w+i)
    image.data[k]=146+88*u
    image.data[k+1]=197
    image.data[k+2]=226-80*u
    image.data[k+3]=Math.sin(Math.PI*u)**2*Math.exp(-(distance**2)*48)*Math.max(0,density-.31)**2*430
  }
  ctx.putImageData(image,0,0)
  return seconds=>{
    canvas.style.transform='rotate(-19deg) translate('+14*Math.sin(seconds*.15)+'%,'+9*Math.sin(seconds*.24)+'%)'
    canvas.style.opacity=.76+.21*Math.cos(seconds*.37)
  }
}
function orbits(){
  const {ctx,width,height}=setup('paths')
  const w=nav.clientWidth,h=nav.clientHeight
  const mobile=w===document.querySelector('main').clientWidth
  ctx.translate(width/2,height/2-.01*h)
  const slope=.4,flatten=.54
  const tau=Math.PI*2
  const gradient=ctx.createLinearGradient(-w*.6,0,w*.6,0)
  gradient.addColorStop(0,'#8abfff00')
  gradient.addColorStop(.23,'#93dce64f')
  gradient.addColorStop(.68,'#e1f4ed77')
  gradient.addColorStop(1,'#8abfff22')
  const paths=worlds.map((link,index)=>{
    // Each link's CSS translation places its center at the layout offset.
    const x=link.offsetLeft/w-.5
    const y=link.offsetTop/h-.49
    const r=Math.hypot(x,(y+slope*x)/flatten)
    function point(t,scale=1){
      const a=r*scale*Math.cos(t)
      return [w*a,h*(flatten*r*scale*Math.sin(t)-slope*a)]
    }
    function path(scale=1){
      ctx.beginPath()
      for(let n=0;n<=540;n++)ctx.lineTo(...point(n*tau/540,scale))
      ctx.closePath()
    }
    path()
    ctx.strokeStyle=gradient
    ctx.lineWidth=.95
    ctx.stroke()
    if(index===0 || index===2){
      path(1.046)
      ctx.setLineDash([1,6])
      ctx.globalAlpha=.8
      ctx.stroke()
      ctx.globalAlpha=1
      ctx.setLineDash([])
    }
    const [px,py]=point([4.52,2.99,1.29,5.21][index])
    ctx.fillStyle=index%2?'#ffbc87':'#c0dfff'
    ctx.beginPath()
    ctx.arc(px,py,2.6,0,tau)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(px,py,6,0,tau)
    ctx.stroke()
    const start=Math.atan2((y+slope*x)/flatten,x)
    const amplitude=Math.min(mobile ? .017 : .03,21/w)/r
    return elapsed=>{
      const [dx,dy]=point(start+amplitude*Math.sin(elapsed*(.16+.033*index)))
      link.style.translate=(dx-w*x)+'px '+(dy-h*y)+'px'
    }
  })
  const glow=ctx.createRadialGradient(0,0,0,0,0,Math.min(w,h)*.33)
  glow.addColorStop(0,'#ffcc8c72')
  glow.addColorStop(.18,'#fe914b25')
  glow.addColorStop(1,'#fb815000')
  ctx.fillStyle=glow
  ctx.fillRect(-w/2,-h/2,w,h)
  if(!mobile){
    ctx.globalCompositeOperation='destination-in'
    const fade=ctx.createLinearGradient(-.54*w,0,-.29*w,0)
    fade.addColorStop(0,'transparent')
    fade.addColorStop(1,'white')
    ctx.fillStyle=fade
    ctx.fillRect(-width,-height,width*2,height*2)
  }
  return paths
}
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const compass=document.querySelector('.compass')
const positions=worlds.map(()=>0)
let resizeTimer,lastSize='',frame,previous=null,seconds=0
let drawSky,drawDust,paths,surfaces
function paint(dt){
  seconds+=dt
  drawSky(seconds)
  drawDust(seconds)
  worlds.forEach((link,i)=>{
    if(!link.matches(':focus,:hover,:active'))positions[i]+=dt
    paths[i](positions[i])
    surfaces[i](seconds)
  })
}
function render(){
  if(away())return
  const size=[nav.clientWidth,nav.clientHeight,devicePixelRatio].join()
  if(lastSize===size)return
  drawSky=sky()
  drawDust=dust()
  paths=orbits()
  surfaces=worlds.map(drawWorld)
  lastSize=size
  paint(0)
}
function away(){
  return document.hidden || (root.dataset.chapter && root.dataset.chapter!=='hero')
}
function animate(now){
  if(away()||motion.matches)return
  if(previous===null)previous=now
  const dt=now-previous
  if(dt>=32){
    previous=now
    paint(Math.min(.1,dt/1000))
  }
  frame=requestAnimationFrame(animate)
}
function resume(){
  cancelAnimationFrame(frame)
  root.toggleAttribute('data-paused',!!away())
  previous=null
  if(away())return
  render()
  if(!motion.matches)frame=requestAnimationFrame(animate)
}
document.addEventListener('visibilitychange',resume)
new MutationObserver(resume).observe(root,{attributes:true,attributeFilter:['data-chapter']})
window.addEventListener('resize',()=>{
  clearTimeout(resizeTimer)
  resizeTimer=setTimeout(render,130)
})
motion.onchange=resume
document.addEventListener('pointermove',event=>{
  if(motion.matches||event.pointerType!=='mouse')return
  const angle=33+(event.clientX/innerWidth-.5)*90+(event.clientY/innerHeight-.5)*40
  compass.style.setProperty('--angle',angle+'deg')
})
resume()
