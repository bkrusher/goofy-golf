'use strict';
// ---------- icons ----------
const icoSpeaker = on => (cx, cy) => {
  ctx.fillStyle = NAVY; ctx.fillRect(cx - 5, cy - 2, 3, 4); ctx.fillRect(cx - 2, cy - 3, 1, 6); ctx.fillRect(cx - 1, cy - 4, 1, 8);
  if (on) { ctx.fillRect(cx + 1, cy - 2, 1, 4); ctx.fillRect(cx + 3, cy - 4, 1, 8); }
  else { ctx.fillStyle = '#e5344b'; for (let i = 0; i < 5; i++) { ctx.fillRect(cx + 1 + i, cy - 2 + i, 1, 1); ctx.fillRect(cx + 5 - i, cy - 2 + i, 1, 1); } }
};
const icoNote = on => (cx, cy) => {
  ctx.fillStyle = NAVY; ctx.fillRect(cx - 3, cy + 1, 3, 3); ctx.fillRect(cx - 1, cy - 4, 1, 6); ctx.fillRect(cx, cy - 4, 3, 1); ctx.fillRect(cx + 2, cy - 3, 1, 2);
  if (!on) { ctx.fillStyle = '#e5344b'; for (let i = 0; i < 9; i++) ctx.fillRect(cx - 4 + i, cy - 4 + i, 1, 1); }
};
const icoPause = (cx, cy) => { ctx.fillStyle = NAVY; ctx.fillRect(cx - 3, cy - 3, 2, 7); ctx.fillRect(cx + 1, cy - 3, 2, 7); };

function soundButtons(x, y) {
  button('mus', x, y, 14, 14, '', () => Snd.setMus(!Snd.S.mus), { fill: Snd.S.mus ? MINT : '#f0d9b5', icon: icoNote(Snd.S.mus) });
  button('sfx', x + 17, y, 14, 14, '', () => Snd.setSfx(!Snd.S.sfx), { fill: Snd.S.sfx ? MINT : '#f0d9b5', icon: icoSpeaker(Snd.S.sfx) });
}

// ---------- shared backgrounds ----------
function menuBackdrop(dt) {
  drawSky('sunny', G.t, 4);
  const bg = IMG.bg0, sw = 180, sh = 296;
  ctx.globalAlpha = 0.9; ctx.drawImage(bg, Math.max(0, Math.floor((bg.width - sw) / 2)), Math.max(0, Math.floor((bg.height - sh) / 2)), Math.min(sw, bg.width), Math.min(sh, bg.height), 0, 24, Math.min(sw, bg.width), Math.min(sh, bg.height)); ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,244,224,.28)'; ctx.fillRect(0, 0, W, H);
}
function rainbow(t, i) { return cycleCol(t, i); }   // the logo's pink/yellow/green/blue cycle

// ---------- title / mode ----------
function drawTitle(dt) {
  menuBackdrop(dt);
  const t = G.t;
  const logo = (s, y, sc, cols) => {
    const w = textW(s, sc) + (s.length - 1) * 0;
    let x = 90 - (s.length * 6 * sc - sc) / 2;
    for (let i = 0; i < s.length; i++) {
      const yy = y + Math.round(Math.sin(t * 3 + i * 0.9) * 3);
      drawText(s[i], x + i * 6 * sc, yy, { sc, col: cols[i % cols.length], ol: NAVY, sh: 'rgba(10,11,42,.5)' });
    }
  };
  logo('GOOFY', 28, 5, [PINK, YEL, MINT, '#6ab0f8', '#e49a51']);
  logo('GOLF', 74, 7, [YEL, PINK, MINT, '#6ab0f8']);
  // bouncing ball
  const bx = 90 + Math.sin(t * 1.4) * 70, by = 126 - Math.abs(Math.sin(t * 3)) * 22;
  ctx.fillStyle = 'rgba(10,11,42,.3)'; ctx.fillRect(Math.round(bx) - 4, 150, 9, 2);
  ctx.drawImage(IMG.ball, Math.round(bx) - 12, Math.round(by) - 12);
  // cast
  const anims = ['krump', 'moon', 'flipoff', 'facepalm'];
  CHAR_IDS.forEach((c, i) => {
    const an = anims[(Math.floor(t / 2.2) + i) % 4], x = 28 + i * 41, y = 214 + (i % 2) * 6;
    ctx.fillStyle = 'rgba(10,11,42,.3)'; ctx.fillRect(x - 10, y, 20, 3);
    miniDraw(c, an, animFrame(an, t + i * .37), x, y, i % 2 === 1);
  });
  if (G.state === 'title') {
    const a = 0.8 + 0.2 * Math.sin(t * 5);
    drawText('TAP TO START', 90, 252, { al: 'c', sc: 2, col: CREAM, ol: NAVY, sh: 'rgba(10,11,42,.5)', a });
    drawText('1-2 PLAYERS  *  ' + DATA.courses.length + ' HOLES', 90, 278, { al: 'c', col: NAVY });
  } else {
    button('p1', 30, 244, 120, 20, '1 PLAYER', () => { G.mode = 1; G.sel = [null, null]; G.selStep = 0; setState('select'); }, { sc: 2, fill: YEL });
    button('p2', 30, 270, 120, 20, '2 PLAYERS', () => { G.mode = 2; G.sel = [null, null]; G.selStep = 0; setState('select'); }, { sc: 2, fill: MINT });
  }
  soundButtons(5, 301);
}

// ---------- character select ----------
const TAGS = ['SOFT · SALTY', 'EXTRA SYRUP', 'SOUR LOSER', 'STEAMED UP'];
function drawSelect(dt) {
  menuBackdrop(dt);
  const step = G.selStep, who = G.mode === 2 ? `PLAYER ${step + 1}` : 'YOU';
  panel(8, 8, 164, 26, CREAM);
  drawText(G.mode === 2 ? `P${step + 1}: PICK A GOLFER` : 'PICK YOUR GOLFER', 90, 12, { al: 'c', col: NAVY, sc: 1 });
  drawText(G.mode === 2 ? (step === 0 ? 'PLAYER 1 GOES FIRST' : 'PASS THE PHONE!') : 'TAP ONE TO START', 90, 23, { al: 'c', col: '#8f87c8' });
  CHAR_IDS.forEach((c, i) => {
    const cx = 8 + (i % 2) * 86, cy = 44 + Math.floor(i / 2) * 118, w = 78, h = 110;
    const taken = G.sel[0] === c && step === 1;
    const bob = taken ? 0 : Math.round(Math.sin(G.t * 3 + i) * 1.5);
    button('c' + c, cx, cy + (taken ? 0 : bob), w, h, '', () => { if (taken) return; G.sel[step] = c; if (G.mode === 2 && step === 0) { G.selStep = 1; } else { G.wscroll = 0; setState('world'); } },
      { fill: taken ? '#f0d9b5' : CHARS[c].col, dark: 'rgba(10,11,42,.12)' });
    const an = taken ? 'idle' : 'krump';
    ctx.save(); if (taken) ctx.globalAlpha = 0.55;
    bigDraw(c, an, animFrame(an, G.t + i * .3), cx + w / 2, cy + 74 + (taken ? 0 : bob), 1, false); ctx.restore();
    drawText(CHARS[c].name, cx + w / 2, cy + 6 + (taken ? 0 : bob), { al: 'c', sc: 1, col: NAVY, ol: '#fff6e0' });
    drawText(taken ? 'P1 PICKED' : TAGS[i], cx + w / 2, cy + h - 11 + (taken ? 0 : bob), { al: 'c', col: NAVY });
  });
  button('back', 8, 286, 50, 16, 'BACK', () => { setState('mode'); }, { fill: '#fff6e0' });
  soundButtons(140, 286);
}

