// POCKET PANIC
// Tracker rows use semitones above a lane's base note (a=10, c=12).
// A dash holds the register, a dot cuts it. Percussion has its own clock.
const levels = {
  hero: {
    bpm:116, row:16, swing:0, root:60, patch:'banner',
    tune:[
      '0-47..7-9-c---7.', '9---4-0..2479---',
      '5-9-c...h-g-c-9.', 'b--9.7..2-47b---',
      'c-7.4-7.9-c-g---', 'h---g.c..9-5-9-c',
      'e-9.5-2.5-9-c-e.', 'b.7.2---..7.9.b.'
    ],
    bass:[36,33,41,43,36,41,38,43],
    riff:'0--.7.c.0--.7-..',
    kit:['K...s.h.K.K.s.h.','K.h.s..k..K.s.hh'],
    harmony:[[4,7],[3,7],[4,7],[4,7],[4,7],[4,7],[3,7],[4,7]]
  },
  education: {
    bpm:146, row:12, swing:0, root:62, patch:'tile',
    tune:[
      'c.a.975.3-2.', '0--.357.5-3.',
      'a.9.752.0-2.', '3---..2.3.5.',
      '7.c.a.975.3.', '5-9.e-c.9.5.',
      '3-7.a.9.7-5.', '4.7.b.e.b.7.'
    ],
    bass:[38,38,34,36,43,41,43,33],
    riff:'0--.....7...',
    kit:['t...x...x...','t...x..t..x.'],
    harmony:[[3,7],[3,7],[4,7],[4,7],[3,7],[4,7],[3,7],[4,7]]
  },
  experience: {
    bpm:101, row:16, swing:.29, root:57, patch:'brass',
    tune:[
      '..3.47--..a.c..7', '.5--3..0...37.5.',
      '7-..a.c..a.7....', '..3.5--3.0...0.3',
      'c--ac..7..5.3..0', '...5.7-a...c.a.7',
      '3..0..3.57--..a.', '..7.6.5.3--..0..'
    ],
    bass:[33,38,33,33,41,38,36,40],
    riff:'0-.c.7..a.c..730',
    kit:['K.hhS..h.kK.S.h.','K..hS.k...KhS.hs'],
    harmony:[[3,10],[4,10],[3,10],[3,10],[4,7],[4,10],[4,7],[4,10]]
  },
  projects: {
    bpm:174, row:16, swing:0, root:52, patch:'ray',
    tune:[
      'c7c.3.c7c..7a.7.', 'g---f.e.c...7.3.',
      'a5a.2.a5a..59.5.', 'e-...c.a.7--..5.',
      '37c.g.c.37c.j.g.', 'f-e.c.7...a.c.e.',
      '5a5.27a.5a5.e.a.', '7---.6..7.9.b...'
    ],
    bass:[40,36,38,35,40,36,38,35],
    riff:'0.00c.007.00c.70',
    kit:['K.h.k.h.S.hhK.h.','K.k.h.K.S.h.k.S.'],
    harmony:[[3,7],[4,7],[4,7],[3,7],[3,7],[4,7],[4,7],[4,7]]
  },
  contact: {
    bpm:72, row:16, swing:.14, root:50, patch:'lagoon',
    tune:[
      'g-----e.c---..9.', 'b---..e---9.....',
      '7--9..c---g---..', '..e-d--.9-------',
      'b---.9..7--4....', '2---7---..9-b---',
      'c---e.g---..l--.', 'j---e---9---....'
    ],
    bass:[38,43,40,45,43,40,38,45],
    riff:'0-----..7---....',
    kit:['b.........b.....','....b.........b.'],
    harmony:[[4,11],[4,11],[3,10],[4,7],[4,11],[3,7],[4,9],[7,14]]
  }
};

const rate=10000;
const pitch=key=>440*2**((key-69)/12);
const make=(ctx,duration)=>ctx.createBuffer(2,Math.round(rate*duration),rate);
const channels=buffer=>[buffer.getChannelData(0),buffer.getChannelData(1)];

