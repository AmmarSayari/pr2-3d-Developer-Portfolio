// Star Carnival • the little pit orchestra
// Render each cartridge once. Beat positions are local to its own meter.
const rate = 12000, N = 2048
const pitches = { hero:60, education:62, experience:58, projects:64, contact:55 }
const place = id => Object.hasOwn(pitches,id) ? id : 'hero'

function orchestra() {
  const bank = {}
  // Harmonic recipe, attack in ms, damping, body coloration.
  function voice(name, harmonics, attack, loss, noise=0) {
    const wave = new Float32Array(N)
    harmonics.forEach((a,k)=>{
      for(let i=0; i<N; ++i) wave[i]+=a*Math.sin(2*Math.PI*(k+1)*i/N)
    })
    bank[name]={wave,attack,loss,noise}
  }
  voice('bugle',[.88,.56,.27,.22,.09],15,1.9)
  voice('pipe',[1,.09,.16],18,1.7)
  voice('tuba',[.9,.62,.39,.13,.17,.08],24,3.2)
  voice('bell',[1,.05,.19,.04],4,7)
  voice('clarinet',[.86,.05,.49,.05,.17,.02,.052],29,1.05)
  voice('pizz',[1,.34,.32,.15,.12,.08,.05],5,10,.08)
  voice('cello',[.75,.66,.34,.3,.13,.11,.08],7,6,.07)
  voice('brass',[.65,.69,.43,.4,.19,.16,.07],14,2)
  voice('sax',[.78,.57,.18,.36,.12,.08],22,1.35)
  voice('pluck',[.97,.48,.22,.18,.07],8,4.5,.08)
  voice('bar',[1,.09,.016,.17],3,9,.04)
  voice('spring',[.74,.31,.48,.23,.09],6,6)
  voice('reeds',[.78,.51,.29,.17,.25,.08,.08],35,.66)
  voice('fold',[.68,.37,.5,.32,.15,.12],42,.87)
  voice('boot',[1,.28,.1],5,18,.18)
  voice('wood',[1,.25,.35],3,34,.35)
  voice('skin',[.44,.29,.22],4,23,1.4)
  voice('sand',[0],7,14,1.1)
  voice('whistle',[1,.19,.04],16,.4)
  return bank
}

function paint(ctx,bank,beats,tempo,draw,rms,loop=false) {
  const beat=60/tempo, frames=Math.round(rate*beats*beat)
  const buffer=ctx.createBuffer(2,frames,rate)
  const L=buffer.getChannelData(0), R=buffer.getChannelData(1)
  let seed=77611
  // Bend starts away from pitch and settles into the note. Any pickup
  // before bar one and any release after the last bar wrap into the loop.
  function note(name,at,key,len,level,pan=0,bend=0) {
    const {wave,attack,loss,noise}=bank[name]
    const start=Math.round(at*beat*rate), size=Math.round(len*beat*rate)
    const rise=Math.min(size*.32,attack*rate/1000)
    const release=Math.min(size*.4,rate*.079)
    const step=N*440*2**((key-69)/12)/rate
    const slide=Math.min(size*.74,rate*.155)
    const drift=step*(2**(bend/12)-1)
    const decay=Math.exp(-loss/rate), left=Math.sqrt(1-pan),right=Math.sqrt(1+pan)
    let ph=0,amp=level, low=0, prev=0, j=start<0?frames+start:start
    for(let i=0;i<size;i++,j++){
      if(j>=frames){if(!loop) break; j-=frames}
      let y=wave[ph & (N-1)]
      if(noise) {
        seed=(Math.imul(seed,1664525)+1013904223)|0
        const w=seed/2147483648
        low+=.32*(w-low)
        y+=noise*(w+prev-2*low)
        prev=w
      }
      const k=i<slide?1-i/slide:0
      ph+=step+drift*k*k
      const s=amp*y*(i<rise?i/rise:i>size-release?(size-1-i)/release:1)
      L[j]+=left*s
      R[j]+=right*s
      amp*=decay
    }
  }
  function line(name,at,notes,level,pan){
    for(const [offset,key,len,bend=0,v=1] of notes)
      note(name,at+offset,key,len,level*v,pan,bend)
  }
  draw(note,line,L,R)
  // Gentle three-tap low pass across the seam, especially for sticks and mallets.
  for(const data of [L,R]){
    const first=data[0]
    let prev=data[frames-1]
    for(let i=0;i<frames;i++){
      const x=data[i]
      data[i]=.56*x+.22*(prev+(i===frames-1?first:data[i+1]))
      prev=x
    }
  }
  let energy=0
  for(let i=0;i<frames;i++) energy+=L[i]*L[i]+R[i]*R[i]
  const gain=rms*Math.sqrt(frames*2/energy)
  const knee=rms*3.35
  for(const data of [L,R]) for(let i=0;i<frames;i++){
    const x=data[i]*gain, over=Math.abs(x)-knee
    data[i]=over<=0?x:Math.sign(x)*(knee+over/(1+over/knee*2))
    if(!loop && frames-i<100) data[i]*=(frames-i-1)/100
  }
  return buffer
}

