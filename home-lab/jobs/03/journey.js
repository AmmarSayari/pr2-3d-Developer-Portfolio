import {maps, names, routes, star} from './atlas.js'

export const duration=1500
const hues=['#89ecff','#7df8c8','#ffbc86','#efabff']
const tau=Math.PI*2
const clamp=v=>Math.min(1,Math.max(0,v))
const ease=v=>clamp(v)**2*(3-2*clamp(v))
const lerp=(a,b,t)=>a+(b-a)*t
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
function randomStream(seed) {
  return ()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
}
function canvas(layer) {
  const el=document.createElement('canvas')
  el.setAttribute('aria-hidden','true')
  el.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:block'
  layer.append(el)
  return el
}
function size(el,w,h) {
  const ratio=Math.min(devicePixelRatio,1.75,Math.sqrt(2400000/(w*h)))
  el.width=Math.round(w*ratio)
  el.height=Math.round(h*ratio)
  const ctx=el.getContext('2d')
  ctx.scale(ratio,ratio)
  return ctx
}
function haze(ctx,x,y,r,tone) {
  const g=ctx.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,tone+'75')
  g.addColorStop(.32,tone+'26')
  g.addColorStop(1,tone+'00')
  ctx.fillStyle=g
  ctx.fillRect(x-r,y-r,2*r,2*r)
}
function arc(ctx,x,y,rx,ry,angle,color,start=0,end=tau) {
  ctx.strokeStyle=color
  ctx.beginPath()
  ctx.ellipse(x,y,rx,ry,angle,start,end)
  ctx.stroke()
}
function constellation(ctx,index,x,y,width,t,fade=1) {
  const [points,strokes,bright]=maps[index]
  const scale=width/220
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(scale,scale)
  ctx.translate(-110,-72)
  ctx.lineJoin='round'
  ctx.strokeStyle=hues[index]
  ctx.lineWidth=Math.max(.55,1.18/scale)
  ctx.globalAlpha=.78*fade
  for(const ids of routes(strokes)) {
    ctx.beginPath()
    for(const id of ids) ctx.lineTo(...points[id])
    ctx.stroke()
  }
  points.forEach(([px,py],n)=>{
    const guide=bright.includes(n)
    ctx.globalAlpha=fade*(.9+.1*Math.sin(t+n))
    star(ctx,px,py,guide?3.4:1.95,hues[index],guide?3.3:0)
  })
  ctx.restore()
}
function anchor(w,h,i) {
  const mobile=w<720
  const right=document.documentElement.dir!=='rtl'
  const offset=mobile?.173:[.178,.211,.152,.175][i]
  return [w*(right?1-offset:offset),h*(mobile?.165:[.175,.157,.189,.153][i]),
    Math.min(w*(mobile?.285:.255),h*(mobile?.15:.31))]
}

function mountains(ctx,w,h) {
  // Fixed summits and saddles keep the composition stable through resizes.
  const profiles=[
    [.72,.655,.71,.765,.728,.735,.78,.69,.63,.702,.68],
    [.75,.732,.79,.74,.804,.785,.70,.735,.778,.721,.76],
    [.79,.82,.75,.83,.86,.868,.813,.789,.822,.76,.729],
    [.804,.87,.85,.897,.91,.933,.925,.86,.88,.815,.796]
  ]
  const colors=['#163345','#102438','#091729','#030917']
  profiles.forEach((profile,j)=>{
    const rng=randomStream(114+j*517)
    const ridge=[[0,profile[0]*h]]
    function split(x0,y0,x1,y1,depth) {
      if(!depth) {
        ridge.push([x1,y1])
        return
      }
      const t=.35+rng()*.3
      const y=lerp(y0,y1,t)+(rng()-.5)*Math.min(h*.054,(x1-x0)*.52)
      const x=lerp(x0,x1,t)
      split(x0,y0,x,y,depth-1)
      split(x,y,x1,y1,depth-1)
    }
    for(let n=1;n<profile.length;n++) {
      split((n-1)*w/10,profile[n-1]*h,n*w/10,profile[n]*h,7)
    }
    const shade=ctx.createLinearGradient(0,h*Math.min(...profile),0,h*(.87+j*.044))
    shade.addColorStop(0,colors[j])
    shade.addColorStop(1,'#02040c')
    ctx.fillStyle=shade
    ctx.beginPath()
    ctx.moveTo(0,h)
    for(const [x,y] of ridge) ctx.lineTo(x,y)
    ctx.lineTo(w,h)
    ctx.closePath()
    ctx.fill()
    // Broken light on steep east faces. Fade the reflected aurora into shadow.
    ctx.save()
    ctx.clip()
    const light=ctx.createLinearGradient(0,h*(.63+.05*j),0,h*(.82+.05*j))
    light.addColorStop(0,'#95f4df')
    light.addColorStop(1,'#5281a100')
    ctx.fillStyle=light
    for(let n=0;n<ridge.length-8;n+=4) {
      const [x,y]=ridge[n]
      const [end,bottom]=ridge[n+8]
      if(bottom<=y) continue
      ctx.globalAlpha=(.08+.18*rng())/(j+1)
      ctx.beginPath()
      ctx.moveTo(x,y-1)
      ctx.lineTo(end,bottom-1)
      ctx.lineTo(x-w*(.006+.024*rng()),bottom+h*(.02+.07*rng()))
      ctx.closePath()
      ctx.fill()
    }
    ctx.restore()
  })
}

