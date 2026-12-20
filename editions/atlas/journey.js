import { colors, maps, randomSequence, rings, clocks, lightAngles, periods, ocean } from './worlds.js'

import { soundTravel } from '../sound.js'
export const duration=1930
const tau=2*Math.PI
const worlds={
  education:{type:'rust',color:'#ff9960',latitude:.35,radius:.57,seed:61},
  experience:{type:'gold',color:'#ffd496',latitude:.165,radius:.50,seed:87},
  projects:{type:'blue',color:'#73bcff',latitude:.52,radius:.65,seed:106},
  contact:{type:'ice',color:'#78f8dc',latitude:.4,radius:.69,seed:195}
}
const root=document.documentElement
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const clamp=x=>Math.max(0,Math.min(1,x))
function node(parent,tag='div',style={}){
  const el=document.createElement(tag)
  el.setAttribute('aria-hidden','true')
  Object.assign(el.style,{position:'absolute',pointerEvents:'none',inset:'0',width:'100%',height:'100%'},style)
  parent.append(el)
  return el
}
function canvas(parent,w,h,scale=1){
  const el=node(parent,'canvas')
  el.width=Math.round(w*scale)
  el.height=Math.round(h*scale)
  const ctx=el.getContext('2d')
  ctx.scale(el.width/w,el.height/h)
  return ctx
}
function glow(ctx,x,y,r,color){
  const light=ctx.createRadialGradient(x,y,0,x,y,r)
  light.addColorStop(0,'#fff8e9')
  light.addColorStop(.09,color+'aa')
  light.addColorStop(.32,color+'31')
  light.addColorStop(1,color+'00')
  ctx.fillStyle=light
  ctx.fillRect(x-r,y-r,2*r,2*r)
}
function sky(parent,w,h,world,drift){
  const rng=randomSequence(world.seed)
  const layers=[]
  // Two independent strips share a seamless seam. The nearest stars pass more quickly.
  for(const near of [false,true]){
    const span=Math.ceil(Math.max(w,520))
    const depth=near?1.27:1
    const ctx=canvas(parent,span*2,h,Math.min(depth,devicePixelRatio,2100/span))
    Object.assign(ctx.canvas.style,{width:span*2+'px',right:'auto'})
    for(let i=0;i<span*h/(near?1650:348);i++){
      const x=rng()*span,y=rng()*h,p=rng()**6
      ctx.globalAlpha=(.38+.61*rng())*(near?1:.76)
      ctx.fillStyle=i%5?'#f4f1de':'#c2deff'
      const color=i%3?'#f4f1de':world.color
      for(let k=-1;k<=2;k++){
        const px=x+k*span
        if(px< -10||px>2*span+10)continue
        if(near&&p>.57)glow(ctx,px,y,3+p*4,color)
        ctx.fillStyle=color
        ctx.beginPath()
        ctx.arc(px,y,near ? .58+p*.89 : .34+p*.51,0,tau)
        ctx.fill()
      }
    }
    drift(ctx.canvas,'translateX(0)','translateX(-50%)',span/(near?12:4.8)*1000,0,'travel')
    layers.push(ctx.canvas)
  }
  return layers
}
const rates={gold:4.4,rust:2.5,blue:3.1,ice:3.8}
const views=new WeakMap()
function blueSample(map,row,a,f,v){
  const l=row+(a&511),r=row+((a+1)&511)
  return mix(mix(map[l],map[r],f),mix(map[l+512],map[r+512],f),v)
}
function seaLight(x,y,z){
  return .105+1.02*clamp(-.84*x-.4*y-.385*z)**.68
}
// Cache sphere projection, fixed lighting and the atmospheric rim. Sample the
// rotating terrain only inside the visible part of the globe on subsequent frames.
function limb(ctx,world,x,y,r){
  const {width:w,height:h}=ctx.canvas
  const {type}=world
  const palette=colors[type],air=palette[3]
  const {ground,haze}=maps(type,512)
  const image=ctx.createImageData(w,h),data=image.data
  const rng=randomSequence(world.seed)
  const count=w*h
  const cols=new Float32Array(count),rows=new Uint32Array(count)
  const offsets=new Uint32Array(count),lights=new Float32Array(count),rims=new Float32Array(count)
  const sea=type==='blue',lat=sea&&new Float32Array(count),spec=sea&&new Float32Array(count)
  let n=0
  for(let j=0;j<h;j++){
    const Y=(j-y)/r
    if(Math.abs(Y)>1.13)continue
    for(let i=Math.max(0,Math.floor(x-r*1.13));i<w;i++){
      const X=(i-x)/r,d=X*X+Y*Y
      const index=(j*w+i)*4
      if(d>1){
        if(d<1.28){
          data.set(air,index)
          data[index+3]=255*(.6*Math.exp(-90*(d-1))+.2*Math.exp(-14*(d-1)))
        }
        continue
      }
      const z=Math.sqrt(1-d)
      const u=Math.atan2(.93937*X-.3429*Y,z),v=Math.asin(.3429*X+.93937*Y)
      rows[n]=Math.floor(128+v/tau*512)*512
      cols[n]=256+u/tau*512
      offsets[n]=index
      let light=.075+.93*clamp(-.83*X-.46*Y-.82*z)**.82
      const shadow=Y-.14*X
      if(type==='gold'&&shadow<-.15&&shadow>-.25)light*=.63
      lights[n]=light*(.96+.08*rng())
      rims[n]=(1-z)**5*.89+.016
      if(sea){
        const latitude=Math.min(254.999,128+v/tau*512)
        rows[n]=Math.floor(latitude)*512
        lat[n]=latitude%1
        lights[n]=seaLight(X,Y,z)*(.94+.12*rng())
        rims[n]=.034+(1-z)**4*1.18
        spec[n]=145*clamp(-.77*X-.31*Y+.557*z)**58
      }
      data[index+3]=255
      n++
    }
  }
  return (rotation,windOffset)=>{
    for(let i=0;i<n;i++){
      const col=cols[i]+rotation,row=rows[i]
      const a=col|0,f=col-a
      const h0=ground[row+(a&511)]*(1-f)+ground[row+((a+1)&511)]*f
      const wind=cols[i]+windOffset,b=wind|0,portion=wind-b
      if(sea){
        ocean(data,offsets[i],blueSample(ground,row,a,f,lat[i]),blueSample(haze,row,b,portion,lat[i]),lights[i],rims[i],spec[i])
        continue
      }
      const cloud=haze[row+(b&511)]*(1-portion)+haze[row+((b+1)&511)]*portion
      const altitude=clamp(h0+cloud*(1-h0))*2
      const band=altitude>1?1:0,frac=altitude-band
      const low=palette[band],high=palette[band+1]
      for(let k=0;k<3;k++){
        data[offsets[i]+k]=lights[i]*(low[k]+(high[k]-low[k])*frac)+air[k]*rims[i]
      }
    }
    ctx.putImageData(image,0,0)
  }
}
function moon(ctx,x,y,size){
  const shade=ctx.createRadialGradient(x-size*.58,y-size*.53,0,x,y,size)
  shade.addColorStop(0,'#fff6df')
  shade.addColorStop(.48,'#8d8782')
  shade.addColorStop(.78,'#252735')
  shade.addColorStop(1,'#090d16')
  ctx.fillStyle=shade
  ctx.beginPath()
  ctx.arc(x,y,size,0,tau)
  ctx.fill()
}
function coordinates(world,w,h){
  const small=w/h<1.04,ringed=world.type==='gold'
  const r=small?w*.69:h*world.radius
  const x=w*(small ? .69 : .72)+r
  const y=ringed&&small?Math.min(h*.16,142):h*(small ? .26 : world.latitude)
  const a=small ? .26 : Math.min(.45,y/r*.66)
  return {x,y,r,small,ringed,sx:x-r*Math.cos(a),sy:y-r*Math.sin(a)}
}
function environment(parent,world,drift,initial){
  const w=innerWidth,h=innerHeight
  const {x,y,r,small,ringed,sx,sy}=coordinates(world,w,h)
  const scale=Math.min(1.5,devicePixelRatio,1660/w,1100/h)
  const stars=sky(parent,w,h,world,drift)
  const rig=node(parent,'div',{transformOrigin:'72% 40%'})
  drift(rig,'translate(-.7%,.95%) rotate(-.7deg) scale(1.06)','translate(.85%,-.8%) rotate(.7deg) scale(1.105)',12800,3800)
  const orbit=canvas(rig,w,h,scale)
  const rng=randomSequence(world.seed)
  orbit.translate(x,y)
  orbit.scale(r,r)
  if(ringed)rings(orbit,false,.14,.155)
  for(const d of [1.12,1.32,1.325]){
    orbit.strokeStyle=world.color+(d===1.12?'62':'35')
    orbit.lineWidth=.85/r
    orbit.beginPath()
    orbit.arc(0,0,d,0,tau)
    orbit.stroke()
  }
  if(world.type==='rust'){
    for(let i=0;i<470;i++){
      const t=Math.PI+(rng()-.5)*1.95,d=1.3+.06*rng()+.1*rng()**5
      orbit.fillStyle=i%3?'#ffc39788':'#ad583d'
      orbit.beginPath()
      orbit.arc(d*Math.cos(t),d*Math.sin(t),(.23+rng()**5*1.8)/r,0,tau)
      orbit.fill()
    }
  }
  orbit.canvas.style.transformOrigin=x+'px '+y+'px'
  if(world.type!=='gold')drift(orbit.canvas,'rotate(-5deg)','rotate(6deg)',29000)
  const left=Math.max(0,Math.floor(x-1.14*r))
  const top=Math.max(0,Math.floor(y-1.14*r))
  const width=w-left,height=Math.min(h,Math.ceil(y+1.14*r))-top
  const globe=canvas(rig,width,height,Math.min(scale,Math.sqrt(360000/(width*height))))
  Object.assign(globe.canvas.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'})
  const pixelScale=globe.canvas.width/width
  const spin=limb(globe,world,(x-left)*pixelScale,(y-top)*pixelScale,r*pixelScale)
  if(ringed){
    const band=canvas(rig,w,h,scale)
    band.translate(x,y)
    band.scale(r,r)
    rings(band,true,.14,.155)
  }
  const light=node(rig,'div',{inset:'auto',left:sx+'px',top:sy+'px',width:'1px',height:'1px'})
  const flare=canvas(light,320,120)
  Object.assign(flare.canvas.style,{width:'320px',height:'120px',left:'-160px',top:'-60px'})
  glow(flare,160,60,59,world.color)
  flare.translate(160,60)
  flare.rotate(-.22)
  flare.scale(1,.024)
  glow(flare,0,0,160,world.color)
  drift(light,'translate(-3px,9px)','translate(3px,-9px)',12300)
  if(world.type==='ice'){
    for(let i=0;i<3;i++){
      const signal=node(rig,'div',{inset:'auto',left:sx-65+'px',top:sy-65+'px',width:'130px',height:'130px',
        border:'1px solid #76ffec65',borderRadius:'50%',opacity:String(.5-i*.12),transform:'scale('+(1+i*.65)+')'})
      drift(signal,'scale(.24)','scale(3.4)',9200,i*3050)
    }
  }
  for(const [distance,angle,size,period] of [[1.19,.17,.033,12500],[1.32,-.24,.013,18800]]){
    const radius=Math.max(3,r*size),side=Math.ceil(radius*2+4)
    const dx=-distance*r*Math.cos(angle),dy=distance*r*Math.sin(angle)
    const satellite=canvas(parent,side,side,2)
    Object.assign(satellite.canvas.style,{left:x+dx-side/2+'px',top:y+dy-side/2+'px',
      width:side+'px',height:side+'px',transformOrigin:(side/2-dx)+'px '+(side/2-dy)+'px'})
    moon(satellite,side/2,side/2,radius)
    drift(satellite.canvas,'rotate(-10deg) scale(.97)','rotate(10deg) scale(1.03)',period,period*.36)
  }
  const shade=node(parent,'div',{background:'linear-gradient(90deg,#0006,transparent 62%),linear-gradient(180deg,transparent 14%,#0002 40%,#0009)'})
  shade.style.opacity=small?'.95':'.77'
  const view={world,rig,stars,x,y,r,sx,sy,rotation:0,wind:0}
  views.set(parent,view)
  return seconds=>{
    view.rotation=initial.rotation+seconds*rates[world.type]
    view.wind=initial.wind+seconds*rates[world.type]*1.42
    spin(view.rotation,view.wind)
  }
}
let currentStage
let dispose=()=>{}
let pending,uncover
export function scene({from,to,layer,duration:ms=0,reduced=false}){
  clearTimeout(pending)
  clearTimeout(uncover)
  const delay=reduced||motion.matches?0:ms
  soundTravel(to, delay)
  if(to==='hero'){
    const finish=()=>{dispose();dispose=()=>{};layer.replaceChildren()}
    if(delay){
      uncover=setTimeout(()=>{
        for(const stage of layer.children)stage.style.opacity='0'
      },delay*.5)
      pending=setTimeout(finish,delay)
    }
    else finish()
    return
  }
  let old=dispose
  function retire(){
    if(!old)return
    old()
    old=null
  }
  const stage=node(layer,'div',{overflow:'hidden',background:'#000'})
  const initial=delay&&flight?.to===to?flight.initial:{rotation:0,wind:0}
  if(delay&&flight?.to===to)flight.arrival=stage
  currentStage=stage
  const animations=[]
  let resize,dirty=false
  let spin,frame,last=0,elapsed=0
  const stopped=()=>document.hidden||motion.matches||reduced
  function cycle(now){
    if(stopped())return
    if(!last)last=now
    if(now-last>=62){
      elapsed+=Math.min(now-last,125)*.001
      spin(elapsed)
      last=now
    }
    frame=requestAnimationFrame(cycle)
  }
  const sync=()=>{
    cancelAnimationFrame(frame)
    last=0
    if(dirty&&!document.hidden){draw();return}
    stage.style.transform=root.dir==='rtl'?'scaleX(-1)':'none'
    if(spin&&!stopped())frame=requestAnimationFrame(cycle)
    for(const anim of animations){
      if(document.hidden||motion.matches||reduced)anim.pause()
      else anim.play()
    }
  }
  function drift(el,start,end,time,phase=0,mode='orbit'){
    const frames=el.style.border?
      [{transform:start,opacity:.65},{transform:end,opacity:0}]:
      [{transform:start},{transform:end}]
    const linear=mode==='travel'||!!frames[0].opacity
    const animation=el.animate(frames,{duration:time,iterations:Infinity,delay:-phase,
      direction:linear?'normal':'alternate',easing:linear?'linear':'ease-in-out'})
    animations.push(animation)
  }
  function draw(){
    dirty=document.hidden
    if(dirty)return
    animations.splice(0).forEach(anim=>anim.cancel())
    stage.replaceChildren()
    spin=environment(stage,worlds[to],drift,initial)
    spin(elapsed)
    sync()
  }
  const resized=()=>{clearTimeout(resize);resize=setTimeout(draw,160)}
  const direction=new MutationObserver(sync)
  direction.observe(root,{attributes:true,attributeFilter:['dir']})
  window.addEventListener('resize',resized)
  document.addEventListener('visibilitychange',sync)
  motion.addEventListener('change',sync)
  dispose=()=>{
    retire()
    cancelAnimationFrame(frame)
    if(stage===currentStage)currentStage=null
    clearTimeout(resize)
    animations.splice(0).forEach(anim=>anim.cancel())
    window.removeEventListener('resize',resized)
    document.removeEventListener('visibilitychange',sync)
    motion.removeEventListener('change',sync)
    direction.disconnect()
    stage.replaceChildren()
    stage.remove()
  }
  if(delay){
    stage.style.opacity='0'
    pending=setTimeout(()=>{retire();stage.style.opacity='1'},delay*.48)
    // Keep raster work away from the first frame of the flight.
    resize=setTimeout(draw,delay*.12)
  }else {retire();draw()}
}

const mix=(a,b,t)=>a+(b-a)*t
const ease=t=>clamp(t)**2*(3-2*clamp(t))

// Cache a unit sphere, independent of screen size. Every frame reprojects the
// moving maps with the current longitude and incident light, not a scaled screenshot.
const grids=new Map()
const sunlightLUT=Float32Array.from({length:2049},(_,i)=>(i/2048)**.66)
const specularLUT=Float32Array.from({length:2049},(_,i)=>110*(i/2048)**65)
const baseDark=[3,7,19]
function projection(size){
  if(grids.has(size))return grids.get(size)
  const surface=document.createElement('canvas')
  surface.width=surface.height=size
  const ctx=surface.getContext('2d'),pixels=ctx.createImageData(size,size)
  const count=size*size
  const x=new Float32Array(count),y=new Float32Array(count),z=new Float32Array(count)
  const lon=new Float32Array(count),lat=new Float32Array(count),index=new Uint32Array(count)
  const lit=new Float32Array(count),sea=new Float32Array(count),shine=new Float32Array(count)
  let n=0
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const X=(i+.5)*2/size-1,Y=(j+.5)*2/size-1
    const d=1-X*X-Y*Y
    if(d<=0)continue
    x[n]=X;y[n]=Y;z[n]=Math.sqrt(d)
    lon[n]=256+Math.atan2(.93937*X-.3429*Y,z[n])*512/tau
    lat[n]=Math.min(254.999,128+Math.asin(.3429*X+.93937*Y)*512/tau)
    lit[n]=.075+.93*clamp(-.83*X-.46*Y-.82*z[n])**.82
    sea[n]=seaLight(X,Y,z[n])
    shine[n]=145*clamp(-.77*X-.31*Y+.557*z[n])**58
    index[n]=4*(j*size+i)
    pixels.data[index[n]+3]=255*clamp(d*size*.25)
    n++
  }
  const grid={ctx,pixels,surface,n,x,y,z,lon,lat,index,lit,sea,shine}
  grids.set(size,grid)
  return grid
}
const ringPlanes=[]
function ringPlane(ctx,front,tilt,opening){
  const i=Number(front)
  if(!ringPlanes[i]){
    const c=document.createElement('canvas')
    c.width=1450;c.height=370
    const pen=c.getContext('2d')
    pen.translate(725,185)
    pen.scale(320,320)
    rings(pen,front,0,.25)
    ringPlanes[i]=c
  }
  ctx.save()
  ctx.rotate(tilt)
  ctx.scale(1,opening*4)
  ctx.drawImage(ringPlanes[i],-725/320,-185/320,1450/320,370/320)
  ctx.restore()
}
function globe(ctx,world,pose){
  const {x,y,r,phase,rotation,wind,roll}=pose
  if(x+2.3*r<0||x-2.3*r>innerWidth||y+2.3*r<0||y-2.3*r>innerHeight)return
  const {type}=world,sea=type==='blue',saturn=type==='gold'
  const palette=colors[type],air=palette[3]
  const grid=projection(r<100?176:r<205?320:448)
  const data=grid.pixels.data
  const {ground,haze}=maps(type,512)
  const startAngle=lightAngles[type]
  const angle=startAngle+Math.atan2(Math.sin(-2.636-startAngle),Math.cos(-2.636-startAngle))*phase
  const lx=Math.cos(angle),ly=Math.sin(angle)
  const tilt=mix(-.35,.14,phase),opening=mix(.245,.155,phase)
  const visibleX=(innerWidth-x)/r+Math.abs(roll)*1.45
  for(let i=0;i<grid.n;i++){
    const X=grid.x[i],Y=grid.y[i],Z=grid.z[i],idx=grid.index[i]
    if(X>visibleX+.02)continue
    const lat=grid.lat[i],row=(lat|0)*512,lon=grid.lon[i]
    const a=lon+rotation,b=lon+wind,A=a|0,B=b|0
    const dot=X*lx+Y*ly,z1=1-Z
    const day=sunlightLUT[Math.round(clamp(.92*dot+.53*Z+.05)*2048)]
    const halo=z1*z1*z1*(.24+clamp(dot)*1.25)
    const shadow=Y-tilt*X
    const dark=saturn&&shadow< -opening*.97&&shadow> -opening*1.61
    const light=mix(.082+day,sea?grid.sea[i]:grid.lit[i],phase)*(dark ? .65 : 1)
    if(sea){
      const h=blueSample(ground,row,A,a-A,lat%1)
      const cloud=blueSample(haze,row,B,b-B,lat%1)
      const spec=mix(specularLUT[Math.round(clamp(.48*dot+.877*Z)*2048)],grid.shine[i],phase)
      ocean(data,idx,h,cloud,light,mix(halo+.035,.034+z1*z1*z1*z1*1.18,phase),spec)
    }else{
      const h=mix(ground[row+(A&511)],ground[row+((A+1)&511)],a-A)
      const cloud=mix(haze[row+(B&511)],haze[row+((B+1)&511)],b-B)
      const height=2*clamp(h+cloud*(1-h)),band=height>1?1:0
      const rim=mix(halo,z1*z1*z1*z1*z1*.89+.016,phase)
      const cube=day*day*day,shine=cube*cube*24
      for(let k=0;k<3;k++){
        data[idx+k]=mix(palette[band][k],palette[band+1][k],height-band)*light+air[k]*rim+(1-phase)*(baseDark[k]+shine)
      }
    }
  }
  grid.ctx.putImageData(grid.pixels,0,0)
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(roll)
  ctx.scale(r,r)
  const aura=ctx.createRadialGradient(0,0,.985,0,0,mix(1.49,1.14,phase))
  aura.addColorStop(0,world.color+'98')
  aura.addColorStop(.16,world.color+'35')
  aura.addColorStop(1,world.color+'00')
  ctx.fillStyle=aura
  ctx.fillRect(-1.5,-1.5,3,3)
  if(saturn)ringPlane(ctx,false,tilt,opening)
  ctx.drawImage(grid.surface,-1,-1,2,2)
  if(saturn)ringPlane(ctx,true,tilt,opening)
  ctx.restore()
}

