// COMBO CITY • five arcade records, in sixteenths.
const SR = 12000;
const frame = seconds => Math.round(seconds * SR);
const tau = Math.PI * 2;
const pitch = midi => 440 * 2 ** ((midi - 69) / 12);
const wave = new Float32Array(8192);
for (let i = 0; i < wave.length; i++) wave[i] = Math.sin(i * tau / wave.length);
const sin = phase => wave[phase & 8191];

// Short, reusable multisamples. Phase modulation supplies the rubber slap,
// electric piano tines and chopped vocal sounds. Long notes use two reeds.
//                            seconds, attack, fall, mod ratio, depth, octave, bend
const patches = {
  slap:    [.46,.003,.17, 2, 2050,.39,.073],
  brass:   [.53,.011,.28, 1, 1380,.34,-.048],
  wah:     [.28,.005,.12, 3, 1510,.24,.012],
  rhodes:  [1.38,.016,.55, 3.01, 640,.11,.001],
  upright: [.82,.006,.33, 2, 440,.52,.026],
  reed:    [.86,.045,.62, 1, 530,.21,-.037],
  organ:   [.39,.004,.16, 2, 780,.67,.002],
  hollow:  [.63,.014,.43, 1.5, 1500,.16,-.08],
  chop:    [.34,.008,.18, 2.5, 960,.46,.097],
  reese:   [.78,.013,.72, 1, 1190,.38,-.02],
  stab:    [.29,.003,.136, 2, 1730,.18,-.014],
  laser:   [.41,.009,.25, 1.5, 1040,.24,.05],
  sub:     [1.46,.028,.94, 2, 200,.27,.042],
  tide:    [1.72,.123,1.22, 1, 210,.13,-.006],
  kalimba: [.93,.005,.32, 3.97, 720,.18,.008]
};

function sampler() {
  const cache = new Map();
  return (name, key) => {
    const id = name + key;
    if (cache.has(id)) return cache.get(id);
    const [seconds, rise, fall, ratio, depth, octave, bend] = patches[name];
    const audio = new Float32Array(frame(seconds));
    const inc = pitch(key) * 8192 / SR;
    const attack = Math.exp(-1 / (rise * SR)), release = Math.exp(-1 / (fall * SR));
    const filter = Math.exp(-1 / (SR * (name === 'reese' ? .7 : .083)));
    const split = name === 'reese' ? .035 : name === 'tide' ? .005 : 0;
    let p = 0, a = 1, e = 1, m = 1, scoop = bend;
    for (let i = 0; i < audio.length; i++) {
      const offset = depth * m * sin(p * ratio);
      let v = sin(p + offset) + octave * sin(p * 2 + offset);
      if (split) v = .7 * v + .51 * sin(p * (1 + split) - offset);
      audio[i] = v * (1 - a) * e;
      p += inc * (1 + scoop);
      a *= attack; e *= release; m *= filter; scoop *= .996;
    }
    cache.set(id, audio);
    return audio;
  };
}

function drumRack() {
  const kit = {};
  let seed = 455;
  // A physical pitch drop and filtered noise are mixed differently for
  // every drum. The clap has three distinct hand transients.
  for (const [name, key, drop, decay, body, grit, pole] of [
    ['boot',55,136,.103,1,.13,.52], ['felt',68,69,.14,1,.11,.21],
    ['snap',189,46,.062,.48,1.37,.67], ['rim',438,88,.026,.77,.64,.43],
    ['clap',237,52,.075,.16,1.31,.49], ['stick',280,38,.045,.42,.78,.49],
    ['hat',0,0,.028,0,.74,.95], ['open',0,0,.119,0,.7,.78],
    ['tom',103,140,.117,.95,.17,.42], ['wash',0,0,.259,0,.77,.26]
  ]) {
    const data = kit[name] = new Float32Array(frame(decay * 5));
    let p = 0, fast = 0, slow = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / SR;
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
      fast += pole * (seed / 2147483648 - fast);
      slow += .18 * (fast - slow);
      const burst = name === 'clap' && t < .036 ? Math.exp(-125 * (t % .012)) * 1.65 : 1;
      p += 8192 / SR * (key + drop * Math.exp(-t * 61));
      data[i] = (body * sin(p) + grit * burst * (fast - slow)) *
        Math.min(1, i / 19) * Math.exp(-t / decay);
    }
  }
  return kit;
}

