'use strict';
// ---------- characters & sprite helpers ----------
const CHARS = {
  mochi: { name: 'MOCHI', col: '#ff7aa8', quip: 'SOFT + SALTY' },
  waffle: { name: 'WAFFLE', col: '#ffd24a', quip: 'EXTRA SYRUP' },
  pickle: { name: 'PICKLE', col: '#6cd06a', quip: 'SOUR LOSER' },
  bao: { name: 'BAO', col: '#6aa8ff', quip: 'STEAMED UP' },
};
const CHAR_IDS = ['mochi', 'waffle', 'pickle', 'bao'];
function pnm(i) { return (G.sel && G.sel[i] && CHARS[G.sel[i]]) ? CHARS[G.sel[i]].name : (G.players && G.players[i]) ? G.players[i].name : 'P' + (i + 1); }   // a player's label = the golfer they picked
const ANIM_ROW = { idle: 0, swing: 1, facepalm: 2, flipoff: 3, moon: 4, krump: 5 };
const ANIM_N = { idle: 2, swing: 4, facepalm: 4, flipoff: 4, moon: 4, krump: 8 };
const ANIM_FPS = { idle: 2.2, swing: 6, facepalm: 5, flipoff: 6, moon: 6, krump: 10 };
function miniDraw(ch, anim, fr, sx, sy, flip) {      // feet at sx,sy
  const im = IMG['mini_' + ch], row = ANIM_ROW[anim];
  if (flip) { ctx.save(); ctx.translate(Math.round(sx), 0); ctx.scale(-1, 1); ctx.drawImage(im, fr * 56, row * 56, 56, 56, -28, Math.round(sy) - 40, 56, 56); ctx.restore(); }
  else ctx.drawImage(im, fr * 56, row * 56, 56, 56, Math.round(sx) - 28, Math.round(sy) - 40, 56, 56);
}
function bigDraw(ch, anim, fr, sx, sy, sc = 1, flip = false) {   // feet at sx,sy
  const im = IMG['big_' + ch], row = ANIM_ROW[anim];
  ctx.save(); ctx.translate(Math.round(sx), Math.round(sy)); if (flip) ctx.scale(-1, 1);
  ctx.drawImage(im, fr * 80, row * 80, 80, 80, -40 * sc, -56 * sc, 80 * sc, 80 * sc); ctx.restore();
}
const animFrame = (anim, t) => Math.floor(t * ANIM_FPS[anim]) % ANIM_N[anim];

// ---------- game state ----------
const G = {
  camFree: false, zoomT: 1, state: 'boot', stateT: 0, t: 0, mode: 1, sel: [null, null, null], archSel: [null, null, null], ballSel: [null, null, null], selPhase: 'golfer', selStep: 0, players: [], cur: 0, holeIdx: 0, hole: null,
  weathers: [], drag: null, shake: 0, hold: 0, slow: 1, emote: null, banner: null, paused: false, showHint: true,
  flightT: 0, wait: 0, toast: null, firstShot: true, honor: 0, lastPopT: -9, best: null, card: null, final: null,
  world: null, holes: [], bests: {}, wscroll: 0, scout: false, pan: null, aimPred: null,
};
const worldKey = w => 'gg_best_' + w.id;
function loadBests() { for (const w of WORLDS) { try { const v = JSON.parse(localStorage.getItem(worldKey(w)) || 'null'); if (v != null) G.bests[w.id] = v; } catch (e) {} } }
function buildWorlds() {
  // world 0 = the original three holes; then the ten themed worlds; then a random mix
  const out = [{ id: 'classic', name: 'CLASSIC COURSE', col: '#9be39b', blurb: 'THE ORIGINAL 3', holes: [0, 1, 2] }];
  DATA.worlds.forEach((w, i) => {      // 9 holes per world, 3 of each par, played as 3-4-5, 3-4-5, 3-4-5
    const hs = DATA.courses.map((c, k) => [c, k]).filter(([c]) => c.world === i), by = p => hs.filter(([c]) => c.par === p).map(([, k]) => k), a = by(3), b = by(4), c5 = by(5), ord = [];
    for (let j = 0; j < Math.max(a.length, b.length, c5.length); j++) for (const L of [a, b, c5]) if (L[j] !== undefined) ord.push(L[j]);
    out.push({ ...w, holes: ord });
  });
  out.push({ id: 'mix', name: 'SURPRISE MIX', col: '#ffe278', blurb: '5 RANDOM HOLES', holes: [], mix: true });
  return out;
}
const WORLDS = buildWorlds();
const cur = () => G.players[G.cur];
function setState(s) { G.state = s; G.stateT = 0; }
const abbr = d => d <= -3 ? 'ALB' : d === -2 ? 'EAG' : d === -1 ? 'BIR' : d === 0 ? 'PAR' : d === 1 ? 'BOG' : d === 2 ? 'DBL' : 'TRP';

