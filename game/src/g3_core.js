'use strict';
// =====================================================================================
//  3D layer (Three.js r158). The game logic still works in world units through proj()/unproj();
//  the 3D camera below is an exact twin of that projection (orthographic, 50 deg, 20 px per unit),
//  so aiming, panning, popups and physics line up with the rendered world.
//  Game coords (x east, y north, z up)  ->  three coords (x, z, -y).
// =====================================================================================
const T3 = window.THREE;
const R3 = { ok: false, t: 0 }; window.__g3 = true;
const V3 = (x, y, z = 0) => new T3.Vector3(x, z, -y);
const C3 = hex => new T3.Color(hex);
const S2L = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
function hexRGB(hex) { const c = parseInt(hex.slice(1), 16); return [(c >> 16) & 255, (c >> 8) & 255, c & 255]; }
function linRGB(hex) { const [r, g, b] = typeof hex === 'string' ? hexRGB(hex) : hex; return [S2L(r), S2L(g), S2L(b)]; }
function mixHex(a, b, t) { const A = hexRGB(a), B = hexRGB(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
function shadeHex(a, k) { const A = hexRGB(a); return '#' + A.map(v => Math.round(clamp(v * k, 0, 255)).toString(16).padStart(2, '0')).join(''); }
const hash2 = (x, y) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
function vnoise(x, y) {            // smooth value noise in [0,1]
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// ---------- canvases & renderer ----------
function init3D() {
  if (R3.ok || !T3) return R3.ok;
  const c3 = document.getElementById('g3');
  let rd;
  try { rd = new T3.WebGLRenderer({ canvas: c3, antialias: true, alpha: false, powerPreference: 'high-performance' }); }
  catch (e) { console.error('WebGL unavailable', e); R3.failed = true; return false; }
  rd.shadowMap.enabled = true; rd.shadowMap.type = T3.PCFSoftShadowMap;
  rd.outputColorSpace = T3.SRGBColorSpace;
  rd.setClearColor(0x9fd6ff, 1);
  R3.rd = rd; R3.canvas = c3;
  // the twin of proj(): orthographic, 9 x 16 world units on screen
  R3.cam = new T3.OrthographicCamera(-W / 40, W / 40, H / 40, -H / 40, 0.5, 400);
  R3.ok = true;
  fit3D();
  return true;
}
function fit3D() {
  if (!R3.ok) return;
  const cw = cv.width, ch = cv.height, budget = 1.45e6, f = Math.min(1, Math.sqrt(budget / (cw * ch)));
  R3.rd.setPixelRatio(1);
  R3.rd.setSize(Math.round(cw * f), Math.round(ch * f), false);
  R3.canvas.style.width = cv.style.width; R3.canvas.style.height = cv.style.height;
  R3.pxScale = cw / W;      // device px per logical px of the UI canvas
}
const _cdir = new T3.Vector3(0, Math.sin(50 * Math.PI / 180), Math.cos(50 * Math.PI / 180));    // toward the camera (three space)
const _cup = new T3.Vector3(0, Math.cos(50 * Math.PI / 180), -Math.sin(50 * Math.PI / 180));
function syncCam(cam, shx = 0, shy = 0, zoom = 1) {
  // world point under the screen centre (on z = 0); screen shake moves the picture like the 2D translate did
  const [cx, cy] = unproj(90 - shx, 160 - shy);
  const tgt = V3(cx, cy, 0);
  cam.position.copy(tgt).addScaledVector(_cdir, 120);
  cam.up.copy(_cup); cam.lookAt(tgt);
  cam.left = -W / 40 / zoom; cam.right = W / 40 / zoom; cam.top = H / 40 / zoom; cam.bottom = -H / 40 / zoom;
  cam.near = 1; cam.far = 400; cam.updateProjectionMatrix();
  return tgt;
}

// ---------- materials ----------
const MAT = {};
function lam(hex, o = {}) { return new T3.MeshLambertMaterial(Object.assign({ color: C3(hex) }, o)); }
function std(hex, o = {}) { return new T3.MeshStandardMaterial(Object.assign({ color: C3(hex), roughness: 0.62, metalness: 0 }, o)); }
const VCOL = () => MAT.vcol || (MAT.vcol = new T3.MeshLambertMaterial({ vertexColors: true }));
const VCOLF = () => MAT.vcolf || (MAT.vcolf = new T3.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
const VGLOW = () => MAT.vglow || (MAT.vglow = new T3.MeshBasicMaterial({ vertexColors: true }));
// cartoon outline: back faces pushed out along the normal, drawn in navy
function outlineMat(w = 0.03, col = '#0a0b2a') {
  const k = w + col;
  if (MAT['ol' + k]) return MAT['ol' + k];
  return MAT['ol' + k] = new T3.ShaderMaterial({
    uniforms: { uW: { value: w }, uC: { value: C3(col) } },
    vertexShader: 'uniform float uW; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal); mv.xyz += n * uW; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 uC; void main(){ gl_FragColor = vec4(uC, 1.0); }',
    side: T3.BackSide,
  });
}
function withOutline(mesh, w = 0.03, col) {
  const o = new T3.Mesh(mesh.geometry, outlineMat(w, col)); o.castShadow = false; o.receiveShadow = false; o.raycast = () => {};
  mesh.add(o); return mesh;
}

// ---------- geometry assembly: vertex-coloured parts merged into one mesh ----------
const _m4 = new T3.Matrix4(), _q = new T3.Quaternion(), _e = new T3.Euler(), _s = new T3.Vector3(), _p = new T3.Vector3();
class Parts {
  constructor() { this.list = []; this.glow = []; }
  // geo: a THREE geometry (consumed); hex colour; pos (game coords or three coords), rot (euler deg, three axes), scale
  add(geo, hex, pos, rot, scale, o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (o.flat) { g.deleteAttribute('normal'); g.computeVertexNormals(); }
    _e.set((rot ? rot[0] : 0) * Math.PI / 180, (rot ? rot[1] : 0) * Math.PI / 180, (rot ? rot[2] : 0) * Math.PI / 180);
    _q.setFromEuler(_e); _s.set(...(scale ? (typeof scale === 'number' ? [scale, scale, scale] : scale) : [1, 1, 1])); _p.set(pos[0], pos[1], pos[2]);
    _m4.compose(_p, _q, _s); g.applyMatrix4(_m4);
    if (o.mat) g.applyMatrix4(o.mat);
    const n = g.attributes.position.count, c = new Float32Array(n * 3), L = linRGB(hex);
    const jit = o.jit || 0;
    for (let i = 0; i < n; i++) {
      const k = jit ? 1 + (hash2(i * 7 + this.list.length, n) - 0.5) * jit : 1;
      c[i * 3] = L[0] * k; c[i * 3 + 1] = L[1] * k; c[i * 3 + 2] = L[2] * k;
    }
    g.setAttribute('color', new T3.BufferAttribute(c, 3));
    if (g.attributes.uv) g.deleteAttribute('uv');
    (o.glow ? this.glow : this.list).push(g);
    return g;
  }
  static merge(list) {
    if (!list.length) return null;
    let n = 0; for (const g of list) n += g.attributes.position.count;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), Cc = new Float32Array(n * 3); let o = 0;
    for (const g of list) {
      P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); Cc.set(g.attributes.color.array, o * 3);
      o += g.attributes.position.count; g.dispose();
    }
    const m = new T3.BufferGeometry();
    m.setAttribute('position', new T3.BufferAttribute(P, 3)); m.setAttribute('normal', new T3.BufferAttribute(N, 3)); m.setAttribute('color', new T3.BufferAttribute(Cc, 3));
    m.computeBoundingSphere();
    return m;
  }
  build(o = {}) {
    const grp = new T3.Group();
    const g = Parts.merge(this.list);
    if (g) { const m = new T3.Mesh(g, o.flat ? VCOLF() : VCOL()); m.castShadow = o.cast !== false; m.receiveShadow = true; if (o.outline !== false) withOutline(m, o.ow || 0.028); grp.add(m); }
    const gg = Parts.merge(this.glow);
    if (gg) { const m = new T3.Mesh(gg, VGLOW()); if (o.outline !== false) withOutline(m, o.ow || 0.028); grp.add(m); }
    return grp;
  }
}
// handy primitives (three-space: y up)
const GEO = {
  sph: (r, ws = 14, hs = 10) => new T3.SphereGeometry(r, ws, hs),
  ico: (r, d = 1) => new T3.IcosahedronGeometry(r, d),
  cyl: (r0, r1, h, s = 12) => new T3.CylinderGeometry(r0, r1, h, s),
  cone: (r, h, s = 12) => new T3.ConeGeometry(r, h, s),
  box: (w, h, d) => new T3.BoxGeometry(w, h, d),
  tor: (r, t, rs = 8, ts = 20) => new T3.TorusGeometry(r, t, rs, ts),
  cap: (r, l, cs = 6, rs = 12) => new T3.CapsuleGeometry(r, l, cs, rs),
};
// game (x,y,z) -> three position array
const P3 = (x, y, z) => [x, z, -y];

// ---------- sky ----------
function skyTexture(top, mid, bot) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, top); gr.addColorStop(0.55, mid); gr.addColorStop(1, bot);
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; return t;
}
function cloudPuff(scale = 1, col = '#ffffff') {
  const P = new Parts();
  const lumps = [[0, 0, 0, 1], [0.9, -0.15, 0.1, 0.75], [-0.85, -0.2, 0.05, 0.7], [0.35, 0.35, -0.1, 0.72], [-0.35, 0.3, 0.2, 0.62], [1.5, -0.35, 0, 0.5], [-1.45, -0.4, 0, 0.48]];
  for (const [x, y, z, r] of lumps) P.add(GEO.ico(r * scale, 2), col, [x * scale, y * scale, z * scale], null, [1, 0.78, 0.9]);
  const g = P.build({ outline: false, cast: false });
  g.traverse(o => { if (o.isMesh) { o.material = MAT.cloud || (MAT.cloud = new T3.MeshLambertMaterial({ vertexColors: true, emissive: C3('#5d6f86'), emissiveIntensity: 0.55 })); o.castShadow = false; o.receiveShadow = false; } });
  return g;
}
