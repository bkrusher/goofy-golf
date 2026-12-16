'use strict';
// ---------- course strategy map (opens from the MAP button) ----------
const MAPC = {
  '.': [143, 220, 122], 'T': [143, 220, 122], 'H': [143, 220, 122], 'r': [79, 160, 90], 'g': [184, 240, 138], 's': [240, 216, 144],
  'm': [138, 96, 64], '~': [74, 168, 232], 'l': [255, 122, 58], 'i': [205, 242, 255], 'b': [111, 184, 96],
  '^': [201, 160, 255], 'v': [201, 160, 255], '<': [201, 160, 255], '>': [201, 160, 255],
};
const MAPNAME = { '.': 'FAIRWAY', 'T': 'FAIRWAY', 'H': 'FAIRWAY', 'r': 'ROUGH', 'g': 'GREEN', 's': 'SAND', 'm': 'MUD', '~': 'WATER', 'l': 'LAVA', 'i': 'ICE', 'b': 'BERM', '^': 'BELT', 'v': 'BELT', '<': 'BELT', '>': 'BELT' };
const MAPLEG = [['.', 'FAIRWAY'], ['g', 'GREEN'], ['r', 'ROUGH'], ['s', 'SAND'], ['m', 'MUD'], ['~', 'WATER'], ['i', 'ICE'], ['l', 'LAVA'], ['^', 'BELT']];
const RINGCOL = ['#ff5c96', '#ffe278', '#78e2c8', '#ffffff'];

