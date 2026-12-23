'use strict';
// All sound is synthesized live with WebAudio: no audio files.
const Snd = (() => {
  let ac = null, master, sfxG, musG, nbuf, ambG, windG, rainG;
  const S = { sfx: true, mus: true };
  try { const v = JSON.parse(localStorage.getItem('gg_snd') || 'null'); if (v) { S.sfx = v.sfx !== false; S.mus = v.mus !== false; } } catch (e) {}
  const save = () => { try { localStorage.setItem('gg_snd', JSON.stringify(S)); } catch (e) {} };
  const mtof = n => 440 * Math.pow(2, (n - 69) / 12);
  const T = () => ac.currentTime;

  // iPhones mute WebAudio while the ring/silent switch is on silent unless the page says it plays media.
  // With both sounds and music off, hand the audio back so the player's own music isn't interrupted.
  function session() { try { if (navigator.audioSession) navigator.audioSession.type = S.sfx || S.mus ? 'playback' : 'ambient'; } catch (e) {} }
  function init() {
    if (ac) return;
    session();
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; return; }
    master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
    sfxG = ac.createGain(); sfxG.gain.value = S.sfx ? 0.85 : 0; sfxG.connect(master);
    musG = ac.createGain(); musG.gain.value = S.mus ? 0.2 : 0; musG.connect(master);
    ambG = ac.createGain(); ambG.gain.value = S.sfx ? 1 : 0; ambG.connect(master);
    nbuf = ac.createBuffer(1, ac.sampleRate * 1.5, ac.sampleRate);
    const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    startAmbience();
  }
  function unlock() {
    init();
    if (ac && ac.state !== 'running') { const r = ac.resume(); if (r && r.catch) r.catch(() => {}); }
  }
  function env(g, t0, atk, dur, vol) {
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(dur, atk + 0.01));
  }
  function osc(dest, type, f0, f1, t0, dur, vol, atk = 0.004, det = 0) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t0);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    if (det) o.detune.value = det;
    env(g, t0, atk, dur, vol); o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + dur + 0.05);
    return o;
  }
  function noise(dest, t0, dur, vol, ftype, f0, f1, q = 1) {
    const s = ac.createBufferSource(); s.buffer = nbuf; s.loop = true;
    const f = ac.createBiquadFilter(); f.type = ftype; f.frequency.setValueAtTime(f0, t0);
    if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    f.Q.value = q;
    const g = ac.createGain(); env(g, t0, 0.003, dur, vol);
    s.connect(f); f.connect(g); g.connect(dest); s.start(t0, Math.random()); s.stop(t0 + dur + 0.05);
  }
  const ok = () => ac && S.sfx && ac.state === 'running';
  function seq(notes, o = {}) {     // [[midi, beats], ...]
    if (!ok()) return;
    let t = T() + (o.delay || 0); const step = o.step || 0.11, type = o.type || 'square', vol = o.vol || 0.14;
    for (const [n, b] of notes) { if (n) { osc(sfxG, type, mtof(n), 0, t, b * step * 1.05, vol * 2); if (o.dbl) osc(sfxG, 'triangle', mtof(n - 12), 0, t, b * step, vol * 2.2); } t += b * step; }
  }

  const sfx = {
    click() { if (!ok()) return; const t = T(); osc(sfxG, 'square', 880, 1320, t, 0.05, 0.26); },
    back() { if (!ok()) return; const t = T(); osc(sfxG, 'square', 660, 440, t, 0.07, 0.26); },
    tick() { if (!ok()) return; osc(sfxG, 'square', 1500, 0, T(), 0.025, 0.14); },
    swoosh(power) { if (!ok()) return; const t = T(); noise(sfxG, t, 0.18 + power * 0.1, 0.9 + power * 0.7, 'bandpass', 300, 2400, 1.2); },
    hit(club, p) {
      if (!ok()) return; const t = T(), v = 0.35 + p * 0.55;
      if (club === 'putter') { osc(sfxG, 'triangle', 700, 300, t, 0.07, 0.3 * v + 0.1); noise(sfxG, t, 0.03, 0.12, 'highpass', 3000); return; }
      const base = club === 'driver' ? 150 : club === 'iron' ? 210 : 280;
      noise(sfxG, t, 0.07, 0.5 * v, 'bandpass', 2200, 500, 0.9);
      osc(sfxG, 'sine', base * 1.6, base * 0.45, t, 0.16, 0.7 * v);
      osc(sfxG, 'square', base * 3, base, t, 0.05, 0.12 * v);
      if (club === 'driver' && p > 0.5) osc(sfxG, 'sine', 900, 1500, t + 0.05, 0.45, 0.05 * v);   // whistle
    },
    land(soft) { if (!ok()) return; const t = T(); osc(sfxG, 'triangle', 220, 110, t, 0.06, 0.18); noise(sfxG, t, 0.05, soft ? 0.05 : 0.1, 'lowpass', 600, 200); },
    sand() { if (!ok()) return; const t = T(); noise(sfxG, t, 0.28, 0.3, 'highpass', 1800, 700); osc(sfxG, 'sine', 120, 70, t, 0.1, 0.2); },
    wall() { if (!ok()) return; const t = T(); osc(sfxG, 'square', 360, 170, t, 0.06, 0.14); noise(sfxG, t, 0.03, 0.1, 'bandpass', 1500, 900); },
    boing() {
      if (!ok()) return; const t = T();
      const o = osc(sfxG, 'triangle', 220, 880, t, 0.09, 0.4);
      osc(sfxG, 'triangle', 880, 260, t + 0.09, 0.3, 0.38);
      osc(sfxG, 'sine', 440, 520, t + 0.05, 0.3, 0.12);
    },
    ouch() {   // spinner bonk
      if (!ok()) return; const t = T();
      osc(sfxG, 'sawtooth', 180, 45, t, 0.22, 0.35); noise(sfxG, t, 0.08, 0.35, 'bandpass', 1800, 400);
      osc(sfxG, 'square', 700, 320, t + 0.06, 0.18, 0.15);
    },
    chirp() {
      if (!ok()) return; const t = T();
      for (let i = 0; i < 3; i++) { osc(sfxG, 'sine', 2200 + i * 200, 3300 + i * 150, t + i * 0.085, 0.06, 0.16); }
    },
    bonk() {
      if (!ok()) return; const t = T();
      osc(sfxG, 'sine', 520, 160, t, 0.18, 0.5); osc(sfxG, 'square', 260, 100, t, 0.1, 0.18); noise(sfxG, t, 0.05, 0.25, 'bandpass', 1200, 600);
    },
    snatch() {
      if (!ok()) return; const t = T(); noise(sfxG, t, 0.25, 0.2, 'bandpass', 500, 2500);
      for (let i = 0; i < 4; i++) osc(sfxG, 'sine', 2600 - i * 150, 3600, t + 0.05 + i * 0.07, 0.05, 0.14);
    },
    splash() {
      if (!ok()) return; const t = T();
      noise(sfxG, t, 0.45, 0.45, 'lowpass', 2600, 250, 0.7); osc(sfxG, 'sine', 300, 800, t + 0.05, 0.12, 0.3); osc(sfxG, 'sine', 500, 200, t + 0.17, 0.15, 0.2);
    },
    sink() {
      if (!ok()) return; const t = T();
      osc(sfxG, 'sine', 520, 130, t, 0.16, 0.55); osc(sfxG, 'triangle', 90, 60, t + 0.12, 0.12, 0.35);
      osc(sfxG, 'square', mtof(84), 0, t + 0.2, 0.15, 0.1); osc(sfxG, 'square', mtof(91), 0, t + 0.3, 0.3, 0.1);
    },
    lipout() { if (!ok()) return; const t = T(); osc(sfxG, 'triangle', 600, 900, t, 0.08, 0.3); osc(sfxG, 'triangle', 900, 300, t + 0.08, 0.18, 0.25); },
    ding() { if (!ok()) return; const t = T(); osc(sfxG, 'triangle', mtof(79), 0, t, 0.25, 0.3); osc(sfxG, 'triangle', mtof(84), 0, t + 0.09, 0.4, 0.3); },
    pop() { if (!ok()) return; const t = T(); osc(sfxG, 'sine', 300, 900, t, 0.09, 0.3); },
    good() { seq([[72, 1], [76, 1], [79, 2]], { type: 'square', vol: 0.12, step: 0.07 }); },
    bad() { seq([[62, 2], [60, 3]], { type: 'sawtooth', vol: 0.12, step: 0.1 }); },
    birdie() { seq([[72, 1], [76, 1], [79, 1], [84, 3]], { type: 'square', vol: 0.13, step: 0.1, dbl: true }); },
    eagle() { seq([[67, 1], [72, 1], [76, 1], [79, 1], [84, 1], [88, 4]], { type: 'square', vol: 0.13, step: 0.085, dbl: true }); },
    ace() {
      if (!ok()) return; const t = T();
      for (let i = 0; i < 12; i++) osc(sfxG, 'triangle', 200, 0, t + i * 0.04, 0.05, 0.1 + i * 0.01);
      seq([[72, 1], [72, 1], [72, 1], [79, 3], [76, 1], [79, 1], [84, 2], [88, 2], [91, 4], [96, 6]], { type: 'square', vol: 0.14, step: 0.09, dbl: true, delay: 0.5 });
    },
    par() { seq([[72, 2], [76, 2], [72, 3]], { type: 'triangle', vol: 0.2, step: 0.1 }); },
    bogey() {   // sad trombone
      if (!ok()) return; const t = T();
      [[62, 0.28], [61, 0.28], [60, 0.28]].forEach(([n, d], i) => osc(sfxG, 'sawtooth', mtof(n), mtof(n - 0.3), t + i * 0.3, d, 0.17));
      const o = osc(sfxG, 'sawtooth', mtof(59), mtof(51), t + 0.9, 0.7, 0.18);
    },
    dbl() {
      if (!ok()) return; const t = T();
      [[60, 0.25], [59, 0.25], [58, 0.25]].forEach(([n, d], i) => osc(sfxG, 'sawtooth', mtof(n), mtof(n - 0.3), t + i * 0.27, d, 0.17));
      osc(sfxG, 'sawtooth', mtof(57), mtof(45), t + 0.82, 0.9, 0.2); osc(sfxG, 'sine', 90, 40, t + 0.82, 0.5, 0.35);
    },
    slap() { if (!ok()) return; const t = T(); noise(sfxG, t, 0.05, 0.6, 'bandpass', 1400, 900, 0.8); osc(sfxG, 'sine', 240, 90, t, 0.1, 0.4); osc(sfxG, 'triangle', 420, 260, t + 0.18, 0.3, 0.2); },
    beep() { if (!ok()) return; const t = T(); osc(sfxG, 'sine', 1000, 0, t, 0.5, 0.18, 0.01); },      // censor beep
    whoopee() {
      if (!ok()) return; const t = T();
      const o = osc(sfxG, 'sawtooth', 190, 60, t, 0.55, 0.3);
      const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 38; lg.gain.value = 40; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + 0.6);
      noise(sfxG, t, 0.5, 0.12, 'bandpass', 350, 200, 2);
    },
    drums(n = 8) {
      if (!ok()) return; const t = T();
      for (let i = 0; i < n; i++) {
        const tt = t + i * 0.13;
        if (i % 2 === 0) { osc(sfxG, 'sine', 160, 45, tt, 0.14, 0.6); } else { noise(sfxG, tt, 0.09, 0.3, 'bandpass', 2200, 1400, 0.7); osc(sfxG, 'triangle', 220, 120, tt, 0.06, 0.2); }
      }
    },
    whoosh() { if (!ok()) return; const t = T(); noise(sfxG, t, 0.5, 1.2, 'bandpass', 200, 3000, 0.8); },
    confetti() { if (!ok()) return; const t = T(); for (let i = 0; i < 8; i++) noise(sfxG, t + i * 0.025, 0.08, 0.12, 'highpass', 3500 + Math.random() * 2000); },
    portal() { if (!ok()) return; const t = T(); osc(sfxG, 'sine', 300, 1500, t, 0.18, 0.4); osc(sfxG, 'triangle', 1500, 400, t + 0.16, 0.2, 0.34); osc(sfxG, 'sine', 700, 2100, t + 0.1, 0.16, 0.2); },
    vortex() { if (!ok()) return; const t = T(); osc(sfxG, 'sawtooth', 700, 90, t, 0.4, 0.28); noise(sfxG, t, 0.35, 0.4, 'bandpass', 1800, 250, 1.2); osc(sfxG, 'square', 140, 900, t + 0.38, 0.14, 0.3); },
    geyser() { if (!ok()) return; const t = T(); noise(sfxG, t, 0.5, 0.6, 'bandpass', 600, 3000, 0.8); osc(sfxG, 'sine', 200, 700, t, 0.3, 0.35); },
    rumble() { if (!ok()) return; const t = T(); noise(sfxG, t, 0.35, 0.28, 'lowpass', 220, 120, 0.8); },
    mole() { if (!ok()) return; const t = T(); osc(sfxG, 'square', 420, 160, t, 0.1, 0.3); osc(sfxG, 'triangle', 240, 520, t + 0.08, 0.14, 0.38); noise(sfxG, t, 0.05, 0.22, 'bandpass', 900, 500); },
    gate() { if (!ok()) return; const t = T(); osc(sfxG, 'square', 190, 120, t, 0.09, 0.28); osc(sfxG, 'triangle', 760, 500, t, 0.1, 0.22); noise(sfxG, t, 0.04, 0.2, 'bandpass', 2400, 1600); },
    crab() { if (!ok()) return; const t = T(); for (let i = 0; i < 3; i++) osc(sfxG, 'square', 1400 - i * 120, 700, t + i * 0.055, 0.04, 0.2); osc(sfxG, 'sine', 300, 130, t, 0.14, 0.3); },
    penguin() { if (!ok()) return; const t = T(); osc(sfxG, 'sawtooth', 340, 420, t, 0.1, 0.2); osc(sfxG, 'sawtooth', 420, 260, t + 0.1, 0.18, 0.2); osc(sfxG, 'sine', 500, 160, t, 0.2, 0.3); },
    boost() { if (!ok()) return; const t = T(); osc(sfxG, 'square', 400, 1600, t, 0.14, 0.24); osc(sfxG, 'triangle', 800, 2400, t + 0.04, 0.14, 0.24); noise(sfxG, t, 0.2, 0.4, 'bandpass', 800, 4000, 1.0); },
    sizzle() { if (!ok()) return; const t = T(); noise(sfxG, t, 0.55, 0.45, 'highpass', 3500, 1800, 0.5); osc(sfxG, 'sawtooth', 220, 70, t, 0.4, 0.2); osc(sfxG, 'sine', 600, 200, t + 0.2, 0.25, 0.15); },
    mud() { if (!ok()) return; const t = T(); noise(sfxG, t, 0.3, 0.4, 'lowpass', 700, 200, 1.0); osc(sfxG, 'sine', 140, 60, t, 0.2, 0.3); osc(sfxG, 'sine', 100, 55, t + 0.12, 0.2, 0.2); },
    wham() { if (!ok()) return; const t = T(); osc(sfxG, 'sawtooth', 160, 40, t, 0.28, 0.4); osc(sfxG, 'sine', 620, 120, t, 0.16, 0.4); noise(sfxG, t, 0.1, 0.45, 'bandpass', 1400, 300); },
    ufo() { if (!ok()) return; const t = T(); for (let i = 0; i < 5; i++) osc(sfxG, 'sine', 700 + (i % 2) * 260, 0, t + i * 0.07, 0.08, 0.18); },
    tick2() { if (!ok()) return; osc(sfxG, 'square', 1900, 0, T(), 0.02, 0.1); },
    trophy() { seq([[72, 1], [79, 1], [84, 1], [88, 3]], { type: 'square', vol: 0.12, step: 0.09, dbl: true }); },
  };

  // ---- ambience (wind / rain loops) ----
  function startAmbience() {
    const mk = (ft, f, q) => {
      const s = ac.createBufferSource(); s.buffer = nbuf; s.loop = true;
      const fl = ac.createBiquadFilter(); fl.type = ft; fl.frequency.value = f; fl.Q.value = q;
      const g = ac.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(ambG); s.start(); return { g, fl };
    };
    const w = mk('bandpass', 520, 0.7), r = mk('highpass', 3600, 0.5);
    windG = w; rainG = r;
    const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.23; lg.gain.value = 180; lfo.connect(lg); lg.connect(w.fl.frequency); lfo.start();
  }
  function ambience(weather, mph) {
    if (!ac) return; const t = T();
    windG.g.gain.setTargetAtTime(Math.min(0.28, mph / 18 * 0.26), t, 0.4);
    rainG.g.gain.setTargetAtTime(weather === 'rainy' ? 0.07 : 0, t, 0.4);
  }
  function ambienceOff() { if (!ac) return; const t = T(); windG.g.gain.setTargetAtTime(0, t, 0.2); rainG.g.gain.setTargetAtTime(0, t, 0.2); }

  // ---- music: two little looping chiptune tracks ----
  const BASS = [48, 45, 41, 43], CH = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]];
  const MEL = [
    [76, 0, 79, 0, 81, 79, 76, 0], [81, 0, 79, 0, 76, 0, 72, 76], [77, 0, 81, 0, 84, 81, 77, 0], [79, 0, 76, 79, 83, 0, 79, 0],
    [79, 0, 81, 79, 76, 0, 74, 76], [72, 0, 76, 0, 79, 76, 72, 0], [74, 77, 81, 0, 84, 0, 81, 77], [83, 0, 79, 0, 74, 0, 71, 0],
  ];
  let track = null, nextT = 0, stepI = 0, timer = null;
  function playStep(s, t, tr) {
    const bar = Math.floor(s / 8), si = s % 8, ci = bar % 4;
    const menu = tr === 'menu';
    if (si === 0 || si === 4) osc(musG, 'triangle', mtof(BASS[ci]), 0, t, 0.22, 0.5);
    if (si === 6) osc(musG, 'triangle', mtof(BASS[ci] + 7), 0, t, 0.14, 0.35);
    if (si === 2 || si === 5 || (menu && si === 7)) CH[ci].forEach((n, i) => osc(musG, 'triangle', mtof(n + 12), 0, t + i * 0.012, 0.13, 0.17));
    const m = MEL[bar % 8][si];
    if (m) { osc(musG, 'square', mtof(m), 0, t, menu ? 0.2 : 0.26, menu ? 0.17 : 0.12, 0.006); osc(musG, 'triangle', mtof(m - 12), 0, t, 0.2, 0.2); }
    if (menu) {
      if (si % 4 === 0) osc(musG, 'sine', 140, 45, t, 0.12, 0.6);
      if (si % 4 === 2) noise(musG, t, 0.07, 0.17, 'bandpass', 2200, 1600, 0.7);
      if (si % 2 === 1) noise(musG, t, 0.03, 0.05, 'highpass', 6000);
    } else if (si === 4) noise(musG, t, 0.04, 0.04, 'highpass', 6500);
  }
  function sched() {
    if (!ac || !track || ac.state !== 'running') return;
    const sp = 60 / (track === 'menu' ? 124 : 100) / 2;
    if (nextT < ac.currentTime - 0.5) nextT = ac.currentTime + 0.05;
    while (nextT < ac.currentTime + 0.25) {
      if (S.mus) playStep(stepI, nextT, track);
      stepI = (stepI + 1) % 64; nextT += sp;
    }
  }
  function music(name) {
    if (track === name) return;
    track = name; stepI = 0; if (ac) nextT = ac.currentTime + 0.1;
    if (!timer) timer = setInterval(sched, 40);
  }
  function setSfx(v) { S.sfx = v; save(); session(); if (ac) { sfxG.gain.value = v ? 0.85 : 0; ambG.gain.value = v ? 1 : 0; } }
  function setMus(v) { S.mus = v; save(); session(); if (ac) musG.gain.value = v ? 0.2 : 0; }
  const _t = { reset() { ac = null; track = null; }, music(tr, n) { const sp = 60 / (tr === 'menu' ? 124 : 100) / 2; for (let i = 0; i < n; i++) playStep(i % 64, i * sp, tr); } };
  return Object.assign({ _t, S, unlock, music, ambience, ambienceOff, setSfx, setMus, seq }, sfx, { get ready() { return !!ac; } });
})();
