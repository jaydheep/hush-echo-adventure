'use strict';
/* All sound is generated with the Web Audio API: no audio files. */
const AU = { ctx: null, master: null, send: null, d1: null, d2: null, on: true, amb: true, vol: .7 };

function audioInit() {
  if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  try {
    const c = AU.ctx = new C();
    AU.master = c.createGain(); AU.master.connect(c.destination);
    const dly = c.createDelay(1), fb = c.createGain(), lp = c.createBiquadFilter();
    dly.delayTime.value = .27; fb.gain.value = .42; lp.type = 'lowpass'; lp.frequency.value = 1800;
    AU.send = c.createGain(); AU.send.connect(dly); dly.connect(lp); lp.connect(fb); fb.connect(dly); lp.connect(AU.master);
    AU.d1 = c.createOscillator(); AU.d2 = c.createOscillator();
    const dg = AU.dg = c.createGain(); dg.gain.value = 0;
    AU.d1.type = 'sine'; AU.d2.type = 'triangle'; AU.d1.frequency.value = 55; AU.d2.frequency.value = 82;
    AU.d1.connect(dg); AU.d2.connect(dg); dg.connect(AU.master); AU.d1.start(); AU.d2.start();
    audioApply();
  } catch (e) { AU.ctx = null; }
}
function audioApply() {
  if (!AU.ctx) return;
  AU.master.gain.value = AU.on ? AU.vol : 0;
  AU.dg.gain.value = AU.on && AU.amb ? .05 : 0;
}
function drone(zone) {
  if (!AU.ctx) return;
  const f = [55, 62, 49, 65, 41][zone] || 55, t = AU.ctx.currentTime;
  AU.d1.frequency.setTargetAtTime(f, t, .5); AU.d2.frequency.setTargetAtTime(f * 1.5, t, .5);
}
function tone(f0, f1, dur, type = 'sine', vol = .2, send = 0, at = 0) {
  const c = AU.ctx; if (!c || !AU.on) return;
  const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, vol), t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(AU.master);
  if (send) { const s = c.createGain(); s.gain.value = send; g.connect(s); s.connect(AU.send); }
  o.start(t); o.stop(t + dur + .05);
}
const SFX = {
  ping: () => { tone(1500, 240, .5, 'sine', .3, .7); tone(750, 120, .6, 'triangle', .12, .5); },
  whisper: () => tone(1100, 500, .22, 'sine', .1, .35),
  flare: () => tone(260, 700, .35, 'triangle', .16, .4),
  deny: () => tone(150, 110, .15, 'square', .06),
  relic: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, f * 1.01, .5, 'sine', .16, .5, i * .09)),
  shard: () => [880, 1320].forEach((f, i) => tone(f, f, .6, 'sine', .1, .6, i * .12)),
  orb: () => tone(500, 1000, .25, 'triangle', .12, .3),
  hurt: () => tone(180, 45, .5, 'sawtooth', .28),
  die: () => tone(300, 40, 1.4, 'sawtooth', .3, .5),
  win: () => [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, f, .8, 'sine', .15, .6, i * .11)),
  crystal: () => [659, 988, 1319].forEach((f, i) => tone(f, f, .9, 'sine', .13, .8, i * .07)),
  chapter: () => tone(90, 300, 1.2, 'sine', .12, .6),
  static: () => { tone(3000, 200, .5, 'sawtooth', .07); tone(1800, 120, .6, 'square', .04, .3); },
  portal: () => { tone(260, 1100, .3, 'sine', .14, .5); tone(1100, 330, .35, 'triangle', .1, .5, .12); },
  growl: v => tone(85, 55, .6, 'sawtooth', .1 * v, .2),
  beat: v => tone(62, 40, .14, 'sine', .3 * v),
  bell: () => [110, 220, 330, 440, 660, 880].forEach((f, i) => tone(f, f * .995, 4, 'sine', .2 / (i + 1) + .03, .8, i * .02))
};
const sfx = (n, a) => { if (AU.ctx && AU.on && SFX[n]) SFX[n](a); };