function newPlayer(i, ch, arch, bt) {
  return { id: i, ch, arch: arch || 'balanced', bt: bt || 'standard', name: CHARS[ch].name, col: CHARS[ch].col, ball: newBall(0, 0), strokes: 0, done: false, club: 1, scores: [], terms: [], total: 0,
    g: { x: 0, y: 0, flip: false, walk: null, swing: null, emote: null, fxT: 0 } };
}
function startRound() {
  G.players = []; for (let i = 0; i < G.mode; i++) G.players.push(newPlayer(i, G.sel[i], G.archSel[i], G.ballSel[i]));
  const W = G.world;
  G.holes = W.mix ? pickMix() : W.holes.slice();
  const all = ['sunny', 'cloudy', 'windy', 'rainy']; G.weathers = [];
  for (let i = 0; i < G.holes.length; i++) { let w; do { w = pick(all); } while (i && w === G.weathers[i - 1]); G.weathers.push(w); }
  G.best = G.bests[W.id] != null ? G.bests[W.id] : null;
  G.holeIdx = 0; G.honor = 0; G.firstShot = true; G.active = G.players.map(() => []); G.mullUsed = G.players.map(() => false); G.gift = null;
  startHole(0);
}
function pickMix() {
  const ids = DATA.courses.map((c, i) => i); const out = [];
  while (out.length < 5) { const i = pick(ids); if (!out.includes(i)) out.push(i); }
  return out;
}
function startHole(idx) {
  G.holeIdx = idx; G.hole = (G.trapHole && G.trapHole.idxn === idx) ? G.trapHole : makeHole(G.holes[idx], G.weathers[idx], idx + 1);
  const h = G.hole; h.traps = (G.trapSet && G.trapSet.idx === idx) ? G.trapSet.traps : []; G.trapHole = null; G.trapSet = null; FX.length = 0; POPS.length = 0;
  Object.assign(IMGI, h.spec.img); G.mapOpen = false; G.mapPt = null; G.scout = false; G.pan = null; G.aimPred = null; CAM.z = 1; G.zoomT = 1; G.camFree = false;
  { const [cx, cy] = camFocus(h.hole[0], h.hole[1], gH(h, h.hole[0], h.hole[1]), 90, 150); CAM.x = cx; CAM.y = cy; clampCam(); }
  G.players.forEach((p, i) => {
    p.ball = newBall(h.tee[0], h.tee[1]); p.strokes = 0; p.done = false; p.g.emote = null; p.g.swing = null; p.g.walk = null;     // every player tees off from the very same spot
    placeGolfer(p, true, i === 1);
    p.club = 0;
  });
  G.cur = G.honor; G.emote = null; G.drag = null; G.banner = null;
  setState('intro'); Snd.ambience(h.weather, h.mph); Snd.music(holeWorldId(h)); Snd.whoosh();
}
function golferSpot(h, b, preferFlip, slot) {
  const dx = slot === 2 ? 1.9 : 0.95;
  const L = [b.x - dx, b.y - 0.02], R = [b.x + dx, b.y - 0.02];
  if (slot !== undefined) preferFlip = slot === 1;
  const okp = q => { const c = cellAt(h, q[0], q[1]); return c !== '#' && !isHaz(c) && cellAt(h, q[0] - 0.3, q[1]) !== '#' && cellAt(h, q[0] + 0.3, q[1]) !== '#'; };
  const order = preferFlip ? [[R, true], [L, false]] : [[L, false], [R, true]];
  for (const [q, f] of order) if (okp(q)) return [q[0], q[1], f];
  return [L[0], L[1], false];
}
function placeGolfer(p, instant, preferFlip) {
  const h = G.hole, g = p.g;
  const [x, y, f] = golferSpot(h, p.ball, preferFlip !== undefined ? preferFlip : g.flip, G.players.length > 1 && p.strokes === 0 ? p.id : undefined);
  if (instant) { g.x = x; g.y = y; g.flip = f; g.walk = null; return; }
  const d = Math.hypot(x - g.x, y - g.y);
  if (d < 0.05) { g.flip = f; return; }
  g.walk = { fx: g.x, fy: g.y, tx: x, ty: y, t: 0, dur: clamp(d * 0.16, 0.35, 1.0), flipTo: f };
}
function walkTo(p, x, y, flip) { const g = p.g, d = Math.hypot(x - g.x, y - g.y); g.walk = { fx: g.x, fy: g.y, tx: x, ty: y, t: 0, dur: clamp(d * 0.16, 0.35, 1.0), flipTo: flip }; }

