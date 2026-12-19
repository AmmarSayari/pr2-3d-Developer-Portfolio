import {paint} from './moon.js'

const tau=Math.PI*2
const {sin,cos,round,floor}=Math
function tile(w,h){
  const c=document.createElement('canvas')
  c.width=w
  c.height=h
  return c.getContext('2d')
}

// Project once. Scroll two seamless equirectangular textures through the
// fixed sphere so the terminator and atmospheric rim stay facing the sun.
function planet(r){
  const n=2*r+1,ctx=tile(n,n),img=ctx.createImageData(n,n)
  const continents=[
    '00000000000fffc0001ffe00','000f803fffffc0000ffffc00',
    '7ffffff8fffe03fe07ff0000','fffffc00ff803fffe0000fcf',
    'fffc00000000fffffff00fff','7ff8000000007fffffc0f7ff',
    '3fc0010000001fffe001c7ff','1e001800000003f80007c0ff',
    '0f003000000000e0001ff1ff','0fe2800000000078003ffff9',
    '03ff40000000001f003ffffc','00fff0000000003fc03ffffe',
    '001fc00001e0007ff81ffff8','0008000007fe007ffe03fff0',
    '000000000fff803ff800ff60','000000001fff801ff000fe40',
    '0000000003c3000fe0007c00','000000000006000fc0003800',
    '000000000000000780000000','000000000000000600000000',
    '000000000000000200000000','000000000000000000000000',
    '000000000000000000000000','ffffffffffffffffffffffff'
  ].map(row=>[...row].map(c=>parseInt(c,16).toString(2).padStart(4,'0')).join(''))
  const map=new Uint8Array(256*64),clouds=new Uint8Array(map.length)
  for(let y=0;y<64;y++)for(let x=0;x<256;x++){
    const i=y*256+x,u=x*tau/256,v=y/64
    const solid=continents[floor(v*24)][floor(x*96/256)]==='1'
    map[i]=solid?(sin(x*78+y*13)>.93?2:1):0
    const swirl=sin(8*u+sin(v*31))+sin(4*u-v*20)
    const mist=sin(2*u+v*78+swirl*1.9)+cos(6*u-v*54+swirl)+.45*sin(15*u+v*136)
    clouds[i]=mist>1.68||v<.08||v>.93?4:mist>1.13?3:0
  }
  const colors=['1488da','49c6ab','9bdaad','99dbf5','f4f1de',
    '1652ad','218d94','45b4ab','529ddd','9ee6ff',
    '102d63','144361','ffbd72','1c5280','286a95',
    '061434','102745','ffb268','103058','153863','95faff','167fb4','f4ffff']
    .map(hex=>[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)))
  const points=[]
  for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
    const x=i/r,y=j/r,d=x*x+y*y
    if(d>1)continue
    const z=Math.sqrt(1-d),u=x*.93+y*.36,v=y*.93-x*.36
    const shade=.88*x+.42*y-.46*z
    const row=floor(32+Math.asin(v)*63/Math.PI)*256
    const lon=round(210+Math.atan2(u,z)*256/tau)
    const rim=d>.906?(shade<0?(d>.966?22:20):21):0
    points.push({row,lon,rim,band:shade>.22?15:shade>0?10:shade>-.43?5:0,p:4*((j+r)*n+i+r)})
  }
  let last=-1
  return time=>{
    const wind=floor(time*11)
    if(last!==wind){
      last=wind
      const spin=floor(time*4)
      for(const {p,lon,row,rim,band} of points){
        const c=colors[rim||band+(clouds[row+((lon-wind)&255)]||map[row+((lon-spin)&255)])]
        img.data[p]=c[0];img.data[p+1]=c[1];img.data[p+2]=c[2];img.data[p+3]=255
      }
      ctx.putImageData(img,0,0)
    }
    return ctx.canvas
  }
}

export function shuttle(){
  const ctx=tile(36,17)
  const colors={x:'#051829',i:'#f4f1de',s:'#91afc7',b:'#3e526f',o:'#ff9549',g:'#1ebbd7',l:'#adffff'}
  const rows=[
    '.........xxxx',
    '.........xooiix',
    '..........xooiixx',
    '......xxx..xsssiixxxxxxxx',
    '......xsbxxxxxxiiiilllllxx',
    '.....xbbssooiiiiixllgggggxx',
    '.....xllbsooiiiiixggggggggixx',
    '....xlgxbsooiiiiiixxxxxxxxxiiixx',
    '....xlgxbsooiiiiiiiiiiiiiiiiiiiix',
    '.....xllbsoosssssssssssooosssssx',
    '.....xbbssbbbxxxxxxxxxxxxxxxxxx',
    '......xxxxxiiisssssbxx',
    '.........xiissssbbxx',
    '........xooiissbxx',
    '.......xooiibbxx',
    '.......xxxxxxx'
  ]
  rows.forEach((row,y)=>[...row].forEach((v,x)=>{
    if(colors[v]){ctx.fillStyle=colors[v];ctx.fillRect(x,y,1,1)}
  }))
  return ctx.canvas
}

