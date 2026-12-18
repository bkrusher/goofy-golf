'use strict';
// ---------- clubs, weather, friction ----------
// One gravity for everything. Shots are launch speed + loft angle; range = v^2 sin(2*loft) / g.
const YPU = 14;            // yards per world unit: par 3 ~170yd, par 4 ~390yd, par 5 ~530yd
const GRAV = 12, ROLLK = 5 / 7, KDRAG = 0.2, WINDK = 0.26;
const CLUBS = [
  { id: 'driver', name: 'DRIVER', air: true, vmax: 15.96, loft: 31, keep: 0.40, gk: 1.55, hop: 0.3, err: 6.5, pn: 0.08, role: 'DISTANCE' },
  { id: 'iron', name: 'IRON', air: true, vmax: 12.92, loft: 42, keep: 0.19, gk: 1.6, hop: 0.2, err: 4.0, pn: 0.05, role: 'MID RANGE' },
  { id: 'wedge', name: 'WEDGE', air: true, vmax: 10.97, loft: 58, keep: 0.05, hop: 0.06, err: 2.5, pn: 0.03, role: 'SOFT LAND' },
  { id: 'putter', name: 'PUTTER', air: false, speed: 2.55, err: 0.6, pn: 0.02, role: 'GREENS' },
];
const WEATHER = {
  sunny: { label: 'SUNNY', mph: [0, 4], fr: 0.88, bounce: 1.0, sky: ['#7ec4ff', '#9cd6ff', '#bee4ff', '#e0f0ff'] },
  cloudy: { label: 'CLOUDY', mph: [3, 8], fr: 1.0, bounce: 1.0, sky: ['#9fb4c8', '#b3c6d6', '#c8d6e2', '#dde6ee'] },
  windy: { label: 'WINDY', mph: [11, 18], fr: 1.0, bounce: 1.0, sky: ['#6fbcff', '#92d0ff', '#b4e2ff', '#d8efff'] },
  rainy: { label: 'RAINY', mph: [3, 9], fr: 1.4, bounce: 0.65, sky: ['#6a7a98', '#7e8eaa', '#96a4bc', '#b0bccd'] },
};
// rolling resistance: decel = (a + b*v) ; 'g' = closely mown green, 'r' = shaggy rough
const FR = { '.': [1.0, 0.45], 'g': [0.8, 0.3], 'r': [2.4, 1.0], 's': [4.6, 2.2], 'b': [0.8, 0.4], 'T': [1.0, 0.45], 'H': [1.0, 0.45],
  'i': [0.7, 0.12], 'm': [6.5, 2.0], '^': [1.0, 0.45], 'v': [1.0, 0.45], '<': [1.0, 0.45], '>': [1.0, 0.45] };
const BOUNCE_E = { '.': 0.5, 'g': 0.42, 'r': 0.25, 'b': 0.5, 'i': 0.5, '^': 0.5, 'v': 0.5, '<': 0.5, '>': 0.5 };   // restitution of the surface
const BELT = { '^': [0, 1], 'v': [0, -1], '<': [-1, 0], '>': [1, 0] };
// lie: how the surface under the ball changes each club [driver, iron, wedge, putter]: pw = power kept, er = swing error
const LIE = {
  'r': { pw: [0.62, 0.82, 0.95, 0.5], er: [1.7, 1.3, 1.1, 1.2], label: 'ROUGH' },
  's': { pw: [0.3, 0.55, 0.9, 0.35], er: [2.5, 1.8, 1.0, 1.3], label: 'SAND' },
  'm': { pw: [0.35, 0.5, 0.8, 0.45], er: [2.2, 1.6, 1.1, 1.3], label: 'MUD' },
};
const LIE_DEF = { pw: [1, 1, 1, 1], er: [1, 1, 1, 1], label: '' };
const lieAt = (h, x, y) => {      // gifts scale the lie penalties: MOD.lie 0 = none, 1 = normal, 2 = double
  const L = LIE[physCell(h, x, y)]; if (!L) return LIE_DEF; if (MOD.lie === 1) return L;
  return { label: L.label, pw: L.pw.map(v => clamp(1 - (1 - v) * MOD.lie, 0.12, 1)), er: L.er.map(v => 1 + (v - 1) * MOD.lie) };
};
const isHaz = c => c === '~' || c === 'l';
const BR = 0.2;            // ball radius
const maxStrokes = par => Math.max(8, par + 4);
// gift modifiers for the player who is about to swing (set by the game before each turn)
let MOD = { ball: null, ad: [1, 1, 1, 1], aerr: [1, 1, 1, 1], dist: 1, boostD: 1, boostI: 1, wind: 1, cup: 1, cupR: 1, lie: 1, roll: 1, green: 1 };
let PRED = false;          // true while previewing a shot: no events, no obstacles

