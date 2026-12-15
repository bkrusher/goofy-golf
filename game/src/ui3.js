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

// ---------- panels & buttons: the redesign's UI kit (ui_style.json; preview/game.js panel/button) ----------
// square pixel panels: 1px navy outline, cream fill, 2px bottom shade band, 1px top highlight, soft drop shadow
function pxRect(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function loOf(fill) { const f = String(fill).toLowerCase(); return UIP.lo[f] || (f[0] === '#' && f.length === 7 ? shadeHex(f, 0.84) : null); }
function panel(x, y, w, h, fill = CREAM, lo, hi = UIP.creamHi) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  if (lo === undefined) lo = loOf(fill);
  if (fill === NAVY) lo = null;
  pxRect(x + 1, y + h, w - 1, 2, UIP.shade);
  pxRect(x, y, w, h, NAVY);
  pxRect(x + 1, y + 1, w - 2, h - 2, fill);
  if (lo && h >= 9) pxRect(x + 1, y + h - 3, w - 2, 2, lo);
  if (hi && h >= 6) pxRect(x + 2, y + 1, w - 4, 1, hi);
}
function button(id, x, y, w, h, label, fn, o = {}) {
  const pressed = UI.press === id, dy = pressed ? 1 : 0, fill = o.fill || YEL, sc = o.sc || 1;
  panel(x, y + dy, w, h, fill, undefined, 'rgba(255,255,255,0.7)');
  if (label) drawText(label, Math.round(x + w / 2), Math.round(y + dy + (h - 7 * sc) / 2 - (h >= 12 ? 1 : 0)), { al: 'c', sc, col: o.col || NAVY });
  if (o.icon) o.icon(Math.round(x + w / 2), Math.round(y + h / 2 + dy - 1));
  UI.rects.push({ id, x, y, w, h, fn });
}
function rrect(x, y, w, h) { ctx.beginPath(); ctx.rect(x, y, w, h); }
// soft ground shadow under a golfer drawn in the UI
function footShadow(x, y, rx) { ctx.fillStyle = 'rgba(10,11,42,.22)'; ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y), rx, Math.max(2, rx * 0.28), 0, 0, 7); ctx.fill(); }
const CYCLE = [PINK, YEL, GREEN, BLUE];
const cycleCol = (t, i = 0) => CYCLE[(Math.floor(t * 4) + i) % 4];

// ---------- logo: GOOFY GOLF in the 5x7 pixel font at 5x ----------
// letters cycle pink/yellow/green/blue, 2px navy outline, 4px navy drop, white highlight on the top 2 rows, gentle per-letter bob
function drawLogo(cx, y, t) {
  const words = [['GOOFY', [PINK, YEL, GREEN, BLUE, PINK]], ['GOLF', [YEL, GREEN, BLUE, PINK]]], sc = 5;
  words.forEach(([w, cols], wi) => {
    let x = Math.round(cx - textW(w, sc) / 2);
    for (let i = 0; i < w.length; i++) {
      const yy = y + wi * 44 + Math.round(Math.sin(t * 4 + i * 0.7 + wi) * 1.5);
      for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 4; dy++) {
        if (Math.abs(dx) + Math.abs(dy) > 4) continue;
        drawText(w[i], x + dx, yy + dy, { sc, col: NAVY });
      }
      drawText(w[i], x, yy, { sc, col: cols[i] });
      ctx.save(); ctx.beginPath(); ctx.rect(x, yy, 6 * sc, sc * 2); ctx.clip();
      drawText(w[i], x, yy, { sc, col: 'rgba(255,255,255,0.45)' }); ctx.restore();
      x += 6 * sc;
    }
  });
}

// ---------- title / mode ----------
function drawTitle(dt) {
  menuBackdrop(dt);
  const t = G.t;
  drawLogo(90, 16, t);
  drawText('MINI GOLF MAYHEM', 90, 108, { al: 'c', col: CREAM, ol: NAVY });
  if (G.state === 'title') {
    panel(30, 254, 120, 20, CREAM);
    if (Math.floor(t * 2) % 2 === 0) drawText('TAP TO START', 90, 260, { al: 'c', col: NAVY });
    drawText('1-2 PLAYERS · ' + DATA.courses.length + ' HOLES', 90, 282, { al: 'c', col: CREAM, ol: NAVY });
  } else {
    button('p1', 30, 248, 120, 20, '1 PLAYER', () => { G.mode = 1; G.sel = [null, null]; G.selStep = 0; setState('select'); }, { fill: YEL });
    button('p2', 30, 272, 120, 20, '2 PLAYERS', () => { G.mode = 2; G.sel = [null, null]; G.selStep = 0; setState('select'); }, { fill: MINT });
  }
  soundButtons(5, 301);
}

