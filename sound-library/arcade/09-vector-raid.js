// VECTOR RAID — five cartridges and a shared cabinet.
const RATE = 12000
const { sin, cos, PI, min, max, round, sqrt } = Math
const ids = ['hero','education','experience','projects','contact']
const hz = key => 440 * 2 ** ((key-69)/12)

// Limited-partial waves keep the pulse edges soft on small speakers.
function table(partials) {
  const data = new Float32Array(1024)
  for (let i=0;i<1024;i++) {
    const t = i*PI/512
    for (let k=0;k<partials.length;k++) data[i] += partials[k]*sin((k+1)*t)
  }
  return data
}
const roundWave = table([1,.06])
const square = table([1,0,.29,0,.11,0,.038])
const narrow = table([1,.62,.23,-.08,-.17,-.09])
const brass = table([1,-.44,.24,-.15,.085,-.04])
const reed = table([1,.04,-.19,.11])
const tine = table([1,.24,0,0,.19])
const grit = table([.57,-.52,.44,.28,-.16,.14,.07])
const pcm = new Map()

// Paint directly onto the loop, carrying release tails over the seam.
function cartridge(ctx, seconds, repeat = false) {
  const count = round(seconds*RATE)
  const buffer = ctx.createBuffer(2,count,RATE)
  const l = buffer.getChannelData(0), r = buffer.getChannelData(1)
  function add(src,at,amp,pan=0) {
    let p = round(at*RATE)
    const a = amp*(1-pan), b = amp*(1+pan)
    for (let i=0;i<src.length;i++) {
      if (p>=count) { if (!repeat) break; p -= count }
      l[p] += a*src[i]
      r[p++] += b*src[i]
    }
  }
  function play(wave,key,at,duration,amp,pan=0,sustain=.65,attack=.006,drift=0) {
    let p = round(at*RATE)
    const n = round(duration*RATE)
    const rise = 1/max(1,attack*RATE), fall = 1/max(1,min(n*.28,RATE*.095))
    const step = hz(key)*1024/RATE
    const change = step*drift/n
    const a = amp*(1-pan), b = amp*(1+pan)
    let phase = 0
    for (let i=0;i<n;i++) {
      if (p>=count) { if (!repeat) break; p -= count }
      const env = min(1,i*rise,(n-1-i)*fall)
      const value = wave[phase&1023]*env*(1-(1-sustain)*i/n)
      l[p] += a*value
      r[p++] += b*value
      phase += step+change*i
    }
  }
  function finish(rms,ceiling) {
    let energy=0
    for (let i=0;i<count;i++) energy+=l[i]*l[i]+r[i]*r[i]
    const scalar = rms*sqrt(2*count/max(.001,energy))
    const k = 1/(ceiling*ceiling)
    for (let i=0;i<count;i++) {
      const a=l[i]*scalar,b=r[i]*scalar
      l[i]=a/sqrt(1+k*a*a)
      r[i]=b/sqrt(1+k*b*b)
    }
    return buffer
  }
  return { play,add,finish }
}

// Small one-shot ROM: swept membrane plus a filtered shift register.
function drum(name) {
  if (pcm.has(name)) return pcm.get(name)
  const [length,root,drop,decay,dust,filter] = {
    floor:[.32,68,66,9,.035,.58], rack:[.22,121,87,14,.07,.67],
    block:[.084,354,83,38,.23,.42], kick:[.23,51,129,17,.09,.6],
    snare:[.18,163,50,20,1.25,.49], chip:[.056,0,0,62,1,.87],
    clamp:[.106,117,170,34,.65,.68], shot:[.142,96,612,24,.12,.39]
  }[name]
  const data=new Float32Array(round(length*RATE))
  let phase=0, seed=8927, low=0, previous=0
  for(let i=0;i<data.length;i++) {
    seed=(Math.imul(seed,1664525)+1013904223)|0
    low+=filter*(seed/2147483648-low)
    const t=i/RATE
    phase+=2*PI/RATE*(root+drop*Math.exp(-t*decay*3.2))
    const skin=sin(phase+.14*sin(phase*2))
    const noise=name==='chip' ? low-previous : low
    const env=min(1,i/18,(data.length-1-i)/112)*Math.exp(-t*decay)
    data[i]=env*(skin+dust*noise)
    previous=low
  }
  pcm.set(name,data)
  return data
}