// ---------- hidden traps: placed between holes, live for one hole, unseen until something touches them.
// physCell is what the ball feels. The map, aim preview and screens use plain cellAt, so an unfound trap never shows up there.
const TRAPS = {
  sand: { name: 'SAND PIT', col: '#f0d890', cell: 's', desc: 'HEAVY SAND LIE' },
  mud: { name: 'MUD PATCH', col: '#8a6040', cell: 'm', desc: 'STICKY MUD LIE' },
  banana: { name: 'BANANA PEEL', col: '#ffe040', desc: 'SKIDS BALL SIDEWAYS' },
  boing: { name: 'BOING PAD', col: '#ff6ab4', desc: 'POPS BALL BACK UP' },
  glue: { name: 'GLUE PUDDLE', col: '#9be070', desc: 'STOPS THE BALL DEAD' },
};
const TRAP_IDS = Object.keys(TRAPS), TRAP_R = 0.7;
function trapAt(h, x, y) {
  if (!h.traps) return null;
  for (const t of h.traps) if ((x - t.x) * (x - t.x) + (y - t.y) * (y - t.y) < t.r * t.r) return t;
  return null;
}
function physCell(h, x, y) {
  const c = cellAt(h, x, y);
  if (!h.traps || !h.traps.length || c === '#' || c === '~' || c === 'l') return c;
  for (const t of h.traps) {
    if (!TRAPS[t.type].cell || (PRED && !t.found)) continue;
    if ((x - t.x) * (x - t.x) + (y - t.y) * (y - t.y) < t.r * t.r) return TRAPS[t.type].cell;
  }
  return c;
}
function trapStep(h, b, dt) {
  if (b.z > 0.45) return;
  const used = b.tUsed || (b.tUsed = []);
  for (const t of h.traps) {      // traps may overlap: every one under the ball applies
    if ((b.x - t.x) * (b.x - t.x) + (b.y - t.y) * (b.y - t.y) >= t.r * t.r) continue;
    if (!t.found) { t.found = true; evt('trap', { x: b.x, y: b.y, type: t.type, by: t.by }); }
    if (b.state !== 'roll') continue;
    if (t.type === 'glue') { const k = Math.exp(-16 * dt); b.vx *= k; b.vy *= k; continue; }
    if (used.includes(t)) continue;
    if (t.type === 'banana') {
      used.push(t); const sp = Math.max(Math.hypot(b.vx, b.vy), 3.2) * 1.05, a = Math.atan2(b.vy, b.vx) + (Math.random() < 0.5 ? -1 : 1) * rnd(1.1, 1.9);
      b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; evt('trapfx', { x: b.x, y: b.y, type: 'banana' });
    } else if (t.type === 'boing') {
      used.push(t); const sp = Math.hypot(b.vx, b.vy), a = Math.atan2(b.vy, b.vx) + rnd(-0.5, 0.5);
      b.vx = Math.cos(a) * sp * 0.6; b.vy = Math.sin(a) * sp * 0.6; b.state = 'air'; b.vz = Math.max(5.5, sp * 0.8); b.z = 0.03; evt('trapfx', { x: b.x, y: b.y, type: 'boing' });
      return;
    }
  }
}
function cellAt(h, x, y) {
  const i = Math.floor(x / h.cs), j = Math.floor(y / h.cs);
  if (i < 0 || j < 0 || i >= h.gw || j >= h.gh) return '#';
  return h.rows[h.gh - 1 - j][i];
}
// ----- ground height (same formulas as the course generator) -----
function prepFeats(F) {
  for (const f of F) {
    if (f.k === 'h') { f.c = Math.cos(f.a); f.s = Math.sin(f.a); f.irx = 1 / f.rx; f.iry = 1 / f.ry; }
    else if (f.k === 'b') { f.vx = f.x1 - f.x0; f.vy = f.y1 - f.y0; f.L2 = (f.vx * f.vx + f.vy * f.vy) || 1e-9; }
    else if (f.k === 'p') { f.irx = 1 / f.rx; f.iry = 1 / f.ry; }
  }
  return F;
}
function gH(h, x, y) {
  const F = h.feats; let z = 0;
  for (let k = 0; k < F.length; k++) {
    const f = F[k];
    if (f.k === 'h') {
      const dx = x - f.x, dy = y - f.y, u0 = (dx * f.c + dy * f.s) * f.irx, u1 = (-dx * f.s + dy * f.c) * f.iry, d2 = u0 * u0 + u1 * u1;
      if (d2 < 1) { const q = 1 - d2; z += f.h * q * q; }
    } else if (f.k === 'b') {
      let t = ((x - f.x0) * f.vx + (y - f.y0) * f.vy) / f.L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const d = Math.hypot(x - (f.x0 + t * f.vx), y - (f.y0 + t * f.vy));
      if (d < f.w) { const q = 1 - (d / f.w) * (d / f.w); z += f.h * q * q; }
    } else {
      const d = Math.hypot((x - f.x) * f.irx, (y - f.y) * f.iry);
      if (d < 1) { let t = (1 - d) / f.e; t = t > 1 ? 1 : t; z += f.h * t * t * (3 - 2 * t); }
    }
  }
  return z;
}
const _gr = [0, 0];
const NO_SLOPE = [0, 0];      // putts ignore the green's slope: only approach shots feel it
function gGrad(h, x, y) {
  if (!h.feats.length) { _gr[0] = 0; _gr[1] = 0; return _gr; }
  const e = 0.05;
  _gr[0] = (gH(h, x + e, y) - gH(h, x - e, y)) / (2 * e); _gr[1] = (gH(h, x, y + e) - gH(h, x, y - e)) / (2 * e);
  return _gr;
}

function mkSweeper(o) {
  const base = { kind: o.type, x: o.x, y: o.y, ang: rnd(0, 360), cd: 0 };
  if (o.type === 'spinner') return { ...base, speed: o.speed_deg_s, w: o.speed_deg_s, L: 1.42, rad: 0.27, sym: true, arms: 1 };
  if (o.type === 'pinwheel') return { ...base, speed: o.speed_deg_s, w: o.speed_deg_s, L: 1.45, rad: 0.3, sym: true, arms: 2 };
  const om = Math.PI * 2 / o.period;
  return { ...base, a0: o.a0, amp: o.amp, om, ph: (o.phase || 0) * om, w: 0, L: 1.5, rad: 0.34, sym: false, arms: 1 };
}
function makeHole(idx, weather, num) {
  const c = DATA.courses[idx], wd = WEATHER[weather], O = c.obstacles;
  const mph = Math.round(rnd(wd.mph[0], wd.mph[1])), ang = rnd(0, Math.PI * 2);
  const portals = [];
  O.filter(o => o.type === 'portal').forEach(o => {
    const i = portals.length;
    portals.push({ x: o.a[0], y: o.a[1], pair: i + 1, col: 0 }); portals.push({ x: o.b[0], y: o.b[1], pair: i, col: 1 });
  });
  const h = {
    idx, num: num || idx + 1, spec: c, rows: c.ascii_rows_top_to_bottom, cs: c.cs, gw: c.gw, gh: c.gh, feats: prepFeats(c.terrain || []), tee: c.tee, hole: c.hole, t: 0, weather, mph,
    wdx: Math.cos(ang), wdy: Math.sin(ang), wvx: Math.cos(ang) * mph * WINDK, wvy: Math.sin(ang) * mph * WINDK,
    sweepers: O.filter(o => o.type === 'spinner' || o.type === 'pinwheel' || o.type === 'hammer').map(mkSweeper),
    fans: O.filter(o => o.type === 'fan'),
    bumpers: c.bumpers.map(b => ({ ...b, pulse: 0, cd: 0 })),
    zones: c.wind_zones,
    portals,
    vortices: O.filter(o => o.type === 'vortex').map(o => ({ x: o.x, y: o.y, r: o.radius || 1.8, cd: 0, rot: rnd(0, 6) })),
    geysers: O.filter(o => o.type === 'geyser').map(o => ({ x: o.x, y: o.y, per: o.period, ph: o.phase || 0, skin: o.skin || 'water' })),
    moles: O.filter(o => o.type === 'mole').map(o => ({ x: o.x, y: o.y, per: o.period, ph: o.phase || 0, up: false, st: 0, cd: 0 })),
    gates: O.filter(o => o.type === 'gate').map(o => ({ x0: o.x, y0: o.y, x: o.x, y: o.y, orient: o.orient, ax: o.ax, travel: o.travel, per: o.period, ph: o.phase || 0, vx: 0, vy: 0, cd: 0,
      hw: o.orient === 'h' ? 0.9 : 0.25, hh: o.orient === 'h' ? 0.25 : 0.9 })),
    pads: O.filter(o => o.type === 'pad').map(o => ({ x: o.x, y: o.y, dir: o.dir, power: o.power, cd: 0 })),
    walkers: O.filter(o => o.type === 'walker').map(o => {
      const [a, b] = o.path, L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return { skin: o.skin, a, b, L, sp: o.speed * 1.5, u: rnd(0, L), dir: Math.random() < .5 ? 1 : -1, x: a[0], y: a[1], cd: 0, hx: 1, hy: 0, row: 0, anim: rnd(0, 4) };
    }),
    birds: O.filter(o => o.type === 'bird').map(o => {
      const [a, b] = o.path, L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return { color: o.color, a, b, L, sp: o.speed * 1.5, behavior: o.behavior, u: rnd(0, L), dir: Math.random() < .5 ? 1 : -1, x: a[0], y: a[1], z: 1.35, cd: 0, carry: null, carryT: 0, face: 'right', flap: 0 };
    }),
  };
  h.special = [];
  for (let r = 0; r < c.gh; r++) for (let i = 0; i < c.gw; i++) { const ch = h.rows[r][i]; if (ch === 'i' || ch === 'l' || ch === 'm' || BELT[ch]) h.special.push([i, c.gh - 1 - r, ch]); }
  h.slopes = [];   // little downhill arrows drawn on the grass so slopes can be read
  if (h.feats.length) for (let y = 0.7; y < c.gh * c.cs; y += 1.5) for (let x = 0.7; x < c.gw * c.cs; x += 1.5) {
    const ch = cellAt(h, x, y); if (ch === '#' || ch === '~' || ch === 'l' || BELT[ch]) continue;
    const g = gGrad(h, x, y), m = Math.hypot(g[0], g[1]), gr = ch === 'g';      // greens: gentle slopes get faint break arrows too
    if (gr ? m > 0.012 : m > 0.17) h.slopes.push([x, y, -g[0] / m, -g[1] / m, Math.min(1, m / (gr ? 0.085 : 0.6))]);
  }
  h.birds.forEach(b => updateBirdPos(b));
  h.walkers.forEach(w => updateWalkerPos(w));
  updateGates(h, 0); updateMoles(h);
  h.hedges = genHedges(h);
  return h;
}
function updateWalkerPos(w) {
  const t = w.u / w.L; w.x = lerp(w.a[0], w.b[0], t); w.y = lerp(w.a[1], w.b[1], t);
  const dx = (w.b[0] - w.a[0]) * w.dir, dy = (w.b[1] - w.a[1]) * w.dir; w.hx = dx / w.L; w.hy = dy / w.L; w.row = dx >= 0 ? 0 : 1;
}
function updateGates(h) {
  for (const g of h.gates) {
    const om = Math.PI * 2 / g.per, a = om * (h.t + g.ph), off = g.travel * Math.sin(a), v = g.travel * om * Math.cos(a);
    if (g.ax === 'x') { g.x = g.x0 + off; g.y = g.y0; g.vx = v; g.vy = 0; } else { g.y = g.y0 + off; g.x = g.x0; g.vy = v; g.vx = 0; }
  }
}
// mole cycle: hidden .0-.4, rising .4-.5, up .5-.82, hiding .82-.92, hidden after
function moleState(m, t) {
  const u = (((t + m.ph) % m.per) + m.per) % m.per / m.per;
  return u < 0.4 ? 0 : u < 0.5 ? 1 : u < 0.82 ? 2 : u < 0.92 ? 3 : 0;
}
function updateMoles(h) { for (const m of h.moles) { m.st = moleState(m, h.t); m.up = m.st === 2 || (m.st === 1 && false); } }
function geyserState(g, t) {   // 0 idle, 1 warning, 2 erupting
  const u = (((t + g.ph) % g.per) + g.per) % g.per, r = g.per - u;
  return r < 1.0 ? 2 : r < 1.8 ? 1 : 0;
}
function updateBirdPos(b) {
  const t = b.u / b.L; b.x = lerp(b.a[0], b.b[0], t); b.y = lerp(b.a[1], b.b[1], t);
  const dx = (b.b[0] - b.a[0]) * b.dir, dy = (b.b[1] - b.a[1]) * b.dir; b.hx = dx / b.L; b.hy = dy / b.L;
  b.face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'up' : 'down');
}
function newBall(x, y) {
  return { sx: x, sy: y, x, y, z: 0, vx: 0, vy: 0, vz: 0, state: 'rest', lastX: x, lastY: y, bounces: 0, wallHits: 0, keep: 0.5, club: 'iron', lip: false, sinkT: 0, deadT: 0, grace: [], startX: x, startY: y, lofted: false, rot: 0 };
}
function validSpot(h, x, y) { const c = cellAt(h, x, y); return c !== '#' && !isHaz(c); }

