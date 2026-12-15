'use strict';
// ---------- gift cards: after every hole in 2-player games each player flips a random face-down card ----------
// boost = helps the player who drew it, curse = hurts the opponent. Lasts for the next hole only.
const GIFTS = {
  bomb:   { name: 'LONG BOMB',    kind: 'boost', desc: '+45% DRIVER +20% IRON YDS', col: '#47bcc6' },
  steady: { name: 'STEADY HANDS', kind: 'boost', desc: 'STRAIGHT ZONE 2X WIDER', col: '#6ab0f8' },
  power:  { name: 'POWER PAL',    kind: 'boost', desc: 'POWER TAP ZONE 2.4X WIDER',  col: '#fdc341' },
  tail:   { name: 'TAILWIND',     kind: 'boost', desc: 'WIND IGNORES YOUR SHOTS',    col: '#b8f08a' },
  magnet: { name: 'MAGNET CUP',   kind: 'boost', desc: 'BIGGER CUP, EASIER DROPS',   col: '#8f87c8' },
  mully:  { name: 'MULLIGAN',     kind: 'boost', desc: 'ONE FREE REDO OF ANY SHOT',  col: '#e49a51' },
  gimme:  { name: 'GIMME',        kind: 'boost', desc: 'PUTT INSIDE 8 YD IS GIVEN', col: '#a0f0b0' },
  roll:   { name: 'TURBO ROLL',   kind: 'boost', desc: 'DRIVER AND IRON ROLL +40%',  col: '#e49a51' },
  sandy:  { name: 'SAND WALKER',  kind: 'boost', desc: 'NO SAND ROUGH MUD PENALTY',  col: '#f0dca0' },
  silk:   { name: 'SILK PUTTER',  kind: 'boost', desc: 'PUTT DIAL SLOW AND WIDE',    col: '#c8f0ff' },
  heavy:  { name: 'HEAVY CLUBS',  kind: 'curse', desc: '-20% YARDS ON ALL SWINGS',   col: '#fc8ea9' },
  wobble: { name: 'WOBBLY',       kind: 'curse', desc: 'STRAIGHT ZONE 60% SMALLER',  col: '#fc8ea9' },
  shaky:  { name: 'SHAKY POWER',  kind: 'curse', desc: 'POWER ZONE 65% SMALLER',     col: '#e49a51' },
  gusty:  { name: 'GUSTY',        kind: 'curse', desc: 'WIND BLOWS 3X AS HARD',      col: '#a0c8ff' },
  jitter: { name: 'JITTERS',      kind: 'curse', desc: 'DIAL NEEDLES 60% FASTER',    col: '#fc8ea9' },
  fog:    { name: 'FOG',          kind: 'curse', desc: 'AIM GUIDE AND RING HIDDEN',  col: '#c8c8d8' },
  sticky: { name: 'STICKY LIES',  kind: 'curse', desc: 'SAND AND ROUGH HURT 2X', col: '#d0a070' },
  slick:  { name: 'SLICK GREENS', kind: 'curse', desc: 'GREENS FASTER THAN SHOWN', col: '#90e0d0' },
  tiny:   { name: 'TINY CUP',     kind: 'curse', desc: 'SMALLER CUP, SLOWER BALLS',  col: '#e0a0e0' },
};
const GIFT_IDS = Object.keys(GIFTS);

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
  MOD.roll = has('roll') ? 1.4 : 1;
  MOD.green = has('slick') ? 0.77 : 1;
}

