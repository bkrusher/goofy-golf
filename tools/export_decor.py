"""Exports per-hole decor (trees, rocks, flowers...) for the 3D renderer. Decor is visual only and never changes gameplay geometry."""
import sys, os, json, zlib
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(R, "v2"))
import worlds, terrain, courses_data, build_all
old = {c["id"]: c for c in json.load(open(f"{R}/out4/courses/courses53.json"))["courses"]}
items = [(build_all.H(c, sh), build_all.CLASSIC_W) for c, sh in zip(courses_data.COURSES, ("MEADOW", "SPIKES", "BLUFF"))]
items += [(h, worlds.WORLDS[h.wi]) for h in worlds.build()]
out, bad = {}, []
for h, W in items:
    seed = zlib.crc32(h.id.encode()) % 100000
    for att in range(6):
        spec, Rr, prob, info = terrain.build(h, W, seed + att * 7919)
        if not prob: break
    if json.dumps(spec, sort_keys=True) != json.dumps(old[h.id], sort_keys=True): bad.append(h.id)
    out[h.id] = [[d[0], round(d[1], 2), round(d[2], 2)] + ([d[3]] if len(d) > 3 else []) for d in Rr["decor"]]
json.dump(out, open(f"{R}/out4/courses/decor.json", "w"), separators=(",", ":"))
print("decor for", len(out), "holes; layout mismatches:", bad, "; items:", sum(len(v) for v in out.values()))
