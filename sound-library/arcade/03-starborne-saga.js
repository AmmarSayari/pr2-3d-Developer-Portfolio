// Starborne Saga • small wavetable orchestra and a stereo sample sequencer
const rate=12000, tau=2*Math.PI
const pitch=n=>440*2**((n-69)/12)
const ids=['hero','education','experience','projects','contact']
const keyOf=id=>ids.includes(id)?id:'hero'

// Attack and decay in seconds, sustain, release and signed harmonic weights.
const stops={
  trumpet:[.022,.14,.73,.075,[1,.69,.47,.27,.14,.11,.05]],
  horn:[.048,.23,.78,.14,[1,.57,.25,.12,.06]],
  strings:[.13,.42,.76,.26,[1,-.42,.37,-.27,.14,-.1,.07,-.046]],
  spiccato:[.008,.13,.12,.047,[1,-.61,.38,-.29,.19,-.09,.08]],
  cello:[.024,.32,.45,.11,[1,.58,-.25,.16,-.13,.08]],
  celesta:[.006,.49,.035,.19,[1,.16,0,.22,.045]],
  harp:[.009,.39,.09,.15,[1,.46,.16,.07]],
  lute:[.005,.18,.08,.065,[1,.36,-.28,-.14,.17,.06]],
  reed:[.023,.17,.59,.078,[1,.12,-.52,.06,.19,.06]],
  flute:[.085,.26,.85,.19,[1,.19,.065]],
  wood:[.003,.072,0,.032,[1,0,.58,.12]],
  bell:[.004,.21,.015,.087,[1,.15,.39,.11]],
}

function instruments(){
  const bank={}
  const sine=bank.sine=Float32Array.from({length:2048},(_,i)=>Math.sin(tau*i/2048))
  for(const [name,[attack,decay,sustain,release,weights]] of Object.entries(stops)){
    const wave=new Float32Array(1024)
    for(let h=0;h<weights.length;h++){
      const step=2*(h+1)
      for(let i=0;i<wave.length;i++) wave[i]+=weights[h]*sine[(i*step)&2047]
    }
    bank[name]={wave,attack:attack*rate,decay:decay*rate,sustain,release:release*rate}
  }
  return bank
}

function mixer(ctx,bank,seconds,loop=false){
  const size=Math.round(seconds*rate)
  const buffer=ctx.createBuffer(2,size,rate)
  const left=buffer.getChannelData(0),right=buffer.getChannelData(1)
  let seed=3019
  function note(name,key,at,duration,gain,pan=0){
    const {wave,attack,decay,sustain,release}=bank[name]
    const start=Math.round(at*rate), gate=Math.round(duration*rate)
    const count=Math.min(gate+release,loop?size:size-start)
    const step=pitch(key)*1024/rate
    const l=gain*Math.sqrt(1-pan),r=gain*Math.sqrt(1+pan)
    const bow=name==='strings'||name==='horn'
    const metal=name==='celesta'||name==='bell'
    const vibrato=name==='reed'||name==='flute'||name==='trumpet'
    const twin=bow?1.006:metal?3.017:1
    const depth=metal?.24:bow?.42:0
    let phase=0,j=start%size
    for(let i=0;i<count;i++){
      const u=Math.max(0,1-i/decay)
      const tail=i<=gate?1:1-(i-gate)/release
      const env=Math.min(1,i/attack)*(sustain+(1-sustain)*u*u)*tail*tail
      const wobble=vibrato?Math.min(4,i*.0014)*bank.sine[(i*.82)&2047]:0
      const value=wave[(phase+wobble)&1023]
      const pair=depth*wave[(phase*twin)&1023]
      left[j]+=l*env*(value+pair)
      right[j]+=r*env*(value+(bow?.65:1)*pair)
      phase+=step
      if(++j===size) j=0
    }
  }
  function drum(type,at,gain,pan=0,tuning=1){
    const skin=type==='kettle',side=type==='snare'
    const start=Math.round(at*rate)
    const n=Math.round(rate*(skin?.42:side?.134:.079))
    let lp=0,slow=0,phase=0
    for(let i=0;i<n;i++){
      const u=i/n
      seed=(Math.imul(seed,1664525)+1013904223)|0
      lp+=.61*(seed/2147483648-lp)
      slow+=.16*(lp-slow)
      const square=(1-u)*(1-u),decay=square*square
      phase+=2048/rate*tuning*(skin?79+32*decay*decay*square:184)
      const skinTone=bank.sine[phase&2047]+.37*bank.sine[(1.51*phase)&2047]
      const body=skin?skinTone+.27*lp:side?1.55*lp+.31*skinTone:1.28*(lp-slow)
      const v=body*gain*Math.min(1,i/26)*decay
      const j=start+i
      if(!loop && j>=size) break
      const offset=j<size?j:j-size
      left[offset]+=v*(1-pan)
      right[offset]+=v*(1+pan)
    }
  }
  function finish(target,limit){
    let energy=0
    for(let i=0;i<size;i++) energy+=left[i]*left[i]+right[i]*right[i]
    const gain=target*Math.sqrt(2*size/energy)
    const k=1/(limit*limit)
    for(let i=0;i<size;i++){
      const l=left[i]*gain,r=right[i]*gain
      const edge=loop?1:Math.min(1,(size-1-i)/88)
      left[i]=edge*l/Math.sqrt(1+k*l*l)
      right[i]=edge*r/Math.sqrt(1+k*r*r)
    }
    return buffer
  }
  return {note,drum,finish}
}