let flight
function homeMap(w,rtl){
  const measure=el=>{
    const box=el.getBoundingClientRect()
    return {x:rtl?w-box.left-box.width/2:box.left+box.width/2,y:box.top+box.height/2,width:box.width,height:box.height,el}
  }
  const points={}
  for(const [key,world] of Object.entries(worlds)){
    const el=document.querySelector('a[href="#'+key+'"] canvas')
    const point=measure(el)
    const seconds=clocks.get(el)||0
    const cycles=seconds/periods[world.type]
    points[key]={...point,r:point.width/(world.type==='gold'?5:3.7),
      rotation:(cycles%1)*512,wind:(cycles*1.54%1)*512}
  }
  return {points,sun:measure(document.querySelector('.sun')),paths:measure(document.querySelector('#paths')),
    stars:[document.querySelector('#sky'),document.querySelector('#stars')]}
}
// Read the same animated frame of reference as the chapter, including its
// fractional hover and bank. Keep measurements in unmirrored atlas coordinates.
function poseOf(view){
  if(!view)return null
  const {x,y,r,sx,sy,rotation,wind,rig}=view
  const m=new DOMMatrixReadOnly(getComputedStyle(rig).transform)
  const ox=innerWidth*.72,oy=innerHeight*.4
  const mx=(x,y)=>ox+m.a*(x-ox)+m.c*(y-oy)+m.e
  const my=(x,y)=>oy+m.b*(x-ox)+m.d*(y-oy)+m.f
  return {x:mx(x,y),y:my(x,y),r:r*Math.hypot(m.a,m.b),sx:mx(sx,sy),sy:my(sx,sy),
    roll:Math.atan2(m.b,m.a),phase:1,rotation,wind}
}
function nearTurn(start,end){
  return start+((end-start+256)%512+512)%512-256
}
function pathToLimb(t,point,finish,w,h,bank){
  // First acquire the target, then move along its tangent. The limb, not
  // the centre, becomes the point of interest during closest approach.
  const steer=ease((t-.055)/.38)
  const pass=ease((t-.23)/.57)
  const coast=ease((t-.48)/.43)
  const phase=ease((t-.17)/.68)
  const near=Math.sin(Math.PI*pass)
  const r=point.r*(1+.32*steer)*(1-pass)+finish.r*pass
  const aimX=mix(point.x,w*.635,steer)
  const aimY=mix(point.y,h*.36,steer)
  const x=mix(aimX,finish.x-finish.r+r,coast)-near*w*.06+pass*(1-coast)*r*.64
  const y=mix(aimY,finish.y,coast)-near*h*.099*bank
  const turn=ease((t-.08)/.80)
  return {x,y,r,phase,roll:finish.roll*coast+bank*.225*Math.sin(turn*Math.PI),
    rotation:mix(point.rotation+1024,nearTurn(point.rotation,finish.rotation)+1024,turn),
    wind:mix(point.wind+1024,nearTurn(point.wind,finish.wind)+1024,turn)}
}
const stripOffsets=new WeakMap()
function skyStrip(ctx,el,w,h,offset,angle,alpha,chapter,rtl){
  if(!el?.width||alpha<=0)return
  const span=chapter?Math.max(520,w):w
  if(chapter&&el.isConnected){
    const box=el.getBoundingClientRect()
    stripOffsets.set(el,rtl?w-box.left-box.width:box.left)
  }
  const origin=stripOffsets.get(el)||0
  const dx=((origin+offset)%span+span)%span
  ctx.save()
  ctx.globalAlpha=alpha
  ctx.translate(w/2,h/2)
  ctx.rotate(angle)
  ctx.scale(1+Math.abs(angle)*1.8,1+Math.abs(angle)*1.8)
  ctx.translate(-w/2,-h/2)
  for(let j=-1;j<1;j++){
    ctx.drawImage(el,0,0,chapter?el.width/2:el.width,el.height,dx+j*span,0,span+.5,h)
  }
  ctx.restore()
}
function space(ctx,camera,t,inbound,outbound){
  const {w,h,rtl,home,startSky,turn,particles}=camera
  const move=ease((t-.04)/.9),velocity=Math.sin(move*Math.PI)
  const bank=turn*.185*velocity
  const blend=ease((t-.2)/.61)
  ctx.fillStyle='#010309'
  ctx.fillRect(0,0,w,h)
  const lastSky=outbound?.stars||home.stars
  for(let i=0;i<2;i++){
    const slide=w*(i ? .48 : .16)*turn
    skyStrip(ctx,startSky[i],w,h,-move*slide,bank,1-blend,!!inbound,rtl)
    skyStrip(ctx,lastSky[i],w,h,(1-move)*slide,bank,blend,!!outbound,rtl)
  }
  ctx.save()
  ctx.translate(w*.5,h*.44)
  ctx.rotate(bank)
  for(const p of particles){
    const depth=p.z-move*.94
    if(depth<=.025)continue
    const x=w*(p.x-turn*move*.46)/depth
    const y=h*(p.y+.125*velocity)/depth
    if(Math.abs(x)>w*.8||Math.abs(y)>h*.86)continue
    const trail=.027*velocity/depth
    ctx.globalAlpha=velocity*p.alpha
    ctx.lineWidth=Math.min(2,p.size/depth)
    ctx.strokeStyle=p.color
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(x+(x-turn*.49*w)*trail,y+(y+.17*h*Math.cos(move*Math.PI))*trail)
    ctx.stroke()
  }
  ctx.restore()
}

