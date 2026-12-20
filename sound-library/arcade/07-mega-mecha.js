// MEGA MECHA • original FM sample bank and five tracker scores.
const rate = 12000;
const { sin, cos, exp, tanh, PI } = Math;
const tau = PI * 2;
const hzOf = key => 440 * 2 ** ((key - 69) / 12);
const ids = ['hero','education','experience','projects','contact'];
const levelOf = id => Math.max(0, ids.indexOf(id));

function bank() {
  const kit = {};
  let seed = 79423;
  const noise = () => (seed = Math.imul(seed, 48271) >>> 0) / 2147483648 - 1;
  function voice(name, root, life, attack, fn) {
    const wave = new Float32Array(Math.ceil(life * rate));
    const omega = tau * hzOf(root);
    let low = 0;
    for (let i = 0; i < wave.length; i++) {
      const t = i / rate;
      const envelope = Math.min(1, t / attack, (wave.length-1-i) / 240);
      low += .71 * (fn(omega*t,t) - low);
      wave[i] = low * envelope;
    }
    kit[name] = { wave, root };
  }
  // Four operators: a detuned pair of carriers with different modulator ratios.
  voice('ace',69,1.26,.009,(p,t)=>{
    const w = p + .14*sin(34*t) + .66*exp(-t*56);
    return (.61*sin(w + (.63+.77*exp(-9*t))*sin(w)) +
      .43*sin(w*1.004 + .55*sin(w*2))) * (.75+.25*exp(-6*t));
  });
  voice('pick',40,.88,.003,(p,t)=>exp(-2*t)*(.73*sin(p+.64*sin(p))+
    .32*sin(2*p+.5*sin(3*p))+.16*exp(-32*t)*sin(7*p)));
  voice('tube',69,1,.002,(p,t)=>exp(-5.6*t)*sin(p+1.43*exp(-16*t)*sin(3.49*p)));
  voice('drop',52,.48,.003,(p,t)=>exp(-8*t)*sin(p+1.9*exp(-24*t)*sin(2*p)));
  voice('slap',40,.81,.002,(p,t)=>{
    const x = p - .9*exp(-59*t);
    return exp(-3.4*t)*(.72*sin(x+1.6*exp(-15*t)*sin(x))+
      .45*sin(2*x+2.4*exp(-17*t)*sin(3*x))+.31*exp(-53*t)*noise());
  });
  voice('clav',62,.62,.003,(p,t)=>exp(-5*t)*(.74*sin(p+.85*sin(2*p))+
    .38*sin(3*p+1.8*exp(-16*t)*sin(2*p))));
  voice('horn',65,1.18,.012,(p,t)=>{
    const x = p - 2.7*(1-exp(-38*t)) + .12*sin(31*t);
    return .82*sin(x+(.52+1.12*exp(-4*t))*sin(x))+.21*sin(2.01*x);
  });
  voice('steel',40,1.32,.004,(p,t)=>{
    const w = p - 1.25*exp(-45*t);
    const x = sin(w+.65*sin(w)) + .73*sin(1.502*w+.8*sin(3*w)) + .51*sin(2.012*w);
    return .83*tanh(2.45*x+.55*exp(-19*t)*noise())*exp(-1.32*t);
  });
  voice('siren',57,1.36,.038,(p,t)=>.68*sin(p+.27*sin(27*t)+1.05*sin(2*p))+.32*sin(1.008*p));
  voice('piano',65,2.5,.008,(p,t)=>exp(-1.62*t)*(.63*sin(p+.91*exp(-8*t)*sin(3*p))+
    .42*sin(1.003*p+.26*sin(2*p))));
  voice('cantabile',69,2.2,.039,(p,t)=>{
    const w = p-.92*(1-exp(-31*t))+.26*sin(30*t)*Math.min(t*3,1);
    return (.69*sin(w+.27*sin(2*w))+.31*sin(w*1.003))*exp(-.58*t);
  });
  voice('kick',36,.33,.002,(p,t)=>exp(-16*t)*sin(tau*61*t-4.6*exp(-65*t)));
  let air = 0, body = 0;
  voice('snare',50,.32,.002,(p,t)=>{
    air += .58*(noise()-air);
    body += .13*(air-body);
    return exp(-15*t)*(.56*sin(tau*187*t-1.3*exp(-64*t))+1.64*(air-body));
  });
  voice('hat',60,.16,.002,(p,t)=>exp(-37*t)*(noise()*.62+.23*sin(7.21*p)+.16*sin(10.41*p)));
  voice('rim',65,.16,.001,(p,t)=>exp(-41*t)*(.7*sin(1.65*p)+.4*sin(2.78*p)+.34*noise()));
  voice('floor',42,.51,.004,(p,t)=>exp(-8*t)*(.84*sin(tau*87*t-4*exp(-21*t))+
    .36*sin(2.17*p)+.46*noise()*exp(-38*t)));
  return kit;
}