// Each row is one bar. A dash holds the previous pitch, a dot rests.
function level(ctx,bank,id){
  const [beats,unit,bars]={
    hero:[8,.25,12], education:[6,.32,12], experience:[6,.19,16],
    projects:[16,.0975,12], contact:[8,.395,8]
  }[id]
  const {note,drum,finish}=mixer(ctx,bank,beats*unit*bars,true)
  const n=(voice,key,pos,len,vol,pan)=>note(voice,key,pos*unit,len*unit,vol,pan)
  const hit=(type,pos,vol,pan,tune)=>drum(type,pos*unit,vol,pan,tune)
  function line(instrument,rows,gain,pan,gate){
    rows.forEach((row,b)=>{
      const parts=row.split(' ')
      for(let i=0;i<parts.length;i++){
        if(!Number(parts[i])) continue
        let end=i+1
        while(parts[end]==='-') end++
        n(instrument,+parts[i],b*beats+i,(end-i)*gate,gain*(i===0?1:.89),pan)
      }
    })
  }
  if(id==='hero'){
    // Banner at first light. Two bars of open brass, then the road march.
    line('trumpet',[
      '62 - . 69 74 - 73 69','71 - 69 66 64 - - .',
      '66 67 69 - . 66 64 62','59 - 62 64 66 - - .',
      '67 - 71 69 67 66 64 -','61 62 64 - 69 - . 67',
      '66 - 62 66 71 - 69 66','67 69 71 - 74 - - .',
      '73 - 69 66 64 62 61 -','59 62 67 - 66 - 64 -',
      '62 - 66 69 71 - 73 69','74 - - 69 66 64 61 .'
    ],.61,-.13,.88)
    const roots=[38,33,38,35,31,33,35,31,30,40,38,33]
    const thirds=[54,52,54,50,47,49,50,47,45,55,54,49]
    roots.forEach((root,b)=>{
      const t=b*8
      n('horn',thirds[b],t,3.3,.37,.28)
      n('horn',root+19,t+4,2.9,.32,.33)
      if(b<2) n('trumpet',root+24,t,1.44,.32,.2)
      for(let j=0;j<8;j+=2) n('cello',root+(j%4?7:0),t+j,1.43,.6,-.18)
      hit('kettle',t,.61,0,b%2?1.14:1)
      hit('snare',t+2,.36,.26)
      hit('snare',t+6,.43,.26)
      if(b%4===1) hit('snare',t+7.5,.24,.23)
    })
  } else if(id==='education'){
    // Reading-room waltz in E flat. Music-box thirds over a harp left hand.
    line('celesta',[
      '79 - 77 75 74 -','72 - - 67 70 72','74 - 77 - 70 -','67 - - . 65 67',
      '68 - 72 - 75 79','77 - 75 74 72 -','70 - 74 - 77 -','75 - - . . 70',
      '72 74 75 - 79 -','80 - 79 77 75 -','74 - 70 68 67 65','67 - 70 - 75 .'
    ],.51,.19,.89)
    const pages=[[39,55,58],[36,51,55],[34,50,53],[39,55,58],[32,51,55],[41,56,60],
      [34,53,56],[39,55,58],[36,51,55],[32,51,56],[34,53,56],[39,55,58]]
    pages.forEach(([root,a,b],i)=>{
      const t=i*6
      n('harp',root+12,t,3.8,.78,-.24)
      n('strings',root,t,5.64,.24,.1)
      for(const j of [2,4]){
        n('harp',a+12,t+j,1.8,j===2?.39:.28,-.4)
        n('harp',b+12,t+j+.16,1.55,.32,.05)
      }
      if(i%3===2) n('celesta',a+12,t+3,2,.25,-.48)
    })
  } else if(id==='experience'){
    // Market jig. Reeds trade places with a mandolin over two groups of three.
    const tune=[
      '71 69 67 74 - 71','69 - 66 62 64 66','67 71 74 76 74 71','69 - - . 67 69',
      '71 - 74 79 - 76','74 71 67 69 71 72','71 67 64 66 67 69','67 - - 62 - .',
      '64 67 71 72 - 71','69 - 67 64 66 67','66 69 72 74 - 72','71 - 67 62 - .',
      '67 69 71 74 71 67','76 - 72 71 69 67','69 66 62 64 66 69','67 - 62 67 - .'
    ]
    line('reed',tune.map((r,i)=>i>=8&&i<12?'.':r),.54,.17,.81)
    line('lute',tune.map((r,i)=>i>=8&&i<12?r:'.'),.75,-.17,.96)
    const roots=[43,38,40,38,43,36,38,43,40,36,38,43,43,36,38,43]
    roots.forEach((root,b)=>{
      const t=b*6,third=root===40?3:4
      n('lute',root,t,1.82,.94,0)
      n('lute',root+7,t+3,1.58,.85,0)
      for(const j of [1,2,4,5]){
        n('lute',root+12+third,t+j,.72,j%2?.3:.26,-.39)
        n('lute',root+19,t+j+.045,.61,.25,-.15)
      }
      hit('skin',t+2,.3,.44)
      hit('skin',t+5,.37,.37)
      n('wood',64,t+3,.5,.29,.38)
      if(b%4===3) n('wood',69,t+5.5,.38,.23,-.21)
    })
  } else if(id==='projects'){
    // Fabrication bay guardian. E Phrygian, low strings grouped 3+3+2.
    const roots=[40,41,40,38,36,35,36,38,40,41,38,35]
    const challenge=[64,65,71,69,67,66,72,71,76,77,74,71]
    roots.forEach((root,b)=>{
      const t=b*16
      const figure=[0,7,12,0,7,13,12,7,0,7,12,0,19,12,7,12]
      figure.forEach((step,j)=>{
        const stress=j%8===0||j%8===3||j%8===6
        n('spiccato',root+step,t+j,stress?1.04:.72,stress?.76:.42,j%2?.28:-.28)
      })
      const call=challenge[b]
      n('horn',call,t+.1,5.3,.46,.14)
      n('horn',call-12,t+6,2.8,.35,-.16)
      n('trumpet',call+(b%2?-2:1),t+10,3.55,.33,.22)
      n('strings',root+7,t,14,.24,-.31)
      hit('kettle',t,.94,0,.89)
      hit('kettle',t+6,.56,-.2,1.15)
      hit('snare',t+8,.48,.22)
      if(b%3===2) hit('kettle',t+14,.61,.3,1.27)
    })
  } else {
    // Harbor inn. A breathy, unhurried flute above a rocking nylon-string part.
    line('flute',[
      '69 - - 67 65 - 64 62','60 - - - . 60 62 64','65 - 69 - 72 - 69 -',
      '67 - - - - . 65 64','62 - - 65 69 - 67 65','64 - 60 - 62 - - .',
      '65 67 69 - 72 69 67 -','65 - - - . . 60 64'
    ],.57,-.17,.95)
    const boats=[[41,48,57,60],[33,52,55,60],[34,53,58,62],[36,52,55,60],
      [38,53,57,60],[33,52,57,60],[36,52,55,58],[41,48,57,60]]
    boats.forEach(([root,fifth,a,b],i)=>{
      const t=i*8
      n('strings',a,t,7.6,.17,.35)
      n('cello',root,t,5.4,.39,.08)
      ;[root,fifth,a,b,fifth,b,a,fifth].forEach((key,j)=>{
        n('harp',key,t+j,2.24,j%4===0?.54:.34,.24)
      })
    })
  }
  return finish(.026,.09)
}

