export function paint(canvas){
 const width=canvas.clientWidth,height=canvas.clientHeight
 const mobile=matchMedia('(max-aspect-ratio:1/1),(max-width:600px) and (min-height:540px)').matches
 const pixel=Math.max(1.5,Math.min(width/480,height/290))
 const W=canvas.width=Math.round(width/pixel),H=canvas.height=Math.round(height/pixel)
 const layer=()=>{
   const tile=document.createElement('canvas')
   tile.width=W
   tile.height=H
   return tile.getContext('2d')
 }
 let ctx=layer()
 let seed=818
 const rnd=n=>((seed=seed*16807%2147483647)/2147483647)*n
 const round=Math.round
 function rect(x,y,w,h,c){
   ctx.fillStyle=c
   ctx.fillRect(round(x),round(y),round(w),round(h))
 }
 function gradient(y,h,colors){
   const g=ctx.createLinearGradient(0,y,0,y+h)
   colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
   rect(0,y,W,h,g)
 }
 function glow(x,y,r,color){
   const g=ctx.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,color)
   g.addColorStop(1,color.slice(0,7)+'00')
   rect(x-r,y-r,2*r,2*r,g)
 }
 const ground=round(H*(mobile?.96:.82)),base=round(H*(mobile?.86:.718))
 gradient(0,base,['#000103','#030812','#08152c','#102a49','#286081'])
 glow(W*.6,base,H*.36,'#30c8ee45')
 // A faint band of ionised dust leading from the horizon into deep space.
 for(let i=0;i<90;i++){
   const t=i/90
   glow(W*t,H*(.58-.52*t+.07*Math.sin(5*t))+rnd(34)-17,18+rnd(36),i%3?'#328ed008':'#7868eb0e')
 }
 const background=ctx.canvas
 ctx=layer()
 // Three irregular ridgelines with broken sunlit faces.
 const palettes=[
   ['#426082','#698aa2','#94b9cd'],
   ['#263e60','#48678a','#6892b1'],
   ['#132640','#2c4867','#476587']
 ]
 palettes.forEach(([dark,mid,light],k)=>{
   let drift=0
   for(let x=0;x<W;x++){
     drift=drift*.94+rnd(2)-1
     const t=x/W
     const ridge=Math.abs(Math.sin(t*12+k*2+.8))*.6+Math.abs(Math.sin(t*27-k*.8))*.24+Math.abs(Math.sin(t*61+2*k))*.16
     const h=round(H*(.023+(mobile?.13:.22)*(.96-k*.22)*ridge)+drift)
     const y=base-h
     rect(x,y,1,h,dark)
     const face=(Math.sin(t*24+k*4+1.6)+1)*.21
     rect(x,y,1,h*face+rnd(2),mid)
     rect(x,y,1,1+face*rnd(9),light)
     for(let j=0;j<3;j++)rect(x,y+rnd(h),1+rnd(3),1,mid)
   }
 })
 gradient(base,ground-base,['#647e96','#405475','#20324b'])
 for(let i=0;i<W*.65;i++)rect(rnd(W),base+rnd(ground-base),rnd(10),1,i%2?'#a1c9dd54':'#101e36a1')
 // Connected pressure habitats, antenna arrays and warm airlocks.
 function habitat(x,y,s){
   for(let i=-s;i<=s;i++){
     const h=round(Math.sqrt(s*s-i*i)*.75)
     rect(x+i,y-h,1,h,i<0?'#92b4c8':'#536a88')
     rect(x+i,y-h,1,1,'#d8edee')
     if(i%5===0)rect(x+i,y-h+1,1,h-1,'#405d79')
   }
   rect(x-s-2,y-2,s*2+4,8,'#152139')
   rect(x-s-2,y-2,s*2+4,1,'#a8d3dc')
   for(let i=-s;i<s-2;i+=4)rect(x+i,y,3,2,i%3?'#ffd296':'#78e8ff')
   rect(x-s-3,y+5,s*2+6,2,'#0b192c')
   glow(x,y,s,'#ffa65736')
 }
 for(const side of [1,-1]){
   const edge=side===1?0:W
   const x=edge+side*W*.065,y=base+3
   rect(edge===0?0:W*.70,y,W*.3,5,'#25374b')
   rect(edge===0?0:W*.70,y,W*.3,1,'#94bed6')
   for(let j=0;j<3;j++){
     const a=x-side*(12+j*5),b=y-15-j*9
     rect(a,b,2,y-b,'#142236');rect(a,b,1,y-b,'#86c7dc')
     rect(a-2,b+6,6,1,'#273850')
     glow(a,b,6,'#ff67387a');rect(a,b,2,2,'#ffab62')
   }
   habitat(x+side*21,y-1,8)
   habitat(x,y+2,14)
   habitat(x+side*W*.17,y+2,9)
 }
 // Stepped rock shelf with cyan landing lights.
 rect(0,ground,W,H-ground,'#070d1b')
 for(let x=0;x<W;){
   const w=round(6+rnd(25)),h=round(6+rnd(H*.105))
   rect(x,ground,w,h,'#101e34')
   rect(x,ground,w,round(h*.55),'#1e324e')
   rect(x,ground,w,round(h*.25),'#3e5970')
   rect(x,ground,w,2,'#94b6c6')
   rect(x,ground,2,h,'#0d192b')
   rect(x+3,ground+h*.4,round(w*.34),2,'#263b55')
   x+=w
 }
 rect(0,ground-1,W,2,'#69869e')
 rect(0,ground-2,W,1,'#bdd7dc')
 for(let x=5;x<W;x+=24){
   rect(x,ground+2,12,4,'#061022')
   rect(x+2,ground+3,8,1,'#62eeff')
   glow(x+6,ground+3,9,'#1ebbd759')
 }
 glow(W/2,ground-12,34,'#5ddfff45')
 return {background,terrain:ctx.canvas,W,H,mobile}
}
