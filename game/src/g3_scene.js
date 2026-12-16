'use strict';
// =====================================================================================
//  3D scene glue: which 3D scene is on screen, per-frame updates, rendering
// =====================================================================================
const SC = { play: null, playHole: null };
function skyFor(pal, weather) {
  const w = WEATHER[weather || 'sunny'];
  let s = pal.sky;
  if (weather === 'cloudy') s = s.map(c => mixHex(c, '#b8c6d4', 0.45));
  if (weather === 'rainy') s = s.map(c => mixHex(c, '#7a88a2', 0.6));
  return s;
}
function ensurePlayScene(h) {
  if (SC.playHole === h && SC.play) return SC.play;
  if (SC.play) { disposeTree(SC.play.root); }
  const scene = new T3.Scene(), root = buildCourse3D(h);
  scene.add(root);
  const pal = root.userData.pal, sky = skyFor(pal, h.weather);
  scene.background = skyTexture(sky[0], sky[1], sky[2]);
  if (h.weather === 'cloudy' || h.weather === 'rainy') root.traverse(o => { if (o.isDirectionalLight) o.intensity *= h.weather === 'rainy' ? 0.55 : 0.72; });
  SC.play = { scene, root, dyn: new T3.Group() };
  scene.add(SC.play.dyn);
  SC.playHole = h;
  return SC.play;
}
function draw3DPlay(dt) {
  if (!init3D()) return false;
  const h = G.hole; if (!h) return false;
  const S = ensurePlayScene(h);
  R3.t += dt; SHADER_TIME.value = R3.t;
  const shx = G.shake > 0 ? R3.shx = rnd(-1, 1) * G.shake * 0.7 : (R3.shx = 0), shy = G.shake > 0 ? R3.shy = rnd(-1, 1) * G.shake * 0.7 : (R3.shy = 0);
  syncCam(R3.cam, shx, shy, CAM.z);
  const u = S.root.userData;
  if (u.flag) waveFlag(u.flag, R3.t + (h.mph || 0) * 0.02);
  if (u.windmill) u.windmill.rotation.z -= dt * (0.6 + (h.mph || 0) * 0.05);
  if (u.clouds) for (const c of u.clouds.children) { c.position.x += c.userData.v * dt * (1 + (h.mph || 0) * 0.08); if (c.position.x > c.userData.cx + c.userData.span / 2) c.position.x -= c.userData.span; }
  if (typeof update3DActors === 'function') update3DActors(S, h, dt);
  R3.rd.render(S.scene, R3.cam);
  return true;
}
