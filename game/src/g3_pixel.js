'use strict';
// =====================================================================================
//  3D pixel look: the same scenes, golfers and layout, rendered to a small pixel grid with
//  stepped light, real shadows, outlines, foliage detail and springy secondary motion.
// =====================================================================================
const PX = { k: 2, leaves: true, ss: 2, off: false };   // ss = samples per art pixel along each axis; off = classic renderer (fallback)
// k = art pixels per logical unit (180 x 320 units)
UIK = PX.k;
const fit0 = fit, fit3D0 = fit3D;
fit = function () {
  if (PX.off) { fit0(); PX.k = UIK; return; }
  const s = Math.min(innerWidth / W, innerHeight / H), dpr = Math.min(3, window.devicePixelRatio || 1);
  cv.width = W * PX.k; cv.height = H * PX.k; UIK = PX.k;
  const cw = Math.round(W * s), ch = Math.round(H * s);
  cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
  const wr = document.getElementById('wrap'); if (wr) { wr.style.width = cv.style.width; wr.style.height = cv.style.height; }
  PX.ow = Math.round(cw * dpr); PX.oh = Math.round(ch * dpr);
  if (R3.ok) fit3D();
};
fit3D = function () { if (!R3.ok) return; if (PX.off) { fit3D0(); return; } R3.rd.setPixelRatio(1); R3.rd.setSize(PX.ow, PX.oh, false); R3.canvas.style.width = cv.style.width; R3.canvas.style.height = cv.style.height; R3.pxScale = PX.k; };
addEventListener('resize', () => fit());

// ---------- stepped light ----------
{
  const band = `
  float pxBand(float d){ vec2 q = mod(floor(gl_FragCoord.xy * 0.5), 2.0); float di = (q.x == q.y ? 0.5 * q.x : 0.75 - 0.5 * q.x * 0.0) - 0.375;
    float x = d * 4.0 + di * 0.22; return clamp((floor(x) + smoothstep(0.42, 0.58, fract(x))) / 4.0, 0.0, 1.0); }
  float pxSoft(float d){ return 0.20 + 0.34 * smoothstep(0.06, 0.13, d) + 0.30 * smoothstep(0.36, 0.44, d) + 0.16 * smoothstep(0.74, 0.80, d); }
  `, SCk = T3.ShaderChunk, find = 'saturate( dot( geometryNormal, directLight.direction ) )';
  for (const k of ['lights_lambert_pars_fragment', 'lights_physical_pars_fragment']) SCk[k] = band + SCk[k].replace('reflectedLight.directSpecular += irradiance * BRDF_GGX(', 'reflectedLight.directSpecular += 0.0 * irradiance * BRDF_GGX(').replace(find, (k[7] === 'l' ? 'pxBand' : 'pxSoft') + '( saturate( dot( geometryNormal, directLight.direction ) ) )');
}