// Gate releases taper even for a one-cell chop. Looping records write
// spillover directly into the pickup at the head of the same buffer.
function put(out, audio, start, volume, duration = Infinity, loop = false) {
  let pos = frame(start);
  if (loop) pos %= out.length;
  const n = Math.min(audio.length, frame(duration), loop ? Infinity : out.length - pos);
  const edge = 1 / Math.min(n * .21, 620);
  for (let i = 0; i < n; i++) {
    out[pos] += audio[i] * volume * Math.min(1, (n - 1 - i) * edge);
    if (++pos === out.length) pos = 0;
  }
}

// Each arranger owns its drum placements, chord voicings and melodic form.
// Pattern tuples are [cell, MIDI note or chord, gate in cells, accent].
function home({b, hit, line}) {
  const root = [36,36,41,43,36,45,41,43][b];
  const chord = {36:[58,64,69],41:[57,63,67],43:[59,65,69],45:[60,64,67]}[root];
  hit('boot', .058, [0,6,8,b%2 ? 11 : 14]);
  hit('clap', .044, [4,12]);
  hit('hat', .016, [0,2,4,6,8,10,12,14]);
  hit('open', .012, [7,15]);
  line('slap', .049, [[0,root,1.8],[3,root+12,.72],[5,root+10,1.5],
    [7,root+7,.8],[8,root,2.45],[11,root+12,.86],[14,root+7,1.24]]);
  line('wah', .019, [[2,chord,.79],[6.5,chord,.72],[10,chord,1.53],[13,chord,.72]]);
  const calls = [
    [[0,72,1.36],[1.5,76,.98],[3,79,2.7],[7,77,.8],[8,76,1.5],[11,72,1.8]],
    [[2,67,1],[3,70,.8],[5,72,2.46],[10,67,1.5],[13,64,1]],
    [[0,69,2],[3,72,1.6],[6,75,1.2],[9,72,1],[11,69,2.8]],
    [[1,71,1],[3,74,2],[7,69,1.8],[10,67,2.45]]
  ];
  line('brass', .024, calls[b%4].map(([s,n,g]) => [s,b===5?n+5:b===7?n-5:n,g]));
}

function campus({b, hit, line}) {
  const [bass, chord] = [
    [38,[53,60,64,69]],[43,[53,59,64,69]],[36,[52,59,62,67]],[33,[55,60,64,71]],
    [41,[52,57,60,67]],[40,[50,55,59,66]],[38,[53,60,64,69]],[43,[53,59,62,69]]
  ][b];
  hit('felt',.053,b%2 ? [0,5,10] : [0,7,9.5]);
  hit('stick',.035,[4.13,12.12]);
  hit('hat',.009,[0,3,4,6,8,11,12,14]);
  hit('rim',.012,[11]);
  line('upright',.042,[[0,bass,4.2],[6,bass+7,2.56],[10,bass+12,2],[14,bass+5,1.8]]);
  line('rhodes',.019,[[0,chord,5.6],[7,chord,1.4,.66],[10,chord,4.2,.85]]);
  const phrase = [
    [[1,69,2.6],[5,67,1.5],[7,64,3.3],[13,60,1.9]],
    [[3,62,2.3],[6,65,1.5],[9,64,3.8]],
    [[0,67,2.4],[3,71,1.7],[6,69,3.1],[11,64,2.9]],
    [[5,60,2.2],[9,59,1.4],[11,55,3.5]]
  ];
  line('reed',.022,phrase[(b+(b>=4?2:0))%4]);
}

function city({b, hit, line, second}) {
  const bass = [35,35,31,33,35,38,40,33][b];
  const keys = {35:[54,57,62],31:[54,59,62],33:[52,59,61],38:[54,61,64],40:[55,59,62]}[bass];
  hit('boot',.064,second ? [0,5,10,15] : b%2 ? [0,3,9,14] : [0,7,10]);
  hit('clap',.044,[4,12]); hit('rim',.021,[4.05,12.05]);
  hit('open',.018,[2,6,10,14]); hit('hat',.016,[1,5,7,9,13,15]);
  line('hollow',.046,[[0,bass,2.2],[3,bass+12,1.7],[6,bass,1.66],
    [9,bass+7,2.1],[12.9,bass,1.6],[15,bass+10,.8]]);
  if (second) {
    line('organ',.021,[[2,keys,1.4],[7,keys,2.1],[10,keys,.92]]);
    const [lo,mid,hi] = keys;
    line('chop',.024,[[3,hi+12,1.6],[6,mid+12,1.8],[11,lo+12,1],[14,mid+12,1.4]]);
    return;
  }
  line('organ',.021,[[1,keys,1.4],[5,keys,.78],[7,keys,1.6],[11,keys,.9],[14,keys,1.25]]);
  const cut = b%2 ? [[2,69,1],[3,66,1.5],[8,62,1.3],[11,64,.8],[13,66,1.65]]
    : [[0,71,.86],[1,71,1.5],[6,69,1],[8,66,2],[13,62,1.5]];
  line('chop',.025,cut.map(([s,n,g])=>[s,n+(b>=4?5:0),g]));
}

