'use strict';
// ---------- particles (world space 'w' or screen space 's') ----------
const FX = [], POPS = [];
function fx(o) { FX.push(Object.assign({ t: 0, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, sp: 'w', kind: 'spr' }, o)); }
function updateFX(dt) {
  for (let i = FX.length - 1; i >= 0; i--) {
    const p = FX[i]; p.t += dt;
    if (p.t > p.life) { FX.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.sp === 'w') { p.z += p.vz * dt; p.vz -= p.g * dt; if (p.z < 0 && p.bounce) { p.z = 0; p.vz *= -0.4; } }
    else { p.vy += p.g * dt; }
  }
  for (let i = POPS.length - 1; i >= 0; i--) { POPS[i].t += dt; if (POPS[i].t > POPS[i].life) POPS.splice(i, 1); }
}
function drawFX(space) {
  for (const p of FX) {
    if (p.sp !== space) continue;
    let sx = p.x, sy = p.y;
    if (p.sp === 'w') [sx, sy] = proj(p.x, p.y, p.z + (G.hole ? gH(G.hole, p.x, p.y) : 0));
    const u = p.t / p.life;
    const a = p.fade === false ? 1 : (u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1);
    if (p.kind === 'spr') {
      const name = p.frames ? p.frames[Math.min(p.frames.length - 1, Math.floor(u * p.frames.length))] : p.name;
      fxDraw(name, sx, sy, { sc: p.sc || 1, a });
    } else if (p.kind === 'px') {
      ctx.globalAlpha = a; ctx.fillStyle = p.col; ctx.fillRect(Math.round(sx), Math.round(sy), p.size || 2, p.size || 2); ctx.globalAlpha = 1;
    } else if (p.kind === 'conf') {
      const w = Math.max(1, Math.round(Math.abs(Math.sin(p.t * p.fl + p.ph)) * 4));
      const f = FXA[p.name]; ctx.drawImage(IMG.fx, f.x, f.y, f.w, f.h, Math.round(sx), Math.round(sy), w, 4);
    } else if (p.kind === 'ring') {
      const r = lerp(p.r0, p.r1, ease(u));
      ctx.globalAlpha = a; ctx.strokeStyle = p.col; ctx.lineWidth = p.lw || 1.5;
      ctx.beginPath(); ctx.ellipse(sx, sy, r * 20, r * 20 * SIN, 0, 0, 6.2832); ctx.stroke(); ctx.globalAlpha = 1;
    }
  }
}
const CONF = ['confetti_pink', 'confetti_yellow', 'confetti_blue', 'confetti_green'];
function puff(x, y) { fx({ x, y, z: 0.05, vz: 0.6, frames: ['puff_0', 'puff_1', 'puff_2'], life: 0.38, sc: 1 }); }
function burst(x, y, z, n = 6, name = 'star', spd = 3.2) {
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd(0, .5); fx({ x, y, z, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd * .8, vz: rnd(2, 4.5), g: 9, name, life: rnd(0.7, 1.1), sc: 1 }); }
}
function lavaFx(x, y) {
  for (let i = 0; i < 11; i++) fx({ x, y, z: 0.1, vx: rnd(-1.6, 1.6), vy: rnd(-1.2, 1.2), vz: rnd(3, 6.5), g: 14, kind: 'px', col: pick(['#ffb03c', '#ff6a2c', '#ffe27a']), size: 2, life: rnd(0.5, 1.0) });
}
function splashFx(x, y) {
  fx({ x, y, z: 0.1, vz: 0.4, frames: ['splash_0', 'splash_1', 'splash_2'], life: 0.55 });
  for (let i = 0; i < 9; i++) fx({ x, y, z: 0.1, vx: rnd(-1.6, 1.6), vy: rnd(-1.2, 1.2), vz: rnd(3, 6), g: 14, kind: 'px', col: pick(['#a8dcff', '#ffffff', '#6cb4f4']), size: 2, life: rnd(0.5, 0.9) });
  fx({ x, y, z: 0, kind: 'ring', r0: 0.1, r1: 1.1, col: '#ffffff', life: 0.7 });
}
function confettiRain(n = 40, sy = -8) {
  for (let i = 0; i < n; i++) fx({ sp: 's', kind: 'conf', name: pick(CONF), x: rnd(0, W), y: sy - rnd(0, 120), vx: rnd(-14, 14), vy: rnd(38, 70), fl: rnd(5, 11), ph: rnd(0, 6), life: rnd(3, 5), fade: false });
}
function confettiBurst(x, y, n = 34) {
  for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), s = rnd(40, 120); fx({ sp: 's', kind: 'conf', name: pick(CONF), x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, g: 120, fl: rnd(5, 11), ph: rnd(0, 6), life: rnd(1.4, 2.4) }); }
}
function sparkleBurst(x, y, z, n = 10) {
  for (let i = 0; i < n; i++) fx({ x: x + rnd(-1, 1), y: y + rnd(-0.6, 0.6), z: z + rnd(0, 1.2), vz: rnd(0.5, 1.5), frames: ['sparkle_0', 'sparkle_1', 'sparkle_2', 'sparkle_1'], life: rnd(0.6, 1.2) });
}

