// Everything shares one gain stage, so muting also fades a flight in progress.
export function createScore(ctx, ambience) {
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  function voice(source, volume) {
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(gain).connect(master);
    return gain.gain;
  }
  function oscillator(hz) {
    const wave = ctx.createOscillator();
    wave.frequency.value = hz;
    return wave;
  }
  function air(hz, volume) {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = hz;
    filter.Q.value = 1.3;
    source.connect(filter);
    return { source, frequency: filter.frequency, gain: voice(filter, volume) };
  }
  function drift(parameter, rate, depth) {
    const wave = oscillator(rate);
    const amount = ctx.createGain();
    amount.gain.value = depth;
    wave.connect(amount).connect(parameter);
    wave.start();
  }

  if (ambience) {
    ambience(ctx, master);
  } else {
    // An open fifth with very slow, independent swells and a layer of filtered air.
    for (const [hz, volume, rate] of [[73.42, .037, .065], [110, .021, .087], [146.83, .013, .042], [220.2, .006, .093]]) {
      const wave = oscillator(hz);
      drift(voice(wave, volume), rate, volume * .6);
      wave.start();
    }
    const bed = air(390, .043);
    drift(bed.frequency, .052, 170);
    bed.source.start();
  }

  function note(hz, volume, duration, offset = 0) {
    const start = ctx.currentTime + offset;
    const wave = oscillator(hz);
    const gain = voice(wave, 0);
    gain.setValueAtTime(0, start);
    gain.linearRampToValueAtTime(volume, start + .017);
    gain.exponentialRampToValueAtTime(.00001, start + duration);
    wave.start(start);
    wave.stop(start + duration);
  }
  return {
    fade(audible) {
      master.gain.setTargetAtTime(audible ? 1 : 0, ctx.currentTime, audible ? .16 : .012);
    },
    chime(hz) {
      note(hz, .032, .42);
      note(hz * 2.005, .008, .23, .012);
    },
    flight(seconds, hz) {
      const now = ctx.currentTime;
      const peak = now + seconds * .47;
      const end = now + seconds;
      const sweep = air(160, 0);
      sweep.frequency.exponentialRampToValueAtTime(1080, peak);
      sweep.frequency.exponentialRampToValueAtTime(190, end);
      sweep.gain.linearRampToValueAtTime(.17, peak);
      sweep.gain.linearRampToValueAtTime(0, end);
      sweep.source.start();
      sweep.source.stop(end);
      const pull = oscillator(138);
      pull.frequency.exponentialRampToValueAtTime(49, end);
      const low = voice(pull, 0);
      low.linearRampToValueAtTime(.062, peak);
      low.linearRampToValueAtTime(0, end);
      pull.start();
      pull.stop(end);
      note(hz / 2, .04, .85, seconds * .68);
      note(hz, .017, .62, seconds * .76);
    },
  };
}
