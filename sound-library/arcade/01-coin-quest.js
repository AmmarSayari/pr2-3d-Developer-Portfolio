// Coin Quest • six chip voices, a noise register and a little pattern player.
// Render only the current cartridge on first use. No sequencer timers.
const rate = 9600
const ids = ['hero', 'education', 'experience', 'projects', 'contact']
const index = id => Math.max(0, ids.indexOf(id))
const frequency = key => 440 * 2 ** ((key - 69) / 12)
function timbre(...weights) {
  const data = new Float32Array(1024)
  weights.forEach((w, h) => {
    for (let i = 0; i < 1024; i++) data[i] += w * Math.sin(i * (h+1) * Math.PI / 512)
  })
  return data
}
const square = timbre(1,0,.32,0,.16)
const coin = timbre(1,.47,-.18,-.12,.08)
const celesta = timbre(1,.09,0,.34,.09)
const guitar = timbre(1,-.42,.29,-.16,.11)
const brass = timbre(1,.62,.27,.05,-.1)
const bubble = timbre(1,0,-.15,.04,.02)
const hiss = new Float32Array(1024)
let seed = 779
for (let i=0; i<1024; i++) {
  seed = (seed * 16807) % 2147483647
  hiss[i] = seed / 1073741824 - 1
}

function render(ctx, seconds) {
  const n = Math.round(seconds * rate)
  const buffer = ctx.createBuffer(2, n, rate)
  const l = buffer.getChannelData(0), r = buffer.getChannelData(1)
  // Linear pitch ramps give the springs, toms and bubbles their own articulation.
  function hit(w, time, length, key, amp, pan=0, bend=0, decay=.35) {
    const start = Math.round(time * rate)
    const count = Math.round(length * rate)
    const attack = 1 / Math.min(48, count * .16)
    const release = 1 / Math.min(count * .4, 480)
    const left = amp * (1-pan), right = amp * (1+pan)
    let step = w === hiss ? key : 1024 * frequency(key) / rate
    const delta = bend ? step * (2 ** (bend/12)-1) / count : 0
    let phase = 0
    for (let i=0,j=start; i<count; i++,j++) {
      if (j >= n) j -= n
      const env = Math.min(1,i*attack,(count-i)*release) * (1-decay*i/count)
      const s = env * w[phase & 1023]
      l[j] += s * left
      r[j] += s * right
      phase += step
      step += delta
    }
  }
  function drum(kind,t,amp=1,pan=0) {
    if (kind==='k') hit(bubble,t,.127,48,amp,pan,-19,1)
    if (kind==='s') {
      hit(square,t,.078,56,.47*amp,pan,-9,1)
      hit(hiss,t,.102,.54,.81*amp,pan,0,1)
    }
    if (kind==='t') hit(hiss,t,.041,.983,amp,pan,0,1)
    if (kind==='b') hit(coin,t,.079,65,amp,pan,-15,1)
  }
  function finish(rms,limit) {
    let peak=0, energy=0
    for (let j=0;j<n;j++) {
      peak=Math.max(peak,Math.abs(l[j]),Math.abs(r[j]))
      energy+=l[j]*l[j]+r[j]*r[j]
    }
    const gain=rms*Math.sqrt(2*n/energy)
    if (peak*gain>limit) {
      // Round off just the strongest coincidences of drums and melody.
      const knee=limit*.75
      const round=x=>Math.abs(x)<=knee ? x :
        Math.sign(x)*(knee+(limit-knee)*Math.tanh((Math.abs(x)-knee)/(limit-knee)))
      for (let j=0;j<n;j++) { l[j]=round(l[j]*gain); r[j]=round(r[j]*gain) }
    } else {
      for (let j=0;j<n;j++) { l[j]*=gain; r[j]*=gain }
    }
    return buffer
  }
  return {hit,drum,finish}
}

