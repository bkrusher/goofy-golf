'use strict';
// =====================================================================================
//  3D chibi golfers: procedural model, painted faces, smooth procedural animation
//  Local space: feet at origin, +Y up, facing +Z, character's left = +X.
// =====================================================================================
// palettes sampled from the redesign sheets (game_assets/01_characters): one body colour, white gloves and sneakers, navy outline
const CH3 = {
  mochi:  { body: '#fc8ea9', shirt: '#fc8ea9', shorts: '#2a3e92', acc: 'bear', muzzle: '#fddccb', earIn: '#ffbfd0' },
  waffle: { body: '#fdc341', shirt: '#fdc341', shorts: '#e5344b', acc: 'beanie', muzzle: '#fde39c', hat: '#47bcc6', hatB: '#23a3b8', pom: '#fc8ea9' },
  pickle: { body: '#8cd354', shirt: '#8cd354', shorts: '#fcd01f', acc: 'sprout', leaf: '#67b347' },
  bao:    { body: '#6ab0f8', shirt: '#6ab0f8', shorts: '#fb404f', acc: 'cap', muzzle: '#b8dcfc', hat: '#fb404f', earIn: '#b8dcfc' },
};
const GLOVE = '#f6f6ff', SHOE = '#f6f6ff', SOLE = '#c4c8ee', INKC = '#0a0b2a';

