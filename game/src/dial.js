'use strict';
// ---------- two-tap timing dial: tap 1 = power, tap 2 = direction (driver, iron, wedge; putts skip it) ----------
const tri = (t, T) => { const k = ((t / T) % 2 + 2) % 2; return k < 1 ? k : 2 - k; };      // 0 -> 1 -> 0 -> ...
// putt difficulty ramps with distance (game yards): f = 0 at y0 and 1 at y1, shaped by curve.
// a = values at f 0 (short putts), b = values at f 1 (longest putts): needle period T, power zone width, straight zone half width, worst miss angle
const PUTT = { y0: 1.0, y1: 14, curve: 0.5, t0a: 0.9, t0b: 0.4, t1a: 0.85, t1b: 0.38, pwa: 0.045, pwb: 0.008, zda: 0.07, zdb: 0.02, ma: 16, mb: 45 };
const DIAL_ZD = [0.09, 0.11, 0.13];       // half width of the straight zone (fraction of the track) by club

function startDial(p, power, dir) {
  const h = G.hole, b = p.ball, ci = p.club, lie = lieAt(h, b.x, b.y), isP = ci === 3;
  const gf = activeGifts(p), jit = gf.includes('jitter') ? 1.6 : 1, has = k => gf.includes(k);
  const FAST = 1.2;             // every needle sweeps 20% faster than before
  const A = archOf(p), zoneMul = (has('power') ? 2.4 : 1) * (has('shaky') ? 0.35 : 1), zdMul = (has('steady') ? 2 : 1) * (has('wobble') ? 0.4 : 1) * A.zd;
  let T0, T1, zonePw, zd, maxMiss, cap = 1, yd = 0;
  if (!isP) {
    T0 = 0.95 / (jit * FAST); T1 = [0.82, 0.92, 1.0][ci] * (1.12 - 0.3 * power) / (jit * FAST);
    cap = 1.25;                                    // the power track runs past 100%: tap out there and you top the ball
    zonePw = 0.045 / cap * zoneMul;
    zd = DIAL_ZD[ci] * (1.2 - 0.4 * power) / Math.sqrt(lie.er[ci]) * zdMul;
    maxMiss = shotErr(h, b, ci, power) * 4.2;       // a fully mistimed direction tap misses very wide
  } else {
    // putts: the longer the putt the faster the needles, the smaller the zones and the wider the miss
    yd = predictShot(h, p, 3, power, dir).dist * YPU;
    const f = Math.pow(clamp((yd - PUTT.y0) / (PUTT.y1 - PUTT.y0), 0, 1), PUTT.curve), silk = has('silk');
    cap = clamp(power * 1.7 + 0.12, 0.3, 1);        // the power track only spans a little past what you want, so short putts are forgiving
    T0 = lerp(PUTT.t0a, PUTT.t0b, f) * (silk ? 1.4 : 1) * A.pslow / jit; T1 = lerp(PUTT.t1a, PUTT.t1b, f) * (silk ? 1.4 : 1) * A.pslow / jit;
    zonePw = lerp(PUTT.pwa, PUTT.pwb, f) * zoneMul * (silk ? 2 : 1) * A.pzone;
    zd = lerp(PUTT.zda, PUTT.zdb, f) * zdMul * (silk ? 1.6 : 1) * A.pzd / A.zd;
    maxMiss = lerp(PUTT.ma, PUTT.mb, f) * (silk ? 0.5 : 1);
  }
  G.dial = {
    phase: 0, t: -0.1, club: ci, dir, target: power, cap, tf: power / cap, yd, pwr: null, T0, T1, off: Math.random() * 2 * T1,
    zonePw, zd: clamp(zd, 0.03, 0.4), maxMiss, pwOk: false, x: 0, msg: '', msgT: 0,
  };
  G.drag = null; G.aimPred = null; G.showHint = false; setState('dial'); Snd.tick();
}
function dialNeedle(D) {       // 0..1 for the power track, -1..1 for the direction track
  if (D.phase === 0) return tri(Math.max(0, D.t), D.T0);
  return 2 * tri(Math.max(0, D.t) + D.off, D.T1) - 1;
}
function updateDial(dt) {
  const D = G.dial; if (!D) { setState('aim'); return; }
  D.t += dt; if (D.msgT > 0) D.msgT -= dt;
}
function dialCancel() { G.dial = null; G.drag = null; setState('aim'); Snd.pop(); toast('SHOT CANCELLED', '#ffb4a0'); }
function dialTap() {
  const D = G.dial; if (!D || G.state !== 'dial') return;
  if (D.t < (D.phase === 0 ? 0.25 : 0.15)) return;      // ignore the tap that let go of the pull-back
  const u = dialNeedle(D);
  if (D.phase === 0) {
    D.pwOk = Math.abs(u - D.tf) <= D.zonePw;
    D.pwr = clamp(D.pwOk ? D.target : u * D.cap, 0.05, 1);
    if (D.club < 3 && !D.pwOk && u * D.cap > 1.0) {      // went past 100%: topped shot, no direction tap needed
      const p0 = cur(), dl = { errDeg: (Math.random() - 0.5) * 16, maxErr: D.maxMiss, pure: false, topped: true };
      Snd.tick(); G.dial = null; G.aimPred = null; startSwing(p0, 0.3, D.dir, dl); return;
    }
    D.phase = 1; D.t = -0.25; Snd.lock(D.pwOk);
    D.msg = D.pwOk ? 'POWER ON!' : (u < D.tf ? 'A BIT SOFT' : 'A BIT HARD'); D.msgT = 0.9;
    G.aimPred = null; return;
  }
  const ax = Math.abs(u), straight = ax <= D.zd;
  const errDeg = straight ? 0 : -Math.sign(u) * ((ax - D.zd) / (1 - D.zd)) * D.maxMiss;     // needle left = hook (+), right = slice (-)
  const p = cur(), power = D.pwr, dir = D.dir;
  const dl = { errDeg, maxErr: D.maxMiss, pure: straight && D.pwOk };
  Snd.lock(straight); G.dial = null; G.aimPred = null;
  startSwing(p, power, dir, dl);
}