// March of the wind-up moon scouts. A toy bugle trades its dotted
// call with a fife, then they march back together in sixths.
function hero(n,line){
  const tune=[
    [[0,67,.62,-4],[.75,72,.23],[1,76,.44],[1.5,74,.36]],
    [[0,72,1.12,2],[1.5,67,.37]],
    [[0,69,.38],[.5,72,.37],[1,77,.67,-2],[1.75,76,.22]],
    [[0,74,.85],[1.25,71,.24],[1.5,67,.4]],
    [[0,64,.46,-3],[.5,67,.28],[1,72,.76]],
    [[0,76,.32],[.5,72,.39],[1,69,.68,3]],
    [[0,65,.63],[.75,69,.2],[1,74,.38],[1.5,71,.35]],
    [[0,72,1.22,-2]]
  ]
  for(let i=0;i<16;i++){
    const b=i%8,t=2*i, r=[36,40,41,43,36,33,38,36][b]
    const pair=[[64,67],[60,67],[60,69],[59,65],[60,64],[60,64],[59,65],[64,67]][b]
    n('tuba',t,r,.83,1,-.08,-1.8)
    n('boot',t,42,.39,.59,0,8)
    if(b%2===0)n('tuba',t+1.52,r+7,.37,.57)
    for(const k of pair)n('bugle',t+1,k,.33,.32,-.35)
    n('skin',t+1,53,.35,.54,.3)
    if(b===3||b===7) for(const a of [1.5,1.75])n('skin',t+a,56,.2,.31,.28)
    const fife=(i>=8)!==(b===2||b===3)
    line(fife?'pipe':'bugle',t,tune[b],.83,fife?.26:-.14)
    if(i>=12) n('bugle',t+.02,pair[1],.68,.38,-.32,-2)
    if(b%2) line('bell',t,[[.54,pair[0]+12,.55],[1,pair[1]+12,.66]],.44,.44)
  }
}

// Library hide-and-seek. Tiptoe in three, with rests for the string answers.
function education(n,line){
  const calls=[
    [[0,69,.46,-2],[.5,70,.39],[1,69,1.15],[2.5,65,.39]],
    [[0,62,1.72,2]], [],
    [[.5,64,.4],[1,67,.48],[1.5,70,.39],[2,73,.91,-1]],
    [[0,74,1.35,-3],[1.5,69,.38],[2,65,.62]],
    [[0,67,1.66,-2],[2,64,.44]],[],
    [[1,61,.6],[2,64,.76]],
    [[0,65,1.45,-1],[1.5,69,.42],[2,74,.81]],
    [[0,72,1.82,2],[2,69,.44]],
    [[0,70,.46],[.5,69,.4],[1,67,1.45]],[],
    [[0,62,.44],[.5,65,.44],[1,69,1.35,-2]],
    [[.5,70,.41],[1,67,.89],[2,64,.7]],
    [[0,61,1.2],[1.5,64,.37],[2,69,.83,-3]],[[0,62,1.88]]
  ]
  const triads=[[38,53,57],[34,53,62],[31,55,58],[33,55,61],[38,53,57],[36,52,55],[34,53,62],[33,52,55]]
  calls.forEach((mel,i)=>{
    const t=i*3,[r,a,b]=i===15?triads[0]:triads[i%8]
    n('cello',t,r,1.12,1.18,-.18)
    n('pizz',t+.04,b,.63,.64,.36)
    n('pizz',t+1,a,.71,.83,-.44)
    n('pizz',t+2,b,.68,.83,.44)
    if(i%2 || !mel.length) {
      n('pizz',t+1.5,b+12,.66,.83,.22)
      n('pizz',t+2.5,a+12,.54,.69,-.28)
    }
    if(!mel.length)line('pizz',t,[[0,b+12,.65],[.5,a+12,.66],[1,b,1]],1,-.2)
    line('clarinet',t,mel,.71,.08)
  })
}