// ---------- world select ----------
function drawWorld(dt) {
  menuBackdrop(dt);
  panel(8, 6, 164, 24, CREAM);
  drawText('PICK A WORLD', 90, 10, { al: 'c', col: NAVY, sc: 1 });
  drawText(G.mode === 2 ? '2 PLAYERS  -  GIFT CARDS ON' : 'FIRST ONE TO THE FLAG', 90, 20, { al: 'c', col: '#8f87c8' });
  const cw = 80, ch = 36, top = 36;
  WORLDS.forEach((w, i) => {
    const cx = 8 + (i % 2) * 86, cy = top + Math.floor(i / 2) * (ch + 3);
    const n = w.mix ? 5 : w.holes.length, best = G.bests[w.id];
    button('w' + i, cx, cy, cw, ch, '', () => { G.world = w; startRound(); }, { fill: w.col, dark: 'rgba(10,11,42,.12)' });
    // thumbnail of the first hole
    const th = w.mix ? 0 : w.holes[0];
    ctx.fillStyle = NAVY; ctx.fillRect(cx + 3, cy + 3, 20, ch - 6);
    if (w.mix) { ctx.fillStyle = '#fff6e0'; ctx.fillRect(cx + 4, cy + 4, 18, ch - 8); drawText('?', cx + 13, cy + 11, { al: 'c', sc: 3, col: PINK, ol: NAVY }); }
    else {
      const im = IMG['bg' + th], k = Math.min(18 / im.width, (ch - 8) / im.height), tw = Math.max(1, Math.round(im.width * k)), tH = Math.max(1, Math.round(im.height * k));
      ctx.fillStyle = '#9fd0ff'; ctx.fillRect(cx + 4, cy + 4, 18, ch - 8);
      ctx.imageSmoothingEnabled = true; ctx.drawImage(im, cx + 4 + Math.floor((18 - tw) / 2), cy + 4 + Math.floor((ch - 8 - tH) / 2), tw, tH); ctx.imageSmoothingEnabled = false;
    }
    const nm = w.name.split(' '); const l1 = nm.slice(0, Math.ceil(nm.length / 2)).join(' '), l2 = nm.slice(Math.ceil(nm.length / 2)).join(' ');
    drawText(l1, cx + 26, cy + 4, { col: NAVY }); if (l2) drawText(l2, cx + 26, cy + 12, { col: NAVY });
    drawText(n + ' HOLES', cx + 26, cy + 21, { col: '#6a4a98' });
    if (best != null) drawText('BEST ' + best, cx + 26, cy + 28, { col: '#2f7a50' });
  });
  button('back', 8, 296, 50, 16, 'BACK', () => { G.selStep = 0; setState('select'); }, { fill: '#fff6e0' });
  soundButtons(140, 296);
}

