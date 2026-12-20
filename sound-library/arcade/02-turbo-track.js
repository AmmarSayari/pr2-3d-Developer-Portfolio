// TURBO TRACK • five stage cartridges, one shared instrument ROM.
const SR = 12000;
const tau = Math.PI * 2;
const sin = Math.sin;
const frames = t => Math.round(t * SR);
const hz = key => 440 * 2 ** ((key - 69) / 12);
const stages = ["hero","education","experience","projects","contact"];
const stage = id => Math.max(0, stages.indexOf(id));

// Short, band-limited wave tables. The voices have different attacks,
// sustain levels, end dampers and pitch bends (semitones at the attack).
function instruments() {
  const rom = {};
  function voice(name, partials, attack, hold, tail, bend=0) {
    const table = new Float32Array(512);
    for (let k=0; k<partials.length; k++) {
      if (!partials[k]) continue;
      const w = tau*(k+1)/512;
      for (let i=0;i<512;i++) table[i] += partials[k]*sin(i*w);
    }
    rom[name] = {table, attack:frames(attack), hold, tail:frames(tail), bend:2**(bend/12)-1};
  }
  voice("amp",[.92,.31,.39,.12,.16,.05,.065],.004,.62,.045,-.44);
  voice("brass",[.94,.35,.16,.06],.019,.74,.057,-.27);
  voice("pick",[1,.29,.12],.003,.23,.04,.17);
  voice("whistle",[1,.068,.026],.035,.77,.086,-.53);
  voice("rubber",[1,.3,-.14,.08],.009,.43,.08,.6);
  voice("chip",[.95,0,.26,0,.086],.006,.53,.032);
  voice("sub",[1,.35,.18,.12,.076],.003,.84,.06,.25);
  voice("neon",[.97,-.27,.18,-.12,.075,-.039],.005,.45,.112,1.1);
  voice("reed",[.8,.03,.38,-.12,.25,.09,.13],.003,.38,.024,-1.25);
  voice("grit",[.94,.49,-.19,.29,.17,-.1,.11],.002,.56,.032,1.6);
  voice("pipe",[.96,.08,.042,0,.14],.002,.08,.084,1.3);
  voice("organ",[.88,.41,.12,.22],.012,.86,.041);
  voice("dub",[1,.18,.07],.021,.81,.126);
  voice("slide",[1,.24,.135],.017,.57,.061,-1.9);
  voice("button",[1,.22,.115],.004,.24,.027,2);
  voice("coin",[1,.085,.03],.005,.16,.036,-2);

  let seed=4517;
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648)-1;
  function drum(name,len,fn) {
    const wave=new Float32Array(frames(len));
    let low=0,prev=0;
    for(let i=0;i<wave.length;i++){
      const n=noise();
      low+=.42*(n-low);
      const t=i/SR;
      wave[i]=fn(t,low,low-prev)*Math.min(1,i/12,(wave.length-i)/65);
      prev=low;
    }
    rom[name]={wave};
  }
  drum("kick",.28,(t,n)=>Math.exp(-13*t)*(sin(tau*(63*t+2.25*(1-Math.exp(-53*t))))+.31*n));
  drum("eight",.39,t=>sin(tau*(52*t+1.43*(1-Math.exp(-84*t))))*Math.exp(-8*t));
  drum("snare",.21,(t,n)=>Math.exp(-17*t)*(1.85*n+.63*sin(1130*t)*Math.exp(-18*t)));
  drum("clap",.23,(t,n)=>n*1.72*Math.exp(-14*t)*(t<.039 ? .48+.68*sin(t*508) : 1));
  drum("rim",.106,(t,n)=>Math.exp(-50*t)*(.75*sin(2160*t)+.48*sin(4030*t)+n));
  drum("hat",.091,(t,n,h)=>h*Math.exp(-39*t));
  drum("sand",.193,(t,n,h)=>h*Math.min(1,t*34)*Math.exp(-17*t));
  drum("tom",.22,t=>Math.exp(-15*t)*sin(tau*(107*t+.97*(1-Math.exp(-38*t)))));
  drum("gate",.105,(t,n)=>Math.exp(-42*t)*(1.2*n+.66*sin(927*t)+.49*sin(1876*t)));
  return rom;
}

