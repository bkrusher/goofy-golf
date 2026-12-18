'use strict';
// ---------- gift cards: after every hole in 2-player games each player flips a random face-down card ----------
// boost = helps the player who drew it, curse = hurts the opponent. Lasts for the next hole only.
const GIFTS = {
  bomb:   { name: 'LONG BOMB',    kind: 'boost', desc: '+45% DRIVER +20% IRON YDS', col: '#78e2c8' },
  steady: { name: 'STEADY HANDS', kind: 'boost', desc: 'STRAIGHT ZONE 2X WIDER', col: '#9fe0ff' },
  power:  { name: 'POWER PAL',    kind: 'boost', desc: 'POWER TAP ZONE 2.4X WIDER',  col: '#ffe278' },
  tail:   { name: 'TAILWIND',     kind: 'boost', desc: 'WIND IGNORES YOUR SHOTS',    col: '#b8f08a' },
  magnet: { name: 'MAGNET CUP',   kind: 'boost', desc: 'BIGGER CUP, EASIER DROPS',   col: '#d9a0ff' },
  mully:  { name: 'MULLIGAN',     kind: 'boost', desc: 'ONE FREE REDO OF ANY SHOT',  col: '#ffd0a0' },
  gimme:  { name: 'GIMME',        kind: 'boost', desc: 'PUTT INSIDE 8 YD IS GIVEN', col: '#a0f0b0' },
  roll:   { name: 'TURBO ROLL',   kind: 'boost', desc: 'DRIVER AND IRON ROLL +40%',  col: '#ffc86a' },
  sandy:  { name: 'SAND WALKER',  kind: 'boost', desc: 'NO SAND ROUGH MUD PENALTY',  col: '#f0dca0' },
  silk:   { name: 'SILK PUTTER',  kind: 'boost', desc: 'PUTT DIAL SLOW AND WIDE',    col: '#c8f0ff' },
  heavy:  { name: 'HEAVY CLUBS',  kind: 'curse', desc: '-20% YARDS ON ALL SWINGS',   col: '#ff9a8a' },
  wobble: { name: 'WOBBLY',       kind: 'curse', desc: 'STRAIGHT ZONE 60% SMALLER',  col: '#ff8aa8' },
  shaky:  { name: 'SHAKY POWER',  kind: 'curse', desc: 'POWER ZONE 65% SMALLER',     col: '#ffb070' },
  gusty:  { name: 'GUSTY',        kind: 'curse', desc: 'WIND BLOWS 3X AS HARD',      col: '#a0c8ff' },
  jitter: { name: 'JITTERS',      kind: 'curse', desc: 'DIAL NEEDLES 60% FASTER',    col: '#ff7a7a' },
  fog:    { name: 'FOG',          kind: 'curse', desc: 'AIM GUIDE AND RING HIDDEN',  col: '#c8c8d8' },
  sticky: { name: 'STICKY LIES',  kind: 'curse', desc: 'SAND AND ROUGH HURT 2X', col: '#d0a070' },
  slick:  { name: 'SLICK GREENS', kind: 'curse', desc: 'GREENS FASTER THAN SHOWN', col: '#90e0d0' },
  tiny:   { name: 'TINY CUP',     kind: 'curse', desc: 'SMALLER CUP, SLOWER BALLS',  col: '#e0a0e0' },
};
const GIFT_IDS = Object.keys(GIFTS);

