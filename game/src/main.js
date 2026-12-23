'use strict';
let _last = performance.now(), _err = 0;
function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - _last) / 1000)); _last = now;
  try { update(dt); render(dt); present(); }
  catch (e) { if (_err++ < 5) console.error('frame error', e && e.stack || e); }
  requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange', () => { if (document.hidden && G.hole && ['aim', 'swing', 'flight', 'settle', 'walk'].includes(G.state)) G.paused = true; });
window.__g = { startGifts, giftPick, trapPick, startTrapSetup, trapTap, trapPlace, trapProblem, startHole, makeHole, physCell, TRAPS, finishGifts, GIFTS, applyMod, MOD_get: () => MOD, startDial, dialTap, dialNeedle, startSwing, pickClub, nextTurn, walkTo, predictShot, calcRanges, camFocus, gH, gGrad, cellAt, CAM, IMGI, makeHole, launchBall, G, update, render, CLUBS, startRound, startHole, mullyRedo, mullyKeep, mullyOffer, shotDone, activeGifts, nextHoleOrFinal, evt, FX, POPS, UI, Snd, holeTerm, finishHolePlayer, showFinal, cur, aimInfo, simulate };
loadAssets().then(() => { setState('title'); requestAnimationFrame(frame); window.__ready = true; });
