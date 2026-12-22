// Rain and kitchen noises made by the browser, and a real cat from audio/cat.m4a. It allows sound only after the first touch.
let ctx, rain, out, cat, muted = false, ducked = false;
const setRain = () => { if (rain) rain.gain.value = muted || ducked ? 0 : .05; };

const noises = new WeakMap(); // three seconds of white noise per context
function noise(ac) {
  if (!noises.has(ac)) {
    const buffer = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noises.set(ac, buffer);
  }
  return noises.get(ac);
}
// Everything goes through one limiter, so sounds on top of each other never crackle.
export function mixer(ac) {
  const limit = ac.createDynamicsCompressor();
  limit.threshold.value = -12; limit.ratio.value = 12;
  limit.connect(ac.destination);
  return limit;
}

// The recording loads while the curtain is still closed, so the first hello is on time.
const recording = typeof document === 'undefined' ? null : fetch('audio/cat.m4a').then(r => r.arrayBuffer()).catch(() => null);
let loaded = Promise.resolve();

export function startRain() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = mixer(ctx);
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
    source.buffer = noise(ctx); source.loop = true;
    filter.type = 'lowpass'; filter.frequency.value = 900;
    rain = ctx.createGain(); setRain();
    source.connect(filter).connect(rain).connect(ctx.destination);
    source.start();
    loaded = recording.then(data => ctx.decodeAudioData(data)).then(sound => { cat = sound; }).catch(() => { /* a silent cat still cooks */ });
  } catch { ctx = undefined; rain = undefined; }
}
// Quiet while the visitor is in another app, back again on return.
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) ctx?.suspend(); else ctx?.resume(); });
export const isMuted = () => muted;
export const setMuted = value => { muted = value; setRain(); };
export const duck = value => { ducked = value; setRain(); };

/* building blocks */
const glide = (param, points, t) => points.forEach(([at, value], i) => i ? param.exponentialRampToValueAtTime(value, t + at) : param.setValueAtTime(value, t + at));
function envelope(ac, t, time, volume, attack = .005) {
  const gain = ac.createGain();
  glide(gain.gain, [[0, .0001], [attack, volume], [time, .0001]], t);
  return gain;
}
function tone(ac, to, t, {hz, time, wave = 'sine', volume = .12, attack}) {
  const osc = ac.createOscillator(); osc.type = wave;
  glide(osc.frequency, Array.isArray(hz) ? hz : [[0, hz]], t);
  osc.connect(envelope(ac, t, time, volume, attack)).connect(to); osc.start(t); osc.stop(t + time);
}
function hiss(ac, to, t, {hz, time, q = 1, type = 'bandpass', volume = .12, attack}) {
  const source = ac.createBufferSource(), filter = ac.createBiquadFilter();
  source.buffer = noise(ac); filter.type = type; filter.Q.value = q;
  glide(filter.frequency, Array.isArray(hz) ? hz : [[0, hz]], t);
  source.connect(filter).connect(envelope(ac, t, time, volume, attack)).connect(to);
  source.start(t, Math.random() * (2.9 - time), time);
}
const bell = (ac, to, t, hz, volume = .12, time = 1.1) => [[1, 1], [2.76, .45], [5.4, .2]].forEach(([k, v]) => tone(ac, to, t, {hz:hz * k, time:time / k ** .5, volume:volume * v}));
const each = (n, fn) => { for (let i = 0; i < n; i++) fn(i); };
const jitter = amount => 1 + (Math.random() - .5) * amount;

