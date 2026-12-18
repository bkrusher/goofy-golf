'use strict';
// =====================================================================================
//  Menus in the new art direction: 3D island backdrop, chunky logo, golfers on pedestals,
//  world cards with live 3D thumbnails. (Loaded after screens.js: these replace the old versions.)
// =====================================================================================

// ---------- 3D menu backdrop ----------
function ensureMenuScene() {
  if (SC.menu) return SC.menu;
  const h = makeHole(0, 'sunny', 1), scene = new T3.Scene(), root = buildCourse3D(h); scene.add(root);
  const pal = root.userData.pal; scene.background = skyTexture(pal.sky[0], pal.sky[1], pal.sky[2]);
  const chars = CHAR_IDS.map(id => { const c = new Char3D(id); scene.add(c.root); return c; });
  SC.menu = { scene, root, h, chars, cam: new T3.OrthographicCamera(-1, 1, 1, -1, 1, 400), tx: h.tee[0], ty: h.tee[1] + 4 };
  return SC.menu;
}
function menuCam(cam, tx, ty, zoom) {
  const tgt = V3(tx, ty, 0); cam.position.copy(tgt).addScaledVector(_cdir, 120); cam.up.copy(_cup); cam.lookAt(tgt);
  cam.left = -W / 40 / zoom; cam.right = W / 40 / zoom; cam.top = H / 40 / zoom; cam.bottom = -H / 40 / zoom; cam.near = 1; cam.far = 400; cam.updateProjectionMatrix();
}
function draw3DMenu(dt, kind) {
  if (!init3D()) return false;
  const M = ensureMenuScene(), h = M.h; R3.t += dt; SHADER_TIME.value = R3.t;
  const title = kind === 'title', zoom = title ? 0.92 : 0.7;
  const tx = h.tee[0] + 0.4 + Math.sin(R3.t * 0.11) * (title ? 0.25 : 1.6), ty = h.tee[1] + (title ? 4.6 : 6.5) + Math.sin(R3.t * 0.07) * (title ? 0.15 : 1.2);
  menuCam(M.cam, tx, ty, zoom);
  const u = M.root.userData; if (u.flag) waveFlag(u.flag, R3.t); if (u.windmill) u.windmill.rotation.z -= dt * 0.7;
  if (u.clouds) for (const c of u.clouds.children) { c.position.x += c.userData.v * dt; if (c.position.x > c.userData.cx + c.userData.span / 2) c.position.x -= c.userData.span; }
  const anims = ['krump', 'moon', 'flipoff', 'facepalm'];
  M.chars.forEach((c, i) => {
    c.root.visible = title;
    if (!title) return;
    const sx = 30 + i * 40, sy = 222 + (i % 2) * 7, wx = tx + (sx - 90) / (20 * zoom), wy = ty + (160 - sy) / (20 * zoom * SIN);
    const z = visH(h, wx, wy); c.root.position.set(wx, z, -wy); c.root.rotation.x = -CHAR_TILT; c.root.scale.setScalar(1.0);
    c.yawG.rotation.y = (i - 1.5) * 0.22;
    const slot = Math.floor(R3.t / 2.6), an = (slot + i) % 5 === 4 ? 'cheer' : anims[(slot + i) % 4];
    animChar(c, an, R3.t + i * 0.37, dt);
  });
  R3.rd.render(M.scene, M.cam);
  return true;
}
function menuBackdrop(dt) {
  const k = { title: 'title', mode: 'title' }[G.state] || 'menu';
  // warm up the world-card thumbnails in the background while the player is still on the title / golfer screens
  if ((G.state === 'mode' || G.state === 'select') && G.stateT > 0.6 && R3.ok && (G.t - (THUMBS._last || 0)) > 0.35) {
    const i = WORLDS.findIndex((w, k2) => !w.mix && !THUMBS[k2]); if (i >= 0) { THUMBS._last = G.t; worldThumb(i); }
  }
  if (!draw3DMenu(dt, k)) { drawSky('sunny', G.t, 4); return; }
  if (k !== 'title') { ctx.fillStyle = 'rgba(255,244,224,.18)'; ctx.fillRect(0, 0, W, H); }
}

