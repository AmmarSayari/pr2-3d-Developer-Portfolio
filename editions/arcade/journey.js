import {shuttle,starfield} from './orbit.js'

import { soundTravel } from '../sound.js'
export const duration=1250
const {round,sin,cos,PI}=Math
const palette={
  education:['#87efff','#153854','#256486'],
  experience:['#ffbe65','#492941','#ad5141'],
  projects:['#73ffbd','#073642','#14736a'],
  contact:['#ff96b1','#43234d','#c25566'],
  hero:['#70efff','#092139','#236184']
}
const reducedQuery=matchMedia('(prefers-reduced-motion: reduce)')
function canvas(layer){
  const c=document.createElement('canvas')
  c.setAttribute('aria-hidden','true')
  c.style.cssText='position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;pointer-events:none'
  layer.replaceChildren(c)
  return c
}
function size(c){
  const unit=Math.max(1.55,c.clientWidth/505,c.clientHeight/410)
  c.width=Math.max(1,round(c.clientWidth/unit))
  c.height=Math.max(1,round(c.clientHeight/unit))
  c.getContext('2d').imageSmoothingEnabled=false
}
function build(c,key){
  size(c)
  const W=c.width,H=c.height,ctx=c.getContext('2d')
  const [light,mid,edge]=palette[key],ink='#040b18',steel='#263854',white='#f4f1de'
  let seed=1215+key.length
  const rnd=(n=1)=>n*((seed=seed*16807%2147483647)/2147483647)
  function buffer(){
    const b=document.createElement('canvas')
    b.width=W;b.height=H
    return b.getContext('2d')
  }
  let g=buffer()
  const sky=g.canvas
  function box(x,y,w,h,color=ink){
    g.fillStyle=color
    g.fillRect(round(x),round(y),round(w),round(h))
  }
  function line(x,y,u,v,color,n=1){
    const steps=Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y)))||1
    for(let i=0;i<=steps;i++)box(x+(u-x)*i/steps,y+(v-y)*i/steps,n,n,color)
  }
  function glow(x,y,r,color){
    const grad=g.createRadialGradient(x,y,0,x,y,r)
    grad.addColorStop(0,color)
    grad.addColorStop(1,color.slice(0,7)+'00')
    box(x-r,y-r,2*r,2*r,grad)
  }
  function wash(y,h,...colors){
    const grad=g.createLinearGradient(0,y,0,y+h)
    colors.forEach((color,i)=>grad.addColorStop(i/(colors.length-1),color))
    box(0,y,W,h,grad)
  }
  function disk(x,y,r,color){
    for(let j=-r;j<=r;j++){
      const dx=round(Math.sqrt(r*r-j*j))
      box(x-dx,y+j,2*dx+1,1,color)
    }
  }
  function tower(x,y,h){
    for(let i=0;i<h;i+=6){
      const w=1+Math.floor(i/12)
      box(x-w,y-h+i,2*w+1,1,steel)
      line(x-w,y-h+i,x+w,y-h+i+6,steel)
      line(x+w,y-h+i,x-w,y-h+i+6,steel)
    }
    box(x,y-h-6,1,h+6,steel)
    box(x,y-h-7,1,2,light)
    glow(x,y-h-7,6,light+'99')
  }
  wash(0,H,'#000205','#060c1a',mid,edge)
  for(let i=0;i<80;i++){
    const x=rnd(W)
    glow(x,H*(.16+.6*x/W)+rnd(35),rnd(40)+12,light+'09')
  }
  const stars=starfield(ctx,W,H,rnd)
  const desktop=c.clientWidth>=1024
  // Keep the entire disc below the identity bar, including when mirrored.
  const R=round(Math.min(W*(desktop?.067:.06),H*.098))
  const planetX=round(W*(key==='projects'?.886:.91))
  const planetY=round(Math.max(H*.17,R+H*98/Math.max(1,c.clientHeight)))
  const ship=shuttle()
  const motes=Array.from({length:45},()=>[rnd(W),rnd(H),rnd(1)])
  g=buffer()
  const foreground=g.canvas
  let animate=()=>{}
  let phoneHighlight
  const local=key==='education'||key==='experience'
  const phone=c.clientWidth<768
  if(local){
    // Both views use a low sun and diminishing detail toward the horizon.
    const campus=key==='education'
    const horizon=round(H*(campus?.40:phone?.265:.335))
    const cream='#ffe8bb',gold='#ffc477'
    function palm(x,y,h,lean=1,near=false){
      const dx=round(h*.075)*lean,top=y-h
      const trunk=Math.max(1,round(h*.056))
      for(let j=0;j<h;j++){
        const u=x+dx*(1-(j/h)**1.6)
        box(u,top+j,trunk+1,1,near?'#101622':'#382332')
        if(j%4!==0)box(u,top+j,1,1,near?'#72443c':'#aa674a')
      }
      for(const d of [-1,1])for(let f=0;f<6;f++){
        const reach=h*[.13,.25,.36,.4,.32,.22][f]*(.85+rnd(.25))
        for(let i=0;i<reach;i++){
          const t=i/reach
          const v=top+h*((f*.11-.29)*t-.125*sin(t*PI))
          const u=x+dx+d*i
          const len=1+sin(t*PI)*h*.085
          box(u,v,1,i%4===1?len*.46:len,near?'#061923':campus?'#123a3d':'#352b35')
          if(i%3!==0)box(u,v,1,1,near?'#164148':campus?'#50755b':'#735144')
        }
      }
    }
    function lamp(x,y,h){
      box(x,y-h,1,h,'#222033')
      box(x-2,y-h,5,1,'#563844')
      box(x-1,y-h+1,3,1,'#ffe9ad')
      glow(x,y-h+1,6,'#ffb45991')
    }
    // The sky is cached separately, so drifting stars stay behind the buildings.
    g=sky.getContext('2d')
    wash(0,horizon+2,...(campus?['#031227','#0d425d','#358599','#ffbc83']:
      ['#031028','#122b5c','#474380','#bb6784','#ffac76']))
    const sx=W*(campus?(!phone&&W/H<1.55?.195:.32):phone?.213:.538),sy=horizon*(campus?.64:.65)
    glow(sx,sy,horizon*.82,campus?'#ffbc7042':'#ffae5555')
    for(let n=0;n<56;n++){
      const u=rnd(W),v=horizon*(.32+rnd(.65))
      box(u,v,rnd(31)+4,1,rnd()<.5?'#f7b3851c':'#ffc98715')
    }
    if(!campus){
      wash(horizon-1,H-horizon+1,'#ffac76','#17264c','#0b142a')
      const r=round(horizon*.094)
      disk(sx,sy,r,'#ffe4a2')
      glow(sx,sy,r*2.8,'#ffd68c70')
      for(let j=2;j<r;j+=4)box(sx-r,sy+j,2*r,1,'#fca96773')
    }else{
      const r=round(horizon*.079)
      disk(sx,sy*.49,r,'#feedc9')
      disk(sx-2,sy*.49-2,r,'#0e4059')
    }
    g=foreground.getContext('2d')
    if(campus){
      // A long reading hall, its glazed corner and a deep, shaded arcade.
      const base=round(H*(phone?.395:.47))
      const corner=round(W*(phone?.76:.882))
      const roof=round(H*(phone?.094:.145))
      const wall=base-roof
      const span=round(Math.min(W*.55,wall*2.04))
      const start=corner-span
      const step=phone?10:14
      wash(horizon,H-horizon,'#bd8b68','#785765','#201f34','#081522')
      // The sand-coloured drum sits behind the two low teaching wings.
      // Foreshorten the masonry openings toward the edges of the cylinder.
      const radius=round(Math.min(start*.38,W*(phone?.078:.052),wall*.32))
      const axis=phone?round(start*.48):Math.min(round(W*.416),start-radius-7)
      const crown=round(phone?Math.max(H*.093,78*H/Math.max(1,c.clientHeight)):H*.063)
      const arc=u=>round(radius*.16*Math.sqrt(Math.max(0,1-u*u)))
      for(let dx=-radius;dx<=radius;dx++){
        const t=dx/radius,bow=arc(t),y=crown+bow
        const stone=t<-.84?'#b87d55':t<-.58?'#d9a16a':t<.22?'#f3cd92':t<.56?'#dbad77':t<.81?'#b68158':'#815544'
        box(axis+dx,crown-bow,1,2*bow+1,'#edd29e')
        box(axis+dx,y,1,base-y,stone)
        box(axis+dx,y,1,2,cream)
        box(axis+dx,y+2,1,1,'#8a614b')
      }
      const pitch=radius>=21?5:4
      const count=Math.floor(radius*PI/pitch)
      for(let j=1;j<count;j++){
        const a=PI*j/count
        const x=axis-round(radius*cos(a))
        const w=Math.max(1,round((pitch-2)*sin(a)))
        for(let y=crown+arc(cos(a))+5;y<base-4;y+=pitch){
          box(x-1,y,w,pitch-2,'#654434')
          box(x-1,y,w,1,'#382a2c')
          box(x-1,y+pitch-2,w,1,'#fbd79c')
        }
      }
      // Projecting parapets, green glazing and deep horizontal shade.
      for(let i=0;i<3;i++){
        const x=round(W*(i*.17-.04)),w=round(W*.265)
        const y=round(base-wall*(.48+i*.095))
        box(x,y,w,base-y,'#ae7958')
        box(x+5,y-5,w-10,6,'#cf9969')
        for(let j=y;j<base-6;j+=16){
          box(x-2,j,w+4,4,cream)
          box(x,j+4,w,2,'#78504b')
          box(x,j+6,w,8,'#123938')
          box(x,j+7,w,2,'#397565')
          for(let k=x;k<x+w;k+=9)box(k,j+5,2,10,'#ba946a')
        }
      }
      // The return wall has a long row of vertical shade fins.
      for(let x=corner;x<W;x++){
        const v=round((x-corner)*.33)
        const top=roof+v
        box(x,top,1,base-top-round(v*.26),'#a87556')
        box(x,top,1,6,'#f9d59b')
        box(x,top+8,1,wall*.61-v*.65,'#194052')
        box(x,top+wall*.61-v*.65+8,1,5,'#f8ce91')
        if((x-corner)%6<2)box(x,top+7,1,base-top-7-round(v*.26),'#deb17c')
        if((x-corner)%6===2)box(x,top+7,1,base-top-7-round(v*.26),'#775042')
      }
      const deck=round(base-wall*.32)
      // Projecting flat roofs and two tiers of library stacks behind the glass.
      box(start+8,roof-5,span-16,7,'#bca17b')
      box(start+15,roof-8,span*.41,4,'#efd7a5')
      box(start,roof,span,wall,'#173344')
      const floor=round((deck-roof)/2)
      for(let n=0;n<2;n++){
        const y=roof+floor*n
        box(start,y,span,floor,'#173349')
        box(start-3,y,span+4,5,cream)
        box(start-2,y+5,span+2,3,'#9f6e50')
        for(let u=corner-step;u>=start;u-=step){
          const lit=rnd()>.36||u>corner-step*2
          box(u,y+9,step-1,floor-10,lit?'#915a43':'#225263')
          if(lit)box(u,y+9,step-1,2,'#ffd791')
          for(let j=y+13;j<y+floor-2;j+=6){
            box(u,j+3,step-1,1,'#39293a')
            for(let i=1;i<step-2;i+=2){
              const h=round(1+rnd(2))
              box(u+i,j+3-h,1,h,lit?[gold,'#e78659','#66b6ad',cream][round(rnd(3))]:'#41818a')
            }
          }
          box(u,y+8,2,floor-8,'#102938')
          box(u+2,y+8,1,floor-8,'#c19970')
        }
      }
      // Broad limestone piers frame a tall central reading-room window.
      for(const x of [start,corner-9]){
        box(x,roof,9,deck-roof,'#dec090')
        box(x,roof,3,deck-roof,cream)
      }
      const lobby=corner-round(span*.33)
      box(lobby-13,roof-3,26,deck-roof+4,'#e8c18a')
      box(lobby-10,roof+1,20,deck-roof-1,'#0c3247')
      for(let j=roof+4;j<deck-3;j+=8){
        box(lobby-9,j,18,6,j>deck-15?'#feb464':'#357486')
        box(lobby-9,j,18,1,'#93d7d7')
      }
      for(let x=lobby-6;x<lobby+10;x+=6)box(x,roof+1,2,deck-roof,'#112e40')
      box(start-5,deck,span+9,5,cream)
      box(start-2,deck+5,span+2,3,'#98674e')
      box(start,deck+8,span,base-deck-8,'#152433')
      for(let x=corner-5;x>=start;x-=step+2){
        box(x-step+3,deck+10,step-4,base-deck-11,'#a46644')
        box(x-step+3,deck+11,step-4,2,'#f9c978')
        box(x-5,deck+12,1,base-deck-12,'#392532')
        box(x,deck+7,4,base-deck-7,'#c8a478')
        box(x,deck+7,2,base-deck-7,cream)
      }
      for(let i=0;i<4;i++)box(start-2*i,base+i*2,span+4*i,1,'#e5bb86')
      // Paving in perspective, planted beds and lanterns around the court.
      for(let x=-W;x<2*W;x+=W/9)line(lobby,base+8,x,H,'#3b253c66')
      for(let i=1;i<12;i++)box(0,base+8+i*i*1.7,W,1,'#ffcc9a33')
      function planter(x,y,w,h){
        box(x,y,w,h,'#80554b')
        box(x,y+3,w,h-3,'#402c37')
        for(let j=1;j<w;j+=2){
          const rise=round(2+rnd(5))
          box(x+j,y-rise,2,rise,'#143637')
          box(x+j,y-rise,2,1,rnd()<.22?'#e27a6a':'#46705b')
        }
        box(x-1,y,w+2,2,'#ce9b71')
      }
      for(const x of (phone?[W*.025,start+8,corner+W*.105]:[W*.065,W*.24,start+9,corner+W*.054])){
        const scale=phone&&x<=start+8?.73:1
        palm(x,base+12,round(wall*(.58+rnd(.21))*scale),x<corner?1:-1)
        planter(x-12,base+10,26,7)
      }
      for(const side of [0,1]){
        const x=side?W-1:0,d=side?-1:1
        // Inlaid paving and stone benches lead toward the reading hall.
        const curb=x+d*W*.29
        line(x,base+15,curb,H,'#c2987659',2)
        line(x,base+21,curb-d*6,H,'#12203592',2)
        for(let i=0;i<3;i++){
          const y=base+round((H-base)*(.22+i*.16))
          lamp(x+d*(19+i*12),y,19+i*5)
          planter(side?W-20-i*9:0,y+3,20+i*9,10)
          const len=14+6*i,u=side?W-len-6:6
          box(u,y+14,len,3,'#201d27')
          box(u+2,y+11,3,5,'#694440')
          box(u+len-5,y+11,3,5,'#694440')
          box(u,y+10,len,2,'#d69e6f')
          box(u,y+10,len,1,'#ffe4a8')
        }
        palm(x+d*9,H*.945,round(H*(side?.29:.39)),d,true)
        planter(side?W-69:0,H*.93,69,round(H*.1))
      }
      animate=t=>{
        for(const [a,b,v] of motes){
          if(v<.55)continue
          box((a+t*(1+v))%W,base+b*.48+sin(t+v*11)*2,1,1,'#ffde9857')
        }
      }
    }else{
      // Riyadh at blue hour. Three distinct skyline groups rise beyond the
      // shopping streets. Leave sky between the silhouettes.
      const distant=phone&&c.clientWidth>=390&&c.clientHeight>=844
      const unit=H/Math.max(1,c.clientHeight)
      const skyline=distant?round(202*unit):round(H*(phone?.269:.362))
      const crown=distant?round(86*unit):round(Math.max(80*unit,H*(phone?.109:.119)))
      const high=Math.max(24,skyline-crown)
      const cobalt='#25395c',glass='#122644',aqua='#75e4f2'
      wash(skyline,H-skyline,'#965975','#373960','#172841','#080e23')
      for(let n=0;n<34;n++){
        const y=round(skyline-rnd(high*.28)),x=rnd(W)
        box(x,y,rnd(25)+3,1,'#ffd4aa33')
      }
      const bulbs=['#ffd598','#ff9961','#9cf6fb','#90b7e7']
      function street(y,scale,tone){
        for(let x=-3;x<W;){
          const w=round((6+rnd(11))*scale)
          const h=round((3+rnd(8))*scale)
          box(x,y-h,w,h+2,tone)
          if(rnd()>.46)box(x+2,y-h-2,w*.55,2,tone)
          box(x,y-h,w,1,'#d5a0ac77')
          for(let j=2;j<h;j+=3)for(let i=1;i<w-1;i+=3){
            if(rnd()<.5)box(x+i,y-h+j,1+rnd(1),1,bulbs[Math.floor(rnd(4))]+'bc')
          }
          x+=w+round(rnd(3))
        }
      }
      street(skyline+2,.68,'#5a4667')
      // Kingdom Centre's glazed sides and open parabolic skybridge.
      const king=round(W*(phone?.902:.936))
      const half=round(Math.min(high*.185,W*.071))
      for(let j=0;j<high;j++){
        const p=j/high
        const gap=p<.315?round(half*.78*Math.sqrt(1-(p/.315)**2)):0
        const w=round(half*(.95+.08*p))
        for(const d of [-1,1]){
          const x=king+(d<0?-w:gap)
          box(x,crown+j,w-gap+1,1,d<0?'#396889':glass)
          if(j%3===0)box(x,crown+j,w-gap+1,1,d<0?'#5c8aaf':'#394d7c')
          box(king+d*w,crown+j,1,1,d<0?'#ffc3a0':aqua)
          if(gap)box(king+d*gap,crown+j,1,1,'#96faff')
          else if(j%4===0)box(king+d*round(w*.63),crown+j,2,1,gold)
        }
      }
      box(king-half,crown,half*2+1,3,'#4e7c9c')
      box(king-half,crown,half*2+1,1,white)
      box(king-half,crown+2,half*2+1,1,aqua)
      glow(king,crown,half*1.6,'#36cfff55')

      // Al Faisaliah: tapering stacked floors, an open pinnacle and gold globe.
      const spire=round(W*(phone?.646:.824))
      const tip=crown+round(high*.01)
      const baseWidth=round(Math.min(W*.079,high*.235))
      const orb=round(tip+high*.32),r=Math.max(3,round(high*.08))
      for(let j=round(high*.415);j<high;j++){
        const w=round(baseWidth*j/high)
        box(spire-w,tip+j,w,1,j%3?'#31527d':'#93b6cb')
        box(spire,tip+j,w,1,j%3?'#182e52':'#65739b')
        if(j%7===0)box(spire-w-2,tip+j,2*w+5,1,'#efba87')
      }
      for(const d of [-1,1]){
        line(spire,tip+3,spire+d*baseWidth,skyline,'#fae3bd')
        line(spire,tip+round(high*.42),spire+d*baseWidth,skyline,'#75b5d8')
      }
      box(spire,tip-4,1,7,cream)
      box(spire,tip-4,1,1,'#ff6d57')
      glow(spire,orb,r*2.7,'#ffaf32af')
      disk(spire,orb,r,'#d9802f')
      disk(spire-1,orb-1,r-1,'#ffdc59')
      box(spire-2,orb-2,2,2,'#fffac9')
      if(phone&&c.clientWidth>=375&&c.clientHeight>=740){
        phoneHighlight=()=>{
          glow(spire,orb,r*2.1,'#ffb33366')
          disk(spire,orb,r,'#cd741e')
          disk(spire,orb-1,r-1,'#ffc438')
          box(spire-2,orb-2,3,2,'#fff5ac')
        }
      }
      // Folded, offset curtain walls of the financial district.
      const cluster=round(W*(phone?.391:.672))
      const module=Math.min(half,W*.054)
      for(const [offset,scale,tilt] of [[-2,.43,-.32],[-.7,.64,.26],[.68,.85,-.36],[1.74,.45,.45]]){
        const h=round(high*scale),w=round(module*1.2)
        for(let j=0;j<h;j++){
          const p=j/h,width=Math.min(w,j+1)
          const x=cluster+offset*module+tilt*w*(1-p)+(tilt>0?w-width:0)
          const fold=Math.floor(width*(.28+.42*p))
          const y=skyline-h+j
          box(x,y,width,1,j%4?glass:'#395883')
          box(x,y,fold,1,j%3?'#395987':'#5480a0')
          box(x,y,1,1,tilt>0?'#87ddf8':'#dc9bb2')
          box(x+fold,y,1,1,'#91b4bd')
          if(j%5===0&&width>6)box(x+width-4,y,2,1,gold)
        }
      }
      street(skyline+7,1.04,'#353452')
      // Terraces, street lamps and office windows beneath the landmarks.
      wash(skyline+7,H*.5,'#393257','#11243d','#151c32')
      for(let x=0;x<W;x+=12){
        const top=skyline+round(H*(.048+.062*sin(x*.04)**2))
        box(x,top,11,H*.52,'#1e2641')
        for(let y=top+2;y<H*.82;y+=5){
          if(sin(x+y*23)>.36)box(x+2,y,5,1,'#997279')
        }
      }
      for(let n=0;n<4;n++){
        const y=round(skyline+H*(.045+n*.073))
        street(y,1.2+n*.46,['#3a3a5a','#202d50','#1c2440','#0b1b35'][n])
        for(let j=0;j<W;j+=round(8+rnd(13))){
          box(j,y,4,1,rnd()<.6?'#ffc075':'#65d5f5')
          if(rnd()<.3)glow(j,y,6,'#ffbe6c6b')
        }
      }
      // The concourse is a broad faceted shell over the tracks. Its folded
      // roof, triangular ribs and tall glass walls remain visible at the edge.
      const track=distant?skyline:round(H*(phone?.568:.653))
      const station=round(W*(distant?.892:phone?.92:.082))
      const span=distant?round(W*.116):round(Math.min(W*.245,H*.26))
      const rise=distant?round(43*unit):round(Math.min(H*.203,span*.83))
      const points=[[-1,.3],[-.75,.67],[-.28,1],[.15,.83],[.43,.92],[.87,.54],[1,.18]]
      function roofAt(x){
        const u=(x-station)/span
        const i=Math.max(1,points.findIndex(([p])=>u<=p))
        const [x0,a]=points[i-1],[x1,b]=points[i]
        return track-round(rise*(a+(b-a)*(u-x0)/(x1-x0)))
      }
      for(let x=station-span;x<=station+span;x++){
        const top=roofAt(x),height=track-top
        const band=round(height*.58)
        box(x,top,1,height,x%6?'#173453':'#416988')
        box(x,top,1,band,x<station-span*.28?'#4f7fa0':x<station+span*.15?'#325685':'#295173')
        box(x,top,1,2,'#f8f1d1')
        box(x,top+band,1,2,aqua)
        if(x%5===0)box(x,top+band+3,2,3,'#ffc981')
      }
      const stride=Math.max(distant?5:7,round(span/5))
      for(let x=station-span;x<station+span;x+=stride){
        const next=Math.min(x+stride,station+span)
        const top=roofAt(x),end=roofAt(next)
        const bottom=round(top*.42+track*.58),endBottom=round(end*.42+track*.58)
        line(x,top,next,endBottom,'#98d6de')
        line(x,bottom,next,end,'#d5e3d9')
        line(x,bottom,x-2,track,'#7898a6')
      }
      for(const [u] of points){
        const x=station+round(u*span)
        line(x,roofAt(x),x+4,track-1,'#ffe2ad')
      }
      glow(station,track-rise*.4,span*.68,'#58dcff4a')
      const road=round(H*.831)
      if(distant){
        // Short elevated platform, with its approach hidden by the city.
        const left=round(W*.74)
        for(let x=left+5;x<W;x+=14){
          box(x,track+2,2,10,steel)
          line(x-3,track+2,x,track+5,cobalt)
        }
        box(left,track,W-left,3,ink)
        box(left,track,W-left,1,'#8ea8bf')
        box(left,track+2,W-left,1,'#467590')
      }else{
      // Concrete viaduct, piers and an illuminated interchange at street level.
      for(let x=0;x<W;x+=13){
        box(x,track+10,12,H*.116,'#142c46')
        box(x,track+10,12,2,'#336683')
        box(x+1,track+15,9,3,x%2?'#e79767':'#5ba6b6')
        box(x+5,track+15,1,3,ink)
      }
      for(let x=5;x<W;x+=36){
        box(x,track+3,5,H-track,'#243147')
        box(x,track+4,1,H-track,'#546176')
        line(x-7,track+5,x+1,track+14,cobalt,3)
        line(x+9,track+5,x+3,track+14,cobalt,3)
      }
      box(0,track,W,7,'#0a1429')
      box(0,track,W,1,'#94a6ad')
      box(0,track+3,W,2,'#3e5472')
      for(let x=12;x<W;x+=18)box(x,track+3,4,1,'#95ffff')
      }
      street(road,2,'#14253c')
      wash(road,H-road,'#152941','#081423','#040919')
      for(let x=0;x<W;x+=23){
        box(x,road+6,12,1,'#f3bb7366')
        box(x+7,road+17,9,1,'#7cd2ee4d')
        lamp(x+4,road,13)
      }
      for(const x of [W*.029,W*.117,W*.855,W*.965]){
        palm(x,H*.946,round(H*(.13+rnd(.09))),x>W/2?-1:1,true)
      }
      if(phone){
        // The canvas mirrors with the locale, including this text-side shadow.
        const scale=H/Math.max(c.clientHeight,1)
        const shadow=g.createLinearGradient(0,0,W*.59,0)
        shadow.addColorStop(0,'#050c1ce0')
        shadow.addColorStop(.36,'#070d1dbb')
        shadow.addColorStop(1,'#070d1d00')
        for(let y=round(95*scale);y<300*scale;y++){
          const py=y/scale
          g.globalAlpha=Math.max(0,Math.min(1,(py-95)/55,(300-py)/65))
          box(0,y,W*.59,1,shadow)
        }
        g.globalAlpha=1
        }else{
          // Soft falloff under the role and employer, mirrored with the artwork.
          const shadow=g.createLinearGradient(0,0,W*.34,0)
          shadow.addColorStop(0,'#03091a00')
          shadow.addColorStop(.22,'#03091ac9')
          shadow.addColorStop(.43,'#03091abc')
          shadow.addColorStop(1,'#03091a00')
          for(let y=round(H*.27);y<H*.49;y++){
            const distance=Math.abs(y/H-.38)/.11
            g.globalAlpha=.5+.5*cos(PI*Math.min(1,distance))
            box(0,y,W*.34,1,shadow)
          }
          g.globalAlpha=1
      }
      animate=t=>{
        if(distant){
          // Only the cars on the exposed portion of track are visible.
          const fade=g.createLinearGradient(W*.62,0,W*.84,0)
          fade.addColorStop(0,'#040a1800')
          fade.addColorStop(.48,'#040a18b8')
          fade.addColorStop(1,'#040a1800')
          for(let y=track-rise;y<track+12;y++){
            g.globalAlpha=Math.min(1,(y-track+rise)/8,(track+12-y)/8)
            box(W*.62,y,W*.22,1,fade)
          }
          g.globalAlpha=1
          const left=round(W*.74),car=round(W*.085),period=14
          const time=t%period
          const head=round(time<3?W*.972:time<7?
            W*.972+(W*.028+3*car)*(time-3)/4:
            left+(W*.972-left)*(time-7)/7)
          const h=Math.max(4,round(12*unit))
          for(let x=Math.max(left,head-3*car+1);x<=Math.min(head,W-1);x++){
            const i=(head-x)%car
            if(i===car-1)continue
            g.globalAlpha=Math.min(1,(x-left)/(W*.072))
            box(x,track-h,1,h-1,'#f4e8cd')
            box(x,track-3,1,2,'#20b4dc')
            if(i>0&&i<car-2)box(x,track-h+1,1,Math.max(1,h-4),i%4===0?glass:'#528eb5')
            if(x===head)box(x,track-3,1,1,white)
          }
          g.globalAlpha=1
          return
        }
        // A connected electric train rests at the platform before departing.
        const car=phone?27:36
        const period=24
        const time=t%period
        const stop=station-2*car
        const travel=time<4?stop:time<14?stop+(W-stop+6)*((time-4)/10)**1.7:
          stop-(stop+4*car+6)*((period-time)/10)**1.7
        const end=round(travel)+4*car
        const y=track-11
        for(let i=0;i<4;i++){
          const x=round(travel)+i*car
          box(x,y+2,car,8,'#111c33')
          box(x+1,y,car-2,9,'#e0e1d1')
          box(x+1,y+6,car-2,3,'#1c87bd')
          box(x+1,y+2,car-2,4,'#0a2d4a')
          for(let j=3;j<car-4;j+=5)box(x+j,y+2,4,3,j%2?'#85d7ff':'#ffda94')
          for(const j of [3,car-8]){
            box(x+j,y+1,4,8,'#376589')
            box(x+j+1,y+2,2,3,'#b6eeff')
            box(x+j,y+9,4,2,'#070c1a')
          }
        }
        line(end-4,y,end,y+5,'#edebd4',2)
        box(end-4,y+2,4,4,'#093251')
        box(end-1,y+6,2,2,white)
        glow(end,y+7,6,'#a4fbff88')
      }
    }
  }else if(key==='projects'){
    // A ringed planet seen from the open doors of the fabrication bay.
    const ring=(start)=>{
      for(let a=start;a<start+PI;a+=.012){
        box(planetX+R*1.65*cos(a),planetY+R*(.31*sin(a)-.41*cos(a)),2,2,'#81cda9')
      }
    }
    ring(PI)
    disk(planetX,planetY,R,'#397c79')
    disk(planetX-3,planetY+2,R-2,'#154857')
    ring(0)
    if(desktop){
      // A docked launch vehicle behind the service arm.
      const u=W-29,v=round(H*.41)-17
      for(let j=0;j<57;j++){
        const w=Math.min(6,1+Math.floor(j/3))
        box(u-w,v+j,2*w+1,1,j<8||j===31||j===32?'#ec8252':'#9bbec7')
        box(u,v+j,w,1,j<8?'#ab4d42':'#4f7590')
      }
      box(u-4,v+11,8,5,ink);box(u-3,v+12,5,2,light)
      for(const d of [-1,1]){
        line(u+d*5,v+40,u+d*10,v+54,'#dc704b',3)
        box(u+d*4-2,v+57,5,3,steel)
      }
      box(u-12,v+60,26,3,ink)
      line(u+9,v+63,W-12,v+75,steel,3)
    }
    for(const side of [0,W-15]){
      box(side,H*.41,15,H*.59)
      for(let y=H*.41;y<H;y+=14){
        line(side,y,side+12,y+13,desktop?'#488993':'#23606b',2)
        line(side+12,y,side,y+13,steel,2)
        box(side,y,15,2,'#467785');box(side+5,y,5,1,light)
      }
      const x=side===0?0:W-44
      box(x,H*.41,44,6)
      for(let i=2;i<42;i+=5)line(x+i,H*.41,x+i+3,H*.41+4,steel,2)
      const hook=side===0?38:W-38
      box(hook,H*.41,1,27,steel);box(hook-2,H*.41+26,5,3,light)
    }
    for(let x=0;x<W;x+=20){
      box(x,H*.89,20,H*.12,ink);box(x,H*.89,19,2,'#387876')
      box(x+5,H*.89+4,10,1,light)
    }
    animate=t=>{
      const x=round((t*11)%(W+60)-40),y=round(H*.79+5*sin(t))
      glow(x+4,y+8,12,'#36eebaa0')
      box(x-3,y+7,9,2,light)
      g.drawImage(ship,x,y)
    }
  }else{
    // A rotating beacon above a tidal relay outpost.
    const sea=round(H*.77),x=round(W*.91),y=sea-25
    glow(planetX,planetY,R*2.2,'#ffa08462')
    disk(planetX,planetY,R,'#ff96a1');disk(planetX+5,planetY-4,R,'#251734')
    wash(sea,H-sea,'#984568','#372145','#0a132c')
    for(let i=0;i<300;i++)box(rnd(W),sea+rnd(H-sea),rnd(10),1,'#ffa48946')
    for(let i=0;i<W;i++){
      const h=Math.max(0,round(30-Math.abs(i-x)*.5+rnd(4)))
      box(i,sea+26-h,1,h+18,ink)
    }
    tower(x,sea+7,30)
    for(let i=-19;i<=19;i++){
      const h=round(11-i*i/34)
      box(x+i,y+i*.55,1,h,'#ba6587')
      box(x+i,y+i*.55,1,2,'#ffc1bb')
    }
    line(x-15,y-8,x+8,y-15,steel)
    line(x+15,y+8,x+8,y-15,steel)
    tower(W*.05,sea+5,47)
    animate=t=>{
      for(const [a,b,v] of motes)box((a+t*(1+v))%W,sea+b*.22,2+v*6,1,'#ffba9d75')
      glow(x+8,y-15,8,'#ffad92b0')
      for(let i=0;i<3;i++){
        const s=(t*.25+i/3)%1
        g.globalAlpha=.72*(1-s)
        for(let a=-1.65;a<-.49;a+=.026)box(x+8+cos(a)*s*56,y-15+sin(a)*s*56,1,1,light)
      }
      g.globalAlpha=1
    }
  }
  // Dim the reading area and preserve the strongest highlights in the margins.
  const shade=ctx.createLinearGradient(0,0,W,0)
  for(const [p,a] of [[0,'29'],[.065,desktop?'31':'5b'],[.16,'a3'],[.48,'cf'],[.84,'a3'],[.935,desktop?'31':'5b'],[1,'29']])shade.addColorStop(p,'#000514'+a)
  g=ctx
  return t=>{
    ctx.drawImage(sky,0,0)
    stars(t)
    ctx.drawImage(foreground,0,0)
    animate(t)
    if(!local)box(0,0,W,H,shade)
    else{
      // Preserve light over the roof and sunset, away from the chapter copy.
      const split=round(H*(phone?.15:key==='experience'?.28:.22))
      const reveal=round(H*(phone?.092:.128))
      g.globalAlpha=.28
      box(0,0,W,reveal,shade)
      for(let i=0;i<12;i++){
        g.globalAlpha=.28+.06*i
        const y=reveal+round(i*(split-reveal)/12)
        box(0,y,W,reveal+round((i+1)*(split-reveal)/12)-y,shade)
      }
      g.globalAlpha=1
      box(0,split,W,H-split,shade)
      phoneHighlight?.()
    }
  }
}