function mapBox(h) {        // bounding box of the playable cells, in cells
  if (h.mbox) return h.mbox;
  let i0 = 1e9, j0 = 1e9, i1 = -1, j1 = -1;
  for (let r = 0; r < h.gh; r++) for (let i = 0; i < h.gw; i++) if (h.rows[r][i] !== '#') { const j = h.gh - 1 - r; if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j; }
  const m = 1; i0 = Math.max(0, i0 - m); j0 = Math.max(0, j0 - m); i1 = Math.min(h.gw - 1, i1 + m); j1 = Math.min(h.gh - 1, j1 + m);
  return h.mbox = { x0: i0 * h.cs, x1: (i1 + 1) * h.cs, y0: j0 * h.cs, y1: (j1 + 1) * h.cs };
}
// terrain picture: one pixel per sample, hill-shaded, with faint contour lines
function mapBase(h, ppu) {
  const B = mapBox(h), w = Math.ceil((B.x1 - B.x0) * ppu), hh = Math.ceil((B.y1 - B.y0) * ppu);
  const cv2 = document.createElement('canvas'); cv2.width = w; cv2.height = hh;
  const c2 = cv2.getContext('2d'), im = c2.createImageData(w, hh), d = im.data, H = new Float32Array(w * hh), ch = new Array(w * hh);
  for (let py = 0; py < hh; py++) for (let px = 0; px < w; px++) {
    const x = B.x0 + (px + 0.5) / ppu, y = B.y1 - (py + 0.5) / ppu, k = py * w + px, c = cellAt(h, x, y);
    ch[k] = c;
    if (c === '#') { d[k * 4 + 3] = 0; continue; }
    const col = MAPC[c] || MAPC['.'], g = gGrad(h, x, y), z = gH(h, x, y); H[k] = z;
    const nn = Math.hypot(g[0], g[1], 1), lam = (g[0] * 0.5 - g[1] * 0.5 + 0.7) / nn;
    const f = clamp(1 + (lam - 0.7) * 1.9 + z * 0.12, 0.62, 1.45);
    d[k * 4] = clamp(col[0] * f, 0, 255); d[k * 4 + 1] = clamp(col[1] * f, 0, 255); d[k * 4 + 2] = clamp(col[2] * f, 0, 255); d[k * 4 + 3] = 255;
  }
  for (let py = 0; py < hh - 1; py++) for (let px = 0; px < w - 1; px++) {      // contour lines every 0.2 units of height
    const k = py * w + px; if (ch[k] === '#' || ch[k] === '~' || ch[k] === 'l') continue;
    if (Math.floor(H[k] / 0.2) !== Math.floor(H[k + 1] / 0.2) || Math.floor(H[k] / 0.2) !== Math.floor(H[k + w] / 0.2)) { d[k * 4] *= 0.82; d[k * 4 + 1] *= 0.82; d[k * 4 + 2] *= 0.82; }
  }
  c2.putImageData(im, 0, 0);
  return cv2;
}
function mapPresent(h) {
  const seen = new Set(); for (let r = 0; r < h.gh; r++) for (const c of h.rows[r]) seen.add(MAPNAME[c] ? (BELT[c] ? '^' : c === 'T' || c === 'H' ? '.' : c) : null);
  return MAPLEG.filter(([c]) => seen.has(c));
}
function mapOpen() {
  const p = cur(); if (G.state !== 'aim') return;
  G.mapOpen = true; G.mapPt = null; G.mapDrag = false; G.drag = null; G.pan = null; calcRanges(p);
}
function mapClose() { G.mapOpen = false; G.mapDrag = false; }
// tap / drag on the map drops the target marker
function mapTap(x, y) {
  const M = G.mapM; if (!M) return;
  if (x < M.x || y < M.y || x > M.x + M.w || y > M.y + M.h) return;
  const B = mapBox(G.hole), wx = B.x0 + (x - M.x) / M.ppu, wy = B.y1 - (y - M.y) / M.ppu;
  G.mapPt = [clamp(wx, 0.05, G.hole.gw * G.hole.cs - 0.05), clamp(wy, 0.05, G.hole.gh * G.hole.cs - 0.05)];
}
function mapLook() {      // jump the real camera to the marker
  const h = G.hole; if (!G.mapPt) return;
  const [x, y] = G.mapPt, [cx, cy] = camFocus(x, y, gH(h, x, y), 90, 150);
  CAM.x = cx; CAM.y = cy; G.scout = true; G.camFree = true; G.pan = null; clampCam(); mapClose();
}
function pickFor(p, d) {
  let pick = p.ranges.indexOf(Math.max(...p.ranges));
  for (const i of [3, 2, 1, 0]) if (p.ranges[i] >= d * 0.95) { pick = i; break; }
  return pick;
}
function mapArrow(x, y, dx, dy, L, col) {
  const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m;
  ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.beginPath();
  ctx.moveTo(x - dx * L, y - dy * L); ctx.lineTo(x + dx * L, y + dy * L);
  ctx.moveTo(x + dx * L, y + dy * L); ctx.lineTo(x + dx * L * 0.3 - dy * L * 0.6, y + dy * L * 0.3 + dx * L * 0.6);
  ctx.moveTo(x + dx * L, y + dy * L); ctx.lineTo(x + dx * L * 0.3 + dy * L * 0.6, y + dy * L * 0.3 - dx * L * 0.6);
  ctx.stroke();
}