// ---------- golfers drawn into the UI (cards, banners, results) via the 3D portrait renderer ----------
function miniDraw(ch, anim, fr, sx, sy, flip) { charDraw(ch, anim, G.t + sx * 0.013, sx, sy, 34, { flip }); }
function bigDraw(ch, anim, fr, sx, sy, sc = 1, flip = false) { charDraw(ch, anim, G.t + sx * 0.013, sx, sy, 46 * sc, { flip }); }

// ---------- rounded panels & buttons ----------
function rrect(x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}
function panel(x, y, w, h, fill = CREAM, line = NAVY) {
  const r = Math.min(5, h / 3, w / 3);
  ctx.fillStyle = 'rgba(43,45,66,.32)'; rrect(x + 0.5, y + 2, w, h, r); ctx.fill();
  ctx.fillStyle = line; rrect(x - 0.5, y - 0.5, w + 1, h + 1, r + 0.5); ctx.fill();
  ctx.fillStyle = fill; rrect(x + 1, y + 1, w - 2, h - 2, Math.max(1, r - 1)); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(x + r, y + 1.5, w - r * 2, 0.75);
}
function button(id, x, y, w, h, label, fn, o = {}) {
  const pressed = UI.press === id, dy = pressed ? 1 : 0, r = Math.min(5, h / 2.6);
  const fill = o.fill || YEL;
  ctx.fillStyle = 'rgba(43,45,66,.38)'; rrect(x + 0.5, y + 2, w, h, r); ctx.fill();
  ctx.fillStyle = NAVY; rrect(x - 0.5, y - 0.5 + dy, w + 1, h + 1, r + 0.5); ctx.fill();
  ctx.fillStyle = fill; rrect(x + 1, y + 1 + dy, w - 2, h - 2, Math.max(1, r - 1)); ctx.fill();
  ctx.save(); rrect(x + 1, y + 1 + dy, w - 2, h - 2, Math.max(1, r - 1)); ctx.clip();
  ctx.fillStyle = 'rgba(43,45,66,.14)'; ctx.fillRect(x + 1, y + h * 0.62 + dy, w - 2, h);
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(x + r * 0.6, y + 1.6 + dy, w - r * 1.2, 1);
  ctx.restore();
  if (label) drawText(label, x + w / 2, y + Math.round((h - 7 * (o.sc || 1)) / 2) + dy, { al: 'c', sc: o.sc || 1, col: o.col || NAVY });
  if (o.icon) o.icon(x + w / 2, y + h / 2 + dy);
  UI.rects.push({ id, x, y, w, h, fn });
}

// ---------- chunky extruded logo (rounded system font, navy outline, extrusion) ----------
const LOGO_FONT = '"Arial Rounded MT Bold", "Arial Rounded MT", "Nunito", "Baloo 2", "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
function logoWord(s, cx, y, px, cols, t, ph = 0) {
  ctx.save();
  ctx.font = `900 ${px}px ${LOGO_FONT}`; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  const ws = [...s].map(ch => ctx.measureText(ch).width * 0.92), tot = ws.reduce((a, b) => a + b, 0);
  let x = cx - tot / 2;
  [...s].forEach((ch, i) => {
    const yy = y + Math.sin(t * 2.6 + i * 0.8 + ph) * 2.0, xc = x + ws[i] / 2, rot = Math.sin(t * 1.7 + i * 1.3 + ph) * 0.05;
    ctx.save(); ctx.translate(xc, yy); ctx.rotate(rot); ctx.textAlign = 'center';
    for (let d = Math.round(px * 0.13); d >= 1; d--) { ctx.strokeStyle = '#1d1e30'; ctx.lineWidth = px * 0.2; ctx.strokeText(ch, 0, d); ctx.fillStyle = '#1d1e30'; ctx.fillText(ch, 0, d); }
    ctx.strokeStyle = NAVY; ctx.lineWidth = px * 0.2; ctx.strokeText(ch, 0, 0);
    const gr = ctx.createLinearGradient(0, -px * 0.75, 0, 0); gr.addColorStop(0, mixHex(cols[i % cols.length], '#ffffff', 0.35)); gr.addColorStop(0.55, cols[i % cols.length]); gr.addColorStop(1, shadeHex(cols[i % cols.length], 0.86));
    ctx.fillStyle = gr; ctx.fillText(ch, 0, 0);
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(-ws[i] * 0.18, -px * 0.56, ws[i] * 0.12, px * 0.06, -0.3, 0, 7); ctx.fill();
    ctx.restore();
    x += ws[i];
  });
  ctx.restore();
}