// Triads and inversions that meet each new level's opening bar.
const treasure={
  hero:[50,57,66,74], education:[51,58,67,75], experience:[55,59,62,71],
  projects:[52,59,64,67], contact:[53,60,65,69]
}
function cutIn(ctx,bank,id){
  const {note,drum,finish}=mixer(ctx,bank,1.25)
  const chord=treasure[id]
  // Contrary motion on the two serrated edges.
  for(let i=0;i<6;i++){
    const t=i*.086
    note('spiccato',chord[0]-12+[0,2,4,5,7,9][i],t,.081,.49,-.47)
    note('trumpet',chord[0]+[19,17,16,14,12,11][i],t,.066,.24,.42)
    drum('snare',t,.15+i*.022,i%2?.3:-.3)
  }
  // The shuttle crosses independently of the lock and the music change.
  const run=[0,1,2,1,2,3,2,3,1,2]
  run.forEach((k,i)=>{
    const t=.275+.07*i
    note('bell',chord[k]+(k===0?12:0),t,.112,.42,-.87+1.74*i/9)
  })
  drum('kettle',.525,.99,0,pitch(chord[0]-12)/79)
  note('wood',66,.525,.055,.61,-.14)
  note('wood',59,.543,.064,.43,.14)
  const timbre={hero:'trumpet',education:'celesta',experience:'reed',projects:'horn',contact:'flute'}[id]
  chord.forEach((key,i)=>{
    note(i===0?'cello':timbre,key,.727+i*.052,.38-i*.041,i===0?.59:.39,(i-1.5)*.3)
  })
  note('bell',chord[3],1.012,.15,.27,.12)
  return finish(.069,.167)
}

