// Planetarium — sustained desks share notes while the bass moves beneath them.
// Voicings are in thousandths of full scale. The last column counts seconds.
const notes = [38, 43, 45, 47, 50, 52, 54, 57, 59];
const changes = [
  [21, 0,  8, 0, 14, 5, 13,10, 0, 11],
  [ 0, 0,  0,21, 15, 0, 13,11, 0, 14],
  [ 0,19,  0,10, 13, 0, 10,10, 8, 12],
  [ 0, 0, 21, 0, 14,13,  6, 9, 7, 10],
  [20, 0, 10, 0, 11, 0, 14, 0,12, 14],
  [ 0, 0,  0,19, 13, 9, 12,10, 0,  9],
  [ 0,20,  0,13, 14,10,  0, 8, 7, 13],
  [ 0, 0, 19, 0, 11,14,  8,11, 0, 12]
];

// Anchor desk, harp colour, then the landing intervals in semitones.
const worlds = {
  hero:       [4, 1,   [0, 7, 12]],
  education:  [0, .79, [-12, 0, 7]],
  experience: [6, .94, [0, 12, 19]],
  projects:   [7, .88, [7, 2, 0]],
  contact:    [5, 1.1, [12, 14, 7]]
};
const profile = id => worlds[id] || worlds.hero;
const tau = 2*Math.PI;