// Overdub into the beginning of the loop when a release crosses the barline.
function mixer(ctx, kit, seconds) {
  const size = Math.round(seconds * rate);
  const buffer = ctx.createBuffer(2, size, rate);
  const l = buffer.getChannelData(0), r = buffer.getChannelData(1);
  function put(name, time, note, duration, level, pan = 0) {
    const {wave,root} = kit[name];
    const step = 2 ** (((note ?? root)-root)/12);
    const n = Math.min(Math.floor((wave.length-1)/step),Math.round(duration*rate));
    const release = Math.min(n*.28,540);
    const a = level*Math.sqrt(1-pan), b = level*Math.sqrt(1+pan);
    let at = (Math.round(time*rate)+size)%size;
    for(let i=0;i<n;i++){
      const p=i*step,k=p|0;
      let v=wave[k]+(p-k)*(wave[k+1]-wave[k]);
      if(i>=n-release) v*=(n-1-i)/release;
      l[at]+=v*a;
      r[at]+=v*b;
      if(++at===size) at=0;
    }
  }
  function master(target, ceiling) {
    let sum=0;
    for(let i=0;i<size;i++) sum+=l[i]*l[i]+r[i]*r[i];
    const gain=target*Math.sqrt(2*size/sum);
    for(const data of [l,r]) for(let i=0;i<size;i++){
      const x=data[i]*gain;
      data[i]=Math.abs(x) < ceiling*.7 ? x :
        Math.sign(x)*ceiling*(.7+.3*tanh((Math.abs(x)/ceiling-.7)/.3));
    }
    return buffer;
  }
  return {put,master,l,r};
}