// Two octaves of scale degrees. Each character is an eighth, '-' holds,
// '.' rests. The castle's second eighth lands on the last triplet.
const major = [0,2,4,5,7,9,11]
const minor = [0,2,3,5,7,8,10]
const maps = [
  { bpm:136, base:60, scale:major, voice:coin, bass:'cfagdgcg facefdgg',
    tune:`e.geC-.g a.acF-e. C-aba.e. dg.bD--.
          fa.d.fag b-g.d.bd C.egG-E. D-b.g-.d
          A-G.Fe.c g.e.deg. Cba.e-c. g-.eg.C.
          FaC.a.g. f-ed.f.a bD.g.D-b g-.d..cd` },
  { bpm:94, base:57, scale:[0,2,3,5,7,8,11], voice:celesta, bass:'cadf eecd fdac dfec',
    tune:`C--.bg e-.c.e f-a.D- C.a-f. b--.eg E-D.b- C--... .fed..
          a-.C.a D-.a.f E--.C. g-e.c. d-f.a- F--.DC b-e.gb c---.g` },
  { bpm:172, base:62, scale:[0,2,4,5,7,9,10], voice:guitar, bass:'ccbf ccgf aafb ggbc',
    tune:`g-gg.ag. C-.ga-C. b-ag.f-d c--.df.a g-.gC-DD E-D.C-ag d.dg.b-d f--.a-f.
          e-aa.a-C E-C.a-ge f-af.C-a b--.ga.b D-d.g-D. b-ag.d.g f-db.agf e---.deg` },
  { bpm:112, base:53, scale:minor, voice:brass, bass:'ccge fdgc aebg fggc',
    tune:`c.g.ec.g C-.b.g-e d.gg.b.d e.b.ge.d f.af.c-a d-.f.ed. g.d.b.dg c---.ge.
          a.ca.C-e g-.e.g-b b.f.db.f g-g.d.b. F.ca.fe. d.gb.g.d b-d.g-b. C-.gc...` },
  { bpm:118, base:60, scale:major, voice:bubble, bass:'ffcg ddgc faeg dggc',
    tune:`a--C.a.g f.a.C--a g-e..deg b--.D-g. f-a.D-.a .fed.a.f g-b..D-b C---.eg.
          F-.C.a-C E--a.ge. b.gb.E-d D-.b.g.. .aD.f-a. b--.ag.d g.D-b.ga e-c..egC` }
]
function level(ctx,k) {
  const { bpm,base,scale,voice,bass,tune }=maps[k]
  const beat=60/bpm, width=k===1?3:4
  const {hit,drum,finish}=render(ctx,16*beat*width)
  const degree=i=>base+scale[i%7]+12*Math.floor(i/7)
  const roots=bass.replace(/ /g,'')
  const step=i=>i/2+(k===3 && i%2 ? 1/6 : 0)
  tune.trim().split(/\s+/).forEach((line,bar)=>{
    const time=x=>(bar*width+x)*beat
    const root='cdefgab'.indexOf(roots[bar])
    const low=degree(root)-24+(k===3?12:0)
    const third=degree(root+2)-12, fifth=degree(root+4)-12
    const fill=bar%4===3
    for(let i=0;i<line.length;i++) {
      const d='cdefgabCDEFGAB'.indexOf(line[i])
      if(d<0) continue
      let end=i+1
      while(line[end]==='-') end++
      const t=time(step(i)), key=degree(d)
      const length=beat*(step(end)-step(i))*[.77,1.38,.89,.85,1.02][k]
      hit(voice,t,length,key,1,-.09,k===4?1.15:0,[.46,1,.27,.5,.79][k])
      if(k===1 || k===4) hit(bubble,t+beat*.75,length*.83,key-12,.29,.48,0,1)
      if(k===2 && end-i>1) hit(square,t,length,key-12,.39,.22)
    }
    if(k===0) {
      // Springboard title: octave jumps, short offbeat chords, tumbling fills.
      for(let i=0;i<4;i++) {
        hit(square,time(i),beat*.71,low+(i===2?7:0),.89)
        hit(bubble,time(i+.5),beat*.32,low+12,.53,.1)
        hit(square,time(i+.5),beat*.32,i%2?third:fifth,.43,.36)
        drum(i%2?'s':'k',time(i),.91)
        drum('t',time(i+.5),.32,-.3)
      }
      if(fill) for(let i=0;i<4;i++) drum(i===3?'s':'b',time(3+i*.25),.67,i*.18-.3)
    } else if(k===1) {
      // Hidden stacks: three-beat clock, struck keys, a page-turn answer.
      hit(bubble,time(0),beat*2.65,low+12,.92,0,0,.92)
      for(const i of [1,2]) {
        hit(square,time(i),beat*.55,third,.45,-.42,0,.92)
        hit(bubble,time(i),beat*.68,fifth,.65,.39,0,.93)
        drum('b',time(i),.26,.31)
      }
      if(bar%2) hit(celesta,time(2.5),beat*.91,degree(root+4),.48,.42,0,1)
    } else if(k===2) {
      // Elevated line: running eighths, double wheels and a backbeat.
      for(let i=0;i<8;i++) {
        const t=time(i/2)
        hit(square,t,beat*.41,low+[0,0,7,12,0,7,12,7][i],.81)
        drum(i%4===2?'s':i%2?'t':'k',t,i%2?.42:1.02)
        drum('t',time(i/2+.25),.26,i%2?.4:-.4)
        if(i===3 || i===6) hit(guitar,t,beat*.37,fifth,.56,.39)
      }
      if(fill) drum('s',time(3.75),.72)
    } else if(k===3) {
      // Swinging drawbridge, low growl and alternating hammer strikes.
      for(let i=0;i<4;i++) {
        hit(guitar,time(i),beat*.58,low-12+(i%2?7:0),1.03)
        hit(square,time(i+2/3),beat*.29,low,.65,.22,-2)
        drum(i%2?'s':'k',time(i),1.23)
        drum('b',time(i+2/3),.49,-.37)
        if(i%2) hit(celesta,time(i),.119,fifth+12,.46,.44,-1,1)
      }
    } else {
      // Tidal syncopation: round sliding bass, clipped chords and bongos.
      for(const x of [0,1.5,2.75]) hit(bubble,time(x),beat*.98,low+(x?7:0),1,0,-1,.67)
      for(const x of [.5,1.5,3.5]) {
        hit(coin,time(x),beat*.35,third,.49,.38,0,.84)
        hit(square,time(x),beat*.36,fifth,.42,-.36,0,.8)
      }
      for(const x of [0,.75,2,2.5,3.25]) drum('b',time(x),.46,x/5-.35)
      if(bar%2) hit(bubble,time(3),beat*.48,55,.48,.45,12,.87)
    }
  })
  return finish(.023,.109)
}