// ---------- title / mode ----------
function drawTitle(dt) {
  menuBackdrop(dt);
  const t = G.t;
  // logo plate
  // flag poking out of the logo
  const fx_ = 112, fy = 30;
  ctx.fillStyle = NAVY; ctx.fillRect(fx_, fy - 22, 2.5, 26); ctx.fillStyle = '#ffffff'; ctx.fillRect(fx_ + 0.6, fy - 21, 1.2, 24);
  const wv = Math.sin(t * 6) * 1.5;
  ctx.fillStyle = NAVY; ctx.beginPath(); ctx.moveTo(fx_ + 2, fy - 23); ctx.quadraticCurveTo(fx_ + 10, fy - 23 + wv, fx_ + 18, fy - 18); ctx.lineTo(fx_ + 2, fy - 12); ctx.fill();
  ctx.fillStyle = '#ff4f62'; ctx.beginPath(); ctx.moveTo(fx_ + 2.5, fy - 21.5); ctx.quadraticCurveTo(fx_ + 9, fy - 21 + wv, fx_ + 15.5, fy - 18); ctx.lineTo(fx_ + 2.5, fy - 13.5); ctx.fill();
  logoWord('GOOFY', 90, 58, 40, ['#ffd23a', '#ff9a4a', '#ff6aa8', '#5fd6c8', '#6aa8ff'], t, 0);
  logoWord('GOLF', 90, 104, 50, ['#5fd6c8', '#ff6aa8', '#ffd23a', '#6aa8ff'], t, 1.4);
  if (false) {
  ctx.fillStyle = NAVY; ctx.fillRect(fx_, fy - 22, 2.5, 24); ctx.fillStyle = '#ffffff'; ctx.fillRect(fx_ + 0.6, fy - 21, 1.2, 22);
  ctx.fillStyle = NAVY; ctx.beginPath(); ctx.moveTo(fx_ + 2, fy - 23); ctx.lineTo(fx_ + 17, fy - 18); ctx.lineTo(fx_ + 2, fy - 12); ctx.fill();
  ctx.fillStyle = '#ff4f62'; ctx.beginPath(); ctx.moveTo(fx_ + 2.5, fy - 21.5); ctx.lineTo(fx_ + 14.5, fy - 18); ctx.lineTo(fx_ + 2.5, fy - 13.5); ctx.fill();
  }
  const bx = 90 + Math.sin(t * 1.3) * 62, by = 136 - Math.abs(Math.sin(t * 2.8)) * 16;
  ctx.fillStyle = 'rgba(43,45,66,.28)'; ctx.beginPath(); ctx.ellipse(bx, 143, 5, 1.6, 0, 0, 7); ctx.fill();
  ctx.fillStyle = NAVY; ctx.beginPath(); ctx.arc(bx, by, 5, 0, 7); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(bx, by, 4, 0, 7); ctx.fill();
  ctx.fillStyle = '#d8dceb'; ctx.beginPath(); ctx.arc(bx + 1.2, by + 1.2, 2.4, 0, 7); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(bx - 0.6, by - 0.8, 2.6, 0, 7); ctx.fill();
  if (G.state === 'title') {
    const p = 0.5 + 0.5 * Math.sin(t * 5);
    panel(26, 252, 128, 22, CREAM);
    drawText('TAP TO START', 90, 259, { al: 'c', sc: 1, col: NAVY });
    for (const s of [-1, 1]) drawText(s < 0 ? '<' : '>', 90 + s * (52 + p * 3), 259, { al: 'c', col: '#ffb020', ol: NAVY });
    drawText('1-3 PLAYERS  *  ' + DATA.courses.length + ' HOLES', 90, 282, { al: 'c', col: '#fff', ol: NAVY });
  } else {
    button('p1', 30, 220, 120, 20, '1 PLAYER', () => { G.mode = 1; G.sel = [null, null, null]; G.archSel = [null, null, null]; G.ballSel = [null, null, null]; G.selPhase = 'golfer'; G.selStep = 0; setState('select'); }, { sc: 2, fill: YEL });
    button('p2', 30, 246, 120, 20, '2 PLAYERS', () => { G.mode = 2; G.sel = [null, null, null]; G.archSel = [null, null, null]; G.ballSel = [null, null, null]; G.selPhase = 'golfer'; G.selStep = 0; setState('select'); }, { sc: 2, fill: MINT });
    button('p3', 30, 272, 120, 20, '3 PLAYERS', () => { G.mode = 3; G.sel = [null, null, null]; G.archSel = [null, null, null]; G.ballSel = [null, null, null]; G.selPhase = 'golfer'; G.selStep = 0; setState('select'); }, { sc: 2, fill: SKY });
  }
  soundButtons(5, 301);
}