// ---------- camera ----------
function camFocus(x, y, z, sx, sy) {      // camera corner that puts a world point at screen (sx, sy)
  return [IMGI.w / 2 + (x - IMGI.cx) * 20 - sx, IMGI.h / 2 - ((y - IMGI.ty) * SIN + z * COS) * 20 - sy];
}
function clampCam() {
  const mx = IMGI.w - W, my = IMGI.h - H;
  // a little slack past the picture's edge shows open sky, so the ball can still sit mid-screen near the rim
  CAM.x = clamp(CAM.x, Math.min(-50, mx / 2), Math.max(mx + 50, mx / 2)); CAM.y = clamp(CAM.y, -70, Math.max(my + 120, my / 2));
}
const ZMIN = 0.55, ZMAX = 1.7;
const has3D = () => typeof R3 !== 'undefined' && R3.ok;
const SAFE_TOP = 104, SAFE_BOT = 262;            // the part of the screen clear of the top HUD and the cancel circle: the ball and the landing ring stay inside it
const camSY = fit => 160 + ((fit ? (SAFE_TOP + SAFE_BOT) / 2 : 168) - 160) / CAM.z;      // unzoomed screen row that lands on the focus point (middle of the safe window while pulling back)
function zoomBy(f, mx, my) {
  if (!has3D() || G.state !== 'aim' || G.mapOpen || G.paused) return;
  const k = CAM.z, k2 = clamp(k * f, ZMIN, ZMAX); if (k2 === k) return;
  CAM.x += (mx - 90) * (1 / k - 1 / k2); CAM.y += (my - 160) * (1 / k - 1 / k2);      // keep the point under the fingers where it is
  CAM.z = k2; G.zoomT = k2; if (G.scout) G.camFree = true; clampCam();
}
function updateCam(dt) {
  const h = G.hole; if (!h) return;
  if (!has3D()) { CAM.z = 1; G.zoomT = 1; }
  if (G.state === 'intro') {   // fly from the flag back to the tee
    const u = ease(clamp((G.stateT - 0.25) / 1.9, 0, 1));
    const [ax, ay] = camFocus(h.hole[0], h.hole[1], gH(h, h.hole[0], h.hole[1]), 90, 150), [bx, by] = camFocus(h.tee[0], h.tee[1], 0, 90, 168);
    CAM.x = lerp(ax, bx, u); CAM.y = lerp(ay, by, u); CAM.z = 1; clampCam(); return;
  }
  if (G.pan || (G.scout && G.camFree && G.state === 'aim')) { clampCam(); return; }
  if (!['aim', 'swing', 'flight', 'settle', 'walk'].includes(G.state)) return;
  const p = cur(), b = p.ball; let fx = b.x, fy = b.y, fz = b.z + gH(h, b.x, b.y), k = 5, zt = Math.min(CAM.z, 1);
  if (G.state === 'aim') {
    zt = G.zoomT;
    const pr = G.drag && G.aimPred;
    if (pr) {
      // pulling back: frame the ball AND the landing ring inside the safe window, zooming out when the shot is too long to fit
      fx = (b.x + pr.land[0]) / 2; fy = (b.y + pr.land[1]) / 2; fz = gH(h, fx, fy); k = 7;
      const vy = Math.abs(pr.land[1] - b.y) * SIN * 20, vx = Math.abs(pr.land[0] - b.x) * 20;
      zt = Math.min(zt, vy > 1 ? (SAFE_BOT - SAFE_TOP) / vy : ZMAX, vx > 1 ? 150 / vx : ZMAX);
    } else { const dx = h.hole[0] - b.x, dy = h.hole[1] - b.y, d = Math.hypot(dx, dy) || 1, m = Math.min(2.6, d * 0.2); fx += dx / d * m; fy += dy / d * m; }
  } else if (G.state === 'flight') k = 9;
  const f = Math.min(1, dt * k);
  CAM.z += (clamp(zt, ZMIN, ZMAX) - CAM.z) * Math.min(1, dt * 8);
  const [tx, ty] = camFocus(fx, fy, fz, 90, camSY(G.state === 'aim' && !!(G.drag && G.aimPred)));
  CAM.x += (tx - CAM.x) * f; CAM.y += (ty - CAM.y) * f; clampCam();
}