// Each bar is written to stereo PCM once. Modulo addressing lets held
// chords and pickups cross the loop boundary without truncation.
function mixer(ctx,rom,length,loop=false) {
  const buffer=ctx.createBuffer(2,frames(length),SR);
  const L=buffer.getChannelData(0),R=buffer.getChannelData(1);
  function put(name,at,key,len,volume,pan=0) {
    const {wave,table,attack,hold,tail,bend}=rom[name];
    const l=volume*Math.sqrt(1-pan), r=volume*Math.sqrt(1+pan);
    let p=frames(at)%L.length;
    const size=wave ? wave.length : frames(len);
    const n=loop ? size : Math.min(size,L.length-p);
    if(wave) {
      for(let i=0;i<n;i++){
        const a=wave[i]*Math.min(1,(n-i)/35);
        L[p]+=l*a; R[p]+=r*a;
        if(++p===L.length)p=0;
      }
      return;
    }
    const step=hz(key)*512/SR;
    const release=Math.min(tail,n*.48);
    const decay=(1-hold)/n;
    let phase=0, slide=bend;
    for(let i=0;i<n;i++){
      const a=table[phase&511]*Math.min(1,i/attack,(n-i)/release)*(1-decay*i);
      L[p]+=l*a; R[p]+=r*a;
      if(++p===L.length)p=0;
      phase+=step*(1+slide);
      slide*=.994;
    }
  }
  return {buffer,L,R,put};
}

