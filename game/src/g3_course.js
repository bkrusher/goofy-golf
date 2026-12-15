'use strict';
// =====================================================================================
//  3D course builder: one hole's JSON -> a floating-island diorama
// =====================================================================================
const PAL3 = {
  classic: { fairA: '#86d46b', fairB: '#76c65d', green: '#aee683', greenB: '#9fdc75', rough: '#58ae55', sand: '#f8df9c', sandB: '#e2bf78', water: '#5ccbf2', waterDeep: '#2b8fd6', lavaA: '#ff8a2a', lavaB: '#ffd25a', mud: '#8e5f3f', ice: '#d6f3ff', bridge: '#c98e57', belt: '#5c627c',
    lip: '#5aa64f', strata: ['#dd9a62', '#c88352', '#e6ab72', '#b36f45', '#8e5638'], rail: { post: '#a86f43', bar: '#d9a066', cap: '#f0c58e', shape: 'box' },
    leaf: '#4fae4c', leaf2: '#86d66a', bark: '#8a5a3c', rock: '#aeacbd', sky: ['#4fa6ee', '#9dd2ff', '#dff2ff'], sun: '#fff0d4', sunI: 2.6, hemiS: '#e8f6ff', hemiG: '#7d8f5c', hemiI: 1.25, fl: ['#ff7aa8', '#ffe15c', '#a58cff', '#ffffff'] },
  shore: { fairA: '#8fda72', fairB: '#7ecd62', green: '#b2e88a', greenB: '#a4df7d', rough: '#5fb35b', sand: '#ffe6a6', sandB: '#ecc884', water: '#45cdee', waterDeep: '#1f9ad8', mud: '#8e5f3f', bridge: '#d29a5c', belt: '#5c627c',
    lip: '#62ae55', strata: ['#e7b17a', '#d39a63', '#f0c08a', '#bf8250', '#9a6540'], rail: { post: '#b9844f', bar: '#e8b97c', cap: '#fbe0b0', shape: 'box' },
    leaf: '#46b058', leaf2: '#7fd56f', bark: '#a0714a', rock: '#c9b8a8', sky: ['#43a9f0', '#9ad6ff', '#e4f6ff'], sun: '#fff2d8', sunI: 2.7, hemiS: '#e8f8ff', hemiG: '#8e9a66', hemiI: 1.3, fl: ['#ff8cb0', '#ffe15c'] },
  frost: { fairA: '#eaf6fd', fairB: '#d9ecf8', green: '#f6fbff', greenB: '#e8f3fb', rough: '#bcd6ea', sand: '#e7e3d6', sandB: '#cfcab8', water: '#5d9ee6', waterDeep: '#2f62b8', ice: '#bfe9fb', mud: '#7b8796', bridge: '#c4a582', belt: '#5c6680',
    lip: '#ffffff', strata: ['#a9c6e8', '#8fb0db', '#bdd6f0', '#7898c8', '#5f7fb4'], rail: { post: '#7fa8dc', bar: '#eef7ff', cap: '#ffffff', shape: 'box' },
    leaf: '#2f8a6a', leaf2: '#49a882', bark: '#7d6250', rock: '#c5d0e0', snow: true, sky: ['#7fb2e6', '#c2def6', '#f2f9ff'], sun: '#f4f8ff', sunI: 2.3, hemiS: '#f2f8ff', hemiG: '#9fb3c8', hemiI: 1.4, fl: ['#ffffff', '#9cc8ff'] },
  spook: { fairA: '#8b6ebb', fairB: '#7d61ac', green: '#a28bcf', greenB: '#957ec3', rough: '#5f4c8a', sand: '#c6a676', sandB: '#a98a5e', water: '#6fe8a8', waterDeep: '#2fae78', mud: '#64466a', bridge: '#7a5a4a', belt: '#4a4060',
    lip: '#4a3c72', strata: ['#5c4a86', '#4d3d73', '#6a5896', '#3f3260', '#2e2448'], rail: { post: '#3b2f58', bar: '#ff9a48', cap: '#ffc27a', shape: 'box' },
    leaf: '#5a4a86', leaf2: '#7a66aa', bark: '#4a3a40', rock: '#8e8cae', sky: ['#1e1640', '#4f3780', '#a07cc4'], sun: '#ffd8b8', sunI: 1.7, hemiS: '#b8a6ff', hemiG: '#3a2c50', hemiI: 1.2, fl: ['#ffa04a', '#c8a0ff'] },
  sugar: { fairA: '#ffc6df', fairB: '#ffb6d4', green: '#ffe2ef', greenB: '#ffd6e8', rough: '#bff0da', sand: '#fff1ba', sandB: '#f3d98a', water: '#8a5a44', waterDeep: '#5e3826', mud: '#93604a', bridge: '#f3c28a', belt: '#ff9cc4',
    lip: '#ffffff', strata: ['#ffe9f3', '#f7a8c8', '#fff0c8', '#f08cb8', '#8a5a44'], rail: { post: '#ff6aa8', bar: '#ffffff', cap: '#ffffff', shape: 'cyl', stripe: '#ffffff' },
    leaf: '#7fdcae', leaf2: '#b0f0cf', bark: '#f3c28a', rock: '#ffd0e4', sky: ['#ff9fd0', '#ffd0e8', '#fff3f9'], sun: '#fff4f8', sunI: 2.4, hemiS: '#fff0f8', hemiG: '#f0b0cc', hemiI: 1.35, fl: ['#ffffff', '#7fe0d0'] },
  magma: { fairA: '#7e646a', fairB: '#70575e', green: '#977b7f', greenB: '#8a6e73', rough: '#5a4652', sand: '#d09c68', sandB: '#ae7e50', water: '#5aa6e6', waterDeep: '#2b6cb8', mud: '#4e3a44', bridge: '#6e5248', belt: '#3c3442', lavaA: '#ff7426', lavaB: '#ffd04a',
    lip: '#5a4652', strata: ['#4a3a44', '#3b2e36', '#5a4650', '#2e2329', '#21181d'], rail: { post: '#2e2329', bar: '#d65a3c', cap: '#ff9a5a', shape: 'box' },
    leaf: '#6a5a5e', leaf2: '#8a787a', bark: '#3a2a2a', rock: '#7d6a72', sky: ['#3a1418', '#9a3a28', '#ffb070'], sun: '#ffd2a0', sunI: 2.2, hemiS: '#ffb88a', hemiG: '#4a2a2a', hemiI: 1.15, fl: ['#ffd04a', '#ff7a3a'] },
  clock: { fairA: '#9db2c8', fairB: '#8ea4bb', green: '#b6c8da', greenB: '#a9bcd0', rough: '#74869e', sand: '#d9c494', sandB: '#bba674', water: '#7a58ac', waterDeep: '#4a2f80', mud: '#5d5a6e', bridge: '#c99f64', belt: '#4a5068',
    lip: '#5f6c86', strata: ['#7c86a2', '#6a7490', '#8c96b0', '#5a6480', '#454e6c'], rail: { post: '#c9a443', bar: '#d4dbea', cap: '#f2d77a', shape: 'cyl' },
    leaf: '#6f9a86', leaf2: '#90b8a4', bark: '#6a5a4a', rock: '#a4acbe', sky: ['#6f96c4', '#b4cae2', '#eaf0f8'], sun: '#fff2dc', sunI: 2.4, hemiS: '#eef3fb', hemiG: '#7a7f90', hemiI: 1.3, fl: ['#ffd45a', '#ff7a7a'] },
  space: { fairA: '#5260b0', fairB: '#4654a1', green: '#6a76c8', greenB: '#5d69bb', rough: '#384282', sand: '#9c86d2', sandB: '#7f69b8', water: '#2a1c64', waterDeep: '#120a36', mud: '#5a3c7a', bridge: '#8a8ab0', belt: '#30305a',
    lip: '#384282', strata: ['#483c8a', '#3b3076', '#5a4c9e', '#2f2664', '#211a4e'], rail: { post: '#17c9b8', bar: '#f25ccc', cap: '#9ffff2', shape: 'cyl', glow: true },
    leaf: '#4bd6c8', leaf2: '#8af0e6', bark: '#3a3070', rock: '#8a86b8', sky: ['#03041a', '#151049', '#382a7c'], sun: '#e8e4ff', sunI: 2.1, hemiS: '#a8a0ff', hemiG: '#2a2050', hemiI: 1.3, fl: ['#ffe07a', '#7af0ff'], stars: true },
  dune: { fairA: '#e8bb7a', fairB: '#dbac6b', green: '#bdd681', greenB: '#afcb74', rough: '#bb8c5c', sand: '#ffecb8', sandB: '#eccd8c', water: '#4ccbd2', waterDeep: '#1f98b0', mud: '#946446', bridge: '#c48a52', belt: '#6a5a50',
    lip: '#c9965f', strata: ['#e2a868', '#cd8f55', '#ecb67a', '#b97c47', '#9a623a'], rail: { post: '#b06a40', bar: '#f2d4a0', cap: '#ffe8c0', shape: 'box' },
    leaf: '#6aa85a', leaf2: '#94c878', bark: '#9a6a42', rock: '#c9a07c', sky: ['#5ab4ee', '#c4e4f6', '#fff2d8'], sun: '#fff0d0', sunI: 2.8, hemiS: '#fff6e6', hemiG: '#b08a5c', hemiI: 1.3, fl: ['#ff8cb0', '#ffe15c'] },
  jungle: { fairA: '#55ba5e', fairB: '#47ab51', green: '#79d173', greenB: '#6bc666', rough: '#2f8b49', sand: '#ead392', sandB: '#ccb070', water: '#3fbcb6', waterDeep: '#1a8a8a', mud: '#7a5a36', bridge: '#9a6a3e', belt: '#4a5a4a',
    lip: '#2f8b49', strata: ['#9c6c47', '#865b3c', '#aa7a51', '#704c32', '#5a3c27'], rail: { post: '#7a5230', bar: '#b2d86a', cap: '#d8f09a', shape: 'box' },
    leaf: '#2e9a50', leaf2: '#5ec464', bark: '#6e4a2e', rock: '#8e9a86', sky: ['#5abce0', '#acdfe8', '#e8f7ef'], sun: '#fff4d8', sunI: 2.5, hemiS: '#e6fff0', hemiG: '#4a6a3a', hemiI: 1.3, fl: ['#ff7a9a', '#ffe15c', '#b08cff'] },
  cloud: { fairA: '#fdf9ff', fairB: '#efe8fb', green: '#e6f2ff', greenB: '#d9e9ff', rough: '#d6ccf2', sand: '#fff0c6', sandB: '#ecd8a0', water: '#9fb6f6', waterDeep: '#6a88e6', mud: '#c4b0e0', bridge: '#f0c8e0', belt: '#bcd2ff',
    lip: '#ffffff', strata: ['#ffffff', '#efeafc', '#ffffff', '#dfd8f4', '#cbc2ea'], rail: { post: '#ffb6dc', bar: '#ffffff', cap: '#ffffff', shape: 'ball' },
    leaf: '#b6d8ff', leaf2: '#e6f2ff', bark: '#e8c8e0', rock: '#e2dcf6', sky: ['#7ea6ff', '#c2d8ff', '#f6f2ff'], sun: '#fffaf4', sunI: 2.3, hemiS: '#ffffff', hemiG: '#c8c0e8', hemiI: 1.5, fl: ['#ffb6dc', '#9cc8ff'] },
};
const CODE = { '.': 0, 'T': 0, 'H': 0, 'r': 1, 'g': 2, 's': 3, '~': 4, 'l': 5, 'm': 6, 'i': 7, 'b': 8, '^': 9, 'v': 9, '<': 12, '>': 12, '#': 10 };
const BASEZ = [0, 0, 0, -0.1, -0.45, -0.4, -0.06, 0, 0, 0, -0.7, 0, 0];
const WATERZ = -0.12, LAVAZ = -0.15;