// Blue line express. A twelve-bar train blues, swung rail joints,
// walking bass and a sax interrupted by the station horn section.
function experience(n,line){
  const walk=[[34,38,41,44],[39,43,46,40],[34,41,38,36],[34,36,37,38],
    [39,43,46,45],[39,37,36,35],[34,38,41,45],[43,41,38,35],
    [36,39,43,46],[41,45,48,39],[34,38,41,43],[36,40,41,33]]
  const riffs=[
    [[0,65,.56,-5],[.67,68,.29],[1,69,.59,-1],[1.67,70,1.28],[3.67,65,.32]],
    [[0,63,1.08,2],[1.67,60,.89]],[],
    [[.67,62,.3],[1,65,.54],[1.67,68,.3],[2,70,1.46,-3]],
    [[0,73,.8,-1],[1,72,.49],[1.67,70,.83],[2.67,67,1.1]],
    [],[[0,58,.55,-4],[.67,62,.32],[1,65,1.26],[2.67,62,.29],[3,58,.72]],
    [[0,55,1.47,3]],[[.67,60,.32],[1,63,.52],[1.67,67,.31],[2,70,1.6,-2]],
    [[0,69,.85],[1,65,.46],[1.67,63,1.12]],
    [[0,62,.6],[.67,65,.26],[1,70,1.2,-3]],[]
  ]
  walk.forEach((bass,i)=>{
    const t=i*4,ch=[[56,62,65],[55,61,65],[55,62,65],[56,62,65],[55,61,67],[55,61,63],[55,62,65],[53,59,62],[58,63,67],[57,63,67],[55,62,65],[57,63,65]][i]
    bass.forEach((k,j)=>{
      n('pluck',t+j,k,1.04,1.04,-.08)
      n('sand',t+j,50,.52,j%2?.53:.33,.44)
      if(j%2){
        n('sand',t+j+.67,50,.28,.43,-.38)
        n('skin',t+j,48,.44,.46,-.25)
      }else n('boot',t+j,37,.49,.59)
    })
    const hits=!riffs[i].length?[0,.67,1.67,3]:i===0?[0,2.67]:[1.67,3.67]
    for(const a of hits) ch.forEach((k,j)=>n('brass',t+a,k,a===3?.78:.32,.34,(j-1)*.46,a===0?-3:-.6))
    line('sax',t,riffs[i],.84,.14)
    if(i===5||i===11)n('brass',t+3.62,53,.36,.56,-.2,6)
  })
}

// Seven-tooth escapement. Alternating mallets in 2 + 2 + 3.
function projects(n){
  const patterns=[
    [76,71,79,76,83,79,71],[74,69,78,74,81,0,78],
    [72,67,76,72,79,76,72],[71,0,66,71,75,78,0],
    [64,67,71,76,79,0,76],[69,72,76,81,0,76,72],
    [78,0,74,69,66,69,74],[71,75,78,0,71,0,75],
    [83,79,76,0,71,76,79],[81,78,74,69,0,74,78],
    [79,76,72,0,67,72,76],[78,75,71,0,66,0,71],
    [76,0,71,67,64,0,67],[72,0,76,0,81,79,76],
    [74,69,66,62,66,69,74],[75,0,71,0,66,0,63]
  ]
  patterns.forEach((row,i)=>{
    const t=i*3.5,r=[40,38,36,35,40,33,38,35][i%8]
    row.forEach((k,j)=>{
      if(k)n('bar',t+j*.5,k,.72,j%2?.54:.88,j%2?.38:-.38)
      if(j===0||j===4)n('spring',t+j*.5,r+(j?12:0),.95,1.25,-.09,j?-6:4)
      if(j===2||j===6)n('wood',t+j*.5,59+j,.31,.68,.26)
    })
    n('boot',t,39,.6,.77)
    if(i%2) {
      n('spring',t+1,r+19,.9,.86,.18,-7)
      n('sand',t+2.75,50,.4,.39,-.39)
    }
  })
}