function change(ctx,k,seconds) {
  const {hit,drum,finish}=render(ctx,seconds)
  const s=seconds/1.25
  // Pipe steps shorten as the teeth meet.
  ;[72,67,64,60,55,52,48].forEach((key,i)=>{
    hit(square,s*(i*.088-i*i*.002),s*.094,key,.95,0,-3,.57)
    hit(bubble,s*i*.075,s*.092,key-12,.68,0,-4)
  })
  // Two halves of the switch engage at the lock.
  drum('s',s*.484,.93,-.26)
  drum('k',s*.525,1.56)
  hit(brass,s*.525,s*.147,51,1.14,.16,-14,.94)
  drum('t',s*.53,.89,.2)
  // The shuttle collects a line of stars from left to right.
  ;[60,64,67,72,76,79,76,72].forEach((key,i)=>{
    hit(coin,s*(.275+i*.085),s*.1,key,.46,i*.22-.77,0,.92)
  })
  // Reveal on the new level's tonic, independent of the bed swap.
  const {base,voice,scale}=maps[k]
  const steps=[[0,2,4,7],[4,2,1,0],[0,4,6,7],[7,6,4,0],[2,4,5,7]][k]
  steps.forEach((d,i)=>{
    const key=base+(d===7?12:scale[d])
    const t=s*(.743+i*.113)
    hit(voice,t,s*(i===3?.168:.11),key,1.03,.08)
    hit(square,t,s*.105,key-12,.53,-.14)
    drum(i===3?'k':'b',t,.48)
  })
  return finish(.048,.192)
}

// Short phrases in MIDI keys. The optional second note field is a bend in semitones.
const effects = {
  hero: [coin, .061, [60,7],[72]],
  education: [celesta,.069,[69],[76]],
  experience: [guitar,.055,[50,4],[57,3]],
  projects: [square,.052,[65],[60,-2]],
  contact: [bubble,.075,[60,12],[76,-4]],
  ui: [square,.052,[60,5],[67]],
  start: [coin,.085,[60],[64],[67],[72,2]],
  select: [guitar,.074,[62],[69],[74]],
  gallery: [brass,.082,[53],[56],[60],[65]],
  item: [bubble,.05,[60,4],[65]],
  back: [square,.069,[67],[62],[55,-2]]
}
function effect(ctx,id,action) {
  const [voice,spacing,...notes]=effects[id]
  const {hit,finish}=render(ctx,spacing*(notes.length+.36))
  notes.forEach(([key,bend],i)=>{
    hit(voice,i*spacing,spacing*(i===notes.length-1?1.35:.94),key,1,0,bend,.69)
  })
  return action ? finish(.016,.043) : finish(.011,.031)
}

