// Bumper Bay — five cartridges and an electromechanical playfield.
const rate=12000, tau=2*Math.PI;
const cycle=Float32Array.from({length:4096},(_,i)=>Math.sin(i*tau/4096));
const sin=x=>cycle[(x*4096)&4095];
const frames=t=>Math.round(t*rate);
const pitch=k=>440*2**((k-69)/12);
const ids=['hero','education','experience','projects','contact'];

// Harmonic drawbars, strike time, decay constant, tuning kick and a
// freely vibrating partial. All frequencies below are in MIDI key units.
const stops={
  bumper: [[.92,.22,.30,0,.095],.006,.31,.038,0,0],
  brass:  [[.94,.38,.13,.08],.015,.14,0,0,0],
  pluck:  [[1,.32,.18],.004,.18,.07,0,0],
  comb:   [[.98,.13],.004,.48,.001,2.74,.19],
  harp:   [[1,.24,.07],.012,.58,0,2.007,.13],
  upright:[[1,.36,.11,.06],.009,.24,.046,0,0],
  reed:   [[.94,.06,.33,.04,.055],.025,.54,-.065,1.006,.23],
  piano:  [[.97,.37,.12],.005,.21,.009,3.015,.21],
  piston: [[.89,.41,0,.26,.16,0,.05],.003,.12,.52,0,0],
  robot:  [[.83,.19,.07],.004,.16,-.04,1.5,.47],
  anvil:  [[.63,.12],.002,.056,.032,2.39,.55],
  pan:    [[1,.07,.12],.006,.235,.027,2.016,.48],
  organ:  [[.76,.63,0,.12],.006,.29,0,0,0],
  dub:    [[1,.13],.016,.44,.01,0,0],
  bell:   [[1,.08],.002,.19,0,2.42,.27],
  spring: [[.8,.27,.18],.002,.145,.81,2.67,.36],
  knocker:[[1,.25,.12],.001,.023,.42,1.76,.41],
  kick:   [[1,.19],.002,.059,1.85,0,0]
};
const waves={};
function timbre(name) {
  if(waves[name]) return waves[name];
  const a=new Float32Array(2048);
  stops[name][0].forEach((level,h)=>{
    if(level) for(let i=0;i<a.length;i++) a[i]+=level*sin(i*(h+1)/2048);
  });
  return waves[name]=a;
}

