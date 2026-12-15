# Goofy Golf

A cute, goofy, phone-sized 16-bit 3D-pixel-art mini golf game. 10 themed worlds of 9 holes each (3 par 3s, 3 par 4s, 3 par 5s), plus a 3-hole classic course. 1 or 2 players (pass and play).

## Play it
Open `game/dist/goofy_golf.html` in a browser (phone-size window looks best). It is a single self-contained file.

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
| `game/src/sound.js`, `fx.js` | sounds and effects |
| `game/template.html` | the page shell |
| `v2/worlds.py` | every hole's layout and obstacles (add a new hole here) |
| `v2/terrain.py` | turns a layout into a big organic course: hills, hazards, sloped greens |
| `v2/build_all.py` | renders all courses with Blender (needs Blender + `bpy`) into `out4/courses/` |
| `out2`, `out3`, `out` | sprite sheets: characters, obstacles, effects, HUD |

## Handy facts
- 1 world unit = 14 yards. Club ranges, hole lengths and slopes all use this.
- Gifts last one hole and apply to that player only. Putts ignore green slope; approach shots feel it.
- Changing physics or gifts only needs `game/src` and a rebuild. Changing a hole's layout needs a Blender re-render (`v2/`), and the paths inside the `v2/*.py` scripts point to the original machine, so edit them first.
