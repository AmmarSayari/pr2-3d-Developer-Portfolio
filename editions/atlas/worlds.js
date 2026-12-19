export function randomSequence(seed) {
  return () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0)/4294967296)
}
const random = randomSequence(376)
const field = Float32Array.from({length:65536},random)
const mix = (a,b,t) => a+(b-a)*t
const clamp = x => Math.min(1,Math.max(0,x))
const smooth = x => x*x*(3-2*x)
function noise(x,y) {
  const ix=Math.floor(x), iy=Math.floor(y), i=(ix+iy*241)&65535
  const u=smooth(x-ix), v=smooth(y-iy)
  return mix(mix(field[i],field[i+1&65535],u),mix(field[i+241&65535],field[i+242&65535],u),v)
}
export function cloud(x,y,levels=6) {
  let s=0, amp=.51
  for(let k=0;k<levels;k++){
    s+=amp*noise(x,y)
    const next=1.73*x+1.1*y
    y=1.73*y-1.1*x
    x=next
    amp*=.5
  }
  return s
}
export const colors={
  gold:[[113,61,46],[213,130,76],[255,225,175],[255,218,152]],
  blue:[[2,14,55],[12,92,192],[220,248,255],[77,185,255]],
  ice:[[4,68,85],[25,179,178],[201,255,237],[94,255,239]],
  rust:[[82,28,31],[208,75,42],[255,183,116],[255,129,79]]
}
const holes=Array.from({length:55},()=>[random()*2-1,random()*2-1,.025+random()**3*.17])
function terrain(type,u,v,x,y){
  const f=cloud(u*3+23,v*3)
  const g=cloud(u*8+f*4,v*8+f*4)
  if(type==='gold'){
    const t=v+.034*g+.08*f+.024*Math.sin(12*u+f*4)*Math.exp(-30*(v-.23)**2)
    return .56+.26*Math.sin(15*t+1)+.13*Math.sin(42*t)+.09*Math.sin(112*t)+.16*(noise(t*320,2)-.5)+.2*(g-.5)
  }
  if(type==='ice'){
    const t=u+f*.42+g*.13
    return .54+.2*Math.sin(t*9)+.17*Math.sin(t*22)+.23*g+.12*Math.sin(t*71)
  }
  if(type==='blue'){
    const shelf=.65*f+.35*g+.08*(noise(39*u,39*v)-.5)
    const seabed=.08+.27*g+.21*smooth(clamp((shelf-.41)*8))
    const coast=smooth(clamp((shelf-.505)*45))
    const range=1-Math.abs(2*cloud(21*u+f,17*v+g,4)-1)
    const relief=.52+.22*range-.13*g+.21*Math.exp(-Math.abs(shelf-.536)*64)
    return mix(seabed,relief,coast)+.16*Math.abs(y)**8
  }
  let h=.12+f*.6+g*.38
  for(const [cx,cy,r] of holes){
    const a=(x-cx)/r,b=(y-cy)/r,d=a*a+b*b
    if(d>=2.56)continue
    // Break the rim with local rock strata. The sunlit inner wall faces
    // the opposite direction to the raised outer slope.
    const distance=Math.sqrt(d)*(1+.11*(g-.5)+.095*(noise(a*2+cx*34,b*2+cy*34)-.5))
    const direction=(a*.87+b*.49)/Math.max(.16,Math.sqrt(d))
    const floor=1-smooth(clamp((distance-.46)/.48))
    const wall=Math.exp(-(((distance-.75)/.21)**2))
    const rim=Math.exp(-(((distance-1.025)/.15)**2))
    const shadow=Math.exp(-(((distance-1.19)/.22)**2))
    h+=-.1*floor+wall*(.28*direction-.08)+rim*(.135-.19*direction)-shadow*.13*clamp(direction)
  }
  return h
}
export function rings(ctx,front,tilt=-.35,opening=.245){
  ctx.save()
  ctx.rotate(tilt)
  ctx.scale(1,opening)
  for(let j=0;j<440;j++){
    const r=1.21+j/455
    if(r>1.82 && r<1.88 || r>2.08 && r<2.1) continue
    const opacity=(.54+.22*Math.sin(r*39)+.21*Math.sin(r*187)+.15*Math.cos(r*611))*clamp((r-1.21)*4)*clamp((2.18-r)*7)
    ctx.strokeStyle='rgba(255,214,164,'+opacity+')'
    ctx.lineWidth=.006
    ctx.beginPath()
    ctx.arc(0,0,r,front?0:Math.PI,front?Math.PI:Math.PI*2)
    ctx.stroke()
  }
  ctx.restore()
}
const tau=Math.PI*2
function layer(size){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  return canvas.getContext('2d')
}
// Longitude wraps between adjacent samples, including across the prime meridian.
const textures=new Map()
export function maps(type,width){
  const key=type+width
  if(textures.has(key))return textures.get(key)
  const ground=new Float32Array(width*width/2)
  const haze=new Float32Array(ground.length)
  const grain=randomSequence(331)
  for(let j=0;j<width/2;j++){
    const v=((j+.5)*2/width-.5)*Math.PI
    const y=Math.sin(v)
    for(let i=0;i<width;i++){
      const u=(i/width-.5)*tau
      const x=Math.sin(u)*Math.cos(v)
      const index=j*width+i
      const sample=a=>terrain(type,a,v,x,y)
      const air=a=>{
        if(type!=='blue')return cloud(a*3+cloud(a*2,v*4)*2,v*10+Math.sin(a*4),5)
        const warp=cloud(a*3,v*4,5)
        const belt=v+.14*Math.sin(3*a+v*4)+.21*warp
        return cloud(a*5+warp*3,belt*24+1.9*cloud(a*7,belt*9,4),6)
      }
      const blend=smooth(clamp((u-2.55)/.59))
      let h=sample(u),a=air(u)
      if(blend>0){
        h=mix(h,sample(u-tau),blend)
        a=mix(a,air(u-tau),blend)
      }
      ground[index]=h+.04*(grain()-.5)
      haze[index]=type==='blue'?smooth(clamp((a-.465)*5.5))*.94:clamp((a-.4)*3)*({gold:.17,rust:.14,ice:.24}[type])
    }
  }
  const texture={ground,haze}
  textures.set(key,texture)
  return texture
}
export const clocks=new WeakMap()
export const lightAngles={blue:-.97,rust:.7,gold:2.47,ice:-2.62}
export const periods={gold:32,blue:48,ice:43,rust:55}
// Separate deep water, a narrow turquoise shelf and glaciated highlands.
// The cloud mask moves independently of the coastline.
export function ocean(data,index,h,cloud,light,rim,spec){
  const shelf=clamp(1-Math.abs(h-.54)*10)
  const land=clamp((h-.56)*5)
  const foam=clamp((h-.64)*6)
  const shine=spec*clamp((.54-h)*10)
  const red=3+land*57+foam*118+shine
  const green=18+118*h+shelf*79+land*48+foam*62+shine
  const blue=68+232*h+shelf*24-land*82+foam*39+shine
  data[index]=mix(red,248,cloud)*light+rim*74
  data[index+1]=mix(green,252,cloud)*light+rim*185
  data[index+2]=mix(blue,255,cloud)*light+rim*255
}
export function drawWorld(link){
  const type=link.className, ring=type==='gold'
  const canvas=link.querySelector('canvas')
  const extent=ring?2.5:1.85
  const size=Math.min(300,Math.ceil(canvas.offsetWidth/extent*Math.min(2,devicePixelRatio*1.25)))
  const radius=size/2,side=Math.ceil(size*extent)
  canvas.width=canvas.height=side
  const ctx=canvas.getContext('2d')
  const back=layer(side),front=ring?layer(side):null
  for(const layer of [ctx,back,front]) if(layer){
    layer.translate(side/2,side/2)
    layer.scale(radius,radius)
  }
  const palette=colors[type],air=palette[3]
  const halo=back.createRadialGradient(0,0,.97,0,0,1.49)
  for(const [t,a] of [[0,.53],[.09,.2],[.4,.065],[1,0]]) halo.addColorStop(t,'rgba('+air+','+a+')')
  back.fillStyle=halo
  back.fillRect(-1.5,-1.5,3,3)
  if(ring){rings(back,false);rings(front,true)}
  const surface=layer(size)
  const pixels=surface.createImageData(size,size),data=pixels.data
  const angle=lightAngles[type]
  const lx=Math.cos(angle),ly=Math.sin(angle)
  const width=size>148||type==='blue'?512:256,mask=width-1
  const {ground,haze}=maps(type,width)
  const count=size*size
  const rows=new Uint32Array(count),indices=new Uint32Array(count)
  const lon=new Float32Array(count),illumination=new Float32Array(count)
  const highlights=new Float32Array(count*3)
  let n=0
  for(let j=0;j<size;j++) for(let i=0;i<size;i++){
    const x=(2*i+1)/size-1,y=(2*j+1)/size-1
    const r=x*x+y*y
    if(r>=1)continue
    const z=Math.sqrt(1-r)
    const u=Math.atan2(.93937*x-.3429*y,z),v=Math.asin(.3429*x+.93937*y)
    const dot=x*lx+y*ly
    let light=clamp(.92*dot+.53*z+.05)**.66
    if(ring && v<-.21 && v>-.33) light*=.68
    const rim=(1-z)**3*(.24+clamp(dot)*1.25)
    const index=(j*size+i)*4
    indices[n]=index
    rows[n]=Math.floor((v/tau+.25)*width)*width
    lon[n]=(u/tau+.5)*width
    illumination[n]=.082+light
    for(let c=0;c<3;c++)highlights[3*n+c]=[3,7,19][c]+air[c]*rim+light**6*24
    if(type==='blue'){
      highlights[3*n]=rim+.035
      highlights[3*n+1]=110*clamp(.48*dot+.877*z)**65
    }
    data[index+3]=255*clamp((1-r)*size*.25)
    n++
  }
  const speed=periods[type]
  function spin(seconds){
    const drift=width*(seconds/speed%1),wind=width*(seconds*1.54/speed%1)
    for(let k=0;k<n;k++){
      const row=rows[k],coord=lon[k]+drift,cloudCoord=lon[k]+wind
      const a=coord|0,b=cloudCoord|0
      const h=mix(ground[row+(a&mask)],ground[row+((a+1)&mask)],coord-a)
      const cloudiness=mix(haze[row+(b&mask)],haze[row+((b+1)&mask)],cloudCoord-b)
      if(type==='blue'){
        ocean(data,indices[k],h,cloudiness,illumination[k],highlights[k*3],highlights[k*3+1])
        continue
      }
      const height=clamp(h+cloudiness*(1-h))*2
      const band=height>1?1:0
      const low=palette[band],high=palette[band+1]
      for(let c=0;c<3;c++){
        data[indices[k]+c]=mix(low[c],high[c],height-band)*illumination[k]+highlights[k*3+c]
      }
    }
    surface.putImageData(pixels,0,0)
  }
  const moonRadius=type==='blue' ? .068 : .095
  function moon(t){
    const distance=ring?2.29:1.57
    const a=distance*Math.cos(t),b=distance*Math.sin(t)*(ring ? .245 : .32)
    const tilt=ring ? -.35 : type==='ice' ? .39 : -.27
    const x=a*Math.cos(tilt)-b*Math.sin(tilt),y=a*Math.sin(tilt)+b*Math.cos(tilt)
    const r=moonRadius*(1+.15*Math.sin(t))
    const stone=ctx.createRadialGradient(x+lx*r*.56,y+ly*r*.56,0,x,y,r)
    stone.addColorStop(0,'#fff9de')
    stone.addColorStop(.5,'#b6ada1')
    stone.addColorStop(1,'#262735')
    ctx.fillStyle=stone
    ctx.beginPath()
    ctx.arc(x,y,r,0,tau)
    ctx.fill()
  }
  function glints(seconds,near){
    ctx.save()
    ctx.rotate(-.35)
    for(let i=0;i<7;i++){
      const t=seconds*(.29+.028*i)+i*2.4
      if((Math.sin(t)>0)!==near)continue
      const r=1.54+.08*i,x=Math.cos(t)*r,y=Math.sin(t)*r*.245
      ctx.globalAlpha=.25+.75*Math.cos(t*2.4+i)**6
      const gleam=ctx.createRadialGradient(x,y,0,x,y,.105)
      gleam.addColorStop(0,'#ffffed')
      gleam.addColorStop(.22,'#ffe8b8ce')
      gleam.addColorStop(1,'#ffd57300')
      ctx.fillStyle=gleam
      ctx.fillRect(x-.11,y-.11,.22,.22)
    }
    ctx.restore()
  }
  return seconds=>{
    clocks.set(canvas,seconds)
    spin(seconds)
    const t=seconds*tau/(speed*.39)+angle
    ctx.clearRect(-3,-3,6,6)
    ctx.drawImage(back.canvas,-extent,-extent,2*extent,2*extent)
    if(Math.sin(t)<0)moon(t)
    if(ring)glints(seconds,false)
    ctx.drawImage(surface.canvas,-1,-1,2,2)
    if(ring){
      ctx.drawImage(front.canvas,-extent,-extent,2*extent,2*extent)
      glints(seconds,true)
    }
    if(Math.sin(t)>=0)moon(t)
  }
}