function startGifts() {
  const t = G.players.map(q => q.total);
  const first = t[0] === t[1] ? (Math.random() < 0.5 ? 0 : 1) : (t[0] > t[1] ? 0 : 1);       // whoever is behind picks first
  G.active = [[], []]; G.mullUsed = [false, false];
  const deal = () => { const ids = GIFT_IDS.slice(); for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; } return ids.slice(0, 3); };
  G.gift = { t: 0, step: 0, order: [first, 1 - first], who: 0, cards: [deal(), deal()], pick: [null, null], result: [], doneT: 0 };
  setState('gift'); Snd.ding();
}
function giftPick(slot) {
  const g = G.gift; if (!g || g.step !== 0) return;
  const pid = g.order[g.who]; g.pick[pid] = slot; Snd.pop();
  if (g.who === 0) { g.who = 1; g.t = 0; return; }
  // both have chosen: reveal both together
  g.step = 1; g.t = 0;
  for (let i = 0; i < 2; i++) {
    const gid = g.cards[i][g.pick[i]], d = GIFTS[gid], target = d.kind === 'boost' ? i : 1 - i;
    g.result[i] = { gid, target }; if (!G.active[target].includes(gid)) G.active[target].push(gid);
  }
}
function finishGifts() { G.gift = null; startHole(G.holeIdx + 1); }

function giftChips(p) {      // small tags under the buttons showing this hole's gifts for the current player
  const a = activeGifts(p); let y = 96;
  for (const gid of a) {
    const d = GIFTS[gid], w = textW(d.name) + 8;
    ctx.fillStyle = NAVY; ctx.fillRect(5, y, w + 2, 11); ctx.fillStyle = d.kind === 'boost' ? '#47bcc6' : '#fc8ea9'; ctx.fillRect(6, y + 1, w, 9);
    drawText(d.name, 10, y + 2, { col: NAVY }); y += 12;
  }
}

function drawCardBack(x, y, w, h, hot, lift, tag) {
  y -= lift; ctx.fillStyle = 'rgba(10,11,42,.35)'; ctx.fillRect(x + 1, y + 3, w, h);
  ctx.fillStyle = NAVY; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = hot ? '#fc8ea9' : PINK; ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = 'rgba(255,255,255,.28)'; for (let i = 0; i < 6; i++) ctx.fillRect(x + 5 + i * 8, y + 5, 4, h - 10);
  ctx.fillStyle = NAVY; ctx.fillRect(x + w / 2 - 12, y + h / 2 - 14, 24, 28); ctx.fillStyle = YEL; ctx.fillRect(x + w / 2 - 11, y + h / 2 - 13, 22, 26);
  drawText('?', x + w / 2, y + h / 2 - 9, { al: 'c', sc: 3, col: NAVY });
  if (tag) { ctx.fillStyle = NAVY; ctx.fillRect(x + w / 2 - 11, y + h - 12, 22, 9); drawText(tag, x + w / 2, y + h - 11, { al: 'c', col: '#fff' }); }
}
function drawGiftFront(x, y, w, h, gid, owner) {
  const d = GIFTS[gid];
  ctx.fillStyle = 'rgba(10,11,42,.35)'; ctx.fillRect(x + 1, y + 3, w, h);
  ctx.fillStyle = NAVY; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = CREAM; ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = d.col; ctx.fillRect(x + 2, y + 2, w - 4, 20);
  drawText(d.kind === 'boost' ? 'BOOST' : 'CURSE', x + w / 2, y + 8, { al: 'c', col: NAVY });
  ctx.fillStyle = NAVY; ctx.fillRect(x + w / 2 - 12, y + 30, 24, 24); ctx.fillStyle = d.col; ctx.fillRect(x + w / 2 - 11, y + 31, 22, 22);
  drawText(d.kind === 'boost' ? '+' : '-', x + w / 2, y + 33, { al: 'c', sc: 2, col: NAVY });
  const words = d.name.split(' ');
  words.forEach((wd, i) => drawText(wd, x + w / 2, y + 62 + i * 9, { al: 'c', col: NAVY }));
  drawText('P' + (owner + 1) + ' DREW', x + w / 2, y + h - 12, { al: 'c', col: '#8f87c8' });
}