// text pops floating above the action (screen coords)
const TERM_COL = { good: [YEL, NAVY], bad: ['#ff7a8a', NAVY], neutral: ['#ffffff', NAVY], great: ['#8cf0d4', NAVY] };
function pop(text, sx, sy, kind = 'neutral', o = {}) {
  const lines = text.split('\n'), longest = Math.max(...lines.map(l => l.length));
  const sc = o.sc || (longest <= 12 ? 2 : 1);
  const w = textW(text, sc);
  sx = clamp(sx, w / 2 + 4, W - w / 2 - 4); sy = clamp(sy, 40, 270);
  POPS.push({ text, x: sx, y: sy, kind, t: 0, life: o.life || 1.5, sc });
}
function drawPops() {
  for (const p of POPS) {
    const u = p.t / p.life;
    const grow = p.t < 0.28 ? (0.4 + 0.85 * Math.sin(p.t / 0.28 * 1.57) + (p.t > .2 ? -0.1 : 0)) : 1;
    const rise = Math.min(14, p.t * 40) + Math.max(0, p.t - 0.9) * 18;
    const a = u > 0.78 ? 1 - (u - 0.78) / 0.22 : 1;
    const [fill, ol] = TERM_COL[p.kind] || TERM_COL.neutral;
    drawText(p.text, p.x, p.y - rise - 7, { sc: p.sc, col: fill, ol, sh: 'rgba(43,45,66,.45)', al: 'c', s: grow, a });
  }
}

// ---------- sky, clouds, weather ----------
const CLOUDS = []; for (let i = 0; i < 9; i++) CLOUDS.push({ x: rnd(0, W), y: rnd(20, 300), s: rnd(0.6, 1.1), v: rnd(0.6, 1.4) });
function drawSky(weather, t, windMph = 0) {
  const sk = WEATHER[weather].sky;
  const bands = [[0, 108], [108, 200], [200, 280], [280, 320]];
  bands.forEach(([a, b], i) => { ctx.fillStyle = sk[i]; ctx.fillRect(0, a, W, b - a); });
  const grey = weather === 'rainy' || weather === 'cloudy';
  const spd = 3 + windMph * 0.9;
  for (const c of CLOUDS) {
    const x = ((c.x + t * spd * c.v) % (W + 60)) - 30;
    ctx.fillStyle = grey ? (weather === 'rainy' ? '#c8d0de' : '#e8eef4') : '#ffffff';
    for (const [dx, dy, r] of [[0, 0, 9], [10, 3, 7], [-9, 3, 6], [4, -4, 6]]) {
      const rr = r * c.s; ctx.beginPath(); ctx.ellipse(x + dx * c.s, c.y + dy * c.s, rr, rr * 0.6, 0, 0, 6.2832); ctx.fill();
    }
  }
}
const RAIN = []; for (let i = 0; i < 70; i++) RAIN.push({ x: rnd(0, W), y: rnd(0, H), v: rnd(190, 260) });
const LEAVES = []; for (let i = 0; i < 14; i++) LEAVES.push({ x: rnd(0, W), y: rnd(40, 280), v: rnd(0.7, 1.3), c: pick(['#6cd06a', '#f0d060', '#8ee08a']), ph: rnd(0, 6) });
function drawWeatherOverlay(h, dt) {
  if (h.weather === 'rainy') {
    ctx.fillStyle = 'rgba(214,236,255,.75)';
    const sl = h.wdx * h.mph * 0.5;
    for (const r of RAIN) {
      r.y += r.v * dt; r.x += sl * dt * 3;
      if (r.y > H) { r.y = -6; r.x = rnd(-10, W + 10); }
      ctx.fillRect(Math.round(r.x), Math.round(r.y), 1, 4);
    }
    ctx.fillStyle = 'rgba(40,50,90,.14)'; ctx.fillRect(0, 0, W, H);
  } else if (h.weather === 'windy') {
    const sx = h.wdx * (14 + h.mph * 5), sy = -h.wdy * (6 + h.mph * 2) * SIN;
    for (const l of LEAVES) {
      l.x += sx * dt * l.v; l.y += sy * dt * l.v + Math.sin(h.t * 3 + l.ph) * 6 * dt;
      if (l.x < -6) l.x = W + 4; if (l.x > W + 6) l.x = -4; if (l.y < 30) l.y = 290; if (l.y > 296) l.y = 40;
      ctx.fillStyle = l.c; ctx.fillRect(Math.round(l.x), Math.round(l.y), 3, 2); ctx.fillRect(Math.round(l.x) + 1, Math.round(l.y) - 1, 1, 1);
    }
  } else if (h.weather === 'sunny') {
    ctx.fillStyle = 'rgba(255,240,170,.07)'; ctx.fillRect(0, 0, W, H);
    const f = Math.floor(h.t * 2.5) % 3; fxDraw('sparkle_' + f, 160, 46, { sc: 1 });
  }
}

// ---------- wind-zone chevrons ----------
function drawZones(h) {
  for (const z of h.zones) {
    const [x0, y0, x1, y1] = z.rect;
    const [px0, py1] = proj(x0, y0), [px1, py0] = proj(x1, y1);
    ctx.save(); ctx.beginPath(); ctx.rect(Math.round(px0), Math.round(py0), Math.round(px1 - px0), Math.round(py1 - py0)); ctx.clip();
    ctx.strokeStyle = (typeof holeWorldId === 'function' && ['cloud', 'frost'].includes(holeWorldId(h))) ? 'rgba(90,120,220,.6)' : 'rgba(255,255,255,.5)'; ctx.lineWidth = 2;
    const dir = z.dir[0] >= 0 ? 1 : -1, shift = (h.t * 26 * dir) % 20;
    for (let ty = Math.round(py0); ty < py1; ty += 15) for (let tx = px0 - 20; tx < px1 + 20; tx += 20) {
      const x = Math.round(tx + shift); ctx.beginPath(); ctx.moveTo(x + 5 * dir + (dir < 0 ? 10 : 0) - 5 * dir * 0, ty + 2);
      const cx = x + (dir > 0 ? 5 : 11); ctx.moveTo(cx, ty + 2); ctx.lineTo(cx + 6 * dir, ty + 7); ctx.lineTo(cx, ty + 12); ctx.stroke();
    }
    ctx.restore();
  }
}