// One cartridge of 32-position, 4-bit waveforms. The two poles smooth
// the hardest edges like the small loudspeaker in a handheld console.
const rom={};
function cartridge(name,shape,colour,decay){
  const data=new Float32Array(256);
  let x=0,y=0,sum=0;
  for(let i=-256;i<256;i++){
    const value=shape((i&255)>>3);
    x+=colour*(value-x);
    y+=colour*(x-y);
    if(i>=0){data[i]=y;sum+=y*y}
  }
  const scale=1/Math.sqrt(sum/256);
  for(let i=0;i<256;i++)data[i]*=scale;
  rom[name]={data,decay};
}
cartridge('banner',i=>i<16?7:-7,.14,.53);
cartridge('chip',i=>i<8?12:-4,.135,.67);
cartridge('ray',i=>i<4?14:-2,.113,.74);
cartridge('floor',i=>Math.min(i,31-i)-7.5,.23,.32);
cartridge('tile',i=>[3,7,5,2,4,1,-3,-6,-7,-4,-2,-4,-2,1,2,3][i>>1],.14,.94);
cartridge('brass',i=>(i>>1)-7.5+(i<16?3:-3),.102,.58);
cartridge('rubber',i=>[7,7,2,-3,-5,-7,-3,2][i>>2],.18,.76);
cartridge('lagoon',i=>[0,5,7,6,3,2,4,3,0,-3,-4,-2,-3,-6,-7,-5][i>>1],.12,.24);

function sound(out,patch,start,duration,key,volume,pan=0,bend=0){
  const [l,r]=out,{data,decay}=rom[patch];
  const base=Math.round(start*rate);
  const n=Math.min(l.length-base,Math.round(duration*rate));
  const slow=patch==='lagoon';
  const attack=Math.min(n*.21,slow?560:42);
  const release=Math.min(n*.38,slow?1650:200);
  const left=(1-pan)*volume,right=(1+pan)*volume;
  const inc=pitch(key)*4294967296/rate;
  let step=inc|0,phase=0;
  // Coarse pitch registers: a quick scoop, or two steps of underwater vibrato.
  for(let i=0;i<n;i++){
    if((i&127)===0){
      const slide=bend*(i<128?1:i<256?.55:0);
      const wobble=slow?[0,.09,.16,.09,0,-.09,-.16,-.09][(i>>9)&7]:0;
      step=inc*2**((slide+wobble)/12)|0;
    }
    phase=(phase+step)|0;
    const amp=(1-decay*i/n)*Math.min(1,i/attack,(n-i-1)/release);
    const v=data[phase>>>24]*amp;
    l[base+i]+=left*v;
    r[base+i]+=right*v;
  }
}

// Clock-divided 15-bit noise. Different divisors give block taps,
// train snares, short hats and the coarse crunch of the door tracks.
function noise(out,start,seconds,divider,gain,pan=0){
  const [l,r]=out,base=Math.round(start*rate);
  const n=Math.min(l.length-base,Math.round(seconds*rate));
  let reg=0x485b,hold=0,dc=0;
  for(let i=0;i<n;i++){
    if(i%divider===0)reg=(reg>>>1)|(((reg^(reg>>>1))&1)<<14);
    hold+=.56*((reg&1?1:-1)-hold);
    dc+=.065*(hold-dc);
    const v=(hold-dc)*gain*Math.min(1,i/22)*(1-i/n)**2;
    l[base+i]+=v*(1-pan);
    r[base+i]+=v*(1+pan);
  }
}
function drum(out,t,id){
  if(id==='K'||id==='k'){
    sound(out,'floor',t,.133,36,id==='K'?.84:.55,0,15);
    noise(out,t,.032,3,.19);
  }else if(id==='S'||id==='s'){
    noise(out,t,id==='S'?.16:.104,2,id==='S'?1.1:.78,.08);
    sound(out,'rubber',t,.076,48,.27);
  }else if(id==='t'){
    sound(out,'tile',t,.095,50,.42,-.1,-5);
  }else if(id==='b'){
    sound(out,'lagoon',t,.136,69,.22,.37,-9);
    sound(out,'lagoon',t+.105,.117,76,.11,-.37,-5);
  }else noise(out,t,id==='h'?.043:.068,id==='h'?1:5,.42,-.22);
}
function balance(out,target,knee){
  let energy=0;
  for(const a of out)for(let i=0;i<a.length;i++)energy+=a[i]*a[i];
  const gain=target*Math.sqrt(out[0].length*2/energy);
  for(const a of out)for(let i=0;i<a.length;i++){
    const x=a[i]*gain;
    a[i]=Math.abs(x)<knee*.71?x:Math.sign(x)*knee*(.71+.29*Math.tanh((Math.abs(x)/knee-.71)/.29));
  }
}