function track(ctx,kit,stage) {
  // The tracker ticks in sixteenths. Lab groups 3+2+2, credits in 6/8.
  const bpm=[146,122,112,100,79][stage];
  const meter=[16,14,16,16,12][stage];
  const tick=15/bpm;
  const bars=12;
  const mix=mixer(ctx,kit,bars*meter*tick);
  for(let m=0;m<bars;m++) {
    const start=m*meter;
    const bar=m%4, bridge=m>=4&&m<8;
    const note=(name,s,key,len,v,pan=0)=>mix.put(name,(start+s)*tick,key,len*tick,v,pan);
    const drum=(name,pattern,v,pan=0)=>{for(const s of pattern)note(name,s,null,5,v,pan)};
    const line=(name,events,v,pan=0,transpose=0)=>{
      for(const [s,key,len,power=1] of events)note(name,s,key+transpose,len,v*power,pan);
    };
    if(stage===0) {
      // Launch deck: twin FM leads and a picked bass that walks to the next root.
      const bass=[40,36,43,38,33,36,38,35,40,36,38,35][m];
      const tune=[
        [[0,71,2],[2,76,3],[5,74,1],[6,71,3],[10,67,2],[12,69,3]],
        [[0,72,5],[6,71,2],[8,67,2],[11,64,2],[13,67,2]],
        [[0,74,3],[3,71,1],[4,79,5],[10,76,2],[12,74,3]],
        [[0,69,4],[5,71,2],[7,69,1],[8,66,6]],
        [[0,64,4],[5,69,3],[9,72,5]],[[0,71,2],[2,67,9]],
        [[0,66,2],[3,69,2],[6,74,7]],[[2,71,5],[9,66,3],[13,63,2]],
        [[0,76,5],[6,71,2],[8,74,3],[12,76,2],[14,79,2]],
        [[0,76,6],[8,72,3],[11,71,2],[13,67,2]],
        [[0,69,2],[2,74,4],[7,72,1],[8,71,4],[13,69,2]],
        [[0,71,7],[9,66,2],[12,63,3]]
      ][m];
      line('ace',tune,.61,-.13);
      if(!bridge)line('ace',tune,.205,.5,-12);
      const walk=[0,7,12,7,0,12,7,bar===3?9:5];
      walk.forEach((n,i)=>note('pick',i*2,bass+n,1.88,.77));
      drum('kick',bar===3?[0,6,10,14]:[0,6,8],.91);
      drum('snare',[4,12],.73,.1);
      drum('hat',[0,2,4,6,8,10,12,14],.27,-.4);
      if(bar===3)drum('floor',[13,15],.45,.37);
    } else if(stage===1) {
      // Campus: bouncing test tubes answered by little rubbery bass drops.
      const root=[48,45,41,43,50,43,48,45,41,43,45,43][m];
      const third=[45,50].includes(root)?3:4;
      const cells=[
        [[0,12,3],[3,19,1.8],[5,16,1],[6,21,3],[10,19,3]],
        [[1,19,2],[4,15,2],[6,12,3],[10,7,1.7],[12,12,2]],
        [[0,24,4],[5,19,1.6],[8,16,2],[10,21,3]],
        [[0,19,2],[2,21,2],[4,19,2],[7,16,3],[11,12,2]]
      ][(m+Math.floor(m/4))%4];
      for(const [s,k,len] of cells) {
        const key=root+k+(k===16?third-4:k===15?third-3:0);
        note('tube',s,key,len,.76,-.33);
        if(s<9)note('tube',s+2.3,key,1.75,.18,.6);
      }
      line('drop',[[0,0,3.6],[4,7,1.7],[6,12,2.6],[10,7,3]],.91,.12,root-12);
      if(bridge || bar===3)note('piano',6,root+third+12,7,.32,.4);
      drum('rim',[3,8,12],.32,.26);
      drum('kick',[0,6,10],.55);
      drum('hat',[2,5,9,13],.17,-.5);
    } else if(stage===2) {
      // Riyadh chase: slap and pop, short clavinet offbeats, bent brass replies.
      const root=[42,42,38,37,35,38,42,40,42,45,40,37][m];
      const vamp=bar%2
        ? [[0,0,2.5],[3.16,12,.9],[5.16,10,1],[6,7,2],[9.16,0,2],[12,7,1.7],[14,10,1.5]]
        : [[0,0,2],[2,12,1.2],[3.2,0,.7],[6,7,1.5],[7.2,10,.9],[8,12,2],[11.2,0,1],[13.2,7,1],[15.2,-1,.75]];
      line('slap',vamp,1.04,0,root);
      for(const s of bar%2?[2,6,10,15]:[1.2,5.2,10,14]){
        note('clav',s,root+15,1.32,.4,-.4);
        note('clav',s,root+22,1.23,.36,.3);
      }
      const calls=[
        [[0,69,2],[3.2,66,3],[9.2,64,1.8],[12,66,2]],
        [[6,61,3],[10,64,1.6],[12,66,3]],
        [[0,69,4],[6,73,2],[8,71,3],[13.2,69,2]],
        [[1.2,68,3],[7.2,65,2],[10,61,3]]
      ];
      if(!bridge || bar%2)line('horn',calls[bar],.55,.18,m>=8?-12:0);
      drum('kick',[0,3.2,7.2,10],.82);
      drum('snare',[4,12],.81);
      drum('hat',[0,2,4,6,8,10,12,14,15.2],.3,-.37);
    } else if(stage===3) {
      // Fabrication bay boss: alternating hydraulic feet, palm mutes and
      // distorted fifths. Leave a full stop before the machine answers.
      const root=[36,36,39,37,41,44,43,37,36,39,41,37][m];
      const riff=bridge?[[0,0,6],[7,7,1],[8,0,5],[14,-2,2]]:
        [[0,0,3.3],[4,0,1.4],[6,0,1.3],[8,bar%2?6:3,3.2],[12,0,1.4],[14,bar%2?-1:7,1.55]];
      line('steel',riff,.66,-.47,root);
      for(const [s,k,len] of riff)note('steel',s+.087,root+k+12,len,.42,.55);
      note('pick',0,root-12,7,.57);
      note('pick',8,root-12,6,.48);
      if(bar===1||bridge)line('siren',[[0,19,5],[6,18,2],[8,15,6]],.44,.2,root);
      drum('floor',[0,8],1.03,-.16);
      drum('kick',[0,6,8,14],.96);
      drum('snare',[4,12],.92,.09);
      drum('hat',[2,6,10,14],.33,.46);
      if(bar===3)drum('floor',[11,13,15],.63,.4);
    } else {
      // Relay at dusk: rolling 6/8 electric piano and a singing solo.
      const chords=[
        [38,57,61,66],[35,54,57,62],[31,55,59,62],[33,52,57,61],
        [30,54,57,61],[35,54,59,62],[40,55,59,64],[33,52,57,62],
        [31,55,59,62],[38,54,57,62],[33,52,57,61],[38,54,61,64]
      ];
      const chord=chords[m];
      note('piano',0,chord[0]+12,11,.61,-.2);
      note('pick',0,chord[0],6,.52);
      note('pick',6,chord[0]+7,5,.34);
      for(const [i,k] of [1,2,3,2,1,2].entries())
        note('piano',2*i,chord[k],5.8,.36,i%2?.45:-.42);
      const song=[
        [[0,78,5],[6,76,2],[8,74,4]],[[0,73,3],[4,71,7]],
        [[0,69,2],[2,71,3],[6,74,5]],[[1,73,7]],
        [[0,69,5],[7,66,4]],[[0,71,8]],
        [[0,67,3],[4,71,2],[6,76,5]],[[0,74,5],[6,73,4]],
        [[0,79,5],[6,78,2],[8,74,4]],[[0,76,4],[4,74,7]],
        [[0,73,3],[4,69,6]],[[0,74,9]]
      ];
      line('cantabile',song[m],.59,.09);
      for(const [s,k,len] of song[m])note('cantabile',s+2.4,k,len,.116,-.54);
      drum('kick',[0],.43);
      drum('rim',[6],.2,.38);
      drum('hat',[4,10],.12,-.3);
    }
  }
  return mix.master(.022,.121);
}