// ---------- archetypes: a passive style picked after the golfer. dist/err are per club [driver, iron, wedge, putter] ----------
const ARCH = {
  balanced: { name: 'BALANCED', fill: '#e8e0d0', dist: [1, 1, 1, 1], err: [1, 1, 1, 1], roll: 1, zd: 1, pslow: 1, pzone: 1, pzd: 1,
    lines: ['THE ALL ROUNDER', 'NO BOOSTS', 'NO PENALTIES'] },
  power: { name: 'POWER HITTER', fill: '#ffb4a0', dist: [1.12, 1.12, 1, 1], err: [1.2, 1.2, 1.2, 1], roll: 1.15, zd: 0.75, pslow: 1, pzone: 1, pzd: 1,
    lines: ['+ 12% DRIVER + IRON YDS', '+ 15% MORE BALL ROLL', '- 25% STRAIGHT ZONE', '- 20% ACCURACY'] },
  sniper: { name: 'SNIPER', fill: '#9fe0ff', dist: [0.92, 0.92, 1, 1], err: [0.7, 0.7, 0.7, 1], roll: 1, zd: 1.4, pslow: 1, pzone: 1, pzd: 1,
    lines: ['+ 40% STRAIGHT ZONE', '+ 30% ACCURACY', '- 8% DRIVER + IRON YDS'] },
  short: { name: 'SHORT GAME PRO', fill: '#b8f08a', dist: [0.9, 1, 1, 1], err: [1, 1, 0.6, 1], roll: 1, zd: 1, pslow: 1.25, pzone: 1.5, pzd: 1.3,
    lines: ['+ SLOWER WIDER PUTT DIAL', '+ 40% WEDGE ACCURACY', '- 10% DRIVER YARDS'] },
};
const ARCH_IDS = ['balanced', 'power', 'sniper', 'short'];
const archOf = p => (p && ARCH[p.arch]) || ARCH.balanced;

// ---------- ball types: change how the ball flies and lands. Putts always use the standard ball ----------
// dist = per club [driver, iron, wedge, putter], keep = roll after landing, be = bounce height, hop = random hop (min), hopm = hop multiplier,
// hopN = bounces that can hop, wind = wind strength, curve = random mid air curve, skip = skips over water
const BALLS = {
  standard: { name: 'STANDARD', fill: '#e8e0d0', dist: [1, 1, 1, 1], keep: 1, be: 1, hop: 0, hopm: 1, hopN: 2, wind: 1, curve: false, skip: false,
    lines: ['THE NORMAL BALL', 'NO BOOSTS', 'NO PENALTIES'] },
  disco: { name: 'DISCO BALL', fill: '#e9b6ff', dist: [1, 1, 1, 1], keep: 1.1, be: 1.3, hop: 0.5, hopm: 1, hopN: 5, wind: 1, curve: false, skip: true,
    lines: ['+ SKIPS OVER WATER', '+ HOPS BETWEEN LANDINGS', '- HOPS IN ODD DIRECTIONS'] },
  dizzy: { name: 'DIZZY BALL', fill: '#ffc4e6', dist: [1.12, 1.12, 1.1, 1], keep: 1, be: 1, hop: 0, hopm: 1, hopN: 2, wind: 1, curve: true, skip: false,
    lines: ['+ 12% MORE YARDS', '- RANDOM CURVE EACH SHOT'] },
  lead: { name: 'LEAD BALL', fill: '#b9c2d6', dist: [0.85, 0.85, 1, 1], keep: 0.45, be: 0.5, hop: 0, hopm: 0, hopN: 2, wind: 0, curve: false, skip: false,
    lines: ['+ IGNORES WIND', '+ STICKS WHERE IT LANDS', '- 15% DRIVER + IRON YDS'] },
};
const BALL_IDS = ['standard', 'disco', 'dizzy', 'lead'];
const ballOf = p => (p && BALLS[p.bt]) || BALLS.standard;

const activeGifts = p => (G.active && G.active[p.id]) || [];
// push the current player's gift effects into the physics
function applyMod(p) {
  const a = p ? activeGifts(p) : [], has = k => a.includes(k);
  MOD.dist = has('heavy') ? 0.8 : 1;
  MOD.boostD = has('bomb') ? 1.45 : 1; MOD.boostI = has('bomb') ? 1.2 : 1;
  MOD.wind = has('tail') ? 0 : has('gusty') ? 3 : 1;
  MOD.cup = has('magnet') ? 1.8 : has('tiny') ? 0.7 : 1;
  MOD.cupR = has('magnet') ? 1.3 : has('tiny') ? 0.7 : 1;
  MOD.lie = has('sandy') ? 0 : has('sticky') ? 2 : 1;
  const A = archOf(p), Bl = ballOf(p); MOD.ball = Bl; MOD.ad = A.dist.map((v, i) => v * Bl.dist[i]); MOD.aerr = A.err; MOD.roll = (has('roll') ? 1.4 : 1) * A.roll;
  MOD.green = has('slick') ? 0.77 : 1;
}