// ---------- physics ----------
function simulate(h, p, dt) {
  h.t += dt;
  // obstacles
  for (const s of h.sweepers) {
    if (s.kind === 'hammer') { const a = s.om * h.t + s.ph; s.ang = s.a0 + s.amp * Math.sin(a); s.w = s.amp * s.om * Math.cos(a); }
    else { s.ang = (s.ang + s.speed * dt) % 360; s.w = s.speed; }
    if (s.cd > 0) s.cd -= dt;
  }
  updateGates(h); updateMoles(h);
  for (const g of h.gates) if (g.cd > 0) g.cd -= dt;
  for (const v of h.vortices) { v.rot += dt; if (v.cd > 0) v.cd -= dt; }
  for (const w of h.walkers) {
    w.u += w.dir * w.sp * dt; w.anim += dt * 7; if (w.cd > 0) w.cd -= dt;
    if (w.u > w.L) { w.u = w.L; w.dir = -1; } else if (w.u < 0) { w.u = 0; w.dir = 1; }
    updateWalkerPos(w);
  }
  for (const m of h.bumpers) { if (m.pulse > 0) m.pulse -= dt * 4; if (m.cd > 0) m.cd -= dt; }
  const b = p && p.ball, moving = b && (b.state === 'air' || b.state === 'roll' || b.state === 'carried');
  for (const bd of h.birds) {
    bd.flap += dt * 9;
    if (bd.cd > 0) bd.cd -= dt;
    if (bd.carry) {
      bd.carryT += dt; const cb = bd.carry;
      // keep flying while carrying
      moveBird(bd, dt);
      cb.x = bd.x; cb.y = bd.y; cb.z = Math.max(0.3, bd.z - 0.62);
      if (bd.carryT > 1.5) {
        let x = bd.x, y = bd.y;
        if (!validSpot(h, x, y)) {
          outer: for (let r = 0.5; r < 4; r += 0.5) for (let a = 0; a < 6.28; a += 0.5) { const nx = bd.x + Math.cos(a) * r, ny = bd.y + Math.sin(a) * r; if (validSpot(h, nx, ny) && validSpot(h, nx + .3, ny) && validSpot(h, nx - .3, ny) && validSpot(h, nx, ny + .3) && validSpot(h, nx, ny - .3)) { x = nx; y = ny; break outer; } }
        }
        cb.x = x; cb.y = y; cb.z = bd.z - 0.5; cb.vx = cb.vy = 0; cb.vz = 0; cb.state = 'air'; cb.g = 14; cb.keep = 0.2; cb.bounces = 0;
        bd.carry = null; bd.cd = 2.5; evt('drop', { x, y });
      }
      continue;
    }
    moveBird(bd, dt);
    // dive towards ball
    let tz = 1.35;
    if (moving) {
      const hd = Math.hypot(bd.x - b.x, bd.y - b.y);
      if (hd < 2.6) tz = lerp(1.35, 0.6, ease(clamp(1 - (hd - 0.6) / 2.0, 0, 1)));
    }
    bd.z += (tz - bd.z) * Math.min(1, dt * 7);
    if (b && b.grace.length && b.grace.includes(bd) && Math.hypot(bd.x - b.x, bd.y - b.y) > 0.9) b.grace.splice(b.grace.indexOf(bd), 1);
    if (moving && bd.cd <= 0 && b.state !== 'carried') {
      const hd = Math.hypot(bd.x - b.x, bd.y - b.y);
      if (hd < 0.62 && Math.abs((b.z + 0.2) - bd.z) < 0.75) {
        if (b.grace.includes(bd)) continue;
        if (bd.behavior === 'swoop') { bd.carry = b; bd.carryT = 0; b.state = 'carried'; b.vx = b.vy = b.vz = 0; evt('snatch', { x: b.x, y: b.y }); }
        else {
          const nx = (b.x - bd.x) / (hd || 1), ny = (b.y - bd.y) / (hd || 1);
          b.vx = bd.hx * 5.5 + nx * 2.2; b.vy = bd.hy * 5.5 + ny * 2.2; b.vz = 3.2; b.g = 16; b.z = Math.max(b.z, 0.05); b.state = 'air'; b.keep = 0.4; b.bounces = 0;
          bd.cd = 1.4; b.wallHits++; evt('bonk', { x: b.x, y: b.y });
        }
      }
    }
  }
  if (!moving || b.state === 'carried') return;
  stepBall(h, b, dt);
}
function moveBird(bd, dt) {
  bd.u += bd.dir * bd.sp * dt;
  if (bd.u > bd.L) { bd.u = bd.L; bd.dir = -1; } else if (bd.u < 0) { bd.u = 0; bd.dir = 1; }
  updateBirdPos(bd);
}