// ---------- shot flow ----------
function calcRanges(p) {
  const h = G.hole, b = p.ball, dir = Math.atan2(h.hole[1] - b.y, h.hole[0] - b.x);
  p.ranges = CLUBS.map((C, i) => { const r = predictShot(h, p, i, 1, dir); return r.dist; });
}
function autoClub(p) {
  calcRanges(p);
  const h = G.hole, b = p.ball, d = Math.hypot(h.hole[0] - b.x, h.hole[1] - b.y), cell = cellAt(h, b.x, b.y);
  let pick = p.ranges.indexOf(Math.max(...p.ranges));
  for (const i of [3, 2, 1, 0]) if (p.ranges[i] >= d * 0.95) { pick = i; break; }
  if (cell === 's' || cell === 'm') pick = Math.max(pick, d < p.ranges[2] ? 2 : 1);
  if (d < 1.3 && cell !== 's' && cell !== 'm' && cell !== 'r') pick = 3;
  p.club = pick;
}
function beginAim() {
  const p = cur(); setState('aim'); G.drag = null; p.shape = 0; applyMod(p); autoClub(p); G.aimPred = null; G.scout = true; G.camFree = false; G.pan = null; G.zoomT = 1;
  if (G.players.length > 1) { Snd.ding(); toast(`${p.name}'S TURN`, p.col); }
}
function toast(text, col) { G.toast = { text, col: col || YEL, t: 0 }; }
function aimInfo() {
  if (G.state === 'dial' && G.dial) return { dir: G.dial.dir, power: G.dial.pwr != null ? G.dial.pwr : G.dial.target, len: 0 };
  const d = G.drag; if (!d) return null;
  const dxw = (d.x - d.sx) / 20, dyw = -(d.y - d.sy) / (20 * SIN);
  const len = Math.hypot(dxw, dyw), power = clamp(len / 3.2, 0, 1);
  return { dir: Math.atan2(-dyw, -dxw), power, len };
}
function startSwing(p, power, dir, dial) {
  const club = p.club;
  const tImp = 0.16 + 0.1 + 0.22 * power;
  p.g.swing = { t: 0, tImp, launched: false, power, dir, club, dial, bx: p.ball.x, by: p.ball.y };
  p.g.walk = null; p.g.emote = null;
  // golfer faces the ball: flip depends on which side
  setState('swing'); Snd.swoosh(power); G.drag = null; G.showHint = false;
}
function emoteRequest(anim, pri) { if (!G.emote || G.emote.pri < pri) G.emote = { anim, pri }; }
function popAt(text, kind, x, y, z = 0.6, o) { const [sx, sy] = proj(x, y, z + gH(G.hole, x, y)); pop(text, sx, sy - 6, kind, o); G.lastPopT = G.t; }
function doLaunch(p, s) {
  const h = G.hole, b = p.ball, C = CLUBS[s.club];
  applyMod(p); p.pre = { x: b.x, y: b.y, strokes: p.strokes }; p.strokes++; G.emote = null; G.sunkInfo = null;
  const r = launchBall(h, p, s.club, s.power, s.dir, s.dial);
  s.launched = true; G.flightT = 0; G.landed = false;
  setState('flight');
  Snd.hit(C.id, s.power); G.hold = 0.06 + 0.04 * s.power; G.shake = 1.2 + s.power * 2.4;
  puff(b.x, b.y); burst(b.x, b.y, 0.2, 4, 'sparkle_0', 2);
  if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
  const gp = proj(p.g.x, p.g.y, 1.9 + gH(h, p.g.x, p.g.y));
  if (s.dial && s.dial.topped) { pop('TOPPED IT!', gp[0], gp[1], 'bad'); emoteRequest('facepalm', 3); }
  else if (C.id === 'putter') { if (s.dial && s.dial.pure && s.power > 0.4) pop('SMOOTH ROLL!', gp[0], gp[1], 'good'); }
  if (C.id !== 'putter' && !(s.dial && s.dial.topped)) {
    if (s.dial && s.dial.pure) { pop('PURE!', gp[0], gp[1], 'good'); }
    else if (s.power < 0.14) { pop('DUFFED IT!', gp[0], gp[1], 'bad'); emoteRequest('facepalm', 2); }
    else if (Math.abs(r.errDeg) > r.maxErr * 0.74) { pop(r.errDeg > 0 ? 'HOOK!' : 'SLICE!', gp[0], gp[1], 'bad'); }
    else if (C.id === 'driver' && s.power > 0.62) { pop('FORE!', gp[0], gp[1], 'neutral'); }
  }
  G.lastShot = { club: C.id, power: s.power };
}