function workshop({b, hit, line, second}) {
  const root = [40,40,36,38,40,43,36,35][b];
  if (second && b<4) {
    // Let the break fall away under the bass, then cut the snare back in.
    hit('boot',.063,[0,10]);
    hit('snap',.046,[8]);
    hit('hat',.017,[2,6,11,14]);
    if (b===3) hit('snap',.033,[12,13,14,15,15.5]);
    line('reese',.046,[[0,root,8],[10,root+7,4.8]]);
    line('laser',.029,[[0,root+24,3.5],[5,root+31,3],[11,root+26,3.8]]);
    return;
  }
  hit('boot',.066,[[0,2,10],[0,7,10,15],[0,3,9],[0,6,10,14]][b%4]);
  hit('snap',.052,[4,12]); hit('stick',.024,[3,7,9,13,15]);
  hit('hat',.02,[0,2,4,6,8,10,12,14]); hit('open',.015,[2,11]);
  if (b%4===3) hit('snap',.029,[13.5,14.5,15.5]);
  line('reese',.044,[[0,root,5.8],[6,root+12,1.8],[8,root,3.68],[13,root+7,2.86]]);
  const chord = [root+12,root+19,root+26];
  line('stab',.019,[[0,chord,1.6],[3,chord,.74],[10,chord,1.3]]);
  const riff = b%2 ? [[0,67,2.6],[4,64,2],[7,62,3.75],[13,59,2.2]]
    : [[1,71,2.8],[6,74,1.5],[8,76,2.6],[11,71,2]];
  line('laser',.023,riff.map(([s,n,g])=>[s,second?n-12:n-(b>=4?5:0),g]));
}

function relay({b, hit, line, second}) {
  const [low, tide] = [
    [38,[53,57,60,64]],[34,[53,57,62,65]],[41,[57,60,64,67]],[36,[55,60,62,64]],
    [38,[53,60,64,69]],[33,[55,60,64,67]],[34,[53,57,60,62]],[36,[52,55,60,62]]
  ][b];
  hit('felt',.062,b%2 ? [0,11] : [0,6,14]);
  hit('clap',.036,[8]); hit('wash',.017,[8.1]); hit('hat',.012,[2,5,10,14]);
  line('sub',.039,[[0,low,9.8],[11,low+7,4.3]]);
  line('tide',.016,[[0,tide,15.94]]);
  if (second) {
    line('kalimba',.036,[[2,tide[1],5.8],[7,tide[3],4.5],[10.4,tide[3],3,.3],[13,tide[2],3]]);
    return;
  }
  const melody = [[74,69,65],[72,65,62],[69,72,76],[67,64,60],[65,69,72],[64,60,67],[62,65,69],[67,72,74]][b];
  line('kalimba',.038,[[0,melody[0],5],[3.4,melody[0],4,.28],[6,melody[1],4.8],
    [10.3,melody[2],5.5],[13.7,melody[2],3,.26]]);
}

const stages = {
  hero: [112, .03, home, 'brass', 72],
  education: [82, .22, campus, 'rhodes', 69],
  experience: [132, .15, city, 'organ', 71],
  projects: [170, .012, workshop, 'stab', 76],
  contact: [144, .055, relay, 'kalimba', 74]
};
const stageOf = id => Object.hasOwn(stages,id) ? stages[id] : stages.hero;