function drawGift(dt) {
  const g = G.gift; if (!g) return;
  g.t += dt;
  menuBackdrop(dt); ctx.fillStyle = 'rgba(10,11,42,.5)'; ctx.fillRect(0, 0, W, H);
  panel(6, 12, 168, 296, CREAM);
  ctx.fillStyle = PINK; ctx.fillRect(7, 13, 166, 15);
  drawText(g.step === 0 ? 'GIFT TIME!' : 'THE REVEAL!', 90, 17, { al: 'c', col: '#fff', ol: NAVY });
  if (g.step === 0) {
    const pid = g.order[g.who], q = G.players[pid];
    miniDraw(q.ch, 'idle', Math.floor(G.t * 2.2) % 2, 90, 66, false);
    drawText(`P${pid + 1} ${q.name}: PICK A CARD`, 90, 72, { al: 'c', col: q.col === undefined ? NAVY : NAVY });
    drawText(g.who === 0 ? 'BEHIND GOES FIRST' : 'WHO KNOWS WHAT IS INSIDE?', 90, 82, { al: 'c', col: '#8f87c8' });
    for (let s = 0; s < 3; s++) {
      const x = 10 + s * 56, y = 108, bob = Math.round(Math.sin(G.t * 3 + s * 1.7) * 2);
      drawCardBack(x, y, 48, 80, false, bob + 2);
      UI.rects.push({ id: 'gcard' + s, x, y: y - 4, w: 48, h: 84, fn: () => giftPick(s) });
    }
    drawText('TAP A CARD', 90, 212, { al: 'c', col: NAVY, a: 0.6 + 0.4 * Math.sin(G.t * 7) });
    // what was picked so far (hidden)
    const done = g.order.slice(0, g.who).map(i => `P${i + 1}`);
    if (done.length) drawText(`${done.join(' ')} HAS CHOSEN`, 90, 228, { al: 'c', col: '#67b347' });
  } else {
    const t = g.t;
    for (let i = 0; i < 2; i++) {
      const x = 12 + i * 82, y = 44, w = 74, h = 100, u = clamp((t - 0.35 - i * 0.25) / 0.5, 0, 1), sx = Math.abs(Math.cos(u * Math.PI)), front = u > 0.5;
      ctx.save(); ctx.translate(x + w / 2, 0); ctx.scale(Math.max(0.02, sx), 1); ctx.translate(-(x + w / 2), 0);
      if (front) drawGiftFront(x, y, w, h, g.result[i].gid, i); else drawCardBack(x, y, w, h, false, 0, 'P' + (i + 1));
      ctx.restore();
      if (u > 0.5 && u < 0.56) Snd.tick();
    }
    if (t > 1.25) {
      let y = 156;
      for (let i = 0; i < 2; i++) {
        const r = g.result[i], d = GIFTS[r.gid], a = Math.min(1, (t - 1.25 - i * 0.3) * 3);
        if (a <= 0) continue; ctx.globalAlpha = a;
        ctx.fillStyle = NAVY; ctx.fillRect(10, y, 160, 44); ctx.fillStyle = d.col; ctx.fillRect(11, y + 1, 4, 42); ctx.fillStyle = '#fff6e0'; ctx.fillRect(15, y + 1, 154, 42);
        drawText(`P${i + 1} DREW ${d.name}`, 20, y + 5, { col: NAVY });
        drawText(d.desc, 20, y + 16, { col: d.kind === 'boost' ? '#67b347' : '#e5344b' });
        drawText(r.target === i ? `HELPS P${r.target + 1} NEXT HOLE` : `HITS P${r.target + 1} NEXT HOLE`, 20, y + 28, { col: '#8f87c8' });
        ctx.globalAlpha = 1; y += 50;
      }
    }
    if (t > 2.1) drawText('TAP TO TEE OFF!', 90, 266, { al: 'c', sc: 1, col: NAVY, a: 0.6 + 0.4 * Math.sin(G.t * 8) });
  }
}