// Sixteenth-note grid. Each score defines its own metre, articulation,
// voicing and rhythm section. Fractional steps carry the swing.
function level(ctx,bpm,steps,bars,write) {
  const u=15/bpm
  const mix=cartridge(ctx,bars*steps*u,true)
  for(let bar=0;bar<bars;bar++) {
    const time=s=>(steps*bar+s)*u
    const note=(wave,key,s,len,amp,pan,hold,attack,drift)=>
      mix.play(wave,key,time(s),len*u,amp,pan,hold,attack,drift)
    const hit=(name,s,amp,pan)=>mix.add(drum(name),time(s),amp,pan)
    write(bar,note,hit)
  }
  return mix.finish(.0238,.108)
}

// Orbit Select: two mutually answering sequencers over tuned toms.
function hero(ctx) {
  return level(ctx,124,16,8,(bar,n,h)=>{
    const root=[40,40,36,38,40,43,45,38][bar]
    const third=[3,3,4,4,3,4,3,4][bar]
    const cells=[12,19,24,19,12+third,19,26,24]
    for(let j=0;j<8;j++) {
      const key=root+cells[(j+(bar%2)*3)%8]
      n(square,key,j*2,1.58,.43,-.28,.18)
      if(j!==3 && j!==7) n(tine,root+[31,24,24+third,19][(bar+j)%4],j*2+1,1.24,.26,.36,.05)
    }
    for(const s of [0,6,10]) {
      h('floor',s,1.12)
      n(roundWave,root,s,3.45,.83)
    }
    h('rack',3,.58,.22)
    h('rack',12,.69,-.17)
    if(bar%2) h('rack',14.5,.5,.29)
    if(bar===3 || bar===7) n(narrow,root+31,13,2.8,.33,.13,.32,.015,-.09)
  })
}

// The Orrery: uneven five-eighth phrases. A shadow of each wooden key
// catches on the other side of the chart; no kit or repeating bass ostinato.
function education(ctx) {
  const puzzles=[
    [[0,67],[3,74],[7,69]], [[1,70],[5,65]],
    [[0,62],[4,67],[6,72]], [[2,69],[7,65]],
    [[0,67],[2,70],[5,77]], [[0,74],[6,72],[8,69]],
    [[1,65],[5,67]], [[0,62],[4,69],[7,67]]
  ]
  return level(ctx,76,10,8,(bar,n,h)=>{
    const root=[43,39,41,38,43,46,41,38][bar]
    n(reed,root,0,9.8,.52,0,.28,.062)
    n(roundWave,root+19,1.5,8.8,.25,.27,.14,.12)
    for(const [s,k] of puzzles[bar]) {
      n(tine,k,s,3.8,.62,-.24,.03,.004)
      n(roundWave,k+12,s,.74,.22,-.1,.01)
      n(reed,k,s+1.52,2.5,.16,.51,.03)
      h('block',s,.23,-.17)
    }
    h('block',bar%2 ? 3 : 8.4,.16,.42)
  })
}

// Skyline Express: electric octave bass, gated backbeat, bright offbeat
// chords and a legato lead threaded through the Riyadh skyline.
function experience(ctx) {
  const line=[
    [[0,73,3],[3,76,2],[6,78,5],[12,76,2],[14,73,2]],
    [[0,71,6],[7,69,3],[11,71,4]],
    [[1,69,2],[4,73,3],[8,76,6]], [[0,71,4],[5,68,3],[10,64,5]],
    [[0,66,4],[4,69,2],[7,73,6],[14,71,2]],
    [[0,69,3],[3,66,3],[8,64,6]],
    [[0,69,2],[3,71,2],[6,73,4],[11,76,3]], [[0,75,3],[4,71,5],[11,68,4]]
  ]
  return level(ctx,108,16,8,(bar,n,h)=>{
    const root=[45,40,42,38,42,38,45,40][bar]
    const third=root===42 ? 3 : 4
    for(const s of [0,6,8,11]) h('kick',s,1.45)
    for(const s of [4,12]) { h('snare',s,1.13); h('snare',s+.18,.46,.34) }
    for(const s of [2,6,10,14]) h('chip',s,.34,.24)
    for(const s of [0,3,6,8,10,14]) n(reed,root+(s===3||s===10?12:0),s,1.92,.71)
    for(const s of [2,7,13]) for(const key of [12,12+third,19]) {
      n(brass,root+key,s,1.81,.19,-.34,.46,.014)
      n(square,root+key+.09,s,1.72,.12,.36,.37,.016)
    }
    for(const [s,k,d] of line[bar]) n(narrow,k,s,d-.16,.34,.08,.69,.017)
  })
}