// ---------- golfer select: golfers on pedestals ----------
function bannerTitle(text, y, sub) {
  panel(10, y, 160, sub ? 26 : 18, CREAM);
  drawText(text, 90, y + 6, { al: 'c', col: NAVY });
  for (const s of [-1, 1]) { const sx = 90 + s * (textW(text) / 2 + 10); starIcon(sx, y + 9, 4.2); }
  if (sub) drawText(sub, 90, y + 16, { al: 'c', col: '#8a6bb0' });
}
function starIcon(x, y, r, col = '#ffd23a') {
  ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath();
  ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = NAVY; ctx.lineWidth = 0.8; ctx.stroke();
}
// ---------- archetype select: shown after each player picks a golfer ----------
function drawArch(dt) {
  menuBackdrop(dt);
  const step = G.selStep, who = CHARS[G.sel[step]].name;
  bannerTitle(G.mode > 1 ? `P${step + 1}: PICK AN ARCHETYPE` : 'PICK AN ARCHETYPE', 6, `${who}'S PLAY STYLE`);
  ARCH_IDS.forEach((id, i) => {
    const A = ARCH[id], x = 10, y = 38 + i * 61, w = 160, h = 58;
    button('a' + id, x, y, w, h, '', () => {
      G.archSel[step] = id; G.selPhase = 'ball';
    }, { fill: A.fill, dark: 'rgba(43,45,66,.08)' });
    drawText(A.name, x + 8, y + 6, { col: NAVY });
    A.lines.forEach((ln, k) => drawText(ln, x + 8, y + 17 + k * 9, { col: ln[0] === '+' ? '#1f7a4d' : ln[0] === '-' ? '#c23a58' : '#5a5470' }));
  });
  button('back', 8, 296, 50, 16, 'BACK', () => { G.selPhase = 'golfer'; }, { fill: '#e8e0d0' });
  soundButtons(140, 296);
}
// ---------- ball select: after the archetype ----------
function drawBallPick(dt) {
  menuBackdrop(dt);
  const step = G.selStep;
  bannerTitle(G.mode > 1 ? `P${step + 1}: PICK A BALL` : 'PICK A BALL', 6, 'PUTTS ALWAYS ROLL NORMAL');
  BALL_IDS.forEach((id, i) => {
    const B = BALLS[id], x = 10, y = 38 + i * 61, w = 160, h = 58;
    button('b' + id, x, y, w, h, '', () => {
      G.ballSel[step] = id;
      if (step < G.mode - 1) { G.selStep = step + 1; G.selPhase = 'golfer'; } else { G.wscroll = 0; setState('world'); }
    }, { fill: B.fill, dark: 'rgba(43,45,66,.08)' });
    drawText(B.name, x + 8, y + 6, { col: NAVY });
    B.lines.forEach((ln, k) => drawText(ln, x + 8, y + 17 + k * 9, { col: ln[0] === '+' ? '#1f7a4d' : ln[0] === '-' ? '#c23a58' : '#5a5470' }));
  });
  button('back', 8, 296, 50, 16, 'BACK', () => { G.selPhase = 'arch'; }, { fill: '#e8e0d0' });
  soundButtons(140, 296);
}
function drawSelect(dt) {
  if (G.selPhase === 'ball') { drawBallPick(dt); return; }
  if (G.selPhase === 'arch') { drawArch(dt); return; }
  menuBackdrop(dt);
  const step = G.selStep;
  bannerTitle(G.mode > 1 ? `P${step + 1}: PICK A GOLFER` : 'SELECT YOUR GOLFER', 6, G.mode > 1 ? (step === 0 ? 'PLAYER 1 GOES FIRST' : 'PASS THE PHONE!') : 'TAP ONE TO START');
  CHAR_IDS.forEach((c, i) => {
    const cx = 47 + (i % 2) * 86, base = 128 + Math.floor(i / 2) * 128;
    const takenBy = G.sel.slice(0, step).indexOf(c), taken = takenBy >= 0, bob = taken ? 0 : Math.sin(G.t * 3 + i) * 1.2;
    const anim = taken ? 'idle' : (Math.floor(G.t / 3 + i * 0.5) % 3 === 0 ? 'krump' : 'idle');
    // soft spotlight
    const gr = ctx.createRadialGradient(cx, base - 30, 4, cx, base - 30, 46); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gr; ctx.fillRect(cx - 46, base - 80, 92, 92);
    charDraw(c, anim, G.t + i * 0.7, cx, base - 6 + bob, 70, { ped: true, a: taken ? 0.45 : 1, yaw: 0.28 * (i % 2 ? -1 : 1) });
    button('c' + c, cx - 38, base + 4, 76, 20, CHARS[c].name, () => { if (taken) return; G.sel[step] = c; G.selPhase = 'arch'; },
      { fill: taken ? '#cfc8bc' : CHARS[c].col, sc: 1 });
    UI.rects.push({ id: 'c' + c, x: cx - 40, y: base - 88, w: 80, h: 92, fn: UI.rects[UI.rects.length - 1].fn });
    drawText(taken ? `P${takenBy + 1} PICKED` : TAGS[i], cx, base + 28, { al: 'c', col: '#fff', ol: NAVY });
  });
  button('back', 8, 296, 50, 16, 'BACK', () => { if (step === 0) setState('mode'); else { G.selStep = step - 1; G.selPhase = 'ball'; } }, { fill: '#e8e0d0' });
  soundButtons(140, 296);
}

