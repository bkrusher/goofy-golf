'use strict';
// ---------- constants & helpers ----------
const W = 180, H = 320;
const SIN = Math.sin(50 * Math.PI / 180), COS = Math.cos(50 * Math.PI / 180);
const NAVY = '#2b2d42', CREAM = '#fff4e0', PINK = '#ff5c96', YEL = '#ffe278', MINT = '#78e2c8', SKY = '#7ec4ff';
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
// camera: the hole's picture is big; CAM is the top-left corner of the 180x320 window looking at it
const IMGI = { w: 180, h: 320, cx: 4.5, ty: 8.55 };
const CAM = { x: 0, y: 0, tx: 0, ty: 0, z: 1 };       // z = zoom about the screen centre (3D only)
const proj = (x, y, z = 0) => {
  const px = IMGI.w / 2 + (x - IMGI.cx) * 20 - CAM.x, py = IMGI.h / 2 - ((y - IMGI.ty) * SIN + z * COS) * 20 - CAM.y, k = CAM.z;
  return k === 1 ? [px, py] : [90 + (px - 90) * k, 160 + (py - 160) * k];
};
const unproj = (px, py) => {
  const k = CAM.z; if (k !== 1) { px = 90 + (px - 90) / k; py = 160 + (py - 160) / k; }
  return [(px + CAM.x - IMGI.w / 2) / 20 + IMGI.cx, (IMGI.h / 2 - py - CAM.y) / (20 * SIN) + IMGI.ty];
};
const pick = a => a[Math.floor(Math.random() * a.length)];

// ---------- canvases ----------
// #c is the UI canvas, drawn at full device resolution in 180x320 logical units (ctx carries the scale).
// #g3 underneath is the WebGL world (see g3_*.js).
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
let UIK = 1;
function fit() {
  // integer device-pixel scaling keeps the pixel font perfectly crisp
  const s = Math.min(innerWidth / W, innerHeight / H), dpr = window.devicePixelRatio || 1;
  const k = Math.max(1, Math.floor(s * dpr + 0.02));
  cv.width = W * k; cv.height = H * k; UIK = k;
  cv.style.width = (W * k / dpr) + 'px'; cv.style.height = (H * k / dpr) + 'px';
  const wr = document.getElementById('wrap'); if (wr) { wr.style.width = cv.style.width; wr.style.height = cv.style.height; }
  if (window.__g3) fit3D();
}
addEventListener('resize', fit); fit();
function beginUI() { ctx.setTransform(UIK, 0, 0, UIK, 0, 0); ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, W, H); }
function present() {}

