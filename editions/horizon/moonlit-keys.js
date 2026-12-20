// Moonlit Keys
// Two circular performances. The right hand slips across the bar lines,
// meeting the same left-hand voicing again after 64 * 47 seconds.
// The highest tine is just under 2 kHz.
const rate = 9600;
const tau = Math.PI * 2;

function pianoRoll(ctx, seconds) {
  const buffer = ctx.createBuffer(2, seconds * rate, rate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);

  function key(at, midi, level, length, pan) {
    const hz = 440 * 2 ** ((midi - 69) / 12);
    const w = tau * hz / rate;
    const count = Math.round(length * rate);
    const attack = rate * (.036 - .014 * Math.min(1, level / .04));
    const release = Math.min(count * .34, rate * 1.55);
    const l = 1.04 * level * Math.sqrt(1 - pan);
    const r = 1.04 * level * Math.sqrt(1 + pan);

    // Rounded body plus the displaced pickup's asymmetric overtones.
    // A slightly wandering partner to the fundamental gives the broad,
    // slow beating of a stereo electric piano through a soft chorus.
    const second = w * 2.001;
    const third = w * 3.006;
    const twin = w + tau * (.21 + .004 * (midi - 45)) / rate;
    const c1 = 2 * Math.cos(w), c2 = 2 * Math.cos(second);
    const c3 = 2 * Math.cos(third), c4 = 2 * Math.cos(twin);
    let a = 0, a0 = -Math.sin(w);
    let b = .18, b0 = .18 * Math.cos(second);
    let c = 0, c0 = -.13 * Math.sin(third);
    let d = 0, d0 = -Math.sin(twin);
    const bodyLoss = Math.exp(-1 / (rate * (midi < 55 ? 8.8 : 6.2)));
    const tineLoss = Math.exp(-1 / (rate * .72));
    let body = 1, tine = 1;
    let j = Math.round(at * rate) % left.length;
    for (let i = 0; i < count; i++) {
      const edge = Math.min(1, i / attack, (count - i) / release);
      const envelope = edge * edge * (3 - 2 * edge) * body;
      const tone = .93 * a + b * (.28 + .72 * tine) + c * tine;
      left[j] += l * envelope * (tone + .145 * d);
      right[j] += r * envelope * (tone + .066 * d);
      const na = c1 * a - a0, nb = c2 * b - b0;
      const nc = c3 * c - c0, nd = c4 * d - d0;
      a0 = a; a = na;
      b0 = b; b = nb;
      c0 = c; c = nc;
      d0 = d; d = nd;
      body *= bodyLoss;
      tine *= tineLoss;
      // A held key rings across the join instead of being retriggered.
      if (++j === left.length) j = 0;
    }
  }
  return { buffer, key };
}

export function createAmbience(ctx, output) {
  const chords = pianoRoll(ctx, 64);
  const replies = pianoRoll(ctx, 47);

  // Bass, shell, two inner voices, then a delayed colour tone.
  // Let the pedal lift a little earlier at the two dominant resolutions.
  const changes = [
    // time   keys                   touch  delay
    [0,      [50, 57, 61, 66, 64], 1.00, 1.26], // Dmaj9
    [8.35,   [47, 54, 57, 62, 64],  .91, 2.87], // Bm11
    [15.65,  [43, 50, 59, 66, 69],  .96, 1.78], // Gmaj9
    [24.3,   [45, 52, 59, 61, 66],  .89, 3.04], // A6/9
    [31.85,  [42, 49, 57, 64, 61],  .94, 2.16], // F#m7
    [39.6,   [47, 54, 62, 69, 61],  .97, 1.52], // Bm9
    [48.45,  [52, 55, 59, 62, 66],  .88, 3.23], // Em9
    [56.2,   [45, 52, 55, 62, 66],  .92, 1.98]  // A13sus
  ];
  for (let i = 0; i < changes.length; i++) {
    const [at, notes, touch, delay] = changes[i];
    const bar = (changes[i + 1]?.[0] ?? 64) - at;
    const hold = bar + (i % 4 === 3 ? .44 : 1.12);
    const roll = i % 2 ? .12 : .055;
    chords.key(at, notes[0], .037 * touch, hold, -.09);
    chords.key(at + roll, notes[1], .024 * touch, hold + .15, .19);
    chords.key(at + .19, notes[2], .021 * touch, hold - .22, -.26);
    chords.key(at + .27 + roll, notes[3], .016 * touch, bar, .24);
    chords.key(at + delay, notes[4], .015 * touch, bar - delay + .8, -.13);
  }

  // Quiet inner-voice movements in the space between changes.
  chords.key(5.22, 57, .016, 4.65, .16);
  chords.key(12.83, 54, .015, 4.1, -.18);
  chords.key(20.75, 50, .017, 5.1, .10);
  chords.key(28.94, 57, .016, 4.24, -.23);
  chords.key(36.56, 52, .016, 4.6, .15);
  chords.key(44.79, 57, .017, 4.1, .21);
  chords.key(53.25, 59, .014, 4.9, -.19);
  chords.key(61.04, 61, .014, 4.55, .22);

  // Spare answers drawn from a common pentatonic pool.
  for (const note of [
    [3.8, 69, .013, 3.25, .31], [4.56, 66, .011, 4.7, .17],
    [11.2, 64, .012, 4.2, -.32],
    [17.92, 66, .013, 3.8, .12], [19.11, 69, .012, 3.5, .25],
    [19.85, 71, .009, 4.1, .36],
    [28.7, 76, .008, 3.25, -.2], [30.04, 71, .011, 4.4, -.33],
    [36.32, 69, .012, 4.85, .35],
    [43.72, 66, .012, 3.45, -.16], [45.53, 64, .011, 4.65, -.28]
  ]) replies.key(...note);

  const start = ctx.currentTime;
  for (const { buffer } of [chords, replies]) {
    const player = ctx.createBufferSource();
    player.buffer = buffer;
    player.loop = true;
    player.connect(output);
    player.start(start);
  }
}