// Foreground silhouettes are drawn once at display resolution.
function horizon(ctx,w,h,i,rng) {
  const m=Math.min(w,h)
  ctx.save()
  if(document.documentElement.dir==='rtl') {
    ctx.translate(w,0)
    ctx.scale(-1,1)
  }
  if(i===0) {
    // Lunar limb and engraved declination circles
    const x=-m*.24,y=h*.61,r=m*.39
    haze(ctx,x+r*.92,y-r*.34,r*.82,'#37cdff')
    for(let n=0;n<7;n++) arc(ctx,x,y,r*1.34+n*11,r*.72+n*9,-.82,'#9cdeff25')
    const g=ctx.createRadialGradient(x,y,0,x,y,r)
    for(const [at,c] of [[0,'#000005'],[.88,'#030613'],[.976,'#092039'],[.997,'#3a90ae'],[1,'#acfaff']]) g.addColorStop(at,c)
    ctx.fillStyle=g
    ctx.beginPath()
    ctx.arc(x,y,r,0,tau)
    ctx.fill()
    star(ctx,x+r*Math.cos(.34),y-r*Math.sin(.34),5,hues[i],7)
  } else if(i===1) {
    // Folded aurora, receding alpine ridges
    for(let x=0;x<w;x+=1.5) {
      const y=h*(.76+.073*Math.sin(8*x/w)+.027*Math.sin(24*x/w))
      const length=h*(.19+.11*rng()+.05*Math.sin(x*.034))
      const g=ctx.createLinearGradient(x,y-length,x,y)
      g.addColorStop(0,'#5c68ff00')
      g.addColorStop(.8,'#3de9bf20')
      g.addColorStop(.94,'#65ffc342')
      g.addColorStop(1,'#78f9b500')
      ctx.fillStyle=g
      ctx.fillRect(x,y-length,1.5,length)
    }
    mountains(ctx,w,h)
  } else if(i===2) {
    // Saturnian ring plane crossing the terminator
    const x=w-m*.025,y=h*.72,r=m*.228
    haze(ctx,x,y,2*r,'#ff8d51')
    function rings(start,end) {
      for(let n=0;n<210;n++) {
        if(n>117 && n<129) continue
        const radius=r*(1.28+n*.0064)
        ctx.globalAlpha=.035+rng()*.23
        arc(ctx,x,y,radius,radius*.166,-.51,n%4?'#ffcb97':'#fff1d9',start,end)
      }
      ctx.globalAlpha=1
    }
    rings(Math.PI,tau)
    const g=ctx.createRadialGradient(x+r*.44,y+r*.42,r*.35,x+r*.21,y+r*.19,r*1.29)
    for(const [at,c] of [[0,'#030510'],[.65,'#100e23'],[.84,'#6b3540'],[.97,'#e88f57'],[1,'#ffe6ba']]) g.addColorStop(at,c)
    ctx.fillStyle=g
    ctx.beginPath()
    ctx.arc(x,y,r,0,tau)
    ctx.fill()
    rings(0,Math.PI)
  } else {
    // Paired signal sources and their crossing wave fronts
    for(const [x,y,angle] of [[.06*w,h*.72,-.58],[.98*w,h*.34,.74]]) {
      haze(ctx,x,y,m*.48,'#cf4da1')
      for(let n=1;n<=16;n++) {
        ctx.globalAlpha=.42*(1-n/18)
        arc(ctx,x,y,m*n*.045,m*n*.022,angle,'#edb1fc')
      }
      ctx.globalAlpha=1
      star(ctx,x,y,5,'#ffc6f3',8)
    }
  }
  ctx.restore()
}