export const SOUNDS = {
  purr: (ac, to, t) => each(26, i => hiss(ac, to, t + i * .042, {hz:i % 26 < 13 ? 190 : 150, q:1.5, time:.036, volume:1.6, attack:.012})),
  /* kitchen */
  pour: (ac, to, t) => { hiss(ac, to, t, {hz:[[0, 500], [.6, 1500]], q:1.2, time:.7, volume:.3, attack:.08}); each(7, i => tone(ac, to, t + i * .085, {hz:[[0, 300 + i * 45], [.06, 520 + i * 60]], time:.07, volume:.07})); },
  noodles: (ac, to, t) => each(2, i => hiss(ac, to, t + i * .19, {hz:[[0, 700], [.16, 3400]], q:5, time:.18, volume:1, attack:.05})),
  out: (ac, to, t) => { hiss(ac, to, t, {hz:[[0, 2600], [.12, 700]], q:3, time:.14, volume:.4, attack:.02}); tone(ac, to, t + .08, {hz:[[0, 500], [.06, 900]], time:.07, volume:.1}); },
  egg: (ac, to, t) => { tone(ac, to, t, {hz:[[0, 260], [.05, 700]], time:.09, volume:.2}); tone(ac, to, t + .09, {hz:[[0, 420], [.1, 130]], time:.16, volume:.2}); },
  nori: (ac, to, t) => each(6, i => hiss(ac, to, t + i * .035 * jitter(.5), {hz:3200 + i * 350, time:.028, volume:.3})),
  naruto: (ac, to, t) => tone(ac, to, t, {hz:[[0, 220], [.09, 620], [.16, 340], [.23, 700], [.32, 480]], time:.36, wave:'triangle', volume:.16}),
  chashu: (ac, to, t) => { tone(ac, to, t, {hz:[[0, 170], [.1, 70]], time:.14, volume:.3}); hiss(ac, to, t + .05, {hz:4800, type:'highpass', time:.5, volume:.1}); },
  chili: (ac, to, t) => { hiss(ac, to, t, {hz:[[0, 1200], [.35, 6000]], time:.45, volume:.2, attack:.15}); tone(ac, to, t, {hz:[[0, 500], [.35, 1500]], time:.4, wave:'triangle', volume:.06}); },
  serve: (ac, to, t) => { bell(ac, to, t, 1250, .14); bell(ac, to, t + .16, 1250, .1); },
  wrong: (ac, to, t) => each(2, i => tone(ac, to, t + i * .15, {hz:[[0, 190 - i * 45], [.13, 150 - i * 40]], time:.14, wave:'square', volume:.045})),
  /* shop */
  swish: (ac, to, t) => { hiss(ac, to, t, {hz:[[0, 2600], [.45, 350]], time:.5, volume:.3, attack:.06}); bell(ac, to, t + .3, 1050, .07); bell(ac, to, t + .48, 1400, .07); },
  switch: (ac, to, t) => { hiss(ac, to, t, {hz:2600, time:.02, volume:.4}); tone(ac, to, t + .015, {hz:[[0, 900], [.05, 200]], time:.06, wave:'square', volume:.05}); },
  neon: (ac, to, t) => each(3, i => tone(ac, to, t + [0, .09, .2][i], {hz:120, time:[.05, .06, .4][i], wave:'sawtooth', volume:.1})),
  figure: (ac, to, t) => [988, 1319, 1245, 1568].forEach((hz, i) => tone(ac, to, t + i * .11, {hz, time:.4, volume:.07})),
  jar: (ac, to, t) => each(6, i => { tone(ac, to, t + i * .1, {hz:[2350, 2800, 2500][i % 3], time:.09, volume:.05}); hiss(ac, to, t + i * .1 + .03, {hz:3800, time:.07, volume:.2}); }),
  paper: (ac, to, t) => { tone(ac, to, t, {hz:[[0, 380], [.05, 900]], time:.08, volume:.15}); each(4, i => hiss(ac, to, t + .05 + i * .06, {hz:4200 + i * 500, type:'highpass', time:.05, volume:.16})); [1319, 1760].forEach((hz, i) => tone(ac, to, t + .3 + i * .12, {hz, time:.5, volume:.07})); },
  printer: (ac, to, t) => each(12, i => hiss(ac, to, t + i * .06, {hz:i % 3 ? 2200 : 1500, q:6, time:.035, volume:.9})),
  knock: (ac, to, t) => each(3, i => tone(ac, to, t + i * .13, {hz:[[0, 240], [.06, 110]], time:.09, wave:'triangle', volume:.22})),
  tada: (ac, to, t) => { [523, 659, 784, 1047].forEach((hz, i) => tone(ac, to, t + i * .08, {hz, time:i === 3 ? .7 : .2, wave:'triangle', volume:.13})); each(6, i => tone(ac, to, t + .3 + i * .06, {hz:2100 + i * 330, time:.22, volume:.03})); },
  birthday: (ac, to, t) => [[392, 0, .18], [392, .2, .12], [440, .36, .3], [392, .7, .3], [523, 1.04, .3], [494, 1.38, .6]].forEach(([hz, at, time]) => { tone(ac, to, t + at, {hz, time:time + .12, wave:'triangle', volume:.14}); tone(ac, to, t + at, {hz:hz * 2, time, volume:.04}); }),
  stamp: (ac, to, t) => { tone(ac, to, t, {hz:[[0, 210], [.07, 70]], time:.1, volume:.4}); hiss(ac, to, t, {hz:1200, time:.05, volume:.3}); },
  static: (ac, to, t) => hiss(ac, to, t, {hz:1800, q:.4, time:.3, volume:.12}),
};
// The recording holds twelve takes, one every 1.3 seconds. A voice never repeats a take twice in a row.
const TAKE = 1.3;
export const VOICES = {meow:[0, 2, 6, 8], grumble:[1, 3, 4, 5], yay:[6, 7], chirp:[9, 10, 11]};
let lastTake, speaking;
function speak(takes, t) {
  if (!cat) return;
  const others = takes.filter(take => take !== lastTake), voice = ctx.createBufferSource(), gain = ctx.createGain();
  lastTake = others[Math.floor(Math.random() * others.length)];
  try { speaking?.stop(); } catch { /* it has already finished */ }
  speaking = voice; voice.buffer = cat; gain.gain.value = .32;
  voice.connect(gain).connect(out); voice.start(t, lastTake * TAKE, TAKE);
}
export function play(name, delay = 0) {
  if (!ctx || muted) return;
  if (ctx.state !== 'running') ctx.resume();
  if (VOICES[name]) {
    const at = ctx.currentTime + delay;
    loaded.then(() => { if (!muted && ctx.currentTime < at + .8) speak(VOICES[name], Math.max(at, ctx.currentTime)); }); // too late is worse than silent
  }
  else SOUNDS[name](ctx, out, ctx.currentTime + delay);
}
