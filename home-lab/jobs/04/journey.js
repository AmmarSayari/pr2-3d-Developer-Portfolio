import { fbm, noise } from './terminator.js'

export const duration=1500
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const tau=2*Math.PI
const {sin,cos,exp,max,min,sqrt,abs}=Math
const fit=x=>max(0,min(1,x))
const languageKey='amar9dev.portfolio.language.v1'

// The section frame shares the language preference with Home. Reflect the
// artwork as one unit so the atmosphere, relays and shading stay registered.
function orient(host){
  const root=document.documentElement
  const face=rtl=>{host.style.transform=rtl?'scaleX(-1)':'none'}
  const sync=()=>face(root.dir==='rtl'||root.lang==='ar')
  sync()
  try{
    const stored=localStorage.getItem(languageKey)
    if(stored)face(stored==='ar')
  }catch{}
  function storage(event){
    if(event.key===languageKey)face(event.newValue==='ar')
  }
  const observer=new MutationObserver(sync)
  observer.observe(root,{attributes:true,attributeFilter:['lang','dir']})
  addEventListener('storage',storage)
  return ()=>{
    observer.disconnect()
    removeEventListener('storage',storage)
  }
}
function randomStream(seed){
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
}
function canvas(parent,w,h){
  const el=document.createElement('canvas')
  el.width=w
  el.height=h
  el.setAttribute('aria-hidden','true')
  el.style.cssText='position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none'
  parent.append(el)
  return el.getContext('2d')
}
function glow(g,x,y,r,color){
  const gradient=g.createRadialGradient(x,y,0,x,y,r)
  gradient.addColorStop(0,color)
  gradient.addColorStop(.18,color.slice(0,7)+'55')
  gradient.addColorStop(1,color.slice(0,7)+'00')
  g.fillStyle=gradient
  g.fillRect(x-r,y-r,r*2,r*2)
}
function stars(g,w,h,rand){
  for(let i=0;i<w*h/285;i++){
    const x=w*rand(),y=h*rand(),power=rand()**8
    const size=.42+power*.96
    g.fillStyle=rand()>.72?'#bee0ff':'#fff2d6'
    g.globalAlpha=.22+.47*rand()
    g.fillRect(x,y,size,size)
    if(power>.77)glow(g,x,y,6*power,'#cbeeff84')
  }
  g.globalAlpha=1
}

