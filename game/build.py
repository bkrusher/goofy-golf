import base64, json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # project root (the folder that contains game/, out2/, out3/ ...)
O2 = f"{R}/out2"
def b64(p): return "data:image/png;base64," + base64.b64encode(open(p, "rb").read()).decode()
O3 = f"{R}/out3"
O4 = f"{R}/out4"
c53 = json.load(open(f"{O4}/courses/courses53.json"))
A = {}
allc = [(c, f"{O4}/courses/{c['background']}") for c in c53["courses"]]
for i, (c, p) in enumerate(allc): A[f"bg{i}"] = b64(p)
for k, f in dict(pinwheel="pinwheel_16f", hammer="hammer_16f", portal="portal_8f", vortex="vortex_8f", geyser="geyser_6f", geyser_lava="geyser_lava_6f", mole="mole_5f", gates="gates_2f",
                 bird_ufo="bird_ufo_4dir_4f", bird_bat="bird_bat_4dir_4f", crab="crab_2x4", penguin="penguin_2x4").items():
    A[k] = b64(f"{O3}/obstacles/{f}.png")
for k, f in dict(spinner="spinner_16f", bird_blue="bird_blue_4dir_4f", bird_red="bird_red_4dir_4f", fan="fan_4dir_4f", ball="ball_24", shadow_s="shadow_s", shadow_m="shadow_m", shadow_l="shadow_l").items():
    A[k] = b64(f"{O2}/obstacles/{f}.png")
for ch in ("mochi", "waffle", "pickle", "bao"):
    A["mini_" + ch] = b64(f"{O2}/characters_mini/{ch}_mini_sheet.png")
    A["big_" + ch] = b64(f"{O2}/characters/{ch}_sheet.png")
A["fx"] = b64(f"{O2}/fx/fx_sheet.png"); A["hud"] = b64(f"{R}/out/sprites/sprites_sheet.png")
DATA = dict(courses=[c for c, _ in allc], worlds=c53["worlds"], fx=json.load(open(f"{O2}/fx/fx_atlas.json")), hud=json.load(open(f"{R}/out/sprites/atlas.json")))
code = "\n".join(open(f"{R}/game/src/{f}.js").read() for f in ("core", "sound", "world", "fx", "flow", "screens", "map", "dial", "gift", "main"))
t = open(f"{R}/game/template.html").read()
html = t.replace("/*ASSETS*/", json.dumps(A)).replace("/*DATA*/", json.dumps(DATA)).replace("/*CODE*/", code)
os.makedirs(f"{R}/game/dist", exist_ok=True)
open(f"{R}/game/dist/goofy_golf.html", "w").write(html)
print("built", len(html) // 1024, "KB")