function stepBall(h, b, dt) {
  const wt = WEATHER[h.weather], air = b.state === 'air';
  const sp0 = Math.hypot(b.vx, b.vy);
  let ax = 0, ay = 0;
  const bl = b.bl || BALLS.standard, mw = MOD.wind * bl.wind;
  if (air) { ax = KDRAG * (h.wvx * mw - b.vx); ay = KDRAG * (h.wvy * mw - b.vy); }          // drag pulls the ball toward the moving air
  else if (cellAt(h, b.x, b.y) !== 'g') { const k = 0.008 * h.mph * mw * clamp(sp0, 0, 1); ax = h.wdx * k; ay = h.wdy * k; }      // greens are sheltered: putting is only pace and aim
  const zf = air ? 3.0 : 4.2 * clamp(sp0, 0, 1);
  for (const z of h.zones) {
    const r = z.rect;
    if (b.x >= r[0] && b.x <= r[2] && b.y >= r[1] && b.y <= r[3] && (air || cellAt(h, b.x, b.y) !== 'g')) { ax += z.dir[0] * zf * z.strength; ay += z.dir[1] * zf * z.strength; }
  }
  const g0 = gH(h, b.x, b.y);
  if (air) {
    b.vx += ax * dt; b.vy += ay * dt; b.vz -= GRAV * dt;
    if (b.curve) { const w = b.curve * dt, c = Math.cos(w), s = Math.sin(w), vx = b.vx * c - b.vy * s; b.vy = b.vx * s + b.vy * c; b.vx = vx; }      // dizzy ball: the flight bends by itself
    b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    b.z -= gH(h, b.x, b.y) - g0;                                  // ball height above the (moving) ground
    if (b.z <= 0) {
      const gr = gGrad(h, b.x, b.y), nn = Math.sqrt(gr[0] * gr[0] + gr[1] * gr[1] + 1);
      const vn = (b.vz - gr[0] * b.vx - gr[1] * b.vy) / nn;       // speed into the surface
      if (vn < 0) { b.z = 0; landBall(h, b, gr[0], gr[1], nn, vn); if (b.state === 'dead') return; } else b.z = 0.002;
    }
  } else {
    const cell = physCell(h, b.x, b.y), fr = FR[cell] || FR['.'];
    const gr = (b.club === 'putter' && cell === 'g') ? NO_SLOPE : gGrad(h, b.x, b.y), gm2 = gr[0] * gr[0] + gr[1] * gr[1], sl = 1 / (1 + gm2), cosf = Math.sqrt(sl);
    b.vx += (ax - ROLLK * GRAV * gr[0] * sl) * dt; b.vy += (ay - ROLLK * GRAV * gr[1] * sl) * dt;   // hills pull it downhill
    const bl = BELT[cell]; if (bl) { b.vx += bl[0] * 3.6 * dt; b.vy += bl[1] * 3.6 * dt; b.onBelt = true; } else b.onBelt = false;
    const sp1 = Math.hypot(b.vx, b.vy), dec = (fr[0] + fr[1] * sp1) * wt.fr * cosf * dt * (cell === 'g' && !PRED ? MOD.green : 1);
    if (dec >= sp1) { b.vx = b.vy = 0; } else if (sp1 > 0) { b.vx -= b.vx / sp1 * dec; b.vy -= b.vy / sp1 * dec; }
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (h.feats.length) {                                          // rolling over a crest too fast: the ball leaves the ground
      const g1 = gH(h, b.x, b.y), vzs = (g1 - g0) / dt;
      if (b.vzs !== undefined && Math.hypot(b.vx, b.vy) > 1.8) {
        const pred = g0 + b.vzs * dt - 0.5 * GRAV * dt * dt;
        if (pred > g1 + 1e-4) { b.state = 'air'; b.vz = b.vzs; b.z = pred - g1; b.vzs = undefined; }
      }
      b.vzs = vzs;
    }
  }
  b.rot += Math.hypot(b.vx, b.vy) * dt;
  if (h.hedges.length && b.state !== 'dead') hedgeHits(h, b);
  // walls (only low shots; skip when the ball is already out in the void)
  if (b.z < 0.68 && cellAt(h, b.x, b.y) !== '#') resolveWalls(h, b);
  if (b.z < 0.68 && !PRED) obstacleHits(h, b, dt);
  if (b.state === 'dead') return;
  if (!PRED && h.traps && h.traps.length) trapStep(h, b, dt);
  // water (grounded ball rolls in)
  if (b.state === 'roll' && cellAt(h, b.x, b.y) === '~') { b.state = 'dead'; b.deadT = 0; evt('splash', { x: b.x, y: b.y }); return; }
  if (b.state === 'roll' && cellAt(h, b.x, b.y) === 'l') { b.state = 'dead'; b.deadT = 0; evt('burn', { x: b.x, y: b.y }); return; }
  if (!PRED) checkCup(h, b, dt);
  if (b.state === 'roll') {   // squeezed into a wall by a moving obstacle? pop back to the last safe spot
    if (cellAt(h, b.x, b.y) === '#') { b.x = b.sx; b.y = b.sy; b.vx *= -0.4; b.vy *= -0.4; } else { b.sx = b.x; b.sy = b.y; }
  }
  if (b.state === 'roll' && Math.hypot(b.vx, b.vy) < 0.2) {
    if (b.onBelt) { b.beltT = (b.beltT || 0) + dt; if (b.beltT > 0.5) { b.vx = b.vy = 0; b.state = 'rest'; b.beltT = 0; } }
    else {   // only rests where friction can hold it against the slope
      const gr2 = (b.club === 'putter' && cellAt(h, b.x, b.y) === 'g') ? NO_SLOPE : gGrad(h, b.x, b.y), gm = gr2[0] * gr2[0] + gr2[1] * gr2[1], fr2 = FR[cellAt(h, b.x, b.y)] || FR['.'];
      const pull = ROLLK * GRAV * Math.sqrt(gm) / (1 + gm), hold = fr2[0] * wt.fr / Math.sqrt(1 + gm) * 1.1;
      if (pull <= hold) { b.vx = b.vy = 0; b.state = 'rest'; }
      else { b.slipT = (b.slipT || 0) + dt; if (b.slipT > 1.0) { b.vx = b.vy = 0; b.state = 'rest'; b.slipT = 0; } }   // wedged against a wall on a slope
    }
  } else { b.beltT = 0; b.slipT = 0; }
}