export function createScore(ctx) {
  const master=ctx.createGain(), music=ctx.createGain();
  master.gain.value=0;
  master.connect(ctx.destination);
  music.connect(master);
  const live=new Set();
  let audible=false, room='', seed=61499, lastHover=-10;
  function noise() {
    seed=(Math.imul(seed,1664525)+1013904223)|0;
    return seed/2147483648;
  }
  // Work in seconds. Notes extending past a bar cycle are printed across
  // its seam, so the decay is already present on the next downbeat.
  function tape(seconds,loop=false) {
    const n=frames(seconds), buffer=ctx.createBuffer(2,n,rate);
    const l=buffer.getChannelData(0),r=buffer.getChannelData(1);
    function note(time,name,key,length,level,pan=0,bias=0) {
      const wave=timbre(name), spec=stops[name], start=frames(time);
      const count=loop?frames(length):Math.min(n-start,frames(length));
      const speed=pitch(key)/rate, attack=frames(spec[1]);
      const release=Math.min(count*.38,frames(name==='comb'?.16:.045));
      const fall=Math.exp(-1/(rate*spec[2])),ratio=spec[4];
      let a=level, shift=spec[3]+bias, p=0,partial=spec[5];
      for(let i=0;i<count;i++){
        const j=(start+i)%n;
        const amp=a*Math.min(1,i/attack,(count-1-i)/release);
        const v=amp*(wave[(p*2048)&2047]+partial*sin(p*ratio));
        l[j]+=v*(1-pan);
        r[j]+=v*(1+pan);
        p+=speed*(1+shift);
        shift*=.996;
        partial*=.99935;
        a*=fall;
      }
    }
    function brush(time,length,level,pan=0) {
      const start=frames(time), count=loop?frames(length):Math.min(n-start,frames(length));
      let lp=0,slow=0,amp=level;
      const decay=Math.exp(-5/count);
      for(let i=0;i<count;i++){
        const j=(start+i)%n;
        lp+=.66*(noise()-lp);
        slow+=.24*(lp-slow);
        const v=(lp-slow)*amp*Math.min(1,i/12,(count-1-i)/12);
        l[j]+=v*(1-pan);r[j]+=v*(1+pan);amp*=decay;
      }
    }
    return {buffer,note,brush,l,r};
  }

  function cartridge(id) {
    const [tempo,units,division]={
      hero:[136,8,2], education:[84,6,2], experience:[116,12,3],
      projects:[148,16,4], contact:[98,16,4]
    }[id];
    const beat=60/tempo/division, bar=beat*units;
    const {buffer,note,brush}=tape(bar*16,true);
    for(let measure=0;measure<16;measure++){
      const b=measure%8, answer=measure>=8;
      const at=s=>bar*measure+beat*s;
      const put=(s,name,k,len,v,p=0)=>note(at(s),name,k,beat*len,v,p);
      const line=(name,rows,len,v,p)=>{
        const row=rows[b];
        for(let i=0;i<row.length;i+=2) {
          const end=row[i+2]??(units+.8);
          put(row[i],name,row[i+1],Math.min(len,end-row[i]),v*(i%4 ? .82 : 1),p);
        }
      };
      const drum=(s,v)=>note(at(s),'kick',35,.19,v);
      const rim=(s,v)=>{note(at(s),'knocker',53,.083,v,-.16);brush(at(s),.102,v,.22)};
      if(id==='hero') {
        // Launch ramp: alternating bass and offbeat brass under a skipping
        // pulse lead. The second four bars answer down the return lane.
        const root=[36,33,29,31,36,40,29,31][b];
        for(const s of [0,4]) {
          put(s,'pluck',root+(s?7:0),1.73,.043);
          drum(s,.024);
          put(s+1,'brass',root+24,1,.019,-.36);
          put(s+1,'brass',root+19,1,.017,.32);
          rim(s+2,.016);
        }
        line('bumper',answer ? [
          [0,72,3,67,4,64,6,67],[0,69,3,64,6,60],
          [1,60,2,65,4,69,5,72],[0,71,2,67,3,62,6,67],
          [0,72,2,64,3,67,6,60],[0,59,1,64,3,67,5,71],
          [1,69,2,65,4,60,6,65],[0,67,1,71,3,74,5,67]
        ] : [
          [0,64,1,67,2,72,4,69,5.5,67],[0,64,2,60,3,64,5,69],
          [0,65,1,69,3,72,5,69,6,65],[0,62,2,67,4,62,6,59],
          [0,64,1,67,2,72,4,76,6,72],[1,71,3,67,4,64],
          [0,65,2,60,3,65,4,69,6,67],[0,62,2,59,4,60,7,62]
        ],1.76,.032,.06);
      } else if(id==='education') {
        // Reading room: the comb turns in three, with a winding-key double tick.
        const [low,mid,top]=[[50,57,65],[46,53,62],[41,48,57],[45,52,61],
          [50,57,65],[43,50,58],[46,53,62],[45,52,61]][b];
        put(0,'harp',low,5.8,.04);
        put(2,'harp',mid,3,.023,-.38);
        put(4,'harp',top,2.9,.018,.35);
        if(!(b%2)){rim(3.5,.008);rim(4,.012)}
        line('comb',answer ? [
          [0,62,2,65,4,69],[0,74,2,70,5,69],
          [0,65,4,60],[0,61,1,64,2,69],
          [0,74,3,69,5,65],[0,67,3,70,4,74],
          [0,77,2,74,4,70],[0,69,4,64]
        ] : [
          [0,74,1,69,2,65,4,69],[0,70,3,65,5,62],
          [0,69,2,67,3,65],[0,64,3,61,4,64],
          [0,65,1,69,2,74,4,72],[0,70,2,67,4,62],
          [0,65,2,62,3,58,5,62],[0,64,2,61,4,57]
        ],3.2,.024,.12);
      } else if(id==='experience') {
        // Riyadh line: swung triplets, walking sixths, platform shuffle.
        const root=[40,40,45,40,47,45,40,47][b];
        for(let j=0;j<4;j++){
          const s=j*3;
          put(s,'upright',root+[0,4,7,b%2?10:9][j],2.9,.037);
          if(j%2) rim(s,.024); else drum(s,.024);
          brush(at(s+2),.081,.019,.4);
          put(s+2,'piano',root+19-(j%2?2:0),1.34,.024,-.24);
          if(!(j%2)) put(s+2,'piano',root+12,1.4,.019,-.27);
        }
        line('reed',answer ? [
          [0,64,5,59,8,55],[0,56,3,59,6,62,9,64],
          [0,69,5,67,6,64,11,61],[0,59,5,55,6,56],
          [2,59,3,63,6,66],[0,64,5,61,6,57,9,60],
          [0,59,5,62,6,64,8,62,9,59],[0,54,5,57,6,59]
        ] : [
          [0,59,2,62,3,64,8,67,9,64],[0,62,3,59,8,55],
          [0,57,3,60,5,61,6,64,9,67],[2,64,3,62,6,59],
          [0,66,2,69,3,71,8,69],[0,67,3,64,6,61,9,57],
          [0,59,2,62,3,64,6,59],[2,57,3,54,8,59,11,62]
        ],3.9,.026,.24);
      } else if(id==='projects') {
        // Assembly cell: a three-step mallet wheel drifts through square
        // robot commands. A separate brush wheel advances in fives.
        const root=[38,38,41,36,38,43,41,36][b];
        for(let s=0;s<16;s++){
          if((16*measure+s)%3===0)put(s,'anvil',root+24+(s%2?7:0),1.6,.023,s%2 ? .5 : -.5);
          if((16*measure+s)%5===0) brush(at(s),.072,.026,.1);
        }
        for(const s of [0,3,6,10,12])put(s,'piston',root+(s===6?12:0),2,.042);
        drum(0,.034);drum(8,.033);rim(4,.024);rim(12,.023);
        line('robot',answer ? [
          [0,50,3,57,6,62,11,65],[0,69,3,65,10,62],
          [0,53,3,60,6,65,11,68],[2,67,4,67,9,60,13,55],
          [0,62,4,57,7,53,10,50],[2,55,5,58,8,62,11,67],
          [0,65,2,65,5,60,11,53],[0,55,3,60,8,67,12,60]
        ] : [
          [0,62,2,62,5,57,8,65,12,60],[1,57,4,62,6,62,11,53],
          [0,65,3,60,6,65,9,68,13,65],[0,60,2,60,8,55],
          [0,62,2,62,5,69,8,65,11,62],[1,67,6,62,8,67,14,70],
          [0,65,4,60,6,65,9,60],[0,55,3,58,8,60,10,60,14,57]
        ],2.65,.036,-.06);
      } else {
        // Tidal outpost: steel pan over a syncopated island bass and
        // clipped organ answers. The clave turns around every second bar.
        const root=[41,36,38,34,41,33,34,36][b];
        for(const s of [0,6,11])put(s,'dub',root+(s===6?7:0),4.85,.034);
        for(const s of [2,6,10,14]){
          put(s,'organ',root+24,1.15,.018,.36);
          put(s,'organ',root+19,1.12,.015,-.28);
        }
        for(const s of b%2?[4,8]:[0,3,6])rim(s,.019);
        for(let j=1;j<16;j+=2)brush(at(j),.095,.016,-.42);
        line('pan',answer ? [
          [1,65,4,69,7,72,12,69],[0,67,3,72,6,76,11,72],
          [0,74,5,69,8,65,11,62],[2,65,5,70,10,69,13,65],
          [0,60,3,65,7,69,10,72],[0,76,6,72,9,69],
          [0,70,3,65,7,62,11,65],[0,67,3,64,6,60,13,67]
        ] : [
          [0,69,3,72,6,69,10,65,13,67],[2,67,5,64,9,60,14,64],
          [0,65,3,69,6,74,11,72],[0,70,6,65,10,62],
          [0,69,3,72,6,77,10,72,13,69],[2,64,5,69,8,72,14,69],
          [0,70,3,65,6,62,10,65,13,67],[0,64,6,60,10,67]
        ],3.9,.03,-.17);
      }
    }
    return buffer;
  }

  // Solenoid, stop block and the shorter knock of the return pawl.
  function flip(tape,at,pan,volume) {
    tape.note(at,'knocker',44,.091,volume,pan);
    tape.brush(at,.041,volume*1.43,pan);
    tape.note(at+.016,'anvil',58,.077,volume*.6,pan);
    tape.note(at+.046,'knocker',51,.04,volume*.37,pan);
  }
  const prizes={
    hero:[64,67,72], education:[74,69,65], experience:[59,62,64,67],
    projects:[62,62,69,65], contact:[69,72,65]
  };
  function levelChange(id) {
    const t=tape(1.25);
    // Release the spring, then let the rough raceway excite the cabinet.
    t.note(0,'spring',47,.44,.084,-.25);
    t.note(.014,'spring',54,.31,.041,-.1);
    t.brush(.006,.15,.07,-.32);
    flip(t,.176,-.48,.084);
    flip(t,.317,.4,.079);
    let a=0,b=0,spin=0;
    const stiffness=1.93*Math.cos(tau*187/rate);
    for(let i=0;i<t.l.length;i++){
      const time=i/rate;
      const gate=Math.min(1,time/.525,(1.25-time)/.525);
      const drive=Math.sin(Math.PI*gate);
      const groove=7*(1-Math.cos(Math.PI*gate));
      const motor=drive*(.8+.2*sin(groove))*(.034*sin(time*97)+.018*sin(time*194));
      const x=Math.max(0,Math.min(1,(time-.275)/.7));
      spin+=(23+15*x)/rate;
      const impact=noise()*(.58+.42*sin(spin));
      const y=stiffness*a-.931225*b+impact;
      const roll=Math.sin(Math.PI*x)*(.012*(y-a)+.003*y+.039*sin(5*spin));
      b=a; a=y;
      t.l[i]+=motor+roll*(1.8-1.6*x);
      t.r[i]+=motor+roll*(.2+1.6*x);
    }
    for(const at of [.075,.118,.36,.416,.457,.77,.816,.875,1.043,1.113]){
      t.note(at,'knocker',53,.04,.031,at>.62?.27:-.27);
    }
    flip(t,.525,0,.096);
    t.note(.525,'kick',37,.22,.068);
    t.note(.725,'spring',52,.26,.044,.12);
    const bells=prizes[id]||prizes.hero;
    bells.forEach((k,i)=>{
      const at=.864+i*(bells.length===3?.102:.082);
      t.note(at,'bell',k,.37,.062,(i%2?.23:-.23));
      t.note(at,'bumper',k-12,.155,.037);
    });
    // Round off the loudest mechanical collisions.
    for(const channel of [t.l,t.r]) {
      for(let i=0;i<channel.length;i++) channel[i]=.205*Math.tanh(channel[i]*1.29/.205);
    }
    return t.buffer;
  }

  function cursor(id) {
    const t=tape(.142);
    switch(id){
      case 'education': // cap flips and tassel follows
        t.note(0,'comb',69,.14,.037);
        t.note(.054,'comb',74,.086,.023,.18);
        break;
      case 'experience': // case clasp
        flip(t,0,-.1,.035);
        t.note(.02,'piano',59,.12,.032);
        break;
      case 'projects': // two phosphor pixels
        t.note(0,'robot',62,.055,.034,-.27);
        t.note(.057,'robot',69,.077,.03,.27);
        break;
      case 'contact': // envelope and heart
        t.note(0,'pan',65,.14,.035,0,-.18);
        t.note(.045,'dub',53,.095,.028);
        break;
      default:t.note(0,'bumper',64,.115,.031);
    }
    return t.buffer;
  }
  function button(action) {
    const t=tape(({start:.46,select:.115,gallery:.28,item:.13,back:.21})[action]);
    switch(action){
      case 'start':
        t.note(0,'spring',47,.24,.045);
        [60,67,72].forEach((k,i)=>t.note(.033+.079*i,'bumper',k,.255,.033));
        break;
      case 'select':flip(t,0,.04,.036);break;
      case 'gallery':
        flip(t,0,-.23,.045);
        t.note(.068,'bell',62,.205,.036,.15);
        t.note(.12,'robot',69,.15,.023,.21);
        break;
      case 'item':
        t.note(0,'piston',59,.117,.036);
        t.note(.036,'anvil',67,.073,.017);
        break;
      case 'back':
        t.note(0,'pluck',60,.135,.042);
        t.note(.067,'pluck',53,.14,.03);
    }
    return t.buffer;
  }

  function play(buffer,bus,when,level,speed=1) {
    const voice=ctx.createBufferSource(),volume=ctx.createGain();
    volume.gain.value=level;
    voice.buffer=buffer;
    voice.playbackRate.value=speed;
    voice.loop=bus==='music';
    if(voice.loop) {
      volume.gain.value=0;
      volume.gain.setTargetAtTime(level,when,.011);
    }
    voice.connect(volume);
    volume.connect(voice.loop?music:master);
    const part={bus,voice,volume};
    live.add(part);
    voice.onended=()=>live.delete(part);
    voice.start(when);
  }
  function cut(bus,now) {
    for(const part of live) {
      if(part.bus!==bus)continue;
      part.volume.gain.setTargetAtTime(0,now,bus==='music'?.023:.004);
      part.voice.stop(now+(bus==='music'?.23:.04));
      live.delete(part);
    }
  }
  function destination(id) {
    if(!ids.includes(id)) id='hero';
    if(room===id)return;
    const track=cartridge(id);
    const now=ctx.currentTime;
    cut('music',now);
    const levels=[1.26,1.29,1.08,1.22,1.26];
    play(track,'music',now,levels[ids.indexOf(id)]);
    room=id;
  }
  return {
    fade(on) {
      audible=!!on;
      if(on&&!room)destination('hero');
      const now=ctx.currentTime;
      master.gain.setTargetAtTime(on?1:0,now,on?.031:.006);
      if(!on) {
        cut('touch',now);
        cut('trip',now);
        lastHover=-10;
        music.gain.cancelScheduledValues(now);
        music.gain.setTargetAtTime(1,now,.025);
      }
    },
    destination,
    chime(hz,id) {
      if(!audible)return;
      const now=ctx.currentTime;
      cut('touch',now);
      play(cursor(id),'touch',now,now-lastHover<.19?.7:1);
      lastHover=now;
    },
    activate(action) {
      if(!audible||!['start','select','gallery','item','back'].includes(action))return;
      const now=ctx.currentTime;
      cut('touch',now);
      play(button(action),'touch',now,now-lastHover<.14?.76:1);
    },
    flight(seconds,hz,to,from) {
      if(!audible)return;
      const buffer=levelChange(to);
      const now=ctx.currentTime;
      cut('touch',now);
      cut('trip',now);
      music.gain.cancelScheduledValues(now);
      music.gain.setTargetAtTime(.32,now,.029);
      music.gain.setTargetAtTime(1,now+seconds*.83,seconds*.06);
      play(buffer,'trip',now,1,1.25/seconds);
    }
  };
}
