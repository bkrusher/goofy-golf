import sys, os, json
sys.path.insert(0, "/home/claude/mini_golf/v2")
import worlds, courses
from PIL import Image
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
only = sys.argv[2].split(",") if len(sys.argv) > 2 else None
holes = worlds.build(); meta = []
for h in holes:
    worlds.autodecor(h)
    if only and h.id not in only:
        meta.append(worlds.export(h)); continue
    spec = dict(id=h.id, name=h.name, par=h.par, tee=h.tee, hole=h.hole, rows=h.rows(), decor=h.decor, bumpers=h.bump, obstacles=h.obs, wind=h.wind, pal=worlds.PAL[worlds.WORLDS[h.wi]["pal"]])
    courses.render_course(spec, OUT)
    meta.append(worlds.export(h)); print("rendered", h.id, flush=True)
json.dump(dict(courses=meta, worlds=[{k: v for k, v in w.items() if k in ("id", "name", "col", "blurb")} for w in worlds.WORLDS]), open(f"{OUT}/courses50.json", "w"), indent=1)