function worldPal(h) { const w = h.spec.world; const id = w >= 0 && DATA.worlds[w] ? DATA.worlds[w].id : 'classic'; return [id, PAL3[id] || PAL3.classic]; }

// ---------- course context: fast cell codes, smoothed votes, visual heights ----------
function courseCtx(h) {
  if (h.c3) return h.c3;
  const gw = h.gw, gh = h.gh, cs = h.cs, codes = new Uint8Array(gw * gh);
  for (let j = 0; j < gh; j++) { const row = h.rows[gh - 1 - j]; for (let i = 0; i < gw; i++) codes[j * gw + i] = CODE[row[i]] !== undefined ? CODE[row[i]] : 0; }
  const codeAt = (i, j) => (i < 0 || j < 0 || i >= gw || j >= gh) ? 10 : codes[j * gw + i];
  let i0 = 1e9, i1 = -1, j0 = 1e9, j1 = -1;
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) if (codes[j * gw + i] !== 10) { i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j); }
  const X0 = (i0 - 1) * cs, X1 = (i1 + 2) * cs, Y0 = (j0 - 1) * cs, Y1 = (j1 + 2) * cs;
  const _cc = [0, 0, 0, 0], _ww = [0, 0, 0, 0];
  // smoothed material at a point: bilinear vote of the 4 nearest cell centres (rounded shorelines)
  function vote(x, y) {
    const u = x / cs - 0.5, v = y / cs - 0.5, ia = Math.floor(u), ja = Math.floor(v), fx = u - ia, fy = v - ja;
    _cc[0] = codeAt(ia, ja); _cc[1] = codeAt(ia + 1, ja); _cc[2] = codeAt(ia, ja + 1); _cc[3] = codeAt(ia + 1, ja + 1);
    _ww[0] = (1 - fx) * (1 - fy); _ww[1] = fx * (1 - fy); _ww[2] = (1 - fx) * fy; _ww[3] = fx * fy;
    let best = _cc[0], bw = -1;
    for (let a = 0; a < 4; a++) { let s = 0; for (let b = 0; b < 4; b++) if (_cc[b] === _cc[a]) s += _ww[b]; if (s > bw + 1e-6) { bw = s; best = _cc[a]; } }
    return best;
  }
  function insideW(x, y) {          // 0..1: how much of the island is here
    const u = x / cs - 0.5, v = y / cs - 0.5, ia = Math.floor(u), ja = Math.floor(v), fx = u - ia, fy = v - ja;
    return (codeAt(ia, ja) !== 10) * (1 - fx) * (1 - fy) + (codeAt(ia + 1, ja) !== 10) * fx * (1 - fy) + (codeAt(ia, ja + 1) !== 10) * (1 - fx) * fy + (codeAt(ia + 1, ja + 1) !== 10) * fx * fy;
  }
  function baseZ(x, y) {            // sunk sand / water beds, averaged over island cells only
    const u = x / cs - 0.5, v = y / cs - 0.5, ia = Math.floor(u), ja = Math.floor(v), fx = u - ia, fy = v - ja;
    const cc = [codeAt(ia, ja), codeAt(ia + 1, ja), codeAt(ia, ja + 1), codeAt(ia + 1, ja + 1)], ww = [(1 - fx) * (1 - fy), fx * (1 - fy), (1 - fx) * fy, fx * fy];
    let s = 0, wsum = 0; for (let a = 0; a < 4; a++) if (cc[a] !== 10) { s += BASEZ[cc[a]] * ww[a]; wsum += ww[a]; }
    return wsum > 0 ? s / wsum : 0;
  }
  const vz = (x, y) => gH(h, x, y) + baseZ(x, y);
  return h.c3 = { gw, gh, cs, codes, codeAt, vote, insideW, baseZ, vz, X0, X1, Y0, Y1 };
}
function visH(h, x, y) { return courseCtx(h).vz(x, y); }      // height used to stand things on the ground
function surfH(h, x, y) {         // walkable surface: water/lava sit at their surface level
  const C = courseCtx(h), c = C.vote(x, y);
  if (c === 4) return gH(h, x, y) + WATERZ; if (c === 5) return gH(h, x, y) + LAVAZ;
  return C.vz(x, y);
}