// Step numbers are sixteenths. Each tune has an opening call, a reply,
// a bridge and a turnaround. Second pass leaves space in the upper register.
function compose(ctx,rom,id) {
  const bpm=[136,108,124,151,86][id];
  const tick=15/bpm;
  const {buffer,put}=mixer(ctx,rom,256*tick,true);
  for(let bar=0;bar<16;bar++){
    const b=bar%8;
    const turn=bar%4===3;
    const time=i=>(bar*16+i)*tick;
    const note=(v,i,k,n,g,p)=>put(v,time(i),k,n*tick,g,p);
    const kit=(v,steps,g,p=0)=>{for(const i of steps)put(v,time(i),0,0,g,p)};
    const hit=(v,i,keys,n,g,p)=>keys.forEach((k,j)=>note(v,i+j*.046,k,n,g,p));
    function riff(v,phrase,g,p,shift=0){
      for(const [i,k,n] of phrase) note(v,i,k+shift,n,g,p);
    }
    const spare=bar>=8 && !turn;

    if(id===0){
      // Pole Position: clipped power fifths trade a pickup with synth horns.
      const root=[40,43,45,47,40,36,38,35][b];
      kit("kick",[0,6,8],.044);
      kit("snare",turn?[4,11,12,15]:[4,12],.044,.1);
      kit("hat",[0,2,4,6,8,10,12,14],.025,-.32);
      for(const i of [0,3,6,8,12,14])note("pick",i,root+(i===12?7:0),1.9,.036,-.07);
      for(const i of (b%2?[2,7,10]:[0,3,6,12]))hit("amp",i,[root+12,root+19],1.62,.019,-.38);
      const riffs=[
        [[0,64,2.4],[3,67,1.5],[6,71,3.6],[10,69,1.8],[12,67,3.3]],
        [[1,62,2.4],[5,64,1.8],[8,67,4.5]],
        [[0,69,2.6],[4,67,1.4],[6,64,3],[11,60,2],[14,62,1.8]],
        [[0,66,4],[6,64,2],[9,63,3.8],[14,59,1.8]]
      ];
      if(!spare || b%2===0)riff(b%2?"amp":"brass",riffs[b%4],.024,.31,spare?-12:0);
      if(turn)kit("tom",[13,14],.031,-.24);
    } else if(id===1){
      // Palm Circuit: lilting picked chords, pitched wooden blocks and flute.
      const [root,third]=[[38,54],[42,57],[43,59],[45,61],[47,62],[40,55],[43,59],[45,61]][b];
      kit("kick",[0,9],.032);
      kit("rim",[4.25,12.25],.032,.28);
      kit("sand",[1,5,9,13],.034,-.33);
      note("rubber",0,root,5.6,.039);
      note("rubber",6.45,root+7,2.3,.031);
      note("rubber",10,root,4.6,.037);
      for(const i of [2.3,7.3,11.35,14.3])hit("pick",i,[third,root+19,root+26],1.95,.015,-.31);
      const tune=[
        [[0,69,4.6],[5.4,71,1.8],[8,74,4.3],[13.3,69,2]],
        [[0,66,6.2],[9.4,64,2],[12,62,3.6]],
        [[2.3,67,3.5],[6.4,69,2],[10,71,5]],
        [[0,69,4.6],[7.3,64,3.4],[12,61,3.5]]
      ];
      if(!spare || b%2)riff("whistle",tune[b%4],.023,.21);
      else riff("pipe",[[0,62,4],[6.3,66,3],[11,69,4]],.031,.26);
      if(turn)riff("pipe",[[13,57,1.4],[14.4,62,2.8]],.026,-.32);
    } else if(id===2){
      // After Midnight: straight four on the floor, octave sequencer,
      // long neon chords and a narrow answering pulse.
      const root=[33,33,29,31,33,36,38,31][b];
      const minor=[33,38].includes(root);
      kit("eight",[0,4,8,12],.042);
      kit("clap",[4,12],.041,.12);
      kit("hat",[2,6,10,14],.035,.38);
      for(const i of [0,2,3,6,7,10,11,14]){
        note("sub",i,root+([3,7,11].includes(i)?12:0),i===0?1.55:.94,.027,-.05);
      }
      hit("neon",0,[root+24,root+(minor?27:28),root+31],7.6,.013,-.33);
      hit("neon",9.5,[root+19,root+26],5.4,.016,.37);
      const motif=[
        [[.5,69,1.5],[3,64,1.7],[7,60,2.5],[13,64,1.8]],
        [[2,57,3],[8,60,2],[10.5,59,2.4]],
        [[1,65,2],[6.5,64,3],[12,60,2]],
        [[0,62,5],[9,59,2],[14,55,1.7]]
      ];
      if(!spare||b===1)riff("chip",motif[b%4],.018,.17);
      if(turn)kit("clap",[14,15.25],.022,-.35);
    } else if(id===3){
      // Piston Works: chopped kick/snare breaks with tom runs, grinding
      // short bass and a syncopated two-register machine riff.
      const root=[38,38,41,36,38,43,41,36][b];
      kit("kick",b%2?[0,2,7,10,11]:[0,3,7,9,14],.046);
      kit("snare",[4,12],.056,-.08);
      kit("snare",[6.5,turn?15:10.5],.022,.32);
      kit("hat",[0,2,3,5,7,8,10,13,14],.034,.38);
      kit("tom",turn?[8,10,13,14,15]:[2.5,11],.028,-.26);
      for(const i of [0,3,7,9,13])note("grit",i,root+(i===7?12:0),i===9?3:1.76,.032,-.08);
      riff("reed",b%2?[[2,53,1.9],[5,60,1.5],[8,57,3.4],[14,55,1.4]]:
        [[0,62,2.6],[3,60,1.4],[6,57,2.4],[9,53,2],[12,50,2.5]],.023,-.29,spare?-5:0);
      for(const i of [1.5,5,10,14.5])note("pipe",i,root+(i===5?24:19),1.75,.028,.42);
    } else {
      // Beacon Beach: one-drop, delayed skank and a deep, held dub line.
      const root=[43,40,36,38,43,36,45,38][b];
      const third=root+([40,45].includes(root)?15:16);
      kit("eight",[8],.038);
      kit("rim",[8.1],.049,.2);
      kit("sand",[.1,4.1,8.1,12.1],.033,-.3);
      for(const i of [2.16,6.16,10.16,14.16]){
        hit("organ",i,[third,root+19,root+24],.96,.016,-.23);
        if(i===6.16)hit("organ",i+3,[third,root+19],.8,.007,.42);
      }
      riff("dub",[[0,root,3.56],[5,root+7,1.7],[7.72,root,4.4],[13,root-5,2.5]],.033,0);
      const call=[
        [[0,59,2.75],[3.3,62,1.6],[6,64,4],[12,62,2.5]],
        [[2.2,59,4],[8.35,55,4.4]],
        [[0,60,2],[4,64,2.5],[7,67,4.5]],
        [[2,66,2.5],[6,62,3.4],[12,57,2]]
      ];
      if(!spare || b===4)riff("slide",call[b%4],.019,.34);
    }
  }
  return buffer;
}