// tall hedges: a wall of trees too high to fly over, with one gap near a fairway edge, so the ball has to be shaped round it
const HEDGE_H = 5.5, HEDGE_R = 0.55;
function genHedges(h) {
  const out = [], tx = h.tee[0], ty = h.tee[1], hx = h.hole[0], hy = h.hole[1], L = Math.hypot(hx - tx, hy - ty);
  if (L * YPU < 330 || h.idx % 2 !== 1) return out;
  const ux = (hx - tx) / L, uy = (hy - ty) / L, px = -uy, py = ux, bad = c => c === '#' || c === '~' || c === 'l';
  for (let t = 0; t <= L; t += 0.25) if (bad(cellAt(h, tx + ux * t, ty + uy * t))) return out;      // only holes with a clean straight line
  for (const dd of [9, 8, 10, 7.5, 11]) {      // about 100 to 150 yards out, inside a drive
    const cx = tx + ux * dd, cy = ty + uy * dd;
    const ext = s => { let w = 0; for (; w < 11; w += 0.25) { const c = cellAt(h, cx + px * s * w, cy + py * s * w); if (bad(c) || c === 'g') break; } return w; };
    const wl = ext(-1), wr = ext(1), W = wl + wr;
    if (Math.max(wl, wr) < 5.4) continue;      // need a fairway wide enough that the gap sits well off the straight line
    const gap = 2.4, a = -wl - 0.3, b = wr + 0.3, side = wr >= wl ? 1 : -1, g0 = side > 0 ? 2.6 : -2.6 - gap, g1 = g0 + gap;      // gap about 40 to 70 yards off the straight line, on the wider side
    for (let o = a; o <= b; o += 0.7) { if (o > g0 && o < g1) continue; out.push({ x: cx + px * o, y: cy + py * o, r: HEDGE_R, hgt: HEDGE_H }); }
    break;
  }
  return out;
}
function hedgeHits(h, b) {
  for (const m of h.hedges) {
    if (b.z > m.hgt) continue;
    const dx = b.x - m.x, dy = b.y - m.y, d = Math.hypot(dx, dy), rr = m.r + BR;
    if (d < rr) {
      const nx = d > 1e-4 ? dx / d : 0, ny = d > 1e-4 ? dy / d : 1, vn = b.vx * nx + b.vy * ny;
      b.x = m.x + nx * rr; b.y = m.y + ny * rr;
      if (vn < 0) { b.vx -= 1.3 * vn * nx; b.vy -= 1.3 * vn * ny; }
      b.vx *= 0.5; b.vy *= 0.5; b.wallHits++;
      if (!PRED && (!m.cd || m.cd <= 0)) { m.cd = 0.2; evt('bumper', { x: m.x, y: m.y }); }
    }
    if (m.cd > 0) m.cd -= 0.01;
  }
}
function resolveWalls(h, b) {
  const R = BR, T = 0.15, cs = h.cs, cx = Math.floor(b.x / cs), cy = Math.floor(b.y / cs);
  for (let ix = cx - 1; ix <= cx + 1; ix++) for (let iy = cy - 1; iy <= cy + 1; iy++) {
    if (cellAt(h, (ix + 0.5) * cs, (iy + 0.5) * cs) !== '#') continue;
    const x0 = ix * cs - T, x1 = (ix + 1) * cs + T, y0 = iy * cs - T, y1 = (iy + 1) * cs + T;
    const px = clamp(b.x, x0, x1), py = clamp(b.y, y0, y1);
    const dx = b.x - px, dy = b.y - py; let d = Math.hypot(dx, dy);
    if (d >= R) continue;
    let nx, ny;
    if (d > 1e-6) { nx = dx / d; ny = dy / d; }
    else {
      const l = b.x - x0, r = x1 - b.x, bt = b.y - y0, tp = y1 - b.y, m = Math.min(l, r, bt, tp);
      if (m === l) { nx = -1; ny = 0; d = -l; } else if (m === r) { nx = 1; ny = 0; d = -r; } else if (m === bt) { nx = 0; ny = -1; d = -bt; } else { nx = 0; ny = 1; d = -tp; }
    }
    b.x += nx * (R - d); b.y += ny * (R - d);
    const vn = b.vx * nx + b.vy * ny;
    if (vn < 0) {
      b.vx -= 1.75 * vn * nx; b.vy -= 1.75 * vn * ny; b.wallHits++;
      if (-vn > 0.9) evt('wall', { speed: -vn, x: b.x, y: b.y });
    }
  }
}