function airlock(ctx,kit) {
  const mix=mixer(ctx,kit,1.25);
  let spindle=0, fan=0, seed=209, high=0, low=0;
  for(let i=0;i<mix.l.length;i++){
    const t=i/rate, u=t/1.25;
    const d=Math.min(1,Math.min(u,1-u)/.42);
    const velocity=sin(PI*d), travel=.5-.5*cos(PI*d);
    const tooth=(travel*13)%1;
    const gear=exp(-tooth*6.7)*Math.min(1,tooth*44);
    spindle+=tau/rate*(68+39*velocity+(u>.5?29:0));
    seed=Math.imul(seed,48271)>>>0;
    high+=.64*(seed/2147483648-1-high);
    low+=.11*(high-low);
    const rack=velocity*(.46*sin(spindle+.57*sin(3*spindle))+
      gear*(1.28*(high-low)+.67*sin(tau*tooth*4.6))+.32*low);
    const x=Math.max(0,Math.min(1,(t-.275)/.7));
    fan+=tau/rate*(174-76*x+9*sin(PI*x));
    const jet=sin(PI*x)**1.3*(.54*sin(fan+.68*sin(fan*2))+
      .46*sin(2.03*fan)+.25*sin(4.07*fan)+1.26*low+.33*high);
    mix.l[i]=rack+jet*cos(x*PI/2);
    mix.r[i]=rack+jet*sin(x*PI/2);
  }
  mix.put('floor',.525,39,.31,1.36);
  mix.put('snare',.525,47,.18,1.06,-.28);
  mix.put('rim',.558,56,.15,.87,.42);
  mix.put('steel',.525,33,.21,.46);
  mix.put('rim',.725,60,.09,.57);
  return mix.master(.047,.173);
}

// Instrument, semitone pattern, spacing. Each reveal quotes its level.
const online=[
  ['ace',[64,71,76],.083], ['tube',[72,79,76,81],.065],
  ['clav',[54,66,64,69],.072], ['steel',[36,36,43],.104],
  ['piano',[62,69,78],.093]
];
const cursor={
  hero:['ace',[64,71],.05], education:['tube',[72,79],.044],
  experience:['slap',[47,54],.054], projects:['clav',[60,67,72],.035],
  contact:['piano',[78,74],.05], ui:['drop',[62,66],.038]
};
const actions={
  start:['ace',[52,59,64,71],.061],
  select:['clav',[62,69],.055],
  gallery:['tube',[60,67,72],.073],
  item:['drop',[66,69],.034],
  back:['piano',[69,62,57],.055]
};

function phrase(ctx,kit,[name,keys,step],duration,rms) {
  const mix=mixer(ctx,kit,duration);
  keys.forEach((key,i)=>{
    const at=step*i;
    const last=i===keys.length-1;
    mix.put(name,at,key,last?duration-at:step*1.14,last?1:.79,(i%2?1:-1)*.17);
  });
  return mix.master(rms,rms*3.5);
}

