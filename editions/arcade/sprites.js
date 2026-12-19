const ink='#071122', light='#f4f1de'
function sprite(parent,w,h){
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  canvas.setAttribute('aria-hidden','true')
  parent.prepend(canvas)
  return canvas.getContext('2d')
}
function brush(ctx){
  return (x,y,w,h,c=ink)=>{
    ctx.fillStyle=c
    ctx.fillRect(x,y,w,h)
  }
}

const letters={
 A:[28,62,119,99,99,127,127,99,99],
 m:[0,0,110,127,107,107,107,107,107],
 a:[0,0,62,63,3,63,99,99,63],
 r:[0,0,55,63,56,48,48,48,48],
 l:[12,12,12,12,12,12,12,14,7],
 '-':[0,0,0,0,31,31],
 s:[0,0,63,127,96,62,3,127,126],
 y:[0,0,99,99,99,99,99,127,63,3,127,62],
 i:[3,0,3,3,3,3,3,3,3]
}
export function title(canvas){
  const dots=[]
  let x=2
  for(const char of 'Ammar Al-sayari'){
    if(char===' '){x+=4;continue}
    const rows=letters[char]
    const width=Math.max(...rows).toString(2).length
    rows.forEach((row,y)=>{
      for(let i=0;i<width;i++)if(row & (1<<(width-i-1)))dots.push([x+i,y+1])
    })
    x+=width+1
  }
  canvas.width=x+1
  canvas.height=15
  const r=brush(canvas.getContext('2d'))
  for(const [x,y] of dots)r(x-1,y-1,3,4,'#04111c')
  for(const [x,y] of dots)r(x,y+1,1,1,'#17758c')
  for(const [x,y] of dots)r(x,y,1,1,y>=8?'#bddde3':light)
}

function bitmap(ctx,rows,colors,x=0,y=0){
 const r=brush(ctx)
 rows.trim().split('\n').forEach((row,j)=>[...row].forEach((v,i)=>{
   if(colors[v])r(x+i,y+j,1,1,colors[v])
 }))
}