function startGifts() {
  const N = G.players.length, t = G.players.map(q => q.total), tie = G.players.map(() => Math.random());
  const order = G.players.map((q, i) => i).sort((a, b) => (t[b] - t[a]) || (tie[a] - tie[b]));       // whoever is furthest behind picks first
  G.active = G.players.map(() => []); G.mullUsed = G.players.map(() => false);
  const deal = pool => { const ids = pool.slice(); for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; } return ids.slice(0, 3); };
  G.gift = { t: 0, step: 0, order, who: 0, cards: G.players.map(() => deal(GIFT_IDS)), tcards: G.players.map(() => deal(TRAP_IDS)), pick: G.players.map(() => null), tpick: G.players.map(() => null), result: [], doneT: 0 };
  setState('gift'); Snd.ding();
}
function giftNext() {      // both cards chosen: next player, or reveal when everyone is done
  const g = G.gift, pid = g.order[g.who], N = g.order.length;
  if (g.pick[pid] === null || g.tpick[pid] === null) return;
  if (g.who < N - 1) { g.who++; g.t = 0; return; }
  // everyone has chosen: reveal the gifts together. A boost helps whoever drew it; a curse hits every other player. Traps stay secret.
  g.step = 1; g.t = 0;
  for (let i = 0; i < N; i++) {
    const gid = g.cards[i][g.pick[i]], d = GIFTS[gid], targets = d.kind === 'boost' ? [i] : G.players.map((q, k) => k).filter(k => k !== i);
    g.result[i] = { gid, target: targets[0], targets }; for (const t of targets) if (!G.active[t].includes(gid)) G.active[t].push(gid);
  }
}
function giftPick(slot) {
  const g = G.gift; if (!g || g.step !== 0) return;
  g.pick[g.order[g.who]] = slot; Snd.pop(); giftNext();
}
function trapPick(slot) {
  const g = G.gift; if (!g || g.step !== 0) return;
  g.tpick[g.order[g.who]] = slot; Snd.pop(); giftNext();
}
function finishGifts() { startTrapSetup(); }

