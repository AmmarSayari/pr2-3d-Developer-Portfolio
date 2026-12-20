// Blue Hour
const turn = Math.PI * 2;
const rooms = ['hero', 'education', 'experience', 'projects', 'contact'];
const d = 146.8324;
const audioRate = 12000;

// These buffers carry slow gain contours, never audio. A 25-second phrase
// takes just 4000 values. Web Audio interpolates them on its own clock.
function contour(ctx, duration, shape) {
  const buffer = ctx.createBuffer(1, Math.round(duration * 160), 8000);
  const values = buffer.getChannelData(0);
  for (let i = 0; i < values.length; i++) values[i] = shape(i / 160);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = .02;
  source.loop = true;
  return source;
}

function stage(ctx, output, value) {
  const node = ctx.createGain();
  node.gain.value = value;
  node.connect(output);
  return node;
}

function place(ctx, output, angle) {
  if (!ctx.createStereoPanner) return output;
  const pan = ctx.createStereoPanner();
  pan.pan.value = angle;
  pan.connect(output);
  return pan;
}

function atmosphere(ctx, master) {
  const sources = [];
  const near = stage(ctx, master, 1);
  const far = stage(ctx, master, 1);
  function string(output, pitch, gain, envelope) {
    const oscillator = ctx.createOscillator();
    oscillator.frequency.value = pitch;
    const level = stage(ctx, output, 0);
    oscillator.connect(level);
    envelope.connect(stage(ctx, level.gain, gain));
    sources.push(oscillator);
  }

  // Low, almost stationary sympathetic resonances. Each breath has its
  // own period and phase. Keep the lowest two near the stereo centre.
  for (const [ratio, volume, side, period, phase] of [
    [.5, .016, -.09, 31.3, .7],
    [.75, .015, .12, 43.7, 2.3],
    [1.001, .015, -.32, 26.9, 4.6],
    [1.501, .010, .46, 54.1, 1.9]
  ]) {
    const breath = contour(ctx, period, t =>
      .94 + .14 * Math.sin(turn * t / period + phase) +
      .055 * Math.sin(2 * turn * t / period - phase));
    sources.push(breath);
    string(place(ctx, far, side), d * ratio, volume, breath);
  }

  // Two fingers touch the nodes of different strings together. A short
  // inharmonic partial dies away first. Lifting a finger briefly uncovers
  // the quieter open string underneath, then damps both.
  const pairs = [
    {period: 29.8, notes: [2, 3.003], side: -.39, events: [[.18,.92,3.7],[12.3,.7,2.8],[22.8,.54,3.4]]},
    {period: 37.4, notes: [1.502, 2.246], side: .31, events: [[5.1,.77,4.6],[18.3,.63,3.5],[29.7,.72,4.1]]},
    {period: 47.1, notes: [2.5, 4.005], side: .04, events: [[9.6,.54,2.9],[26.2,.62,3.4],[40.8,.49,3.1]]}
  ];
  for (const {period, notes, side, events} of pairs) {
    const envelope = kind => {
      const control = contour(ctx, period, t => {
        for (const [onset, level, length] of events) {
          const age = t - onset;
          if (age < 0 || age >= length) continue;
          const left = length - age;
          const damp = Math.sin(Math.min(1, left / .48) * Math.PI / 2) ** 2;
          if (kind === 'lift') return level * Math.exp(-(((left - .29) / .105) ** 2)) * damp;
          const attack = kind === 'touch' ? .032 : .071;
          const decay = kind === 'touch' ? .29 : length * .39;
          return level * (1 - Math.exp(-age / attack)) ** 2 * Math.exp(-age / decay) * damp;
        }
        return 0;
      });
      sources.push(control);
      return control;
    };
    const body = envelope('body'), touch = envelope('touch'), lift = envelope('lift');
    notes.forEach((ratio, i) => {
      const output = place(ctx, near, side + (i ? .23 : -.23));
      const hz = d * ratio;
      const strength = i ? .018 : .023;
      string(output, hz, strength, body);
      string(output, hz * 2.004, strength * .33, touch);
      string(output, hz * 3.013, strength * .12, touch);
      string(output, hz / 2, strength * .21, lift);
    });
  }
  const start = ctx.currentTime;
  sources.forEach(source => source.start(start));
  return {near, far};
}