function sweepClosest(s, b) {
  let best = null;
  for (let k = 0; k < s.arms; k++) {
    const a = (s.ang + k * 90) * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a);
    const t = clamp((b.x - s.x) * ux + (b.y - s.y) * uy, s.sym ? -s.L : 0, s.L);
    const px = s.x + ux * t, py = s.y + uy * t, d = Math.hypot(b.x - px, b.y - py);
    if (!best || d < best.d) best = { d, px, py, ux, uy };
  }
  return best;
}
function obstacleHits(h, b, dt) {
  // spinning / swinging arms
  for (const s of h.sweepers) {
    const c = sweepClosest(s, b), rr = BR + s.rad, gi = b.grace.indexOf(s);
    if (c.d < rr) {
      if (gi >= 0) continue;
      const dx = b.x - c.px, dy = b.y - c.py;
      let nx, ny; if (c.d > 1e-4) { nx = dx / c.d; ny = dy / c.d; } else { nx = -c.uy; ny = c.ux; }
      const w = s.w * Math.PI / 180, avx = -w * (c.py - s.y), avy = w * (c.px - s.x);
      let rvx = b.vx - avx, rvy = b.vy - avy; const vn = rvx * nx + rvy * ny;
      b.x = c.px + nx * rr; b.y = c.py + ny * rr;
      if (vn < 0) { rvx -= 1.9 * vn * nx; rvy -= 1.9 * vn * ny; }
      b.vx = avx + rvx; b.vy = avy + rvy;
      const o = b.vx * nx + b.vy * ny; if (o < 4.4) { b.vx += nx * (4.4 - o); b.vy += ny * (4.4 - o); }
      if (b.state === 'air') { b.state = 'roll'; b.vz = 0; b.z = 0; }
      b.wallHits++;
      if (s.cd <= 0) { s.cd = 0.35; evt(s.kind === 'hammer' ? 'hammer' : 'spinner', { x: b.x, y: b.y }); }
    } else if (gi >= 0 && c.d > rr + 0.25) b.grace.splice(gi, 1);
  }
  // ground walkers (crabs, penguins)
  for (const w of h.walkers) {
    const d = Math.hypot(b.x - w.x, b.y - w.y), gi = b.grace.indexOf(w);
    if (d < 0.6 && b.z < 0.5) {
      if (gi >= 0 || w.cd > 0) continue;
      const nx = d > 1e-4 ? (b.x - w.x) / d : 0, ny = d > 1e-4 ? (b.y - w.y) / d : 1;
      b.vx = nx * 5.6 + w.hx * 1.6; b.vy = ny * 5.6 + w.hy * 1.6; b.vz = 0; b.z = 0; b.state = 'roll'; b.wallHits++;
      w.cd = 1.2; evt('walker', { x: b.x, y: b.y, skin: w.skin });
    } else if (gi >= 0 && d > 0.95) b.grace.splice(gi, 1);
  }
  // portals
  for (const p of h.portals) {
    const d = Math.hypot(b.x - p.x, b.y - p.y), gi = b.grace.indexOf(p);
    if (d < 0.42 && b.z < 0.5) {
      if (gi >= 0) continue;
      const q = h.portals[p.pair];
      evt('portal', { x: p.x, y: p.y, x2: q.x, y2: q.y });
      b.x = q.x; b.y = q.y; b.grace.push(q);
      const sp = Math.hypot(b.vx, b.vy); if (sp < 2.2) { const k = 2.2 / (sp || 1); b.vx = sp ? b.vx * k : 0; b.vy = sp ? b.vy * k : 2.2; }
      if (b.state === 'air') { b.state = 'roll'; b.vz = 0; b.z = 0; }
    } else if (gi >= 0 && d > 0.85) b.grace.splice(gi, 1);
  }
  // black holes
  for (const v of h.vortices) {
    if (v.cd > 0 || b.z > 0.6) continue;
    const dx = v.x - b.x, dy = v.y - b.y, d = Math.hypot(dx, dy);
    if (d < v.r && d > 1e-4) {
      const k = 1 - d / v.r, pull = 2.0 + 12 * k * k, damp = Math.max(0, 1 - (0.9 + 2.2 * k) * dt);
      b.vx = (b.vx + dx / d * pull * dt - dy / d * pull * 0.1 * dt) * damp; b.vy = (b.vy + dy / d * pull * dt + dx / d * pull * 0.1 * dt) * damp;
      if (b.state === 'air') { b.state = 'roll'; b.vz = 0; b.z = 0; }
      if (d < 0.4) {
        const a = rnd(0, 6.283); b.x = v.x + Math.cos(a) * 0.35; b.y = v.y + Math.sin(a) * 0.35; b.vx = Math.cos(a) * 6.8; b.vy = Math.sin(a) * 6.8;
        v.cd = 1.4; evt('vortex', { x: v.x, y: v.y });
      }
    }
  }
  // geysers launch the ball skyward
  for (const g of h.geysers) {
    const d = Math.hypot(b.x - g.x, b.y - g.y), gi = b.grace.indexOf(g);
    if (geyserState(g, h.t) === 2 && d < 0.62 && b.z < 0.5) {
      if (gi >= 0) continue;
      b.vz = 7.2; b.g = 12; b.z = Math.max(b.z, 0.05); b.state = 'air'; b.keep = 0.45; b.bounces = 0; b.vx *= 0.85; b.vy *= 0.85; b.grace.push(g);
      evt('geyser', { x: g.x, y: g.y, skin: g.skin });
    } else if (gi >= 0 && d > 1.1) b.grace.splice(gi, 1);
  }
  // moles pop up
  for (const m of h.moles) {
    if (!m.up) continue;
    const dx = b.x - m.x, dy = b.y - m.y, d = Math.hypot(dx, dy), rr = 0.42 + BR;
    if (d < rr && b.grace.indexOf(m) < 0) {
      const nx = d > 1e-4 ? dx / d : 0, ny = d > 1e-4 ? dy / d : 1;
      b.x = m.x + nx * rr; b.y = m.y + ny * rr;
      const vn = b.vx * nx + b.vy * ny;
      if (vn < 0) { b.vx -= 1.8 * vn * nx; b.vy -= 1.8 * vn * ny; }
      const sp = Math.hypot(b.vx, b.vy); if (sp < 3.4) { b.vx = nx * 3.4; b.vy = ny * 3.4; }
      if (b.state === 'air') { b.state = 'roll'; b.vz = 0; b.z = 0; }
      b.wallHits++;
      if (m.cd <= 0) { m.cd = 0.5; evt('mole', { x: m.x, y: m.y }); }
    }
  }
  // sliding gates
  for (const g of h.gates) {
    const x0 = g.x - g.hw, x1 = g.x + g.hw, y0 = g.y - g.hh, y1 = g.y + g.hh, R = BR + 0.03;
    const px = clamp(b.x, x0, x1), py = clamp(b.y, y0, y1), dx = b.x - px, dy = b.y - py; let d = Math.hypot(dx, dy);
    if (d >= R) continue;
    let nx, ny;
    if (d > 1e-6) { nx = dx / d; ny = dy / d; }
    else { const l = b.x - x0, r = x1 - b.x, bt = b.y - y0, tp = y1 - b.y, m = Math.min(l, r, bt, tp);
      if (m === l) { nx = -1; ny = 0; d = -l; } else if (m === r) { nx = 1; ny = 0; d = -r; } else if (m === bt) { nx = 0; ny = -1; d = -bt; } else { nx = 0; ny = 1; d = -tp; } }
    b.x += nx * (R - d); b.y += ny * (R - d);
    let rvx = b.vx - g.vx, rvy = b.vy - g.vy; const vn = rvx * nx + rvy * ny;
    if (vn < 0) {
      rvx -= 1.75 * vn * nx; rvy -= 1.75 * vn * ny; b.vx = rvx + g.vx; b.vy = rvy + g.vy; b.wallHits++;
      if (b.state === 'air') { b.state = 'roll'; b.vz = 0; b.z = 0; }
      if (g.cd <= 0 && -vn > 0.8) { g.cd = 0.25; evt('gate', { x: b.x, y: b.y, speed: -vn }); }
    }
  }
  // boost pads
  for (const p of h.pads) {
    const d = Math.hypot(b.x - p.x, b.y - p.y), gi = b.grace.indexOf(p);
    if (d < 0.6 && b.z < 0.3 && b.state === 'roll') {
      if (gi >= 0) continue;
      const sp = Math.max(p.power, Math.hypot(b.vx, b.vy));
      b.vx = p.dir[0] * sp; b.vy = p.dir[1] * sp; b.grace.push(p);
      evt('boost', { x: p.x, y: p.y });
    } else if (gi >= 0 && d > 0.95) b.grace.splice(gi, 1);
  }
  // mushroom bumpers
  for (const m of h.bumpers) {
    if (b.z > 0.8) continue;
    const dx = b.x - m.x, dy = b.y - m.y, d = Math.hypot(dx, dy), rr = m.radius * 0.9 + BR;
    if (d < rr) {
      const nx = d > 1e-4 ? dx / d : 0, ny = d > 1e-4 ? dy / d : 1;
      b.x = m.x + nx * rr; b.y = m.y + ny * rr;
      const vn = b.vx * nx + b.vy * ny;
      if (vn < 0) { b.vx -= (1 + Math.min(m.bounce, 0.9)) * vn * nx; b.vy -= (1 + Math.min(m.bounce, 0.9)) * vn * ny; }
      const sp = Math.hypot(b.vx, b.vy); if (sp < 5.5) { b.vx = b.vx / (sp || 1) * 5.5 || nx * 5.5; b.vy = b.vy / (sp || 1) * 5.5 || ny * 5.5; }
      if (b.state === 'air') { b.state = 'roll'; b.vz = 0; b.z = 0; }
      b.wallHits++; m.pulse = 1;
      if (m.cd <= 0) { m.cd = 0.2; evt('bumper', { x: m.x, y: m.y }); }
    }
  }
}