function level(ctx,id){
  const song=levels[id],tick=15/song.bpm;
  const clip=make(ctx,16*song.row*tick);
  const out=channels(clip);
  const water=id==='contact', city=id==='experience', bay=id==='projects', puzzle=id==='education';
  for(let bar=0;bar<16;bar++){
    const b=bar&7,answer=bar>=8,bass=song.bass[b];
    const time=i=>(bar*song.row+i+(i%2===1?song.swing:0))*tick;
    const line=(phrase,root,patch,amount,pan)=>{
      for(let i=0;i<phrase.length;i++){
        if(phrase[i]==='.'||phrase[i]==='-')continue;
        let stop=i+1;
        while(phrase[stop]==='-')stop++;
        const note=root+parseInt(phrase[i],36);
        const duration=(time(stop)-time(i))*(water?.99:puzzle?.78:city?.83:.94);
        const bend=city&&i%4===0?-2:bay&&stop-i>1?3:0;
        sound(out,patch,time(i),duration,note,amount,pan,bend);
      }
    };
    line(song.riff,bass,city?'rubber':'floor',city?1.08:.82,0);
    // In the second half trade the tune to a different register and
    // answer the gaps with a second pulse voice.
    const variation=answer&&b%2===0;
    const voice=variation?(bay?'chip':water?'lagoon':puzzle?'floor':'chip'):song.patch;
    line(song.tune[b],song.root-(variation&&!bay?12:0),voice,water?.93:.74,answer?.12:-.12);
    const [third,seventh]=song.harmony[b];
    const harmony=(at,len,offset,vol,patch='chip')=>
      sound(out,patch,time(at),len*tick,bass+12+offset,vol,.25);
    if(puzzle){
      harmony(4,1.7,third,.53,'banner');
      harmony(8,1.7,seventh,.45,'banner');
      if(answer)harmony(10,.9,third,.31,'tile');
    }else if(city){
      for(const pos of answer?[2,7,10,14]:[2,6,11]){
        harmony(pos,.79,third,.52);
        harmony(pos,.79,seventh,.37,'banner');
      }
    }else if(bay){
      harmony(2,2.8,seventh,.42,'brass');
      harmony(10,answer?4:2,third,.44,'brass');
      if(b===3||b===7)sound(out,'ray',time(14),tick*1.6,55,.52,.34,12);
    }else if(water){
      harmony(0,7,third,.52,'lagoon');
      harmony(8,7.5,seventh,.53,'lagoon');
      if(answer)harmony(5,8,12,.27,'floor');
    }else{
      harmony(2,2.5,seventh,.41,'tile');
      harmony(7,3,third,.47);
      harmony(12,2.4,answer?12:seventh,.4,'tile');
    }
    const pattern=song.kit[bar%2];
    for(let i=0;i<pattern.length;i++)if(pattern[i]!=='.')drum(out,time(i),pattern[i]);
    if(answer && b===6 && !water)drum(out,time(song.row-2),puzzle?'t':'s');
  }
  balance(out,.0228,.106);
  return clip;
}

// Lists of register writes: time, key, length, cartridge, pressure.
const buttons={
  education:[[0,60,.061,'tile',1],[.046,67,.091,'tile',.83]],
  experience:[[0,45,.058,'rubber',1],[.052,57,.078,'brass',.7]],
  projects:[[0,71,.033,'ray',.7],[.032,64,.037,'chip',1],[.072,76,.054,'ray',.55]],
  contact:[[0,62,.086,'lagoon',1],[.052,69,.105,'lagoon',.78]],
  ui:[[0,60,.067,'floor',1],[.035,64,.064,'banner',.62]],
  start:[[0,48,.11,'floor',1],[.055,55,.09,'banner',.77],[.13,60,.14,'chip',.7],[.19,64,.13,'tile',.64]],
  select:[[0,57,.054,'chip',.88],[.05,62,.081,'banner',.78]],
  gallery:[[0,48,.16,'floor',1],[.048,60,.109,'tile',.8],[.11,67,.126,'chip',.57]],
  item:[[0,62,.067,'tile',1],[.034,65,.059,'floor',.8]],
  back:[[0,60,.083,'banner',.75],[.075,53,.119,'floor',1]]
};
function button(ctx,key){
  const events=buttons[key];
  const clip=make(ctx,Math.max(...events.map(e=>e[0]+e[2])));
  const out=channels(clip);
  events.forEach(([at,n,d,patch,v],i)=>sound(out,patch,at,d,n,v,i%2?.12:-.12,key==='contact'?-5:0));
  balance(out,key==='start'||key==='gallery'?.027:key==='item'?.018:.022,.081);
  return clip;
}