function skyMotion(ctx,w,h,i,t) {
  const m=Math.min(w,h)
  ctx.save()
  if(document.documentElement.dir==='rtl') {
    ctx.translate(w,0)
    ctx.scale(-1,1)
  }
  if(i===0) {
    // A satellite follows the fourth engraved arc, disappearing behind the limb.
    const phase=t*.109+.73, tilt=-.82
    const u=(m*.39*1.34+33)*Math.cos(phase)
    const v=(m*.39*.72+27)*Math.sin(phase)
    ctx.globalAlpha=clamp((Math.hypot(u,v)-m*.39)/14)
    star(ctx,-m*.24+u*Math.cos(tilt)-v*Math.sin(tilt),
      h*.61+v*Math.cos(tilt)+u*Math.sin(tilt),2.8,hues[i],4)
  } else if(i===1) {
    const glow=ctx.createLinearGradient(0,h*.38,0,h*.83)
    glow.addColorStop(0,'#9277ff00')
    glow.addColorStop(.78,'#65ffc452')
    glow.addColorStop(1,'#58d4ff00')
    ctx.strokeStyle=glow
    ctx.lineWidth=2
    // Interference between the two curtains travels along the ridgeline.
    for(let x=0;x<w;x+=2) {
      const u=x/w
      const y=h*(.735+.073*Math.sin(8*u)+.027*Math.sin(24*u))
      const fold=Math.sin(26*u+t*.48+Math.sin(u*21-t*.32)*2)
      ctx.globalAlpha=(.18+.12*fold+.06*Math.cos(120*u-t))*(.62+.35*Math.cos(u*tau))
      ctx.beginPath()
      ctx.moveTo(x,y)
      ctx.lineTo(x+14*fold,y-h*(.28+.06*fold))
      ctx.stroke()
    }
  } else if(i===2) {
    ctx.translate(w-m*.025,h*.72)
    ctx.rotate(-.51)
    for(let j=0;j<29;j++) {
      const radius=m*.228*(1.3+1.25*(j*.618%1))
      const angle=(j*2.4+t*(.042+.002*j))%tau
      const x=radius*Math.cos(angle),y=radius*.166*Math.sin(angle)
      if(y<0 && Math.hypot(x,y)<m*.228) continue
      ctx.globalAlpha=.68
      star(ctx,x,y,j%7===0?1.86:.94,hues[i])
    }
  } else {
    for(const [x,y,a] of [[.06*w,h*.72,-.58],[.98*w,h*.34,.74]]) {
      for(let j=0;j<3;j++) {
        const phase=(t*.052+j/3)%1
        ctx.globalAlpha=.36*Math.sin(Math.PI*phase)**2
        arc(ctx,x,y,m*.72*phase,m*.352*phase,a,hues[i])
      }
    }
  }
  ctx.restore()
}