// ---------- physics events -> sounds, pops, emotes ----------
function evt(name, d) {
  if (PRED) return;
  const p = cur(), h = G.hole; if (!p) return; const b = p.ball;
  const recentPop = G.t - G.lastPopT < 0.7;
  switch (name) {
    case 'wall': Snd.wall(); if (d.speed > 2.5) puff(d.x, d.y); break;
    case 'bounce': Snd.land(d.soft, holeWorldId(h)); if (!d.soft) puff(d.x, d.y); break;
    case 'landing': {
      const dist = Math.hypot(b.startX - d.x, b.startY - d.y);
      if (G.landed) break; G.landed = true;
      if (b.lofted && d.dHole < 1.5 && d.cell !== 's') { popAt('NICE SHOT!', 'good', d.x, d.y, 0.8); emoteRequest('krump', 1); Snd.good(); burst(d.x, d.y, 0.3, 5, 'star'); }
      else if (b.club === 'driver' && dist > 16.5) { popAt('LONG DRIVE!', 'good', d.x, d.y, 0.8); Snd.good(); }
      else if (b.club === 'wedge' && d.cell !== 's') popAt('CHIP SHOT!', 'neutral', d.x, d.y, 0.8);
      break;
    }
    case 'sand': Snd.sand(); puff(d.x, d.y); puff(d.x + .2, d.y); popAt('BUNKERED!', 'bad', d.x, d.y, 0.8); emoteRequest('facepalm', 2); break;
    case 'trap': Snd.trap(); burst(d.x, d.y, 0.5, 9, 'star', 3.4); fx({ x: d.x, y: d.y, z: 0, kind: 'ring', r0: 0.4, r1: 1.9, col: TRAPS[d.type].col, life: 0.55, lw: 2 }); popAt('GOTCHA!\nP' + (d.by + 1) + ' TRAP', 'bad', d.x, d.y, 0.9); G.shake = 2.2; break;
    case 'trapfx': Snd.boing(); burst(d.x, d.y, 0.3, 6, 'star', 2.6); break;
    case 'skip': splashFx(d.x, d.y); Snd.skip(); popAt('SKIP!', 'good', d.x, d.y, 0.7); break;      // disco ball skipping over water: no penalty, just a splash
    case 'splash': splashFx(d.x, d.y); Snd.splash(); popAt('SPLASH!\n+1 STROKE', 'bad', d.x, d.y, 0.9); emoteRequest('facepalm', 3); G.shake = 2; break;
    case 'ob': Snd.bad(); popAt('OUT OF\nBOUNDS! +1', 'bad', d.x, d.y, 0.9); emoteRequest('facepalm', 3); break;
    case 'spinner': Snd.ouch(); burst(d.x, d.y, 0.4, 7, 'star', 3.6); popAt('OUCH!', 'bad', d.x, d.y, 1.0); emoteRequest('flipoff', 4); G.shake = 3.2; G.hold = 0.07; break;
    case 'bumper': Snd.boing(); fx({ x: d.x, y: d.y, z: 0, kind: 'ring', r0: 0.7, r1: 1.8, col: '#ff9ec4', life: 0.45, lw: 2 }); burst(d.x, d.y, 0.9, 4, 'star', 2.4); if (!recentPop) popAt('BOING!', 'good', d.x, d.y, 1.8); G.shake = 1.6; break;
    case 'bonk': Snd.bonk(); Snd.chirp(); burst(d.x, d.y, 1.0, 6, 'star', 3); popAt('BONK!', 'bad', d.x, d.y, 1.4); emoteRequest('flipoff', 4); G.shake = 2.8; G.hold = 0.07; break;
    case 'snatch': Snd.snatch(); popAt('SNATCHED!', 'bad', d.x, d.y, 1.6); emoteRequest('facepalm', 3); break;
    case 'drop': Snd.chirp(); puff(d.x, d.y); break;
    case 'lipout': Snd.lipout(); popAt('LIP OUT!', 'bad', d.x, d.y, 0.7); burst(d.x, d.y, 0.3, 3, 'sparkle_1', 1.6); emoteRequest('facepalm', 1); break;
    case 'mud': Snd.mud(); puff(d.x, d.y); puff(d.x + .2, d.y); popAt('SPLAT!', 'bad', d.x, d.y, 0.8); emoteRequest('facepalm', 2); break;
    case 'burn': lavaFx(d.x, d.y); Snd.sizzle(); burst(d.x, d.y, 0.4, 7, 'anger', 2.4); popAt('TOASTY!\n+1 STROKE', 'bad', d.x, d.y, 0.9); emoteRequest('facepalm', 3); G.shake = 2; break;
    case 'hammer': Snd.wham(); burst(d.x, d.y, 0.4, 7, 'star', 3.6); popAt('WHAM!', 'bad', d.x, d.y, 1.0); emoteRequest('flipoff', 4); G.shake = 3.6; G.hold = 0.08; break;
    case 'portal': Snd.portal(); sparkleBurst(d.x, d.y, 0.4, 6); sparkleBurst(d.x2, d.y2, 0.4, 6); popAt('WARP!', 'good', d.x2, d.y2, 1.2); break;
    case 'vortex': Snd.vortex(); burst(d.x, d.y, 0.4, 8, 'sparkle_1', 3); popAt('SPAT OUT!', 'neutral', d.x, d.y, 1.2); G.shake = 1.6; break;
    case 'geyser': Snd.geyser(); splashFx(d.x, d.y); popAt('LAUNCHED!', 'good', d.x, d.y, 1.6); break;
    case 'mole': Snd.mole(); burst(d.x, d.y, 0.8, 5, 'star', 2.6); popAt('WHACK!', 'bad', d.x, d.y, 1.4); emoteRequest('flipoff', 3); G.shake = 2; break;
    case 'gate': Snd.gate(); if (d.speed > 1.5) { burst(d.x, d.y, 0.4, 4, 'star', 2.4); if (!recentPop) popAt('CLANK!', 'neutral', d.x, d.y, 1.1); } G.shake = 1.4; break;
    case 'walker': if (d.skin === 'penguin') { Snd.penguin(); popAt('WADDLE\nBONK!', 'bad', d.x, d.y, 1.0); } else { Snd.crab(); popAt('PINCHED!', 'bad', d.x, d.y, 1.0); } burst(d.x, d.y, 0.5, 5, 'star', 2.6); emoteRequest('flipoff', 3); G.shake = 2.4; G.hold = 0.06; break;
    case 'boost': Snd.boost(); burst(d.x, d.y, 0.3, 6, 'sparkle_0', 3); if (!recentPop) popAt('ZOOM!', 'good', d.x, d.y, 1.0); break;
    case 'sinkStart': Snd.sink(); G.sunkInfo = { air: d.air }; break;
  }
}