function drawDial() {
  if (G.state !== 'dial' || !G.dial) return;
  const D = G.dial, p = cur(), C = CLUBS[D.club];
  UI.rects.push({ id: 'dialblock', x: 0, y: 0, w: W, h: H, fn: () => {} });
  const X0 = 14, X1 = 166, TW = X1 - X0, TY = 232, TH = 12, PY = 206;
  panel(6, PY, 168, 66, 'rgba(255,244,224,.96)');
  button('dialx', 150, PY + 3, 20, 12, 'X', dialCancel, { fill: '#ffb4a0' });
  const u = dialNeedle(D);
  drawText(D.phase === 0 ? 'TAP 1  POWER' : 'TAP 2  DIRECTION', 11, PY + 5, { col: NAVY });
  drawText(`${C.name}${G.players.length > 1 ? '  P' + (p.id + 1) : ''}${D.phase === 1 ? '  POWER ' + Math.round(D.pwr * 100) + '%' : ''}`, 11, PY + 15, { col: '#8a6bb0' });
  // track
  ctx.fillStyle = NAVY; ctx.fillRect(X0 - 1, TY - 1, TW + 2, TH + 2);
  if (D.phase === 0) {
    for (let x = 0; x < TW; x++) { const pw = x / TW * D.cap; ctx.fillStyle = pw > 1.0 ? (((x >> 2) & 1) ? '#7a2540' : '#a03355') : pw < 0.5 ? '#5fbf7a' : pw < 0.8 ? '#ffe278' : '#ff5c7a'; ctx.fillRect(X0 + x, TY, 1, TH); }
    if (D.cap > 1) {
      const ox = X0 + TW / D.cap; ctx.fillStyle = NAVY; ctx.fillRect(Math.round(ox), TY - 2, 1, TH + 4);
      drawText('TOPPED', (ox + X1) / 2, TY + 2, { al: 'c', col: '#fff' });
    }
    ctx.fillStyle = 'rgba(43,45,66,.35)'; ctx.fillRect(X0, TY, TW, 3);
    const tx = X0 + D.tf * TW, zw = D.zonePw * TW;
    ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(tx - zw), TY, Math.round(zw * 2) + 1, TH);
    ctx.fillStyle = NAVY; ctx.fillRect(Math.round(tx) - 1, TY - 4, 3, TH + 8);
    drawText(D.club === 3 ? 'PUTT ' + Math.round(D.yd) + ' YD' : 'WANT ' + Math.round(D.target * 100) + '%', clamp(tx, X0 + 22, X1 - 30), TY + TH + 4, { al: 'c', col: NAVY });
  } else {
    const cx = X0 + TW / 2, zw = D.zd * TW / 2 * 2;
    ctx.fillStyle = '#ff7a8a'; ctx.fillRect(X0, TY, TW, TH);
    ctx.fillStyle = '#ffd978'; ctx.fillRect(Math.round(cx - zw * 1.9), TY, Math.round(zw * 3.8), TH);
    ctx.fillStyle = '#5fe08a'; ctx.fillRect(Math.round(cx - zw), TY, Math.round(zw * 2), TH);
    ctx.fillStyle = 'rgba(43,45,66,.3)'; ctx.fillRect(X0, TY, TW, 3);
    ctx.fillStyle = NAVY; ctx.fillRect(Math.round(cx) - 1, TY - 3, 3, TH + 6);
    drawText('HOOK', X0, TY + TH + 4, { col: '#b04060' }); drawText('SLICE', X1, TY + TH + 4, { al: 'r', col: '#b04060' });
    drawText('STRAIGHT', cx, TY + TH + 4, { al: 'c', col: '#2c8a50' });
  }
  // needle
  const nx = D.phase === 0 ? X0 + u * TW : X0 + (u + 1) / 2 * TW, frozen = D.t < 0;
  ctx.fillStyle = NAVY; ctx.fillRect(Math.round(nx) - 2, TY - 5, 5, TH + 10);
  ctx.fillStyle = frozen ? '#9fe0ff' : '#fff'; ctx.fillRect(Math.round(nx) - 1, TY - 4, 3, TH + 8);
  ctx.fillStyle = NAVY; ctx.beginPath(); ctx.moveTo(nx - 4, TY - 9); ctx.lineTo(nx + 4, TY - 9); ctx.lineTo(nx, TY - 4); ctx.fill();
  if (D.msgT > 0) drawText(D.msg, 166, PY + 24, { al: 'r', col: D.pwOk ? '#2c8a50' : '#b04060', a: Math.min(1, D.msgT * 3) });
  else drawText('TAP ANYWHERE!', 90, PY + 54, { al: 'c', col: NAVY, a: 0.6 + 0.4 * Math.sin(G.t * 9) });
}