let release=()=>{},returnTimer,discard=()=>{}
let chapterPlanes=[],arrive=null
export function scene({from,to,layer,duration:ms,reduced}) {
  clearTimeout(returnTimer)
  discard()
  const delay=reduced||reduce.matches?0:ms
  if(to==='hero') {
    if(delay) returnTimer=setTimeout(release,delay*.51)
    else release()
    return
  }
  release(delay*.51)
  const i=names.indexOf(to)
  const ground=document.createElement('div')
  ground.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:hidden'
  layer.append(ground)
  const sky=canvas(ground),front=canvas(layer),live=canvas(layer)
  const elements=[ground,front,live]
  chapterPlanes=elements
  if(delay) arrive?.(elements)
  arrive=null
  const rtl=document.documentElement
  const rng=randomStream(341+i)
  const dust=Array.from({length:105},()=>[rng(),rng(),rng(),rng()])
  let w,h,c,t=0,last=0,frame,worker,ready=false
  let destroyed=false
  ground.style.background='#01030a'
  sky.style.opacity='0'
  const animate=!reduced && !reduce.matches
  if(delay) for(const el of elements) {
    el.animate([{opacity:0},{opacity:0,offset:.4},{opacity:1,offset:.53},{opacity:1}],{duration:delay})
  }
  function develop() {
    if(ready || worker || document.hidden) return
    worker=new Worker(new URL('./emission.js',import.meta.url),{type:'module'})
    const factor=Math.min(1.2,Math.sqrt(560000/(w*h)))
    worker.postMessage({w:Math.round(w*factor),h:Math.round(h*factor),chapter:i+1})
    worker.onmessage=({data:{w,h,pixels}})=>{
      if(destroyed) return
      sky.width=w
      sky.height=h
      sky.getContext('2d').putImageData(new ImageData(pixels,w,h),0,0)
      sky.style.opacity='.73'
      if(animate && !reduce.matches) sky.animate([{opacity:0},{opacity:.73}],
        {duration:1250,easing:'cubic-bezier(.32,0,.32,1)'})
      ready=true
      worker.terminate()
      worker=null
    }
  }
  function draw() {
    c.clearRect(0,0,w+1,h+1)
    const [x,y,width]=anchor(w,h,i)
    for(const [u,v,s,p] of dust) {
      const px=((u*w+t*(1+s*3))%(w+24))-12
      c.globalAlpha=.47+.17*Math.sin(t*s+p*6)
      star(c,px,v*h,.43+s**4*1.38,p<.3?hues[i]:'#c2e5ff',s>.96?4:0)
    }
    c.globalAlpha=1
    skyMotion(c,w,h,i,t)
    haze(c,x,y,width*.71,hues[i])
    constellation(c,i,x,y+Math.sin(t*.26)*4,width,t)
    sky.style.transform='scale(1.09) translate('+3*Math.sin(t*.081+i)+'%,'+2.7*Math.cos(t*.063)+'%)'
  }
  function resize() {
    if(destroyed || document.hidden) return
    w=layer.clientWidth||innerWidth
    h=layer.clientHeight||innerHeight
    const fixed=size(front,w,h)
    c=size(live,w,h)
    const rand=randomStream(i*47+91)
    for(let n=0;n<w*h/315;n++) {
      fixed.globalAlpha=.18+rand()*.64
      fixed.fillStyle=n%7?'#e7ecff':'#ffe1bf'
      const d=.42+rand()**5*1.15
      fixed.fillRect(rand()*w,rand()*h,d,d)
    }
    fixed.globalAlpha=1
    horizon(fixed,w,h,i,rand)
    const shade=fixed.createRadialGradient(w*.5,h*.52,0,w*.5,h*.52,w*.58)
    shade.addColorStop(0,'#000310c7')
    shade.addColorStop(1,'#01050c22')
    fixed.fillStyle=shade
    fixed.fillRect(0,0,w,h)
    develop()
    draw()
  }
  function tick(now) {
    if(now-last>40) {
      if(last) t+=Math.min(.12,(now-last)/1000)
      last=now
      draw()
    }
    frame=requestAnimationFrame(tick)
  }
  function start() {
    cancelAnimationFrame(frame)
    last=0
    if(document.hidden) {
      worker?.terminate()
      worker=null
      return
    }
    resize()
    if(animate && !reduce.matches) frame=requestAnimationFrame(tick)
  }
  const locale=new MutationObserver(resize)
  locale.observe(rtl,{attributes:true,attributeFilter:['dir']})
  window.addEventListener('resize',resize)
  document.addEventListener('visibilitychange',start)
  reduce.addEventListener('change',start)
  start()
  release=(hold=0)=>{
    chapterPlanes=[]
    destroyed=true
    locale.disconnect()
    worker?.terminate()
    cancelAnimationFrame(frame)
    window.removeEventListener('resize',resize)
    document.removeEventListener('visibilitychange',start)
    reduce.removeEventListener('change',start)
    const remove=()=>elements.forEach(el=>el.remove())
    if(hold) {
      const timer=setTimeout(remove,hold)
      discard=()=>{clearTimeout(timer);remove()}
    } else remove()
    release=()=>{}
  }
}