function penalty(p) {
  const b = p.ball; b.x = b.lastX; b.y = b.lastY; b.z = 0; b.vx = b.vy = b.vz = 0; b.state = 'rest'; b.grace = [];
  p.strokes++; shotDone(p, true);
}
function shotDone(p, pen) {
  const b = p.ball; b.state = 'rest'; b.vx = b.vy = 0; b.z = 0;
  const hh = G.hole;
  if (!pen && G.active && activeGifts(p).includes('gimme') && cellAt(hh, b.x, b.y) === 'g' && Math.hypot(hh.hole[0] - b.x, hh.hole[1] - b.y) <= 8 / YPU) {
    p.strokes++; b.x = hh.hole[0]; b.y = hh.hole[1]; popAt('GIMME!', 'good', b.x, b.y, 1.0); Snd.sink(); G.sunkInfo = { air: false };
    finishHolePlayer(p, 'sunk'); return;
  }
  if (p.strokes >= maxStrokes(G.hole.spec.par)) { finishHolePlayer(p, 'pick'); return; }
  const em = G.emote; G.emote = null;
  if (em) startEmote(p, em.anim, 1.5);
  G.wait = em ? 1.55 : 0.35; setState('settle');
  Snd.ambience(G.hole.weather, G.hole.mph);
}
// ---------- mulligan gift: one free redo ----------
function mullyOffer() { const p = cur(); return !!(p && !p.done && p.pre && G.active && activeGifts(p).includes('mully') && !G.mullUsed[p.id]); }
function mullyRedo() {
  const p = cur(), pr = p.pre, b = p.ball; if (!pr || G.state !== 'mully') return;
  G.mullUsed[p.id] = true; b.x = pr.x; b.y = pr.y; b.z = 0; b.vx = b.vy = b.vz = 0; b.state = 'rest'; b.grace = []; b.lastX = pr.x; b.lastY = pr.y;
  p.strokes = pr.strokes; p.pre = null; G.emote = null; Snd.pop(); toast('MULLIGAN!  SHOT UNDONE', '#ffd0a0');
  placeGolfer(p, false); setState('walk');
}
function mullyKeep() { if (G.state !== 'mully') return; Snd.click(); nextTurn(); }
function startEmote(p, anim, dur) {
  p.g.emote = { anim, t: 0, dur }; p.g.fxT = 0; p.g.walk = null;
  if (anim === 'facepalm') Snd.slap(); else if (anim === 'flipoff') Snd.beep(); else if (anim === 'krump') Snd.drums(6); else if (anim === 'moon') Snd.whoopee(); else if (anim === 'cheer') Snd.cheer();
}
function nextTurn() {
  const rem = G.players.filter(q => !q.done);
  if (!rem.length) { showCard(); return; }
  let nx = rem[0];
  if (rem.length > 1) { // farthest from the hole plays first; a tie goes to whoever is next in order from the honour
    const dist = q => Math.hypot(G.hole.hole[0] - q.ball.x, G.hole.hole[1] - q.ball.y), N = G.players.length, far = Math.max(...rem.map(dist));
    let tied = rem.filter(q => dist(q) >= far - 0.05);
    if (tied.length > 1 && tied.includes(cur())) tied = tied.filter(q => q !== cur());
    tied.sort((a, b) => ((a.id - G.honor + N) % N) - ((b.id - G.honor + N) % N));
    nx = tied[0];
  }
  G.cur = nx.id; placeGolfer(nx, false);
  setState('walk');
}

// terms
function holeTerm(strokes, par, pick_) {
  if (pick_) return { term: 'PICK UP!', sub: 'TOO MANY SWINGS!', kind: 'pick', anim: 'facepalm', d: strokes - par };
  const d = strokes - par;
  if (strokes === 1) return { term: 'HOLE IN ONE!', sub: 'UNREAL!! WHAT A LEGEND', kind: 'ace', anim: 'moon', d };
  if (d <= -3) return { term: 'ALBATROSS!', sub: 'ONE IN A MILLION', kind: 'ace', anim: 'moon', d };
  if (d === -2) return { term: 'EAGLE!', sub: 'SOARING HIGH!', kind: 'eagle', anim: 'krump', d };
  if (d === -1) return { term: 'BIRDIE!', sub: 'TWEET TWEET!', kind: 'birdie', anim: 'krump', d };
  if (d === 0) return { term: 'PAR', sub: 'NICE AND STEADY', kind: 'par', anim: 'idle', d };
  if (d === 1) return { term: 'BOGEY', sub: 'OOF. ONE OVER.', kind: 'bogey', anim: 'facepalm', d };
  if (d === 2) return { term: 'DOUBLE\nBOGEY', sub: 'THAT REALLY HURT', kind: 'dbl', anim: 'flipoff', d };
  return { term: 'TRIPLE\nBOGEY', sub: 'WHY, GOLF? WHY?', kind: 'dbl', anim: 'facepalm', d };
}
function finishHolePlayer(p, how) {
  const par = G.hole.spec.par, b = p.ball;
  p.done = true;
  const score = how === 'pick' ? maxStrokes(par) : p.strokes;
  const T = holeTerm(score, par, how === 'pick');
  p.scores[G.holeIdx] = score; p.terms[G.holeIdx] = how === 'pick' ? 'MAX' : (score === 1 ? 'ACE' : abbr(T.d)); p.total = p.scores.reduce((a, v) => a + (v || 0), 0);
  // little bonus tag
  let tag = '';
  if (how !== 'pick') {
    const dist = Math.hypot(b.startX - G.hole.hole[0], b.startY - G.hole.hole[1]);
    if (b.wallHits >= 2) tag = 'BANK SHOT!'; else if (b.club === 'putter' && dist > 5.5) tag = 'CLUTCH PUTT!';
    else if (b.club === 'putter' && dist < 0.9) tag = 'TAP IN!'; else if (b.lofted && score > 1) tag = 'CHIP IN!';
  }
  G.banner = Object.assign({ p, tag, t: 0, score, par }, T);
  setState('banner');
  const k = T.kind;
  if (k === 'ace') { Snd.ace(); confettiRain(70); Snd.confetti(); }
  else if (k === 'eagle') { Snd.eagle(); confettiRain(50); }
  else if (k === 'birdie') { Snd.birdie(); confettiRain(36); }
  else if (k === 'par') Snd.par(); else if (k === 'bogey') Snd.bogey(); else Snd.dbl();
  setTimeout(() => startEmote(p, T.anim, 99), 350);
  G.hole.holeFlash = 1;
}
function endBanner() {
  const p = G.banner.p; G.banner = null; FX.length = 0;
  p.g.emote = null;
  // celebrating golfer wanders to the cup side
  walkTo(p, G.hole.hole[0] + 1.1, G.hole.hole[1] - 0.5, false);
  if (G.players.every(q => q.done)) { showCard(); return; }
  nextTurn();
}
function showCard() {
  setState('card'); G.card = { t: 0 };
  Snd.ambienceOff();
}
function nextHoleOrFinal() {
  G.players.forEach(q => { q.g.emote = null; });
  if (G.holeIdx < G.holes.length - 1) {
    // honour: lowest score last hole plays first
    if (G.players.length > 1) { const sc = G.players.map(q => q.scores[G.holeIdx]), mn = Math.min(...sc); if (sc[G.honor] !== mn) G.honor = sc.indexOf(mn); }
    if (G.players.length > 1) startGifts(); else startHole(G.holeIdx + 1);
  } else showFinal();
}
function showFinal() {
  const tot = G.players.map(q => q.total), par = G.holes.reduce((a, i) => a + DATA.courses[i].par, 0);
  let winner = -1, winners = [];
  if (G.players.length > 1) { const mn = Math.min(...tot); winners = tot.map((t, i) => t === mn ? i : -1).filter(i => i >= 0); winner = winners.length === 1 ? winners[0] : -1; }
  let newBest = false;
  if (G.players.length === 1) { if (G.best == null || tot[0] < G.best) { G.best = tot[0]; newBest = true; if (!G.world.mix) { G.bests[G.world.id] = G.best; try { localStorage.setItem(worldKey(G.world), JSON.stringify(G.best)); } catch (e) {} } } }
  G.final = { tot, par, winner, winners, newBest };
  setState('final'); Snd.music('menu');
  const good = winner >= 0 || (G.players.length === 1 && tot[0] <= par + 1);
  if (good) { Snd.eagle(); confettiRain(60); } else Snd.bogey();
}