export function createScore(ctx) {
  const kit=bank();
  const door=airlock(ctx,kit);
  const cues=online.map(code=>phrase(ctx,kit,code,.36,.035));
  const icons={}, buttons={};
  for(const [id,spec] of Object.entries(cursor))
    icons[id]=phrase(ctx,kit,spec,.126,id==='ui'?.014:.019);
  for(const [id,spec] of Object.entries(actions))
    buttons[id]=phrase(ctx,kit,spec,id==='start'?.315:id==='item'?.109:.219,.024);

  const master=ctx.createGain(), music=ctx.createGain();
  master.gain.value=0;
  // Soft knee for simultaneous key, latch and track accents.
  const safety=ctx.createWaveShaper();
  safety.curve=Float32Array.from({length:2049},(_,i)=>{
    const x=i/1024-1;
    return Math.abs(x)<.19?x:Math.sign(x)*(.19+.097*tanh((Math.abs(x)-.19)/.097));
  });
  music.connect(safety).connect(master).connect(ctx.destination);
  const cache=new Map(), sounds=new Set();
  let active, travel, enabled=false, opening=0, muted=0;

  function send(buffer,output,at,speed=1) {
    const src=ctx.createBufferSource();
    src.buffer=buffer;
    src.playbackRate.value=speed;
    src.connect(output);
    sounds.add(src);
    src.onended=()=>sounds.delete(src);
    src.start(at);
  }
  function destination(id) {
    if(!ids.includes(id)||id===active?.id)return;
    if(!cache.has(id)){
      if(cache.size===2)cache.delete(cache.keys().next().value);
      cache.set(id,track(ctx,kit,levelOf(id)));
    }
    const now=ctx.currentTime;
    if(active){
      const old=active.amp.gain;
      old.cancelScheduledValues(now);
      old.setValueAtTime(Math.min(1,(now-active.at)/.016),now);
      old.linearRampToValueAtTime(0,now+.054);
      active.src.stop(now+.055);
    }
    const src=ctx.createBufferSource(), amp=ctx.createGain();
    src.buffer=cache.get(id);
    src.loop=true;
    amp.gain.setValueAtTime(0,now);
    amp.gain.linearRampToValueAtTime(1,now+.016);
    src.connect(amp).connect(music);
    active={src,amp,at:now,id};
    src.start(now);
  }
  function resetDuck(t) {
    music.gain.cancelScheduledValues(t);
    music.gain.setTargetAtTime(1,t,.014);
  }
  function signal(buffer) {
    if(enabled && buffer)send(buffer,safety,Math.max(ctx.currentTime,muted));
  }
  return {
    destination,
    fade(on) {
      if(enabled===on)return;
      enabled=on;
      if(on&&!active)destination('hero');
      const now=ctx.currentTime,g=master.gain;
      if(on){
        opening=Math.max(now,muted);
        g.setValueAtTime(0,opening);
        g.linearRampToValueAtTime(1,opening+.042);
      }else{
        if(now<=opening){
          g.cancelScheduledValues(opening+.0001);
          muted=opening;
        }else{
          g.cancelScheduledValues(now);
          g.setValueAtTime(Math.min(1,(now-opening)/.042),now);
          muted=now+.034;
          g.linearRampToValueAtTime(0,muted);
        }
        sounds.forEach(src=>src.stop(muted));
        sounds.clear();
        travel=null;
        resetDuck(muted);
      }
    },
    chime(hz,id) { signal(icons[id]||icons.ui); },
    activate(action) { signal(buttons[action]); },
    flight(seconds,hz,to,from) {
      if(!enabled)return;
      const now=Math.max(ctx.currentTime,muted);
      const speed=1.25/seconds;
      if(travel)travel.gain.setTargetAtTime(0,now,.008);
      travel=ctx.createGain();
      travel.connect(safety);
      const duck=music.gain;
      duck.cancelScheduledValues(now);
      duck.setTargetAtTime(.29,now,.034);
      duck.setTargetAtTime(.59,now+.54*seconds,.072);
      duck.setTargetAtTime(1,now+.87*seconds,.05);
      send(door,travel,now,speed);
      send(cues[levelOf(to)],travel,now+.89/speed,speed);
    }
  };
}