function landBall(h, b, gx, gy, nn, vn) {
  const cell = physCell(h, b.x, b.y), hs = Math.hypot(b.vx, b.vy);
  if (cell === '#') { b.state = 'dead'; b.deadT = 0; evt('ob', { x: b.x, y: b.y }); return; }
  if (cell === '~' && (b.bl || BALLS.standard).skip && b.skips < 3 && hs > 1.6) {      // disco ball skips across the water like a stone
    b.skips++; b.vz = Math.max(3.2, -vn * 0.55); b.vx *= 0.86; b.vy *= 0.86; b.z = 0.02; b.state = 'air'; if (!PRED) evt('skip', { x: b.x, y: b.y }); return;
  }
  if (cell === '~') { b.state = 'dead'; b.deadT = 0; evt('splash', { x: b.x, y: b.y }); return; }
  if (cell === 'l') { b.state = 'dead'; b.deadT = 0; evt('burn', { x: b.x, y: b.y }); return; }
  const d = Math.hypot(h.hole[0] - b.x, h.hole[1] - b.y);
  if (!PRED && d < LAND_R * MOD.cupR && hs < LAND_V) { sinkBall(h, b, true); return; }
  if (b.bounces === 0) evt('landing', { x: b.x, y: b.y, dHole: d, cell });
  if (cell === 's') { b.vz = 0; b.vx *= 0.1; b.vy *= 0.1; b.state = 'roll'; b.vzs = undefined; evt('sand', { x: b.x, y: b.y }); return; }
  if (cell === 'm') { b.vz = 0; b.vx *= 0.06; b.vy *= 0.06; b.state = 'roll'; b.vzs = undefined; evt('mud', { x: b.x, y: b.y }); return; }
  // bounce off the ground *surface*: reflect the normal part (with the surface's restitution), keep part of the sliding part
  const nx = -gx / nn, ny = -gy / nn, nz = 1 / nn;
  const bl = b.bl || BALLS.standard, e = (BOUNCE_E[cell] != null ? BOUNCE_E[cell] : 0.5) * WEATHER[h.weather].bounce * bl.be;
  let kt = b.bounces === 0 ? b.keep * (cell === 'g' ? b.gk : 1) : 0.8;     // fast greens let the ball release further
  let tx = b.vx - vn * nx, ty = b.vy - vn * ny, tz = b.vz - vn * nz;       // sliding part of the velocity
  if (!PRED && b.hop && b.bounces < bl.hopN) {      // firm turf is lumpy: long clubs hop about unpredictably, a wedge just plops
    kt *= 1 + b.hop * (rnd(-1, 1) + rnd(-1, 1)) / 2; const a = b.hop * 0.4 * rnd(-1, 1), ca = Math.cos(a), sa = Math.sin(a);
    const rx = tx * ca - ty * sa, ry = tx * sa + ty * ca; tx = rx; ty = ry;
  }
  b.vx = tx * kt - e * vn * nx; b.vy = ty * kt - e * vn * ny; b.vz = tz * kt - e * vn * nz;
  b.bounces++;
  const rebound = -e * vn;
  evt('bounce', { x: b.x, y: b.y, soft: rebound < 2.4 });
  if (rebound < 1.3 || b.bounces > 7) { b.vx = tx * kt; b.vy = ty * kt; b.vz = 0; b.state = 'roll'; b.vzs = gx * b.vx + gy * b.vy; }
}

let AIR_DEG = [0.5, 0.8, 2.6], AIR_PW = [0.02, 0.025, 0.045];      // luck left in a perfectly timed swing, per club [driver, iron, wedge]: aim in degrees, power as a fraction
let LOFT_PULL = 0.5;
let LAND_R = 0.04, LAND_V = 2.0;      // a chip landing this close to the cup (world units) and slower than this drops straight in
let CUP_V0 = 1.0, PULL_R = 0.2, PULL_K = 8, SINK_R = 0.09;      // cup: speed that still drops, pull radius and strength, sink radius (world units)
function checkCup(h, b, dt) {
  const CUP_V = CUP_V0 * MOD.cup, lf = b.lofted && b.bl !== undefined ? LOFT_PULL : 1, PR = PULL_R * lf;      // a chip that is still rolling gets a weaker cup pull than a putt
  if (b.state === 'sink') return;
  const dx = h.hole[0] - b.x, dy = h.hole[1] - b.y, d = Math.hypot(dx, dy), sp = Math.hypot(b.vx, b.vy);
  if (b.state === 'air' && b.z > 0.35) return;
  if (d > PR * MOD.cupR) b.lip = false;
  // a slow ball is pulled toward the cup; a fast one skips over it (or lips out)
  if (b.state === 'roll' && d < PR * MOD.cupR && sp < CUP_V && d > 1e-4) { const k = PULL_K * (1 - sp / CUP_V) * dt; b.vx += dx / d * k; b.vy += dy / d * k; }
  if (d < (b.state === 'air' ? LAND_R : SINK_R) * MOD.cupR) {
    if (sp < CUP_V * 0.85 || (b.state === 'air' && sp < LAND_V)) sinkBall(h, b, b.lofted);
    else if (sp < CUP_V * 1.3 && !b.lip) {
      b.lip = true; const a = (Math.random() < .5 ? 1 : -1) * rnd(0.6, 0.9), c = Math.cos(a), s = Math.sin(a);
      const vx = b.vx * c - b.vy * s, vy = b.vx * s + b.vy * c; b.vx = vx * 0.85; b.vy = vy * 0.85; evt('lipout', { x: b.x, y: b.y });
    }
  }
}
function sinkBall(h, b, byAir) {
  b.state = 'sink'; b.sinkT = 0; b.sx = b.x; b.sy = b.y; b.vx = b.vy = 0; b.vz = 0;
  evt('sinkStart', { air: byAir });
}

