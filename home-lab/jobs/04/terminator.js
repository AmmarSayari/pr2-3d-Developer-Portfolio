// Projected night coast. Compress the terrain and cloud banks near the limb.
let seed
function rand() {
  seed = (Math.imul(seed,1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
seed=77
const lattice=Float32Array.from({length:65536},rand)
export function noise(x,y) {
  const i=Math.floor(x),j=Math.floor(y),k=(i+j*256)&65535
  const u=x-i,v=y-j
  const a=u*u*(3-2*u),b=v*v*(3-2*v)
  return (1-b)*(lattice[k]*(1-a)+lattice[(k+1)&65535]*a)
       + b*(lattice[(k+256)&65535]*(1-a)+lattice[(k+257)&65535]*a)
}
export function fbm(x,y) {
  let sum=0
  for(let s=.51;s>.009;s*=.53){
    sum+=noise(x,y)*s
    const t=1.72*x-1.17*y
    y=x*1.17+y*1.72
    x=t
  }
  return sum
}
const exp=Math.exp, max=Math.max, min=Math.min
function coast(u,v) {
  const t=u+.18*Math.sin(6*v+1.5*u)+.047*Math.cos(18*v+4*u)
  const channel=Math.abs(t-.46)-.069-.038*Math.sin(12*v)
  const gulf=Math.hypot(.85*(u-.97),v-.43)-.146
  return min(channel,gulf,u+.035+.09*Math.sin(v*13))
}
function layer(id,w,h) {
  const canvas=document.getElementById(id)
  canvas.width=w
  canvas.height=h
  return canvas.getContext('2d')
}
function shine(ctx,x,y,r,color) {
  const glow=ctx.createRadialGradient(x,y,0,x,y,r)
  glow.addColorStop(0,color)
  glow.addColorStop(.23,color.slice(0,7)+'45')
  glow.addColorStop(1,color.slice(0,7)+'00')
  ctx.fillStyle=glow
  ctx.fillRect(x-r,y-r,r*2,r*2)
}
export function landscape(width,height,mobile) {
  seed=45
  const scale=min(1.65,devicePixelRatio,2048/width,1700/height)
  const w=Math.ceil(width*scale),h=Math.ceil(height*scale)
  const ground=layer('world',w,h), cloud=layer('vapor',w,h)
  const horizon=mobile?.476:.465
  const curvature=mobile?.31:.57
  const rim=u=>h*(horizon+curvature*(u-.55)**2)
  const sunrise=mobile?.77:.585
  const map=ground.createImageData(w,h),mist=cloud.createImageData(w,h)
  const data=map.data, vapor=mist.data
  const cities=[]
  const inland=new Uint8Array(w*h)
  const density=1/(scale*scale)*(mobile?1.65:1)
  for(let x=0;x<w;x++){
    const u=x/w,edge=rim(u)
    const sun=exp(-(((u-sunrise)/(mobile?.2:.115))**2))
    const skyLight=.55+.35*sun+.12*Math.sin(12*u)
    for(let y=max(0,Math.floor(edge-h*.22));y<h;y++){
      const d=(y-edge)/h,i=(x+y*w)*4
      const altitude=Math.abs(d)
      const air=skyLight*(106*exp(-altitude*28)+175*exp(-altitude*140))
      const limb=205*exp(-altitude*620)
      const dawn=sun*(150*exp(-altitude*32)+180*exp(-altitude*100))
      let red=0,green=0,blue=0
      if(d>=0){
        const v=Math.sqrt(d),a=u*(mobile?.72:1)+.02*v
        const rough=fbm(a*26,v*22)
        const zone=coast(a,v)+.13*(rough-.51)
        const land=zone>0
        const shade=exp(-d*3)
        const ridge=Math.abs(rough-.5)
        const terrain=land ? 5+ridge*94+rand()*6 : 1+rough*3
        red=shade*(land?terrain*.57:1)
        green=shade*(terrain*.96+5)
        blue=shade*(terrain*1.36+13)
        if(land && d>.013){
          inland[y*w+x]=1
          // Sparse inland settlements and intermittent stretches of populated coast.
          const population=noise(a*13+50,v*16)
          const chance=(.00022+.0032*exp(-zone*49))*density
          if(rand()<chance*max(0,(population-.29)*3.5))cities.push([x,y,v,zone])
        }
        const drift=fbm(a*9+rough*1.4,v*10+rough*.95)
        const haze=max(0,drift-.515)*max(0,rough+.09)*shade
        vapor[i]=163
        vapor[i+1]=196
        vapor[i+2]=222
        vapor[i+3]=min(106,haze*475)
      }
      data[i]=red+.21*air+limb+dawn*1.6
      data[i+1]=green+.68*air+limb+dawn*.78
      data[i+2]=blue+air*1.45+limb+dawn*.18
      data[i+3]=d>=0?255:min(255,air*6+dawn*2)
    }
  }
  // Reserve dark space around individual emitters, even in the city cores.
  for(const [x,y,v,zone] of cities){
    const depth=.33+v*.55
    const radius=(2+rand()**3*(zone<.05?32:21))*scale*(.46+v)
    const count=3+radius*radius*depth*.31/(scale*scale)
    const districts=1+Math.floor(radius/(7*scale))
    const angle=rand()*Math.PI
    for(let n=0;n<districts;n++){
      const theta=angle+n*2.4
      const cx=x+(n?Math.cos(theta)*radius*.72:0)
      const cy=y+(n?Math.sin(theta)*radius*depth*.72:0)
      const spread=n?radius*.46:radius
      for(let j=0;j<count/districts;j++){
        const r=rand()**.7*spread, a=rand()*Math.PI*2
        const xx=Math.round(cx+r*Math.cos(a)),yy=Math.round(cy+r*depth*Math.sin(a))
        if(xx<3||xx>=w-3||yy<3||yy>=h-3)continue
        const k=yy*w+xx
        if(!inland[k])continue
        const gap=Math.ceil(1.35*scale)
        for(let b=-gap;b<=gap;b++)inland.fill(0,k+b*w-gap,k+b*w+gap+1)
        const power=.44+.56*rand()
        const warm=rand()
        for(let b=-2;b<=2;b++)for(let c=-2;c<=2;c++){
          const i=(k+b*w+c)*4
          const rr=(b*b+c*c)/(scale*scale)
          const light=power*(.87*exp(-rr*2.45)+.13*exp(-rr*.44))
          data[i]+=light*246
          data[i+1]+=light*(147+68*warm)
          data[i+2]+=light*(44+75*warm)
        }
      }
    }
  }
  ground.putImageData(map,0,0)
  cloud.putImageData(mist,0,0)
  const sky=layer('deep',w,h)
  const dust=sky.createImageData(w,h)
  for(let y=0;y<h*.67;y++){
    for(let x=0;x<w;x++){
      const i=(x+w*y)*4,u=x/w,v=y/h
      const distance=v-.63+.64*u
      const band=exp(-23*distance*distance)
      if(band<.012)continue
      const grit=fbm(u*8,v*6)
      const tint=max(0,grit-.24)**2 * band * (78+rand()*38)
      dust.data[i]=tint*.65
      dust.data[i+1]=tint*.86
      dust.data[i+2]=tint*1.38
      dust.data[i+3]=255
    }
  }
  sky.putImageData(dust,0,0)
  for(let n=0;n<w*h/(scale*scale*97);n++){
    const x=rand()*w,y=rand()*h*.7
    const band=exp(-55*(y/h-.63+.64*x/w)**2)
    if(rand()>.41+band*.57)continue
    const r=(.21+rand()**9*.76)*scale
    sky.globalAlpha=.26+rand()*.65
    sky.fillStyle=rand()<.35?'#b6d9ff':rand()<.17?'#ffe0bd':'#f4f1de'
    sky.beginPath()
    sky.arc(x,y,r,0,Math.PI*2)
    sky.fill()
    if(r>.81*scale) shine(sky,x,y,4.3*r,'#c4e5ff58')
  }
  sky.globalAlpha=1
  const flare=document.getElementById('sun')
  flare.style.left=sunrise*100+'%'
  flare.style.top=rim(sunrise)/h*100+'%'
}