// ---------- ground texture ----------
function groundTexture(h, pal) {
  const C = courseCtx(h), { X0, X1, Y0, Y1, vote } = C;
  let tpu = 32; while ((X1 - X0) * tpu * (Y1 - Y0) * tpu > 1.25e6 && tpu > 12) tpu -= 2;
  const w = Math.ceil((X1 - X0) * tpu), hh = Math.ceil((Y1 - Y0) * tpu);
  const cls = new Uint8Array(w * hh);
  for (let py = 0; py < hh; py++) { const y = Y1 - (py + 0.5) / tpu; for (let px = 0; px < w; px++) cls[py * w + px] = vote(X0 + (px + 0.5) / tpu, y); }
  const cv2 = document.createElement('canvas'); cv2.width = w; cv2.height = hh;
  const g = cv2.getContext('2d'), im = g.createImageData(w, hh), d = im.data;
  const col = {}; for (const k of ['fairA', 'fairB', 'green', 'greenB', 'rough', 'sand', 'sandB', 'waterDeep', 'mud', 'ice', 'bridge', 'belt']) col[k] = hexRGB(pal[k] || PAL3.classic[k]);
  const lavaBed = hexRGB('#6a2210'), lipC = hexRGB(pal.lip);
  const edge = (px, py, c, r) => {
    const a = px - r >= 0 ? cls[py * w + px - r] : 10, b = px + r < w ? cls[py * w + px + r] : 10, e = py - r >= 0 ? cls[(py - r) * w + px] : 10, f = py + r < hh ? cls[(py + r) * w + px] : 10;
    return a !== c || b !== c || e !== c || f !== c;
  };
  const r2 = Math.max(1, Math.round(tpu * 0.07)), r5 = Math.max(2, Math.round(tpu * 0.18)), r9 = Math.max(3, Math.round(tpu * 0.32));
  for (let py = 0; py < hh; py++) {
    const y = Y1 - (py + 0.5) / tpu;
    for (let px = 0; px < w; px++) {
      const k = py * w + px, c = cls[k], x = X0 + (px + 0.5) / tpu;
      let R = 0, Gc = 0, B = 0, f = 1;
      const n1 = vnoise(x * 2.3, y * 2.3), hs = hash2(px, py);
      const set = (rgb, kk = 1) => { R = rgb[0] * kk; Gc = rgb[1] * kk; B = rgb[2] * kk; };
      const mixc = (rgb, t) => { R += (rgb[0] - R) * t; Gc += (rgb[1] - Gc) * t; B += (rgb[2] - B) * t; };
      switch (c) {
        case 0: {   // fairway: big mown checker, soft noise
          const ch = ((Math.floor(x / 2) + Math.floor(y / 2)) & 1) ? col.fairA : col.fairB; set(ch, 0.97 + 0.06 * n1);
          if (edge(px, py, c, r5)) { const nb = cls[k]; mixc(col.rough, 0.0); }
          break; }
        case 1: {   // rough: deeper green, speckled blades
          set(col.rough, 0.9 + 0.16 * n1 + 0.08 * vnoise(x * 7, y * 7));
          if (hs < 0.07) { R *= 0.82; Gc *= 0.84; B *= 0.84; } else if (hs > 0.965) { R *= 1.12; Gc *= 1.12; B *= 1.1; }
          if (edge(px, py, c, r5)) mixc(col.fairB, 0.25);
          break; }
        case 2: {   // green: fine stripes, lighter collar at its edge
          const st = (Math.floor(x / 0.7) & 1) ? col.green : col.greenB; set(st, 0.985 + 0.03 * n1);
          if (edge(px, py, c, r9)) mixc(col.fairA, edge(px, py, c, r5) ? 0.55 : 0.25);
          break; }
        case 3: {   // sand: grainy, darker raked lip
          set(col.sand, 0.95 + 0.07 * vnoise(x * 6, y * 6)); if (hs < 0.06) set(col.sandB, 0.98);
          if (edge(px, py, c, r2)) set(col.sandB, 0.9); else if (edge(px, py, c, r5)) mixc(col.sandB, 0.35);
          break; }
        case 4: set(col.waterDeep, 0.9 + 0.1 * n1); break;
        case 5: set(lavaBed, 0.9 + 0.2 * n1); break;
        case 6: { set(col.mud, 0.9 + 0.15 * n1); if (vnoise(x * 3.1, y * 3.1) > 0.66) { R *= 0.8; Gc *= 0.78; B *= 0.8; } if (hs < 0.02) set(col.mud, 1.25); break; }
        case 7: { set(col.ice, 0.97 + 0.05 * n1); const s = ((x * 1.4 + y * 0.8) % 1 + 1) % 1; if (s < 0.05 || (s > 0.5 && s < 0.53)) mixc([255, 255, 255], 0.65); if (edge(px, py, c, r2)) mixc([255, 255, 255], 0.7); break; }
        case 8: { const pl = Math.floor(y / 0.34); set(col.bridge, 0.88 + 0.22 * hash2(pl, 7)); if (((y / 0.34) % 1 + 1) % 1 < 0.1) { R *= 0.62; Gc *= 0.6; B *= 0.6; } break; }
        case 9: case 12: { set(col.belt, 1); const q = c === 9 ? y : x; if (((q / 0.25) % 1 + 1) % 1 < 0.18) { R *= 1.25; Gc *= 1.25; B *= 1.25; } break; }
        default: set(lipC, 0.85);
      }
      d[k * 4] = R > 255 ? 255 : R; d[k * 4 + 1] = Gc > 255 ? 255 : Gc; d[k * 4 + 2] = B > 255 ? 255 : B; d[k * 4 + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
  const t = new T3.CanvasTexture(cv2); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = T3.LinearMipmapLinearFilter;
  return t;
}

// ---------- terrain mesh ----------
function terrainMesh(h, tex) {
  const C = courseCtx(h), { X0, X1, Y0, Y1, insideW, vz } = C, st = C.cs / 2.5;
  const nx = Math.ceil((X1 - X0) / st), ny = Math.ceil((Y1 - Y0) / st);
  const ins = new Float32Array((nx + 1) * (ny + 1)), pos = new Float32Array((nx + 1) * (ny + 1) * 3), uv = new Float32Array((nx + 1) * (ny + 1) * 2);
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const x = X0 + i * st, y = Y0 + j * st, k = j * (nx + 1) + i, w = insideW(x, y);
    ins[k] = w; const z = w > 0.01 ? vz(x, y) : 0;
    pos[k * 3] = x; pos[k * 3 + 1] = z; pos[k * 3 + 2] = -y;
    uv[k * 2] = (x - X0) / (X1 - X0); uv[k * 2 + 1] = (y - Y0) / (Y1 - Y0);
  }
  const idx = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d2 = c + 1;
    const cw = insideW(X0 + (i + 0.5) * st, Y0 + (j + 0.5) * st);
    if (Math.max(ins[a], ins[b], ins[c], ins[d2], cw) < 0.5) continue;
    idx.push(a, b, c, b, d2, c);
  }
  const geo = new T3.BufferGeometry();
  geo.setAttribute('position', new T3.BufferAttribute(pos, 3)); geo.setAttribute('uv', new T3.BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const m = new T3.Mesh(geo, new T3.MeshLambertMaterial({ map: tex }));
  m.receiveShadow = true; m.castShadow = false;
  return m;
}

// ---------- island outline (marching squares on the cell grid, then rounded) ----------
function islandLoops(h) {
  const C = courseCtx(h), { gw, gh, cs, codeAt } = C;
  const inn = (i, j) => codeAt(i, j) !== 10 ? 1 : 0;
  const segs = [];
  const B = (i, j) => [(i + 1) * cs, (j + 0.5) * cs], Rr = (i, j) => [(i + 1.5) * cs, (j + 1) * cs], Tt = (i, j) => [(i + 1) * cs, (j + 1.5) * cs], L = (i, j) => [(i + 0.5) * cs, (j + 1) * cs];
  const TAB = { 1: [['L', 'B']], 2: [['B', 'R']], 3: [['L', 'R']], 4: [['R', 'T']], 5: [['L', 'B'], ['R', 'T']], 6: [['B', 'T']], 7: [['L', 'T']], 8: [['T', 'L']], 9: [['T', 'B']], 10: [['B', 'R'], ['T', 'L']], 11: [['T', 'R']], 12: [['R', 'L']], 13: [['R', 'B']], 14: [['B', 'L']] };
  const E = { B, R: Rr, T: Tt, L };
  for (let j = -1; j < gh; j++) for (let i = -1; i < gw; i++) {
    const id = inn(i, j) + 2 * inn(i + 1, j) + 4 * inn(i + 1, j + 1) + 8 * inn(i, j + 1);
    const t = TAB[id]; if (!t) continue;
    for (const [a, b] of t) segs.push([E[a](i, j), E[b](i, j)]);
  }
  const key = p => Math.round(p[0] * 100) + ',' + Math.round(p[1] * 100);
  const adj = new Map();
  segs.forEach((s, k) => { for (const p of s) { const kk = key(p); if (!adj.has(kk)) adj.set(kk, []); adj.get(kk).push(k); } });
  const used = new Uint8Array(segs.length), loops = [];
  for (let s0 = 0; s0 < segs.length; s0++) {
    if (used[s0]) continue;
    const loop = [segs[s0][0]]; let cur = segs[s0][1], sk = s0; used[s0] = 1;
    for (let guard = 0; guard < 100000; guard++) {
      loop.push(cur);
      const nb = adj.get(key(cur)).find(k => !used[k]);
      if (nb === undefined) break;
      used[nb] = 1; const s = segs[nb]; cur = key(s[0]) === key(cur) ? s[1] : s[0]; sk = nb;
    }
    if (loop.length > 3 && key(loop[0]) === key(loop[loop.length - 1])) loop.pop();
    if (loop.length >= 4) loops.push(loop);
  }
  // round the stair-steps (Chaikin x2), then resample evenly
  return loops.map(L0 => {
    let P = L0;
    for (let it = 0; it < 2; it++) {
      const Q = [];
      for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; Q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); }
      P = Q;
    }
    const out = []; let acc = 0; const step = 0.2;
    out.push(P[0]);
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], L1 = Math.hypot(b[0] - a[0], b[1] - a[1]);
      let t = step - acc;
      while (t <= L1) { out.push([a[0] + (b[0] - a[0]) * t / L1, a[1] + (b[1] - a[1]) * t / L1]); t += step; }
      acc = L1 - (t - step);
    }
    if (out.length > 2 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) < step * 0.5) out.pop();
    // outward normals
    const N = out.map((p, i) => { const a = out[(i - 1 + out.length) % out.length], b = out[(i + 1) % out.length]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; return [ty / l, -tx / l]; });
    let vin = 0; for (let i = 0; i < out.length; i += 3) if (C.insideW(out[i][0] + N[i][0] * 0.3, out[i][1] + N[i][1] * 0.3) > 0.5) vin++; else vin--;
    if (vin > 0) for (const n of N) { n[0] = -n[0]; n[1] = -n[1]; }
    return { P: out, N };
  });
}

