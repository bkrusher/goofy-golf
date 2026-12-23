# Goofy Golf

A cute, goofy, phone-sized 16-bit 3D-pixel-art mini golf game. 10 themed worlds of 9 holes each (3 par 3s, 3 par 4s, 3 par 5s), plus a 3-hole classic course. 1, 2 or 3 players (pass and play). Every player tees off from the same spot.

## Play it
Open `game/dist/goofy_golf.html` in a browser (phone-size window looks best). It is a single self-contained file.

## How a shot works
Each turn starts in scout mode: drag to look around, pinch to zoom. Press HIT when ready, then pull back and let go to start the timing dial. SCOUT in the same spot takes you back to looking around. While you pull back, the camera zooms out as needed so the landing ring stays clear of the top bar.

## Rebuild after editing code
```
python3 game/build.py
```
This glues `game/src/*.js` and the art in `out*/` into `game/dist/goofy_golf.html`. No other tools needed.

## Where things are
| File | What it does |
|---|---|
| `game/src/core.js` | canvas, input, buttons, camera projection |
| `game/src/world.js` | all physics: clubs, shots, terrain, wind, cup, gift modifiers (`MOD`) |
| `game/src/flow.js` | game state machine: turns, holes, scorecard flow, mulligan |
| `game/src/screens.js` | HUD, aim guide, menus, scorecard, final screen |
| `game/src/dial.js` | the two-tap power and direction timing dial |
| `game/src/gift.js` | the 19 gift cards after each hole (2 players) |
| `game/src/map.js` | the tap-to-plan strategy map |
| `game/src/music.js` | one themed tune per world plus the menu: notes, instruments and drums (`TUNES`) |
| `game/src/sound.js`, `fx.js` | sound effects (`FXS`), music playback, and visual effects |
| `game/template.html` | the page shell |
| `v2/worlds.py` | every hole's layout and obstacles (add a new hole here) |
| `v2/terrain.py` | turns a layout into a big organic course: hills, hazards, sloped greens |
| `v2/build_all.py` | renders all courses with Blender (needs Blender + `bpy`) into `out4/courses/` |
| `out2`, `out3`, `out` | sprite sheets: characters, obstacles, effects, HUD |

## Handy facts
- 1 world unit = 14 yards. Club ranges, hole lengths and slopes all use this.
- Gifts last one hole and apply to that player only. Putts ignore green slope; approach shots feel it.
- Changing physics or gifts only needs `game/src` and a rebuild. Changing a hole's layout needs a Blender re-render (`v2/`), and the paths inside the `v2/*.py` scripts point to the original machine, so edit them first.

## 3D renderer (branch `3d`)

The game now renders in real-time 3D with Three.js (r158, vendored in `game/vendor/three.min.js`), following the
"premium toy diorama" art direction: floating islands with layered cliffs, waterfalls and fences, round storybook trees,
and four chibi golfers with smooth procedural animation. The game logic (physics, dials, gifts, 2-player) is unchanged.

| file | what it does |
|---|---|
| `game/src/g3_core.js` | renderer, camera twin of the old 2D projection (orthographic, 50 deg, 20 px/unit), outlines, mesh merging, sky |
| `game/src/g3_course.js` | builds one hole: painted ground texture with rounded shorelines, height-mapped terrain, island outline -> cliffs, rails, water/lava falls, animated water & lava, decor, cup/flag/tee, distant islets, clouds, lights |
| `game/src/g3_char.js` | the four golfers: procedural models, painted face textures (expressions + blinking), pose clips (idle, walk, address, swing, putt, facepalm, flipoff, moon, krump, cheer), arm IK, and the portrait renderer used by menus/cards |
| `game/src/g3_actors.js` | in-game actors: golfer stance & swing, ball (with see-through ghost and shadow), every obstacle type in 3D |
| `game/src/g3_scene.js` | per-hole scene setup and per-frame update |
| `game/src/ui3.js` | menus in the new style (3D title island, golfers on pedestals, world cards with live 3D thumbnails), rounded panels/buttons, vector effects |
| `game/src/g3_pixel.js` | the 3D pixel look: redraws the finished scene on a 360x640 pixel grid with outlines, contact shading, stepped light and a limited palette; adds leaf clusters, grass blades, jiggle springs and the REACTIONS screen (title button). Drops extras by itself on slow phones, and falls back to the classic renderer (`PX.off`) where the pixel pass can't run |
| `tools/export_decor.py` | exports each hole's decor positions to `out4/courses/decor.json` (visual only; layouts are verified unchanged) |

The UI canvas (`#c`) uses 180x320 logical units, is drawn at 360x640 and goes through the same pixel pass as the scene. It stays on top of the WebGL canvas (`#g3`), invisible, to take touches. In the classic fallback it is shown directly at full device resolution.