// ---------- faces ----------
const FACE_CACHE = {};
function faceTex(id, ex) {
  const key = id + ':' + ex;
  if (FACE_CACHE[key]) return FACE_CACHE[key];
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), D = CH3[id], [eyes, mouth, brows] = ex.split('|');
  const ink = INKC, EY = 114, EX = 46;
  g.lineCap = 'round'; g.lineJoin = 'round';
  // blush
  g.fillStyle = 'rgba(252,142,169,.55)';
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(128 + s * 72, 146, 15, 9, 0, 0, 7); g.fill(); }
  // muzzle (bears & co)
  const hasM = !!D.muzzle, MY = 158;
  if (hasM) {
    const gr = g.createRadialGradient(122, MY - 8, 4, 128, MY, 40); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, D.muzzle); gr.addColorStop(1, shadeHex(D.muzzle, 0.93));
    g.fillStyle = gr; g.beginPath(); g.ellipse(128, MY, 31, 22, 0, 0, 7); g.fill();
  }
  // eyes
  g.fillStyle = ink; g.strokeStyle = ink;
  const shine = (x, y, r) => { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x - r * 0.35, y - r * 0.38, r * 0.4, 0, 7); g.fill(); g.fillStyle = ink; };   // dot eyes with one highlight
  for (const s of [-1, 1]) {
    const x = 128 + s * EX, y = EY;
    g.lineWidth = 8;
    switch (eyes) {
      case 'open': g.beginPath(); g.ellipse(x, y, 11, 13, 0, 0, 7); g.fill(); shine(x, y, 12); break;
      case 'wide': g.beginPath(); g.ellipse(x, y, 13, 15, 0, 0, 7); g.fill(); shine(x, y, 14); break;
      case 'blink': g.beginPath(); g.moveTo(x - 12, y + 2); g.quadraticCurveTo(x, y + 7, x + 12, y + 2); g.stroke(); break;
      case 'happy': g.beginPath(); g.moveTo(x - 13, y + 5); g.quadraticCurveTo(x, y - 13, x + 13, y + 5); g.stroke(); break;
      case 'closed': g.beginPath(); g.moveTo(x - 13, y - 2); g.quadraticCurveTo(x, y + 11, x + 13, y - 2); g.stroke(); break;
      case 'squint': g.beginPath(); g.moveTo(x - s * 12, y - 11); g.lineTo(x + s * 8, y); g.lineTo(x - s * 12, y + 11); g.stroke(); break;
      case 'angry': g.beginPath(); g.ellipse(x, y + 3, 11, 11, 0, 0, 7); g.fill(); shine(x, y + 3, 11); break;
      case 'focus': g.beginPath(); g.ellipse(x, y + 2, 10, 11, 0, 0, 7); g.fill(); shine(x, y + 2, 11); break;
    }
  }
  if (brows === 'angry') { g.lineWidth = 7; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128 + s * (EX + 17), EY - 30); g.lineTo(128 + s * (EX - 12), EY - 17); g.stroke(); } }
  if (brows === 'sad') { g.lineWidth = 6; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128 + s * (EX + 16), EY - 19); g.lineTo(128 + s * (EX - 12), EY - 29); g.stroke(); } }
  // nose
  if (hasM) {
    g.fillStyle = ink; g.beginPath(); g.moveTo(120, MY - 12); g.quadraticCurveTo(128, MY - 15, 136, MY - 12); g.quadraticCurveTo(134, MY - 5, 128, MY - 3); g.quadraticCurveTo(122, MY - 5, 120, MY - 12); g.fill();
    g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(124, MY - 12, 3.5, 2, 0, 0, 7); g.fill();
  }
  // mouth
  const my = hasM ? MY + 6 : 150; g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 5.5;
  const dark = '#5a2036';
  switch (mouth) {
    case 'smile': if (hasM) { g.beginPath(); g.moveTo(128, my - 6); g.lineTo(128, my); g.moveTo(116, my); g.quadraticCurveTo(122, my + 8, 128, my); g.quadraticCurveTo(134, my + 8, 140, my); g.stroke(); }
      else { g.beginPath(); g.moveTo(116, my - 2); g.quadraticCurveTo(128, my + 10, 140, my - 2); g.stroke(); } break;
    case 'grin': g.fillStyle = dark; g.beginPath(); g.moveTo(113, my - 3); g.quadraticCurveTo(128, my + 24, 143, my - 3); g.closePath(); g.fill(); g.strokeStyle = ink; g.lineWidth = 4; g.stroke();
      g.fillStyle = '#ff7a9a'; g.beginPath(); g.ellipse(128, my + 9, 7, 4, 0, 0, 7); g.fill(); break;
    case 'tongue': g.fillStyle = dark; g.beginPath(); g.moveTo(113, my - 3); g.quadraticCurveTo(128, my + 22, 143, my - 3); g.closePath(); g.fill(); g.strokeStyle = ink; g.lineWidth = 4; g.stroke();
      g.fillStyle = '#ff6a8e'; g.beginPath(); g.ellipse(131, my + 13, 8, 8, 0.3, 0, 7); g.fill(); break;
    case 'frown': g.beginPath(); g.moveTo(116, my + 7); g.quadraticCurveTo(128, my - 5, 140, my + 7); g.stroke(); break;
    case 'flat': g.beginPath(); g.moveTo(118, my + 3); g.lineTo(138, my + 3); g.stroke(); break;
    case 'o': g.fillStyle = dark; g.beginPath(); g.ellipse(128, my + 5, 7, 9, 0, 0, 7); g.fill(); g.lineWidth = 4; g.stroke(); break;
    case 'shout': g.fillStyle = dark; g.beginPath(); g.ellipse(128, my + 7, 13, 14, 0, 0, 7); g.fill(); g.lineWidth = 4; g.stroke(); g.fillStyle = '#ff7a9a'; g.beginPath(); g.ellipse(128, my + 14, 7, 4, 0, 0, 7); g.fill(); break;
  }
  const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 4;
  return FACE_CACHE[key] = t;
}
const EXPR = {
  idle: 'open|smile|', walk: 'open|smile|', address: 'focus|flat|', swing: 'focus|o|', finish: 'happy|grin|',
  facepalm: 'closed|frown|sad', flipoff: 'angry|shout|angry', moon: 'happy|tongue|', krump: 'squint|shout|', cheer: 'happy|grin|',
};