function record(ctx, stage, kit, sample) {
  const [tempo, swing, arrange] = stage;
  const bars = tempo >= 130 ? 16 : 8;
  const buffer = ctx.createBuffer(1, frame(bars * 240 / tempo), SR);
  const out = buffer.getChannelData(0), step = out.length / (bars * 16 * SR);
  for (let b = 0; b < bars; b++) {
    const when = n => (b * 16 + n + (Math.floor(n)%2 ? swing : 0)) * step;
    function hit(name, level, cells) {
      for (const n of cells) put(out, kit[name], when(n), level, Infinity, true);
    }
    function line(name, level, cells) {
      for (const [n, notes, gate, accent=1] of cells) {
        for (const key of Array.isArray(notes) ? notes : [notes]) {
          put(out, sample(name,key), when(n), level * accent, gate * step, true);
        }
      }
    }
    arrange({b:b%8, second:b>=8, hit, line});
  }
  for (let i = 0; i < out.length; i++) {
    const x = out[i];
    out[i] = x / Math.sqrt(1 + 48 * x * x);
  }
  return buffer;
}

// Scratch a short voiced sample back and forth by moving its read head.
// Crossfader cuts break the scratch into three syllables as the shuttle passes.
function combo(ctx, seconds, to, from, kit, sample) {
  const buf = ctx.createBuffer(2, frame(seconds), SR);
  const left = buf.getChannelData(0), right = buf.getChannelData(1);
  const time = t => t * seconds / 1.25;
  const [, , , source, key] = stageOf(from);
  const [, , , voice, landing] = stageOf(to);
  const accent = (at, sound, amp, gate) => put(left, sound, time(at), amp, time(gate));
  // Close the teeth in alternating pairs, subdividing into the lock.
  accent(0, kit.boot, .112, .255);
  for (const [t, note, level] of [[0,0,.064],[.126,7,.058],[.25,12,.061],
    [.337,7,.054],[.399,4,.048],[.46,0,.047]]) {
    accent(t, sample(source,key - 12 + note),level,.105);
    accent(t,t===0?kit.tom:kit.snap,level,.091);
  }
  accent(.525,kit.rim,.085,.078);
  accent(.529,kit.clap,.063,.115);
  accent(.525,kit.boot,.083,.18);
  // Each reveal borrows the target's syncopation and its signature patch.
  const drops = {
    hero: [[.744,-12],[.832,-8],[.989,-5],[1.095,0]],
    education: [[.738,-12],[.765,-5],[.797,-1],[1.041,-8]],
    experience: [[.754,-5],[.832,-5],[.976,-12],[1.154,0]],
    projects: [[.725,0],[.808,-5],[.895,-12],[1.025,-12],[1.112,-5]],
    contact: [[.756,0],[.934,-5],[1.083,-12]]
  };
  const row = Object.hasOwn(drops,to) ? drops[to] : drops.hero;
  row.forEach(([t,n],i) => {
    accent(t,sample(voice,landing+n),to==='education' ? .047 : .069,to==='education' ? .31 : .158);
    if (!i || i===row.length-1) {
      accent(t,kit.boot,.09,.205);
      accent(t,sample('slap',landing-36),.074,.18);
    } else accent(t,kit.stick,.046,.083);
  });
  right.set(left);
  const cut = sample('chop',56);
  for (let i = 0; i < left.length; i++) {
    const t = i * 1.25 / left.length;
    if (t > .275 && t < .975) {
      const u = (t - .275) / .7;
      const phase = u * 3;
      const cursor = 770 - 610 * Math.cos(tau * phase);
      const j = cursor | 0;
      const x = cut[j] + (cut[j+1] - cut[j]) * (cursor-j);
      const fader = Math.min(1,Math.abs(Math.sin(tau * phase)) * 2.7);
      const sound = x * fader * .092 * Math.sin(Math.PI * u);
      left[i] += sound * Math.cos(Math.PI * u / 2);
      right[i] += sound * Math.sin(Math.PI * u / 2);
    }
    for (const channel of [left,right]) {
      const x = channel[i];
      channel[i] = x / Math.sqrt(1 + 27 * x * x);
    }
  }
  return buf;
}

