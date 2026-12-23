'use strict';
// All sound is synthesized live with WebAudio: no audio files. The tunes live in music.js.
const Snd = (() => {
  let ac = null, master, sfxG, musG, nbuf, ambG, windG, rainG;
  const S = { sfx: true, mus: true };
  try { const v = JSON.parse(localStorage.getItem('gg_snd') || 'null'); if (v) { S.sfx = v.sfx !== false; S.mus = v.mus !== false; } } catch (e) {}
  const save = () => { try { localStorage.setItem('gg_snd', JSON.stringify(S)); } catch (e) {} };
  const mtof = n => 440 * Math.pow(2, (n - 69) / 12);
  const SFX_VOL = 0.8, MUS_VOL = 0.26;

  // iPhones mute WebAudio while the ring/silent switch is on silent unless the page says it plays media.
  // With both sounds and music off, hand the audio back so the player's own music isn't interrupted.
  function session() { try { if (navigator.audioSession) navigator.audioSession.type = S.sfx || S.mus ? 'playback' : 'ambient'; } catch (e) {} }
  function setup(ctx) {
    ac = ctx;
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -12; lim.ratio.value = 6; lim.attack.value = 0.004; lim.release.value = 0.18; lim.connect(ac.destination);      // several sounds at once never get harsh
    master = ac.createGain(); master.gain.value = 0.9; master.connect(lim);
    const soft = ac.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 6000; soft.Q.value = 0.3; soft.connect(master);      // takes the edge off every effect
    sfxG = ac.createGain(); sfxG.gain.value = S.sfx ? SFX_VOL : 0; sfxG.connect(soft);
    musG = ac.createGain(); musG.gain.value = S.mus ? MUS_VOL : 0; musG.connect(master);
    ambG = ac.createGain(); ambG.gain.value = S.sfx ? 1 : 0; ambG.connect(master);
    nbuf = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate);
    const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    startAmbience();
  }
  function init() {
    if (ac) return;
    session();
    try { setup(new (window.AudioContext || window.webkitAudioContext)()); } catch (e) { ac = null; }
  }
  function unlock() {
    init();
    if (ac && ac.state !== 'running') { const r = ac.resume(); if (r && r.catch) r.catch(() => {}); }
  }
  // go quiet when the game is in the background
  document.addEventListener('visibilitychange', () => { if (!ac) return; const r = document.hidden ? ac.suspend() : ac.resume(); if (r && r.catch) r.catch(() => {}); });

  // ---- building blocks for effects ----
  const TONE = 1.7, PUFF = 2.6, NOTE = 0.6;      // balance between slides, breaths and instrument notes
  let now = 0;      // start time of the effect being played
  function tone(type, f0, f1, at, dur, vol, atk = 0.004) {      // one note that may slide from f0 to f1
    const t = now + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * TONE, t + atk); g.gain.exponentialRampToValueAtTime(0.0008, t + Math.max(dur, atk + 0.02)); g.gain.linearRampToValueAtTime(0, t + dur + 0.03);
    o.connect(g); g.connect(sfxG); o.start(t); o.stop(t + dur + 0.05);
  }
  function puff(ftype, f0, f1, at, dur, vol, atk = 0.008, q = 0.7) {      // a breath of filtered noise
    const t = now + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = nbuf; s.loop = true; f.type = ftype; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1 || f0, t + dur); f.Q.value = q;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * PUFF, t + atk); g.gain.exponentialRampToValueAtTime(0.0008, t + Math.max(dur, atk + 0.02)); g.gain.linearRampToValueAtTime(0, t + dur + 0.03);
    s.connect(f); f.connect(g); g.connect(sfxG); s.start(t, Math.random() * 3); s.stop(t + dur + 0.05);
  }
  const bar = (n, at, vol = 0.8, v = 'marimba', dur = 0.12) => voice(ac, sfxG, v, n, now + at, dur, vol * NOTE);      // a note on one of the music instruments
  const run = (notes, step, vol, v) => { let at = 0; for (const [n, b] of notes) { if (n) bar(n, at, vol, v, b * step * 0.9); at += b * step; } };
  const boingy = (f, at, vol) => { tone('sine', f, f * 1.9, at, 0.09, vol); tone('sine', f * 1.9, f * 0.9, at + 0.09, 0.12, vol * 0.8); tone('sine', f * 1.4, f, at + 0.2, 0.12, vol * 0.4); };
  const claps = (n, len, vol) => { for (let i = 0; i < n; i++) puff('bandpass', 1100 + Math.random() * 700, 900, Math.random() * len, 0.05, vol * (0.5 + Math.random() * 0.5), 0.003, 1); };

  // name: [shortest gap between two of the same sound in seconds, how to play it]
  const FXS = {
    // buttons and menus
    click: [0.03, () => { tone('sine', 620, 820, 0, 0.05, 0.28); }],
    back: [0.03, () => { tone('sine', 620, 420, 0, 0.07, 0.26); }],
    tick: [0.03, () => { tone('sine', 1050, 900, 0, 0.03, 0.16); }],
    tick2: [0.03, () => { tone('sine', 1250, 1100, 0, 0.03, 0.12); }],
    pop: [0.04, () => { tone('sine', 340, 720, 0, 0.08, 0.32); }],
    ding: [0.1, () => { bar(79, 0, 0.9, 'box'); bar(84, 0.09, 0.9, 'box'); }],
    flip: [0.1, () => { puff('bandpass', 900, 1900, 0, 0.09, 0.2); bar(76, 0.05, 0.6, 'box'); }],
    squish: [0.12, () => { tone('sine', 260, 480, 0, 0.07, 0.3); tone('sine', 480, 300, 0.07, 0.12, 0.24); }],
    // taking a shot
    stretch: [0.04, (p = 0.5) => { tone('triangle', 240 + p * 260, 260 + p * 280, 0, 0.035, 0.2); }],
    lock: [0.05, good => { if (good) { bar(79, 0, 0.9); bar(86, 0.06, 0.9); } else bar(67, 0, 0.8); }],
    swoosh: [0.1, (p = 0.5) => { puff('bandpass', 350, 1100 + p * 700, 0, 0.16 + p * 0.08, 0.3 + p * 0.25, 0.06, 1); }],
    hit: [0.05, (club, p = 0.5) => {
      const v = 0.4 + p * 0.5;
      if (club === 'putter') { tone('sine', 720, 520, 0, 0.06, 0.3 * v + 0.1); return; }
      const f = club === 'driver' ? 190 : club === 'iron' ? 250 : 320;
      tone('sine', f * 1.7, f * 0.6, 0, 0.13, 0.75 * v, 0.002); tone('triangle', f * 4.2, f * 3.4, 0, 0.045, 0.3 * v, 0.001); puff('bandpass', 1500, 700, 0, 0.05, 0.3 * v, 0.002);
      if (club !== 'driver') puff('lowpass', 900, 350, 0.02, 0.14, 0.18 * v);      // a bit of turf
    }],
    step: [0.21, () => { puff('lowpass', 480, 260, 0, 0.09, 0.4, 0.012); tone('sine', 150, 100, 0, 0.05, 0.1); }],
    whoosh: [0.2, () => { puff('bandpass', 260, 1100, 0, 0.45, 0.34, 0.2, 0.9); }],
    // the ball and the ground
    land: [0.06, (soft, world) => {
      if (world === 'frost') { bar(88, 0, soft ? 0.25 : 0.5, 'box'); tone('sine', 300, 200, 0, 0.05, 0.12); return; }
      if (world === 'cloud') { puff('lowpass', 700, 300, 0, 0.16, soft ? 0.14 : 0.26, 0.03); return; }
      if (world === 'clock') tone('sine', 900, 860, 0, 0.05, soft ? 0.05 : 0.1);
      tone('sine', 210, 120, 0, 0.08, soft ? 0.16 : 0.32); puff('lowpass', 800, 300, 0, 0.06, soft ? 0.08 : 0.16);
    }],
    wall: [0.08, () => { tone('sine', 420, 300, 0, 0.07, 0.3); tone('triangle', 840, 700, 0, 0.03, 0.08); }],
    sand: [0.2, () => { puff('bandpass', 1500, 600, 0, 0.22, 0.32, 0.02); tone('sine', 150, 90, 0, 0.12, 0.3); }],
    mud: [0.2, () => { tone('sine', 230, 110, 0, 0.14, 0.4); tone('sine', 160, 260, 0.13, 0.09, 0.26); puff('lowpass', 500, 250, 0, 0.16, 0.2); }],
    splash: [0.2, () => { puff('lowpass', 1800, 400, 0, 0.38, 0.42, 0.015); [[420, 0.1], [560, 0.19], [480, 0.29]].forEach(([f, a]) => tone('sine', f, f * 1.6, a, 0.08, 0.2)); }],
    skip: [0.1, () => { puff('lowpass', 1600, 700, 0, 0.12, 0.24); tone('sine', 520, 900, 0.02, 0.08, 0.3); }],
    sizzle: [0.2, () => { puff('bandpass', 2600, 1200, 0, 0.5, 0.26, 0.05); tone('sine', 420, 140, 0, 0.3, 0.32); }],
    lipout: [0.2, () => { tone('sine', 560, 760, 0, 0.08, 0.3); tone('sine', 760, 380, 0.09, 0.2, 0.28); }],
    sink: [0.3, () => { [[520, 0], [430, 0.07], [360, 0.13]].forEach(([f, a], i) => tone('sine', f, f * 0.8, a, 0.07, 0.42 - i * 0.08)); bar(84, 0.24, 0.8, 'box'); bar(91, 0.33, 0.9, 'box', 0.2); }],
    // things on the course
    boing: [0.12, () => boingy(260, 0, 0.4)],
    trap: [0.15, () => { boingy(220, 0, 0.36); bar(65, 0.2, 0.7, 'pizz'); bar(62, 0.32, 0.7, 'pizz'); }],
    ouch: [0.12, () => { tone('sine', 300, 110, 0, 0.18, 0.5); tone('triangle', 640, 420, 0.03, 0.12, 0.16); }],
    bonk: [0.12, () => { tone('sine', 520, 210, 0, 0.14, 0.5); tone('triangle', 780, 640, 0, 0.05, 0.14); }],
    wham: [0.15, () => { tone('sine', 190, 60, 0, 0.26, 0.65); puff('lowpass', 900, 250, 0, 0.12, 0.34, 0.003); bar(60, 0.03, 0.5, 'pizz'); }],
    chirp: [0.15, () => { tone('sine', 1500, 1900, 0, 0.06, 0.12); tone('sine', 1700, 2100, 0.1, 0.07, 0.12); }],
    snatch: [0.2, () => { puff('bandpass', 500, 1300, 0, 0.2, 0.24, 0.06); tone('sine', 1500, 2000, 0.12, 0.07, 0.13); tone('sine', 1400, 1900, 0.22, 0.07, 0.13); }],
    portal: [0.15, () => { [72, 76, 79, 84, 88].forEach((n, i) => bar(n, i * 0.045, 0.6, 'glass', 0.08)); }],
    vortex: [0.2, () => { [84, 79, 76, 72, 67].forEach((n, i) => bar(n, i * 0.055, 0.6, 'glass', 0.08)); tone('sine', 240, 620, 0.36, 0.1, 0.34); }],
    geyser: [0.2, () => { puff('lowpass', 500, 1900, 0, 0.42, 0.36, 0.1); tone('sine', 260, 720, 0, 0.28, 0.34, 0.03); }],
    boost: [0.12, () => { tone('triangle', 330, 880, 0, 0.18, 0.26, 0.02); puff('bandpass', 700, 1700, 0, 0.2, 0.2, 0.06); }],
    gate: [0.1, () => { tone('sine', 360, 330, 0, 0.12, 0.3); tone('sine', 930, 900, 0, 0.1, 0.1); }],
    mole: [0.12, () => { tone('sine', 420, 220, 0, 0.09, 0.42); tone('sine', 300, 480, 0.1, 0.1, 0.28); }],
    crab: [0.12, () => { [0, 0.07].forEach(a => tone('triangle', 900, 700, a, 0.04, 0.2)); tone('sine', 300, 170, 0, 0.12, 0.34); }],
    penguin: [0.12, () => { tone('triangle', 400, 500, 0, 0.09, 0.22, 0.015); tone('triangle', 480, 340, 0.1, 0.14, 0.22, 0.015); }],
    rumble: [0.2, () => { puff('lowpass', 200, 120, 0, 0.3, 0.3, 0.05); }],
    ufo: [0.2, () => { [76, 81, 76, 81].forEach((n, i) => bar(n, i * 0.08, 0.5, 'glass', 0.06)); }],
    // gestures
    slap: [0.2, () => { puff('bandpass', 1200, 800, 0, 0.05, 0.42, 0.002, 0.9); tone('sine', 220, 120, 0, 0.08, 0.34); tone('sine', 380, 250, 0.2, 0.26, 0.16, 0.04); }],
    beep: [0.2, () => { bar(70, 0, 0.8, 'pizz', 0.1); bar(65, 0.13, 0.9, 'pizz', 0.2); }],      // a cheeky "nyeh-nyeh" instead of a censor beep
    whoopee: [0.3, () => { tone('sine', 620, 300, 0, 0.24, 0.26, 0.03); boingy(210, 0.24, 0.34); }],
    drums: [0.3, (n = 8) => { for (let i = 0; i < n; i++) drum(ac, sfxG, nbuf, DRUM[i % 2 ? 'C' : 'k'], now + i * 0.13); }],
    cheer: [0.4, () => { claps(26, 1.1, 0.2); }],
    confetti: [0.3, () => { [88, 91, 96, 93, 98].forEach((n, i) => bar(n, i * 0.06, 0.35, 'box', 0.05)); }],
    // results
    good: [0.2, () => run([[72, 1], [76, 1], [79, 2]], 0.075, 0.8)],
    bad: [0.2, () => run([[64, 2], [60, 3]], 0.09, 0.8, 'pizz')],
    par: [0.3, () => { run([[72, 2], [76, 2], [79, 3]], 0.1, 0.9); claps(9, 0.6, 0.12); }],
    birdie: [0.3, () => { run([[72, 1], [76, 1], [79, 1], [84, 3]], 0.1, 1); run([[60, 1], [64, 1], [67, 1], [72, 3]], 0.1, 0.6, 'candy'); claps(18, 0.9, 0.16); }],
    eagle: [0.3, () => { run([[67, 1], [72, 1], [76, 1], [79, 1], [84, 1], [88, 4]], 0.09, 1); run([[55, 1], [60, 1], [64, 1], [67, 1], [72, 1], [76, 4]], 0.09, 0.6, 'candy'); claps(28, 1.3, 0.18); }],
    ace: [0.3, () => { const L = [[72, 1], [72, 1], [72, 1], [79, 3], [76, 1], [79, 1], [84, 2], [88, 2], [91, 6]]; run(L, 0.1, 1); run(L.map(([n, b]) => [n - 12, b]), 0.1, 0.6, 'candy'); claps(50, 2.2, 0.2); }],
    trophy: [0.3, () => run([[72, 1], [79, 1], [84, 1], [88, 3]], 0.09, 1)],
    bogey: [0.3, () => run([[64, 2], [63, 2], [62, 4]], 0.12, 0.9, 'pan')],
    dbl: [0.3, () => { run([[62, 2], [61, 2], [60, 2], [55, 5]], 0.12, 0.9, 'pan'); tone('sine', 130, 70, 0.72, 0.3, 0.34); }],
  };
  const last = {}, sfx = {};
  for (const k in FXS) sfx[k] = (...a) => {
    if (!ac || !S.sfx || ac.state !== 'running') return;
    const t = ac.currentTime; if (t - (last[k] === undefined ? -9 : last[k]) < FXS[k][0]) return;
    last[k] = t; now = t; FXS[k][1](...a);
  };

  // ---- ambience (soft wind / rain) ----
  function startAmbience() {
    const mk = (ft, f, q, rate) => {
      const s = ac.createBufferSource(); s.buffer = nbuf; s.loop = true; s.playbackRate.value = rate;
      const fl = ac.createBiquadFilter(); fl.type = ft; fl.frequency.value = f; fl.Q.value = q;
      const g = ac.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(ambG); s.start(); return { g, fl };
    };
    windG = mk('lowpass', 260, 0.2, 0.5); rainG = mk('bandpass', 2400, 0.4, 1);
  }
  function ambience(weather, mph) {
    if (!ac) return; const t = ac.currentTime;
    windG.g.gain.setTargetAtTime(mph < 8 ? 0 : Math.min(0.05, mph / 18 * 0.05), t, 0.8);
    rainG.g.gain.setTargetAtTime(weather === 'rainy' ? 0.025 : 0, t, 0.8);
  }
  function ambienceOff() { if (!ac) return; const t = ac.currentTime; windG.g.gain.setTargetAtTime(0, t, 0.2); rainG.g.gain.setTargetAtTime(0, t, 0.2); }

  // ---- music: each tune has its own fader, so changing world fades from one to the next ----
  let track = null, bus = null, nextT = 0, stepI = 0, timer = null;
  const open = (name, at) => { const g = ac.createGain(); g.gain.setValueAtTime(TUNES[name].vol, at); g.connect(musG); return g; };
  function sched() {
    if (!ac || !track || ac.state !== 'running') return;
    if (!bus) { bus = open(track, ac.currentTime); nextT = ac.currentTime + 0.08; }
    if (nextT < ac.currentTime - 0.2) nextT = ac.currentTime + 0.05;
    while (nextT < ac.currentTime + 0.4) {
      if (S.mus) playTune(ac, bus, nbuf, track, stepI, nextT);
      stepI++; nextT += tuneStep(track);
    }
  }
  function music(name) {
    if (!TUNES[name]) name = 'classic';
    if (track === name) return;
    track = name; stepI = 0;
    if (bus) { const b = bus, t = ac.currentTime; b.gain.setTargetAtTime(0, t, 0.12); setTimeout(() => b.disconnect(), 1500); bus = null; }
    if (!timer) timer = setInterval(sched, 40);
  }
  function setSfx(v) { S.sfx = v; save(); session(); if (ac) { sfxG.gain.value = v ? SFX_VOL : 0; ambG.gain.value = v ? 1 : 0; } }
  function setMus(v) { S.mus = v; save(); session(); if (ac) musG.gain.value = v ? MUS_VOL : 0; }
  // offline rendering, for checking levels without speakers
  const _t = { names: () => Object.keys(FXS), use(ctx) { setup(ctx); }, fx(k, at, ...a) { now = at; FXS[k][1](...a); }, wind(w, m) { ambience(w, m); }, tune(name, n) { const g = open(name, 0); for (let i = 0; i < n; i++) playTune(ac, g, nbuf, name, i, 0.02 + i * tuneStep(name)); } };
  return Object.assign({ _t, S, unlock, music, ambience, ambienceOff, setSfx, setMus }, sfx, { get ready() { return !!ac; } });
})();