// ---------- play scene ----------
function drawBall(p, h) {
  const b = p.ball; if (b.state === 'holed') return;
  let x = b.x, y = b.y, z = b.z, sc = 1;
  if (b.state === 'sink') { const u = clamp(b.sinkT / 0.6, 0, 1); x = lerp(b.sx, h.hole[0], ease(Math.min(1, u * 2))); y = lerp(b.sy, h.hole[1], ease(Math.min(1, u * 2))); z = -u * 0.35; sc = 1 - u * 0.7; }
  const gz = gH(h, x, y), [gx, gy] = proj(x, y - 0.12, gz);
  if (b.state !== 'sink') {
    const f = 1 / (1 + Math.max(0, z) * 0.4);
    ctx.globalAlpha = 0.9 * f; ctx.drawImage(IMG.shadow_s, 0, 0, 8, 4, Math.round(gx - 4 * f), Math.round(gy - 2 * f), Math.round(8 * f), Math.max(2, Math.round(4 * f))); ctx.globalAlpha = 1;
  }
  if (G.players.length === 2 && (b.state === 'rest')) {   // coloured lie ring so you can tell the balls apart
    const [rx, ry] = proj(x, y - 0.02, gz);
    ctx.strokeStyle = p.col; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(rx, ry + 1, 7, 3.4, 0, 0, 6.2832); ctx.stroke();
  }
  const [sx, sy] = proj(x, y, z + 0.21 + gz);
  if (sc !== 1) ctx.drawImage(IMG.ball, 0, 0, 24, 24, Math.round(sx - 12 * sc), Math.round(sy - 12 * sc), Math.round(24 * sc), Math.round(24 * sc));
  else ctx.drawImage(IMG.ball, Math.round(sx) - 12, Math.round(sy) - 12);
}
function drawGolfer(p, h) {
  const g = p.g, [sx, sy] = proj(g.x, g.y, gH(h, g.x, g.y));
  let anim = 'idle', fr = Math.floor(G.t * ANIM_FPS.idle + p.id * 0.5) % 2, hop = 0;
  if (g.swing) { const s = g.swing, t = s.t; anim = 'swing'; fr = t < 0.16 ? 0 : t < s.tImp ? 1 : t < s.tImp + 0.12 ? 2 : 3; }
  else if (g.emote) { anim = g.emote.anim; fr = animFrame(anim, g.emote.t); }
  else if (g.walk) { fr = Math.floor(g.walk.t * 9) % 2; hop = Math.abs(Math.sin(g.walk.t * 14)) * 3; }
  const sh = IMG.shadow_m; ctx.drawImage(sh, Math.round(sx - 7), Math.round(sy - 2 + 0), 14, 7);
  miniDraw(p.ch, anim, fr, sx, sy - hop, g.flip);
  // two-player marker over the active golfer
  if (G.players.length === 2 && G.state === 'aim' && cur() === p) {
    const by = sy - 46 + Math.sin(G.t * 6) * 2;
    ctx.fillStyle = NAVY; ctx.fillRect(Math.round(sx) - 5, Math.round(by) - 1, 11, 7);
    ctx.fillStyle = p.col; ctx.fillRect(Math.round(sx) - 4, Math.round(by), 9, 5);
    ctx.fillStyle = NAVY; ctx.fillRect(Math.round(sx) - 1, Math.round(by) + 6, 3, 3); ctx.fillRect(Math.round(sx), Math.round(by) + 9, 1, 1);
    drawText('P' + (p.id + 1), sx + 1, by - 1, { al: 'c', col: NAVY });
  }
}
function drawAim(h, p) {
  const info = aimInfo(); if (!info || overCancel()) { G.aimPred = null; return; }
  const b = p.ball, C = CLUBS[p.club];
  const pr = predictShot(h, p, p.club, info.power, info.dir); G.aimPred = pr;
  const pt = (x, y, z) => proj(x, y, z + gH(h, x, y));
  if (activeGifts(p).includes('fog')) {      // FOG gift: no arc, no ring, no yardage -- just the power
    const [fx_, fy_] = pt(b.x, b.y, 0);
    drawText('FOG!  ' + Math.round(info.power * 100) + '%', fx_, fy_ - 14, { al: 'c', col: CREAM, ol: NAVY });
    return;
  }
  if (C.air) {
    // flight arc up to the touchdown point of a PERFECT swing (no miss, same wind). Roll-out is not shown.
    let n = 0;
    for (const q of pr.path) {
      if (!q[3]) break;
      if (n++ % 2) continue;
      const [x, y] = pt(q[0], q[1], q[2] + 0.1);
      ctx.fillStyle = NAVY; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3); ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2);
    }
    const [ex, ey] = pt(pr.land[0], pr.land[1], 0), k = 1 + 0.12 * Math.sin(G.t * 9);
    ctx.strokeStyle = NAVY; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(ex, ey + 1, 6 * k, 3 * k, 0, 0, 6.2832); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(ex, ey, 6 * k, 3 * k, 0, 0, 6.2832); ctx.stroke();
    drawText(Math.round(info.power * 100) + '%  ' + Math.round(pr.carry * YPU) + 'YD', ex, ey - 15, { al: 'c', col: CREAM, ol: NAVY });
  } else {
    // putts have no landing spot: a short fading line shows the direction only
    const Lmax = Math.max(0.8, pr.dist * 0.6); let n = 0, lx = b.x, ly = b.y;
    for (const q of pr.path) {
      const d = Math.hypot(q[0] - b.x, q[1] - b.y); if (d > Lmax) break; lx = q[0]; ly = q[1];
      if (n++ % 2) continue;
      const [x, y] = pt(q[0], q[1], 0.1); ctx.globalAlpha = 1 - 0.9 * (d / Lmax); ctx.fillStyle = '#fdc341'; ctx.fillRect(Math.round(x), Math.round(y), 2, 2); ctx.globalAlpha = 1;
    }
    const [ex, ey] = pt(lx, ly, 0);
    drawText(Math.round(info.power * 100) + '%  ~' + Math.round(pr.dist * YPU) + 'YD', ex, ey - 12, { al: 'c', col: CREAM, ol: NAVY });
  }
}
// ---------- animated ground overlays: belts, ice glints, lava glow, boost pads ----------
function drawGround(h, in3d) {
  const t = h.t, cs = h.cs;
  for (const [i, j, ch] of h.special) {
    const wx = (i + 0.5) * cs, wy = (j + 0.5) * cs;
    let [cx, cy] = proj(wx, wy, 0);
    if (cx < -12 || cx > W + 12 || cy < -12 || cy > H + 12) continue;
    [cx, cy] = proj(wx, wy, gH(h, wx, wy)); cx = Math.round(cx); cy = Math.round(cy);
    if (BELT[ch]) {
      const d = BELT[ch], ph = (t * 22) % 10;
      ctx.save(); ctx.beginPath(); ctx.rect(cx - 5, cy - 4, 10, 8); ctx.clip();
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.5; ctx.beginPath();
      if (d[0]) { const ax = cx + d[0] * (ph - 5); ctx.moveTo(ax - 3 * d[0], cy - 3); ctx.lineTo(ax + 2 * d[0], cy); ctx.lineTo(ax - 3 * d[0], cy + 3); }
      else { const ay = cy - d[1] * (ph * 0.77 - 3.8); ctx.moveTo(cx - 4, ay + 2.5 * d[1]); ctx.lineTo(cx, ay - 2 * d[1]); ctx.lineTo(cx + 4, ay + 2.5 * d[1]); }
      ctx.stroke(); ctx.restore();
    } else if (in3d) { continue;
    } else if (ch === 'i') {
      const k = (i * 7 + j * 13) % 11, ph = Math.floor(t * 1.6 + k) % 5;
      if (k < 4 && ph === 0) { const gx = cx - 3 + ((i * 5 + j * 3) % 5), gy = cy - 3 + ((i * 3 + j * 7) % 4); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(gx, gy, 1, 3); ctx.fillRect(gx - 1, gy + 1, 3, 1); }
    } else if (ch === 'l') {
      const a = 0.14 + 0.12 * Math.sin(t * 2.4 + i * 0.65 + j * 0.45); ctx.fillStyle = `rgba(255,230,120,${a})`; ctx.fillRect(cx - 5, cy - 4, 10, 8);
      const bp = (t * 0.8 + i * 0.37 + j * 0.61) % 1; if (bp < 0.35 && (i + j) % 3 === 0) { ctx.fillStyle = 'rgba(255,240,170,.9)'; ctx.fillRect(cx - 2 + ((i * 7 + j * 5) % 4), cy - 2 - Math.round(bp * 6), 2, 2); }
    } else if (ch === 'm') {
      if ((i + j) % 3 === 0 && Math.floor(t * 1.2 + i * 0.7 + j * 0.4) % 3 === 0) { ctx.fillStyle = 'rgba(190,140,100,.9)'; ctx.fillRect(cx - 3 + ((i * 9 + j * 5) % 5), cy - 1, 2, 1); }
    }
  }
  // slope hints: faint chevrons that drift downhill
  for (const [wx, wy, ux, uy, m] of h.slopes) {
    let [cx, cy] = proj(wx, wy, 0);
    if (cx < -8 || cx > W + 8 || cy < 40 || cy > 290) continue;
    [cx, cy] = proj(wx, wy, gH(h, wx, wy));
    const ph = (t * 0.9 + (wx * 3.1 + wy * 1.7)) % 1, sx = ux, sy = -uy * SIN, L = Math.hypot(sx, sy) || 1, dx = sx / L, dy = sy / L;
    const o = (ph - 0.5) * 6, px = cx + dx * o, py = cy + dy * o * 0.8;
    ctx.globalAlpha = (0.1 + 0.25 * m) * Math.sin(ph * Math.PI); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(px - dx * 2 - dy * 2.4, py - dy * 1.4 + dx * 1.4); ctx.lineTo(px + dx * 2, py + dy * 1.2); ctx.lineTo(px - dx * 2 + dy * 2.4, py - dy * 1.4 - dx * 1.4); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // boost pads
  if (!in3d) for (const p of h.pads) {
    const [px, py] = proj(p.x, p.y, gH(h, p.x, p.y));
    ctx.fillStyle = NAVY; ctx.beginPath(); ctx.ellipse(px, py, 11, 6.2, 0, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#fdc341'; ctx.beginPath(); ctx.ellipse(px, py, 9.5, 5, 0, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#e49a51'; ctx.beginPath(); ctx.ellipse(px, py + 0.6, 7, 3.4, 0, 0, 6.2832); ctx.fill();
    const dx = p.dir[0], dy = -p.dir[1] * SIN, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    for (let k = 0; k < 2; k++) {
      const o = ((t * 2.2 + k * 0.5) % 1) * 8 - 4, cx = px + ux * o * 1.2, cy = py + uy * o * 0.7;
      ctx.beginPath(); ctx.moveTo(cx - ux * 3 - uy * 3.5, cy - uy * 2 + ux * 2); ctx.lineTo(cx + ux * 2.4, cy + uy * 1.4); ctx.lineTo(cx - ux * 3 + uy * 3.5, cy - uy * 2 - ux * 2); ctx.stroke();
    }
  }
}
const SKYTINT = { space: 'rgba(22,14,66,.66)', spook: 'rgba(60,24,96,.42)', magma: 'rgba(150,40,10,.28)', frost: 'rgba(200,230,255,.18)' };
function holeWorldId(h) { const w = h.spec.world; return w >= 0 && DATA.worlds[w] ? DATA.worlds[w].id : 'classic'; }
function drawSkyTint(h) {
  const id = holeWorldId(h), t = SKYTINT[id]; if (!t) return;
  ctx.fillStyle = t; ctx.fillRect(0, 0, W, H);
  if (id === 'space') for (let i = 0; i < 34; i++) { const x = (i * 53) % W, y = (i * 97) % 300, tw = Math.floor(G.t * 2 + i) % 3; ctx.fillStyle = tw === 0 ? '#ffffff' : 'rgba(255,255,255,.55)'; ctx.fillRect(x, y, tw === 0 ? 2 : 1, tw === 0 ? 2 : 1); }
}
function drawPlayScene(dt) {
  const h = G.hole, p = cur();
  const in3d = draw3DPlay(dt);
  if (!in3d) { drawSky(h.weather, G.t, h.mph); drawSkyTint(h); }
  ctx.save();
  if (G.shake > 0) ctx.translate(R3.shx || 0, R3.shy || 0);
  if (!in3d) { const bgIm = IMG['bg' + h.idx]; ctx.drawImage(bgIm, Math.round(-CAM.x), Math.round(-CAM.y)); }
  drawZones(h); drawGround(h, in3d);
  if (!in3d) {
  // things that must stay readable: the ball and the cup. Sprites that stand in front of them turn see-through.
  const occ = [];
  { const hz = gH(h, h.hole[0], h.hole[1]), [hx, hy] = proj(h.hole[0], h.hole[1], hz + 0.4); occ.push([hx, hy, 11, 14]);
    for (const q of G.players) if (q.ball.state !== 'holed') { const bb = q.ball, [bx, by] = proj(bb.x, bb.y, bb.z + 0.2 + gH(h, bb.x, bb.y)); occ.push([bx, by, 8, 8]); } }
  const items = [];
  const add = (key, wx, wy, fn, hpx = 56, wpx = 26, holeOnly = false) => items.push([key, fn, wx, wy, hpx, wpx, holeOnly]);
  for (const s of h.sweepers) add(s.y, s.x, s.y, () => {
    const [px, py] = proj(s.x, s.y, gH(h, s.x, s.y)), ang = ((s.ang % 360) + 360) % 360;
    const [sx, sy] = proj(s.x, s.y - 0.05, gH(h, s.x, s.y));
    if (s.kind === 'spinner') {
      ctx.drawImage(IMG.shadow_l, Math.round(sx - 11), Math.round(sy - 5));
      const i = Math.round(ang / 22.5) % 16; ctx.drawImage(IMG.spinner, (i % 8) * 80, Math.floor(i / 8) * 80, 80, 80, Math.round(px) - 40, Math.round(py) - 56, 80, 80);
    } else if (s.kind === 'pinwheel') {
      ctx.drawImage(IMG.shadow_l, Math.round(sx - 11), Math.round(sy - 5));
      const i = Math.round((ang % 90) / 5.625) % 16; ctx.drawImage(IMG.pinwheel, (i % 8) * 80, Math.floor(i / 8) * 80, 80, 80, Math.round(px) - 40, Math.round(py) - 56, 80, 80);
    } else {
      ctx.drawImage(IMG.shadow_m, Math.round(sx - 7), Math.round(sy - 3));
      const i = Math.round(ang / 22.5) % 16; ctx.drawImage(IMG.hammer, (i % 8) * 80, Math.floor(i / 8) * 80, 80, 80, Math.round(px) - 40, Math.round(py) - 56, 80, 80);
    }
  }, 56, 34);
  h.portals.forEach(q => add(50, q.x, q.y, () => { const f = Math.floor(G.t * 9 + q.pair) % 4, [px, py] = proj(q.x, q.y, gH(h, q.x, q.y)); ctx.drawImage(IMG.portal, f * 80, q.col * 80, 80, 80, Math.round(px) - 40, Math.round(py) - 56, 80, 80); }, 50, 18));
  h.vortices.forEach(v => add(50, v.x, v.y, () => { const f = Math.floor(G.t * 10) % 8, [px, py] = proj(v.x, v.y, gH(h, v.x, v.y)); ctx.drawImage(IMG.vortex, f * 80, 0, 80, 80, Math.round(px) - 40, Math.round(py) - 56, 80, 80); }, 40, 20));
  h.geysers.forEach(g => add(g.y + 0.3, g.x, g.y, () => {
    const st = geyserState(g, h.t), [px, py] = proj(g.x, g.y, gH(h, g.x, g.y)); let f;
    if (st === 2) f = 4 + (Math.floor(G.t * 12) % 2); else if (st === 1) f = 2 + (Math.floor(G.t * 9) % 2); else f = Math.floor(G.t * 2 + g.x) % 2;
    ctx.drawImage(IMG[g.skin === 'lava' ? 'geyser_lava' : 'geyser'], f * 80, 0, 80, 80, Math.round(px) - 40 + (st === 1 ? Math.round(Math.sin(G.t * 60)) : 0), Math.round(py) - 56, 80, 80);
  }, 50, 16));
  h.moles.forEach(m => add(m.y, m.x, m.y, () => {
    const [px, py] = proj(m.x, m.y, gH(h, m.x, m.y)); let f = [0, 1, 2, 4][m.st]; if (m.st === 2 && Math.floor(G.t * 2.5 + m.x) % 2) f = 3;
    ctx.drawImage(IMG.mole, f * 80, 0, 80, 80, Math.round(px) - 40, Math.round(py) - 56, 80, 80);
  }, 30, 14));
  h.gates.forEach(g => add(g.y, g.x, g.y, () => {
    const [px, py] = proj(g.x, g.y, gH(h, g.x, g.y)), [sx, sy] = proj(g.x, g.y - 0.1, gH(h, g.x, g.y));
    if (g.orient === 'h') ctx.drawImage(IMG.shadow_l, Math.round(sx - 11), Math.round(sy - 4)); else ctx.drawImage(IMG.shadow_m, Math.round(sx - 7), Math.round(sy - 3));
    ctx.drawImage(IMG.gates, (g.orient === 'h' ? 0 : 80), 0, 80, 80, Math.round(px) - 40, Math.round(py) - 56, 80, 80);
  }, 40, 22));
  h.walkers.forEach(w => add(w.y, w.x, w.y, () => {
    const [px, py] = proj(w.x, w.y, gH(h, w.x, w.y)), [sx, sy] = proj(w.x, w.y - 0.05, gH(h, w.x, w.y));
    ctx.drawImage(IMG.shadow_m, Math.round(sx - 7), Math.round(sy - 3));
    ctx.drawImage(IMG[w.skin], (Math.floor(w.anim) % 4) * 80, w.row * 80, 80, 80, Math.round(px) - 40, Math.round(py - 56 - Math.abs(Math.sin(w.anim * 1.6)) * 1), 80, 80);
  }, 30, 14));
  for (const o of h.fans) add(o.y, o.x, o.y, () => {
    const [sx, sy] = proj(o.x, o.y - 0.05, gH(h, o.x, o.y)); ctx.drawImage(IMG.shadow_m, Math.round(sx - 7), Math.round(sy - 3));
    const row = { down: 0, right: 1, up: 2, left: 3 }[o.facing], f = Math.floor(G.t * 14) % 4, [px, py] = proj(o.x, o.y, gH(h, o.x, o.y));
    ctx.drawImage(IMG.fan, f * 80, row * 80, 80, 80, Math.round(px) - 40, Math.round(py) - 56, 80, 80);
  }, 40, 16);
  for (const bd of h.birds) add(bd.y + 0.3, bd.x, bd.y, () => {
    const gz = gH(h, bd.x, bd.y), [sx, sy] = proj(bd.x, bd.y - 0.05, gz); const sf = 1 - (1.35 - bd.z) * 0.2;
    ctx.drawImage(IMG.shadow_s, Math.round(sx - 4), Math.round(sy - 2), Math.round(8 * sf), Math.round(4 * sf));
    const row = { down: 0, right: 1, up: 2, left: 3 }[bd.face], f = Math.floor(bd.flap) % 4, [px, py] = proj(bd.x, bd.y, gz);
    const dive = (1.35 - bd.z) * COS * 20;
    ctx.drawImage(IMG['bird_' + bd.color], f * 80, row * 80, 80, 80, Math.round(px) - 40, Math.round(py - 56 + dive), 80, 80);
  }, 78, 16);
  for (const q of G.players) {
    add(q.g.y, q.g.x, q.g.y, () => drawGolfer(q, h), 46, 14, true);
    add(-9999, q.ball.x, q.ball.y, () => drawBall(q, h), 0, 0);        // balls always go on top
  }
  items.sort((a, b) => b[0] - a[0]).forEach(it => {
    let a = 1;
    if (it[4]) {     // see-through when it would hide the ball or the cup
      const [px, py] = proj(it[2], it[3], gH(h, it[2], it[3]));
      for (const o of (it[6] ? occ.slice(0, 1) : occ)) if (Math.abs(o[0] - px) < it[5] + o[2] && o[1] > py - it[4] - o[3] * 0.3 && o[1] < py + 6 + o[3]) { a = 0.42; break; }
    }
    if (a < 1) { ctx.globalAlpha = a; it[1](); ctx.globalAlpha = 1; } else it[1]();
  });
  } else drawMarkers3D(h);
  if (G.state === 'aim' || G.state === 'dial') drawAim(h, p);
  drawFX('w');
  drawWeatherOverlay(h, dt);
  if (h.holeFlash > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(0.6, h.holeFlash * 0.6)})`; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
  drawPops();
}
// little compass for the cup when it is off screen, plus the distance in yards (1 unit = 5 yd)
function drawHoleHint(h) {
  if (!['aim', 'walk', 'settle'].includes(G.state) || G.paused) return;
  const b = cur().ball, d = Math.hypot(h.hole[0] - b.x, h.hole[1] - b.y), yd = Math.round(d * YPU) + 'YD';
  const [hx, hy] = proj(h.hole[0], h.hole[1], gH(h, h.hole[0], h.hole[1]) + 0.5);
  if (hx > 8 && hx < W - 8 && hy > 62 && hy < 272) { drawText(yd, hx, hy - 42, { al: 'c', col: CREAM, ol: NAVY }); return; }
  const cx = 90, cy = 168, dx = hx - cx, dy = hy - cy, k = Math.min(Math.abs(76 / (dx || 1e-6)), Math.abs(98 / (dy || 1e-6))), ax = cx + dx * k, ay = cy + dy * k, a = Math.atan2(dy, dx);
  ctx.save(); ctx.translate(Math.round(ax), Math.round(ay)); ctx.rotate(a);
  ctx.fillStyle = NAVY; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-5, -7); ctx.lineTo(-2, 0); ctx.lineTo(-5, 7); ctx.fill();
  ctx.fillStyle = PINK; ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-3, -5); ctx.lineTo(-1, 0); ctx.lineTo(-3, 5); ctx.fill();
  ctx.restore();
  drawText('FLAG ' + yd, clamp(ax, 30, W - 30), clamp(ay + (dy < 0 ? 10 : -16), 58, 270), { al: 'c', col: CREAM, ol: NAVY });
}

// ---------- HUD ----------
function drawHud() {
  // ported from preview/game.js playHud(): cream top panel, club bar with a pink stripe, sprite power meter
  const h = G.hole, p = cur(), C = CLUBS[p.club];
  panel(4, 4, 172, 30);
  drawText(`HOLE ${h.num}/${G.holes.length}  PAR ${h.spec.par}`, 9, 8, { col: NAVY });
  pxRect(9, 19, 4, 9, NAVY); pxRect(10, 20, 2, 7, p.col);
  drawText(`P${p.id + 1} ${p.name}`, 16, 20, { col: LILAC });
  drawText(`STK ${p.strokes}`, 84, 20, { col: LILAC });
  hudDraw('weather_' + h.weather, 130, 6);
  if (h.mph > 0) {
    const ang = Math.atan2(-h.wdy * SIN, h.wdx);
    ctx.save(); ctx.translate(156, 13); ctx.rotate(ang); ctx.drawImage(IMG.hud, HUDA.aim_arrow.x, HUDA.aim_arrow.y, 8, 8, -4, -4, 8, 8); ctx.restore();
  }
  drawText(`${h.mph} MPH`, 171, 22, { al: 'r', col: NAVY });
  // buttons under the top panel
  button('scout', 4, 38, 38, 15, 'SCOUT', () => { G.scout = !G.scout; G.pan = null; G.drag = null; Snd.pop(); }, { fill: G.scout ? MINT : CREAM });
  button('map', 45, 38, 30, 15, 'MAP', () => { if (G.state === 'aim') { Snd.pop(); mapOpen(); } }, { fill: CREAM });
  button('snd', 143, 38, 15, 15, '', () => { Snd.setSfx(!Snd.S.sfx); Snd.setMus(Snd.S.sfx); }, { fill: Snd.S.sfx ? MINT : UIP.creamLo, icon: icoSpeaker(Snd.S.sfx) });
  button('pause', 161, 38, 15, 15, '', () => { G.paused = true; }, { fill: CREAM, icon: icoPause });
  giftChips(p);
  if (!(G.drag && G.state === 'aim')) drawHoleHint(h);
  drawCancelZone();
  // club bar
  panel(4, 280, 172, 36, CREAM);
  pxRect(5, 281, 170, 2, G.players.length === 2 ? p.col : PINK);
  const cs = p.ranges ? Math.round(p.ranges[p.club] * YPU) : 0;
  const label = p.ranges ? `${C.name} ${cs}YD` : C.name;
  pxRect(7, 285, textW(label) + 6, 10, NAVY); drawText(label, 10, 287, { col: CREAM });
  CLUBS.forEach((c, i) => {
    const x = 7 + i * 21, y = 297, sel = i === p.club;
    panel(x, y, 20, 17, sel ? YEL : CREAM);
    hudDraw('club_' + c.id, x + 2, y);
    UI.rects.push({ id: 'club' + i, x, y: 284, w: 20, h: 32, fn: () => { Snd.pop(); pickClub(i); } });
  });
  // power meter from the HUD meter pieces
  const info = aimInfo(), pw = info ? info.power : 0, segs = 14, lit = Math.round(pw * segs);
  for (let k = 0; k < segs; k++) hudDraw(k >= lit ? 'meter_empty' : k < 7 ? 'meter_green' : k < 11 ? 'meter_yellow' : 'meter_red', 95 + k * 5, 302);
  drawText(pw ? Math.round(pw * 100) + '%' : (G.state === 'aim' ? 'PULL BACK' : ''), 172, 287, { al: 'r', col: pw ? NAVY : LILAC });
  // lie chip
  const bl = p.ball, lie = lieAt(h, bl.x, bl.y);
  if (lie.label) {
    const lt = `${lie.label} LIE: ${Math.round(lie.pw[p.club] * 100)}% POWER`, lw = textW(lt) + 8;
    panel(4, 266, lw, 12, '#e49a51'); drawText(lt, 8, 268, { col: NAVY });
  }
}
function drawToast() {
  const t = G.toast; if (!t) return;
  const u = t.t, a = u < 0.15 ? u / 0.15 : u > 1.3 ? 1 - (u - 1.3) / 0.3 : 1;
  const y = 58 + (1 - Math.min(1, u / 0.2)) * -12;
  ctx.globalAlpha = Math.max(0, a); panel(90 - textW(t.text) / 2 - 8, y, textW(t.text) + 16, 15, t.col); drawText(t.text, 90, y + 4, { al: 'c', col: NAVY }); ctx.globalAlpha = 1;
}
function drawIntro() {
  // preview: pink panel, HOLE n at 3x in cream with a navy outline, hole name in ink, PAR and world in outlined cream
  const h = G.hole, u = G.stateT;
  const k = Math.min(1, u * 4), out_ = u > 1.7 ? ease(clamp((u - 1.7) / 0.3, 0, 1)) : 0;
  const y = Math.round(96 - (1 - k) * 40 - out_ * 160);
  panel(14, y, 152, 74, PINK, undefined, 'rgba(255,255,255,0.6)');
  drawText(`HOLE ${h.num}`, 90, y + 8, { al: 'c', sc: 3, col: CREAM, ol: NAVY });
  drawText(h.spec.name.toUpperCase(), 90, y + 36, { al: 'c', col: NAVY });
  const wn = G.world && !G.world.mix ? G.world.name : 'SURPRISE MIX';
  drawText(`PAR ${h.spec.par} · ${wn}`, 90, y + 48, { al: 'c', col: CREAM, ol: NAVY });
  const wl = `${WEATHER[h.weather].label} ${h.mph} MPH`, wx = 90 - (textW(wl) + 18) / 2;
  hudDraw('weather_' + h.weather, wx, y + 55); drawText(wl, wx + 18, y + 60, { col: NAVY });
}

// ---------- hole result banner ----------
// result card, ported from the preview's sunk card: yellow when at or under par, lilac when over,
// the golfer's reaction on a cream inner panel, confetti for good results, sweat / anger for bad ones
function drawBanner(dt) {
  const B = G.banner; if (!B) return; const t = B.t, good = B.kind !== 'pick' && B.d <= 0, ace = B.kind === 'ace';
  ctx.fillStyle = 'rgba(10,11,42,.25)'; ctx.fillRect(0, 0, W, H);
  const k = ease(clamp(t / 0.3, 0, 1)), y = Math.round(54 + (1 - k) * 30), x = 12, w = 156, hh = 208;
  ctx.globalAlpha = k;
  panel(x, y, w, hh, good ? YEL : LILAC, good ? '#e49a51' : '#6b63a8', 'rgba(255,255,255,0.6)');
  const lines = B.term.split('\n'), longest = Math.max(...lines.map(l => l.length));
  const sc = [3, 2].find(s => (longest * 6 - 1) * s <= w - 12) || 1, ty = y + 8;
  const spring = 1 + 0.35 * Math.exp(-t * 6) * Math.cos(t * 16);
  drawText(B.term, 90, ty, { al: 'c', sc, col: ace ? cycleCol(t) : CREAM, ol: NAVY, s: spring });
  const subY = ty + lines.length * 8 * sc + 2;
  drawText(B.sub, 90, subY, { al: 'c', col: NAVY });
  // inner panel with the golfer's reaction (time runs from the moment the card opens)
  const iy = subY + 12, ih = hh - (iy - y) - 46;
  panel(x + 10, iy, w - 20, ih, CREAM);
  const p = B.p, fy = iy + ih - 10;
  footShadow(90, fy, 20);
  charDraw(p.ch, B.anim, Math.max(0, t - 0.15), 90, fy, Math.min(84, ih - 16), { yaw: 0.2 });
  const tt = Math.max(0, t - 0.3);
  ctx.save(); ctx.beginPath(); ctx.rect(x + 11, iy + 1, w - 22, ih - 2); ctx.clip();
  if (good) {
    const kinds = CONF;
    for (let i = 0; i < 22; i++) { const sx = x + 14 + ((i * 53) % (w - 28)), sp = 30 + (i * 37) % 40, yy = iy - 8 + ((tt * sp + i * 29) % (ih + 8)); fxDraw(kinds[i % 4], sx + Math.round(Math.sin(tt * 3 + i) * 3), yy); }
    fxDraw(Math.floor(tt * 8) % 2 ? 'star' : 'sparkle_1', 90 + 30, iy + 22 + Math.round(Math.sin(tt * 5) * 3));
    fxDraw('heart', 90 - 32, iy + 18 - Math.round(Math.abs(Math.sin(tt * 4)) * 4));
  } else fxDraw(B.anim === 'flipoff' ? 'anger' : 'sweat', 90 + 22, iy + 18 + Math.round(Math.abs(Math.sin(tt * 4)) * 3));
  ctx.restore();
  if (B.tag) panel(90 - (textW(B.tag) + 10) / 2, iy - 6, textW(B.tag) + 10, 12, PINK), drawText(B.tag, 90, iy - 4, { al: 'c', col: NAVY });
  const nm = G.players.length === 2 ? `P${p.id + 1} ${p.name} · ` : '';
  const st = B.kind === 'pick' ? 'MAXED OUT' : `${B.score} STROKE${B.score === 1 ? '' : 'S'} · PAR ${B.par}`;
  drawText(nm + st, 90, y + hh - 38, { al: 'c', col: NAVY });
  if (t > 1.0 && Math.floor(t * 2) % 2) drawText('TAP TO CONTINUE', 90, y + hh - 24, { al: 'c', col: NAVY });
  ctx.globalAlpha = 1;
}

// ---------- scorecard ----------
const TERM_COLS = { ACE: PINK, ALB: PINK, EAG: MINT, BIR: YEL, PAR: CREAM, BOG: BLUE, DBL: LILAC, TRP: LILAC, MAX: LILAC };
function drawCard(dt) {
  menuBackdrop(dt); ctx.fillStyle = 'rgba(10,11,42,.4)'; ctx.fillRect(0, 0, W, H);
  const N = G.holes.length, done = G.holeIdx >= N - 1, comp = N > 3, dense = N > 6, ro = dense ? 3 : comp ? 5 : 8;
  panel(6, comp ? 10 : 20, 168, dense ? 299 : comp ? 270 : 262, CREAM);
  const top = comp ? 10 : 20;
  ctx.fillStyle = PINK; ctx.fillRect(7, top + 1, 166, 15);
  drawText(done ? 'FINAL HOLE DONE!' : `HOLE ${G.holeIdx + 1} DONE!`, 90, top + 5, { al: 'c', col: CREAM, ol: NAVY });
  const pc = G.players.length, colX = pc === 2 ? [112, 150] : [130];
  const cy = dense ? 62 : comp ? 68 : 82;
  G.players.forEach((q, i) => {
    miniDraw(q.ch, 'idle', Math.floor(G.t * 2.2 + i) % 2, colX[i], cy, false);
    drawText(q.name, colX[i], cy + 4, { al: 'c', col: NAVY });
    if (pc === 2) drawText('P' + (i + 1), colX[i], cy + 14, { al: 'c', col: '#8f87c8' });
  });
  const hy = dense ? 79 : comp ? 88 : 100;
  drawText('HOLE', 14, hy, { col: '#8f87c8' }); drawText('PAR', 70, hy, { col: '#8f87c8' });
  const rowH = dense ? 19 : comp ? 26 : 34, y0 = hy + (dense ? 9 : 11);
  for (let r = 0; r < N; r++) {
    const y = y0 + r * rowH, c = DATA.courses[G.holes[r]];
    ctx.fillStyle = r % 2 ? 'rgba(10,11,42,.05)' : 'rgba(10,11,42,.1)'; ctx.fillRect(8, y - 3, 164, rowH - (comp ? 1 : 3));
    drawText(`${r + 1} ${c.short || c.name.toUpperCase().slice(0, 6)}`, 14, y + ro, { col: NAVY });
    drawText(String(c.par), 76, y + ro, { al: 'c', col: NAVY, sc: 1 });
    G.players.forEach((q, i) => {
      const s = q.scores[r], cx = colX[i];
      if (s === undefined) { drawText('-', cx, y + ro, { al: 'c', col: '#8f87c8' }); return; }
      const tm = q.terms[r], hit = r === G.holeIdx, pulse = hit ? Math.round(Math.sin(G.t * 8) * 1) : 0;
      if (dense) {
        ctx.fillStyle = NAVY; ctx.fillRect(cx - 17, y - 2 - pulse, 34, 17 + pulse * 2); ctx.fillStyle = TERM_COLS[tm] || '#fff'; ctx.fillRect(cx - 16, y - 1 - pulse, 32, 15 + pulse * 2);
        drawText(String(s), cx - 10, y + 0, { al: 'c', sc: 2, col: NAVY }); drawText(tm, cx - 2, y + 4, { col: NAVY });
      } else if (comp) {
        ctx.fillStyle = NAVY; ctx.fillRect(cx - 17, y - 2 - pulse, 34, 22 + pulse * 2); ctx.fillStyle = TERM_COLS[tm] || '#fff'; ctx.fillRect(cx - 16, y - 1 - pulse, 32, 20 + pulse * 2);
        drawText(String(s), cx - 10, y + 3, { al: 'c', sc: 2, col: NAVY }); drawText(tm, cx - 2, y + 7, { col: NAVY });
      } else {
        ctx.fillStyle = NAVY; ctx.fillRect(cx - 17, y - 1 - pulse, 34, 25 + pulse * 2); ctx.fillStyle = TERM_COLS[tm] || '#fff'; ctx.fillRect(cx - 16, y - pulse, 32, 23 + pulse * 2);
        drawText(String(s), cx, y + 2, { al: 'c', sc: 2, col: NAVY }); drawText(tm, cx, y + 16, { al: 'c', col: NAVY });
      }
    });
  }
  const ty = y0 + N * rowH + 3, par = G.holes.reduce((a, i, k) => a + (G.players[0].scores[k] !== undefined ? DATA.courses[i].par : 0), 0);
  ctx.fillStyle = NAVY; ctx.fillRect(8, ty - 2, 164, 1);
  drawText('TOTAL', 14, ty + 8, { col: NAVY });
  G.players.forEach((q, i) => {
    const d = q.total - par; drawText(String(q.total), colX[i], ty + 2, { al: 'c', sc: 2, col: NAVY });
    drawText(d === 0 ? 'EVEN' : (d > 0 ? '+' : '') + d, colX[i], ty + 18, { al: 'c', col: d < 0 ? '#67b347' : d > 0 ? '#e5344b' : NAVY });
  });
  if (pc === 2) {
    const [a, b] = [G.players[0].total, G.players[1].total];
    const lead = a === b ? 'ALL SQUARE!' : `P${a < b ? 1 : 2} LEADS BY ${Math.abs(a - b)}`;
    drawText(lead, 90, ty + 32, { al: 'c', col: '#8f87c8' });
  }
  if (G.card.t > 0.7) drawText(done ? 'TAP FOR RESULTS' : 'TAP FOR NEXT HOLE', 90, dense ? 309 : comp ? 288 : 268, { al: 'c', col: comp ? '#fff' : NAVY, ol: comp ? NAVY : undefined, a: 0.55 + 0.45 * Math.sin(G.t * 6) });
}

// ---------- final ----------
const fitSc = (t, max = 168) => [4, 3, 2, 1].find(s => (Math.max(...t.split('\n').map(l => l.length)) * 6 - 1) * s <= max) || 1;
function drawFinal(dt) {
  menuBackdrop(dt); ctx.fillStyle = 'rgba(10,11,42,.45)'; ctx.fillRect(0, 0, W, H);
  const F = G.final, P = G.players, t = G.stateT;
  ctx.save(); ctx.translate(90, 120); ctx.rotate(G.t * 0.3);
  for (let i = 0; i < 14; i += 2) { const a0 = i / 14 * 6.283, a1 = (i + 1) / 14 * 6.283; ctx.fillStyle = 'rgba(255,226,120,.14)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a0) * 240, Math.sin(a0) * 240); ctx.lineTo(Math.cos(a1) * 240, Math.sin(a1) * 240); ctx.fill(); }
  ctx.restore();
  const spring = 1 + 0.4 * Math.exp(-t * 6) * Math.cos(t * 16);
  if (P.length === 2) {
    if (F.winner >= 0) {
      const w = P[F.winner], l = P[1 - F.winner];
      drawText(`P${F.winner + 1} WINS!`, 90, 20, { al: 'c', sc: fitSc(`P${F.winner + 1} WINS!`), col: rainbow(G.t, 0), ol: NAVY, sh: 'rgba(10,11,42,.4)', s: spring });
      drawText(`${w.name} TAKES THE TROPHY`, 90, 56, { al: 'c', col: CREAM, ol: NAVY });
      ctx.fillStyle = 'rgba(10,11,42,.22)'; ctx.beginPath(); ctx.ellipse(66, 176, 30, 7, 0, 0, 6.2832); ctx.fill();
      const wa = Math.floor(G.t / 3) % 2 ? 'moon' : 'krump'; bigDraw(w.ch, wa, animFrame(wa, G.t), 66, 174, 2, false);
      const la = Math.floor(G.t / 3) % 2 ? 'flipoff' : 'facepalm'; ctx.fillStyle = 'rgba(10,11,42,.22)'; ctx.fillRect(130, 176, 28, 4);
      bigDraw(l.ch, la, animFrame(la, G.t), 146, 190, 1, false);
      drawText('LOSER', 146, 194, { al: 'c', col: CREAM });
    } else {
      drawText("IT'S A TIE!", 90, 22, { al: 'c', sc: 3, col: YEL, ol: NAVY, s: spring });
      P.forEach((q, i) => bigDraw(q.ch, 'krump', animFrame('krump', G.t + i * .4), 52 + i * 76, 150, 1, false));
    }
    panel(14, 214, 152, 34, CREAM);
    P.forEach((q, i) => { drawText(`P${i + 1} ${q.name}`, 22, 220 + i * 12, { col: NAVY }); const wc = i === F.winner ? '#67b347' : NAVY; drawText(String(q.total), 84, 220 + i * 12, { col: wc }); drawText(q.scores.join('-'), 160, 220 + i * 12, { al: 'r', col: NAVY }); });
  } else {
    const q = P[0], d = F.tot[0] - F.par, an = d <= 1 ? (d <= -2 ? 'moon' : 'krump') : (d >= 6 ? 'flipoff' : 'facepalm');
    const title = d <= -3 ? 'LEGEND!' : d <= -1 ? 'UNDER PAR!' : d === 0 ? 'PAR ROUND!' : d <= 3 ? 'NOT BAD!' : 'OOF!';
    drawText(title, 90, 20, { al: 'c', sc: fitSc(title), col: d <= 0 ? rainbow(G.t, 0) : '#fc8ea9', ol: NAVY, sh: 'rgba(10,11,42,.4)', s: spring });
    ctx.fillStyle = 'rgba(10,11,42,.22)'; ctx.beginPath(); ctx.ellipse(90, 178, 34, 8, 0, 0, 6.2832); ctx.fill();
    bigDraw(q.ch, an, animFrame(an, G.t), 90, 176, 2, false);
    panel(14, 206, 152, 42, CREAM);
    drawText(`TOTAL ${F.tot[0]} STROKES`, 90, 212, { al: 'c', col: NAVY });
    drawText(`PAR ${F.par}  ${d === 0 ? 'EVEN' : d < 0 ? Math.abs(d) + ' UNDER' : d + ' OVER'}`, 90, 224, { al: 'c', col: d <= 0 ? '#67b347' : '#e5344b' });
    drawText(G.world && G.world.mix ? 'SURPRISE MIX' : (F.newBest ? 'NEW BEST ROUND!' : `BEST ${G.world ? G.world.name : 'ROUND'} ${G.best}`), 90, 236, { al: 'c', col: '#8f87c8' });
  }
  button('again', 14, 258, 74, 20, 'REPLAY', () => { startRound(); }, { fill: YEL, sc: 1 });
  button('menu', 92, 258, 74, 20, 'WORLDS', () => { Snd.music('menu'); setState('world'); G.hole = null; FX.length = 0; }, { fill: MINT, sc: 1 });
  soundButtons(5, 301);
}

// ---------- pause ----------
function drawPause() {
  ctx.fillStyle = 'rgba(10,11,42,.6)'; ctx.fillRect(0, 0, W, H);
  panel(24, 70, 132, 150, CREAM);
  drawText('PAUSED', 90, 78, { al: 'c', sc: 2, col: PINK, ol: NAVY });
  button('resume', 38, 104, 104, 20, 'RESUME', () => { G.paused = false; }, { fill: YEL });
  button('pmus', 38, 130, 104, 18, 'MUSIC: ' + (Snd.S.mus ? 'ON' : 'OFF'), () => Snd.setMus(!Snd.S.mus), { fill: Snd.S.mus ? MINT : '#f0d9b5' });
  button('psfx', 38, 152, 104, 18, 'SOUND: ' + (Snd.S.sfx ? 'ON' : 'OFF'), () => Snd.setSfx(!Snd.S.sfx), { fill: Snd.S.sfx ? MINT : '#f0d9b5' });
  button('quit', 38, 178, 104, 20, 'QUIT TO MENU', () => { G.paused = false; Snd.ambienceOff(); Snd.music('menu'); G.hole = null; FX.length = 0; POPS.length = 0; setState('mode'); }, { fill: '#fc8ea9' });
}

// ---------- first-shot hint ----------
function drawHint() {
  if (!(G.state === 'aim' && G.showHint && !G.drag)) return;
  const p = cur(), [bx, by] = proj(p.ball.x, p.ball.y, 0.2), t = G.t % 1.6;
  const k = ease(clamp(t / 1.1, 0, 1));
  // little demo finger path pulling back
  const fx_ = bx + 24, fy0 = by - 8, fy1 = by + 12;
  const y = lerp(fy0, fy1, k);
  ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(Math.round(fx_) - 3, Math.round(y) - 3, 7, 7); ctx.fillStyle = NAVY; ctx.strokeStyle = NAVY; ctx.lineWidth = 1; ctx.strokeRect(Math.round(fx_) - 3.5, Math.round(y) - 3.5, 7, 7);
  panel(20, 206, 140, 22, CREAM);
  drawText('PULL BACK & LET GO!', 90, 211, { al: 'c', col: NAVY, a: 0.6 + 0.4 * Math.sin(G.t * 6) });
  drawText('PICK A CLUB BELOW', 90, 220, { al: 'c', col: '#8f87c8' });
}

// ---------- master draw ----------
function render(dt) {
  UI.rects.length = 0;
  beginUI();
  if (window.R3 !== undefined && R3.failed) {
    ctx.fillStyle = SKY; ctx.fillRect(0, 0, W, H); panel(14, 120, 152, 60, CREAM);
    drawText('GOOFY GOLF NEEDS 3D', 90, 132, { al: 'c', col: NAVY }); drawText('PLEASE TURN ON WEBGL', 90, 146, { al: 'c', col: '#8f87c8' }); drawText('OR TRY ANOTHER BROWSER', 90, 158, { al: 'c', col: '#8f87c8' });
    return;
  }
  switch (G.state) {
    case 'boot': ctx.fillStyle = SKY; ctx.fillRect(0, 0, W, H); drawText('LOADING...', 90, 150, { al: 'c', sc: 2, col: CREAM, ol: NAVY }); break;
    case 'title': case 'mode': drawTitle(dt); break;
    case 'select': drawSelect(dt); break;
    case 'world': drawWorld(dt); break;
    case 'card': drawCard(dt); drawFX('s'); break;
    case 'final': drawFinal(dt); drawFX('s'); break;
    case 'gift': drawGift(dt); break;
    default:
      drawPlayScene(dt);
      if (G.state !== 'banner') { drawHud(); drawHint(); }
      drawToast();
      drawMap(); drawDial(); drawMully();
      if (G.state === 'intro') drawIntro();
      if (G.state === 'banner') { drawBanner(dt); }
      drawFX('s');
      if (G.paused) drawPause();
  }
}

// ---------- cancel a pull-back by dragging onto the X ----------
const CANCEL = { x: 90, y: 66, r: 14 };
function overCancel() { const d = G.drag; return !!(d && G.state === 'aim' && Math.hypot(d.x - CANCEL.x, d.y - CANCEL.y) < CANCEL.r + 4); }
function drawCancelZone() {
  if (!(G.state === 'aim' && G.drag)) return;
  const over = overCancel(), { x, y, r } = CANCEL, pulse = 0.5 + 0.5 * Math.sin(G.t * 8);
  ctx.save();
  ctx.fillStyle = over ? PINK : 'rgba(10,11,42,.62)'; ctx.beginPath(); ctx.arc(x, y, r + (over ? 2 : 0), 0, 7); ctx.fill();
  ctx.strokeStyle = over ? '#fff' : CREAM; ctx.lineWidth = 1; ctx.setLineDash(over ? [] : [3, 3]); ctx.beginPath(); ctx.arc(x, y, r + (over ? 2 : 0), 0, 7); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = NAVY; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 5, y - 5); ctx.lineTo(x + 5, y + 5); ctx.moveTo(x + 5, y - 5); ctx.lineTo(x - 5, y + 5); ctx.stroke();
  ctx.strokeStyle = over ? '#fff' : CREAM; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  drawText(over ? 'RELEASE TO CANCEL' : (G.players.length === 2 ? `P${cur().id + 1} SHOT  DRAG HERE TO CANCEL` : 'DRAG HERE TO CANCEL'), x, y + r + 5, { al: 'c', col: over ? '#fff' : CREAM, ol: NAVY, a: over ? 1 : 0.7 + 0.3 * pulse });
}

// ---------- mulligan prompt ----------
function drawMully() {
  if (G.state !== 'mully') return;
  const p = cur();
  UI.rects.push({ id: 'mullyblock', x: 0, y: 0, w: W, h: H, fn: () => {} });
  ctx.fillStyle = 'rgba(10,11,42,.35)'; ctx.fillRect(0, 0, W, H);
  panel(14, 118, 152, 74, CREAM);
  ctx.fillStyle = '#e49a51'; ctx.fillRect(15, 119, 150, 13);
  drawText('MULLIGAN!', 90, 122, { al: 'c', col: NAVY });
  drawText(`P${p.id + 1}  USE YOUR FREE REDO?`, 90, 137, { al: 'c', col: NAVY });
  drawText('SHOT AND STROKE UNDONE', 90, 147, { al: 'c', col: '#8f87c8' });
  button('mullyredo', 22, 160, 66, 24, 'REDO IT', mullyRedo, { fill: '#8cd354' });
  button('mullykeep', 92, 160, 66, 24, 'KEEP IT', mullyKeep, { fill: '#fdc341' });
}

// 2-player marker over the active golfer (3D mode)
function drawMarkers3D(h) {
  if (!(G.players.length === 2 && G.state === 'aim')) return;
  const p = cur(), A = SC.play && SC.play.actors, gg = A && A.golfers[p.id]; if (!gg) return;
  const [sx, sy] = proj(gg.x, gg.y, visH(h, gg.x, gg.y) + 2.55), by = sy + Math.sin(G.t * 6) * 2;
  ctx.fillStyle = NAVY; ctx.fillRect(Math.round(sx) - 5, Math.round(by) - 1, 11, 7);
  ctx.fillStyle = p.col; ctx.fillRect(Math.round(sx) - 4, Math.round(by), 9, 5);
  ctx.fillStyle = NAVY; ctx.fillRect(Math.round(sx) - 1, Math.round(by) + 6, 3, 3); ctx.fillRect(Math.round(sx), Math.round(by) + 9, 1, 1);
  drawText('P' + (p.id + 1), sx + 1, by - 1, { al: 'c', col: NAVY });
}