// ---------- model ----------
function starShape(r0, r1) { const s = new T3.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? r1 : r0; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? s.lineTo(x, y) : s.moveTo(x, y); } return s; }
function mk(geo, hex, o = {}) {
  const m = new T3.Mesh(geo, o.mat || std(hex, { roughness: o.rough != null ? o.rough : 0.6 }));
  m.castShadow = true; m.receiveShadow = false;
  if (o.outline !== false) withOutline(m, o.ow || 0.026);
  return m;
}
class Char3D {
  constructor(id) {
    const D = CH3[id]; this.id = id; this.D = D;
    const root = this.root = new T3.Group(); this.J = {};
    const yawG = this.yawG = new T3.Group(); root.add(yawG);
    const J = this.J, add = (par, name, pos) => { const g = new T3.Group(); g.position.set(...pos); par.add(g); J[name] = g; return g; };
    const hips = add(yawG, 'hips', [0, 0.42, 0]);
    const torso = add(hips, 'torso', [0, 0, 0]);
    // shorts + bum (the bum shows when the shorts drop)
    const shorts = new T3.Group(); torso.add(shorts); J.shorts = shorts;
    shorts.add(mk(GEO.sph(1, 22, 14), D.shorts).translateY(0.03)).children[0];
    shorts.children[0].scale.set(0.355, 0.21, 0.3);
    if (D.btn) { const b = mk(GEO.sph(0.04, 8, 6), D.btn, { ow: 0.012 }); b.position.set(0, 0.1, 0.29); shorts.add(b); }
    if (D.cord) { for (const s of [-1, 1]) { const c = mk(GEO.cap(0.014, 0.08, 3, 6), D.cord, { ow: 0.01 }); c.position.set(s * 0.04, 0.07, 0.3); c.rotation.z = s * 0.25; shorts.add(c); } }
    for (const s of [-1, 1]) { const b = mk(GEO.sph(0.17, 14, 10), mixHex(D.body, '#ffffff', 0.15)); b.position.set(s * 0.13, -0.02, -0.12); torso.add(b); }
    const belly = mk(GEO.sph(1, 22, 16), D.shirt); belly.scale.set(0.33, 0.29, 0.27); belly.position.y = 0.26; torso.add(belly);
    if (D.star) { const st = new T3.Mesh(new T3.ShapeGeometry(starShape(0.11, 0.05)), std(D.star)); st.position.set(0, 0.3, 0.272); torso.add(st); }
    // head
    const neck = add(torso, 'head', [0, 0.46, 0]);
    const HS = [0.54, 0.5, 0.49], HC = [0, 0.47, 0];
    const head = mk(GEO.sph(1, 30, 22), D.body); head.scale.set(...HS); head.position.set(...HC); neck.add(head);
    const faceGeo = new T3.SphereGeometry(1.012, 30, 22, Math.PI / 2 - 1.1, 2.2, Math.PI / 2 - 0.95, 1.9);
    const face = new T3.Mesh(faceGeo, new T3.MeshStandardMaterial({ map: faceTex(id, EXPR.idle), transparent: true, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2 }));
    face.rotation.x = -0.26;          // features sit a little high so the 50-degree camera sees them
    head.add(face); this.face = face; this.expr = EXPR.idle;
    const hx = HC[1];
    if (D.acc === 'bear') for (const s of [-1, 1]) {
      const e = mk(GEO.sph(0.17, 14, 10), D.body); e.scale.set(1, 1, 0.62); e.position.set(s * 0.36, hx + 0.37, -0.03); neck.add(e);
      const ei = new T3.Mesh(GEO.sph(0.1, 12, 8), std(D.earIn)); ei.scale.set(1, 1, 0.4); ei.position.set(s * 0.36, hx + 0.36, 0.06); neck.add(ei);
    }
    if (D.acc === 'beanie') {
      const dome = mk(new T3.SphereGeometry(0.53, 26, 14, 0, Math.PI * 2, 0, Math.PI / 2), D.hat); dome.scale.set(1, 0.95, 0.97); dome.position.set(0, hx + 0.21, -0.05); dome.rotation.x = -0.28; neck.add(dome);
      const cuff = mk(GEO.tor(0.47, 0.08, 10, 28), D.hatB); cuff.rotation.x = Math.PI / 2 - 0.28; cuff.scale.set(1.04, 0.97, 1); cuff.position.set(0, hx + 0.22, -0.05); neck.add(cuff);
      const pom = mk(GEO.ico(0.13, 2), D.pom); pom.position.set(0, hx + 0.69, -0.2); neck.add(pom);
    }
    if (D.acc === 'cap') {
      for (const s of [-1, 1]) { const e = mk(GEO.sph(0.12, 12, 8), D.body); e.scale.set(1, 1, 0.6); e.position.set(s * 0.4, hx + 0.26, 0.0); neck.add(e); const ei = new T3.Mesh(GEO.sph(0.07, 10, 6), std(D.earIn)); ei.scale.set(1, 1, 0.4); ei.position.set(s * 0.4, hx + 0.25, 0.06); neck.add(ei); }
      const dome = mk(new T3.SphereGeometry(0.55, 26, 14, 0, Math.PI * 2, 0, Math.PI / 2), D.hat); dome.scale.set(1.02, 0.7, 1.0); dome.position.set(0, hx + 0.26, -0.06); dome.rotation.x = -0.3; neck.add(dome);
      const brim = mk(GEO.cyl(0.3, 0.32, 0.05, 20), shadeHex(D.hat, 0.86), { ow: 0.016 }); brim.scale.set(1.1, 1, 0.7); brim.position.set(0.04, hx + 0.4, 0.36); brim.rotation.set(-0.32, 0.25, 0); neck.add(brim);
      const btn = mk(GEO.sph(0.05, 8, 6), D.hat, { ow: 0.012 }); btn.position.set(0, hx + 0.6, -0.12); neck.add(btn);
    }
    if (D.acc === 'sprout') {
      const stem = mk(GEO.cyl(0.025, 0.035, 0.2, 8), D.leaf, { ow: 0.014 }); stem.position.y = hx + 0.54; neck.add(stem);
      for (const s of [-1, 1]) { const l = mk(GEO.sph(1, 14, 8), D.leaf); l.scale.set(0.17, 0.045, 0.1); l.position.set(s * 0.13, hx + 0.66, 0); l.rotation.z = -s * 0.5; neck.add(l); }
    }
    // arms
    for (const [side, s] of [['L', 1], ['R', -1]]) {
      const sh = add(torso, 'sh' + side, [s * 0.31, 0.38, 0]);
      sh.add(mk(GEO.sph(0.085, 12, 8), D.shirt));
      const up = mk(GEO.cap(0.068, 0.12, 4, 10), D.body); up.position.y = -0.11; sh.add(up);
      const el = add(sh, 'el' + side, [0, -0.21, 0]);
      const fo = mk(GEO.cap(0.064, 0.1, 4, 10), D.body); fo.position.y = -0.08; el.add(fo);
      const hand = add(el, 'hand' + side, [0, -0.22, 0.01]);
      const gl = mk(GEO.sph(0.13, 16, 12), GLOVE, { rough: 0.5 }); gl.scale.set(1, 1.05, 0.9); hand.add(gl);
      const th = mk(GEO.sph(0.05, 8, 6), GLOVE, { ow: 0.014 }); th.position.set(-s * 0.1, 0.03, 0.06); hand.add(th);
      const cf = mk(GEO.tor(0.08, 0.035, 8, 16), GLOVE, { ow: 0.014 }); cf.rotation.x = Math.PI / 2; cf.position.y = 0.11; hand.add(cf);
    }
    const fin = mk(GEO.cap(0.035, 0.12, 4, 8), GLOVE, { ow: 0.014 }); fin.position.set(0, -0.19, 0); J.handR.add(fin); this.finger = fin; fin.visible = false;
    // legs
    for (const [side, s] of [['L', 1], ['R', -1]]) {
      const th = add(hips, 'th' + side, [s * 0.15, -0.02, 0]);
      const tm = mk(GEO.cap(0.085, 0.08, 4, 10), D.body); tm.position.y = -0.09; th.add(tm);
      const kn = add(th, 'kn' + side, [0, -0.18, 0]);
      const sm = mk(GEO.cap(0.08, 0.06, 4, 10), D.body); sm.position.y = -0.07; kn.add(sm);
      const an = add(kn, 'an' + side, [0, -0.16, 0]);
      const shoe = mk(GEO.sph(1, 18, 12), SHOE, { rough: 0.5 }); shoe.scale.set(0.15, 0.1, 0.22); shoe.position.set(0, -0.03, 0.06); an.add(shoe);
      const sole = mk(GEO.sph(1, 18, 8), SOLE, { ow: 0.014 }); sole.scale.set(0.155, 0.035, 0.225); sole.position.set(0, -0.09, 0.06); an.add(sole);
      const sock = mk(GEO.cyl(0.085, 0.09, 0.07, 12), '#ffffff', { ow: 0.012 }); sock.position.y = 0.05; an.add(sock);
    }
    // club (held in the right glove; hangs along the forearm)
    const club = new T3.Group(); J.handR.add(club); this.club = club; club.position.set(0.0, -0.02, 0.02);
    this.clubParts = {};
    const shaft = mk(GEO.cyl(0.02, 0.02, 1.0, 8), '#c8cfde', { ow: 0.012, rough: 0.3 }); shaft.position.y = -0.5; club.add(shaft);
    const grip = mk(GEO.cyl(0.035, 0.03, 0.26, 10), '#ff8a3a', { ow: 0.012 }); grip.position.y = -0.02; club.add(grip);
    const heads = {
      driver: (() => { const g = mk(GEO.sph(0.12, 14, 10), '#4a5ab0', { rough: 0.3 }); g.scale.set(0.9, 0.7, 1.4); g.position.set(0, -1.0, 0.08); return g; })(),
      iron: (() => { const g = mk(GEO.box(0.06, 0.12, 0.2), '#c8cfde', { rough: 0.3, ow: 0.014 }); g.position.set(0, -1.0, 0.07); g.rotation.x = 0.25; return g; })(),
      wedge: (() => { const g = mk(GEO.box(0.06, 0.14, 0.18), '#d8b26a', { rough: 0.3, ow: 0.014 }); g.position.set(0, -1.0, 0.06); g.rotation.x = 0.55; return g; })(),
      putter: (() => { const g = mk(GEO.box(0.08, 0.07, 0.26), '#c8cfde', { rough: 0.3, ow: 0.014 }); g.position.set(0, -0.98, 0.08); return g; })(),
    };
    for (const k in heads) { club.add(heads[k]); this.clubParts[k] = heads[k]; }
    club.rotation.set(-0.15, 0, 0.12);
    this.setClub('iron');
    this.P = Object.assign({}, POSE0); this.blinkT = 2 + Math.random() * 2; this.lastExpr = '';
    this.plantOn = true; this.apply(POSE0); this.plantOn = false;
    { const r = this.root; r.updateMatrixWorld(true); this.ankle0 = this.J.anL.getWorldPosition(new T3.Vector3()).y; }
    this.plantOn = true;
  }
  setClub(k) { for (const n in this.clubParts) this.clubParts[n].visible = n === k; this.clubId = k; }
  setExpr(ex) { if (ex === this.lastExpr) return; this.lastExpr = ex; this.face.material.map = faceTex(this.id, ex); this.face.material.needsUpdate = true; }
  apply(P) {
    const J = this.J;
    J.hips.position.y = 0.42 + P.y; J.hips.position.x = P.x || 0; J.hips.position.z = P.z || 0;
    J.hips.rotation.set(P.hx, P.hy, P.hz);
    J.torso.rotation.set(P.tx, P.ty, P.tz);
    J.head.rotation.set(P.nx, P.ny, P.nz);
    J.shL.rotation.set(-P.lf, P.lt, P.lo); J.elL.rotation.x = -P.le;
    J.shR.rotation.set(-P.rf, -P.rt, -P.ro); J.elR.rotation.x = -P.re;
    J.thL.rotation.set(-P.Lf, 0, P.Lo); J.knL.rotation.x = P.Lk; J.anL.rotation.x = P.Lf - P.Lk;
    J.thR.rotation.set(-P.Rf, 0, -P.Ro); J.knR.rotation.x = P.Rk; J.anR.rotation.x = P.Rf - P.Rk;
    J.shorts.position.y = -P.drop; J.shorts.rotation.x = P.drop * 0.6;
    this.finger.visible = P.fin > 0.5;
    this.club.visible = P.club > 0.5;
    J.shR.scale.setScalar(P.sR);
    if (P.ik > 0.01) this.ikHand('R', P.ik, P.ikx, P.iky, P.ikz, P.sR);
    if (this.plantOn) this.plant();
  }
  // keep the lower sole on the ground (the sprite sheets' fixed foot anchor): no hovering, sinking or sliding while emoting
  plant() {
    const J = this.J, r = this.root, q = r.quaternion.clone(), px = r.position.clone();
    r.quaternion.identity(); r.position.set(0, 0, 0); r.updateMatrixWorld(true);
    const v = new T3.Vector3(), yL = J.anL.getWorldPosition(v).y, yR = J.anR.getWorldPosition(v).y;
    r.quaternion.copy(q); r.position.copy(px);
    if (this.ankle0 === undefined) return;
    J.hips.position.y += this.ankle0 - Math.min(yL, yR);
  }
  // two-bone IK: pull the hand toward a point given in head space (blended with the FK hand by w)
  ikHand(side, w, hx_, hy_, hz_, sc = 1) {
    const J = this.J, sh = J['sh' + side], el = J['el' + side], torso = J.torso;
    this.root.updateMatrixWorld(true);
    const tgtW = J.head.localToWorld(new T3.Vector3(hx_, hy_, hz_)), fkW = J['hand' + side].getWorldPosition(new T3.Vector3());
    const t = torso.worldToLocal(fkW.lerp(tgtW, w)), s = sh.position.clone(), L1 = 0.21 * sc, L2 = 0.22 * sc;
    const d = t.sub(s); let dist = clamp(d.length(), 0.05, (L1 + L2) * 0.995); const dir = d.normalize();
    const A = Math.acos(clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1));
    let pole = new T3.Vector3(side === 'L' ? 1 : -1, -0.8, -0.3); pole.sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
    const u = dir.clone().multiplyScalar(Math.cos(A)).add(pole.multiplyScalar(Math.sin(A))).normalize();
    const elb = s.clone().add(u.clone().multiplyScalar(L1)), f = s.clone().add(dir.clone().multiplyScalar(dist)).sub(elb).normalize();
    const DOWN = new T3.Vector3(0, -1, 0), q1 = new T3.Quaternion().setFromUnitVectors(DOWN, u);
    sh.quaternion.copy(q1); el.quaternion.setFromUnitVectors(DOWN, f.applyQuaternion(q1.clone().invert()));
  }
}
const POSE0 = { ik: 0, ikx: 0, iky: 0, ikz: 0, sR: 1, y: 0, x: 0, z: 0, hx: 0, hy: 0, hz: 0, tx: 0, ty: 0, tz: 0, nx: 0, ny: 0, nz: 0, lf: 0, lo: 0.2, lt: 0, le: 0.3, rf: 0, ro: 0.2, rt: 0, re: 0.3, Lf: 0, Lo: 0.04, Lk: 0, Rf: 0, Ro: 0.04, Rk: 0, drop: 0, fin: 0, club: 1 };
const PKEYS = Object.keys(POSE0);
function P_(o) { return Object.assign({}, POSE0, o); }
function lerpPose(a, b, t) { const o = {}; for (const k of PKEYS) o[k] = a[k] + (b[k] - a[k]) * t; return o; }
const sm = t => t * t * (3 - 2 * t);