// Hive Reactor: F minor, broken double-time drums and chromatic waves of
// pulse-width invaders. Empty steps leave room for the answering cannon.
function projects(ctx) {
  return level(ctx,151,16,8,(bar,n,h)=>{
    const root=[41,41,37,36,41,44,37,36][bar]
    const swarm=bar%2 ? [19,18,15,12,11,12] : [12,15,19,24,23,19]
    for(const s of [0,2,5,8,9,13]) h('kick',s,1.4)
    for(const s of [4,12]) h('snare',s,1.14,-.12)
    for(const s of [1,3,6,7,10,11,14]) h('chip',s,.25,.28)
    for(const s of [0,2,3,5,6,8,10,11,13,14]) {
      n(brass,root+(s%3===0?12:0),s,.86,.82,0,.43,.003)
    }
    swarm.forEach((k,j)=>n(grit,root+k+7,[0,1,2,6,7,8][j],.88,.51,j%2?.38:-.38,.31,.003))
    n(square,root+24,10,2.4,.39,-.24,.32,.006,-.36)
    h('shot',bar%2 ? 15 : 12.5,.63,.36)
  })
}

// Clear Signal: a six-eight victory interlude with a wide detuned choir.
function contact(ctx) {
  const chords=[[48,55,59,64],[45,52,55,60],[41,48,57,64],[43,50,57,62],
    [40,47,55,62],[45,52,59,64],[41,48,55,60],[43,50,59,65]]
  const song=[[76,79,83],[81,76,72],[77,76,72],[74,71,67],
    [71,74,79],[81,79,76],[72,76,79],[77,74,71]]
  return level(ctx,86,12,8,(bar,n,h)=>{
    chords[bar].forEach((k,i)=>{
      n(reed,k,i*.22,12.25-i*.22,.26,-.47,.79,.115)
      n(square,k+.075,i*.22,11.95-i*.22,.21,.47,.65,.158)
    })
    n(roundWave,chords[bar][0]-12,0,6.4,.78)
    n(roundWave,chords[bar][0]-5,6,5.7,.55)
    song[bar].forEach((k,i)=>{
      n(roundWave,k,[0,4,6][i],[3.8,1.9,5.5][i],.43,.04,.55,.035)
      n(tine,k-12,[0,4,6][i],2,.18,.28,.08)
    })
    h('rack',6,.42,-.21)
    h('chip',10,.19,.18)
  })
}

const stages = [hero,education,experience,projects,contact]
const codes = [
  [52,59,64,71], [67,74,69,62], [61,64,71,73],
  [65,64,60,53], [67,72,76,79]
]

function change(ctx,seconds,index) {
  const mix=cartridge(ctx,seconds)
  const {play,add}=mix
  const unit=seconds/1.25
  // The shield folds into the teeth. Faster register changes towards lock.
  const teeth=[0,.107,.197,.274,.339,.394,.44,.479,.51]
  teeth.forEach((t,i)=>{
    play(i%2 ? brass : square,70-i*3,t*unit,.098*unit,.58,i%2?.28:-.28,.34,.003,-.19)
    add(drum('block'),t*unit,.32,i%2?-.37:.37)
  })
  play(narrow,45,0,.524*unit,.58,0,.36,.011,-.58)
  // Two lock pins and the blast-door latch.
  add(drum('clamp'),.495*unit,.94,-.46)
  add(drum('clamp'),.525*unit,1.25,.34)
  add(drum('floor'),.525*unit,1.27)
  play(square,60,.525*unit,.069*unit,.48,0,.2,.002,-.5)
  // Nine shots track the shuttle, separated into three banks of three.
  for(let i=0;i<9;i++) {
    const p=[0,.085,.17,.365,.45,.535,.765,.85,.935][i]
    const at=(.275+.7*p)*unit, pan=(p-.5)*1.65
    play(narrow,76-(i%3)*3,at,.094*unit,.47,pan,.08,.002,-.66)
    add(drum('shot'),at,.49,pan)
  }
  // Unlock, then read the target cartridge's four-bit mission code.
  add(drum('clamp'),.725*unit,.82,-.13)
  play(brass,37,.725*unit,.417*unit,.48,0,.15,.022,.77)
  const ink=[square,tine,narrow,grit,reed][index]
  codes[index].forEach((key,i)=>{
    const at=(.887+i*.073)*unit
    play(ink,key,at,(i===3?.143:.069)*unit,.71,.12,.41,.004)
    play(roundWave,key-12,at,.102*unit,.48,-.17,.19)
  })
  return mix.finish(.054,.175)
}