// ---------- foliage: leaf clusters on every canopy, blades in the rough ----------
const LEAFMAT = () => {
  if (MAT.leafpx) return MAT.leafpx;
  const m = MAT.leafpx = new T3.MeshLambertMaterial();
  m.onBeforeCompile = s => { s.uniforms.uT = SHADER_TIME; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <project_vertex>', PX.sway + '\n#include <project_vertex>'); };
  return m;
};
PX.sway = `
#ifdef USE_INSTANCING
  { vec3 ip = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xyz; float g = sin(uT * 1.3 + ip.x * 0.35 + ip.z * 0.2) * 0.5 + 0.5; transformed.x += 0.22 * g * sin(uT * 4.2 + ip.x * 1.7 + ip.y * 2.0); transformed.y += 0.16 * g * cos(uT * 3.4 + ip.z * 2.1); }
#endif`;
let LEAFGEO = null, BLADEGEO = null;
function leafGeo() {
  if (LEAFGEO) return LEAFGEO;
  const g = new T3.OctahedronGeometry(1, 0), p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const v = new T3.Vector3().fromBufferAttribute(p, i); const q = v.clone().multiplyScalar(0.55).add(new T3.Vector3(0, 0.85, 0)).normalize(); n.setXYZ(i, q.x, q.y, q.z); p.setXYZ(i, v.x, v.y * 0.5, v.z); }
  g.deleteAttribute('uv'); return LEAFGEO = g;
}
{
  const add0 = Parts.prototype.add, build0 = Parts.prototype.build;
  Parts.prototype.add = function (geo, hex, pos, rot, scale, o = {}) {
    if (geo.type === 'IcosahedronGeometry' && geo.parameters.detail === 1 && !o.flat) (this.can = this.can || []).push([geo.parameters.radius, hex, pos.slice(), Array.isArray(scale) ? scale.slice() : [1, 1, 1]]);
    return add0.call(this, geo, hex, pos, rot, scale, o);
  };
  Parts.prototype.build = function (o) {
    const grp = build0.call(this, o);
    if (PX.leaves && this.can && this.can.length) {
      const M = [], Cc = [], up = new T3.Vector3(0, 1, 0), m = new T3.Matrix4(), q = new T3.Quaternion(), q2 = new T3.Quaternion(), c = new T3.Color();
      this.can.forEach(([r, hex, p, sc], ci) => {
        const n = Math.round(95 * r * r / 0.2), base = C3(hex);
        for (let i = 0; i < n; i++) {
          const y = 1 - 2 * (i + 0.5) / n, a = i * 2.39996 + ci, s = Math.sqrt(1 - y * y), u = new T3.Vector3(Math.cos(a) * s, y, Math.sin(a) * s);
          if (u.dot(_cdir) < -0.15 || u.y < -0.6) continue;
          const h1 = hash2(i * 3 + ci * 97, 11), h2 = hash2(i * 5 + ci * 31, 7), k = 0.97 + 0.07 * h1;
          q.setFromUnitVectors(up, u); q2.setFromAxisAngle(up, h2 * 6.28); q.multiply(q2);
          const R = 0.075 + 0.05 * h1; m.compose(new T3.Vector3(p[0] + u.x * r * sc[0] * k, p[1] + u.y * r * sc[1] * k, p[2] + u.z * r * sc[2] * k), q, new T3.Vector3(R, R, R * 1.25));
          M.push(m.clone()); c.copy(base).multiplyScalar(0.82 + 0.42 * h2); c.r *= 0.9 + 0.45 * h1; Cc.push(c.clone());
        }
      });
      const im = new T3.InstancedMesh(leafGeo(), LEAFMAT(), M.length); M.forEach((x, i) => { im.setMatrixAt(i, x); im.setColorAt(i, Cc[i]); });
      im.frustumCulled = false; im.receiveShadow = true; im.castShadow = false; im.userData.pid = 0.5; grp.add(im);
    }
    return grp;
  };
  const bc0 = buildCourse3D;
  buildCourse3D = function (h) {
    const root = bc0(h); if (!PX.leaves) return root;
    const C = courseCtx(h), ter = root.children[0], im = ter.material.map.image, d = im.getContext('2d').getImageData(0, 0, im.width, im.height).data;
    const M = [], Cc = [], m = new T3.Matrix4(), c = new T3.Color(), step = 0.135;
    let k = 0;
    for (let y = C.Y0; y < C.Y1; y += step) for (let x = C.X0; x < C.X1; x += step) {
      k++; const r1 = hash2(k, 1), r2 = hash2(k, 2), r3 = hash2(k, 3), px = x + (r1 - 0.5) * step * 1.6, py = y + (r2 - 0.5) * step * 1.6, code = C.vote(px, py);
      if (code > 1 || C.insideW(px, py) < 0.9 || (code === 0 && r3 > 0.055)) continue;
      if (code === 1 && r3 > 0.8) continue;
      const tx = Math.min(im.width - 1, Math.max(0, Math.floor((px - C.X0) / (C.X1 - C.X0) * im.width))), ty = Math.min(im.height - 1, Math.max(0, Math.floor((1 - (py - C.Y0) / (C.Y1 - C.Y0)) * im.height))), o = (ty * im.width + tx) * 4;
      const patch = vnoise(px * 0.9 + 40, py * 0.9), hh = code ? 0.12 + 0.13 * hash2(k, 4) * (0.5 + patch) : 0.07;
      m.makeScale(code ? 0.032 : 0.026, hh, 1); m.elements[4] = (hash2(k, 5) - 0.5) * 0.12; m.setPosition(px, C.vz(px, py), -py); M.push(m.clone());
      c.setRGB(S2L(d[o]), S2L(d[o + 1]), S2L(d[o + 2])); const f = code ? 0.72 + 0.75 * hash2(k, 6) * (0.55 + patch * 0.9) : 1.16; c.multiplyScalar(f); if (code) c.r *= 1 + 0.5 * patch * hash2(k, 7); Cc.push(c.clone());
    }
    if (!BLADEGEO) { BLADEGEO = new T3.BufferGeometry(); BLADEGEO.setAttribute('position', new T3.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 0, 1, 0], 3)); BLADEGEO.setAttribute('normal', new T3.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); }
    if (M.length) { const b = new T3.InstancedMesh(BLADEGEO, MAT.blade || (MAT.blade = new T3.MeshLambertMaterial({ side: T3.FrontSide })), M.length); M.forEach((x, i) => { b.setMatrixAt(i, x); b.setColorAt(i, Cc[i]); }); b.frustumCulled = false; b.receiveShadow = true; b.userData.noedge = true; b.renderOrder = 1; root.add(b); }
    return root;
  };
  const wt0 = worldThumb; worldThumb = function (i) { PX.leaves = false; try { return wt0(i); } finally { PX.leaves = true; } };
}