// Coordinates are normalized to the image. A single light field is cached for
// each viewpoint; only the camera and the foreground layer move during flight.
function* terrain(g,w,h,to,rand){
  const image=g.createImageData(w,h),data=image.data
  const dawn=to==='education', aurora=to==='experience', ocean=to==='contact'
  // Braided estuary seen from above the waterfront.
  const river=y=>.77+.092*sin(7*y-.48)-.08*y
  const span=y=>.014+.07*y*y+.085*max(0,y-.56)
  const coast=y=>.79-.20*y+.044*sin(y*12)+.018*sin(y*37)+.016*noise(5,y*49)
  for(let i=0;i<w;i++){
    if(i%16===0)yield
    const x=i/w
    const ridge=dawn?.32+.135*(x-.83)**2:1.04-.87*x+.36*(x-.72)**2
    const fold=.047*sin(12*x)+.015*sin(34*x)+.012*noise(x*73,1)
    const rays=.35+.65*noise(x*132,3)
    for(let j=0;j<h;j++){
      const y=j/h,k=4*(j*w+i)
      const d=y-ridge
      let r=1,b=8,a=4
      if(dawn){
        const air=exp(-abs(d)*9)
        const sun=exp(-((x-.86)**2)*24)
        r+=air*(38+117*sun)
        a+=air*(62+51*sun)
        b+=air*(95-19*sun)
        if(d>0){
          const z=sqrt(d)
          const f=fbm(x*8,z*15)
          const roll=fbm(x*24+f*3,z*45+f*2)
          const cloud=fit((f+.48*roll-.51)*2.5)
          const light=cloud*(.48+roll)*exp(-d*3)
          r=r*.33+light*(47+sun*149)
          a=a*.4+light*(65+sun*68)
          b=b*.55+light*(88+sun*16)
        }
      }else if(aurora){
        const limb=exp(-abs(d)*74)*115+exp(-abs(d)*13)*49
        const distance=d+.082+fold
        const curtain=exp(-abs(distance)*(distance<0?12:90))*rays*(.4+.55*sin(x*7)**2)
        r+=limb*.26+curtain*18
        a+=limb*.82+curtain*148
        b+=limb*1.6+curtain*110
        if(d>0){
          const sheet=max(0,fbm(x*13,sqrt(d)*16)-.34)*exp(-d*4)
          r+=sheet*73
          a+=sheet*104
          b+=sheet*140
        }
      }else if(ocean){
        const f=fbm(x*27,y*30)
        const land=x-coast(y)+.032*(f-.5)
        const water=exp(-abs(land)*14)
        if(land>0){
          const l=f*f*39
          r+=l*1.2
          a+=l
          b+=l*.74
          const roads=abs(sin(x*158+y*46))<.25||abs(sin(y*218-x*62))<.24
          const district=fit((noise(18*x,15*y)-.23)*1.9)
          const strength=district*exp(-land*9)
          const city=strength*(24+135*(roads?1:.12)*rand()**2)
          r+=city*1.75
          a+=city
          b+=city*.36
        }else{
          a+=water*f*69
          b+=water*f*89+7
        }
      }else{
        const f=fbm(x*21,y*26)
        const u=x-river(y)
        const width=span(y)
        const fork=abs(u+.22*sin(4*y)*y)-.022*y
        const island=.52*width-abs(u-.016*sin(27*y))-.068*abs(y-.62)
        const water=min(max(abs(u)-width,island),fork)+.032*(f-.52)
        if(water<0){
          const shallows=exp(water*107)*(.68+f)
          const glint=exp(-80*(y-.22)**2)*rand()
          r+=5+shallows*16+glint*26
          a+=31+shallows*92+glint*43
          b+=54+shallows*94+glint*58
        }else{
          const angle=noise(Math.floor(x*7),Math.floor(y*9))*1.37
          const ns=x*w*cos(angle)-y*h*sin(angle)
          const ew=y*h*cos(angle)+x*w*sin(angle)
          const road=min(abs(sin(ns*.26)),abs(sin(ew*.32)))<.19
          const avenue=min(abs(sin(ns*.065)),abs(sin(ew*.08)))<.061
          const district=fit((noise(x*15,y*19)-.25)*2.7)*exp(-water*10)
          const lights=(road?rand()**2*115:rand()**6*37)+(avenue?67:0)
          const buildings=f*25+rand()*14
          r+=buildings+lights*district
          a+=buildings*1.16+lights*district*.82
          b+=buildings*1.32+lights*district*.46
        }
      }
      data[k]=r
      data[k+1]=a
      data[k+2]=b
      data[k+3]=255
    }
  }
  g.putImageData(image,0,0)
  if(ocean){
    for(let i=0;i<46;i++){
      const y=rand()
      const x=coast(y)+rand()**2*.15+.015
      glow(g,x*w,y*h,6+rand()*21,'#ffaf4566')
      g.fillStyle='#ffdf98'
      for(let n=0;n<25;n++)g.fillRect(x*w+rand()*20-10,y*h+rand()*14-7,rand()*1.5,1)
    }
  }else if(to==='projects'){
    for(const y of [.119,.274,.481,.664]){
      const x=river(y),len=span(y)*1.56
      g.save()
      g.translate(w*x,h*y)
      g.rotate(y>.3?-.24:.14)
      g.fillStyle='#081421'
      g.fillRect(-w*len,-2,w*len*2,5)
      g.fillStyle='#fbcb87'
      g.fillRect(-w*len,-1,w*len*2,1)
      for(let i=-w*len;i<w*len;i+=6)g.fillRect(i,1,1.4,1.3)
      g.restore()
    }
  }else{
    g.save()
    g.beginPath()
    if(dawn)g.rect(0,0,w,h*.32)
    else if(aurora){g.moveTo(0,0);g.lineTo(w,0);g.lineTo(w,h*.17);g.lineTo(0,h*1.04)}
    g.clip('evenodd')
    stars(g,w,h,rand)
    g.restore()
  }
  if(dawn){
    const x=w*.86,y=h*.32
    glow(g,x,y,h*.22,'#ffb361ef')
    glow(g,x,y,h*.073,'#fff6ceff')
    g.fillStyle='#fff2c6'
    g.beginPath()
    g.arc(x,y,h*.013,Math.PI,tau)
    g.fill()
  }
}