// ---------- hidden trap placement: each player secretly drops their trap on the next hole's map ----------
function startTrapSetup() {
  const g = G.gift, idx = G.holeIdx + 1;
  G.trapHole = makeHole(G.holes[idx], G.weathers[idx], idx + 1); G.trapHole.idxn = idx;
  G.trapSet = { idx, order: g.order.slice(), who: 0, phase: 'away', pt: null, traps: [], types: G.players.map((q, i) => g.tcards[i][g.tpick[i]]), t: 0 };
  G.gift = null; setState('trap'); Snd.ding();
}
function trapProblem(h, x, y) {      // null when a trap can go here, otherwise the reason
  const S = G.trapSet, R = TRAP_R;
  const pts = [[0, 0]]; for (let k = 0; k < 8; k++) pts.push([Math.cos(k * 0.7854) * R, Math.sin(k * 0.7854) * R]);
  for (const [dx, dy] of pts) {
    const c = cellAt(h, x + dx, y + dy);
    if (c === 'g') return 'NO TRAPS ON GREENS';
    if (c === '#' || c === '~' || c === 'l') return 'NEEDS SOLID GROUND';
    if (BELT[c]) return 'NOT ON A BELT';
  }
  if (Math.hypot(x - h.tee[0], y - h.tee[1]) < 2.4) return 'TOO CLOSE TO THE TEE';
  if (Math.hypot(x - h.hole[0], y - h.hole[1]) < 2.0) return 'TOO CLOSE TO THE CUP';
  for (const t of S.traps) if (Math.hypot(x - t.x, y - t.y) < R * 2.2) return 'TOO CLOSE TO A TRAP';
  return null;
}
function trapTap(x, y) {
  const S = G.trapSet, M = G.trapMap; if (!S || S.phase !== 'place' || !M) return;
  if (x < M.x || y < M.y || x > M.x + M.w || y > M.y + M.h) return;
  const B = mapBox(G.trapHole);
  S.pt = [B.x0 + (x - M.x) / M.ppu, B.y1 - (y - M.y) / M.ppu];
}
function trapPlace() {
  const S = G.trapSet; if (!S || !S.pt || trapProblem(G.trapHole, S.pt[0], S.pt[1])) return;
  const pid = S.order[S.who]; S.traps.push({ type: S.types[pid], x: S.pt[0], y: S.pt[1], r: TRAP_R, by: pid, found: false });
  Snd.pop(); S.pt = null; S.who++;
  if (S.who >= S.order.length) { startHole(S.idx); return; }
  S.phase = 'away'; S.t = 0;
}
function drawTrapSetup(dt) {
  const S = G.trapSet; if (!S) return; S.t += dt;
  const h = G.trapHole, pid = S.order[S.who], q = G.players[pid], T = TRAPS[S.types[pid]];
  menuBackdrop(dt); ctx.fillStyle = 'rgba(43,45,66,.5)'; ctx.fillRect(0, 0, W, H);
  panel(6, 12, 168, 296, CREAM);
  ctx.fillStyle = '#ff8a3a'; ctx.fillRect(7, 13, 166, 15);
  drawText('SECRET TRAPS!', 90, 17, { al: 'c', col: '#fff', ol: NAVY });
  if (S.phase === 'away') {
    miniDraw(q.ch, 'idle', Math.floor(G.t * 2.2) % 2, 90, 90, false);
    drawText(`P${pid + 1} ${q.name}`, 90, 98, { al: 'c', col: NAVY });
    drawText('SET A SECRET TRAP', 90, 110, { al: 'c', col: '#8a6bb0' });
    drawText('EVERYONE ELSE', 90, 138, { al: 'c', sc: 1, col: NAVY }); drawText('LOOK AWAY!', 90, 150, { al: 'c', sc: 2, col: '#d8506c' });
    ctx.fillStyle = NAVY; ctx.fillRect(14, 184, 152, 38); ctx.fillStyle = T.col; ctx.fillRect(16, 186, 148, 34);
    drawText('YOUR TRAP', 90, 189, { al: 'c', col: NAVY }); drawText(T.name, 90, 199, { al: 'c', col: NAVY }); drawText(T.desc, 90, 209, { al: 'c', col: NAVY });
    drawText(`TRAP ${S.who + 1} OF ${S.order.length}`, 90, 236, { al: 'c', col: '#8a6bb0' });
    button('trapready', 40, 252, 100, 24, 'READY', () => { S.phase = 'place'; S.pt = null; Snd.click(); }, { fill: MINT });
    return;
  }
  const B = mapBox(h), AX = 9, AY = 48, AW = 162, AH = 170;
  drawText(`P${pid + 1}: ${T.name}`, 90, 33, { al: 'c', col: NAVY });
  const ppu = Math.min(AW / (B.x1 - B.x0), AH / (B.y1 - B.y0)), mw = Math.ceil((B.x1 - B.x0) * ppu), mh = Math.ceil((B.y1 - B.y0) * ppu);
  const mx = Math.round(AX + (AW - mw) / 2), my = Math.round(AY + (AH - mh) / 2);
  G.trapMap = { x: mx, y: my, w: mw, h: mh, ppu };
  if (!h.mapImg || h.mapImg.ppu !== ppu) h.mapImg = { ppu, cv: mapBase(h, ppu) };
  ctx.fillStyle = '#1d2740'; ctx.fillRect(AX, AY, AW, AH); ctx.drawImage(h.mapImg.cv, mx, my);
  const P = (x, y) => [mx + (x - B.x0) * ppu, my + (B.y1 - y) * ppu];
  ctx.save(); ctx.beginPath(); ctx.rect(AX, AY, AW, AH); ctx.clip();
  h.bumpers.forEach(bm => { const [px, py] = P(bm.x, bm.y); ctx.fillStyle = '#ffa24a'; ctx.beginPath(); ctx.arc(px, py, Math.max(2, bm.radius * ppu), 0, 7); ctx.fill(); });
  h.sweepers.forEach(s => { const [px, py] = P(s.x, s.y); ctx.fillStyle = '#b48cff'; ctx.beginPath(); ctx.arc(px, py, 2.5, 0, 7); ctx.fill(); });
  { const [px, py] = P(h.tee[0], h.tee[1]); ctx.fillStyle = NAVY; ctx.fillRect(px - 3, py - 3, 6, 6); ctx.fillStyle = '#fff'; ctx.fillRect(px - 2, py - 2, 4, 4); }
  { const [px, py] = P(h.hole[0], h.hole[1]); ctx.fillStyle = NAVY; ctx.fillRect(px, py - 8, 2, 9); ctx.fillRect(px - 1, py - 9, 7, 5); ctx.fillStyle = PINK; ctx.fillRect(px + 1, py - 8, 4, 3); }
  let why = null;
  if (S.pt) {
    why = trapProblem(h, S.pt[0], S.pt[1]); const [px, py] = P(S.pt[0], S.pt[1]);
    ctx.fillStyle = why ? 'rgba(255,90,90,.45)' : T.col; ctx.globalAlpha = why ? 1 : 0.85; ctx.beginPath(); ctx.arc(px, py, TRAP_R * ppu, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = why ? '#ff5a5a' : NAVY; ctx.lineWidth = 1; ctx.stroke();
  }
  ctx.restore(); ctx.strokeStyle = NAVY; ctx.lineWidth = 1; ctx.strokeRect(AX - .5, AY - .5, AW + 1, AH + 1);
  ctx.fillStyle = NAVY; ctx.fillRect(9, 222, 162, 24); ctx.fillStyle = '#3a4a6c'; ctx.fillRect(10, 223, 160, 22);
  if (!S.pt) { drawText('TAP THE MAP TO PLACE IT', 13, 226, { col: CREAM }); drawText('NOT ON GREENS OR NEAR TEE', 13, 236, { col: '#9fb0d0' }); }
  else if (why) { drawText(why, 13, 226, { col: '#ff9a9a' }); drawText('TRY ANOTHER SPOT', 13, 236, { col: '#9fb0d0' }); }
  else { drawText('GOOD SPOT', 13, 226, { col: '#9be8b0' }); drawText('STAYS HIDDEN FROM OTHERS', 13, 236, { col: '#9fb0d0' }); }
  button('trapplace', 9, 252, 100, 24, 'PLACE TRAP', trapPlace, { fill: S.pt && !why ? MINT : '#cfc8bd' });
  button('trapreset', 115, 252, 56, 24, 'RESET', () => { S.pt = null; Snd.click(); }, { fill: '#ffb4a0' });
  drawText(`TRAP ${S.who + 1} OF ${S.order.length}`, 90, 284, { al: 'c', col: '#8a6bb0' });
}

function giftChips(p) {      // small tags under the buttons showing this hole's gifts for the current player
  const a = activeGifts(p); let y = 96;
  for (const gid of a) {
    const d = GIFTS[gid], w = textW(d.name) + 8;
    ctx.fillStyle = NAVY; ctx.fillRect(5, y, w + 2, 11); ctx.fillStyle = d.kind === 'boost' ? '#78e2c8' : '#ff9a8a'; ctx.fillRect(6, y + 1, w, 9);
    drawText(d.name, 10, y + 2, { col: NAVY }); y += 12;
  }
}

function drawCardBack(x, y, w, h, hot, lift, tag, trap) {
  y -= lift; ctx.fillStyle = 'rgba(43,45,66,.35)'; ctx.fillRect(x + 1, y + 3, w, h);
  ctx.fillStyle = NAVY; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = hot ? '#ffd0e0' : trap ? '#ff9a4a' : PINK; ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = 'rgba(255,255,255,.28)'; for (let i = 0; i < 6; i++) ctx.fillRect(x + 5 + i * 8, y + 5, 4, h - 10);
  ctx.fillStyle = NAVY; ctx.fillRect(x + w / 2 - 12, y + h / 2 - 14, 24, 28); ctx.fillStyle = YEL; ctx.fillRect(x + w / 2 - 11, y + h / 2 - 13, 22, 26);
  drawText('?', x + w / 2, y + h / 2 - 9, { al: 'c', sc: 3, col: NAVY });
  if (tag) { ctx.fillStyle = NAVY; ctx.fillRect(x + w / 2 - 11, y + h - 12, 22, 9); drawText(tag, x + w / 2, y + h - 11, { al: 'c', col: '#fff' }); }
}
function drawGiftFront(x, y, w, h, gid, owner) {
  const d = GIFTS[gid];
  ctx.fillStyle = 'rgba(43,45,66,.35)'; ctx.fillRect(x + 1, y + 3, w, h);
  ctx.fillStyle = NAVY; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = CREAM; ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = d.col; ctx.fillRect(x + 2, y + 2, w - 4, 20);
  drawText(d.kind === 'boost' ? 'BOOST' : 'CURSE', x + w / 2, y + 8, { al: 'c', col: NAVY });
  const cp = h < 90, iy = cp ? 26 : 30, wy = cp ? 53 : 62, ws = cp ? 8 : 9;
  ctx.fillStyle = NAVY; ctx.fillRect(x + w / 2 - 12, y + iy, 24, 24); ctx.fillStyle = d.col; ctx.fillRect(x + w / 2 - 11, y + iy + 1, 22, 22);
  drawText(d.kind === 'boost' ? '+' : '-', x + w / 2, y + iy + 3, { al: 'c', sc: 2, col: NAVY });
  const words = d.name.split(' ');
  words.forEach((wd, i) => drawText(wd, x + w / 2, y + wy + i * ws, { al: 'c', col: NAVY }));
  drawText('P' + (owner + 1) + ' DREW', x + w / 2, y + h - (h < 90 ? 10 : 12), { al: 'c', col: '#8a6bb0' });
}

function drawGift(dt) {
  const g = G.gift; if (!g) return;
  g.t += dt;
  menuBackdrop(dt); ctx.fillStyle = 'rgba(43,45,66,.5)'; ctx.fillRect(0, 0, W, H);
  panel(6, 12, 168, 296, CREAM);
  ctx.fillStyle = PINK; ctx.fillRect(7, 13, 166, 15);
  drawText(g.step === 0 ? 'GIFT TIME!' : 'THE REVEAL!', 90, 17, { al: 'c', col: '#fff', ol: NAVY });
  if (g.step === 0) {
    const pid = g.order[g.who], q = G.players[pid];
    miniDraw(q.ch, 'idle', Math.floor(G.t * 2.2) % 2, 90, 56, false);
    drawText(`P${pid + 1} ${q.name}: PICK 2 CARDS`, 90, 63, { al: 'c', col: NAVY });
    drawText(g.who === 0 ? 'BEHIND GOES FIRST' : 'WHO KNOWS WHAT IS INSIDE?', 90, 73, { al: 'c', col: '#8a6bb0' });
    const row = (label, y0, picked, tag, fn, hid) => {
      drawText(label, 90, y0 - 11, { al: 'c', col: hid ? '#d8506c' : '#2f9e6a' });
      for (let s = 0; s < 3; s++) {
        const x = 10 + s * 56, bob = picked === s ? 3 : Math.round(Math.sin(G.t * 3 + s * 1.7) * 2);
        drawCardBack(x, y0, 48, 64, picked === s, bob + 2, picked === s ? 'OK' : tag, hid);
        UI.rects.push({ id: (hid ? 'tcard' : 'gcard') + s, x, y: y0 - 4, w: 48, h: 68, fn: () => fn(s) });
      }
    };
    row('1 PICK A GIFT', 96, g.pick[pid], 'GIFT', giftPick, false);
    row('2 PICK A SECRET TRAP', 184, g.tpick[pid], 'TRAP', trapPick, true);
    drawText(g.pick[pid] !== null && g.tpick[pid] === null ? 'NOW PICK A TRAP' : g.tpick[pid] !== null && g.pick[pid] === null ? 'NOW PICK A GIFT' : 'TAP ONE CARD IN EACH ROW', 90, 258, { al: 'c', col: NAVY, a: 0.6 + 0.4 * Math.sin(G.t * 7) });
    const done = g.order.slice(0, g.who).map(i => `P${i + 1}`);
    if (done.length) drawText(`${done.join(' ')} ${done.length > 1 ? 'HAVE' : 'HAS'} CHOSEN`, 90, 272, { al: 'c', col: '#2f9e6a' });
  } else {
    const t = g.t, N = g.result.length, two = N === 2;
    const cw = two ? 74 : 52, chh = two ? 100 : 84, gap = two ? 82 : 58, x0 = two ? 12 : 8, cy0 = two ? 44 : 40;
    for (let i = 0; i < N; i++) {
      const x = x0 + i * gap, y = cy0, w = cw, h = chh, u = clamp((t - 0.35 - i * 0.25) / 0.5, 0, 1), sx = Math.abs(Math.cos(u * Math.PI)), front = u > 0.5;
      ctx.save(); ctx.translate(x + w / 2, 0); ctx.scale(Math.max(0.02, sx), 1); ctx.translate(-(x + w / 2), 0);
      if (front) drawGiftFront(x, y, w, h, g.result[i].gid, i); else drawCardBack(x, y, w, h, false, 0, 'P' + (i + 1));
      ctx.restore();
      if (u > 0.5 && u < 0.56) Snd.tick();
    }
    if (t > 1.25) {
      let y = two ? 156 : 134; const rh = two ? 44 : 36, rs = two ? 50 : 41, l1 = two ? 16 : 13, l2 = two ? 28 : 23;
      for (let i = 0; i < N; i++) {
        const r = g.result[i], d = GIFTS[r.gid], a = Math.min(1, (t - 1.25 - i * 0.3) * 3);
        if (a <= 0) continue; ctx.globalAlpha = a;
        ctx.fillStyle = NAVY; ctx.fillRect(10, y, 160, rh); ctx.fillStyle = d.col; ctx.fillRect(11, y + 1, 4, rh - 2); ctx.fillStyle = '#fffaf0'; ctx.fillRect(15, y + 1, 154, rh - 2);
        drawText(`P${i + 1} DREW ${d.name}`, 20, y + (two ? 5 : 3), { col: NAVY });
        drawText(d.desc, 20, y + l1 - (two ? 0 : 1), { col: d.kind === 'boost' ? '#2f9e6a' : '#d8506c' });
        drawText(d.kind === 'boost' ? `HELPS P${i + 1} NEXT HOLE` : `HITS ${r.targets.map(k => 'P' + (k + 1)).join(' AND ')} NEXT HOLE`, 20, y + l2, { col: '#8a6bb0' });
        ctx.globalAlpha = 1; y += rs;
      }
    }
    if (t > 2.1) drawText('TAP TO SET THE TRAPS!', 90, 266, { al: 'c', sc: 1, col: NAVY, a: 0.6 + 0.4 * Math.sin(G.t * 8) });
  }
}