// The finish-line call uses the instrument and contour of the next stage.
const flags = [
  ["brass",64,67,71], ["whistle",69,74,66], ["neon",69,64,60],
  ["reed",50,57,62], ["slide",62,59,55]
];

function pitLane(ctx,rom,seconds,to,from) {
  const {L,R,put,buffer}=mixer(ctx,rom,seconds);
  const [voice,a,b,c]=flags[to];
  const drum=(name,t,g,p=0)=>put(name,seconds*t,0,0,g,p);
  // Three little grid lamps and alternating teeth on the door rails.
  for(let i=0;i<3;i++){
    put("button",i*.139*seconds,i===2?69:62,.087*seconds,.042,0);
    drum("rim",i*.139,.047);
  }
  for(let i=0;i<6;i++){
    const t=.033+i*.067;
    const side=i%2 ? -.56 : .56;
    drum("gate",t,.031,side);
    drum("gate",1-t-.05,.025,-side);
  }
  drum("gate",.42,.095);
  drum("kick",.42,.078);
  drum("gate",.58,.062);

  // Four uneven combustion pulses per cycle, with a clutch cut as the
  // panels lock. The exhaust changes sides as the kart crosses the slit.
  let shaft=0, rumble=0,seed=337, muffled=0;
  for(let i=0;i<L.length;i++){
    const t=i/L.length;
    if(t>=.84)break;
    const x=Math.max(0,Math.min(1,(t-.22)/.56));
    const pass=sin(Math.PI*x);
    const gear=t<.42 ? 78+242*t : 107+176*(t-.42);
    const speed=(gear+from*2)*(1.09-.19*x);
    shaft+=tau*speed/SR;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    rumble+=(seed/2147483648-1-rumble)*.47;
    const fire=sin(shaft)+.58*sin(shaft*2+.33)+.45*sin(shaft*3)
      +.31*sin(shaft*4.5)+.21*sin(shaft*.5)+.33*rumble;
    const pulse=fire/(1+.45*Math.abs(fire));
    muffled+=(pulse-muffled)*(.19+.48*pass);
    const clutch=1-.76*Math.max(0,1-Math.abs(t-.425)/.047);
    const env=Math.min(1,t/.068,(.84-t)/.16)*clutch;
    const engine=env*(.061+.076*pass)*muffled;
    const pan=(2*x-1)*.84;
    L[i]+=engine*Math.sqrt(1-pan);
    R[i]+=engine*Math.sqrt(1+pan);
  }
  for(const [t,key,length] of [[.69,a,.093],[.782,b,.086],[.862,c,.135]]){
    put(voice,t*seconds,key,length*seconds,.055,.17);
  }
  put("rubber",.862*seconds,c-24,.136*seconds,.046,-.17);
  return buffer;
}

function sprite(ctx,rom,id,variant) {
  const {buffer,put}=mixer(ctx,rom,.18);
  const pan=variant%2 ? .13 : -.13;
  // Cap flick, case latch, terminal double-step, folded letter.
  if(id==="education"){
    put("pipe",0,62,.13,.053,pan);
    put("button",.05,69,.093,.023,-pan);
  } else if(id==="experience"){
    put("gate",0,0,0,.057,pan);
    put("pick",.028,55,.129,.048,pan);
  } else if(id==="projects"){
    put("chip",0,60,.054,.031,pan);
    put("chip",.059,65,.068,.028,-pan);
  } else if(id==="contact"){
    put("slide",0,64,.116,.032,pan);
    put("organ",.039,59,.132,.027,-pan);
  } else put("button",0,variant%2?60:62,.111,.036,pan);
  return buffer;
}