// Each entry is [voice, MIDI key, start in ms, length in ms, strength].
const buttons={
  hero:[[square,64,0,59,1],[tine,71,42,64,.66]],
  education:[[tine,67,0,88,1],[roundWave,74,49,67,.67]],
  experience:[[brass,50,0,46,1],[square,57,37,54,.94]],
  projects:[[narrow,65,0,34,1],[narrow,60,35,34,.83],[square,65,72,42,.67]],
  contact:[[reed,72,0,97,.84],[roundWave,76,20,105,.86]],
  ui:[[square,64,0,78,1]],
  start:[[narrow,52,0,102,.85],[square,59,67,90,.83],[tine,64,128,147,1],[reed,71,155,135,.62]],
  select:[[brass,54,0,62,.9],[square,66,45,82,1]],
  gallery:[[reed,55,0,168,.83],[tine,62,48,132,.95],[square,71,100,129,.69]],
  item:[[narrow,70,0,41,.79],[roundWave,74,34,52,.85]],
  back:[[square,64,0,68,.74],[reed,57,47,113,1]]
}
function button(ctx,id,action) {
  const notes=buttons[id]
  const duration=max(...notes.map(([, ,t,d])=>t+d))/1000
  const mix=cartridge(ctx,duration)
  for(const [wave,key,t,ms,amp] of notes) {
    mix.play(wave,key,t/1000,ms/1000,amp,0,.17,.003)
  }
  if(id==='experience'||id==='select') mix.add(drum('block'),0,.48)
  return mix.finish(action?.036:.028,.072)
}

export function createScore(ctx) {
  const master=ctx.createGain()
  master.gain.value=0
  master.connect(ctx.destination)
  const music=ctx.createGain()
  music.connect(master)
  const tracks=new Map(), keys=new Map(), changes=new Map()
  let enabled=false, index=-1, song, click, passage
  let start=0, length=.05, initial=0

  function voice(buf,output,loop,now) {
    const src=ctx.createBufferSource()
    const amp=ctx.createGain()
    src.buffer=buf
    src.loop=loop
    src.connect(amp)
    amp.connect(output)
    if(loop) {
      amp.gain.setValueAtTime(0,now)
      amp.gain.linearRampToValueAtTime(1,now+.025)
    }
    src.start(now)
    return {src, gain:amp.gain, at:now, end:loop?Infinity:now+buf.duration}
  }
  function stop(v,now) {
    if(!v || v.end<=now) return
    const g=v.gain
    const current=v.src.loop?min(1,(now-v.at)/.025):1
    if(g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(now)
    else g.cancelScheduledValues(now)
    g.setValueAtTime(current,now)
    g.linearRampToValueAtTime(0,now+.014)
    v.src.stop(now+.014)
  }
  function destination(id) {
    const next=ids.indexOf(id)
    if(next<0 || next===index) return
    if(!tracks.has(id)) tracks.set(id,stages[next](ctx))
    const now=ctx.currentTime
    stop(song,now)
    song=voice(tracks.get(id),music,true,now)
    index=next
  }
  function feedback(id,action) {
    if(!enabled) return
    if(!keys.has(id)) keys.set(id,button(ctx,id,action))
    const now=ctx.currentTime
    stop(click,now)
    click=voice(keys.get(id),master,false,now)
  }
  function duck(now,seconds) {
    const g=music.gain
    // Anchor the first ramp here, even if the previous trip ended long ago.
    const current=g.value
    if(g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(now)
    else g.cancelScheduledValues(now)
    g.setValueAtTime(current,now)
    if(seconds) {
      g.linearRampToValueAtTime(.23,now+.055*seconds)
      g.setValueAtTime(.23,now+.5*seconds)
      g.linearRampToValueAtTime(.46,now+.68*seconds)
      g.linearRampToValueAtTime(1,now+seconds)
    } else g.linearRampToValueAtTime(1,now+.018)
  }
  return {
    destination,
    fade(on) {
      if(enabled===on) return
      const now=ctx.currentTime
      initial+=(Number(enabled)-initial)*min(1,(now-start)/length)
      start=now
      length=on?.048:.028
      enabled=on
      const g=master.gain
      if(g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(now)
      else g.cancelScheduledValues(now)
      g.setValueAtTime(initial,now)
      g.linearRampToValueAtTime(Number(on),now+length)
      if(!on) {
        stop(click,now)
        stop(passage,now)
        click=passage=null
        duck(now,0)
      }
    },
    chime(hz,id) {
      feedback(ids.includes(id)?id:'ui',false)
    },
    activate(action) {
      if(['start','select','gallery','item','back'].includes(action)) feedback(action,true)
    },
    flight(seconds,hz,to,from) {
      if(!enabled || !(seconds>0)) return
      const stage=max(0,ids.indexOf(to))
      let sound=changes.get(stage)
      if(!sound || sound.length!==round(seconds*RATE)) {
        sound=change(ctx,seconds,stage)
        changes.set(stage,sound)
      }
      const now=ctx.currentTime
      stop(click,now)
      click=null
      stop(passage,now)
      duck(now,seconds)
      passage=voice(sound,master,false,now)
    }
  }
}