export function avatar(parent){
 const ctx=sprite(parent,32,36)
 bitmap(ctx,`
...........##########
.........##hhhhhhhhhq##
.......##hhqqqqqqqqqqqq##
......#hhqq############qq#
.....#hqq##gggggggggggg##q#
....#hqq#ggbbbbbbbbbbbbbg#q#
....#hq#gbbbppbbbbbppbbbbg#q#
....#hq#gbbpppbbbbbbbbbbbb#q#
...#hqq#bbbbbbbbbbbbbbbbbb#q#
...#hqq#bbbbb###bbb##bb##s#q#
...#qqq#bbb##sss###ss##ssw#q#
..#gggg#bbb#sswwwwwwwwwwww#q#
..#gllg#bb#################q#
..#glgg#bb#ptttttt#d#ttttt#q#
..#gggg#bb#ptt##tt###tt##t#q#
..#gllg#bb#ptt##tt#w#tt##t#q#
...#ggg#bb#########sw######q#
....#qq#bb#ssddwwwwwwwwdd#q#
.....#qq#bb#dswwwww###ww#q#
...####qq###dsswwwwwwss#qq#
..#pppp#qqqq###########qq#
..#qqqqq##qqqqhhhhhhhqq##q#
..#qggq#hh#############q#qq#
..#qgg#hhqqqqhhhhhhhhqqqq#q#
..#qqq#qqqq#q########q#qq#q#
..#ppp#gggg#q#ggg#oo#q#gg#g#
..#ppp#hhhh#q########q#hh#h#
...####qqqq#qqqqqqqqqq#qq##
......#pppp##############
.......####qqqqq#qqqqqq#
..........#hhqqq#hhqqqq#
.........#gggggg##gggggg#
.........#qqqqqq##qqqqqq#
........#hhhhhhh##hhhhhhh#
........#ppppppp##ppppppp#
........########..########`,{
 '#':ink,b:'#342336',p:'#52637e',w:'#ffc183',s:'#ed905c',d:'#bc5350',
 g:'#1ebbd7',l:'#99ffe0',q:'#afccda',h:light,t:'#ffda9c',o:'#ffa65d'
 })
 const still=ctx.getImageData(0,0,32,36)
 const r=brush(ctx)
 let last=-1
 return (t,active)=>{
   const pose=active?2+Math.floor(t*5)%2:t%5.3<.16?1:0
   if(last===pose)return
   last=pose
   ctx.putImageData(still,0,0)
   if(pose===1){
     for(const x of [14,23]){
       r(x,14,2,2,'#ffda9c')
       r(x-1,15,4,1)
     }
   }
   if(active){
     for(const x of [14,23]){
       r(x-1,15,4,1,'#ffda9c')
       r(x-1,15,1,1);r(x+2,15,1,1)
     }
     r(17,18,1,1);r(21,18,1,1);r(18,19,3,1)
     r(18,18,3,1,light)
     bitmap(ctx,`
.####
#hhhh#
#hqqq#
#qqqq#
#gggg#
#iiii#
.####`,{ '#':ink,h:light,q:'#afccda',g:'#1ebbd7',i:'#52637e'},26,pose===2?19:18)
   }
 }
}
export function object(parent,index){
 const ctx=sprite(parent,32,28)
 const r=brush(ctx)
 function box(x,y,w,h,c,shade,shine=light){
   r(x+1,y,w-2,h)
   r(x,y+1,w,h-2)
   r(x+2,y+2,w-4,h-4,c)
   r(x+2,y+h-5,w-4,3,shade)
   r(x+2,y+2,w-4,1,shine)
 }
 const gold='#ffbf41',orange='#e76b39',blue='#4474cb',cyan='#72f7fa'
 if(index===0){
   box(6,11,19,13,blue,'#423283')
   r(9,14,2,6,cyan)
   r(11,22,9,3)
   r(11,21,9,2,'#423283')
   for(let i=0;i<3;i++){
     for(let j=0;j<8-i;j++){
       const width=4+j*4
       r(16-width/2,2+i+j,width,15-2*i-2*j,[ink,ink,cyan][i])
     }
   }
   for(let i=0;i<5;i++)r(6+i*2,10+i,20-i*4,2,'#319ae3')
   r(13,5,6,1,light)
   r(15,9,13,2,orange);r(16,9,12,1,gold)
   r(26,10,4,12);r(27,10,2,11,gold)
   box(24,17,8,9,gold,orange)
 }else if(index===1){
   box(9,2,14,10,gold,orange)
   r(13,6,6,4)
   box(2,8,28,18,'#ed8440','#b14742')
   box(2,8,28,11,gold,'#f99634','#fff09b')
   for(const x of [6,23]){
     r(x,10,3,14,'#973d3a');r(x,10,2,12,'#cc5d37');r(x,16,3,2,ink)
   }
   box(12,14,8,8,gold,orange)
   r(15,17,2,2,light)
 }else if(index===2){
   box(1,3,30,21,'#5ce8ae','#16999b')
   r(4,9,24,12)
   for(let i=0;i<3;i++)r(5+i*3,6,2,2,ink)
   r(25,6,2,2,light)
   for(let i=0;i<4;i++){
     r(8+i,11+i,3,1,'#8affaf')
     r(8+i,17-i,3,1,'#8affaf')
   }
   r(17,17,7,2,'#8affaf')
   r(12,23,8,3);r(9,25,14,2);r(11,25,10,1,'#52dda1')
 }else{
   box(2,6,28,19,'#ffb2b9','#f16f97')
   for(let i=0;i<6;i++){
     r(4+2*i,20-i,2,2,'#c75380');r(26-2*i,20-i,2,2,'#c75380')
     r(4+i*2,8,24-4*i,2+i,'#fff2cb')
     r(4+i*2,10+i,24-4*i,2,'#af416b')
   }
   bitmap(ctx,`
.###.###
#rrr#rrr#
#rwrrrrr#
#rrrrrrr#
.#rrrrr#
..#rrr#
...#r#
....#`,{'#':'#87284e',r:'#ff436a',w:light},12,12)
 }
}