// ---------- pixel pipeline ----------
const init3D0 = init3D;
init3D = function () {
  if (R3.ok) return true; if (!init3D0()) return false;
  const rd = R3.rd, w = W * PX.k, h = H * PX.k;
  // no float render targets on this device: keep the classic renderer
  if (!rd.capabilities.isWebGL2 || !(rd.extensions.has('EXT_color_buffer_float') || rd.extensions.has('EXT_color_buffer_half_float'))) { PX.off = true; fit(); return true; }
  PX.A = new T3.WebGLRenderTarget(w * 2, h * 2, { type: T3.HalfFloatType, minFilter: T3.NearestFilter, magFilter: T3.NearestFilter });
  PX.B = new T3.WebGLRenderTarget(w * 2, h * 2, { type: T3.HalfFloatType, minFilter: T3.NearestFilter, magFilter: T3.NearestFilter });
  PX.C = new T3.WebGLRenderTarget(w, h, { minFilter: T3.LinearFilter, magFilter: T3.LinearFilter, depthBuffer: false });
  PX.nd = new T3.ShaderMaterial({
    uniforms: { uId: { value: 0 }, uT: SHADER_TIME }, side: T3.DoubleSide,
    vertexShader: `uniform float uT; varying vec3 vN; varying float vZ; void main(){ vec3 transformed = position; vec3 n = normal;
      #ifdef USE_INSTANCING
        n = mat3(instanceMatrix) * n;
      #endif
      ${PX.sway}
      vec4 mv = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        mv = instanceMatrix * mv;
      #endif
      mv = modelViewMatrix * mv; vN = normalize(normalMatrix * n); vZ = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: 'uniform float uId; varying vec3 vN; varying float vZ; void main(){ vec3 n = normalize(vN); gl_FragColor = vec4(n.xy, vZ, uId + 0.01); }',
  });
  PX.ui = new T3.CanvasTexture(cv); PX.ui.minFilter = PX.ui.magFilter = T3.NearestFilter; PX.ui.generateMipmaps = false; PX.ui.premultiplyAlpha = false;
  const vs = 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  PX.comp = new T3.ShaderMaterial({
    uniforms: { tA: { value: PX.A.texture }, tB: { value: PX.B.texture }, tU: { value: PX.ui }, uR: { value: new T3.Vector2(w, h) }, uK: { value: PX.ss } }, vertexShader: vs, depthTest: false, depthWrite: false,
    fragmentShader: `precision highp float; uniform sampler2D tA; uniform sampler2D tB; uniform sampler2D tU; uniform vec2 uR; uniform int uK; varying vec2 vU;
      vec3 toS(vec3 c){ c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(0.41666)) - 0.055, step(0.0031308, c)); }
      vec4 B(ivec2 p){ return texelFetch(tB, clamp(p, ivec2(0), ivec2(uR) - 1) * uK, 0); }
      float Dz(ivec2 p){ vec4 b = B(p); return b.a < 0.005 ? 300.0 : b.z; }
      float bay(ivec2 p){ int x = p.x & 3, y = p.y & 3; int a = (x ^ y) & 1, b = (x ^ y) >> 1; return (float(a * 8 + (y & 1) * 4 + b * 2 + (y >> 1)) + 0.5) / 16.0; }
      void main(){
        ivec2 p = ivec2(gl_FragCoord.xy), q = p * uK, ox = ivec2(uK - 1, 0), oy = ivec2(0, uK - 1);
        vec3 a0 = toS(texelFetch(tA, q, 0).rgb), a1 = toS(texelFetch(tA, q + ox, 0).rgb), a2 = toS(texelFetch(tA, q + oy, 0).rgb), a3 = toS(texelFetch(tA, q + ox + oy, 0).rgb);
        float i0 = texelFetch(tB, q, 0).a; vec4 w4 = vec4(1.0, step(abs(texelFetch(tB, q + ox, 0).a - i0), 0.05), step(abs(texelFetch(tB, q + oy, 0).a - i0), 0.05), step(abs(texelFetch(tB, q + ox + oy, 0).a - i0), 0.05));
        if (w4.y < 0.5) a1 = a0; if (w4.z < 0.5) a2 = a0; if (w4.w < 0.5) a3 = a0;
        vec3 av = (a0 + a1 + a2 + a3) * 0.25, c = a0; float bd = distance(a0, av);
        float d1 = distance(a1, av), d2 = distance(a2, av), d3 = distance(a3, av);
        if (d1 < bd) { bd = d1; c = a1; } if (d2 < bd) { bd = d2; c = a2; } if (d3 < bd) { bd = d3; c = a3; }
        if (max(max(distance(a0, av), d1), max(d2, d3)) < 0.16) c = av;
        vec4 b = B(p); float z = Dz(p), id = b.a - 0.01;
        // contact shade from the depth of the neighbourhood
        float oc = 0.0;
        for (int i = 0; i < 8; i++) { float an = float(i) * 0.785 + 0.3; vec2 dr = vec2(cos(an), sin(an)); float d5 = z - Dz(p + ivec2(dr * 3.0)); float d9 = z - Dz(p + ivec2(dr * 7.0)); oc += smoothstep(0.12, 0.35, d5) * step(d5, 1.6) + 0.6 * smoothstep(0.3, 0.7, d9) * step(d9, 2.0); }
        if (b.a > 0.005) c *= mix(vec3(1.0), vec3(0.62, 0.62, 0.80), clamp(oc / 9.0, 0.0, 1.0));
        ivec2 N[4]; N[0] = ivec2(0, 1); N[1] = ivec2(-1, 0); N[2] = ivec2(0, -1); N[3] = ivec2(1, 0);
        float outer = 0.0, inner = 0.0, chr = 0.0, hi = 0.0; vec3 lit = normalize(vec3(-0.55, 0.6, 0.6)), n = vec3(b.xy, sqrt(max(0.0, 1.0 - dot(b.xy, b.xy))));
        for (int i = 0; i < 4; i++) {
          vec4 e = B(p + N[i]); float ez = Dz(p + N[i]), dz = ez - z, ei = e.a - 0.01;
          if (id < 0.9 && ei > 0.9 && dz < 0.05) chr = 1.0;
          if (dz > (id > 0.9 ? 0.06 + 0.05 * sqrt(max(0.0, 1.0 - n.z * n.z)) / max(n.z, 0.10) : id > 0.4 ? 0.34 : 0.26)) { if (id > 0.9 && ei > 0.9) inner = 1.0; else outer = 1.0; }
          vec3 en = vec3(e.xy, sqrt(max(0.0, 1.0 - dot(e.xy, e.xy))));
          if (abs(dz) < 0.12 && dot(n, en) < 0.86 && dot(n, lit) > dot(en, lit) && (i < 2)) hi = 1.0;
        }
        if (id > 0.9) { if (inner > 0.5) c *= vec3(0.50, 0.46, 0.62); else { float rim = step(0.88, dot(n, normalize(vec3(-0.62, 0.74, 0.12)))); c = mix(c, c + (1.0 - c) * 0.40, rim); float sp = pow(max(0.0, dot(n, normalize(vec3(-0.34, 0.46, 0.82)))), 60.0); c = mix(c, vec3(1.0), step(0.70, sp) * 0.45); } }
        else if (outer > 0.5 && b.a > 0.005) c *= id > 0.4 ? vec3(0.42, 0.50, 0.55) : vec3(0.50, 0.46, 0.60);
        else if (hi > 0.5 && id < 0.4) c = mix(c, c + (1.0 - c) * 0.38, 0.8);
        // limited palette: stepped value, cool shadows, a touch of ordered dither
        float L = max(max(c.r, c.g), c.b) + 1e-4, st = 15.0, Lq = floor(L * st + 0.5 + (bay(p) - 0.5) * 0.24) / st;
        c *= Lq / L; float g = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(g), c, 1.14); c = mix(c, c * vec3(0.90, 0.94, 1.12), smoothstep(0.55, 0.15, g) * 0.8);
        c = floor(clamp(c, 0.0, 1.0) * 31.0 + 0.5) / 31.0;
        if (chr > 0.5) c = vec3(0.13, 0.12, 0.23);
        // the UI layer: soft edges snap to whole pixels, even washes (dimmed backgrounds, flashes) keep their strength
        vec4 u = texelFetch(tU, ivec2(p.x, p.y), 0); float a = u.a, ev = 1.0;
        for (int i = 0; i < 4; i++) ev *= step(abs(texelFetch(tU, clamp(p + N[i], ivec2(0), ivec2(uR) - 1), 0).a - a), 0.02);
        if (ev < 0.5) a = a > 0.62 ? 1.0 : a > 0.2 ? 0.34 : 0.0;
        if (id > 0.9 && a < 0.62 && min(u.r, min(u.g, u.b)) > 0.7) a = 0.0;      // slope arrows stay off the golfers
        c = mix(c, floor(u.rgb * 31.0 + 0.5) / 31.0, a);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  PX.blit = new T3.ShaderMaterial({
    uniforms: { t: { value: PX.C.texture }, uR: { value: new T3.Vector2(w, h) }, uS: { value: 2 } }, vertexShader: vs, depthTest: false, depthWrite: false,
    fragmentShader: 'uniform sampler2D t; uniform vec2 uR; uniform float uS; varying vec2 vU; void main(){ vec2 x = vU * uR, f = floor(x - 0.5) + 0.5, d = x - f; d = clamp((d - 0.5) * uS + 0.5, 0.0, 1.0); gl_FragColor = vec4(texture2D(t, (f + d) / uR).rgb, 1.0); }',
  });
  PX.qs = new T3.Scene(); PX.q = new T3.Mesh(new T3.PlaneGeometry(2, 2), PX.comp); PX.q.frustumCulled = false; PX.qs.add(PX.q); PX.qc = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  PX.r0 = rd.render.bind(rd); rd.render = pxScene; fit3D();
  cv.style.opacity = 0;             // the UI canvas is drawn by the final pass; it still takes the touches
  rd.debug.onShaderError = () => pxOff();
  return true;
};
function pxOff() {                    // back to the classic renderer, mid-game if needed
  if (PX.off) return; PX.off = true; console.warn('pixel look unavailable, using the classic renderer');
  R3.rd.setRenderTarget(null); R3.rd.setClearColor(0x9fd6ff, 1); R3.rd.shadowMap.autoUpdate = true; R3.rd.render = PX.r0; cv.style.opacity = 1;
  for (const S of [SC.play, SC.menu]) if (S) S.scene.traverse(o => { o.layers.set(0); if (o.isMesh && o.material.isShaderMaterial && o.material.uniforms.uW) o.visible = true; });
  fit();
}
// slower phones: first refresh shadows every third frame, then drop supersampling, then the extra leaves
function pxPace() {
  const nw = performance.now(), el = nw - (PX.lt || nw); PX.lt = nw; if (el > 0 && el < 200) PX.ms = (PX.ms || 16) * 0.97 + el * 0.03;
  PX.n = (PX.n || 0) + 1; PX.lv = PX.lv || 0;
  if (PX.n < 150 || PX.ms < 27 || PX.lv > 2) return;
  PX.lv++; PX.n = 0; PX.ms = 16;
  if (PX.lv === 2) { PX.ss = 1; PX.A.setSize(W * PX.k, H * PX.k); PX.B.setSize(W * PX.k, H * PX.k); PX.comp.uniforms.uK.value = 1; }
}
function pidHook(id) { return function (r, s, c, g, m) { if (m === PX.nd) { m.uniforms.uId.value = id; m.uniformsNeedUpdate = true; } }; }
const PID = {};
function tag(o, chr) {
  if (o.userData.pxchar) chr = true;
  if (o.isPoints || o.isLine) o.layers.set(1);
  if (o.isMesh) {
    const m = o.material;
    if (m.isShaderMaterial && m.uniforms.uW) { o.visible = false; return; }
    const A = SC.play && SC.play.actors;
    if (A && m === A.ghostOl) { o.visible = false; return; }
    if (A && m === A.ghostMat && !m.userData.px) { m.userData.px = 1; m.depthTest = true; m.depthFunc = T3.GreaterDepth; m.opacity = 0.55; m.needsUpdate = true; }     // the ball shows through whatever hides it
    if (o.isInstancedMesh && o.userData.pid && PX.lv > 2) { o.visible = false; return; }
    const soft = m.transparent || o.userData.noedge || o.geometry.type === 'CircleGeometry' || o.geometry.type === 'RingGeometry' || o.geometry.type === 'ShapeGeometry';
    o.layers.set(soft ? 1 : 0);
    if (!o.userData.pxh) { o.userData.pxh = 1; const id = o.userData.pid || (chr || o.geometry === (SC.play && SC.play.actors && SC.play.actors.ballGeo) ? 1 : 0); o.onBeforeRender = PID[id] || (PID[id] = pidHook(id)); }
  }
  for (const k of o.children) tag(k, chr);
}
function pxScene(scene, cam) {
  const rd = R3.rd; tag(scene, false);
  pxPace(); PX.f = (PX.f || 0) + 1;
  cam.layers.enable(1); rd.shadowMap.autoUpdate = !(PX.lv && PX.f % 3); rd.setRenderTarget(PX.A); rd.clear(); PX.r0(scene, cam);
  cam.layers.set(0); const bg = scene.background; scene.background = null; scene.overrideMaterial = PX.nd; rd.shadowMap.autoUpdate = false;
  rd.setRenderTarget(PX.B); rd.setClearColor(0x000000, 0); rd.clear(); PX.r0(scene, cam);
  scene.background = bg; scene.overrideMaterial = null; rd.setRenderTarget(null); PX.fresh = true;
}
present = function () {
  if (!R3.ok || PX.off) return; const rd = R3.rd; PX.ui.needsUpdate = true;
  PX.q.material = PX.comp; rd.setRenderTarget(PX.C); PX.r0(PX.qs, PX.qc);
  PX.blit.uniforms.uS.value = Math.max(1, PX.ow / (W * PX.k)); PX.q.material = PX.blit; rd.setRenderTarget(null); PX.r0(PX.qs, PX.qc);
};
// camera moves in whole art pixels so nothing shimmers while panning
{
  const s0 = syncCam, m0 = menuCam;
  syncCam = function (cam, a, b, z = 1) { const g = PX.k * z, r = v => Math.round(v * g) / g, x = CAM.x, y = CAM.y; CAM.x = r(x); CAM.y = r(y); const t = s0(cam, a, b, z); CAM.x = x; CAM.y = y; return t; };
  menuCam = function (cam, tx, ty, zoom) { const u = 1 / (20 * zoom * PX.k), v = u / SIN; m0(cam, Math.round(tx / u) * u, Math.round(ty / v) * v, zoom); };
}

