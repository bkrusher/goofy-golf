'use strict';
// =====================================================================================
//  In-game 3D actors: golfers, balls, obstacles. Built once per hole, updated every frame
//  from the game state (the physics stays in world.js).
// =====================================================================================
const yawOf = (fx, fy) => Math.atan2(fx, -fy);                 // game facing -> three rotation.y
function grp(x, y, z) { const g = new T3.Group(); g.position.set(x, z, -y); return g; }
function M(geo, hex, o = {}) { return mk(geo, hex, o); }
function blobShadow(r = 0.3, a = 0.32) {
  const m = new T3.Mesh(new T3.CircleGeometry(r, 20), new T3.MeshBasicMaterial({ color: 0x1a1830, transparent: true, opacity: a, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6 }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 3; return m;
}
function swirlMat(a, b, dark) {
  return new T3.ShaderMaterial({
    uniforms: { uT: SHADER_TIME, uA: { value: C3(a) }, uB: { value: C3(b) }, uK: { value: dark ? 1 : 0 } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uT; uniform vec3 uA; uniform vec3 uB; uniform float uK; varying vec2 vU;
      void main(){ vec2 p = vU * 2.0 - 1.0; float r = length(p); if (r > 1.0) discard;
        float a = atan(p.y, p.x); float s = sin(a * 3.0 + r * 9.0 - uT * 5.0) * 0.5 + 0.5;
        vec3 c = mix(uA, uB, s * (1.0 - r * 0.4));
        if (uK > 0.5) c = mix(vec3(0.02, 0.0, 0.05), c, smoothstep(0.15, 0.85, r));
        else c = mix(c, vec3(1.0), smoothstep(0.25, 0.0, r) * 0.7);
        float edge = smoothstep(1.0, 0.85, r);
        gl_FragColor = vec4(c, edge);
        #include <colorspace_fragment>
      }`, transparent: true, depthWrite: false,
  });
}

// ---------- obstacle builders ----------
function spikeBall(hex) {
  const g = new T3.Group(); g.add(M(GEO.sph(0.24, 14, 10), hex));
  for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [0.7, 0.7, 0], [-0.7, 0.7, 0], [0, 0.7, 0.7], [0, 0.7, -0.7]]) {
    const c = M(GEO.cone(0.07, 0.2, 6), '#e8ecf4', { ow: 0.014 }); const v = new T3.Vector3(...d).normalize();
    c.position.copy(v).multiplyScalar(0.3); c.quaternion.setFromUnitVectors(new T3.Vector3(0, 1, 0), v); g.add(c);
  }
  return g;
}
function buildSweeper(s) {
  const g = new T3.Group(), spin = new T3.Group(); g.add(spin); g.userData.spin = spin;
  if (s.kind === 'spinner') {
    g.add(M(GEO.cyl(0.16, 0.22, 0.5, 12), '#5a6080').translateY(0.25));
    const bar = M(GEO.cyl(0.08, 0.08, s.L * 2, 12), '#ff5c7a'); bar.rotation.z = Math.PI / 2; bar.position.y = 0.42; spin.add(bar);
    for (let i = -3; i <= 3; i++) { const b = M(GEO.cyl(0.09, 0.09, 0.12, 12), '#ffffff', { ow: 0.012 }); b.rotation.z = Math.PI / 2; b.position.set(i * s.L / 3.5, 0.42, 0); spin.add(b); }
    for (const sx of [-1, 1]) { const sb = spikeBall('#8a90b4'); sb.position.set(sx * s.L, 0.42, 0); spin.add(sb); }
    spin.add(M(GEO.sph(0.17, 12, 10), '#ffd45a').translateY(0.46));
  } else if (s.kind === 'pinwheel') {
    g.add(M(GEO.cyl(0.14, 0.2, 0.45, 12), '#7a5ab0').translateY(0.22));
    const cols = ['#ff6aa8', '#ffd45a', '#6ad8c8', '#8a8cff'];
    for (let k = 0; k < 4; k++) {
      const arm = new T3.Group(); arm.rotation.y = k * Math.PI / 2; spin.add(arm);
      const b = M(GEO.box(s.L, 0.12, 0.14), '#ffffff', { ow: 0.016 }); b.position.set(s.L / 2, 0.4, 0); arm.add(b);
      const blade = M(GEO.box(0.5, 0.36, 0.08), cols[k]); blade.position.set(s.L - 0.22, 0.48, 0); blade.rotation.x = 0.3; arm.add(blade);
    }
    spin.add(M(GEO.sph(0.2, 14, 10), '#ff6aa8').translateY(0.48));
  } else {      // hammer: arm from the pivot out to L
    g.add(M(GEO.cyl(0.18, 0.24, 0.6, 12), '#6a5048').translateY(0.3));
    const arm = M(GEO.box(s.L, 0.12, 0.12), '#c9935a'); arm.position.set(s.L / 2, 0.55, 0); spin.add(arm);
    const head = M(GEO.cyl(0.3, 0.3, 0.72, 16), '#e8463e'); head.rotation.x = Math.PI / 2; head.position.set(s.L - 0.05, 0.55, 0); spin.add(head);
    for (const z of [-0.28, 0.28]) { const band = M(GEO.cyl(0.31, 0.31, 0.08, 16), '#ffffff', { ow: 0.012 }); band.rotation.x = Math.PI / 2; band.position.set(s.L - 0.05, 0.55, z); spin.add(band); }
    spin.add(M(GEO.sph(0.16, 12, 10), '#ffd45a').translateY(0.6));
  }
  return g;
}
function buildFan(o) {
  const g = new T3.Group();
  for (const s of [-1, 1]) { const l = M(GEO.cyl(0.04, 0.05, 0.55, 6), '#5a6080', { ow: 0.014 }); l.position.set(s * 0.22, 0.27, 0); l.rotation.z = s * 0.25; g.add(l); }
  const head = new T3.Group(); head.position.y = 0.62; g.add(head);
  const ring = M(GEO.tor(0.42, 0.06, 8, 24), '#6aa8ff'); head.add(ring);
  const back = M(GEO.cyl(0.4, 0.4, 0.06, 20), '#d8e2f4'); back.rotation.x = Math.PI / 2; back.position.z = -0.12; head.add(back);
  const blades = new T3.Group(); head.add(blades); g.userData.spin = blades;
  for (let i = 0; i < 4; i++) { const b = M(GEO.box(0.12, 0.36, 0.03), '#ffffff', { ow: 0.012 }); b.position.y = 0.18; const a = new T3.Group(); a.rotation.z = i * Math.PI / 2; a.add(b); blades.add(a); }
  blades.add(M(GEO.sph(0.08, 10, 8), '#ffd45a', { ow: 0.012 }));
  for (let i = 0; i < 5; i++) { const w = M(GEO.cyl(0.012, 0.012, 0.84, 4), '#8a90b4', { outline: false }); w.rotation.z = Math.PI / 2; w.position.set(0, -0.32 + i * 0.16, 0.06); head.add(w); }
  return g;
}
function buildPortal(q) {
  const g = new T3.Group(), cols = q.col ? ['#6af0e0', '#2a8aa0'] : ['#c070ff', '#5a2ab0'];
  const disc = new T3.Mesh(new T3.CircleGeometry(0.48, 32), swirlMat(cols[0], cols[1])); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.03; disc.renderOrder = 2; g.add(disc);
  const arch = new T3.Group(); arch.position.set(0, 0, -0.42); g.add(arch);
  for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8, st = M(GEO.box(0.26, 0.24, 0.22), i % 2 ? '#a8a6bc' : '#bcbad0', { ow: 0.016 }); st.position.set(Math.cos(a) * 0.62, 0.15 + Math.sin(a) * 0.72, 0); st.rotation.z = a - Math.PI / 2; arch.add(st); }
  const veil = new T3.Mesh(new T3.CircleGeometry(0.5, 32), swirlMat(cols[0], cols[1])); veil.scale.set(1, 1.3, 1); veil.position.set(0, 0.5, 0.02); arch.add(veil);
  const gem = M(GEO.ico(0.09, 0), '#ffe27a', { ow: 0.012 }); gem.position.set(0, 0.95, 0.12); arch.add(gem);
  return g;
}
function buildVortex(v) {
  const g = new T3.Group();
  const d = new T3.Mesh(new T3.CircleGeometry(0.75, 36), swirlMat('#a070ff', '#2a1050', true)); d.rotation.x = -Math.PI / 2; d.position.y = 0.03; d.renderOrder = 2; g.add(d);
  const ring = new T3.Mesh(new T3.RingGeometry(v.r - 0.06, v.r, 48), new T3.MeshBasicMaterial({ color: C3('#b890ff'), transparent: true, opacity: 0.35, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.025; g.add(ring); g.userData.spin = d;
  return g;
}
function buildGeyser(gz) {
  const g = new T3.Group(), lava = gz.skin === 'lava';
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r = M(GEO.ico(0.16, 0), lava ? '#5a4048' : '#a8a6bc', { ow: 0.014 }); r.position.set(Math.cos(a) * 0.42, 0.06, Math.sin(a) * 0.42); g.add(r); }
  const hole = new T3.Mesh(new T3.CircleGeometry(0.32, 20), new T3.MeshBasicMaterial({ color: C3(lava ? '#3a1008' : '#203a5a') })); hole.rotation.x = -Math.PI / 2; hole.position.y = 0.02; g.add(hole);
  const colm = new T3.Mesh(new T3.CylinderGeometry(0.26, 0.34, 1, 16, 1, true), fallMat(lava ? '#ff7a26' : '#7fd0ff', lava ? '#ffe07a' : '#ffffff', lava));
  colm.position.y = 0.5; g.add(colm); g.userData.col = colm;
  const cap = M(GEO.ico(0.36, 1), lava ? '#ffb04a' : '#e8f6ff', { outline: false }); g.add(cap); g.userData.cap = cap;
  return g;
}
function buildMole() {
  const g = new T3.Group();
  const mound = M(new T3.SphereGeometry(0.42, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#9a6a44'); mound.scale.y = 0.45; g.add(mound);
  const hole = new T3.Mesh(new T3.CircleGeometry(0.22, 16), new T3.MeshBasicMaterial({ color: C3('#2a1a12') })); hole.rotation.x = -Math.PI / 2; hole.position.y = 0.19; g.add(hole);
  const mole = new T3.Group(); g.add(mole); g.userData.mole = mole;
  const b = M(GEO.cap(0.2, 0.22, 6, 12), '#7a5a4a'); b.position.y = 0.2; mole.add(b);
  const belly = M(GEO.sph(0.15, 12, 8), '#c9a07c', { outline: false }); belly.position.set(0, 0.16, 0.1); belly.scale.z = 0.6; mole.add(belly);
  const nose = M(GEO.sph(0.07, 10, 8), '#ff8aa8', { ow: 0.012 }); nose.position.set(0, 0.36, 0.19); mole.add(nose);
  for (const s of [-1, 1]) { const e = new T3.Mesh(GEO.sph(0.035, 8, 6), std('#2b2d42')); e.position.set(s * 0.08, 0.44, 0.15); mole.add(e); const pw = M(GEO.sph(0.07, 8, 6), '#ffc4b0', { ow: 0.012 }); pw.position.set(s * 0.16, 0.22, 0.14); mole.add(pw); }
  const hat = M(GEO.cyl(0.13, 0.18, 0.1, 12), '#ffd45a', { ow: 0.014 }); hat.position.y = 0.55; mole.add(hat);
  return g;
}
function buildGate(gt) {
  const g = new T3.Group(), wx = gt.hw * 2, wy = gt.hh * 2, along = gt.ax === 'x';
  const tl = along ? gt.travel * 2 + wx : wx + 0.1, td = along ? wy + 0.1 : gt.travel * 2 + wy;
  const track = new T3.Mesh(GEO.box(tl, 0.02, td), new T3.MeshLambertMaterial({ color: C3('#4a4e6a') })); track.position.y = 0.01; track.receiveShadow = true; g.add(track);
  const door = new T3.Group(); g.add(door); g.userData.door = door;
  const n = Math.max(2, Math.round(Math.max(wx, wy) / 0.3));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n - 0.5, seg = M(GEO.box(gt.orient === 'h' ? wx / n : wx, 0.5, gt.orient === 'h' ? wy : wy / n), i % 2 ? '#ffd45a' : '#2b2d42', { ow: 0.016 });
    seg.position.set(gt.orient === 'h' ? t * wx : 0, 0.27, gt.orient === 'h' ? 0 : -t * wy); door.add(seg);
  }
  return g;
}
function arrowTex() {
  if (MAT.arrowTex) return MAT.arrowTex;
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#ffb83c'; g.fillRect(0, 0, 64, 128);
  g.strokeStyle = '#ffffff'; g.lineWidth = 12; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const y of [40, 104]) { g.beginPath(); g.moveTo(10, y); g.lineTo(32, y - 26); g.lineTo(54, y); g.stroke(); }
  const t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; t.colorSpace = T3.SRGBColorSpace; return MAT.arrowTex = t;
}
function buildPad(p) {
  const g = new T3.Group();
  const rim = M(GEO.cyl(0.6, 0.62, 0.06, 28), '#ffe27a'); rim.position.y = 0.03; g.add(rim);
  const tex = arrowTex().clone(); tex.needsUpdate = true; tex.repeat.set(1, 1);
  const top = new T3.Mesh(new T3.PlaneGeometry(0.62, 0.86), new T3.MeshBasicMaterial({ map: tex })); top.rotation.x = -Math.PI / 2; top.position.y = 0.065;
  const holder = new T3.Group(); holder.rotation.y = yawOf(p.dir[0], p.dir[1]) + Math.PI; holder.add(top); g.add(holder); g.userData.tex = tex;
  return g;
}
function buildWalker(skin) {
  const g = new T3.Group(), body = new T3.Group(); g.add(body); g.userData.body = body; g.userData.legs = [];
  if (skin === 'crab') {
    const b = M(GEO.sph(0.34, 16, 10), '#ff5a4a'); b.scale.set(1.2, 0.6, 0.85); b.position.y = 0.3; body.add(b);
    for (const s of [-1, 1]) {
      const st = M(GEO.cyl(0.025, 0.025, 0.16, 6), '#ff5a4a', { ow: 0.01 }); st.position.set(s * 0.12, 0.5, 0.15); body.add(st);
      const e = M(GEO.sph(0.07, 10, 8), '#ffffff', { ow: 0.012 }); e.position.set(s * 0.12, 0.6, 0.16); body.add(e);
      const pu = new T3.Mesh(GEO.sph(0.035, 8, 6), std('#2b2d42')); pu.position.set(s * 0.12, 0.6, 0.22); body.add(pu);
      const cl = M(GEO.sph(0.15, 12, 8), '#ff6a5a'); cl.scale.set(1, 0.7, 0.8); cl.position.set(s * 0.52, 0.38, 0.2); body.add(cl);
      for (let k = 0; k < 3; k++) { const l = M(GEO.cyl(0.03, 0.02, 0.3, 5), '#e8463e', { ow: 0.01 }); l.position.set(s * 0.36, 0.17, -0.12 + k * 0.12); l.rotation.z = s * 0.9; body.add(l); g.userData.legs.push(l); }
    }
  } else {   // penguin
    const b = M(GEO.sph(0.3, 16, 12), '#2f3350'); b.scale.set(1, 1.25, 0.95); b.position.y = 0.42; body.add(b);
    const belly = M(GEO.sph(0.24, 14, 10), '#ffffff', { outline: false }); belly.scale.set(0.95, 1.2, 0.7); belly.position.set(0, 0.4, 0.1); body.add(belly);
    const beak = M(GEO.cone(0.06, 0.14, 8), '#ffa43a', { ow: 0.012 }); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.6, 0.3); body.add(beak);
    for (const s of [-1, 1]) {
      const e = new T3.Mesh(GEO.sph(0.04, 8, 6), std('#ffffff')); e.position.set(s * 0.1, 0.68, 0.24); body.add(e);
      const pu = new T3.Mesh(GEO.sph(0.022, 6, 5), std('#2b2d42')); pu.position.set(s * 0.1, 0.68, 0.27); body.add(pu);
      const w = M(GEO.sph(0.14, 10, 8), '#2f3350'); w.scale.set(0.35, 1, 0.7); w.position.set(s * 0.3, 0.4, 0); w.rotation.z = s * 0.3; body.add(w); g.userData.legs.push(w);
      const f = M(GEO.sph(0.09, 10, 6), '#ffa43a', { ow: 0.012 }); f.scale.set(1, 0.35, 1.4); f.position.set(s * 0.12, 0.03, 0.08); g.add(f);
    }
  }
  return g;
}
function buildBird(color) {
  const g = new T3.Group(), body = new T3.Group(); g.add(body); const wings = [];
  if (color === 'ufo') {
    const d = M(GEO.sph(0.5, 22, 10), '#a8b4d8', { rough: 0.25 }); d.scale.set(1, 0.28, 1); body.add(d);
    const dome = M(new T3.SphereGeometry(0.26, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#8af0e6', { rough: 0.15 }); dome.position.y = 0.08; body.add(dome);
    const alien = M(GEO.sph(0.1, 10, 8), '#7ae07a', { ow: 0.012 }); alien.position.y = 0.16; body.add(alien);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, l = new T3.Mesh(GEO.sph(0.05, 8, 6), new T3.MeshBasicMaterial({ color: C3(i % 2 ? '#ffe27a' : '#ff6aa8') })); l.position.set(Math.cos(a) * 0.42, -0.02, Math.sin(a) * 0.42); body.add(l); }
  } else {
    const bat = color === 'bat', c = bat ? '#5a4a86' : color === 'red' ? '#ff5a5a' : '#5ab0ff', belly = bat ? '#8a7ab8' : '#fff4e0';
    const b = M(GEO.sph(0.26, 16, 12), c); body.add(b);
    const bl = M(GEO.sph(0.18, 12, 10), belly, { outline: false }); bl.position.set(0, -0.06, 0.12); body.add(bl);
    if (!bat) { const bk = M(GEO.cone(0.07, 0.16, 8), '#ffb03a', { ow: 0.012 }); bk.rotation.x = Math.PI / 2; bk.position.set(0, 0.0, 0.3); body.add(bk); }
    else for (const s of [-1, 1]) { const ear = M(GEO.cone(0.07, 0.16, 6), c, { ow: 0.012 }); ear.position.set(s * 0.12, 0.27, 0); body.add(ear); }
    for (const s of [-1, 1]) {
      const e = new T3.Mesh(GEO.sph(0.05, 8, 6), std('#ffffff')); e.position.set(s * 0.1, 0.08, 0.22); body.add(e);
      const pu = new T3.Mesh(GEO.sph(0.028, 6, 5), std('#2b2d42')); pu.position.set(s * 0.1, 0.08, 0.26); body.add(pu);
      const wp = new T3.Group(); wp.position.set(s * 0.2, 0.04, 0); body.add(wp);
      const w = M(GEO.sph(0.24, 12, 8), bat ? '#3f3466' : c); w.scale.set(1, 0.18, 0.6); w.position.x = s * 0.22; wp.add(w); wp.userData.s = s; wings.push(wp);
    }
    const tail = M(GEO.cone(0.1, 0.2, 6), c, { ow: 0.012 }); tail.rotation.x = -Math.PI / 2 - 0.3; tail.position.set(0, 0.04, -0.3); body.add(tail);
  }
  g.userData.wings = wings; g.userData.body = body;
  const sh = blobShadow(0.28, 0.25); g.add(sh); g.userData.shadow = sh;
  return g;
}
function buildBumper(b) {
  const g = new T3.Group(), cap = new T3.Group(); g.add(cap); g.userData.cap = cap;
  g.add(M(GEO.cyl(0.26, 0.32, 0.55, 14), '#fff4e0').translateY(0.27));
  const c = M(new T3.SphereGeometry(0.72, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), '#ff5c96'); c.scale.y = 0.62; c.position.y = 0.48; cap.add(c);
  const rim = M(GEO.tor(0.68, 0.06, 8, 28), '#ff86b2', { ow: 0.014 }); rim.rotation.x = Math.PI / 2; rim.position.y = 0.48; cap.add(rim);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3, s = M(GEO.sph(0.1, 10, 6), '#ffffff', { outline: false }); s.scale.y = 0.4; s.position.set(Math.cos(a) * 0.42, 0.78, Math.sin(a) * 0.42); s.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); cap.add(s); }
  return g;
}

function buildHedgeTree(m, k, wd) {      // one tall lone obstacle, themed to the world (wd = world number, v = variant 0..2)
  const g = new T3.Group(), H = m.hgt, v = m.kind || 0;
  const P = (geo, col, y, o) => { const x = M(geo, col, o || { ow: 0.02 }); x.position.y = y; g.add(x); return x; };
  const pine = (cols, snow) => { P(GEO.cyl(0.14, 0.18, 1.2, 8), '#8a5a2b', 0.6); for (let i = 0; i < 4; i++) { const r = 0.95 - i * 0.17; P(GEO.cone(r, (H - 1.2) / 3.2, 10), cols[i % cols.length], 0.9 + i * (H - 1.7) / 4 + (H - 1.2) / 6.4); if (snow) P(GEO.cone(r * 0.55, (H - 1.2) / 6, 10), '#ffffff', 0.9 + i * (H - 1.7) / 4 + (H - 1.2) / 4.2); } };
  const spire = (c1, c2) => { P(GEO.cone(0.85, H, 7), c1, H / 2); const s = P(GEO.cone(0.5, H * 0.7, 6), c2, H * 0.35); s.position.x = 0.45; };
  const stack = (cols, r, n) => { for (let i = 0; i < n; i++) P(GEO.sph(r * (1 - i * 0.08), 12, 8), cols[i % cols.length], 0.6 + i * (H - 1.2) / n * 0.95); };
  switch (wd) {
    case 0:   // sunny shores: palm trees and a sea stack
      if (v === 1) { spire('#c9a878', '#e6cfa0'); break; }
      P(GEO.cyl(0.14, 0.24, H - 0.6, 8), '#b98a52', (H - 0.6) / 2); for (let i = 0; i < 6; i++) { const f = M(GEO.cone(0.28, 1.7, 5), i % 2 ? '#2fbf5a' : '#1f9d55', { ow: 0.015 }), a = i / 6 * Math.PI * 2; f.rotation.set(Math.cos(a) * 1.25, 0, -Math.sin(a) * 1.25); f.position.set(Math.sin(a) * 0.7, H - 0.5, Math.cos(a) * 0.7); g.add(f); } P(GEO.sph(0.3, 8, 6), '#7a4a1e', H - 0.7); break;
    case 1:   // frosty fjord: snowy pines and ice spires
      if (v === 1) { P(GEO.cone(0.8, H, 6), '#9fe4ff', H / 2); P(GEO.cone(0.45, H * 0.75, 5), '#d8f6ff', H * 0.38).position.x = -0.5; break; }
      pine(['#2a7d6a', '#34967e'], true); break;
    case 2:   // spooky hollow: dead trees and obelisks
      if (v === 1) { P(GEO.box(1.1, H * 0.9, 1.1), '#8d8aa0', H * 0.45); P(GEO.cone(0.8, 0.9, 4), '#8d8aa0', H * 0.9 + 0.4).rotation.y = Math.PI / 4; P(GEO.box(1.3, 0.3, 1.3), '#6d6a80', 0.15); break; }
      P(GEO.cyl(0.14, 0.3, H, 7), '#4a3a4f', H / 2); for (let i = 0; i < 4; i++) { const b = M(GEO.cyl(0.05, 0.1, 1.6, 5), '#4a3a4f', { ow: 0.012 }), a = i * 1.7; b.position.set(Math.cos(a) * 0.55, H * (0.55 + i * 0.1), Math.sin(a) * 0.55); b.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); g.add(b); } break;
    case 3:   // sugar rush: lollipops, candy canes, gumdrop towers
      if (v === 1) { for (let i = 0; i < 6; i++) P(GEO.cyl(0.32, 0.32, H / 6, 10), i % 2 ? '#ffffff' : '#ff4f7a', H / 12 + i * H / 6, { ow: 0.015 }); P(GEO.sph(0.45, 10, 8), '#ff4f7a', H + 0.1); break; }
      if (v === 2) { stack(['#ff8ac0', '#8ae0ff', '#ffe36a', '#9af08a'], 0.95, 5); break; }
      P(GEO.cyl(0.08, 0.08, H - 1, 6), '#ffffff', (H - 1) / 2); P(GEO.sph(0.95, 14, 10), '#ff6fb0', H - 0.5); P(GEO.tor(0.55, 0.12, 8, 20), '#ffe36a', H - 0.5).rotation.x = Math.PI / 2; break;
    case 4:   // magma mayhem: obsidian spires
      P(GEO.cone(0.9, H, 6), '#3a2a3a', H / 2); P(GEO.cone(0.55, H * 0.6, 5), '#52374a', H * 0.3).position.x = v === 1 ? -0.55 : 0.5; P(GEO.cyl(0.95, 1.05, 0.3, 8), '#ff7a2a', 0.15, { ow: 0.01 }); break;
    case 5:   // clockwork camp: smokestacks and gear towers
      if (v === 1) { P(GEO.cyl(0.3, 0.3, H, 8), '#9a8f78', H / 2); for (let i = 0; i < 3; i++) P(GEO.tor(0.8, 0.22, 6, 12), i % 2 ? '#d9a441' : '#b8742a', 1 + i * 1.7).rotation.x = Math.PI / 2; break; }
      P(GEO.cyl(0.55, 0.8, H, 10), '#a05a3a', H / 2); P(GEO.cyl(0.6, 0.6, 0.4, 10), '#d9d2c0', H - 0.9); P(GEO.cyl(0.62, 0.62, 0.3, 10), '#3a3a4a', H - 0.1); break;
    case 6:   // star scraps: crystals and antennas
      if (v === 1) { P(GEO.cyl(0.08, 0.1, H, 6), '#c0c8d8', H / 2); P(GEO.sph(0.5, 10, 8), '#ff5ca8', H); P(GEO.tor(0.55, 0.06, 6, 16), '#8ae0ff', H - 0.9).rotation.x = Math.PI / 2; break; }
      if (v === 2) { spire('#8a8fa8', '#aab0c8'); break; }
      P(GEO.cone(0.85, H * 0.6, 6), '#a15cff', H * 0.3); P(GEO.cone(0.85, H * 0.5, 6), '#c58cff', H * 0.6 + H * 0.25).rotation.x = Math.PI; break;
    case 7:   // dune derby: cacti and sandstone pillars
      if (v === 1) { P(GEO.cyl(0.55, 0.75, H, 8), '#d9a86a', H / 2); P(GEO.cyl(0.9, 0.7, 0.8, 8), '#c4905a', H - 0.2); break; }
      P(GEO.cyl(0.4, 0.45, H, 8), '#3fae5a', H / 2); for (const s of [-1, 1]) { P(GEO.cyl(0.2, 0.2, 1.0, 6), '#3fae5a', H * 0.5).position.x = s * 0.7; P(GEO.cyl(0.2, 0.22, 1.5, 6), '#3fae5a', H * 0.5 + 0.9).position.x = s * 0.9; } break;
    case 8:   // jungle jiggle: giant trees and totems
      if (v === 1) { const cs = ['#d9503a', '#ffd24a', '#3fae8a', '#9a5ac8']; for (let i = 0; i < 5; i++) P(GEO.box(0.9, H / 5, 0.9), cs[i % 4], H / 10 + i * H / 5, { ow: 0.015 }); break; }
      P(GEO.cyl(0.25, 0.4, H, 8), '#7a4a2a', H / 2); P(GEO.sph(1.1, 12, 8), '#1f9d4a', H - 0.5); P(GEO.sph(0.8, 12, 8), '#2fbf5a', H + 0.3).position.x = 0.3; break;
    case 9:   // cloud nine: stacked cloud puffs
      stack(['#ffffff', '#f6f0ff', '#ffe6f2'], 0.95, 5); break;
    default:   // classic: pines and rock spires
      if (v === 1) { spire('#9aa3b8', '#c4cbdc'); break; }
      pine(['#1f9d55', '#17b35e', '#26c46a'], false);
  }
  return g;
}
// ---------- per-hole actor set ----------
function buildActors(S, h) {
  const A = { golfers: {}, balls: {}, obs: [] }, D = S.dyn;
  const at = (x, y) => visH(h, x, y);
  h.sweepers.forEach(s => { const g = buildSweeper(s); g.position.set(s.x, at(s.x, s.y), -s.y); D.add(g); A.obs.push([g, 'sweep', s]); });
  h.fans.forEach(o => { const g = buildFan(o); const d = o.blows || { down: [0, -1], right: [1, 0], up: [0, 1], left: [-1, 0] }[o.facing]; g.position.set(o.x, at(o.x, o.y), -o.y); g.rotation.y = yawOf(d[0], d[1]); D.add(g); A.obs.push([g, 'fan', o]); });
  h.portals.forEach(q => { const g = buildPortal(q); g.position.set(q.x, at(q.x, q.y), -q.y); D.add(g); A.obs.push([g, 'portal', q]); });
  h.vortices.forEach(v => { const g = buildVortex(v); g.position.set(v.x, at(v.x, v.y), -v.y); D.add(g); A.obs.push([g, 'vortex', v]); });
  h.geysers.forEach(q => { const g = buildGeyser(q); g.position.set(q.x, at(q.x, q.y), -q.y); D.add(g); A.obs.push([g, 'geyser', q]); });
  h.moles.forEach(m => { const g = buildMole(); g.position.set(m.x, at(m.x, m.y), -m.y); g.rotation.y = 0.0; D.add(g); A.obs.push([g, 'mole', m]); g.userData.hy = -0.5; });
  h.gates.forEach(q => { const g = buildGate(q); g.position.set(q.x0, at(q.x0, q.y0), -q.y0); D.add(g); A.obs.push([g, 'gate', q]); });
  h.pads.forEach(p => { const g = buildPad(p); g.position.set(p.x, at(p.x, p.y), -p.y); D.add(g); A.obs.push([g, 'pad', p]); });
  h.walkers.forEach(w => { const g = buildWalker(w.skin); D.add(g); A.obs.push([g, 'walker', w]); const sh = blobShadow(0.36, 0.28); D.add(sh); g.userData.shadow = sh; });
  h.birds.forEach(b => { const g = buildBird(b.color); D.add(g); A.obs.push([g, 'bird', b]); });
  h.bumpers.forEach(b => { const g = buildBumper(b); g.position.set(b.x, at(b.x, b.y), -b.y); D.add(g); A.obs.push([g, 'bumper', b]); });
  h.hedges.forEach((m, k) => { const g = buildHedgeTree(m, k, h.spec.world); g.position.set(m.x, at(m.x, m.y), -m.y); g.rotation.y = k * 1.7; D.add(g); });
  A.ballGeo = GEO.sph(0.2, 22, 16);
  A.ballMat = std('#ffffff', { roughness: 0.35, emissive: C3('#ffffff'), emissiveIntensity: 0.5 });
  // patterned balls: a small painted texture wraps the sphere, so the spin of the ball is visible in flight
  const ballTex = draw => { const c = document.createElement('canvas'); c.width = 64; c.height = 32; draw(c.getContext('2d')); const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.magFilter = T3.NearestFilter; return t; };
  const patMat = (tex, ei) => std('#3a3a3a', { roughness: 0.4, map: tex, emissive: C3('#ffffff'), emissiveMap: tex, emissiveIntensity: ei });
  const discoTex = ballTex(x => { const cs = ['#ff2bd6', '#00e5ff', '#ffe600', '#7cff3a']; for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { x.fillStyle = cs[(i + j * 2) % 4]; x.fillRect(i * 8, j * 8, 8, 8); } x.fillStyle = '#ffffff'; for (const [a, b] of [[12, 6], [36, 14], [52, 22], [4, 22], [28, 26], [58, 4]]) x.fillRect(a, b, 3, 3); });
  const dizzyTex = ballTex(x => { x.fillStyle = '#ff1f8e'; x.fillRect(0, 0, 64, 32); const cs = ['#ffee00', '#00d8ff']; for (let i = -4; i < 12; i++) { x.fillStyle = cs[i & 1]; x.beginPath(); x.moveTo(i * 8, 0); x.lineTo(i * 8 + 4, 0); x.lineTo(i * 8 + 4 + 32, 32); x.lineTo(i * 8 + 32, 32); x.fill(); } });
  const leadTex = ballTex(x => { x.fillStyle = '#1b2cff'; x.fillRect(0, 0, 64, 32); x.fillStyle = '#00e0ff'; x.fillRect(0, 12, 64, 8); x.fillStyle = '#ffffff'; for (let i = 0; i < 8; i++) x.fillRect(i * 8 + 2, 14, 4, 4); });
  A.ballMats = { standard: A.ballMat, disco: patMat(discoTex, 0.95), dizzy: patMat(dizzyTex, 0.95), lead: patMat(leadTex, 0.9) };
  A.ghostMat = new T3.MeshBasicMaterial({ color: C3('#ffffff'), transparent: true, opacity: 0.14, depthTest: false, depthWrite: false });
  A.ghostOl = new T3.MeshBasicMaterial({ color: C3('#2b2d42'), transparent: true, opacity: 0.45, depthTest: false, depthWrite: false, side: T3.BackSide });
  S.actors = A; S.actorsHole = h;
  return A;
}
function golferFor(S, p) {
  const A = S.actors; let g = A.golfers[p.id];
  if (!g || g.ch.id !== p.ch) {
    if (g) S.dyn.remove(g.ch.root);
    const ch = new Char3D(p.ch); S.dyn.add(ch.root);
    ch.root.traverse(o => { if (o.isMesh && o.material.type === 'MeshStandardMaterial') o.castShadow = true; });
    g = A.golfers[p.id] = { ch, x: p.g.x, y: p.g.y, yaw: 0, init: false, anim: 'idle', at: 0 };
  }
  return g;
}
function ballFor(S, p) {
  const A = S.actors; let b = A.balls[p.id];
  if (!b) {
    const grp = new T3.Group(), m = new T3.Mesh(A.ballGeo, A.ballMat); m.castShadow = true; withOutline(m, 0.024); grp.add(m);
    const gh = new T3.Mesh(A.ballGeo, A.ghostMat); gh.renderOrder = 20; grp.add(gh);
    const go = new T3.Mesh(A.ballGeo, A.ghostOl); go.scale.setScalar(1.18); go.renderOrder = 19; grp.add(go);
    const sh = blobShadow(0.2, 0.38); S.dyn.add(sh);
    const ring = new T3.Mesh(new T3.RingGeometry(0.3, 0.38, 28), new T3.MeshBasicMaterial({ color: C3(p.col), transparent: true, opacity: 0.9, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.renderOrder = 4; S.dyn.add(ring);
    S.dyn.add(grp); b = A.balls[p.id] = { grp, m, sh, ring };
  }
  return b;
}
const CLUB_IDS = ['driver', 'iron', 'wedge', 'putter'];
const CHAR_TILT = 0.42;     // golfers lean back into the screen so the 50-degree camera sees their faces (like the old sprites)
function update3DActors(S, h, dt) {
  if (S.actorsHole !== h || !S.actors) buildActors(S, h);
  const A = S.actors, t = R3.t;
  // ----- trap discs: a trap only shows once something has touched it
  if (h.traps && h.traps.length) {
    const TM = A.trapMesh || (A.trapMesh = new Map());
    for (const tr of h.traps) if (tr.found && !TM.has(tr)) {
      const col = C3(TRAPS[tr.type].col), grp = new T3.Group();
      const disc = new T3.Mesh(new T3.CircleGeometry(tr.r, 32), new T3.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      const rim = new T3.Mesh(new T3.RingGeometry(tr.r * 0.88, tr.r, 32), new T3.MeshBasicMaterial({ color: C3('#2b2d42'), transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
      disc.rotation.x = rim.rotation.x = -Math.PI / 2; grp.add(disc, rim); grp.position.set(tr.x, visH(h, tr.x, tr.y) + 0.05, -tr.y); S.dyn.add(grp); TM.set(tr, grp);
    }
  }
  // ----- obstacles
  for (const [g, kind, o] of A.obs) {
    switch (kind) {
      case 'sweep': g.userData.spin.rotation.y = o.ang * Math.PI / 180; break;
      case 'fan': g.userData.spin.rotation.z += dt * 18; break;
      case 'vortex': g.userData.spin.rotation.z = -o.rot * 2; break;
      case 'geyser': {
        const st = geyserState(o, h.t), c = g.userData.col, cap = g.userData.cap;
        const tgt = st === 2 ? 2.6 : st === 1 ? 0.25 + 0.1 * Math.sin(t * 30) : 0.02;
        g.userData.hh = (g.userData.hh || 0.02) + (tgt - (g.userData.hh || 0.02)) * Math.min(1, dt * (st === 2 ? 12 : 6));
        const hh = g.userData.hh; c.scale.set(1, hh, 1); c.position.y = hh / 2; c.visible = hh > 0.05;
        cap.position.y = hh + 0.05; cap.scale.setScalar(0.4 + Math.min(1, hh) * 0.7 + 0.08 * Math.sin(t * 20)); cap.visible = hh > 0.12;
        g.position.x = o.x + (st === 1 ? Math.sin(t * 50) * 0.03 : 0);
        break; }
      case 'mole': {
        const tgt = [-0.55, -0.1, 0.12, -0.25][o.st] ?? -0.55;
        g.userData.hy += (tgt - g.userData.hy) * Math.min(1, dt * 14);
        const m = g.userData.mole; m.position.y = g.userData.hy; m.visible = g.userData.hy > -0.5; m.rotation.z = o.st === 2 ? Math.sin(t * 5 + o.x) * 0.15 : 0;
        break; }
      case 'gate': g.position.set(o.x, visH(h, o.x0, o.y0), -o.y); g.children[0].position.set(o.x0 - o.x, 0.01, -(o.y0 - o.y)); break;
      case 'pad': g.userData.tex.offset.y = -(t * 1.6) % 1; break;
      case 'walker': {
        const z = visH(h, o.x, o.y), b = g.userData.body;
        g.position.set(o.x, z, -o.y); g.rotation.y = yawOf(o.hx, o.hy) + (o.skin === 'crab' ? Math.PI / 2 : 0);
        b.position.y = Math.abs(Math.sin(o.anim * 1.6)) * 0.05; b.rotation.z = o.skin === 'penguin' ? Math.sin(o.anim * 1.6) * 0.18 : 0;
        g.userData.legs.forEach((l, i) => { l.rotation.x = Math.sin(o.anim * 2 + i) * 0.5; });
        g.userData.shadow.position.set(o.x, z + 0.01, -o.y);
        break; }
      case 'bird': {
        const gz = visH(h, o.x, o.y), z = gz + o.z;
        g.position.set(o.x, z, -o.y); g.rotation.y = yawOf(o.hx, o.hy);
        for (const w of g.userData.wings) w.rotation.z = w.userData.s * Math.sin(o.flap * 1.2) * 0.9;
        g.userData.body.position.y = Math.sin(o.flap * 0.6) * 0.04; if (o.color === 'ufo') g.userData.body.rotation.y += dt * 2;
        g.userData.shadow.position.set(0, gz - z + 0.012, 0); g.userData.shadow.scale.setScalar(1 - Math.min(0.5, o.z * 0.2));
        break; }
      case 'bumper': { const k = Math.max(0, o.pulse); g.userData.cap.scale.set(1 + 0.18 * k, 1 - 0.22 * k, 1 + 0.18 * k); break; }
    }
  }
  // ----- golfers & balls
  const cp = cur();
  for (const p of G.players) {
    const gg = golferFor(S, p), ch = gg.ch, g = p.g, b = p.ball;
    let anim = 'idle', at = G.t + p.id * 0.7, o = {}, tx = g.x, ty = g.y, tyaw = yawOf(g.flip ? -0.45 : 0.45, -1);
    const isCur = cp === p, aiming = isCur && (G.state === 'aim' || G.state === 'dial') && !g.walk && b.state === 'rest';
    const club = CLUB_IDS[g.swing ? g.swing.club : p.club];
    const stance = (dir, bx = b.x, by = b.y) => { const fx = Math.sin(dir), fy = -Math.cos(dir), d = club === 'putter' ? 0.62 : 0.78; return [bx - fx * d - Math.cos(dir) * 0.08, by - fy * d - Math.sin(dir) * 0.08, yawOf(fx, fy)]; };
    if (g.swing) { anim = 'swing'; at = g.swing.t; o = { imp: g.swing.tImp, putt: club === 'putter' }; const st = stance(g.swing.dir, g.swing.bx, g.swing.by); if (!g.swing.launched || at < g.swing.tImp + 0.6) { [tx, ty, tyaw] = st; } }
    else if (g.emote) { anim = g.emote.anim; at = g.emote.t; }
    else if (g.walk) { anim = 'walk'; const w = g.walk; const dx = w.tx - w.fx, dy = w.ty - w.fy; if (Math.hypot(dx, dy) > 0.05) tyaw = yawOf(dx, dy); }
    else if (aiming) {
      anim = 'address'; o = { putt: club === 'putter' };
      const ai = aimInfo(); const dir = ai && ai.power > 0.02 ? ai.dir : Math.atan2(h.hole[1] - b.y, h.hole[0] - b.x);
      [tx, ty, tyaw] = stance(dir);
    }
    if (!gg.init) { gg.x = tx; gg.y = ty; gg.yaw = tyaw; gg.init = true; }
    const k = 1 - Math.exp(-dt * (anim === 'swing' ? 30 : anim === 'walk' ? 40 : 9));
    gg.x += (tx - gg.x) * k; gg.y += (ty - gg.y) * k;
    let dy = ((tyaw - gg.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; gg.yaw += dy * (1 - Math.exp(-dt * 10));
    ch.root.position.set(gg.x, visH(h, gg.x, gg.y), -gg.y); ch.yawG.rotation.y = gg.yaw; ch.root.rotation.x = -CHAR_TILT;
    ch.setClub(club);
    animChar(ch, anim, at, dt, Object.assign(o, { blendIn: anim === 'swing' && at < 0.05 }));
    // ball
    const bb = ballFor(S, p);
    // everyone tees off from the same spot: a waiting player's ball that sits exactly under the active ball stays hidden
    const cb = cp.ball, stacked = !isCur && cb && cb.state === 'rest' && b.state === 'rest' && Math.hypot(cb.x - b.x, cb.y - b.y) < 0.06;
    const show = b.state !== 'holed' && !stacked;
    bb.m.material = A.ballMats[p.bt] || A.ballMat; bb.grp.visible = show; bb.sh.visible = show && b.state !== 'sink';
    if (show) {
      let x = b.x, y = b.y, z = b.z, sc = 1;
      if (b.state === 'sink') { const u = clamp(b.sinkT / 0.6, 0, 1); x = lerp(b.sx, h.hole[0], ease(Math.min(1, u * 2))); y = lerp(b.sy, h.hole[1], ease(Math.min(1, u * 2))); z = -u * 0.45; sc = 1 - u * 0.6; }
      const gz = b.state === 'dead' ? surfH(h, x, y) : visH(h, x, y);
      bb.grp.position.set(x, gz + Math.max(z, b.state === 'sink' ? z : 0) + 0.2 * sc, -y); bb.grp.scale.setScalar(sc);
      const sp = Math.hypot(b.vx, b.vy); if (sp > 0.01) { bb.m.rotation.x += b.vy * dt * 5; bb.m.rotation.z -= b.vx * dt * 5; }
      if (b.state === 'dead' && cellAt(h, x, y) !== '#') bb.grp.position.y = gz - Math.min(0.4, b.deadT * 0.6);
      const f = 1 / (1 + Math.max(0, z) * 0.45); bb.sh.position.set(x, gz + 0.01, -y); bb.sh.scale.setScalar(f); bb.sh.material.opacity = 0.38 * f;
    }
    bb.ring.visible = G.players.length > 1 && b.state === 'rest' && show;
    if (bb.ring.visible) bb.ring.position.set(b.x, visH(h, b.x, b.y) + 0.02, -b.y);
  }
}