const unlock={
  hero:['banner',48,55,60,64],
  education:['tile',69,65,62,74],
  experience:['brass',45,52,55,57],
  projects:['ray',64,52,71,76],
  contact:['lagoon',57,62,69,66]
};
function change(ctx,to){
  const clip=make(ctx,1.25),out=channels(clip);
  // Freeze the last few pixels into successively coarser sample holds.
  for(let i=0;i<6;i++){
    const t=i*.043;
    sound(out,'brass',t,.039,60-i*3,.77-i*.06,-.13);
    noise(out,t,.051,2+i*2,.8);
  }
  for(const a of out){
    let held=0,release=0;
    for(let i=0;i<2600;i++){
      const block=Math.floor(i/430);
      if(i%(2+2*block)===0)held=Math.round(a[i]*8)/8;
      release+=.48*(held-release);
      a[i]=(.32*a[i]+.68*release)*Math.min(1,(2599-i)/90);
    }
  }
  // Two combs slide together, latch at .525 and part from .725.
  for(let i=0;i<9;i++){
    const t=.525*Math.acos(1-2*(i+.5)/9)/Math.PI;
    noise(out,t,.059,3+i%4,.64,i%2?.38:-.38);
    noise(out,1.25-t,.056,5-i%3,.48,i%2?-.3:.3);
  }
  sound(out,'floor',0,.517,36,.76,0,-7);
  sound(out,'floor',.524,.176,31,1.21,0,17);
  noise(out,.525,.113,2,1.45);
  noise(out,.566,.061,5,.83);
  sound(out,'rubber',.725,.255,43,.85,0,-5);
  // The shuttle crosses once. The pitch staircase ricochets twice.
  const path=[48,52,55,60,64,67,72,67,62,57,52,55,60,65,69,64,60,55,50,45];
  path.forEach((key,i)=>{
    const progress=i/(path.length-1);
    sound(out,i<8?'chip':'banner',.275+i*.035,.035,key,.91,progress*1.42-.71);
  });
  const [patch,...notes]=unlock[to];
  notes.forEach((key,i)=>sound(out,patch,.924+i*.066,i===3?.128:.071,key,.89,-.09));
  sound(out,'floor',1.054,.196,notes[3]-24,.63,.12);
  balance(out,.049,.175);
  return clip;
}

export function createScore(ctx){
  const master=ctx.createGain(), music=ctx.createGain();
  master.gain.value=0;
  music.connect(master);
  master.connect(ctx.destination);
  const cache=new Map();
  const clips=new Set();
  let enabled=false, current, travel, cursor, action;
  function get(key,fn,id){
    if(!cache.has(key))cache.set(key,fn(ctx,id));
    return cache.get(key);
  }
  function play(buffer,bus,volume,speed=1,loop=false){
    const src=ctx.createBufferSource(),fader=ctx.createGain();
    src.buffer=buffer;
    src.loop=loop;
    src.playbackRate.value=speed;
    fader.gain.value=volume;
    src.connect(fader).connect(bus);
    const voice={src,gain:fader.gain};
    if(!loop)clips.add(voice);
    src.onended=()=>{
      clips.delete(voice);
      if(travel===voice)travel=null;
      if(cursor===voice)cursor=null;
      if(action===voice)action=null;
      src.disconnect();
      fader.disconnect();
    };
    src.start();
    return voice;
  }
  function stop(voice,tail=.004){
    if(!voice||voice.stopped)return;
    voice.stopped=true;
    const t=ctx.currentTime;
    voice.gain.setTargetAtTime(0,t,tail);
    voice.src.stop(t+tail*9);
    clips.delete(voice);
  }
  function destination(id){
    if(!levels[id]||id===current?.id)return;
    const clip=get('level:'+id,level,id);
    const old=current;
    current=play(clip,music,old?0:1,1,true);
    current.id=id;
    if(old){
      current.gain.setTargetAtTime(1,ctx.currentTime,.019);
      stop(old,.022);
    }
  }
  function resetDuck(){
    const t=ctx.currentTime;
    music.gain.cancelScheduledValues(t);
    music.gain.setTargetAtTime(1,t,.012);
  }
  return {
    destination,
    fade(on){
      enabled=!!on;
      if(enabled&&!current)destination('hero');
      master.gain.setTargetAtTime(enabled?1:0,ctx.currentTime,enabled?.021:.004);
      if(!enabled){
        for(const voice of clips)stop(voice);
        travel=cursor=action=null;
        resetDuck();
      }
    },
    chime(hz,id){
      if(!enabled)return;
      const key=levels[id]&&id!=='hero'?id:'ui';
      stop(cursor);
      cursor=play(get('key:'+key,button,key),master,travel?.49:.92,
        1+Math.max(-.025,Math.min(.025,(hz-440)/6000)));
    },
    activate(key){
      if(!enabled||!buttons[key])return;
      stop(action);
      stop(cursor);
      action=play(get('key:'+key,button,key),master,travel?.48:1);
    },
    flight(seconds,hz,to,from){
      if(!enabled||!(seconds>0))return;
      const key=levels[to]?to:'hero';
      const clip=get('change:'+key,change,key);
      stop(travel);
      stop(cursor);
      stop(action);
      const t=ctx.currentTime;
      music.gain.cancelScheduledValues(t);
      music.gain.setTargetAtTime(.22,t,.025);
      music.gain.setTargetAtTime(1,t+seconds*.81,seconds*.051);
      travel=play(clip,master,1,1.25/seconds);
    }
  };
}