// ---------- 5x7 bitmap font ----------
const FONT_SRC = {
  'A': '01110/10001/10001/11111/10001/10001/10001', 'B': '11110/10001/10001/11110/10001/10001/11110',
  'C': '01110/10001/10000/10000/10000/10001/01110', 'D': '11110/10001/10001/10001/10001/10001/11110',
  'E': '11111/10000/10000/11110/10000/10000/11111', 'F': '11111/10000/10000/11110/10000/10000/10000',
  'G': '01110/10001/10000/10111/10001/10001/01111', 'H': '10001/10001/10001/11111/10001/10001/10001',
  'I': '01110/00100/00100/00100/00100/00100/01110', 'J': '00111/00010/00010/00010/00010/10010/01100',
  'K': '10001/10010/10100/11000/10100/10010/10001', 'L': '10000/10000/10000/10000/10000/10000/11111',
  'M': '10001/11011/10101/10101/10001/10001/10001', 'N': '10001/11001/10101/10011/10001/10001/10001',
  'O': '01110/10001/10001/10001/10001/10001/01110', 'P': '11110/10001/10001/11110/10000/10000/10000',
  'Q': '01110/10001/10001/10001/10101/10010/01101', 'R': '11110/10001/10001/11110/10100/10010/10001',
  'S': '01111/10000/10000/01110/00001/00001/11110', 'T': '11111/00100/00100/00100/00100/00100/00100',
  'U': '10001/10001/10001/10001/10001/10001/01110', 'V': '10001/10001/10001/10001/10001/01010/00100',
  'W': '10001/10001/10001/10101/10101/10101/01010', 'X': '10001/10001/01010/00100/01010/10001/10001',
  'Y': '10001/10001/01010/00100/00100/00100/00100', 'Z': '11111/00001/00010/00100/01000/10000/11111',
  '0': '01110/10001/10011/10101/11001/10001/01110', '1': '00100/01100/00100/00100/00100/00100/01110',
  '2': '01110/10001/00001/00010/00100/01000/11111', '3': '11110/00001/00001/01110/00001/00001/11110',
  '4': '00010/00110/01010/10010/11111/00010/00010', '5': '11111/10000/11110/00001/00001/10001/01110',
  '6': '00110/01000/10000/11110/10001/10001/01110', '7': '11111/00001/00010/00100/01000/01000/01000',
  '8': '01110/10001/10001/01110/10001/10001/01110', '9': '01110/10001/10001/01111/00001/00010/01100',
  '!': '00100/00100/00100/00100/00100/00000/00100', '?': '01110/10001/00001/00010/00100/00000/00100',
  '.': '00000/00000/00000/00000/00000/01100/01100', ',': '00000/00000/00000/00000/00110/00100/01000',
  ':': '00000/00110/00110/00000/00110/00110/00000', '-': '00000/00000/00000/11111/00000/00000/00000',
  '+': '00000/00100/00100/11111/00100/00100/00000', "'": '00100/00100/01000/00000/00000/00000/00000',
  '/': '00001/00010/00010/00100/01000/01000/10000', '%': '11001/11010/00010/00100/01000/01011/10011',
  '(': '00010/00100/01000/01000/01000/00100/00010', ')': '01000/00100/00010/00010/00010/00100/01000',
  '#': '01010/01010/11111/01010/11111/01010/01010', '=': '00000/00000/11111/00000/11111/00000/00000',
  '*': '00000/10101/01110/11111/01110/10101/00000', '>': '10000/01000/00100/00010/00100/01000/10000',
  '<': '00001/00010/00100/01000/00100/00010/00001', '~': '00000/01000/10101/00010/00000/00000/00000',
  ' ': '00000/00000/00000/00000/00000/00000/00000',
};
const GLY = {};
for (const k in FONT_SRC) GLY[k] = FONT_SRC[k].split('/').map(r => parseInt(r, 2));
const _tc = new Map();
function textImg(s, sc, col, ol, sh) {
  const key = s + '|' + sc + '|' + col + '|' + ol + '|' + sh;
  let c = _tc.get(key); if (c) return c;
  if (_tc.size > 500) _tc.clear();
  const lines = s.split('\n');
  const lw = lines.map(l => Math.max(0, l.length * 6 - 1) * sc);
  const w = Math.max(...lw), pad = ol ? sc : 0, shy = sh ? sc : 0;
  c = document.createElement('canvas');
  c.width = w + pad * 2; c.height = (lines.length * 8 - 1) * sc + pad * 2 + shy;
  const g = c.getContext('2d');
  const pass = (color, dx, dy) => {
    g.fillStyle = color;
    lines.forEach((l, li) => {
      const ox = pad + dx + Math.floor((w - lw[li]) / 2), oy = pad + dy + li * 8 * sc;
      for (let ci = 0; ci < l.length; ci++) {
        const rows = GLY[l[ci]] || GLY[' '];
        for (let r = 0; r < 7; r++) for (let b = 0; b < 5; b++)
          if (rows[r] & (16 >> b)) g.fillRect(ox + (ci * 6 + b) * sc, oy + r * sc, sc, sc);
      }
    });
  };
  if (sh) pass(sh, 0, sc);
  if (ol) for (const [dx, dy] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) pass(ol, dx * sc, dy * sc);
  pass(col, 0, 0);
  c._pad = pad; _tc.set(key, c); return c;
}
function textW(s, sc = 1) { return Math.max(...s.split('\n').map(l => l.length * 6 - 1)) * sc; }
// opts: sc, col, ol, sh, al ('l','c','r'), a (alpha), s (extra scale factor for animation)
function drawText(s, x, y, o = {}) {
  if (!s) return;
  const sc = o.sc || 1, col = o.col || NAVY;
  const img = textImg(s, sc, col, o.ol || null, o.sh || null);
  const w = img.width, h = img.height;
  let dx = x - img._pad;
  if (o.al === 'c') dx = x - w / 2; else if (o.al === 'r') dx = x - w + img._pad;
  const f = o.s || 1;
  const prev = ctx.globalAlpha; if (o.a !== undefined) ctx.globalAlpha = prev * o.a;
  if (f !== 1) ctx.drawImage(img, Math.round(dx - (w * f - w) / 2), Math.round(y - img._pad - (h * f - h) / 2), Math.round(w * f), Math.round(h * f));
  else ctx.drawImage(img, Math.round(dx), Math.round(y - img._pad));
  ctx.globalAlpha = prev;
}

// ---------- assets ----------
const IMG = {};
function loadAssets() {
  const names = Object.keys(ASSETS);
  return Promise.all(names.map(n => new Promise(res => {
    const im = new Image(); im.onload = () => { IMG[n] = im; res(); }; im.src = ASSETS[n];
  })));
}
const FXA = DATA.fx.frames, HUDA = DATA.hud.frames;
function fxDraw(name, x, y, o = {}) {           // centered at x,y
  const f = FXA[name]; if (!f) return;
  const sc = o.sc || 1;
  const prev = ctx.globalAlpha; if (o.a !== undefined) ctx.globalAlpha = prev * o.a;
  ctx.drawImage(IMG.fx, f.x, f.y, f.w, f.h, Math.round(x - f.w * sc / 2), Math.round(y - f.h * sc / 2), Math.round(f.w * sc), Math.round(f.h * sc));
  ctx.globalAlpha = prev;
}
function hudDraw(name, x, y, o = {}) {          // top-left x,y
  const f = HUDA[name]; const sc = o.sc || 1;
  const prev = ctx.globalAlpha; if (o.a !== undefined) ctx.globalAlpha = prev * o.a;
  ctx.drawImage(IMG.hud, f.x, f.y, f.w, f.h, Math.round(x), Math.round(y), f.w * sc, f.h * sc);
  ctx.globalAlpha = prev;
}