// Cell format: start, patch, pitch, length, velocity.
const gestures = {
  education: [[0,'rhodes',69,.106,.044],[.037,'rhodes',76,.085,.025]],
  experience: [[0,'rim',0,.041,.034],[.021,'hollow',55,.099,.048]],
  projects: [[0,'stab',71,.039,.036],[.048,'stab',76,.055,.04]],
  contact: [[0,'kalimba',74,.115,.039],[.041,'tide',65,.078,.05]],
  ui: [[0,'wah',62,.08,.038]],
  start: [[0,'boot',0,.23,.081],[0,'slap',36,.19,.061],[.05,'brass',60,.121,.046],
    [.148,'brass',67,.12,.047],[.244,'brass',72,.21,.046],[.244,'brass',64,.19,.032]],
  select: [[0,'stick',0,.051,.03],[.009,'organ',62,.097,.032]],
  gallery: [[0,'reese',43,.204,.042],[.035,'laser',62,.144,.037],[.129,'laser',71,.13,.032]],
  item: [[0,'wah',67,.061,.031],[.034,'hat',0,.046,.012]],
  back: [[0,'organ',64,.08,.032],[.061,'organ',55,.124,.04],[.079,'rim',0,.067,.019]]
};

export function createScore(ctx) {
  function bus(target, level) {
    const node = ctx.createGain();
    node.gain.value = level;
    node.connect(target);
    return node;
  }
  const master = bus(ctx.destination,0), music = bus(master,1);
  const sample = sampler(), kit = drumRack(), records = new Map();
  let current, enabled = false, fx, cursor, transit;
  const ramps = new WeakMap();
  function automate(node, points) {
    const param = node.gain, now = ctx.currentTime;
    let v = param.value;
    const old = ramps.get(node);
    if (old) {
      v = old[0][1];
      for (let i = 1; i < old.length; i++) {
        const [end,target] = old[i], t = old[i-1][0];
        v += (target-v) * Math.min(1,(now-t)/(end-t));
        if (end >= now) break;
      }
    }
    if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(now);
    else param.cancelScheduledValues(now);
    param.setValueAtTime(v,now);
    const timeline = [[now,v]];
    for (const [delta,level] of points) {
      param.linearRampToValueAtTime(level,now+delta);
      timeline.push([now+delta,level]);
    }
    ramps.set(node,timeline);
  }
  function play(buffer, target, loop=false, volume=1) {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = loop;
    const gain = bus(target,volume);
    src.connect(gain);
    src.start(ctx.currentTime);
    return {src,gain,end:loop ? Infinity : ctx.currentTime + buffer.duration};
  }
  function retire(handle, length) {
    if (!handle || handle.end <= ctx.currentTime) return;
    automate(handle.gain,[[length,0]]);
    handle.src.stop(ctx.currentTime + length + .002);
  }
  function destination(id) {
    const stage = stageOf(id);
    if (current?.stage === stage) return;
    if (!records.has(stage)) records.set(stage,record(ctx,stage,kit,sample));
    retire(current,.068);
    current = play(records.get(stage),music,true,0);
    current.stage = stage;
    automate(current.gain,[[.029,1]]);
  }
  function effectBus() {
    if (!fx) fx = bus(master,1);
    return fx;
  }
  function gesture(name) {
    if (!enabled) return;
    const cells = gestures[name];
    const length = Math.max(...cells.map(([at,,,seconds])=>at+seconds));
    const buffer = ctx.createBuffer(1,frame(length),SR);
    for (const [at,patch,note,seconds,level] of cells) {
      put(buffer.getChannelData(0),kit[patch] || sample(patch,note),at,level,seconds);
    }
    retire(cursor,.012);
    cursor = play(buffer,effectBus());
  }
  return {
    fade(on) {
      if (enabled === Boolean(on)) return;
      enabled = Boolean(on);
      if (enabled && !current) destination('hero');
      automate(master,[[enabled ? .052 : .023,Number(enabled)]]);
      if (!enabled) {
        if (fx) automate(fx,[[.023,0]]);
        fx = cursor = transit = null;
        automate(music,[[.023,1]]);
      }
    },
    destination,
    chime(hz,id) {
      gesture(id !== 'hero' && Object.hasOwn(stages,id) ? id : 'ui');
    },
    activate(action) {
      if (['start','select','gallery','item','back'].includes(action)) gesture(action);
    },
    flight(seconds,hz,to,from) {
      if (!enabled || !(seconds>0)) return;
      const fill = combo(ctx,seconds,to,from,kit,sample);
      retire(transit,.018);
      retire(cursor,.012);
      cursor = null;
      automate(music,[[seconds*.052,.28],[seconds*.42,.18],[seconds*.68,.27],
        [seconds*.86,.48],[seconds,1]]);
      transit = play(fill,effectBus());
    }
  };
}