export function sky(canvas){
  const {background,terrain,W,H,mobile}=paint(canvas)
  const ctx=canvas.getContext('2d')
  ctx.imageSmoothingEnabled=false
  const ex=round(W*(mobile?.5:.116)),ey=round(H*(mobile?.375:.359))
  const r=round(Math.min(W*.09,H*(mobile?.052:.098)))
  const earth=planet(r),ship=shuttle()
  let seed=248
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  const drift=starfield(ctx,W,H,random)
  function halo(x,y,size,color){
    const g=ctx.createRadialGradient(x,y,0,x,y,size)
    g.addColorStop(0,color)
    g.addColorStop(1,color.slice(0,7)+'00')
    ctx.fillStyle=g
    ctx.fillRect(x-size,y-size,size*2,size*2)
  }
  function fly(t,a){
    const span=W*(mobile?.397:.408)
    const x=W*.5+span*cos(a)
    const y=H*(mobile?.383+.033*sin(a)+.008*sin(2*a):.459+.028*sin(a)+.012*sin(3*a))
    const scale=(mobile?.79:1.04)+.19*sin(a)
    const dy=H*(mobile?.033*cos(a)+.016*cos(2*a):.028*cos(a)+.036*cos(3*a))
    ctx.save()
    ctx.translate(round(x),round(y))
    ctx.scale(scale,scale)
    ctx.rotate(Math.atan2(dy,-span*sin(a)))
    const pulse=floor(t*12)%4
    halo(-15,0,14,'#26deffae')
    ctx.fillStyle='#167cfa'
    ctx.fillRect(-22-pulse,-2,11+pulse,5)
    ctx.fillStyle='#24e7ff'
    ctx.fillRect(-25+pulse,-1,13,3)
    ctx.fillStyle='#ffface'
    ctx.fillRect(-20-pulse%2,0,8,1)
    const trail=mobile?9:21
    for(let j=0;j<6;j++){
      const age=(t*1.6+j*.165)%1
      ctx.globalAlpha=1-age
      ctx.fillRect(-23-round(age*trail),round(sin(j*17)*(2+age*4)),2,1)
    }
    ctx.globalAlpha=1
    ctx.drawImage(ship,-17,-8)
    if(t%1.6<.32)halo(-7,-7,5,'#ff9658eb')
    ctx.restore()
  }
  return t=>{
    ctx.drawImage(background,0,0)
    drift(t)
    // A single streak, well above the lettering.
    const m=(t+16)%23
    if(m<1.25){
      for(let i=0;i<40;i++){
        ctx.globalAlpha=(1-i/40)*sin(Math.PI*m/1.25)
        ctx.fillStyle=i<4?'#fffadd':'#83eaff'
        ctx.fillRect(round(W*(.81-.36*m))+i,round(H*(.015+.073*m)-i*.16),2,1)
      }
      ctx.globalAlpha=1
    }
    const angle=tau*(t/(mobile?14:23)+.91)
    if(sin(angle)<0)fly(t,angle)
    halo(ex,ey,r*1.86,'#149bff8c')
    ctx.drawImage(earth(t),ex-r,ey-r)
    if(sin(angle)>=0)fly(t,angle)
    ctx.drawImage(terrain,0,0)
  }
}

// Sparse bright binaries among finer dust. Only the nearest stars scintillate.
export function starfield(ctx,W,H,random){
  const stars=Array.from({length:Math.min(680,round(W*H/185))},()=>{
    const depth=random()**3
    const speed=.28+depth*5.2
    return {x:random()*W,y:random()*H,phase:random()*tau,rate:.55+random()*.9,
      speed,depth,power:.13+random()*.52, tint:random()<.24?'#b4dbff':random()<.15?'#ffdbb4':'#f4f1de'}
  })
  return t=>{
    for(const s of stars){
      const x=(s.x+s.speed*t)%W, y=(s.y+s.speed*t*.12)%H
      const quiet=y>H*.12&&y<H*.34&&Math.abs(x-W/2)<W*.36
      const flicker=sin(s.phase+t*s.rate)*.12+cos(s.phase*7+t*.71)*.07
      const a=(s.power+s.depth*(.36+flicker))*(quiet?.48:1)
      ctx.globalAlpha=Math.min(1,a)
      ctx.fillStyle=s.tint
      ctx.fillRect(x,y,.64+s.depth*.53,.64+s.depth*.53)
      if(s.depth>.92&&s.power>.35){
        ctx.globalAlpha=a*.35
        ctx.fillRect(x-1,y,3,1)
        ctx.fillRect(x,y-1.5,1,4)
        ctx.globalAlpha=a*.12
        ctx.fillRect(x-1,y-1,3,3)
      }
    }
    ctx.globalAlpha=1
  }
}
