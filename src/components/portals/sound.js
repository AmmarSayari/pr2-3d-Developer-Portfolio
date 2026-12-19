// Local synthesis: no downloads or autoplay. Create the context on the sound switch only.
let sleepTimer,ctx,master,bed,noise,active="home",on=false,lastHover=-1;
const scenes={
  home: [55,82.41,164.97,310],
  projects:[49,98.12,147,630],
  experience:[65.41,98.1,131,425],
  education:[73.42,110,220.16,1850],
  contact:[46.25,69.3,138.8,930],
};

function fade(node,level,seconds){
  const p=node.gain;
  p.cancelScheduledValues(ctx.currentTime);
  p.setTargetAtTime(level,ctx.currentTime,seconds);
}
function startRoom(){
  if(bed){
    fade(bed.output,0,.36);
    bed.sources.forEach(s=>s.stop(ctx.currentTime+2.4));
  }
  const output=ctx.createGain();
  output.gain.value=0;
  output.connect(master);
  const sources=[];
  const [a,b,c,air]=scenes[active];
  const breathe=ctx.createOscillator();
  breathe.frequency.value=.071;
  const wobble=ctx.createGain();
  wobble.gain.value=.21*air;
  breathe.connect(wobble);
  breathe.start();
  sources.push(breathe);
  for(const [pitch,level] of [[a,.092],[b,.049],[c,.018],[0,.095]]){
    const gain=ctx.createGain();
    gain.gain.value=level;
    gain.connect(output);
    const source=pitch?ctx.createOscillator():ctx.createBufferSource();
    if(pitch){
      source.frequency.value=pitch;
      source.connect(gain);
    }else{
      source.buffer=noise;
      source.loop=true;
      const filter=ctx.createBiquadFilter();
      filter.type="bandpass";
      filter.Q.value=.82;
      filter.frequency.value=air;
      wobble.connect(filter.frequency);
      source.connect(filter).connect(gain);
    }
    source.start();
    sources.push(source);
  }
  fade(output,1,.65);
  bed={sources,output,scene:active};
}
function note(hz,end,length,level,delay=0,grain=false){
  if(!on||ctx.state!=="running"||document.hidden)return;
  const at=ctx.currentTime+delay;
  const gain=ctx.createGain();
  const source=grain?ctx.createBufferSource():ctx.createOscillator();
  let freq;
  if(grain){
    source.buffer=noise;
    const filter=ctx.createBiquadFilter();
    filter.type="bandpass";
    filter.Q.value=2.6;
    source.connect(filter).connect(gain);
    freq=filter.frequency;
  }else{
    source.connect(gain);
    freq=source.frequency;
  }
  freq.setValueAtTime(hz,at);
  freq.exponentialRampToValueAtTime(end,at+length);
  gain.gain.setValueAtTime(0,at);
  gain.gain.linearRampToValueAtTime(level,at+Math.min(length*.24,.04));
  gain.gain.exponentialRampToValueAtTime(.00001,at+length);
  gain.connect(master);
  source.start(at);
  source.stop(at+length+.01);
}

function volume(){
  const playing=[...document.querySelectorAll("video")].some(v=>!v.paused&&!v.muted);
  const quiet=!on||document.hidden;
  fade(master,quiet?0:playing?.035:.34,.09);
  clearTimeout(sleepTimer);
  if(quiet){
    sleepTimer=setTimeout(()=>{
      if(!on||document.hidden)ctx.suspend().catch(()=>{});
    },590);
  }else if(ctx.state==="suspended"){
    ctx.resume().catch(()=>{});
  }
}
export function isAudible(){return on;}
export async function toggleSound(){
  if(!ctx){
    ctx=new AudioContext();
    master=ctx.createGain();
    master.gain.value=0;
    master.connect(ctx.destination);
    noise=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);
    const data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    for(const type of ["visibilitychange","play","pause","volumechange","ended"])document.addEventListener(type,volume,true);
    startRoom();
  }
  if(ctx.state!=="running")await ctx.resume();
  on=!on;
  if(on&&bed.scene!==active)startRoom();
  volume();
  if(on)note(440,660,.55,.14);
  return on;
}
export function enterScene(id){
  if(active===id)return;
  active=id;
  if(!ctx||!on)return;
  startRoom();
  volume();
  note(640,160,1.1,.25,0,true);
  note(165,82.4,.94,.10);
}
export function hoverCue(event){
  if(!on||event.pointerType==="touch")return;
  const el=event.target.closest("button,a,summary");
  if(!el||(event.relatedTarget instanceof Node&&el.contains(event.relatedTarget))||ctx.currentTime-lastHover<.16)return;
  lastHover=ctx.currentTime;
  const f=el.classList.contains("pg-gate")?440:660;
  note(f,f*1.03,.19,.038);
  note(f*2,f*2.06,.14,.008);
}
export function motorCue(close){
  note(close?320:125,close?115:345,.36,.06);
  note(1080,450,.46,.24,0,true);
}
export function clampCue(){
  note(1570,420,.115,.46,0,true);
  note(172,68,.16,.17,.018);
  note(3400,1100,.09,.18,.057,true);
}