function drawMap() {
  if (!G.mapOpen) return;
  if (G.state !== 'aim' || G.paused) { mapClose(); return; }
  const h = G.hole, p = cur(), B = mapBox(h);
  // blocker so nothing under the map is tappable; taps on it go to mapTap through onPtrDown
  UI.rects.push({ id: 'mapblock', x: 0, y: 0, w: W, h: H, fn: () => { G.mapDrag = false; } });
  ctx.fillStyle = 'rgba(43,45,66,.78)'; ctx.fillRect(0, 0, W, H);
  panel(4, 28, 172, 260, '#2b3a55', NAVY);
  drawText(`MAP  HOLE ${h.num}  PAR ${h.spec.par}`, 10, 33, { col: CREAM });
  button('mapclose', 148, 31, 24, 12, 'X', mapClose, { fill: '#ffb4a0' });
  // fit the course
  const AX = 9, AY = 46, AW = 162, AH = 176;
  const ppu = Math.min(AW / (B.x1 - B.x0), AH / (B.y1 - B.y0)), mw = Math.ceil((B.x1 - B.x0) * ppu), mh = Math.ceil((B.y1 - B.y0) * ppu);
  const mx = Math.round(AX + (AW - mw) / 2), my = Math.round(AY + (AH - mh) / 2);
  G.mapM = { x: mx, y: my, w: mw, h: mh, ppu };
  if (!h.mapImg || h.mapImg.ppu !== ppu) h.mapImg = { ppu, cv: mapBase(h, ppu) };
  ctx.fillStyle = '#1d2740'; ctx.fillRect(AX, AY, AW, AH);
  ctx.drawImage(h.mapImg.cv, mx, my);
  const P = (x, y) => [mx + (x - B.x0) * ppu, my + (B.y1 - y) * ppu];
  ctx.save(); ctx.beginPath(); ctx.rect(AX, AY, AW, AH); ctx.clip();
  // belts
  for (const [i, j, c] of h.special) if (BELT[c]) { const [px, py] = P((i + 0.5) * h.cs, (j + 0.5) * h.cs), d = BELT[c]; mapArrow(px, py, d[0], -d[1], Math.max(1.5, ppu * 0.25), '#fff'); }
  // slopes (steeper ones only)
  if (ppu > 2.5) for (const s of h.slopes) if (s[4] > 0.45) { const [px, py] = P(s[0], s[1]); mapArrow(px, py, s[2], -s[3], 2, 'rgba(43,45,66,.55)'); }
  // wind zones
  for (const z of h.zones) {
    const [x0, y0] = P(z.rect[0], z.rect[3]), [x1, y1] = P(z.rect[2], z.rect[1]);
    ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.setLineDash([2, 2]); ctx.strokeRect(x0 + .5, y0 + .5, x1 - x0 - 1, y1 - y0 - 1); ctx.setLineDash([]);
    mapArrow((x0 + x1) / 2, (y0 + y1) / 2, z.dir[0], -z.dir[1], 5, '#fff');
  }
  const dot = (x, y, r, col) => { const [px, py] = P(x, y); ctx.fillStyle = NAVY; ctx.beginPath(); ctx.arc(px, py, r + 1, 0, 7); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill(); return [px, py]; };
  const ring = (x, y, r, col, fill) => { const [px, py] = P(x, y); ctx.beginPath(); ctx.arc(px, py, r * ppu, 0, 7); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.stroke(); };
  const line = (a, b, col) => { const A = P(a[0], a[1]), Bp = P(b[0], b[1]); ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.setLineDash([2, 2]); ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(Bp[0], Bp[1]); ctx.stroke(); ctx.setLineDash([]); };
  h.bumpers.forEach(b => dot(b.x, b.y, Math.max(2, b.radius * ppu), '#ffa24a'));
  h.sweepers.forEach(s => { ring(s.x, s.y, s.L, '#ff5c7a', 'rgba(255,92,122,.25)'); dot(s.x, s.y, 2, '#ff5c7a'); });
  h.vortices.forEach(v => { ring(v.x, v.y, v.r, '#b48cff', 'rgba(180,140,255,.28)'); dot(v.x, v.y, 2, '#b48cff'); });
  h.fans.forEach(f => { const [px, py] = P(f.x, f.y); dot(f.x, f.y, 2, '#9fe0ff'); mapArrow(px + f.blows[0] * 6, py - f.blows[1] * 6, f.blows[0], -f.blows[1], 4, '#9fe0ff'); });
  h.geysers.forEach(g => dot(g.x, g.y, 2, '#48e0f0'));
  h.moles.forEach(m => dot(m.x, m.y, 2, '#a07048'));
  h.pads.forEach(pd => { const [px, py] = P(pd.x, pd.y); dot(pd.x, pd.y, 2, '#6cf06c'); mapArrow(px + pd.dir[0] * 5, py - pd.dir[1] * 5, pd.dir[0], -pd.dir[1], 4, '#6cf06c'); });
  h.gates.forEach(g => { const [px, py] = P(g.x, g.y); ctx.fillStyle = NAVY; ctx.fillRect(px - g.hw * ppu - 1, py - g.hh * ppu - 1, g.hw * 2 * ppu + 2, g.hh * 2 * ppu + 2); ctx.fillStyle = '#ff9a4a'; ctx.fillRect(px - g.hw * ppu, py - g.hh * ppu, g.hw * 2 * ppu, g.hh * 2 * ppu); });
  h.walkers.forEach(w => { line(w.a, w.b, '#ff8a6a'); dot(w.x, w.y, 2, '#ff8a6a'); });
  h.birds.forEach(b => { line(b.a, b.b, '#ffe278'); dot(b.x, b.y, 2, '#ffe278'); });
  for (let i = 0; i < h.portals.length; i += 2) {
    const a = h.portals[i], b = h.portals[i + 1]; if (!b) continue;
    line([a.x, a.y], [b.x, b.y], 'rgba(220,160,255,.8)'); dot(a.x, a.y, 2.5, '#d9a0ff'); dot(b.x, b.y, 2.5, '#d9a0ff');
  }
  // tee, hole
  { const [px, py] = P(h.tee[0], h.tee[1]); ctx.fillStyle = NAVY; ctx.fillRect(px - 3, py - 3, 6, 6); ctx.fillStyle = '#fff'; ctx.fillRect(px - 2, py - 2, 4, 4); }
  // range rings around the ball
  const b = p.ball;
  if (G.mapRings !== false && p.ranges) {
    CLUBS.forEach((C, i) => {
      const r = p.ranges[i]; if (!(r > 0.4)) return; const [px, py] = P(b.x, b.y);
      ctx.strokeStyle = RINGCOL[i]; ctx.globalAlpha = 0.9; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(px, py, r * ppu, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      const lx = px + r * ppu * 0.7071, ly = py - r * ppu * 0.7071; ctx.fillStyle = NAVY; ctx.fillRect(lx - 3, ly - 4, 7, 9); drawText(C.id[0].toUpperCase(), lx - 2, ly - 3, { col: RINGCOL[i] === '#ffffff' ? '#fff' : RINGCOL[i] });
    });
  }
  // aim preview
  if (G.aimPred && G.aimPred.path) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.beginPath(); G.aimPred.path.forEach((q, k) => { const [px, py] = P(q[0], q[1]); k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.stroke(); }
  // marker
  if (G.mapPt) {
    const [qx, qy] = G.mapPt, [px, py] = P(qx, qy), [bx, by] = P(b.x, b.y);
    ctx.strokeStyle = PINK; ctx.lineWidth = 1; ctx.setLineDash([2, 2]); ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(px, py); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = NAVY; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(px - 4, py); ctx.lineTo(px + 4, py); ctx.moveTo(px, py - 4); ctx.lineTo(px, py + 4); ctx.stroke();
    ctx.strokeStyle = PINK; ctx.lineWidth = 1; ctx.stroke();
  }
  // flag
  { const [px, py] = P(h.hole[0], h.hole[1]); ctx.fillStyle = NAVY; ctx.fillRect(px, py - 8, 2, 9); ctx.fillRect(px - 1, py - 9, 7, 5); ctx.fillStyle = PINK; ctx.fillRect(px + 1, py - 8, 4, 3); }
  // players
  G.players.forEach(q => { const [px, py] = P(q.ball.x, q.ball.y), me = q === p, pulse = me ? 1 + 0.5 * Math.sin(G.t * 8) : 0; ctx.fillStyle = NAVY; ctx.beginPath(); ctx.arc(px, py, 3.5 + pulse * 0.5, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px, py, 2.5, 0, 7); ctx.fill(); ctx.fillStyle = q.col; ctx.beginPath(); ctx.arc(px, py, 1.5, 0, 7); ctx.fill(); });
  // camera view
  { const a = unproj(0, 0), c = unproj(W, H); const [x0, y0] = P(Math.min(a[0], c[0]), Math.max(a[1], c[1])), [x1, y1] = P(Math.max(a[0], c[0]), Math.min(a[1], c[1])); ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1; ctx.strokeRect(x0 + .5, y0 + .5, x1 - x0, y1 - y0); }
  ctx.restore();
  ctx.strokeStyle = NAVY; ctx.lineWidth = 1; ctx.strokeRect(AX - .5, AY - .5, AW + 1, AH + 1);
  // readout
  const ry = 226;
  ctx.fillStyle = NAVY; ctx.fillRect(9, ry, 162, 22); ctx.fillStyle = '#3a4a6c'; ctx.fillRect(10, ry + 1, 160, 20);
  const dh = Math.hypot(h.hole[0] - b.x, h.hole[1] - b.y);
  if (G.mapPt) {
    const [qx, qy] = G.mapPt, d = Math.hypot(qx - b.x, qy - b.y), c = cellAt(h, qx, qy), dz = gH(h, qx, qy) - gH(h, b.x, b.y), cl = pickFor(p, d);
    const bad = c === '~' || c === 'l';
    drawText(`${Math.round(d * YPU)}YD  ${bad ? 'HAZARD ' : ''}${MAPNAME[c] || ''}`, 13, ry + 3, { col: bad ? '#ff9a9a' : CREAM });
    const rel = Math.abs(dz) < 0.15 ? 'LEVEL' : dz > 0 ? 'UPHILL' : 'DOWNHILL';
    drawText(`${rel}  ${p.ranges[cl] >= d * 0.95 ? 'USE ' + CLUBS[cl].name : 'TOO FAR'}`, 13, ry + 12, { col: YEL });
    button('maplook', 134, ry + 3, 34, 16, 'LOOK', mapLook, { fill: MINT });
  } else {
    drawText(`FLAG ${Math.round(dh * YPU)}YD   WIND ${h.mph}MPH`, 13, ry + 3, { col: CREAM });
    drawText('TAP THE MAP TO MEASURE', 13, ry + 12, { col: '#9fb0d0' });
  }
  // legend
  let lx = 9, ly = 252; const items = mapPresent(h).map(([c, n]) => [MAPC[c], n]);
  const O = { SPIN: h.sweepers.length, BIRD: h.birds.length, WALK: h.walkers.length, GATE: h.gates.length, VORTEX: h.vortices.length, PORTAL: h.portals.length / 2 | 0, PAD: h.pads.length, FAN: h.fans.length, GEYSER: h.geysers.length, MOLE: h.moles.length };
  const OC = { SPIN: [255, 92, 122], BIRD: [255, 226, 120], WALK: [255, 138, 106], GATE: [255, 154, 74], VORTEX: [180, 140, 255], PORTAL: [217, 160, 255], PAD: [108, 240, 108], FAN: [159, 224, 255], GEYSER: [72, 224, 240], MOLE: [160, 112, 72] };
  for (const k in O) if (O[k]) items.push([OC[k], k]);
  if (h.zones.length) items.push([[255, 255, 255], 'WIND']);
  if (h.bumpers.length) items.push([[255, 162, 74], 'BUMP']);
  for (const [col, n] of items) {
    const w = 8 + textW(n) + 4; if (lx + w > 172) { lx = 9; ly += 9; }
    ctx.fillStyle = NAVY; ctx.fillRect(lx, ly + 1, 5, 5); ctx.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`; ctx.fillRect(lx + 1, ly + 2, 3, 3);
    drawText(n, lx + 7, ly, { col: CREAM }); lx += w;
  }
  button('maprings', 9, 277, 60, 9, G.mapRings === false ? 'RINGS OFF' : 'RINGS ON', () => { G.mapRings = G.mapRings === false; }, { fill: '#f0e8d8' });
  drawText('D I W P = RANGE', 74, 278, { col: '#9fb0d0' });
}