// Harbour mailboat. Bellows in two broad pulses per six eighths,
// twin free reeds beating slightly apart, with a boot on the deck.
function contact(n,line){
  const verse=[
    [[0,67,1.43,-2],[1.5,71,.47],[2,74,.92]],
    [[0,74,.93],[1,76,.44],[1.5,74,.94],[2,71,.82]],
    [[0,72,1],[1,71,.43],[1.5,69,1.34]],
    [[0,62,1.86,2],[2,64,.48],[2.5,66,.48]],
    [[0,67,.94],[1,69,.44],[1.5,71,1.28]],
    [[0,72,1.37],[1.5,76,.92],[2.5,72,.46]],
    [[0,71,.92],[1,67,.43],[1.5,69,1.35,-1]],
    [[0,67,2.42]]
  ]
  for(let i=0;i<16;i++){
    const b=i%8,t=3*i,r=[43,35,36,38,40,36,38,43][b]
    const [a,c]=[[59,62],[59,62],[55,60],[54,60],[55,59],[55,60],[54,57],[55,59]][b]
    for(const j of [0,1.5]){
      n('fold',t+j,r+(j?7:0),1.28,.76,-.23)
      n('boot',t+j,39,.62,j?.51:.87,0,5)
      n('fold',t+j+.5,a,.9,.37,-.47)
      n('reeds',t+j+.52,c,.91,.35,-.3)
    }
    const song=i===8?[[0,79,1.3,-2],[1.5,74,.94],[2.5,71,.45]]:
      i===12?[[0,71,1.4],[1.5,67,.94],[2.5,71,.45]]:verse[b]
    line('reeds',t,song,.57,.11)
    for(const [at,k,d] of song)n('fold',t+at+.016,k+.105,d,.42,.43)
    if(i>=8)n('pipe',t,c+12,1.38,.31,-.48)
    if(b%2)n('wood',t+2.52,50,.34,.49,.28)
  }
}
const tracks={hero:[32,114,hero],education:[48,104,education],
  experience:[48,138,experience],projects:[56,162,projects],contact:[48,126,contact]}

// The animation runs in fractions of one trip, regardless of host duration.
function doors(id){
  return (n,line,L,R)=>{
    n('spring',0,45,.29,1.12,-.27,17)
    n('tuba',.059,53,.31,.68,.26,-13)
    for(let j=0;j<5;j++){
      n('wood',.06+j*.077,63-3*j,.08,.69,j%2?.51:-.51)
      n('sand',.06+j*.077,50,.066,.32)
    }
    n('boot',.418,39,.19,1.31,0,9)
    n('wood',.42,67,.12,1.05,-.1,-5)
    n('wood',.507,57,.133,.93,.1,4)
    // The pilot whistles through the keyhole, then slides down in pitch.
    let phase=0
    for(let j=Math.ceil(.22*L.length); j<.78*L.length;j++){
      const p=(j/L.length-.22)/.56
      const arch=Math.sin(Math.PI*p)
      phase+=Math.PI*2*(338+418*arch-106*p+14*Math.sin(34*p))/rate
      const y=arch*(.52*Math.sin(phase)+.065*Math.sin(2*phase))
      L[j]+=y*(1.55-1.1*p)
      R[j]+=y*(.45+1.1*p)
    }
    n('spring',.58,58,.18,.74,.15,-13)
    n('wood',.625,62,.09,.66,-.35)
    const [lead,bass,third,up]={
      hero:['bugle','tuba',4,7],education:['clarinet','cello',3,12],
      experience:['brass','pluck',4,9],projects:['bar','spring',3,15],
      contact:['reeds','fold',4,12]
    }[id]
    const r=pitches[id]
    n(bass,.7,r-17,.114,.81,-.18,-3)
    n(bass,.813,r-12,.187,.96,-.15)
    line(lead,0,[[.67,r+7,.082,-3],[.751,r+third,.067],[.813,r+up,.185,-1]],.79,.18)
    n(lead,.816,r,.18,.48,-.33)
    n('skin',.812,57,.149,.48,.29)
    if(id==='projects')n('bar',.902,r+12,.097,.65,-.42)
  }
}

