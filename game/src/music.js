'use strict';
// Themed music, synthesized live: one tune per world plus the menu. No audio files.
// Notes are scale steps (0 = home note, 7 = an octave up, a = 10, b = 11 ...). '.' = rest, '-' = hold the note before.
// a, a2, b = four bars each [chords, bar, bar, bar, bar]; a tune plays a a2 b a2, then again with the second lead sound.
// bass: r root, f fifth, o octave. comp: x strum the chord, 0-3 pick one chord note. drums: see DRUM.
const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], HARM = [0, 2, 3, 5, 7, 8, 11], LYD = [0, 2, 4, 6, 7, 9, 11];
const TUNES = {
  menu: { bpm: 108, key: 60, scale: MAJ, lead: ['marimba', 'whistle'], bassI: 'round', compI: 'uke', bass: 'r..fr.f.', comp: '..x..x.x', drums: 'k.S.w.S.', vol: 0.8,
    a: ['0534', '9.b.db9.', 'd.b.9.79', 'a.d.fda.', 'b.9bd.b.'], a2: ['0530', 'b.db9.89', '7.9.b97.', '8ad.f.da', '9.b.7...'], b: ['3434', 'a-c-d-c-', 'b-9-8-9-', 'a-c-f-d-', 'd.b.8.6.'] },
  classic: { bpm: 100, key: 60, scale: MAJ, swing: 0.16, lead: ['whistle', 'marimba'], bassI: 'round', compI: 'uke', bass: 'r...f...', comp: '..x...xx', drums: 'k.S.w.S.', vol: 0.85,
    a: ['0534', '4-2-4-7-', '9-7-5-..', '5-3-5-7-', '8-6-4-..'], a2: ['0540', '4-2-4-7-', '9-7-5-7-', '8-6-4-6-', '7---....'], b: ['3034', 'a-a97-5-', '9-975-4-', '5-7-a-9-', '8-9-b---'] },
  shore: { bpm: 112, key: 65, scale: MAJ, lead: ['steel', 'whistle'], bassI: 'round', compI: 'uke', bass: 'r..f..o.', comp: '.x.x..x.', drums: 'c.SCc.CS', vol: 0.9,
    a: ['0340', '4.24.7.4', '5.35.7.5', '6.46.8.6', '7.4.2...'], a2: ['0340', '9.79.7.4', 'a.7a.7.5', '8.68.b.8', '7..7.7..'], b: ['5304', '9.9.75.7', 'a.a.75.7', '9.7.4.7.', '8.6.8.b.'] },
  frost: { bpm: 126, key: 62, scale: MAJ, bar: 6, lead: ['box', 'bell'], bassI: 'round', compI: 'soft', pad: 0.5, bass: 'r.....', comp: '..x.x.', drums: 'b.b.b.', vol: 1.2,
    a: ['0534', '4-7-9-', '9-7-5-', '7-5-a-', '8---6-'], a2: ['0540', '4-7-9-', 'c-9-7-', 'b-8-6-', '7-----'], b: ['3014', 'a-9-a-', 'b---9-', '8-a-c-', 'b---8-'] },
  spook: { bpm: 96, key: 62, scale: HARM, swing: 0.2, lead: ['pizz', 'box'], bassI: 'pluck', compI: 'pizz', bass: 'r...f...', comp: '..x...x.', drums: 'k...w..w', vol: 1.2,
    a: ['0034', '0.2.4.2.', '7.6.4.2.', '3.5.7.5.', '6.4.1...'], a2: ['0540', '4.2.4.7.', '5.7.9.7.', '8.6.4.6.', '7...0...'], b: ['3034', 'a-9-7-5-', '9-7-4---', '7-5-3-5-', '4-6-8---'] },
  sugar: { bpm: 132, key: 60, scale: MAJ, lead: ['candy', 'box'], bassI: 'round', compI: 'uke', bass: 'r.o.r.o.', comp: '.x.x.x.x', drums: 'k.s.k.s.', vol: 0.95,
    a: ['0453', '4424.7.4', '6646.8.6', '9979.7.5', 'a.9.7.5.'], a2: ['0430', '4424.7.9', 'b.8.6.4.', '5.7.a.9.', '7.7.7...'], b: ['5304', 'c-979-7.', 'a-757-5.', '9-747-4.', '8.9.b.d.'] },
  magma: { bpm: 104, key: 57, scale: MIN, lead: ['marimba', 'pan'], bassI: 'pluck', compI: 'soft', bass: 'r.rr..f.', comp: '....x...', drums: 'T.tTt.T.', vol: 0.9,
    a: ['0560', '4.4.2.0.', '5.5.2.0.', '6.6.3.1.', '0.2.0...'], a2: ['0560', '7.7.4.2.', '9.9.7.5.', 'a.8.6.8.', '7...7...'], b: ['3056', '7-5-3-5-', '4-2-4-7-', '9-7-5-7-', '8-6-8---'] },
  clock: { bpm: 116, key: 55, scale: MAJ, lead: ['box', 'pizz'], bassI: 'pluck', compI: 'pizz', bass: 'r...f...', comp: '....x...', drums: 't.w.t.w.', vol: 1.25,
    a: ['0304', '02472742', '35757535', '02497942', '46868464'], a2: ['0340', '47974797', '5a7a5a7a', '68b86846', '7.4.2.7.'], b: ['5140', '5.7.9.7.', '8.a.c.a.', 'b.8.6.4.', '7.9.7.4.'] },
  space: { bpm: 92, key: 57, scale: LYD, lead: ['glass', 'bell'], bassI: 'round', compI: 'glass', pad: 1, bass: 'r.......', comp: '01232321', drums: '........', vol: 0.6,
    a: ['0104', '4---7---', '8-5-3---', '9---7-4-', '8---6---'], a2: ['0140', 'b---9-7-', 'c-a-8---', 'b-8-6---', '7-------'], b: ['5154', 'c--9--7-', 'a--8--5-', '9-7-5-7-', '8---b---'] },
  dune: { bpm: 112, key: 57, scale: MIN, lead: ['whistle', 'pluck'], bassI: 'pluck', compI: 'uke', bass: 'r..rr..f', comp: '..x...x.', drums: 'w.ww.ww.', vol: 1.05,
    a: ['0654', '4-4.2.4.', '3-3.1.3.', '2-2.0.2.', '1---4---'], a2: ['0650', '7-7.4.7.', '8-8.6.8.', '9-7-5-7-', '7---4---'], b: ['3054', 'a-a.975.', '9-9.742.', '7-9-7-5-', '8---6---'] },
  jungle: { bpm: 110, key: 60, scale: MAJ, lead: ['marimba', 'pan'], bassI: 'round', compI: 'soft', bass: 'r..r.f..', comp: '...x..x.', drums: 'CScCScCc', vol: 0.88,
    a: ['0034', '7.47.4.2', '4.24.2.0', '5.75.3.5', '4.68.6.4'], a2: ['0340', '9.79.7.4', 'a.7a.7.5', 'b.8b.8.6', '7.7.4.7.'], b: ['5354', '5.7.9..7', 'a.9.7..5', 'c.9.7..9', '8.6.4...'] },
  cloud: { bpm: 84, key: 55, scale: MAJ, lead: ['pan', 'glass'], bassI: 'round', compI: 'harp', pad: 0.8, bass: 'r.......', comp: '01232321', drums: '........', vol: 0.8,
    a: ['3034', 'a---9-7-', '9---4---', '5-7-a-c-', 'b-----8-'], a2: ['3410', 'c---a-7-', 'b---8-6-', 'a-8-5---', '7-------'], b: ['5434', '9-7-5---', 'b-8-6---', 'a-9-7-5-', '8---b---'] },
};
// [wave, level, overtone ratio, overtone level, attack, ring-out after the note, filter Hz, vibrato cents]
const VOICES = {
  marimba: ['sine', 0.5, 4, 0.12, 0.003, 0.32, 5000, 0], whistle: ['sine', 0.26, 2, 0.04, 0.04, 0.12, 4000, 14], uke: ['triangle', 0.17, 2, 0.05, 0.003, 0.3, 2600, 0],
  steel: ['sine', 0.36, 2, 0.15, 0.004, 0.35, 5000, 0], box: ['sine', 0.3, 3, 0.08, 0.002, 0.7, 7000, 0], bell: ['sine', 0.27, 2.76, 0.05, 0.003, 0.9, 6000, 0],
  pizz: ['triangle', 0.3, 2, 0.06, 0.003, 0.14, 2200, 0], candy: ['triangle', 0.32, 2, 0.1, 0.004, 0.12, 3600, 0], pan: ['triangle', 0.26, 2, 0.03, 0.05, 0.16, 2400, 10],
  glass: ['sine', 0.24, 2, 0.05, 0.02, 0.7, 5000, 6], pluck: ['triangle', 0.36, 2, 0.08, 0.003, 0.25, 2400, 0], harp: ['triangle', 0.2, 2, 0.04, 0.003, 0.7, 3200, 0],
  soft: ['sine', 0.16, 2, 0.02, 0.02, 0.2, 2200, 0], round: ['sine', 0.38, 2, 0.12, 0.008, 0.18, 1200, 0], pad: ['triangle', 0.05, 1.003, 0.05, 0.5, 0.6, 900, 0],
};
function voice(ac, out, name, midi, t, dur, vol) {
  const [type, lv, ratio, lv2, atk, ring, cut, vib] = VOICES[name], f = 440 * Math.pow(2, (midi - 69) / 12), end = t + dur + ring;
  const g = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cut; lp.Q.value = 0.3; g.connect(lp); lp.connect(out);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + atk);
  const held = vib > 0 || name === 'pad';      // blown and pad sounds hold their level; plucked and struck ones fade from the start
  if (held) { g.gain.setValueAtTime(vol, Math.max(t + atk, t + dur - 0.02)); g.gain.linearRampToValueAtTime(0, end); } else g.gain.setTargetAtTime(0, t + atk, (dur + ring) / 5);
  [[1, lv], [ratio, lv2]].forEach(([r, l], i) => {
    const o = ac.createOscillator(), og = ac.createGain(); o.type = i ? 'sine' : type; o.frequency.value = f * r; og.gain.value = l;
    if (vib) { const w = ac.createOscillator(), wg = ac.createGain(); w.frequency.value = 5; wg.gain.value = vib; w.connect(wg); wg.connect(o.detune); w.start(t); w.stop(end + 0.05); }
    o.connect(og); og.connect(g); o.start(t); o.stop(end + 0.05);
  });
}
// drum: [start Hz, end Hz, length, level] for the skin, then the same kind of list for a puff of noise [filter Hz, length, level]
const DRUM = {
  k: [[120, 48, 0.16, 0.5]], s: [[210, 150, 0.08, 0.14], [1800, 0.08, 0.1]], S: [null, [5200, 0.05, 0.045]], c: [[330, 260, 0.13, 0.2]], C: [[215, 165, 0.18, 0.26]],
  w: [[880, 820, 0.05, 0.11]], t: [[1320, 1250, 0.035, 0.09]], T: [[125, 70, 0.26, 0.42]], b: [[4200, 4150, 0.06, 0.025], [6500, 0.05, 0.03]],
};
function drum(ac, out, nbuf, d, t) {
  const [skin, puff] = d;
  if (skin) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(skin[0], t); o.frequency.exponentialRampToValueAtTime(skin[1], t + skin[2]); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(skin[3], t + 0.002); g.gain.setTargetAtTime(0, t + 0.002, skin[2] / 3); o.connect(g); g.connect(out); o.start(t); o.stop(t + skin[2] * 2); }
  if (puff) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nbuf; f.type = 'bandpass'; f.frequency.value = puff[0]; f.Q.value = 0.8; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(puff[2], t + 0.006); g.gain.setTargetAtTime(0, t + 0.006, puff[1] / 3); s.connect(f); f.connect(g); g.connect(out); s.start(t, (t * 0.37) % 1); s.stop(t + puff[1] * 2.5); }
}
const tuneStep = name => 30 / TUNES[name].bpm;      // seconds per eighth note
function playTune(ac, out, nbuf, name, step, t) {   // schedules everything that starts on this eighth note
  const M = TUNES[name], n = M.bar || 8, sp = tuneStep(name), bar = Math.floor(step / n), si = step % n, sec = [M.a, M.a2, M.b, M.a2][Math.floor(bar / 4) % 4], round = Math.floor(bar / 16);
  if (M.swing && si % 2) t += sp * M.swing;
  const root = +sec[0][bar % 4], line = sec[1 + bar % 4], N = d => M.key + M.scale[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
  const low = root > 3 ? root - 7 : root;           // keep chords and bass in one comfortable register
  const c = line[si]; if (c !== '.' && c !== '-') { let k = 1; while (line[si + k] === '-') k++; voice(ac, out, M.lead[round % 2], N(parseInt(c, 36)) + (M.key < 58 ? 12 : 0), t, sp * k * 0.9, 1); }
  const b = M.bass[si]; if (b !== '.') voice(ac, out, M.bassI, N(low + (b === 'f' ? 4 : b === 'o' ? 7 : 0)) - 12 - (M.key > 61 ? 12 : 0), t, sp * 0.9, 1);
  const x = M.comp[si]; if (x === 'x') [0, 2, 4].forEach((d, i) => voice(ac, out, M.compI, N(low + d), t + i * 0.014, sp * 0.6, 0.8)); else if (x !== '.') voice(ac, out, M.compI, N(low + [0, 2, 4, 7][+x]), t, sp, 0.9);
  if (M.pad && si === 0) [0, 2, 4].forEach(d => voice(ac, out, 'pad', N(low + d), t, sp * n * 0.9, M.pad));
  const d = DRUM[M.drums[si]]; if (d) drum(ac, out, nbuf, d, t);
}