// ---------- jiggle: every soft part of a golfer hangs on a spring ----------
const _jp = new T3.Vector3(), _jq = new T3.Quaternion();
class Spring { constructor(k, c) { this.k = k; this.c = c; this.x = 0; this.v = 0; } step(a, dt) { this.v += (a - this.k * this.x - this.c * this.v) * dt; this.x = clamp(this.x + this.v * dt, -1, 1); return this.x; } }
{
  const ap0 = Char3D.prototype.apply;
  Char3D.prototype.jigInit = function () {
    this.root.userData.pxchar = true;
    const S = (k, c) => [new Spring(k, c), new Spring(k, c), new Spring(k, c)];
    this.jg = { t: performance.now(), p: null, v: new T3.Vector3(), head: S(170, 5.5), acc: S(260, 4.2), body: new Spring(210, 5), belly: new Spring(150, 4.2), parts: [] };
    this.J.head.children.forEach((m, i) => { if (i > 0) this.jg.parts.push([m, m.position.clone(), m.scale.clone(), m.rotation.clone(), m.position.y > 1.05 ? 1.7 : 1]); });
    this.jg.b0 = this.belly.scale.clone(); this.jg.s0 = this.J.shorts.scale.clone();
  };
  Char3D.prototype.poke = function (px = 0, f = 1) { const j = this.jg; if (!j) return; j.head[0].v += (px || (Math.random() - 0.5)) * 7 * f; j.head[1].v -= 6.5 * f; j.acc[1].v -= 9 * f; j.acc[0].v += (px || 0.5) * 8 * f; j.body.v -= 5.5 * f; j.belly.v += 6 * f; };
  Char3D.prototype.apply = function (P) {
    ap0.call(this, P); if (!this.jg) this.jigInit();
    const j = this.jg, J = this.J, now = performance.now(); let dt = (now - j.t) / 1000; if (PX.fixDt) dt = PX.fixDt; else if (dt < 0.002) dt = 0; j.t = now;
    this.yawG.updateWorldMatrix(true, true);
    _jp.copy(J.head.position).applyMatrix4(J.torso.matrixWorld); _jq.setFromRotationMatrix(this.yawG.matrixWorld).invert();
    if (dt > 0) {
      if (!j.p || dt > 0.25 || _jp.distanceTo(j.p) > 1.2) { j.p = _jp.clone(); j.v.set(0, 0, 0); }
      const v = _jp.clone().sub(j.p).divideScalar(dt), a = v.clone().sub(j.v).divideScalar(dt).applyQuaternion(_jq).clampLength(0, 60); j.p.copy(_jp); j.v.copy(v);
      const n = Math.max(1, Math.ceil(dt / 0.008)), h = Math.min(dt, 0.1) / n;
      for (let i = 0; i < n; i++) {
        j.head[0].step(-a.x * 2.2, h); j.head[1].step(-a.y * 1.6, h); j.head[2].step(-a.z * 2.2, h);
        j.acc[0].step(-a.x * 3.6 - j.head[0].v * 6, h); j.acc[1].step(-a.y * 2.6 - j.head[1].v * 5, h); j.acc[2].step(-a.z * 3.6, h);
        j.body.step(-a.y * 1.5, h); j.belly.step(a.y * 1.7, h);
      }
    }
    const hx = clamp(j.head[0].x, -0.34, 0.34), hy = clamp(j.head[1].x, -0.18, 0.15), hz = clamp(j.head[2].x, -0.3, 0.3);
    J.head.rotation.z -= hx; J.head.rotation.x += hz; J.head.scale.set(1 - hy * 0.7, 1 + hy, 1 - hy * 0.7);
    const ax = clamp(j.acc[0].x, -0.4, 0.4), ay = clamp(j.acc[1].x, -0.35, 0.35), az = clamp(j.acc[2].x, -0.4, 0.4);
    for (const [m, p, s, r, f] of j.parts) { m.position.set(p.x + ax * 0.16 * f, p.y + ay * 0.22 * f, p.z + az * 0.16 * f); m.scale.set(s.x * (1 - ay * 0.35), s.y * (1 + ay * 0.55), s.z * (1 - ay * 0.35)); m.rotation.set(r.x + az * 0.35 * f, r.y, r.z - ax * 0.45 * f); }
    const b = clamp(j.belly.x, -0.24, 0.24), y = clamp(j.body.x, -0.16, 0.16);
    this.belly.scale.set(j.b0.x * (1 + b), j.b0.y * (1 - b * 0.7), j.b0.z * (1 + b * 1.2)); J.shorts.scale.set(1 + b * 0.8, 1 - b * 0.5, 1 + b * 0.9);
    this.yawG.scale.set(1 - y * 0.55, 1 + y, 1 - y * 0.55);
  };
}