// Wisps, field lines, relay tracks and ground transmissions.
function foreground(g,w,h,to,rand){
  if(to==='education'||to==='projects'){
    for(let n=0;n<390;n++){
      const x=rand()*w,y=(to==='projects'?rand():.4+rand()*.59)*h
      g.save()
      g.translate(x,y)
      g.scale(1,.14)
      g.globalAlpha=.09*rand()
      glow(g,0,0,w*(.03+.12*rand()),'#ffe4b964')
      g.restore()
    }
  }else if(to==='experience'){
    for(let n=0;n<88;n++){
      const x=w*(.46+rand()*.54)
      const y=h*(.98-.87*x/w+.043*sin(12*x/w))
      g.save()
      g.translate(x,y)
      g.transform(1,0,-.31,1,0,0)
      const ray=g.createLinearGradient(0,-h*.27,0,0)
      ray.addColorStop(0,'#63ffcf00')
      ray.addColorStop(.91,'#72ffcf1c')
      ray.addColorStop(1,'#21c7ff00')
      g.fillStyle=ray
      g.fillRect(0,-h*.27,w*(.002+rand()*.016),h*.27)
      g.restore()
    }
  }else{
    g.translate(w*.78,h*.61)
    g.rotate(-.36)
    const rad=min(w*.27,h*.32)
    for(let i=0;i<4;i++){
      const rx=rad*(.18+i*.42)
      const ry=rx*.7
      g.strokeStyle='#ffc36f62'
      g.lineWidth=.85
      g.beginPath()
      g.ellipse(0,0,rx,ry,0,0,tau)
      g.stroke()
      const theta=i*1.37
      const x=rx*cos(theta),y=ry*sin(theta)
      glow(g,x,y,12,'#9fefffdf')
      g.fillStyle='#cfffff'
      g.fillRect(x-1.5,y-1.5,3,3)
    }
  }
}