// ---------- poses & clips ----------
const KP = {
  address: P_({ y: -0.04, tx: 0.42, nx: 0.25, lf: 0.55, lo: -0.32, le: 0.1, lt: 0.2, rf: 0.6, ro: -0.18, re: 0.25, Lf: 0.22, Lk: 0.4, Rf: 0.22, Rk: 0.4, Lo: 0.12, Ro: 0.12 }),
  top: P_({ y: -0.03, tx: 0.3, ty: -1.05, nx: 0.25, ny: 0.8, lf: 1.5, lo: -0.85, le: 0.2, lt: 0.2, rf: 1.25, ro: 0.55, re: 1.5, Lf: 0.15, Lk: 0.45, Rf: 0.2, Rk: 0.25, Lo: 0.12, Ro: 0.12 }),
  impact: P_({ y: -0.04, tx: 0.4, ty: 0.25, hy: 0.15, nx: 0.25, ny: -0.2, lf: 0.6, lo: -0.18, le: 0.05, rf: 0.7, ro: -0.32, re: 0.2, Lf: 0.15, Lk: 0.25, Rf: 0.3, Rk: 0.55, Lo: 0.12, Ro: 0.12 }),
  finish: P_({ y: 0, tx: 0.1, ty: 1.2, hy: 0.4, nx: -0.05, ny: -0.6, lf: 1.2, lo: 1.2, le: 1.3, rf: 1.6, ro: -0.9, re: 0.6, Lf: 0.05, Lk: 0.05, Rf: 0.35, Rk: 0.9, Lo: 0.1, Ro: 0.1 }),
  pAddress: P_({ y: -0.03, tx: 0.45, nx: 0.35, lf: 0.5, lo: -0.3, le: 0.15, lt: 0.2, rf: 0.55, ro: -0.2, re: 0.3, Lf: 0.18, Lk: 0.3, Rf: 0.18, Rk: 0.3, Lo: 0.1, Ro: 0.1 }),
};
KP.pBack = Object.assign({}, KP.pAddress, { ty: -0.32, lo: -0.5, ro: 0.05 });
KP.pThru = Object.assign({}, KP.pAddress, { ty: 0.36, lo: -0.05, ro: -0.45 });
function clipPose(anim, t, o = {}) {
  const s = Math.sin, c = Math.cos;
  switch (anim) {
    case 'idle': { const b = s(t * 2.2); return P_({ y: 0.008 * b, tx: 0.03 * b, nz: 0.06 * s(t * 0.9), ny: 0.25 * s(t * 0.37) * Math.max(0, s(t * 0.21)), lo: 0.22 + 0.04 * b, ro: 0.22 + 0.04 * b, le: 0.35, re: 0.35, lf: 0.05, rf: 0.05 }); }
    case 'walk': { const p = t * 11, a = s(p); return P_({ y: Math.abs(c(p)) * 0.045 - 0.02, tx: 0.08, ty: 0.12 * a, Lf: 0.55 * a, Lk: Math.max(0, -a) * 0.8 + 0.1, Rf: -0.55 * a, Rk: Math.max(0, a) * 0.8 + 0.1, lf: -0.6 * a, rf: 0.6 * a, lo: 0.18, ro: 0.18, le: 0.5, re: 0.5, nx: 0.05 }); }
    case 'address': { const w = s(t * 3.2) * 0.05; const k = o.putt ? KP.pAddress : KP.address; return Object.assign({}, k, { ty: k.ty + w, y: k.y + 0.005 * s(t * 2) }); }
    case 'swing': {     // o.u = time since start, o.imp = impact time
      const u = t, imp = o.imp || 0.4, putt = o.putt;
      const A = putt ? KP.pAddress : KP.address, B = putt ? KP.pBack : KP.top, Cc = putt ? KP.pThru : KP.impact, Dd = putt ? KP.pThru : KP.finish;
      const tb = Math.max(0.12, imp * 0.62);
      if (u < tb) return lerpPose(A, B, sm(u / tb));
      if (u < imp) return lerpPose(B, Cc, Math.pow((u - tb) / (imp - tb), 1.6));
      return lerpPose(Cc, Dd, sm(Math.min(1, (u - imp) / 0.32)));
    }
    case 'facepalm': { const sh = s(t * 7.85) * 0.16; return P_({ sR: 1.75, y: -0.03, tx: 0.22, nx: 0.22, ny: -0.12 + sh, nz: 0.14, rf: 1.4, ro: 0.3, re: 1.6, lf: 0.15, lo: 0.25, le: 0.4, club: 0, ik: 1, ikx: -0.12, iky: 0.68, ikz: 0.5 }); }
    case 'flipoff': { const st = Math.abs(s(t * 9.42)); return P_({ y: -0.02 + st * 0.03, tx: -0.08, nx: 0.12, nz: 0.08 * s(t * 9.42), rf: 0.25, ro: 2.75, re: 0.15, lf: 0.15, lo: 0.75, le: 1.9, lt: 0.6, Lf: st * 0.4, Lk: st * 0.6, fin: 1, club: 0 }); }
    case 'moon': { const wg = s(t * 9.42); return P_({ y: -0.04, hy: Math.PI + wg * 0.22, tx: 0.75, ny: Math.PI * 0.82, nx: -0.4, lf: -0.4, lo: 0.5, le: 0.2, rf: 2.6, ro: 0.4 + 0.35 * s(t * 9.42), re: 0.3, Lf: -0.25, Lk: 0.35, Rf: -0.25, Rk: 0.35, drop: 0.2, club: 0 }); }
    case 'krump': { const p = t * 7.85, a = s(p), b = Math.abs(s(p)); return P_({ y: -0.06 + b * 0.09, tx: 0.12 + 0.12 * a, tz: 0.1 * s(p * 0.5), nx: 0.1 * a, ny: 0.2 * s(p * 0.5), lf: 0.4, lo: 1.3 + 0.7 * a, le: 1.8, rf: 0.4, ro: 1.3 - 0.7 * a, re: 1.8, Lf: b * 0.5, Lk: b * 0.9, Rf: (1 - b) * 0.5, Rk: (1 - b) * 0.9, Lo: 0.2, Ro: 0.2, club: 0 }); }
    case 'cheer': { const b = Math.abs(s(t * 7)); return P_({ y: b * 0.16, lo: 2.6, ro: 2.6, le: 0.2, re: 0.2, Lk: b * 0.5, Rk: b * 0.5, nx: -0.1, club: 0 }); }
  }
  return P_({});
}
function exprFor(anim, t, o = {}) {
  if (anim === 'swing') { const imp = o.imp || 0.4; return t < imp ? 'focus|flat|' : t < imp + 0.15 ? 'squint|o|' : 'happy|grin|'; }
  if (anim === 'address') return EXPR.address;
  return EXPR[anim] || EXPR.idle;
}
// one live golfer: smooth blend toward the clip pose, blinking
const UNPLANTED = { walk: 1, cheer: 1 };
function animChar(ch, anim, t, dt, o = {}) {
  ch.plantOn = !UNPLANTED[anim];
  const tgt = clipPose(anim, t, o);
  const k = anim === 'swing' ? 1 : 1 - Math.exp(-dt * (o.snap ? 60 : 13));
  if (anim === 'swing' && !o.blendIn) ch.P = tgt; else ch.P = lerpPose(ch.P, tgt, k);
  ch.apply(ch.P);
  let ex = exprFor(anim, t, o);
  ch.blinkT -= dt;
  if (ch.blinkT < 0) { if (ch.blinkT < -0.13) ch.blinkT = 2.2 + Math.random() * 2.8; else if (ex.startsWith('open') || ex.startsWith('focus')) ex = 'blink|' + ex.split('|').slice(1).join('|'); }
  ch.setExpr(ex);
}