let teardown=()=>{},swap,stopTravel=()=>{}
export function scene({from,to,layer,duration:ms=0,reduced}){
  soundTravel(to, reduced ? 0 : ms)
  clearTimeout(swap)
  const mount=()=>{
    teardown()
    layer.replaceChildren()
    if(to==='hero')return
    const c=canvas(layer)
    const orient=()=>{
      c.style.transform=document.documentElement.dir==='rtl'?'scaleX(-1)':'none'
    }
    orient()
    const direction=new MutationObserver(orient)
    direction.observe(document.documentElement,{attributes:true,attributeFilter:['dir']})
    let raf,draw,previous,elapsed=0,dirty=true
    const frame=now=>{
      if(document.hidden||!c.isConnected)return
      if(now-previous>=48){
        elapsed+=(now-previous)/1000
        previous=now
        draw(elapsed)
      }
      raf=requestAnimationFrame(frame)
    }
    const start=()=>{
      cancelAnimationFrame(raf)
      if(document.hidden)return
      if(dirty){
        draw=build(c,to)
        dirty=false
      }
      draw(elapsed)
      previous=performance.now()
      if(!reduced&&!reducedQuery.matches)raf=requestAnimationFrame(frame)
    }
    const resize=new ResizeObserver(()=>{dirty=true;start()})
    resize.observe(layer)
    document.addEventListener('visibilitychange',start)
    reducedQuery.addEventListener('change',start)
    teardown=()=>{
      cancelAnimationFrame(raf)
      resize.disconnect()
      direction.disconnect()
      document.removeEventListener('visibilitychange',start)
      reducedQuery.removeEventListener('change',start)
      c.remove()
      teardown=()=>{}
    }
    start()
  }
  if(ms&&!reduced&&!reducedQuery.matches)swap=setTimeout(mount,ms*.5)
  else mount()
}