let current,pending,swap,depart
function build(layer,to,quiet,preflight){
  const host=document.createElement('div')
  host.style.cssText='position:absolute;inset:0;overflow:hidden;isolation:isolate;pointer-events:none;background:#010409'
  host.setAttribute('aria-hidden','true')
  const disconnect=orient(host)
  host.style.visibility=preflight?'hidden':'visible'
  layer.append(host)
  const shade=document.createElement('div')
  shade.style.cssText='position:absolute;inset:0;background:radial-gradient(ellipse 65% 53% at 12% 27%,#000510b3,transparent),linear-gradient(90deg,#00071363,transparent 72%),linear-gradient(0deg,#00081370,transparent 55%)'
  const still=quiet||reduce.matches
  let delay,chunk,animations=[],finish
  function draw(staged=false){
    if(document.hidden)return
    clearTimeout(chunk)
    for(const effect of animations)effect.cancel()
    animations=[]
    host.replaceChildren()
    const ratio=min(1.45,1230/innerWidth,1050/innerHeight,sqrt(760000/(innerWidth*innerHeight)))
    const w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio)
    const rand=randomStream(5832)
    const base=canvas(host,w,h),front=canvas(host,w,h)
    const pixels=terrain(base,w,h,to,rand)
    finish=(incremental)=>{
      const until=performance.now()+7
      while(!pixels.next().done){
        if(incremental && performance.now()>=until){
          chunk=setTimeout(()=>{if(!document.hidden)finish(true)},0)
          return
        }
      }
      finish=null
      decorate(front,w,h,rand)
    }
    finish(staged)
  }
  function decorate(front,w,h,rand){
    const base=host.firstElementChild
    foreground(front,w,h,to,rand)
    host.append(shade)
    if(still)return
    const move=(el,frames,ms)=>animations.push(el.animate(frames,{duration:ms,iterations:Infinity,direction:'alternate',easing:'ease-in-out'}))
    move(base,[{transform:'scale(1.07) translate(3%,1%)'},{transform:'scale(1.07) translate(-3%,-1%)'}],49000)
    const radio=to==='contact'
    front.canvas.style.transformOrigin=radio?'78% 61%':'50% 50%'
    move(front.canvas,radio?[{transform:'scale(.68)',opacity:.3},{transform:'scale(1.16)',opacity:1}]:
      [{transform:'translate(-6%,1%)',opacity:.54},{transform:'translate(6%,-2%)',opacity:1}],radio?7300:14700)
  }
  const resize=()=>{clearTimeout(delay);delay=setTimeout(draw,190)}
  function visibility(){
    if(!document.hidden&&!host.childElementCount)draw()
    if(!document.hidden&&finish){clearTimeout(chunk);finish(false)}
    for(const a of animations)document.hidden||reduce.matches?a.pause():a.play()
  }
  addEventListener('resize',resize)
  document.addEventListener('visibilitychange',visibility)
  reduce.addEventListener('change',visibility)
  draw(preflight)
  function show(){
    if(finish&&!document.hidden){clearTimeout(chunk);finish(false)}
    host.style.visibility='visible'
  }
  function remove(){
    disconnect()
    for(const a of animations)a.cancel()
    clearTimeout(delay)
    clearTimeout(chunk)
    removeEventListener('resize',resize)
    document.removeEventListener('visibilitychange',visibility)
    reduce.removeEventListener('change',visibility)
    host.remove()
  }
  function hide(){
    host.style.visibility='hidden'
    for(const effect of animations)effect.pause()
  }
  return {show,hide,remove,host}
}
export function scene({from,to,layer,duration:ms,reduced}){
  clearTimeout(swap)
  clearTimeout(depart)
  pending?.remove()
  const time=reduced||reduce.matches?0:ms
  pending=to==='hero'?null:build(layer,to,reduced,!!time)
  const replace=()=>{
    current?.remove()
    current=pending
    pending=null
    current?.show()
  }
  if(!time)replace()
  else {
    if(to==='hero')depart=setTimeout(()=>current?.hide(),time*.47)
    swap=setTimeout(replace,to==='hero'?time:time*.47)
  }
}

// A flight path is defined by the actual beacon layout, including its narrow
// screen arrangement. The destination frame manages the content crossfade.
function bearing(id){
  const pin=document.querySelector('main nav a[href="/#'+id+'"] i')
  if(!pin)return [.5,.24]
  const rect=pin.getBoundingClientRect()
  return [(rect.left+rect.width/2)/innerWidth,(rect.top+rect.height/2)/innerHeight]
}

// Warm the reusable texture in short tasks, never in a flight frame. Publish
// only complete pixels; a cold launch can already fly on the gradient below.
let mist,preparing
function prepareClouds(){
  if(mist||preparing||document.hidden||reduce.matches)return
  preparing=true
  const texture=document.createElement('canvas')
  const w=texture.width=448,h=texture.height=256
  const c=texture.getContext('2d'),image=c.createImageData(w,h)
  const p=image.data
  let row=0
  function schedule(){
    if(typeof requestIdleCallback==='function')requestIdleCallback(bake,{timeout:60})
    else setTimeout(bake,8)
  }
  function bake(){
    if(document.hidden||reduce.matches){
      preparing=false
      return
    }
    const until=performance.now()+3
    do{
      const y=row++
      for(let x=0;x<w;x++){
        const u=x/w,v=y/h,i=(x+y*w)*4
        const f=fbm(u*5,v*6)
        const turbulence=fbm(u*18+f*2,v*16+f)
        const light=fit((f*.62+turbulence*.38-.21)*1.94)**1.8
        p[i]=13+light*207
        p[i+1]=34+light*204
        p[i+2]=60+light*193
        p[i+3]=255
      }
    }while(row<h&&performance.now()<until)
    if(row<h)return schedule()
    c.putImageData(image,0,0)
    mist=texture
    preparing=false
  }
  schedule()
}
prepareClouds()