export function createScore(ctx) {
  const main=ctx.createGain(), music=ctx.createGain()
  main.gain.value=0
  music.connect(main)
  main.connect(ctx.destination)
  const loops=new Map(), clips=new Map(), active=new Set()
  let enabled=false, opening=-1, quiet=-1, current
  let actionEnd=-1, travelEnd=-1, hover=-1
  function play(buffer,bus,start,loop=false) {
    const src=ctx.createBufferSource()
    src.buffer=buffer
    src.loop=loop
    src.connect(bus)
    if(!loop) {
      active.add(src)
      src.onended=()=>active.delete(src)
    }
    src.start(start)
    return src
  }
  function destination(id) {
    const k=index(id)
    if(current?.k===k) return
    if(!loops.has(k)) loops.set(k,level(ctx,k))
    const bus=ctx.createGain()
    bus.connect(music)
    const t=ctx.currentTime
    if(current) {
      const {src,vol,start}=current
      vol.cancelScheduledValues(t)
      vol.linearRampToValueAtTime(Math.min(1,(t-start)/.055),t)
      vol.linearRampToValueAtTime(0,t+.055)
      src.stop(t+.06)
    }
    const vol=bus.gain
    vol.value=0
    vol.setValueAtTime(0,t)
    vol.linearRampToValueAtTime(1,t+.055)
    current={k,src:play(loops.get(k),bus,t,true),vol,start:t}
  }
  function fade(on) {
    if(enabled===on) return
    enabled=on
    if(on && !current) destination('hero')
    const t=ctx.currentTime, g=main.gain
    if(on) {
      opening=Math.max(t,quiet+.002)
      g.setValueAtTime(0,opening)
      g.linearRampToValueAtTime(1,opening+.048)
      return
    }
    if(t<=opening) g.cancelScheduledValues(opening)
    else {
      g.cancelScheduledValues(t)
      g.linearRampToValueAtTime(Math.min(1,(t-opening)/.048),t)
      quiet=t+.031
      g.linearRampToValueAtTime(0,quiet)
    }
    for(const src of active) src.stop(Math.max(t,quiet))
    active.clear()
    actionEnd=travelEnd=hover=-1
  }
  function flight(seconds,hz,to,from) {
    if(!enabled || seconds<=0 || ctx.currentTime<travelEnd) return
    const k=index(to)
    const sound=change(ctx,k,seconds)
    // An additive control signal ducks both level loops. Its lifetime is
    // exactly that of the cue, including when mute cuts the cue short.
    const duck=ctx.createBuffer(1,Math.round(seconds*rate),rate)
    const data=duck.getChannelData(0)
    for(let i=0;i<data.length;i++) {
      const x=i/data.length
      data[i]=-.76*Math.min(1,x/.054,(1-x)/.23)
    }
    const start=Math.max(ctx.currentTime,opening)
    play(duck,music.gain,start)
    play(sound,main,start)
    travelEnd=start+seconds
  }
  function signal(id,action) {
    if(!enabled || ctx.currentTime<actionEnd || ctx.currentTime<travelEnd) return
    if(!clips.has(id)) clips.set(id,effect(ctx,id,action))
    const clip=clips.get(id), t=Math.max(ctx.currentTime,opening)
    let bus=main
    if(action) {
      actionEnd=t+clip.duration
      if(t-hover<.16) {
        bus=ctx.createGain()
        bus.gain.value=.72
        bus.connect(main)
      }
    } else hover=t
    play(clip,bus,t)
  }
  function activate(action) {
    if(['start','select','gallery','item','back'].includes(action)) signal(action,true)
  }
  function chime(hz,id) {
    signal(ids.includes(id)?id:'ui',false)
  }
  return {fade,destination,chime,flight,activate}
}