// ---------- golfer select: a coloured card per golfer ----------
function bannerTitle(text, y, sub) {
  panel(6, y, 168, sub ? 26 : 17, CREAM);
  drawText(text, 90, y + 5, { al: 'c', col: NAVY });
  if (sub) drawText(sub, 90, y + 15, { al: 'c', col: LILAC });
}
function starIcon(x, y) { fxDraw('star', x, y); }
function drawSelect(dt) {
  menuBackdrop(dt);
  const step = G.selStep;
  bannerTitle(G.mode === 2 ? `P${step + 1}: PICK A GOLFER` : 'P1: PICK A GOLFER', 6, G.mode === 2 ? (step === 0 ? 'PLAYER 1 GOES FIRST' : 'PASS THE PHONE!') : 'TAP A CARD TO TEE OFF');
  CHAR_IDS.forEach((c, i) => {
    const r = { x: 6 + (i % 2) * 86, y: 38 + Math.floor(i / 2) * 126, w: 82, h: 120 };
    const taken = G.sel[0] === c && step === 1, sel = G.sel[step] === c || (!taken && Math.floor(G.t / 2.4) % 4 === i);
    const y = r.y - (sel && !taken ? Math.round(Math.abs(Math.sin(G.t * 6)) * 2) : 0);
    const col = taken ? UIP.creamLo : CHARS[c].col;
    panel(r.x, y, r.w, r.h, col, undefined, 'rgba(255,255,255,0.55)');
    panel(r.x + 4, y + 4, r.w - 8, 13, CREAM);
    drawText(CHARS[c].name, r.x + r.w / 2, y + 7, { al: 'c', col: NAVY });
    footShadow(r.x + r.w / 2, y + 92, 17);
    const anim = taken ? 'idle' : (sel && Math.floor(G.t / 2.4) % 2 ? 'krump' : 'idle');
    charDraw(c, anim, G.t + i * 0.3, r.x + r.w / 2, y + 92, 62, { a: taken ? 0.45 : 1, yaw: 0.28 * (i % 2 ? -1 : 1) });
    panel(r.x + 4, y + r.h - 20, r.w - 8, 13, CREAM);
    drawText(taken ? 'P1 PICKED' : TAGS[i], r.x + r.w / 2, y + r.h - 17, { al: 'c', col: NAVY });
    UI.rects.push({ id: 'c' + c, x: r.x, y: r.y, w: r.w, h: r.h, fn: () => { if (taken) return; Snd.click(); G.sel[step] = c; if (G.mode === 2 && step === 0) { G.selStep = 1; } else { G.wscroll = 0; setState('world'); } } });
  });
  button('back', 6, 296, 50, 18, 'BACK', () => { setState('mode'); }, { fill: CREAM });
  soundButtons(143, 298);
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
  bannerTitle('CHOOSE A WORLD', 4, G.mode === 2 ? '2 PLAYERS · GIFT CARDS ON' : 'FIRST ONE TO THE FLAG');
  const cw = 56, ch = 62, x0 = 4, top = 36;
  WORLDS.forEach((w, i) => {
    const cx = x0 + (i % 3) * (cw + 2), cy = top + Math.floor(i / 3) * (ch + 2);
    const best = G.bests[w.id];
    button('w' + i, cx, cy, cw, ch, '', () => { G.world = w; startRound(); }, { fill: CREAM });
    // thumbnail in a 1px navy frame
    const tx = cx + 3, ty = cy + 3, tw = cw - 6, th = 34;
    pxRect(tx - 1, ty - 1, tw + 2, th + 2, NAVY);
    ctx.save(); ctx.beginPath(); ctx.rect(tx, ty, tw, th); ctx.clip();
    if (w.mix) { pxRect(tx, ty, tw, th, YEL); drawText('?', tx + tw / 2, ty + 7, { al: 'c', sc: 3, col: PINK, ol: NAVY }); }
    else {
      const im = worldThumb(i);
      if (im && im.width) { ctx.imageSmoothingEnabled = true; const k = Math.max(tw / im.width, th / im.height), dw = im.width * k, dh = im.height * k; ctx.drawImage(im, tx + (tw - dw) / 2, ty + (th - dh) / 2, dw, dh); ctx.imageSmoothingEnabled = false; }
      else { pxRect(tx, ty, tw, th, w.col); drawText('...', tx + tw / 2, ty + 14, { al: 'c', col: NAVY }); }
    }
    ctx.restore();
    // name plate in the world colour
    const nm = w.name.split(' '), l1 = nm[0], l2 = nm.slice(1).join(' ');
    panel(cx + 3, cy + 39, cw - 6, 20, w.col, undefined, 'rgba(255,255,255,0.55)');
    drawText(l1, cx + cw / 2, cy + 41, { al: 'c', col: NAVY }); if (l2) drawText(l2, cx + cw / 2, cy + 49, { al: 'c', col: NAVY });
    if (best != null) { panel(cx + cw - 20, cy + 1, 20, 10, GREEN); drawText(String(best), cx + cw - 10, cy + 3, { al: 'c', col: NAVY }); }
  });
  button('back', 6, 296, 50, 18, 'BACK', () => { G.selStep = 0; setState('select'); }, { fill: CREAM });
  soundButtons(143, 298);
}