// ---------- shots ----------
function launchVel(h, b, clubIdx, power, dir) {      // velocity of a shot from where the ball lies now
  const C = CLUBS[clubIdx], lie = lieAt(h, b.x, b.y), pwm = lie.pw[clubIdx];
  if (C.air) {
    const dm = MOD.dist * MOD.ad[clubIdx] * (clubIdx === 0 ? MOD.boostD : clubIdx === 1 ? MOD.boostI : 1), v = C.vmax * Math.sqrt(dm * clamp(power * pwm, 0.002, 1.2)), th = C.loft * Math.PI / 180;
    return { vx: Math.cos(dir) * v * Math.cos(th), vy: Math.sin(dir) * v * Math.cos(th), vz: v * Math.sin(th) };
  }
  const sp = C.speed * power * pwm;
  return { vx: Math.cos(dir) * sp, vy: Math.sin(dir) * sp, vz: 0 };
}
// preview: where would this shot go (no error, no obstacles)?  path = flight arc, land = first touchdown, rest = where it stops
// shot shape: the player can bend a long club's flight. Draw curves left, fade curves right (shape +1 = draw, -1 = fade, 0 = straight)
const SHAPE_TH = 0.5, SHAPE_COST = 0.06;      // total turn of the flight (radians) and the share of distance given up for a shaped shot
function shapeOf(p, clubIdx) { return (CLUBS[clubIdx].air && p && p.shape) || 0; }
function shapePw(p, clubIdx) { const s = shapeOf(p, clubIdx); return s ? 1 - SHAPE_COST * (p.arch === 'sniper' ? 0.5 : 1) : 1; }      // sniper loses half as much
function shapeRate(s, vz) { return s ? s * SHAPE_TH / Math.max(0.4, 2 * vz / GRAV) : 0; }      // turn per second, spread over the whole flight
function predictShot(h, p, clubIdx, power, dir) {
  const C = CLUBS[clubIdx], b0 = p.ball, v = launchVel(h, b0, clubIdx, power * shapePw(p, clubIdx), dir);
  const b = { x: b0.x, y: b0.y, z: C.air ? 0.01 : 0, vx: v.vx, vy: v.vy, vz: v.vz, state: C.air ? 'air' : 'roll', club: C.id, bounces: 0, wallHits: 0, bl: C.air ? MOD.ball || BALLS.standard : BALLS.standard, skips: 0, curve: shapeRate(shapeOf(p, clubIdx), v.vz), keep: C.keep * (C.air && MOD.ball ? MOD.ball.keep : 1), gk: C.gk || 1, grace: [], rot: 0, sx: b0.x, sy: b0.y, lip: false };
  const path = [], dt = 0.01; let land = null, tAir = 0, tLand = 0;
  PRED = true;
  try {
    for (let i = 0; i < 800 && (b.state === 'air' || b.state === 'roll'); i++) {
      stepBall(h, b, dt);
      if (!land && b.bounces > 0) { land = [b.x, b.y]; tLand = tAir; }
      if (!land && b.state === 'air') tAir += dt;
      if (i % 3 === 0 && path.length < 160) path.push([b.x, b.y, b.state === 'air' ? b.z : 0, !land]);
    }
  } finally { PRED = false; }
  if (!land) land = [b.x, b.y];
  return { path, land, rest: [b.x, b.y], dead: b.state === 'dead', dist: Math.hypot(b.x - b0.x, b.y - b0.y), carry: Math.hypot(land[0] - b0.x, land[1] - b0.y), t: tLand || tAir };
}
// a long club feathered at low power is harder to control than a short club swung properly: spread grows as power drops
function shotErr(h, b, clubIdx, power) {
  const C = CLUBS[clubIdx], p = clamp(power, 0, 1);      // the harder the swing, the wider the miss (never wild)
  return C.err * (0.35 + 0.65 * p * p) * lieAt(h, b.x, b.y).er[clubIdx] * MOD.aerr[clubIdx];
}
function launchBall(h, p, clubIdx, power, dir, dial) {
  const b = p.ball, C = CLUBS[clubIdx];
  const lie = lieAt(h, b.x, b.y);
  b.lastX = b.x; b.lastY = b.y; b.startX = b.x; b.startY = b.y;
  let maxErr = shotErr(h, b, clubIdx, power), errDeg, pw;
  if (dial) {      // timing dial: the player's two taps decided the miss; only a whisper of luck is left
    maxErr = dial.maxErr; errDeg = dial.errDeg + ((rnd(-1, 1) + rnd(-1, 1)) / 2) * (C.air ? AIR_DEG[clubIdx] : 0.12);
    const pn = C.air ? AIR_PW[clubIdx] : C.pn * 0.2; pw = clamp(power * (1 + rnd(-pn, pn)), 0.03, 1.05);
  } else {
    const e = (rnd(-1, 1) + rnd(-1, 1)) / 2;                 // triangular bias to the middle
    errDeg = e * maxErr;
    const pn = C.pn * (0.45 + 0.55 * clamp(power, 0, 1)); pw = clamp(power * (1 + rnd(-pn, pn)), 0.03, 1.05);
  }
  const ang = dir + errDeg * Math.PI / 180;
  b.club = C.id; b.lofted = C.air; b.bounces = 0; b.wallHits = 0; b.lip = false; b.grace = []; b.beltT = 0; b.vzs = undefined;
  let v = launchVel(h, b, clubIdx, pw * shapePw(p, clubIdx), ang), air = C.air;
  if (dial && dial.topped) {      // over-swung: the ball is topped and dribbles about 10 yards along the ground
    const fr = FR[cellAt(h, b.x, b.y)] || FR['.'], wf = WEATHER[h.weather].fr, f0 = fr[0] * wf, f1 = fr[1] * wf, Dd = 10 / YPU;
    let lo = 0.1, hi = 6; for (let i = 0; i < 30; i++) { const s = (lo + hi) / 2, d = s / f1 - f0 / (f1 * f1) * Math.log(1 + f1 * s / f0); if (d < Dd) lo = s; else hi = s; }
    const s = (lo + hi) / 2; v = { vx: Math.cos(ang) * s, vy: Math.sin(ang) * s, vz: 0 }; air = false; b.lofted = false;
  }
  b.vx = v.vx; b.vy = v.vy; b.vz = v.vz; b.bl = air ? MOD.ball || BALLS.standard : BALLS.standard; b.skips = 0; b.tUsed = [];      // putts and topped shots always use the standard ball
  b.keep = (C.keep || 0.5) * (air ? MOD.roll : 1) * b.bl.keep; b.gk = C.gk || 1; b.hop = Math.max((C.hop || 0) * b.bl.hopm, b.bl.hop);
  b.curve = (b.bl.curve ? (Math.random() < 0.5 ? -1 : 1) * rnd(0.15, 0.3) : 0) + (air ? shapeRate(shapeOf(p, clubIdx), v.vz) : 0);
  if (air) { b.state = 'air'; b.z = 0.01; } else { b.state = 'roll'; b.z = 0; }
  // don't get bonked by things we're already standing on
  for (const s of h.sweepers) if (sweepClosest(s, b).d < 0.5 + s.rad + BR) b.grace.push(s);
  for (const bd of h.birds) if (Math.hypot(bd.x - b.x, bd.y - b.y) < 1.1) b.grace.push(bd);
  for (const w of h.walkers) if (Math.hypot(w.x - b.x, w.y - b.y) < 1.1) b.grace.push(w);
  for (const p of h.portals) if (Math.hypot(p.x - b.x, p.y - b.y) < 0.9) b.grace.push(p);
  for (const g of h.geysers) if (Math.hypot(g.x - b.x, g.y - b.y) < 1.0) b.grace.push(g);
  for (const m of h.moles) if (Math.hypot(m.x - b.x, m.y - b.y) < 0.9) b.grace.push(m);
  for (const p of h.pads) if (Math.hypot(p.x - b.x, p.y - b.y) < 0.9) b.grace.push(p);
  return { errDeg, maxErr, power: pw };
}