function point(buffer, hz, id) {
  const pitches = [1.5, 2, 2.25, 2.5, 3, 4];
  const ratio = pitches.reduce((a,b) => Math.abs(hz - b*d) < Math.abs(hz - a*d) ? b : a);
  const pitch = d * ratio * (ratio < 2 ? 3 : 2);
  const samples = buffer.getChannelData(0);
  const strength = id === 'ui' ? .013 : .018;
  for (let i = 0; i < samples.length; i++) {
    const t = i / audioRate, p = turn * pitch * t;
    const rise = 1 - Math.exp(-t / .018);
    const release = Math.min(1, (samples.length - 1 - i) / (audioRate * .085));
    samples[i] = strength * rise * rise * Math.exp(-t / .083) * release *
      (Math.sin(p) + .28 * Math.sin(.5 * p) + .12 * Math.sin(2.004 * p));
  }
}

// The same open fifth and upper partials spread apart, then fold back to
// the centre. The ends are flat at zero; nothing is scheduled on arrival.
function widen(buffer, reverse) {
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
  for (let i = 0; i < left.length; i++) {
    const u = i / (left.length - 1);
    const arc = Math.sin(Math.PI * u) ** 2;
    const opening = arc * (reverse ? 1.3 - .6 * u : .7 + .6 * u);
    const p = turn * d * i / audioRate;
    const low = .031 * Math.sin(1.5 * p + .4) + .022 * Math.sin(2 * p);
    const a = p * 2.25, b = p * 3.003;
    const spread = opening * 1.26;
    left[i] = 1.13 * arc * (low + .022 * Math.sin(a + spread) + .014 * Math.sin(b - spread));
    right[i] = 1.13 * arc * (low + .022 * Math.sin(a - spread) + .014 * Math.sin(b + spread));
  }
}

export function createScore(ctx) {
  const master = stage(ctx, ctx.destination, 0);
  const {near, far} = atmosphere(ctx, master);
  let active = false, signals = null;
  const curves = new Map();
  function ease(param, end, duration) {
    const now = ctx.currentTime;
    const prior = curves.get(param);
    let value = param.value;
    if (prior) {
      const progress = Math.min(1, (now - prior.time) / prior.duration);
      value = prior.value + progress * (prior.end - prior.value);
    }
    if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(now);
    else param.cancelScheduledValues(now);
    param.setValueAtTime(value, now);
    param.linearRampToValueAtTime(end, now + duration);
    curves.set(param, {time: now, value, end, duration});
  }

  function sound(buffer) {
    if (!signals) signals = stage(ctx, master, 1);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(signals);
    source.start(ctx.currentTime);
  }

  return {
    fade(on) {
      if (Boolean(on) === active) return;
      active = Boolean(on);
      ease(master.gain, active ? 1 : 0, active ? .17 : .034);
      if (!active && signals) {
        const now = ctx.currentTime;
        signals.gain.setValueAtTime(1, now);
        signals.gain.linearRampToValueAtTime(0, now + .034);
        signals = null;
      }
    },
    chime(hz, id) {
      if (!active) return;
      const buffer = ctx.createBuffer(1, Math.round(audioRate * .29), audioRate);
      point(buffer, hz, id);
      sound(buffer);
    },
    flight(seconds, hz, to, from) {
      if (!active) return;
      const buffer = ctx.createBuffer(2, Math.round(seconds * audioRate), audioRate);
      widen(buffer, rooms.indexOf(to) < rooms.indexOf(from));
      sound(buffer);
    },
    destination(id) {
      const distance = Math.max(0, rooms.indexOf(id)) / 4;
      ease(near.gain, 1.04 - .13 * distance, 3.6);
      ease(far.gain, .98 + .055 * distance, 3.6);
    }
  };
}