// ---------- cliffs, rails, falls ----------
function cliffMesh(h, loops, pal) {
  const C = courseCtx(h), pos = [], col = [];
  const lip = linRGB(pal.lip), lipD = linRGB(shadeHex(pal.lip, 0.78)), S = pal.strata.map(linRGB);
  const rows = [  // [outward offset, z (rel = relative to top), colour]
    [0.03, 0.02, lip, true], [0.1, -0.13, lip, true], [0.04, -0.3, lipD, true], [0.0, -0.62, S[0]], [-0.04, -0.92, S[1]], [0.02, -1.2, S[2]], [-0.1, -1.5, S[3]], [-0.42, -1.92, S[4]], [-1.05, -2.45, S[4]],
  ];
  loops.forEach((Lp, li) => {
    const n = Lp.P.length, V = [];
    const top = Lp.P.map((p, i) => C.vz(p[0] - Lp.N[i][0] * 0.14, p[1] - Lp.N[i][1] * 0.14));
    for (let i = 0; i < n; i++) {
      const [x, y] = Lp.P[i], [nx, ny] = Lp.N[i], row = [];
      rows.forEach(([o, z, c, rel], r) => {
        const nz = r < 3 ? 0 : (vnoise(i * 0.31 + li * 17, r * 1.7) - 0.5) * 0.34 + (r >= 7 ? (vnoise(i * 0.12, li + r) - 0.5) * 0.9 : 0);
        const zz = rel ? top[i] + z : Math.min(top[i] - 0.3, z - (r >= 6 ? vnoise(i * 0.2, li * 3) * 0.6 : 0));
        row.push([x + nx * (o + nz), y + ny * (o + nz), zz]);
      });
      V.push(row);
    }
    for (let i = 0; i < n; i++) {
      const A = V[i], Bv = V[(i + 1) % n];
      for (let r = 0; r < rows.length - 1; r++) {
        const c = rows[r][2], jit = 0.9 + 0.2 * hash2(i, r + li * 31);
        const q = [A[r], Bv[r], Bv[r + 1], A[r + 1]];
        for (const t of [[0, 2, 1], [0, 3, 2]]) for (const k of t) { const p = q[k]; pos.push(p[0], p[2], -p[1]); col.push(c[0] * jit, c[1] * jit, c[2] * jit); }
      }
    }
  });
  const g = new T3.BufferGeometry();
  g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new T3.Mesh(g, MAT.cliff || (MAT.cliff = new T3.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T3.DoubleSide }))); m.castShadow = true; m.receiveShadow = true;
  return m;
}
function railParts(h, loops, pal, P) {
  const C = courseCtx(h), R = pal.rail;
  loops.forEach(Lp => {
    const n = Lp.P.length, every = 4;          // a post every ~0.8 units
    const posts = [];
    for (let i = 0; i < n; i += every) {
      const [x, y] = Lp.P[i], [nx, ny] = Lp.N[i], z = C.vz(x - nx * 0.16, y - ny * 0.16);
      posts.push([x - nx * 0.02, y - ny * 0.02, z]);
    }
    posts.forEach((p, k) => {
      const [x, y, z] = p, q = posts[(k + 1) % posts.length];
      if (R.shape === 'ball') { P.add(GEO.sph(0.13, 10, 8), R.post, P3(x, y, z + 0.32)); P.add(GEO.cyl(0.05, 0.06, 0.32, 8), R.bar, P3(x, y, z + 0.14)); }
      else if (R.shape === 'cyl') { P.add(GEO.cyl(0.065, 0.075, 0.5, 10), k % 2 && R.stripe ? R.stripe : R.post, P3(x, y, z + 0.21)); P.add(GEO.sph(0.085, 10, 8), R.cap, P3(x, y, z + 0.48), null, null, { glow: !!R.glow }); }
      else { P.add(GEO.box(0.12, 0.52, 0.12), R.post, P3(x, y, z + 0.2), [0, hash2(k, 3) * 40, 0]); P.add(GEO.box(0.15, 0.05, 0.15), R.cap, P3(x, y, z + 0.47), [0, hash2(k, 3) * 40, 0]); }
      const dx = q[0] - x, dy = q[1] - y, L = Math.hypot(dx, dy); if (L > 1.6 || L < 0.05) return;
      const ang = Math.atan2(dy, dx) * 180 / Math.PI, mx = (x + q[0]) / 2, my = (y + q[1]) / 2, mz = (z + q[2]) / 2;
      for (const hz of R.shape === 'ball' ? [0.3] : [0.18, 0.36]) {
        P.add(GEO.box(L + 0.04, 0.065, 0.07), R.bar, P3(mx, my, mz + hz), [0, ang, 0], null, { glow: !!R.glow });
      }
    });
  });
}
function fallsMesh(h, loops, pal) {
  const C = courseCtx(h), W = [], L = [];
  loops.forEach(Lp => {
    const n = Lp.P.length, mark = Lp.P.map((p, i) => { const c = C.vote(p[0] - Lp.N[i][0] * 0.35, p[1] - Lp.N[i][1] * 0.35); return c === 4 ? 1 : c === 5 ? 2 : 0; });
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n; if (!mark[i] || mark[i] !== mark[j]) continue;
      const out = mark[i] === 1 ? W : L, a = Lp.P[i], b = Lp.P[j], na = Lp.N[i], nb = Lp.N[j];
      const za = gH(h, a[0] - na[0] * 0.3, a[1] - na[1] * 0.3) + (mark[i] === 1 ? WATERZ : LAVAZ), zb = gH(h, b[0] - nb[0] * 0.3, b[1] - nb[1] * 0.3) + (mark[i] === 1 ? WATERZ : LAVAZ);
      const A0 = [a[0] + na[0] * 0.14, a[1] + na[1] * 0.14], B0 = [b[0] + nb[0] * 0.14, b[1] + nb[1] * 0.14], bot = -2.3;
      const u0 = i * 0.2, u1 = u0 + 0.2;
      const q = [[A0, za, u0, 0], [B0, zb, u1, 0], [[B0[0] + nb[0] * 0.25, B0[1] + nb[1] * 0.25], bot, u1, 1], [[A0[0] + na[0] * 0.25, A0[1] + na[1] * 0.25], bot, u0, 1]];
      for (const k of [0, 2, 1, 0, 3, 2]) { const [p, z, u, v] = q[k]; out.push(p[0], z, -p[1], u, v * (za - bot)); }
    }
  });
  const mk = (arr, lava) => {
    if (!arr.length) return null;
    const pos = [], uv = []; for (let i = 0; i < arr.length; i += 5) { pos.push(arr[i], arr[i + 1], arr[i + 2]); uv.push(arr[i + 3], arr[i + 4]); }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2));
    const m = new T3.Mesh(g, fallMat(lava ? pal.lavaA || '#ff7a26' : pal.water, lava ? pal.lavaB || '#ffd25a' : '#ffffff', lava));
    m.renderOrder = 2; return m;
  };
  return [mk(W, false), mk(L, true)].filter(Boolean);
}
const SHADER_TIME = { value: 0 };
function fallMat(a, b, lava) {
  return new T3.ShaderMaterial({
    uniforms: { uT: SHADER_TIME, uA: { value: C3(a) }, uB: { value: C3(b) }, uL: { value: lava ? 1 : 0 } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uT; uniform vec3 uA; uniform vec3 uB; uniform float uL; varying vec2 vU;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      void main(){
        float col = floor(vU.x * 9.0);
        float sp = 0.9 + h(vec2(col, 1.0)) * 0.8;
        float s = fract(vU.y * 1.4 - uT * sp + h(vec2(col, 3.0)));
        float streak = smoothstep(0.55, 0.95, s) * (0.6 + 0.4 * h(vec2(col, 5.0)));
        vec3 c = mix(uA, uB, streak * (uL > 0.5 ? 0.8 : 0.7));
        float topFoam = smoothstep(0.25, 0.0, vU.y);
        c = mix(c, uB, topFoam * 0.8);
        float a = (uL > 0.5 ? 0.97 : 0.86) * (1.0 - smoothstep(1.6, 2.3, vU.y));
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: T3.DoubleSide,
  });
}

// ---------- water & lava surfaces ----------
function liquidMesh(h, pal, code) {
  const C = courseCtx(h), { gw, gh, cs, codeAt, X0, X1, Y0, Y1, vote } = C, st = cs / 3;
  // distance (in units) from each liquid cell to the nearest non-liquid cell
  const D = new Float32Array(gw * gh).fill(1e9), q = [];
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { if (codeAt(i, j) !== code) { D[j * gw + i] = 0; q.push(j * gw + i); } }
  for (let qi = 0; qi < q.length; qi++) {
    const k = q[qi], i = k % gw, j = (k / gw) | 0;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= gw || b >= gh) continue; const kk = b * gw + a; if (D[kk] > D[k] + 1) { D[kk] = D[k] + 1; q.push(kk); } }
  }
  const dist = (x, y) => {      // bilinear over cell centres, minus half a cell so the shore is ~0
    const u = x / cs - 0.5, v = y / cs - 0.5, ia = Math.floor(u), ja = Math.floor(v), fx = u - ia, fy = v - ja;
    const g = (i, j) => (i < 0 || j < 0 || i >= gw || j >= gh) ? 0 : D[j * gw + i];
    return Math.max(0, ((g(ia, ja) * (1 - fx) + g(ia + 1, ja) * fx) * (1 - fy) + (g(ia, ja + 1) * (1 - fx) + g(ia + 1, ja + 1) * fx) * fy) * cs - cs * 0.5);
  };
  const pos = [], dd = [], dp = [], zoff = code === 4 ? WATERZ : LAVAZ;
  let any = false;
  for (let y = Y0; y < Y1; y += st) for (let x = X0; x < X1; x += st) {
    const cx = x + st / 2, cy = y + st / 2;
    let hit = false;      // generous coverage: the bank cuts the visible shoreline where it rises above the surface
    for (const [ox, oy] of [[0.5, 0.5], [-0.5, 0.5], [1.5, 0.5], [0.5, -0.5], [0.5, 1.5]]) if (vote(x + st * ox, y + st * oy) === code) { hit = true; break; }
    if (!hit) continue; any = true;
    const pts = [[x, y], [x + st, y], [x + st, y + st], [x, y + st]];
    for (const k of [0, 1, 2, 0, 2, 3]) { const [px, py] = pts[k], sz = gH(h, px, py) + zoff; pos.push(px, sz, -py); dd.push(dist(px, py)); dp.push(sz - C.vz(px, py)); }
  }
  if (!any) return null;
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('aD', new T3.Float32BufferAttribute(dd, 1)); g.setAttribute('aZ', new T3.Float32BufferAttribute(dp, 1));
  const lava = code === 5;
  const mat = new T3.ShaderMaterial({
    uniforms: { uT: SHADER_TIME, uS: { value: C3(lava ? pal.lavaB || '#ffd25a' : pal.water) }, uD: { value: C3(lava ? pal.lavaA || '#ff7a26' : pal.waterDeep) }, uF: { value: C3(lava ? '#fff2a0' : '#ffffff') }, uL: { value: lava ? 1 : 0 } },
    vertexShader: 'attribute float aD; attribute float aZ; varying float vD; varying float vZ; varying vec2 vP; void main(){ vD = aD; vZ = aZ; vP = vec2(position.x, -position.z); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uT; uniform vec3 uS; uniform vec3 uD; uniform vec3 uF; uniform float uL; varying float vD; varying float vZ; varying vec2 vP;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        float d = vD;
        if (uL > 0.5) {
          float cr = n(vP * 1.6 + vec2(uT * 0.15, -uT * 0.1)) * 0.6 + n(vP * 3.7 - vec2(uT * 0.22, 0.0)) * 0.4;
          vec3 c = mix(uD, uS, smoothstep(0.35, 0.75, cr));
          c = mix(c * 0.45, c, smoothstep(0.18, 0.38, cr));
          c = mix(c, uF, smoothstep(0.82, 0.95, cr) * 0.8);
          c = mix(c, uF, smoothstep(0.06, 0.0, vZ) * 0.6);
          gl_FragColor = vec4(c, 1.0);
        } else {
          vec3 c = mix(uS, uD, smoothstep(0.0, 1.4, d));
          float w = n(vP * 1.8 + vec2(uT * 0.25, uT * 0.18)) - n(vP * 1.8 - vec2(uT * 0.2, -uT * 0.3));
          c += 0.07 * w;
          float sh = smoothstep(0.0, 0.3, vZ);
          float ring = smoothstep(0.12, 0.0, abs(fract(sh * 1.6 + d * 0.8 - uT * 0.45) - 0.5) - 0.38) * (1.0 - smoothstep(0.0, 0.8, d));
          float foam = smoothstep(0.07, 0.0, vZ) + ring * 0.5;
          c = mix(c, uF, clamp(foam, 0.0, 1.0) * 0.8);
          float sp = step(0.93, n(vP * 5.0 + vec2(uT * 0.6, uT * 0.4))) * step(0.1, vZ);
          c += sp * 0.35;
          gl_FragColor = vec4(c, 0.92);
        }
        #include <colorspace_fragment>
      }`,
    transparent: !lava, depthWrite: lava,
  });
  const m = new T3.Mesh(g, mat); m.renderOrder = 1; m.receiveShadow = false;
  return m;
}

// ---------- decor ----------
function decorItem(P, kind, x, y, z, opt, pal, k) {
  const r = (a, b) => a + (b - a) * hash2(k * 13 + 1, Math.round(x * 31 + y * 17));
  const yaw = r(0, 360);
  switch (kind) {
    case 'tree': {
      const s = r(0.9, 1.15);
      P.add(GEO.cyl(0.1 * s, 0.16 * s, 0.95 * s, 9), pal.bark, P3(x, y, z + 0.45 * s));
      const lumps = [[0, 0, 1.25, 0.58], [-0.38, 0.05, 1.06, 0.42], [0.4, 0.02, 1.1, 0.44], [0.04, -0.3, 0.98, 0.4], [0.02, 0.3, 1.05, 0.4]];
      lumps.forEach(([dx, dy, dz, rr], i) => P.add(GEO.ico(rr * s, 1), i ? pal.leaf : pal.leaf, P3(x + dx * s, y + dy * s, z + dz * s), [0, yaw, 0], [1, 0.92, 1], { jit: 0.1 }));
      P.add(GEO.ico(0.4 * s, 1), pal.leaf2, P3(x - 0.12 * s, y - 0.1 * s, z + 1.62 * s), null, [1, 0.9, 1]);
      if (hash2(k, 77) < 0.35) for (let a = 0; a < 3; a++) P.add(GEO.sph(0.06, 6, 5), '#ff5a6a', P3(x + Math.cos(a * 2.1 + yaw) * 0.45 * s, y - 0.25 * s + Math.sin(a * 2.1) * 0.2, z + 1.15 * s + a * 0.12));
      break; }
    case 'pine': {
      const s = r(0.9, 1.15);
      P.add(GEO.cyl(0.09, 0.12, 0.45, 8), pal.bark, P3(x, y, z + 0.22));
      [[0.72, 0.62, 0.42], [0.56, 0.6, 0.86], [0.4, 0.56, 1.28], [0.24, 0.42, 1.62]].forEach(([rr, hh, zz], i) => P.add(GEO.cone(rr * s, hh * s, 10), i % 2 ? pal.leaf : shadeHex(pal.leaf, 1.08), P3(x, y, z + zz * s), [0, yaw + i * 17, 0]));
      if (pal.snow) { P.add(GEO.cone(0.26 * s, 0.3 * s, 10), '#ffffff', P3(x, y, z + 1.84 * s)); P.add(GEO.sph(0.3, 8, 6), '#ffffff', P3(x - 0.1, y - 0.3, z + 0.95 * s), null, [1, 0.5, 0.7]); }
      break; }
    case 'palm': {
      const s = r(0.9, 1.1), lean = r(-14, 14);
      let px = x, pz = z;
      for (let i = 0; i < 5; i++) { const zz = z + 0.17 + i * 0.32 * s; const lx = x + Math.sin(i * 0.35) * 0.06 * (lean / 14); P.add(GEO.cyl(0.085 - i * 0.006, 0.1 - i * 0.006, 0.34 * s, 8), i % 2 ? pal.bark : shadeHex(pal.bark, 1.15), P3(lx, y, zz), [0, 0, lean * 0.3 * i / 4]); px = lx; pz = zz; }
      const topZ = z + 1.66 * s, tx = px + Math.sin(lean * Math.PI / 180) * 0.25;
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * 360 + yaw;
        P.add(GEO.sph(0.5, 8, 5), i % 2 ? pal.leaf : pal.leaf2, P3(tx + Math.cos(a * Math.PI / 180) * 0.42, y + Math.sin(a * Math.PI / 180) * 0.42, topZ - 0.1), [0, -a, -24], [1.0, 0.1, 0.24]);
      }
      P.add(GEO.sph(0.09, 7, 5), '#8a5a3a', P3(tx + 0.08, y - 0.1, topZ - 0.18)); P.add(GEO.sph(0.09, 7, 5), '#8a5a3a', P3(tx - 0.08, y - 0.06, topZ - 0.2));
      break; }
    case 'bush': {
      const s = r(0.85, 1.15);
      [[0, 0, 0.42], [-0.32, 0.06, 0.32], [0.34, 0.04, 0.34], [0.05, -0.2, 0.3]].forEach(([dx, dy, rr], i) => P.add(GEO.ico(rr * s, 1), i === 0 ? pal.leaf2 : pal.leaf, P3(x + dx * s, y + dy * s, z + 0.16 + rr * s * 0.35), null, [1, 0.85, 1], { jit: 0.1 }));
      if (hash2(k, 5) < 0.5) for (let a = 0; a < 4; a++) P.add(GEO.sph(0.055, 6, 5), pick(pal.fl || ['#ff7aa8']), P3(x + Math.cos(a * 1.7) * 0.3 * s, y - 0.22 * s, z + 0.35 + Math.sin(a * 2.3) * 0.1));
      break; }
    case 'rock': P.add(GEO.ico(0.36, 0), pal.rock, P3(x, y, z + 0.1), [r(0, 40), yaw, 0], [1.15, 0.6, 0.95], { flat: true }); P.add(GEO.ico(0.18, 0), shadeHex(pal.rock, 0.9), P3(x + 0.32, y - 0.1, z + 0.05), [0, yaw, 0], [1, 0.7, 1], { flat: true }); break;
    case 'boulder': P.add(GEO.ico(0.6, 1), pal.rock, P3(x, y, z + 0.22), [r(0, 30), yaw, 0], [1.1, 0.72, 0.95], { flat: true, jit: 0.08 }); P.add(GEO.ico(0.28, 0), shadeHex(pal.rock, 0.88), P3(x + 0.48, y - 0.15, z + 0.08), [0, yaw, 0], null, { flat: true }); break;
    case 'flower': {
      const c = opt && opt.col ? '#' + opt.col.map(v => v.toString(16).padStart(2, '0')).join('') : pick(pal.fl);
      for (let f = 0; f < 2; f++) {
        const fx = x + (f - 0.5) * 0.2, fy = y + f * 0.1, hz = 0.22 + f * 0.05;
        P.add(GEO.cyl(0.018, 0.018, hz, 4), pal.leaf, P3(fx, fy, z + hz / 2));
        for (let p = 0; p < 5; p++) { const a = p / 5 * Math.PI * 2; P.add(GEO.ico(0.065, 0), c, P3(fx + Math.cos(a) * 0.075, fy + Math.sin(a) * 0.075, z + hz + 0.01), null, [1, 0.55, 1]); }
        P.add(GEO.ico(0.045, 0), '#ffd84a', P3(fx, fy, z + hz + 0.035));
      }
      break; }
    case 'cactus': {
      P.add(GEO.cap(0.2, 0.75, 4, 10), '#4fb262', P3(x, y, z + 0.55));
      P.add(GEO.cap(0.1, 0.25, 4, 8), '#4fb262', P3(x + 0.27, y, z + 0.66), [0, 0, -70]); P.add(GEO.cap(0.1, 0.25, 4, 8), '#4fb262', P3(x + 0.38, y, z + 0.86));
      P.add(GEO.cap(0.09, 0.2, 4, 8), '#4fb262', P3(x - 0.25, y, z + 0.5), [0, 0, 70]); P.add(GEO.cap(0.09, 0.18, 4, 8), '#4fb262', P3(x - 0.34, y, z + 0.66));
      P.add(GEO.sph(0.07, 6, 5), '#ff7aa8', P3(x, y, z + 1.08)); break; }
    case 'snowman':
      P.add(GEO.sph(0.38, 14, 10), '#ffffff', P3(x, y, z + 0.34)); P.add(GEO.sph(0.28, 14, 10), '#ffffff', P3(x, y, z + 0.86)); P.add(GEO.sph(0.21, 14, 10), '#ffffff', P3(x, y, z + 1.24));
      P.add(GEO.cyl(0.15, 0.15, 0.22, 10), '#2b2d42', P3(x, y, z + 1.5)); P.add(GEO.cyl(0.25, 0.25, 0.04, 12), '#2b2d42', P3(x, y, z + 1.4));
      P.add(GEO.cone(0.04, 0.22, 6), '#ff8a3a', P3(x, y - 0.26, z + 1.24), [-90, 0, 0]); P.add(GEO.tor(0.22, 0.05, 6, 14), '#ff5c86', P3(x, y, z + 1.08), [90, 0, 0]);
      P.add(GEO.sph(0.03, 5, 4), '#2b2d42', P3(x - 0.07, y - 0.19, z + 1.3)); P.add(GEO.sph(0.03, 5, 4), '#2b2d42', P3(x + 0.07, y - 0.19, z + 1.3)); break;
    case 'grave':
      P.add(GEO.box(0.5, 0.48, 0.14), '#a2a2c0', P3(x, y, z + 0.24), [0, r(-12, 12), r(-6, 6)]); P.add(GEO.cyl(0.25, 0.25, 0.14, 12, 1), '#a2a2c0', P3(x, y, z + 0.48), [90, 0, 0], [1, 1, 1]);
      P.add(GEO.box(0.06, 0.24, 0.02), '#6e6e8e', P3(x, y - 0.08, z + 0.34)); P.add(GEO.box(0.18, 0.06, 0.02), '#6e6e8e', P3(x, y - 0.08, z + 0.4)); break;
    case 'pumpkin':
      for (let i = 0; i < 5; i++) P.add(GEO.sph(0.2, 10, 8), '#ff9a2e', P3(x + Math.cos(i * 1.26) * 0.12, y + Math.sin(i * 1.26) * 0.09, z + 0.2), null, [1, 0.95, 1]);
      P.add(GEO.cyl(0.04, 0.05, 0.14, 6), '#5c8a3c', P3(x, y, z + 0.42), [0, 0, 12]);
      P.add(GEO.cone(0.05, 0.06, 3), '#ffe27a', P3(x - 0.1, y - 0.26, z + 0.26), [-90, 0, 0], null, { glow: true }); P.add(GEO.cone(0.05, 0.06, 3), '#ffe27a', P3(x + 0.1, y - 0.26, z + 0.26), [-90, 0, 0], null, { glow: true }); break;
    case 'crystal':
      [[0, 0, 0.95, 0], [0.22, -0.1, 0.62, 1], [-0.2, -0.06, 0.5, 0], [0.05, 0.18, 0.4, 1]].forEach(([dx, dy, hh, c], i) =>
        P.add(GEO.cone(0.14, hh, 5), c ? (pal.c2 || '#ff8ae0') : (pal.c1 || '#7af0e6'), P3(x + dx, y + dy, z + hh / 2), [r(-14, 14), yaw + i * 40, r(-14, 14)], null, { glow: true, flat: true }));
      break;
    case 'lolli':
      P.add(GEO.cyl(0.035, 0.035, 1.0, 6), '#ffffff', P3(x, y, z + 0.5)); P.add(GEO.cyl(0.38, 0.38, 0.1, 18), '#ff6aa8', P3(x, y - 0.02, z + 1.15), [90, 0, 0]);
      P.add(GEO.tor(0.22, 0.05, 6, 16), '#ffffff', P3(x, y - 0.08, z + 1.15)); P.add(GEO.tor(0.1, 0.04, 6, 12), '#ffffff', P3(x, y - 0.08, z + 1.15)); break;
    case 'cane':
      for (let i = 0; i < 6; i++) P.add(GEO.cyl(0.08, 0.08, 0.16, 8), i % 2 ? '#ff4a7a' : '#ffffff', P3(x, y, z + 0.08 + i * 0.16));
      P.add(GEO.tor(0.18, 0.08, 8, 12, Math.PI), '#ffffff', P3(x + 0.18, y, z + 0.95), [0, 0, 0]); break;
    case 'gear':
      P.add(GEO.cyl(0.46, 0.46, 0.14, 16), '#a8b2c8', P3(x, y, z + 0.07));
      for (let i = 0; i < 8; i++) { const a = i * 45; P.add(GEO.box(0.2, 0.14, 0.16), '#a8b2c8', P3(x + Math.cos(a * Math.PI / 180) * 0.5, y + Math.sin(a * Math.PI / 180) * 0.5, z + 0.07), [0, a, 0]); }
      P.add(GEO.cyl(0.16, 0.16, 0.2, 10), '#5a6280', P3(x, y, z + 0.1)); break;
    case 'crate':
      P.add(GEO.box(0.52, 0.52, 0.52), '#d6a062', P3(x, y, z + 0.26), [0, yaw, 0]);
      P.add(GEO.box(0.56, 0.08, 0.56), '#a8743e', P3(x, y, z + 0.42), [0, yaw, 0]); P.add(GEO.box(0.56, 0.08, 0.56), '#a8743e', P3(x, y, z + 0.1), [0, yaw, 0]); break;
    case 'lantern':
      P.add(GEO.cyl(0.04, 0.05, 1.1, 6), '#3c3e5a', P3(x, y, z + 0.55)); P.add(GEO.sph(0.16, 10, 8), '#ffe08a', P3(x, y, z + 1.18), null, null, { glow: true });
      P.add(GEO.cone(0.2, 0.14, 8), '#3c3e5a', P3(x, y, z + 1.38)); break;
    case 'shroom':
      P.add(GEO.cyl(0.1, 0.14, 0.42, 8), '#fff0dc', P3(x, y, z + 0.21)); P.add(GEO.sph(0.4, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), pal.shroom || '#ec5060', P3(x, y, z + 0.38), null, [1, 0.75, 1]);
      for (let i = 0; i < 4; i++) P.add(GEO.sph(0.06, 6, 5), '#ffffff', P3(x + Math.cos(i * 1.6) * 0.22, y + Math.sin(i * 1.6) * 0.22 - 0.08, z + 0.6 + (i % 2) * 0.04)); break;
    case 'iceblock':
      P.add(GEO.box(0.5, 0.56, 0.5), '#bfe6fb', P3(x, y, z + 0.28), [0, yaw, 0], null, { flat: true }); P.add(GEO.box(0.3, 0.32, 0.3), '#d8f2ff', P3(x + 0.36, y - 0.12, z + 0.16), [0, -yaw, 0], null, { flat: true }); break;
    case 'puff':
      [[0, 0, 0.42], [0.34, 0.05, 0.32], [-0.32, 0.02, 0.3], [0.05, -0.2, 0.3]].forEach(([dx, dy, rr]) => P.add(GEO.ico(rr, 2), '#ffffff', P3(x + dx, y + dy, z + 0.25), null, [1, 0.82, 1])); break;
    case 'shell':
      for (let i = 0; i < 5; i++) P.add(GEO.sph(0.07, 7, 5), '#ffc6d4', P3(x + (i - 2) * 0.05, y, z + 0.05), [0, 0, (i - 2) * 18], [0.6, 1, 1.4]); break;
    case 'barrel':
      P.add(GEO.cyl(0.26, 0.26, 0.6, 12), '#b37a45', P3(x, y, z + 0.3)); P.add(GEO.cyl(0.29, 0.29, 0.6, 12, 1, true), '#b37a45', P3(x, y, z + 0.3), null, [1, 1, 1]);
      P.add(GEO.cyl(0.275, 0.275, 0.05, 12), '#4f5470', P3(x, y, z + 0.14)); P.add(GEO.cyl(0.275, 0.275, 0.05, 12), '#4f5470', P3(x, y, z + 0.46)); break;
  }
}
function tufts(h, pal, P) {        // little grass blades in the rough (visual only)
  const C = courseCtx(h), { gw, gh, cs, codeAt } = C;
  let n = 0;
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    if (codeAt(i, j) !== 1) continue;
    if (hash2(i * 3, j * 5) > 0.42) continue;
    const x = (i + 0.2 + 0.6 * hash2(i, j)) * cs, y = (j + 0.2 + 0.6 * hash2(j, i)) * cs;
    if (Math.hypot(x - h.tee[0], y - h.tee[1]) < 1.2 || Math.hypot(x - h.hole[0], y - h.hole[1]) < 1.4) continue;
    const z = C.vz(x, y), c = shadeHex(pal.rough, 0.85 + hash2(i, j + 9) * 0.3);
    for (let b = 0; b < 3; b++) P.add(GEO.cone(0.035, 0.2 + b * 0.04, 3), c, P3(x + (b - 1) * 0.05, y, z + 0.1), [(b - 1) * 18, 0, (b - 1) * -14]);
    if (++n > 300) return;
  }
}

// ---------- cup, flag, tee ----------
function cupFlag(h, pal) {
  const g = new T3.Group(), [x, y] = h.hole, z = visH(h, x, y);
  const disc = new T3.Mesh(new T3.CircleGeometry(0.31, 28), new T3.MeshBasicMaterial({ color: C3('#1b1c2c'), polygonOffset: true, polygonOffsetFactor: -4 }));
  disc.rotation.x = -Math.PI / 2; disc.position.set(x, z + 0.012, -y); g.add(disc);
  const rim = new T3.Mesh(new T3.RingGeometry(0.31, 0.37, 28), new T3.MeshLambertMaterial({ color: C3('#f6f6ee'), polygonOffset: true, polygonOffsetFactor: -4 }));
  rim.rotation.x = -Math.PI / 2; rim.position.set(x, z + 0.014, -y); rim.receiveShadow = true; g.add(rim);
  const pole = new T3.Group(); pole.position.set(x, z, -y);
  const pm = new T3.Mesh(GEO.cyl(0.04, 0.04, 2.0, 8), std('#ffffff')); pm.position.y = 1.0; pm.castShadow = true; withOutline(pm, 0.022); pole.add(pm);
  const top = new T3.Mesh(GEO.sph(0.08, 10, 8), std('#ffd45a', { roughness: 0.35 })); top.position.y = 2.03; withOutline(top, 0.022); pole.add(top);
  const fg = new T3.PlaneGeometry(0.78, 0.5, 10, 4); fg.translate(0.39, 0, 0);
  const flag = new T3.Mesh(fg, new T3.MeshLambertMaterial({ color: C3(pal.flag || '#ff4f62'), side: T3.DoubleSide }));
  flag.position.y = 1.72; flag.castShadow = true; pole.add(flag);
  flag.userData.base = Float32Array.from(fg.attributes.position.array);
  g.add(pole);
  const tee = new T3.Mesh(GEO.cyl(0.62, 0.66, 0.06, 28), lam('#8fe6cf')); tee.position.set(h.tee[0], visH(h, h.tee[0], h.tee[1]) + 0.02, -h.tee[1]); tee.receiveShadow = true; g.add(tee);
  for (const s of [-1, 1]) { const tm = new T3.Mesh(GEO.sph(0.1, 10, 8), std(s < 0 ? '#ff6a8a' : '#6aa8ff')); tm.position.set(h.tee[0] + s * 0.58, visH(h, h.tee[0], h.tee[1]) + 0.12, -h.tee[1] - 0.25); withOutline(tm, 0.02); tm.castShadow = true; g.add(tm); }
  g.userData.flag = flag;
  return g;
}
function waveFlag(flag, t) {
  const a = flag.geometry.attributes.position, b = flag.userData.base;
  for (let i = 0; i < a.count; i++) { const x = b[i * 3], y = b[i * 3 + 1]; a.array[i * 3 + 2] = Math.sin(x * 7 - t * 6) * 0.08 * (x / 0.78); a.array[i * 3 + 1] = y - (x / 0.78) * 0.05 * Math.sin(t * 3); }
  a.needsUpdate = true; flag.geometry.computeVertexNormals();
}

// ---------- distant scenery: little floating islets, clouds ----------
function islet(pal, size, seed, props) {
  const P = new Parts(), n = 14, R0 = size;
  const ring = (rr, z, cc) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, j = 1 + (hash2(i, seed) - 0.5) * 0.25; return [Math.cos(a) * rr * j, Math.sin(a) * rr * j * 0.8, z, cc]; });
  const rings = [ring(R0, 0, pal.fairA), ring(R0 * 1.02, -0.25, pal.lip), ring(R0 * 0.92, -0.7, pal.strata[0]), ring(R0 * 0.74, -1.3, pal.strata[1]), ring(R0 * 0.45, -2.0, pal.strata[3]), ring(R0 * 0.12, -2.6 - size * 0.3, pal.strata[4])];
  const pos = [], col = [];
  const push = (p, c) => { pos.push(p[0], p[2], -p[1]); const L = linRGB(c); col.push(...L); };
  for (let i = 0; i < n; i++) { const a = rings[0][i], b = rings[0][(i + 1) % n]; push([0, 0, 0.05], pal.fairA); push(b, pal.fairA); push(a, pal.fairA); }
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) {
    const a = rings[r][i], b = rings[r][(i + 1) % n], c = rings[r + 1][(i + 1) % n], d = rings[r + 1][i], cc = rings[r + 1][0][3];
    push(a, cc); push(b, cc); push(c, cc); push(a, cc); push(c, cc); push(d, cc);
  }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const grp = new T3.Group(); const m = new T3.Mesh(g, VCOLF()); grp.add(m);
  props.forEach((kind, i) => { const a = hash2(seed, i) * 6.28, rr = R0 * 0.5 * hash2(i, seed + 3); decorItem(P, kind, Math.cos(a) * rr, Math.sin(a) * rr * 0.7, 0, null, pal, seed * 10 + i); });
  grp.add(P.build({ cast: false }));
  return grp;
}
function windmill(pal) {
  const P = new Parts();
  P.add(GEO.cyl(0.5, 0.75, 2.2, 10), '#f4e4c8', P3(0, 0, 1.1)); P.add(GEO.cone(0.85, 0.9, 10), '#d8584a', P3(0, 0, 2.6));
  P.add(GEO.box(0.32, 0.5, 0.06), '#8a5a3c', P3(0, -0.73, 0.25));
  const g = P.build({ cast: false });
  const hub = new T3.Group(); hub.position.set(0, 2.1, 0.78);
  for (let i = 0; i < 4; i++) { const b = new T3.Mesh(GEO.box(0.32, 1.5, 0.05), lam('#e8c48a')); b.position.y = 0.8; const arm = new T3.Group(); arm.rotation.z = i * Math.PI / 2; arm.add(b); withOutline(b, 0.03); hub.add(arm); }
  g.add(hub); g.userData.spin = hub;
  return g;
}
function lighthouse() {
  const P = new Parts();
  for (let i = 0; i < 4; i++) P.add(GEO.cyl(0.42 - i * 0.05, 0.47 - i * 0.05, 0.6, 12), i % 2 ? '#ff5a5a' : '#ffffff', P3(0, 0, 0.3 + i * 0.6));
  P.add(GEO.cyl(0.32, 0.32, 0.35, 10), '#ffe08a', P3(0, 0, 2.6), null, null, { glow: true }); P.add(GEO.cone(0.42, 0.45, 10), '#d8484a', P3(0, 0, 3.0));
  return P.build({ cast: false });
}

// ---------- the whole hole ----------
function disposeTree(o) {
  o.traverse(m => {
    if (m.geometry) m.geometry.dispose();
    if (m.material && !Object.values(MAT).includes(m.material)) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); }
  });
}
function buildCourse3D(h) {
  const [wid, pal] = worldPal(h), C = courseCtx(h), root = new T3.Group();
  const t0 = performance.now();
  root.add(terrainMesh(h, groundTexture(h, pal)));
  const loops = islandLoops(h);
  root.add(cliffMesh(h, loops, pal));
  for (const f of fallsMesh(h, loops, pal)) root.add(f);
  for (const code of [4, 5]) { const m = liquidMesh(h, pal, code); if (m) root.add(m); }
  const P = new Parts();
  railParts(h, loops, pal, P);
  const dec = (DATA.decor && DATA.decor[h.spec.id]) || [];
  dec.forEach((d, k) => decorItem(P, d[0], d[1], d[2], C.vz(d[1], d[2]), d[3], pal, k));
  tufts(h, pal, P);
  root.add(P.build());
  const cf = cupFlag(h, pal); root.add(cf); root.userData.flag = cf.userData.flag;
  // scenery around the island
  const sc = new T3.Group(), cx = (C.X0 + C.X1) / 2, cy = (C.Y0 + C.Y1) / 2, rx = (C.X1 - C.X0) / 2, ry = (C.Y1 - C.Y0) / 2;
  const tall = { classic: ['tree', 'pine'], shore: ['palm'], frost: ['pine', 'snowman'], spook: ['lantern', 'crystal', 'grave'], sugar: ['lolli', 'cane'], magma: ['crystal', 'boulder'], clock: ['gear', 'crate'], space: ['crystal'], dune: ['cactus', 'palm'], jungle: ['palm', 'tree'], cloud: ['puff', 'crystal'] }[wid] || ['tree'];
  const spots = [[-1.25, 0.55, -6, 2.2], [1.3, 0.25, -7.5, 2.6], [-1.2, -0.5, -9, 1.8], [1.25, -0.75, -5.5, 1.6], [0.1, 1.25, -8, 2.4], [-0.3, -1.35, -11, 2.0]];
  spots.forEach(([fx, fy, z, s], i) => {
    const props = [tall[i % tall.length], tall[(i + 1) % tall.length], 'bush', 'rock'];
    const isl = islet(pal, s, i + 3, props);
    if (i === 0 && (wid === 'classic' || wid === 'jungle' || wid === 'dune')) { const wm = windmill(pal); wm.position.set(0.3, 0, -0.2); isl.add(wm); root.userData.windmill = wm.userData.spin; }
    if (i === 1 && wid === 'shore') { const lh = lighthouse(); lh.position.set(0, 0, 0); isl.add(lh); }
    const gx = cx + fx * (rx + 4 + s), gy = cy + fy * (ry + 3);
    isl.position.set(gx, z, -gy); isl.rotation.y = hash2(i, 9) * 6.28;
    sc.add(isl);
  });
  const clouds = new T3.Group();
  for (let i = 0; i < 14; i++) {
    const cl = cloudPuff(0.7 + hash2(i, 4) * 0.9, wid === 'space' ? '#6a5ab0' : wid === 'magma' ? '#d8a090' : wid === 'spook' ? '#a090c8' : '#ffffff');
    const a = hash2(i, 1) * 6.28, rr = 0.75 + hash2(i, 2) * 0.6;
    cl.position.set(cx + Math.cos(a) * (rx + 3) * rr, -2.5 - hash2(i, 3) * 9, -(cy + Math.sin(a) * (ry + 3) * rr));
    cl.userData.v = 0.12 + hash2(i, 5) * 0.2; cl.userData.x0 = cl.position.x; cl.userData.span = rx * 2 + 16; cl.userData.cx = cx;
    clouds.add(cl);
  }
  sc.add(clouds); root.userData.clouds = clouds;
  if (pal.stars) {
    const sg = new T3.BufferGeometry(), sp = [];
    for (let i = 0; i < 260; i++) sp.push(cx + (hash2(i, 1) - 0.5) * (rx * 2 + 40), -14 - hash2(i, 2) * 8, -(cy + (hash2(i, 3) - 0.5) * (ry * 2 + 40)));
    sg.setAttribute('position', new T3.Float32BufferAttribute(sp, 3));
    sc.add(new T3.Points(sg, new T3.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false })));
  }
  root.add(sc);
  // lights fitted to the island
  const hemi = new T3.HemisphereLight(C3(pal.hemiS), C3(pal.hemiG), pal.hemiI); root.add(hemi);
  const sun = new T3.DirectionalLight(C3(pal.sun), pal.sunI);
  const tgt = new T3.Object3D(); tgt.position.set(cx, 0, -cy); root.add(tgt); sun.target = tgt;
  sun.position.set(cx - 9, 16, -cy - 7);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const ext = Math.max(rx, ry) + 3; Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 60 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  root.add(sun);
  root.userData.pal = pal; root.userData.wid = wid;
  root.userData.buildMs = performance.now() - t0;
  return root;
}