// The opaque base and cloud canvas composite as one layer. Its opacity must
// not depend on canvas paints or on an estimated time for the frame swap.
function atmosphere(layer,tint){
  const plane=document.createElement('div')
  plane.setAttribute('aria-hidden','true')
  plane.style.cssText=`position:absolute;inset:0;overflow:hidden;pointer-events:none;
    isolation:isolate;opacity:0;will-change:opacity;
    background:radial-gradient(ellipse at 55% 32%,${tint}88,transparent 55%),
    radial-gradient(ellipse at 24% 54%,#9bb9d4,transparent 63%),
    linear-gradient(165deg,#193857,#537798 48%,#193550);`
  layer.append(plane)
  return plane
}

let cancelFlight
export function transit({from,to,layer,duration:ms,reduced}){
  cancelFlight?.()
  if(reduced||reduce.matches||!ms)return
  const start=performance.now()
  const home=document.querySelector('body > main')
  const outbound=from==='hero', returning=to==='hero'
  const [x,y]=bearing(returning?from:to)
  const [previousX]=bearing(from)
  const side=outbound?x-.5:returning?.5-x:x-previousX
  const roll=side*24
  const dx=(.5-x)*innerWidth,dy=(.5-y)*innerHeight
  const scale=min(1,1320/innerWidth,980/innerHeight)
  const w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale)
  prepareClouds()
  const tint=to==='education'?'#ffbc71':to==='experience'?'#50e4bb':to==='contact'?'#f8aa52':'#4fc4ff'
  const plane=atmosphere(layer,tint)
  const g=canvas(plane,w,h)
  if(mist)g.drawImage(mist,0,0,w,h)
  const effects=[]
  let frame,landed=false,stopped=false
  if(outbound||returning)home.setAttribute('data-flying','')
  const animate=(node,frames,opts)=>{
    if(node)effects.push(node.animate(frames,{fill:'none',...opts}))
  }
  animate(plane,[{opacity:0},{opacity:1}],{
    delay:ms*.135,duration:ms*.265,easing:'ease-in-out',fill:'forwards'
  })
  // Translate the chosen surface point onto the optical axis before pitching
  // down. Individual CSS transforms preserve the scene's live drift and RTL.
  const camera=outbound?home:current?.host
  const aim=outbound?[dx,dy]:[-side*innerWidth*.29,returning?innerHeight*.17:-innerHeight*.12]
  const origin=outbound?x*100+'% '+y*100+'%':'50% 50%'
  const pose=(f,z,bank,pitch)=>({
    transformOrigin:origin,translate:aim[0]*f+'px '+aim[1]*f+'px',
    rotate:bank+'deg',scale:String(z),
    ...(outbound?{transform:'perspective('+innerHeight*1.8+'px) rotateX('+pitch+'deg)'}:{})
  })
  animate(camera,[
    {...pose(0,1,0,0),offset:0,easing:'ease-in'},
    {...pose(outbound?.19:.52,outbound?1.77:1.45,roll*.42,6),offset:.43,easing:'cubic-bezier(.39,.16,.69,.65)'},
    {...pose(1,outbound?5.3:2.45,roll,15),offset:1}
  ],{duration:ms*.52})
  if(outbound){
    for(const node of home.querySelectorAll('.intro,header,nav a span,#links')){
      animate(node,[{opacity:1},{opacity:0,offset:.5},{opacity:0}],{duration:ms*.52})
    }
    for(const pin of home.querySelectorAll('nav a i')){
      const chosen=pin.parentElement.hash==='#'+to
      animate(pin,[{opacity:1},{opacity:chosen?1:0,offset:.28},{opacity:0,offset:.73},{opacity:0}],{duration:ms*.52})
    }
    animate(home.querySelector('#sat'),[
      {translate:'0 0'},{translate:dx*.44+'px -36vh'}
    ],{duration:ms*.49,easing:'ease-in'})
    animate(home.querySelector('#vapor'),[
      {translate:'0 0'},{translate:dx*.18+'px 14vh'}
    ],{duration:ms*.5,easing:'ease-in'})
  }
  function handoff(){
    if(!plane.isConnected||reduce.matches)return stop()
    if(landed||document.documentElement.dataset.chapter!==to)return
    const destination=returning?home:current?.host
    if(!destination)return
    landed=true
    // The host changes data-chapter when it actually swaps. Its 750 ms
    // arrival interval starts then, even if the main thread missed midpoint.
    const t=min(.56,max(.5,(performance.now()-start)/ms))
    animate(plane,[{opacity:1},{opacity:0}],{
      delay:ms*.065,duration:ms*.28,easing:'ease-in-out',fill:'both'
    })
    const remaining=ms*(1-t)
    const bank=-roll*.63
    const approach=returning?dx*.73:-side*innerWidth*.22
    const vertical=returning?dy*.69:innerHeight*.16
    animate(destination,[
      {translate:approach+'px '+vertical+'px',rotate:bank+'deg',scale:returning?'4.2':'1.75',
        transformOrigin:returning?origin:'50% 50%'},
      {translate:'0px 0px',rotate:'0deg',scale:'1',transformOrigin:returning?origin:'50% 50%'}
    ],{duration:remaining,easing:'cubic-bezier(.13,.72,.35,1)'})
    const near=returning?home.querySelector('#sat'):destination.querySelectorAll('canvas')[1]
    animate(near,[{translate:approach*.65+'px -20vh'},{translate:'0px 0px'}],
      {duration:remaining,easing:'cubic-bezier(.18,.6,.32,1)'})
  }

  const observer=new MutationObserver(handoff)
  function stop(){
    if(stopped)return
    stopped=true
    observer.disconnect()
    cancelAnimationFrame(frame)
    home.removeAttribute('data-flying')
    for(const effect of effects)effect.cancel()
    plane.remove()
    document.removeEventListener('visibilitychange',visibility)
    reduce.removeEventListener('change',handoff)
    cancelFlight=null
  }
  function visibility(){
    cancelAnimationFrame(frame)
    if(!document.hidden)frame=requestAnimationFrame(paint)
  }
  const smooth=n=>fit(n)**2*(3-2*fit(n))
  let lastDraw=0
  function paint(now){
    const t=fit((now-start)/ms)
    if(!plane.isConnected||reduce.matches)return stop()
    if(t>=.91)return
    if(t>.1&&mist&&now-lastDraw>=16){
      lastDraw=now
      // Scan lines map two depths of cloud onto a banking perspective plane.
      // The foreground streams past faster than the distant cloud tops.
      const texture=mist
      const p=smooth((t-.13)/.73)
      const direction=returning?-1:1
      g.save()
      g.translate(w*.5,h*.5)
      g.rotate((1-2*p)*roll*.012)
      g.fillStyle='#102b46'
      g.fillRect(-w,-h,w*2,h*2)
      for(let pass=0;pass<2;pass++){
        g.globalAlpha=pass?.43:1
        g.globalCompositeOperation=pass?'screen':'source-over'
        const bands=90
        const height=h*1.9/bands
        for(let i=0;i<bands;i++){
          const depth=i/bands
          const perspective=1/(1.1+depth*1.65)
          const sw=(pass?220:290)*perspective
          const sx=(448-sw)*(.5+(p-.5)*side*(pass?1.18:.81))
          const sy=17+depth*depth*106+(direction>0?1-p:p)*(pass?125:80)
          g.drawImage(texture,sx,sy,sw,1+depth*2, -w*.92,-h*.95+i*height,w*1.84,height+1)
        }
      }
      g.globalAlpha=.66
      glow(g,(.5-p)*side*w,-.18*h,h*.91,tint+'d9')
      g.restore()
    }
    frame=requestAnimationFrame(paint)
  }
  cancelFlight=stop
  // The host clears its FX layer at completion. Observe that removal instead
  // of relying on a final animation frame (which a hidden tab may never get).
  observer.observe(layer,{childList:true})
  observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-chapter']})
  reduce.addEventListener('change',handoff)
  document.addEventListener('visibilitychange',visibility)
  visibility()
}