// ---------- world select: cards with live 3D thumbnails ----------
const THUMBS = {};
function worldThumb(i) {
  const w = WORLDS[i]; if (w.mix || THUMBS[i]) return THUMBS[i] || null;
  if (THUMBS._busy === G.t) return null;                 // one per frame
  THUMBS._busy = G.t;
  if (!init3D() || !initPortrait()) return null;
  try {
    const h = makeHole(w.holes[0], 'sunny', 1), scene = new T3.Scene(), root = buildCourse3D(h); scene.add(root);
    const pal = root.userData.pal; scene.background = skyTexture(pal.sky[0], pal.sky[1], pal.sky[2]);
    root.traverse(o => { if (o.isDirectionalLight) o.castShadow = false; });
    const C = courseCtx(h), cx = (C.X0 + C.X1) / 2, cy = (C.Y0 + C.Y1) / 2, ww = C.X1 - C.X0, hh = (C.Y1 - C.Y0) * SIN + 2.4;
    const half = Math.max(ww * 0.75 / 1.333, hh) / 2 * 0.62, cam = new T3.OrthographicCamera(-half * 1.333, half * 1.333, half, -half, 1, 400);
    menuCam(cam, cx, cy - 0.6, 1); cam.left = -half * 1.333; cam.right = half * 1.333; cam.top = half; cam.bottom = -half; cam.updateProjectionMatrix();
    PORT.rd.setSize(384, 288, false); PORT.rd.render(scene, cam);
    const tc = document.createElement('canvas'); tc.width = 192; tc.height = 144; tc.getContext('2d').drawImage(PORT.cv, 0, 0, 384, 288, 0, 0, 192, 144);
    PORT.rd.setSize(384, 384, false);
    disposeTree(root); scene.background.dispose();
    THUMBS[i] = tc; return tc;
  } catch (e) { console.error('thumb', e); THUMBS[i] = document.createElement('canvas'); return null; }
}
function drawWorld(dt) {
  menuBackdrop(dt);
  bannerTitle('CHOOSE A WORLD', 4, G.mode > 1 ? `${G.mode} PLAYERS - GIFT CARDS ON` : 'FIRST ONE TO THE FLAG');
  const cw = 56, ch = 62, x0 = 4, top = 36;
  WORLDS.forEach((w, i) => {
    const cx = x0 + (i % 3) * (cw + 2), cy = top + Math.floor(i / 3) * (ch + 2);
    const best = G.bests[w.id];
    button('w' + i, cx, cy, cw, ch, '', () => { G.world = w; startRound(); }, { fill: '#fff4e0' });
    // thumbnail
    const tx = cx + 3, ty = cy + 3, tw = cw - 6, th = 34;
    ctx.fillStyle = NAVY; rrect(tx - 0.5, ty - 0.5, tw + 1, th + 1, 3); ctx.fill();
    ctx.save(); rrect(tx, ty, tw, th, 2.5); ctx.clip();
    if (w.mix) { ctx.fillStyle = '#ffe278'; ctx.fillRect(tx, ty, tw, th); drawText('?', tx + tw / 2, ty + 7, { al: 'c', sc: 3, col: PINK, ol: NAVY }); }
    else {
      const im = worldThumb(i);
      if (im && im.width) { ctx.imageSmoothingEnabled = true; const k = Math.max(tw / im.width, th / im.height), dw = im.width * k, dh = im.height * k; ctx.drawImage(im, tx + (tw - dw) / 2, ty + (th - dh) / 2, dw, dh); ctx.imageSmoothingEnabled = false; }
      else { ctx.fillStyle = w.col; ctx.fillRect(tx, ty, tw, th); drawText('...', tx + tw / 2, ty + 14, { al: 'c', col: NAVY }); }
    }
    ctx.restore();
    // name plate in the world colour
    const nm = w.name.split(' '), l1 = nm[0], l2 = nm.slice(1).join(' ');
    ctx.fillStyle = w.col; rrect(cx + 3, cy + 39, cw - 6, 20, 3); ctx.fill();
    drawText(l1, cx + cw / 2, cy + 41, { al: 'c', col: NAVY }); if (l2) drawText(l2, cx + cw / 2, cy + 50, { al: 'c', col: NAVY });
    if (best != null) { panel(cx + cw - 22, cy + 1, 22, 10, '#9fe8b0'); drawText(String(best), cx + cw - 11, cy + 3, { al: 'c', col: NAVY }); }
  });
  button('back', 8, 296, 50, 16, 'BACK', () => { G.selStep = 0; G.selPhase = 'golfer'; setState('select'); }, { fill: '#e8e0d0' });
  soundButtons(140, 296);
}