// Two toothed blast doors lock around a passing shuttle, then lift away.
export function transit({to,layer,duration:ms,reduced}){
  stopTravel()
  if(!ms||reduced||reducedQuery.matches)return
  const c=canvas(layer)
  size(c)
  const ctx=c.getContext('2d'),ship=shuttle(),start=performance.now()
  const [light,mid]=palette[to]
  const W=c.width,H=c.height
  let raf
  stopTravel=()=>{cancelAnimationFrame(raf);c.remove()}
  function frame(now){
    const t=Math.min(1,(now-start)/ms)
    if(t>=1||!c.isConnected||reducedQuery.matches){stopTravel();return}
    if(document.hidden){raf=requestAnimationFrame(frame);return}
    const progress=Math.min(1,Math.min(t,1-t)/.42)
    const close=.5-.5*cos(PI*progress)
    ctx.clearRect(0,0,W,H)
    for(let x=0;x<W;x+=9){
      const tooth=((x/9)%4<2?4:-4)+Math.floor(6*sin(x*.047))
      const gap=round((H*.54+13)*(1-close))
      for(const sign of [-1,1]){
        const y=round(H/2)+tooth+sign*gap
        ctx.fillStyle='#040e20'
        ctx.fillRect(x,y,9,sign*H)
        ctx.fillStyle=mid
        ctx.fillRect(x,y,9,sign*9)
        ctx.fillStyle=light
        ctx.fillRect(x,y,9,sign*2)
        ctx.fillRect(x+1,y+sign*12,5,sign*1)
      }
    }
    if(t>.22&&t<.78){
      const p=(t-.22)/.56
      const x=round(-75+(W+150)*p)
      const y=round(H*.5)
      ctx.fillStyle=light
      ctx.fillRect(0,y-1,Math.max(0,x),3)
      ctx.fillStyle='#fbf7d9'
      ctx.fillRect(x-60,y-2,44,5)
      ctx.drawImage(ship,x-32,y-16,72,34)
    }
    raf=requestAnimationFrame(frame)
  }
  raf=requestAnimationFrame(frame)
}