export function createScore(ctx) {
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  // Transparent through normal programme levels, with headroom for rapid input.
  const sum = ctx.createWaveShaper();
  sum.curve = Float32Array.from({length:2049}, (_, i) => {
    const x = i/1024-1;
    return Math.abs(x) <= .29 ? x : Math.sign(x)*(.29+.12*Math.tanh((Math.abs(x)-.29)/.12));
  });
  sum.connect(master);

  function timbre(partials) {
    return ctx.createPeriodicWave(new Float32Array(partials.length+1),
      new Float32Array([0,...partials]), {disableNormalization:true});
  }
  const silk = timbre([1,.28,.17,.07,.044,.019,.011]);
  const horn = timbre([1,.43,.16,.069,.025]);
  const harp = timbre([1,.32,.21,.055,.02]);
  function voice(hz, wave, pan) {
    const osc = ctx.createOscillator();
    osc.setPeriodicWave(wave);
    osc.frequency.value = hz;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    const space = ctx.createStereoPanner();
    space.pan.value = pan;
    osc.connect(gain).connect(space).connect(sum);
    return {osc,gain:gain.gain};
  }

  // Twelve control channels, just 16 samples per second. The browser
  // interpolates the curves; all audible oscillators run at device rate.
  const length = changes.reduce((n,row)=>n+row[9]*16,0);
  const curves = ctx.createBuffer(12,length,8000);
  const control = ctx.createBufferSource();
  control.buffer = curves;
  control.playbackRate.value = .002;
  control.loop = true;
  const split = ctx.createChannelSplitter(12);
  control.connect(split);
  const starts = [control];
  const desks = [];
  const pans = [-.08,.1,.17,-.2,-.46,.31,.52,-.29,.44];
  const tuning = [-2,1.5,-2.6,2.4,2.1,-1.8,-2.8,2.5,-1.4];
  for (let i=0;i<notes.length;i++) {
    const curve = curves.getChannelData(i);
    let k = 0;
    changes.forEach((row,j)=>{
      const next = changes[(j+1)%changes.length];
      const count = row[9]*16;
      for (let n=0;n<count;n++,k++) {
        const blend = .5-.5*Math.cos(Math.PI*n/count);
        const bow = 1+.085*Math.sin(tau*(k*(8+i)/length+i*.38));
        curve[k] = .00142*bow*Math.sqrt(row[i]**2*(1-blend)+next[i]**2*blend);
      }
    });
    const {osc,gain} = voice(440*2**((notes[i]-69)/12),i<4?horn:silk,pans[i]);
    osc.detune.value = tuning[i];
    const weight = ctx.createGain();
    split.connect(weight,i);
    weight.connect(gain);
    desks.push(weight.gain);
    starts.push(osc);
  }
  // Unrelated bow speeds keep the chord cycle from repeating exactly.
  for (let i=0;i<3;i++) {
    const vibrato = ctx.createOscillator();
    vibrato.frequency.value = [.117,.083,.061][i];
    const depth = ctx.createGain();
    depth.gain.value = 1.9;
    vibrato.connect(depth);
    for (let j=i;j<notes.length;j+=3) depth.connect(starts[j+1].detune);
    starts.push(vibrato);
  }
  // Three distant harp strings answer each other at irregular intervals.
  const figures = [[1.3,0],[2.15,1],[3.6,2],[21,2],[22.4,1],[38,0],
    [39.2,2],[57,1],[57.8,0],[59.4,1],[77,2],[78,0],[79.6,1]];
  for (let i=0;i<3;i++) {
    const curve = curves.getChannelData(9+i);
    for (const [time,string] of figures) {
      if (string!==i) continue;
      for (let j=1;j<37;j++) curve[Math.round(time*16)+j] += .008*Math.exp(-j/6)*(1-j/37);
    }
    const {osc,gain} = voice([293.66,440,493.88][i],harp,[-.53,.4,.12][i]);
    split.connect(gain,9+i);
    starts.push(osc);
  }
  const epoch = ctx.currentTime;
  starts.forEach(s=>s.start(epoch));

  let audible=false, start=epoch, end=epoch, initial=0, flyingUntil=0;
  const active = new Map();
  function prune(now) {
    for (const [s,until] of active) if (until<=now) active.delete(s);
  }
  function play(hz,wave,pan,at,duration,shape,glide=1) {
    const {osc,gain} = voice(hz,wave,pan);
    gain.setValueAtTime(0,at);
    for (const [position,value] of shape) gain.linearRampToValueAtTime(value,at+duration*position);
    gain.linearRampToValueAtTime(0,at+duration);
    if (glide!==1) {
      osc.frequency.setValueAtTime(hz*glide,at);
      osc.frequency.exponentialRampToValueAtTime(hz,at+duration*.64);
    }
    osc.start(at);
    osc.stop(at+duration);
    active.set(osc,at+duration);
  }
  function pick(hz,pan,at,duration,amp) {
    play(hz,harp,pan,at,duration,[[.014,amp],[.08,amp*.68],[.28,amp*.25],[.62,amp*.049]],1.003);
  }
  return {
    fade(on) {
      if (audible===on) return;
      const now=ctx.currentTime;
      // Preserve a pending release if the user unmutes immediately.
      const at=Math.max(now,audible?start:end);
      initial+=(Number(audible)-initial)*(at>=end?1:(at-start)/(end-start));
      audible=on;
      start=at;
      end=at+(on ? .11 : .026);
      master.gain.cancelScheduledValues(at);
      master.gain.linearRampToValueAtTime(initial,at);
      master.gain.linearRampToValueAtTime(Number(on),end);
      if (!on) {
        prune(now);
        for (const [s,until] of active) s.stop(Math.min(until,end));
        active.clear();
        flyingUntil=0;
      }
    },
    destination(id) {
      const anchor=profile(id)[0];
      const now=ctx.currentTime;
      desks.forEach((param,i)=>{
        param.cancelScheduledValues(now);
        param.setTargetAtTime(i===anchor?1.105:.985,now,1.65);
      });
    },
    chime(hz,id) {
      if (!audible) return;
      const now=ctx.currentTime;
      prune(now);
      const [desk,colour]=profile(id);
      pick(hz,pans[desk],now,.38,.051*colour);
      pick(hz/2,-pans[desk],now+.009,.31,.022);
    },
    flight(seconds,hz,to,from) {
      const now=ctx.currentTime;
      if (!audible||seconds<=0||now<flyingUntil) return;
      prune(now);
      flyingUntil=now+seconds;
      const [desk,colour,intervals]=profile(to);
      const side=pans[desk]>pans[profile(from)[0]]?1:-1;
      const root=hz/4;
      // A low horn opens into a fifth as the two upper desks converge.
      for (const [ratio,amp,pan,bend,wave] of [
        [1,.093,0,.91,horn],[1.5,.060,.32,.84,silk],
        [2.004,.045,-.41,.89,silk],[3,.026,.55,.94,horn]
      ]) {
        play(root*ratio,wave,pan*side,now,seconds,
          [[.14,amp*.17],[.32,amp*.72],[.48,amp],[.57,amp*.94],
            [.69,amp*.59],[.82,amp*.18],[.94,amp*.03]],bend);
      }
      const spacing=to==='experience' ? .067 : to==='contact' ? .042 : .056;
      intervals.forEach((step,i)=>{
        const offset=.679+spacing*i;
        pick(hz*.5*2**(step/12),side*(i-1)*.38,now+seconds*offset,
          seconds*(.99-offset),(.045-.008*i)*colour);
      });
    }
  };
}