const buttons={
  start:['bugle',[[0,60,.11,-5],[.086,67,.1],[.16,72,.19,-2]]],
  select:['pizz',[[0,64,.1],[.054,71,.14,-2]]],
  gallery:['bell',[[0,60,.18],[.07,64,.18],[.14,72,.21,-3]]],
  item:['wood',[[0,65,.09,-4],[.038,72,.08]]],
  back:['fold',[[0,67,.116],[.082,55,.177,5]]]
}
const hops={
  hero:['pipe',5,-4],education:['pizz',7,-1],experience:['brass',4,-5],
  projects:['bar',12,-2],contact:['reeds',3,2],ui:['spring',5,-3]
}

export function createScore(ctx){
  const bank=orchestra(),cache=new Map(),effects=new Set()
  function bus(parent,amount){
    const g=ctx.createGain()
    g.gain.value=amount
    g.connect(parent)
    return g
  }
  const master=bus(ctx.destination,0),music=bus(master,1)
  let active,enabled=false,trip,last=-1
  function ramp(param,t,target,time){
    const current=param.value
    if(param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(t)
    else param.cancelScheduledValues(t)
    param.setValueAtTime(current,t)
    param.linearRampToValueAtTime(target,t+time)
  }
  function play(buffer,loop,level,t){
    const source=ctx.createBufferSource(),node=bus(loop?music:master,level)
    const sound={source,gain:node.gain}
    source.buffer=buffer
    source.loop=loop
    source.connect(node)
    if(!loop)effects.add(sound)
    source.onended=()=>{
      effects.delete(sound)
      if(trip===sound)trip=null
      source.disconnect()
      node.disconnect()
    }
    source.start(t)
    return sound
  }
  function end(sound,t,release){
    ramp(sound.gain,t,0,release)
    sound.source.stop(t+release+.003)
  }
  function destination(id){
    id=place(id)
    if(active?.id===id)return
    if(!cache.has(id))cache.set(id,paint(ctx,bank,...tracks[id],.0235,true))
    const t=ctx.currentTime
    if(active)end(active,t,.105)
    active=play(cache.get(id),true,0,t)
    active.id=id
    ramp(active.gain,t,1,.045)
  }
  function fade(on){
    if(enabled===!!on)return
    enabled=!!on
    if(enabled&&!active)destination('hero')
    const t=ctx.currentTime
    ramp(master.gain,t,on?1:0,on?.047:.043)
    if(!on){
      for(const fx of effects)end(fx,t,.012)
      effects.clear()
      trip=null
      last=-1
      ramp(music.gain,t,1,.055)
    }
  }
  function flight(seconds,hz,to,from){
    if(!enabled||!(seconds>0))return
    const buffer=paint(ctx,bank,1,60/seconds,doors(place(to)),.049)
    const t=ctx.currentTime
    if(trip)end(trip,t,.018)
    trip=play(buffer,false,1,t)
    ramp(music.gain,t,.26,seconds*.085)
    music.gain.setValueAtTime(.26,t+seconds*.52)
    music.gain.linearRampToValueAtTime(.6,t+seconds*.74)
    music.gain.linearRampToValueAtTime(1,t+seconds)
  }
  function chime(hz,id){
    if(!enabled)return
    const [voice,jump,bend]=hops[id]||hops.ui
    const key=60+Math.round(8*Math.log2((hz||392)/330))
    const clip=paint(ctx,bank,.157,60,(n,line)=>{
      line(voice,0,[[0,key,.084,bend],[.055,key+jump,.1,-1,.78]],1,.1)
    },.018)
    const t=ctx.currentTime
    play(clip,false,t-last<.22?.68:1,t)
    last=t
  }
  function activate(action){
    if(!enabled||!Object.hasOwn(buttons,action))return
    const [voice,notes]=buttons[action]
    const len=notes.at(-1)[0]+notes.at(-1)[2]
    const clip=paint(ctx,bank,len,60,(n,line)=>line(voice,0,notes,1,0),action==='item'?.017:.023)
    play(clip,false,1,ctx.currentTime)
  }
  return {fade,destination,chime,flight,activate}
}