// ---------- panels & buttons (immediate-mode UI) ----------
const UI = { rects: [], press: null };
function panel(x, y, w, h, fill = CREAM, line = NAVY) {
  ctx.fillStyle = 'rgba(43,45,66,.38)'; ctx.fillRect(x + 1, y + 2, w, h);
  ctx.fillStyle = line; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill; ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
}
function button(id, x, y, w, h, label, fn, o = {}) {
  const pressed = UI.press === id;
  const dy = pressed ? 1 : 0;
  const fill = o.fill || YEL, dark = o.dark || 'rgba(43,45,66,.18)';
  ctx.fillStyle = 'rgba(43,45,66,.4)'; ctx.fillRect(x + 1, y + 2, w, h);
  ctx.fillStyle = NAVY; ctx.fillRect(x, y + dy, w, h);
  ctx.fillStyle = fill; ctx.fillRect(x + 1, y + 1 + dy, w - 2, h - 2);
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(x + 2, y + 1 + dy, w - 4, 1);
  ctx.fillStyle = dark; ctx.fillRect(x + 1, y + h - 3 + dy, w - 2, 2);
  if (label) drawText(label, x + w / 2, y + Math.round((h - 7 * (o.sc || 1)) / 2) + dy - (o.sc ? 0 : 0), { al: 'c', sc: o.sc || 1, col: o.col || NAVY });
  if (o.icon) o.icon(x + w / 2, y + h / 2 + dy);
  UI.rects.push({ id, x, y, w, h, fn });
}
function hit(x, y) {
  for (let i = UI.rects.length - 1; i >= 0; i--) { const r = UI.rects[i]; if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return r; }
  return null;
}

// ---------- input ----------
const ptr = { x: 0, y: 0, down: false, hit: null };
function toLogical(e) {
  const r = cv.getBoundingClientRect();
  return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H];
}
const touches = new Map(); let pinch = null, pinchLock = false;
const pinchDist = () => { const [a, b] = [...touches.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
const pinchMid = () => { const [a, b] = [...touches.values()]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  Snd.unlock();
  const [x, y] = toLogical(e); touches.set(e.pointerId, [x, y]);
  if (touches.size === 2) {         // second finger: pinch to zoom, cancel whatever the first finger started
    pinch = { d0: pinchDist() }; pinchLock = true; ptr.down = false; ptr.hit = null; UI.press = null;
    if (window.onPinchStart) window.onPinchStart();
    return;
  }
  if (touches.size > 2 || pinchLock) return;
  ptr.x = x; ptr.y = y; ptr.down = true;
  ptr.hit = hit(x, y); UI.press = ptr.hit ? ptr.hit.id : null;
  if (window.onPtrDown) window.onPtrDown(x, y, ptr.hit);
});
cv.addEventListener('pointermove', e => {
  const [x, y] = toLogical(e);
  if (touches.has(e.pointerId)) touches.set(e.pointerId, [x, y]);
  if (pinch && touches.size === 2) { const m = pinchMid(); if (window.onPinch) window.onPinch(pinchDist() / pinch.d0, m[0], m[1]); return; }
  if (pinchLock) return;
  ptr.x = x; ptr.y = y;
  if (ptr.down && window.onPtrMove) window.onPtrMove(x, y);
});
function ptrUp(e) {
  Snd.unlock();
  touches.delete(e.pointerId);
  if (pinchLock) { if (touches.size < 2) pinch = null; if (touches.size === 0) pinchLock = false; return; }
  if (!ptr.down) return; ptr.down = false;
  const [x, y] = toLogical(e); ptr.x = x; ptr.y = y;
  const h = hit(x, y); const pressed = UI.press; UI.press = null;
  if (ptr.hit && h && h.id === ptr.hit.id && pressed === h.id) { Snd.click(); h.fn(); ptr.hit = null; return; }
  if (window.onPtrUp) window.onPtrUp(x, y, ptr.hit);
  ptr.hit = null;
}
cv.addEventListener('pointerup', ptrUp);
cv.addEventListener('pointercancel', ptrUp);
['touchend', 'click', 'keydown'].forEach(t => document.addEventListener(t, () => Snd.unlock(), { passive: true }));      // iOS only starts sound from some kinds of tap, so try on all of them
// desktop: mouse wheel / trackpad pinch zooms too (handy for testing)
cv.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = toLogical(e); if (window.onWheelZoom) window.onWheelZoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), x, y); }, { passive: false });
['touchstart', 'touchmove', 'gesturestart'].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));
document.addEventListener('contextmenu', e => e.preventDefault());