// ---------- jiggly buttons ----------
UI.jig = {}; let _pp = null;
{
  const b0 = button, bu0 = beginUI;
  beginUI = function () { if (_pp && !UI.press) UI.jig[_pp] = G.t; _pp = UI.press; bu0(); };
  button = function (id, x, y, w, h, label, fn, o) {
    const a = G.t - (UI.jig[id] != null ? UI.jig[id] : -9); let d = 0;
    if (a >= 0 && a < 0.7) d = Math.round(5 * Math.cos(a * 26) * Math.exp(-a * 6.5) * Math.min(1, w / 40)) ; if (UI.press === id) d = 2;
    b0(id, x - d / 2, y + d / 4, w + d, h - d / 2, label, fn, o); const r = UI.rects[UI.rects.length - 1]; r.x = x; r.y = y; r.w = w; r.h = h;
  };
}

// ---------- reaction viewer ----------
const MOVES = [['idle', 'IDLE'], ['walk', 'WALK'], ['swing', 'SWING'], ['cheer', 'CHEER'], ['krump', 'DANCE'], ['moon', 'MOON'], ['flipoff', 'FLIP OFF'], ['facepalm', 'FACEPALM']];
G.toon = { ch: 'mochi', mv: 'krump', yaw: 0.3, t0: 0 };
const toonSound = m => ({ walk: Snd.step, facepalm: Snd.slap, flipoff: Snd.beep, krump: Snd.drums, moon: Snd.whoopee, cheer: Snd.cheer, swing: Snd.swoosh }[m] || Snd.pop)();
function drawToons(dt) {
  menuBackdrop(dt); const T = G.toon;
  bannerTitle('REACTIONS', 6, 'POKE THEM OR SPIN THEM');
  if (T.drag == null) T.yaw += (0.3 - T.yaw) * (1 - Math.exp(-dt * 2));
  const base = 186, t = G.t - T.t0;
  charDraw(T.ch, T.mv, T.mv === 'swing' ? t % 1.7 : G.t, 90, base, 122, { ped: true, yaw: T.yaw });
  UI.rects.push({ id: 'toonpoke', x: 30, y: 40, w: 120, h: 172, fn: () => { const c = portraitChar(T.ch); if (!T.moved) { c.poke(ptr.x < 90 ? 1 : -1, 1.5); Snd.squish(); } } });
  CHAR_IDS.forEach((c, i) => button('t_' + c, 6 + i * 43, 214, 39, 16, CHARS[c].name, () => { T.ch = c; portraitChar(c).poke(0, 1.2); }, { fill: T.ch === c ? CHARS[c].col : '#f0e8d8' }));
  MOVES.forEach(([m, l], i) => button('m_' + m, 6 + (i % 3) * 57.5, 235 + Math.floor(i / 3) * 20, 53, 16, l, () => { T.mv = m; T.t0 = G.t; toonSound(m); }, { fill: T.mv === m ? YEL : '#f0e8d8' }));
  button('tback', 121, 275, 53, 16, 'BACK', () => setState('title'), { fill: MINT });
}
{
  const d0 = window.onPtrDown, m0 = window.onPtrMove, u0 = window.onPtrUp;
  window.onPtrDown = (x, y, h) => { if (G.state === 'toons') { if (h && h.id === 'toonpoke') { G.toon.drag = x; G.toon.moved = false; } return; } d0(x, y, h); };
  window.onPtrMove = (x, y) => { if (G.state === 'toons') { const T = G.toon; if (T.drag != null) { if (Math.abs(x - T.drag) > 1) T.moved = true; T.yaw += (x - T.drag) * 0.035; T.drag = x; } return; } m0(x, y); };
  addEventListener('pointerup', () => { G.toon.drag = null; }); addEventListener('pointercancel', () => { G.toon.drag = null; });
  const st0 = drawTitle; drawTitle = function (dt) { st0(dt); if (G.state === 'title') button('toons', 111, 300, 64, 16, 'REACTIONS', () => setState('toons'), { fill: YEL }); };
}
fit();