const icons={
  hero:['horn',62,69],education:['celesta',67,75],experience:['lute',55,62],
  projects:['spiccato',64,71],contact:['harp',69,65],ui:['wood',62,64]
}
const actions={
  start:['trumpet',[50,57,66,69],.092],
  select:['lute',[59,66],.07],
  gallery:['celesta',[62,69,76],.083],
  item:['wood',[67,71],.038],
  back:['harp',[69,64,57],.066]
}
function cue(ctx,bank,id,action){
  if(action){
    const [voice,keys,gap]=actions[id]
    const {note,finish}=mixer(ctx,bank,gap*keys.length+(id==='start'?.21:.105))
    keys.forEach((key,i)=>note(voice,key,i*gap,i===keys.length-1?.16:gap,.48,(i-1)*.17))
    if(id==='start') note('horn',54,.18,.27,.32,-.21)
    return finish(id==='start'?.029:.022,.077)
  }
  const [voice,lo,hi]=icons[id]
  const {note,finish}=mixer(ctx,bank,.156)
  note(voice,lo,0,.048,.54,-.16)
  note(voice,hi,.054,.062,.37,.16)
  return finish(.017,.055)
}

export function createScore(ctx){
  const master=ctx.createGain(), music=ctx.createGain()
  master.gain.value=0
  master.connect(ctx.destination)
  music.connect(master)
  const bank=instruments(), archive=new Map()
  let party=null,room=null,track=null,busy=0,last=-1,selection=-1
  function cached(name,make){
    if(!archive.has(name)) archive.set(name,make())
    return archive.get(name)
  }
  function play(buffer,bus,at,volume,loop=false,rateScale=1){
    const source=ctx.createBufferSource(),fader=ctx.createGain()
    source.buffer=buffer
    source.loop=loop
    source.playbackRate.value=rateScale
    fader.gain.value=volume
    source.connect(fader)
    fader.connect(bus)
    source.start(at)
    return {source,gain:fader.gain}
  }
  function destination(id){
    if(!ids.includes(id)||room===id) return
    const sample=cached('level:'+id,()=>level(ctx,bank,id))
    const now=ctx.currentTime
    if(track){
      track.gain.setTargetAtTime(0,now,.029)
      track.source.stop(now+.23)
    }
    track=play(sample,music,now,0,true)
    track.gain.setTargetAtTime(1,now,.022)
    room=id
  }
  return {
    destination,
    fade(on){
      if(!!party===!!on) return
      if(on&&!room) destination('hero')
      const now=ctx.currentTime
      if(on){
        party=ctx.createGain()
        party.connect(master)
        last=selection=-1
      }else{
        party.gain.setValueAtTime(1,now)
        party.gain.linearRampToValueAtTime(0,now+.012)
        party=null
        busy=0
        music.gain.cancelScheduledValues(now)
        music.gain.setTargetAtTime(1,now,.047)
      }
      master.gain.setTargetAtTime(on?1:0,now,on?.032:.005)
    },
    chime(hz,id){
      if(!party||ctx.currentTime<busy||ctx.currentTime-last<.1) return
      const key=ids.includes(id)?id:'ui'
      const buffer=cached('cursor:'+key,()=>cue(ctx,bank,key,false))
      const now=ctx.currentTime
      play(buffer,party,now,now-last<.26?.62:1)
      last=now
    },
    activate(action){
      if(!party||ctx.currentTime<busy||ctx.currentTime-selection<.08||!Object.hasOwn(actions,action)) return
      const sound=cached('action:'+action,()=>cue(ctx,bank,action,true))
      selection=ctx.currentTime
      play(sound,party,selection,selection-last<.15 ? .78 : 1)
    },
    flight(seconds,hz,to,from){
      if(!party||seconds<=0||ctx.currentTime<busy) return
      const id=keyOf(to)
      const buffer=cached('doors:'+id,()=>cutIn(ctx,bank,id))
      const now=ctx.currentTime
      busy=now+seconds
      music.gain.setTargetAtTime(.27,now,.043)
      music.gain.setTargetAtTime(1,now+seconds*.74,.106)
      play(buffer,party,now,1,false,1.25/seconds)
    }
  }
}