// ---------- smooth vector effects (replace the old pixel sprites) ----------
const CONF_COL = { confetti_pink: '#ff6aa8', confetti_yellow: '#ffd23a', confetti_blue: '#6aa8ff', confetti_green: '#6cd06a' };
function fxDraw(name, x, y, o = {}) {
  const sc = o.sc || 1, prev = ctx.globalAlpha; if (o.a !== undefined) ctx.globalAlpha = prev * o.a;
  const k = parseInt(name.split('_')[1] || '0', 10) || 0, base = name.split('_')[0];
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  switch (base) {
    case 'star': ctx.lineWidth = 1.1; starIcon(0, 0, 4.4, '#ffd23a'); break;
    case 'heart': ctx.beginPath(); ctx.moveTo(0, 3.6); ctx.bezierCurveTo(-5.5, -0.5, -3.2, -5, 0, -2); ctx.bezierCurveTo(3.2, -5, 5.5, -0.5, 0, 3.6);
      ctx.fillStyle = '#ff5c96'; ctx.fill(); ctx.strokeStyle = NAVY; ctx.lineWidth = 0.9; ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(-1.8, -1.6, 0.9, 0, 7); ctx.fill(); break;
    case 'sweat': ctx.beginPath(); ctx.moveTo(0, -4); ctx.quadraticCurveTo(3.2, 0.5, 0, 3); ctx.quadraticCurveTo(-3.2, 0.5, 0, -4); ctx.fillStyle = '#8fd4ff'; ctx.fill(); ctx.strokeStyle = NAVY; ctx.lineWidth = 0.8; ctx.stroke(); break;
    case 'anger': ctx.strokeStyle = '#ff3a4a'; ctx.lineWidth = 1.5;
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.beginPath(); ctx.moveTo(a * 1, b * 3.5); ctx.quadraticCurveTo(a * 1.2, b * 1.2, a * 3.5, b * 1); ctx.stroke(); } break;
    case 'puff': { const r = 2.2 + k * 1.4; ctx.fillStyle = `rgba(255,255,255,${0.95 - k * 0.22})`; ctx.strokeStyle = `rgba(150,160,190,${0.6 - k * 0.15})`; ctx.lineWidth = 0.6;
      for (const [dx, dy, rr] of [[0, 0, 1], [-r * 0.8, r * 0.2, 0.7], [r * 0.8, r * 0.25, 0.72], [0, -r * 0.5, 0.7]]) { ctx.beginPath(); ctx.arc(dx, dy, r * rr, 0, 7); ctx.fill(); ctx.stroke(); } break; }
    case 'splash': { const r = 3 + k * 2.2; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4; ctx.fillStyle = '#9fdcff';
      for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.1 + 0.8 * i / 6), dx = Math.cos(a) * r, dy = Math.sin(a) * r * 1.2; ctx.beginPath(); ctx.arc(dx, dy - k, 1.2 + (i % 2) * 0.5, 0, 7); ctx.fill(); }
      ctx.beginPath(); ctx.ellipse(0, 1, r, r * 0.35, 0, 0, 7); ctx.stroke(); break; }
    case 'sparkle': { const r = 2.4 + (k === 1 ? 1.6 : k === 2 ? 0.8 : 0); ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#ffd23a'; ctx.lineWidth = 0.7;
      ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * 0.28 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke(); break; }
    default: if (CONF_COL[name]) { ctx.fillStyle = CONF_COL[name]; ctx.fillRect(-1.5, -2, 3, 4); }
  }
  ctx.restore(); ctx.globalAlpha = prev;
}
