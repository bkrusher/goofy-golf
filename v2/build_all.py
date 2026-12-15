import sys, os, json, zlib, time, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import worlds, terrain, courses2, pix, courses_data

OUT = "/home/claude/mini_golf/out4/courses"; os.makedirs(OUT, exist_ok=True)

class H:  # adapter for classic dict courses
    def __init__(self, c, short):
        self.id = c["id"]; self.name = c["name"]; self.short = short; self.wi = -1; self.par = c["par"]
        self.tee = tuple(c["tee"]); self.hole = tuple(c["hole"])
        rows = c["rows"]; self.g = [list(r) for r in rows[::-1]]
        self.obs = c["obstacles"]; self.bump = [list(b) for b in c.get("bumpers", [])]
        self.wind = c.get("wind", [])
CLASSIC_W = dict(tall=["tree", "tree", "pine"], short=["bush", "bush", "rock", "flower", "flower"], fl=[(255, 120, 160), (255, 226, 110), (160, 140, 255)], pal="shore")

def main(only=None):
    pix.calibrate()
    items = []
    for c, sh in zip(courses_data.COURSES, ("MEADOW", "SPIKES", "BLUFF")): items.append((H(c, sh), CLASSIC_W, {}))
    for h in worlds.build():
        W = worlds.WORLDS[h.wi]; items.append((h, W, worlds.PAL[W["pal"]]))
    specs = []; bad = []
    for h, W, pal in items:
        if only and h.id not in only: continue
        seed = zlib.crc32(h.id.encode()) % 100000
        spec = None
        for att in range(6):
            spec, R, prob, info = terrain.build(h, W, seed + att * 7919)
            if not prob: break
        if prob: bad.append((h.id, prob))
        t = time.time(); courses2.render_big(R, OUT, pal)
        specs.append(spec); print(h.id, spec["par"], "D=%.1f" % info["D"], (spec["img"]["w"], spec["img"]["h"]), "%.1fs" % (time.time() - t), flush=True)
    json.dump(dict(courses=specs, worlds=[dict(id=w["id"], name=w["name"], col=w["col"], blurb=w["blurb"]) for w in worlds.WORLDS]), open("/home/claude/mini_golf/out4/courses/courses53.json", "w"))
    print("bad:", bad)
if __name__ == "__main__": main(sys.argv[1:] or None)