// ---------- per-frame update ----------
function updateGolfers(dt) {
  for (const p of G.players) {
    const g = p.g;
    if (g.swing) { g.swing.t += dt; if (g.swing.t >= g.swing.tImp && !g.swing.launched) { doLaunch(p, g.swing); } if (g.swing.t > g.swing.tImp + 0.55) g.swing = null; }
    if (g.walk) {
      const w = g.walk; w.t += dt; const u = clamp(w.t / w.dur, 0, 1), e = ease(u);
      g.x = lerp(w.fx, w.tx, e); g.y = lerp(w.fy, w.ty, e);
      if (Math.abs(w.tx - w.fx) > 0.2) g.flip = w.tx < w.fx;
      if (u >= 1) { g.flip = w.flipTo !== undefined ? w.flipTo : g.flip; g.walk = null; }
    }
    if (g.emote) {
      const e = g.emote; e.t += dt; g.fxT += dt;
      if (g.fxT > 0.3) {
        g.fxT = 0; const hx = g.x, hy = g.y;
        if (e.anim === 'facepalm') fx({ x: hx + rnd(.1, .5), y: hy, z: 1.9, vz: -0.8, vx: .2, name: 'sweat', life: 0.9 });
        else if (e.anim === 'flipoff') fx({ x: hx + (g.flip ? -.7 : .7), y: hy, z: 2.3, vz: 1, name: 'anger', life: 0.7 });
        else if (e.anim === 'krump') fx({ x: hx + rnd(-.6, .6), y: hy, z: 2.0, vz: 2, g: 3, name: pick(['star', 'heart']), life: 0.9 });
        else if (e.anim === 'moon') fx({ x: hx + rnd(-.5, .5), y: hy, z: 1.4, vz: 1.2, name: pick(['sparkle_0', 'sparkle_1', 'heart']), life: 0.8 });
      }
      if (e.t > e.dur) g.emote = null;
    }
  }
}
function updateFlight(dt) {
  const p = cur(), h = G.hole, b = p.ball;
  // slow-mo as the ball sneaks up on the cup
  const d = Math.hypot(h.hole[0] - b.x, h.hole[1] - b.y), sp = Math.hypot(b.vx, b.vy);
  const slowT = (d < 1.3 && b.z < 1.2 && sp < 6 && (b.state === 'roll' || b.state === 'air')) ? 0.45 : 1;
  G.slow += (slowT - G.slow) * Math.min(1, dt * 10);
  const sdt = dt * G.slow, n = Math.max(1, Math.ceil(sdt / 0.008));
  for (let i = 0; i < n; i++) { simulate(h, p, sdt / n); if (b.state !== 'air' && b.state !== 'roll' && b.state !== 'carried') break; }
  G.flightT += dt;
  if (G.flightT > 18 && (b.state === 'roll' || b.state === 'air')) { b.state = 'rest'; b.vx = b.vy = 0; b.z = 0; }
  // trail
  if ((b.state === 'air' || (b.state === 'roll' && sp > 4)) && Math.random() < 0.6) fx({ x: b.x, y: b.y, z: b.z + 0.2, kind: 'px', col: b.state === 'air' ? '#ffffff' : '#fff2b0', size: 2, life: 0.28, fade: true });
  if (b.state === 'sink') { b.sinkT += dt; if (b.sinkT > 0.62) { b.state = 'holed'; } }
  if (b.state === 'dead') { b.deadT += dt; if (b.deadT > 1.1) { penalty(p); return; } }
  if (b.state === 'rest') shotDone(p, false);
  else if (b.state === 'holed') {
    sparkleBurst(h.hole[0], h.hole[1], 0.3, 8); burst(h.hole[0], h.hole[1], 0.5, 8, 'star', 3.2);
    finishHolePlayer(p, 'sunk');
  }
}
function update(dt) {
  G.t += dt; G.stateT += dt;
  updateFX(dt);
  if (G.toast) { G.toast.t += dt; if (G.toast.t > 1.6) G.toast = null; }
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 14);
  if (G.paused || !G.hole) { if (G.state === 'title' || G.state === 'mode' || G.state === 'select' || G.state === 'world' || G.state === 'toons' || G.state === 'final') {} else return; }
  if (G.hold > 0) { G.hold -= dt; return; }
  const h = G.hole;
  if (h && !['title', 'mode', 'select', 'toons', 'world', 'final'].includes(G.state)) {
    if (G.state !== 'flight') simulate(h, null, dt);
    if (h.holeFlash > 0) h.holeFlash -= dt * 1.6;
    updateGolfers(dt);
  }
  if (G.banner) G.banner.t += dt;
  switch (G.state) {
    case 'intro': if (G.stateT > 2.5) { cur().g.walk = null; beginAim(); } break;
    case 'aim': break;
    case 'dial': updateDial(dt); break;
    case 'swing': break;
    case 'flight': updateFlight(dt); break;
    case 'settle': G.wait -= dt; if (G.wait <= 0) { if (mullyOffer()) { setState('mully'); Snd.ding(); } else nextTurn(); } break;
    case 'walk': { const p = cur(); if (p.g.walk) Snd.step(); else beginAim(); break; }
    case 'banner': if (G.banner && G.banner.t > 9) endBanner(); break;
    case 'card': G.card.t += dt; break;
  }
  updateCam(dt);
}