function control(ctx,rom,action,map) {
  const {buffer,put}=mixer(ctx,rom,.365);
  const [voice,key,second,last]=flags[map];
  switch(action){
    case "start":
      put("kick",0,0,0,.042);
      put(voice,0,key,.115,.042);
      put(voice,.096,second,.109,.037);
      put(voice,.174,last,.184,.038);
      break;
    case "gallery":
      put("brass",0,55,.24,.033,-.25);
      put("brass",.047,62,.23,.03,.24);
      put("button",.101,67,.134,.022);
      break;
    case "item":
      put("rim",0,0,0,.035);
      put("pipe",.009,57,.106,.033);
      break;
    case "back":
      put("rubber",0,57,.12,.038);
      put("dub",.072,50,.205,.041);
      break;
    default:
      put("pick",0,60,.146,.046);
      put("coin",.044,67,.125,.027);
  }
  return buffer;
}

export function createScore(ctx) {
  const rom=instruments();
  const master=ctx.createGain(), music=ctx.createGain();
  master.gain.value=0;
  master.connect(ctx.destination);
  music.connect(master);
  const cache=new Map();
  let enabled=false, current=-1, bed=null, trip=null, cue=null;
  let busyUntil=0,last=-1,variant=0;

  function play(buffer,volume,loop=false) {
    const src=ctx.createBufferSource(),gate=ctx.createGain();
    gate.gain.value=volume;
    src.buffer=buffer;
    src.loop=loop;
    src.connect(gate);
    gate.connect(loop?music:master);
    const part={src,gain:gate.gain};
    src.onended=()=>{
      if(cue===part)cue=null;
      if(trip===part)trip=null;
      src.disconnect();
      gate.disconnect();
    };
    src.start(ctx.currentTime);
    return part;
  }
  function damp(part,seconds) {
    if(!part)return;
    const now=ctx.currentTime;
    part.gain.cancelScheduledValues(now);
    part.gain.setTargetAtTime(0,now,seconds/8);
    part.src.stop(now+seconds);
  }
  function destination(id) {
    const next=stage(id);
    if(current===next)return;
    if(!cache.has(next))cache.set(next,compose(ctx,rom,next));
    damp(bed,.124);
    bed=play(cache.get(next),0,true);
    bed.gain.setTargetAtTime(1,ctx.currentTime,.012);
    current=next;
  }
  function resetDuck(now) {
    const gain=music.gain;
    if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(now);
    else {
      const level=gain.value;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(level,now);
    }
  }
  return {
    fade(on) {
      if(on===enabled)return;
      if(on && !bed)destination("hero");
      enabled=on;
      const now=ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(on ? 1 : 0,now,on ? .025 : .007);
      if(!on){
        master.gain.setValueAtTime(0,now+.086);
        damp(cue,.048);
        damp(trip,.048);
        cue=trip=null;
        resetDuck(now);
        music.gain.setTargetAtTime(1,now,.014);
        busyUntil=0;
        last=-1;
      }
    },
    destination,
    chime(hz,id) {
      const now=ctx.currentTime;
      if(!enabled||now<busyUntil)return;
      damp(cue,.012);
      cue=play(sprite(ctx,rom,id,variant++),now-last<.23 ? .64 : 1);
      last=now;
    },
    activate(action) {
      if(!enabled||ctx.currentTime<busyUntil)return;
      damp(cue,.016);
      cue=play(control(ctx,rom,action,current),1);
    },
    flight(seconds,hz,to,from) {
      if(!enabled||!(seconds>0))return;
      const buffer=pitLane(ctx,rom,seconds,stage(to),from?stage(from):current);
      damp(cue,.016);
      damp(trip,.023);
      const now=ctx.currentTime;
      resetDuck(now);
      const gain=music.gain;
      gain.linearRampToValueAtTime(.36,now+seconds*.08);
      gain.setValueAtTime(.36,now+seconds*.63);
      gain.linearRampToValueAtTime(1,now+seconds);
      busyUntil=now+seconds;
      trip=play(buffer,1);
    }
  };
}