// ---------- portraits: golfers drawn into the 2D UI (menus, cards) ----------
const PORT = { ok: false };
function initPortrait() {
  if (PORT.ok) return true; if (!T3) return false;
  const c = document.createElement('canvas'); c.width = c.height = 384;
  try { PORT.rd = new T3.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch (e) { return false; }
  PORT.rd.outputColorSpace = T3.SRGBColorSpace; PORT.rd.setClearColor(0x000000, 0); PORT.rd.shadowMap.enabled = false;
  PORT.cv = c; PORT.scene = new T3.Scene();
  PORT.scene.add(new T3.HemisphereLight(C3('#f2f8ff'), C3('#8a7f9a'), 1.5));
  const sun = new T3.DirectionalLight(C3('#fff4e4'), 2.4); sun.position.set(-3, 5, 6); PORT.scene.add(sun);
  PORT.cam = new T3.OrthographicCamera(-1.6, 1.6, 1.6, -1.6, 0.1, 50);
  PORT.chars = {}; PORT.t = {}; PORT.ok = true;
  const ped = new T3.Group();
  const top = mk(GEO.cyl(0.62, 0.66, 0.16, 28), '#e8d4a8'); top.position.y = -0.08; ped.add(top);
  const base = mk(GEO.cyl(0.66, 0.7, 0.14, 28), '#c9a46c'); base.position.y = -0.22; ped.add(base);
  const grass = mk(GEO.cyl(0.6, 0.6, 0.03, 28), '#7fd06a', { outline: false }); grass.position.y = 0.005; ped.add(grass);
  PORT.ped = ped; ped.visible = false; PORT.scene.add(ped);
  return true;
}
function portraitChar(id) {
  if (!PORT.chars[id]) { const c = new Char3D(id); PORT.chars[id] = c; PORT.scene.add(c.root); c.root.visible = false; }
  return PORT.chars[id];
}
// draws a golfer with its feet at logical (sx, sy), about hpx logical pixels tall
function charDraw(id, anim, t, sx, sy, hpx, o = {}) {
  if (!initPortrait()) return;
  const c = portraitChar(id);
  for (const k in PORT.chars) PORT.chars[k].root.visible = false;
  c.root.visible = true;
  c.plantOn = !UNPLANTED[anim]; const P = clipPose(anim, t, o); c.apply(P); c.setExpr(o.expr || exprFor(anim, t, o));
  c.setClub(o.club || 'iron'); if (o.noClub) c.club.visible = false;
  c.yawG.rotation.y = (o.yaw != null ? o.yaw : 0.32) * (o.flip ? -1 : 1); c.root.rotation.x = 0;
  PORT.ped.visible = !!o.ped;
  const span = 3.2, el = (o.elev != null ? o.elev : 14) * Math.PI / 180, cy = 1.15;
  const cam = PORT.cam; cam.left = -span / 2; cam.right = span / 2; cam.top = span / 2; cam.bottom = -span / 2; cam.updateProjectionMatrix();
  cam.position.set(0, cy + Math.sin(el) * 20, Math.cos(el) * 20); cam.lookAt(0, cy, 0);
  if (o.dim) c.root.traverse(m => { if (m.material && m.material.color && !m.userData.c0) m.userData.c0 = m.material.color.clone(); });
  PORT.rd.render(PORT.scene, cam);
  // feet (world 0,0,0) project to: centre + (0 - cy)*cos(el) down
  const s = hpx / 2.1, size = span * s, feetFromCentre = cy * Math.cos(el) * s;
  const prev = ctx.globalAlpha; if (o.a != null) ctx.globalAlpha = prev * o.a;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(PORT.cv, sx - size / 2, sy - feetFromCentre - size / 2, size, size);
  ctx.imageSmoothingEnabled = false; ctx.globalAlpha = prev;
}