function solar(ctx,x,y,size,strength,color='#ffc686'){
  ctx.save()
  ctx.globalAlpha=clamp(strength)
  glow(ctx,x,y,size,color)
  ctx.translate(x,y)
  ctx.rotate(-.22)
  ctx.scale(1,.029)
  glow(ctx,0,0,size*2,color)
  ctx.restore()
}
function neighbors(ctx,camera,key,point,pose,progress){
  const {home,w,h}=camera
  const climb=ease((progress-.035)/.66)
  const fade=1-ease((progress-.3)/.41)
  if(!fade)return
  ctx.save()
  ctx.translate(pose.x,pose.y)
  ctx.rotate(pose.roll)
  const zoom=1/(1-.83*climb)
  const {paths,sun}=home
  ctx.globalAlpha=fade
  ctx.drawImage(paths.el,(paths.x-paths.width/2-point.x)*zoom,(paths.y-paths.height/2-point.y)*zoom,paths.width*zoom,paths.height*zoom)
  for(const [other,body] of Object.entries(home.points)){
    if(other===key)continue
    const depth=1-climb*(.75+.49*body.y/h)
    if(depth<=.04)continue
    const x=(body.x-point.x)/depth,y=(body.y-point.y)/depth
    const width=body.width/depth
    if(Math.abs(x)>w+width||Math.abs(y)>h+width)continue
    ctx.drawImage(body.el,x-width/2,y-width/2,width,width)
  }
  solar(ctx,(sun.x-point.x)*zoom,(sun.y-point.y)*zoom,Math.max(36,sun.width*2)*Math.sqrt(zoom),fade)
  ctx.restore()
}
function homePass(ctx,camera,t,view){
  const {w,h,home,key,turn}=camera
  const point=home.points[key]
  const finish=poseOf(view)||{...coordinates(worlds[key],w,h),roll:0,...camera.initial}
  const pose=pathToLimb(t,point,finish,w,h,turn)
  neighbors(ctx,camera,key,point,pose,t)
  if(t<=.17){
    // Preserve the exact moon position, clouds and hover size at departure.
    const size=point.width*(pose.r/point.r)
    ctx.save()
    ctx.translate(pose.x,pose.y)
    ctx.rotate(pose.roll)
    ctx.drawImage(point.el,-size/2,-size/2,size,size)
    ctx.restore()
  }else globe(ctx,worlds[key],pose)
  const approach=ease((t-.39)/.47)
  const a=mix(.65,Math.atan2(finish.y-finish.sy,finish.x-finish.sx),approach)
  solar(ctx,pose.x-Math.cos(a)*pose.r,pose.y-Math.sin(a)*pose.r,60+50*Math.sin(approach*Math.PI),approach,worlds[key].color)
}
function crossing(ctx,camera,t,incoming){
  const {from,to,origin,w,h,turn,rise,initial}=camera
  const dest=poseOf(incoming)||{...coordinates(worlds[to],w,h),roll:0,...initial}
  // Keep both bearings in the field of view during the turn, including
  // portrait routes where the outgoing limb can slip past the side rapidly.
  const leave=ease((t-.135)/.53),enter=ease((t-.045)/.42)
  const old={...origin,x:origin.x-turn*leave*(w*.9+origin.r),y:origin.y-rise*h*leave,
    r:origin.r*(1-.58*leave),roll:origin.roll+turn*.32*leave,phase:1-.77*leave,
    rotation:origin.rotation+leave*35,wind:origin.wind+leave*47}
  const approach={x:w*(.5+turn*.14),y:h*(.43+rise*.19),r:Math.min(w,h)*.109,
    rotation:initial.rotation-51,wind:initial.wind-62}
  const next=pathToLimb((t-.20)/.8,approach,dest,w,h,turn)
  next.x+=turn*(1-enter)*w*.78
  next.y+=rise*(1-enter)*h*.56
  const renderOld=()=>{
    if(leave>=1)return
    ctx.save()
    ctx.globalAlpha=1-ease((leave-.8)/.2)
    globe(ctx,worlds[from],old)
    ctx.restore()
  }
  const renderNew=()=>{if(enter>0)globe(ctx,worlds[to],next)}
  const arc=ease((t-.055)/.84)
  const sunlight=Math.sin(arc*Math.PI)
  const sx=mix(origin.sx,dest.sx,arc)-turn*w*.285*sunlight
  const sy=mix(origin.sy,dest.sy,arc)-rise*h*.18*sunlight
  const clearance=body=>Math.hypot(sx-body.x,sy-body.y)-body.r
  const gap=Math.min(leave<1?clearance(old):Infinity,enter>0?clearance(next):Infinity)
  const tint=[1,3,5].map(i=>{
    const channel=key=>parseInt(worlds[key].color.slice(i,i+2),16)
    return Math.round(mix(channel(from),channel(to),ease((arc-.16)/.68))).toString(16).padStart(2,'0')
  }).join('')
  // The discs mask the flare. Fade its long rays too as the source sets.
  solar(ctx,sx,sy,60+sunlight*68,ease((gap+12)/24),'#'+tint)
  renderNew()
  renderOld()
}
export function transit({from,to,layer,duration:ms,reduced}){
  if(!ms||reduced||motion.matches)return
  const w=innerWidth,h=innerHeight,rtl=root.dir==='rtl'
  const home=homeMap(w,rtl)
  const start=from==='hero'?null:views.get(currentStage)
  const between=to!=='hero'&&from!=='hero'
  const key=to==='hero'?from:to
  const point=home.points[key],other=home.points[from]||home.sun
  const turn=between?Math.sign(point.x-other.x)||1:point.y>home.sun.y?-1:1
  const rise=point.y>other.y?1:-1
  const origin=poseOf(start)
  const ctx=canvas(layer,w,h,Math.min(1.45,devicePixelRatio,1700/w))
  if(rtl)ctx.canvas.style.transform='scaleX(-1)'
  const rng=randomSequence(761)
  const camera=flight={from,to,w,h,home,key,origin,turn,rise,rtl,startSky:start?.stars||home.stars,
    initial:{rotation:point.rotation+38,wind:point.wind+52},
    particles:Array.from({length:Math.round(440+w*h/2100)},()=>({
      x:2*rng()-1,y:2*rng()-1,z:.24+rng()*1.76,size:.4+rng()*.81,
      color:rng()>.82?'#ffe1bd':'#e1f3ff',alpha:.25+rng()*.7
    }))}
  const started=performance.now()
  function draw(now){
    if(camera!==flight)return
    if(!ctx.canvas.isConnected||document.hidden||motion.matches){
      ctx.canvas.style.opacity='0'
      flight=null
      return
    }
    const t=clamp((now-started)/ms)
    if(to==='hero'&&t>.51)camera.home=homeMap(w,rtl)
    const arrival=views.get(camera.arrival)
    ctx.canvas.style.opacity=String(ease(t/.126)*(1-ease((t-.862)/.138)))
    space(ctx,camera,t,start,arrival)
    if(between&&origin)crossing(ctx,camera,t,arrival)
    else homePass(ctx,camera,to==='hero'?1-t:t,start||arrival)
    if(t<1)requestAnimationFrame(draw)
    else flight=null
  }
  requestAnimationFrame(draw)
}