// ---------- input ----------
window.onPtrDown = (x, y, hitR) => {
  if (G.state === 'trap') { if (!hitR) { G.trapDrag = true; trapTap(x, y); } return; }
  if (G.state === 'dial') { if (hitR && hitR.id === 'dialblock') dialTap(); return; }
  if (G.mapOpen) { if (hitR && hitR.id !== 'mapblock') return; if (hitR) { G.mapDrag = true; mapTap(x, y); } return; }
  if (hitR) return;
  if (G.paused) return;
  if (G.state === 'aim' && G.scout) { G.pan = { sx: x, sy: y, cx: CAM.x, cy: CAM.y }; G.camFree = true; }
  else if (G.state === 'aim') { G.drag = { sx: x, sy: y, x, y }; G.showHint = false; Snd.tick(); }
  else if (G.state === 'gift') { if (G.gift && G.gift.step === 1 && G.gift.t > 2.1) { Snd.click(); finishGifts(); } }
  else if (G.state === 'banner' && G.banner && G.banner.t > 1.0) endBanner();
  else if (G.state === 'card' && G.card.t > 0.7) { Snd.click(); nextHoleOrFinal(); }
  else if (G.state === 'intro' && G.stateT > 0.5) { cur().g.walk = null; beginAim(); }
  else if (G.state === 'title') { Snd.click(); Snd.music('menu'); setState('mode'); }
};
window.onPtrMove = (x, y) => { if (G.state === 'trap') { if (G.trapDrag) trapTap(x, y); return; } if (G.mapOpen) { if (G.mapDrag) mapTap(x, y); return; } if (G.pan) { CAM.x = G.pan.cx - (x - G.pan.sx) / CAM.z; CAM.y = G.pan.cy - (y - G.pan.sy) / CAM.z; clampCam(); } else if (G.drag) { G.drag.x = x; G.drag.y = y; const a = aimInfo(), n = a ? Math.floor(a.power * 12) : 0; if (n !== G.drag.n) { G.drag.n = n; Snd.stretch(n / 12); } } };
window.onPtrUp = (x, y, hitR) => {
  G.trapDrag = false;
  if (G.pan) { G.pan = null; return; }
  if (G.state === 'aim' && G.drag) {
    G.drag.x = x; G.drag.y = y; const cancelled = overCancel(), a = aimInfo(); G.drag = null; G.aimPred = null;
    if (cancelled) { Snd.pop(); toast('SHOT CANCELLED', '#ffb4a0'); return; }
    if (a && a.power >= 0.07) { const p = cur(); startDial(p, a.power, a.dir); }
  }
};
window.onPinchStart = () => { G.pan = null; G.drag = null; G.aimPred = null; G.pinchZ = CAM.z; };
window.onPinch = (scale, mx, my) => { if (G.pinchZ == null) G.pinchZ = CAM.z; zoomBy(G.pinchZ * scale / CAM.z, mx, my); };
window.onWheelZoom = (f, mx, my) => zoomBy(f, mx, my);
function pickClub(i) { if (G.state === 'aim') { cur().club = i; G.drag = null; } }