let stopFlight=()=>{}
export function transit({from,to,layer,duration:ms,reduced}) {
  stopFlight()
  if(!ms || reduced || reduce.matches || from===to || document.hidden) return
  const back=to==='hero'
  const choice=back?from:to
  const index=names.indexOf(choice)
  const tone=hues[index]
  const el=canvas(layer)
  const w=layer.clientWidth||innerWidth,h=layer.clientHeight||innerHeight
  const ctx=size(el,w,h)
  const radius=Math.hypot(w,h)
  const home=document.querySelector('a[href="/#'+choice+'"] svg')?.getBoundingClientRect()
  const dock=anchor(w,h,index)
  const [px,py]=maps[index][0][[5,11,16,9][index]]
  const bearing=home?.width ? [home.left+home.width*px/220,home.top+home.height*py/145] : dock
  const origin=back?anchor(w,h,index):bearing
  const target=back?bearing:dock
  const rng=randomStream(1297+index)
  const rays=Array.from({length:570},()=>[rng()*tau,rng(),rng(),rng()])
  const start=performance.now()
  const animations=[]
  const bank=(origin[0]/w-.5)*-12
  const gas=document.querySelector('#gas')
  const veil=document.querySelector('#veil')
  const field=document.querySelector('#field')
  let raf

  // Rotate the line of sight first. Only after the guide star moves towards
  // the optical axis do near stars start passing the observer at speed.
  function camera(p) {
    const pull=ease(p/.385)
    const settle=ease((p-.59)/.41)
    const turn=Math.sin(pull*Math.PI)
    const dx=origin[0]-w*.5,dy=origin[1]-h*.5
    return [w*.5+dx*(1-pull)-dy*.12*turn+(target[0]-w*.5)*settle,
            h*.5+dy*(1-pull)+dx*.12*turn+(target[1]-h*.5)*settle]
  }
  function play(node,keys) {
    if(!node?.animate) return
    animations.push(node.animate(keys,{duration:ms,fill:'none'}))
  }
  function steer(node,depth,arriving,point) {
    const aim=arriving?target:origin
    const keys=[]
    for(let n=0;n<=16;n++) {
      const p=arriving ? .5+n/32:n/32
      const [x,y]=camera(p)
      const u=arriving?1-p:p
      const advance=ease(u/.45)
      const zoom=(.16*advance+1.45*(u/.5)**3)*depth
      const tx=(x-aim[0])*depth
      const ty=(y-aim[1])*depth
      const roll=bank*Math.sin(advance*Math.PI)*depth
      if(point) {
        // Apply the same displacement to the whole chart. Its linework
        // dissolves before acceleration, leaving the sky to carry the flight.
        const shiftX=tx+(point[0]-aim[0])*zoom
        const shiftY=ty+(point[1]-aim[1])*zoom
        keys.push({offset:p,translate:shiftX+'px '+shiftY+'px',opacity:1-ease((u-.15)/.19)})
      } else {
        const sx=tx+(w*.5-aim[0])*zoom
        const sy=ty+(h*.5-aim[1])*zoom
        // Allow for the banked viewport's corners on portrait screens.
        const extra=Math.abs(Math.sin(roll*Math.PI/180))
        const coverX=(2*Math.abs(sx)+(h+2*Math.abs(sy))*extra)/w
        const coverY=(2*Math.abs(sy)+(w+2*Math.abs(sx))*extra)/h
        const expansion=depth===1 && node!==field
          ? zoom : Math.max(zoom,coverX,coverY)
        keys.push({offset:p,translate:sx+'px '+sy+'px',scale:String(1+expansion),rotate:roll+'deg'})
      }
    }
    play(node,keys)
  }
  function moveChapter(nodes,arriving) {
    nodes.forEach((node,i)=>steer(node,[.53,.8,1][i],arriving))
  }
  if(from!=='hero') moveChapter(chapterPlanes,false)
  if(!back) arrive=nodes=>moveChapter(nodes,true)
  if(from==='hero'||back) {
    steer(gas,.48,back)
    steer(veil,.75,back)
    steer(field,1,back)
    for(const link of document.querySelectorAll('body > main nav a,body > main .signature')) {
      const box=link.getBoundingClientRect()
      steer(link,1,back,[box.left+box.width/2,box.top+box.height/2])
    }
    const fade=[{opacity:1,offset:0},{opacity:0,offset:.18},{opacity:0,offset:1}]
    play(document.querySelector('body > main header'),back?[{opacity:0},{opacity:0,offset:.82},{opacity:1}]:fade)
  }

  function finish() {
    cancelAnimationFrame(raf)
    document.removeEventListener('visibilitychange',finish)
    reduce.removeEventListener('change',finish)
    for(const animation of animations) animation?.cancel()
    arrive=null
    el.remove()
    stopFlight=()=>{}
  }
  stopFlight=finish
  document.addEventListener('visibilitychange',finish)
  reduce.addEventListener('change',finish)
  function flight(now) {
    const p=clamp((now-start)/ms)
    if(p>=1 || !el.parentNode) return finish()
    const cover=ease((p-.245)/.19)*ease((.79-p)/.21)
    const speed=ease((p-.125)/.35)*ease((.95-p)/.38)
    const [x,y]=camera(p)
    const [oldX,oldY]=camera(p-.024)
    ctx.clearRect(0,0,w+1,h+1)
    ctx.save()
    ctx.globalAlpha=cover
    ctx.fillStyle='#010512'
    ctx.fillRect(0,0,w+1,h+1)
    ctx.translate(x,y)
    ctx.rotate(bank*.018*Math.sin(Math.PI*p))
    // Carry the actual cloud exposures through the cut at two depths.
    if(cover>0) {
      ctx.globalCompositeOperation='screen'
      for(const cloud of [gas,veil]) {
        if(!cloud?.width || !cloud.height) continue
        const near=cloud===veil
        const scale=2+ease((p-.245)/.54)*(near?5:2.4)
        ctx.globalAlpha=cover*(near ? .68:.52)
        const left=Math.max(x+.09*h,Math.min(w*(scale-1)+x-.09*h,origin[0]*scale))
        const top=Math.max(y+.09*w,Math.min(h*(scale-1)+y-.09*w,origin[1]*scale))
        ctx.drawImage(cloud,-left,-top,w*scale,h*scale)
      }
      ctx.globalCompositeOperation='source-over'
    }
    ctx.globalAlpha=speed
    haze(ctx,0,0,radius*.58,tone)
    // Project a volume of stars. Perspective makes the nearby trails
    // traverse the frame faster, including lateral motion during steering.
    const dist=1.82*ease((p-.105)/.855)
    for(const [angle,z,strength,tint] of rays) {
      const depth=1-((z+dist)%1)
      const r=radius*(.022+.16*strength)/(.045+depth)
      if(r>radius) continue
      const tail=r*(.012+.05*speed)/(.145+depth)
      const dx=Math.cos(angle),dy=Math.sin(angle)
      const curl=.052*speed*(strength-.5)
      ctx.globalAlpha=ease(p/.16)*ease((1-p)/.21)*(.14+.86*tint)*ease((1-depth)*3)
      ctx.strokeStyle=tint>.59?tone:tint>.25?'#f4f1de':'#8ba5ff'
      ctx.lineWidth=.5+strength*(1-depth)*1.65
      ctx.beginPath()
      ctx.moveTo(dx*r,dy*r)
      ctx.lineTo(dx*(r-tail)+(oldX-x)*strength-dy*r*curl,dy*(r-tail)+(oldY-y)*strength+dx*r*curl)
      ctx.stroke()
    }
    ctx.restore()
    const flash=Math.exp(-((p-.542)**2)/.005)
    ctx.globalAlpha=ease(p/.085)*ease((1-p)/.22)
    star(ctx,x,y,2+speed*4+flash*radius*.063,tone,6)
    ctx.globalAlpha=1
    raf=requestAnimationFrame(flight)
  }
  flight(start)
}
