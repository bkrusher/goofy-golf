import base64, json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # project root (the folder that contains game/, out2/, out3/ ...)
O2 = f"{R}/out2"
def b64(p): return "data:image/png;base64," + base64.b64encode(open(p, "rb").read()).decode()
O3 = f"{R}/out3"
O4 = f"{R}/out4"
c53 = json.load(open(f"{O4}/courses/courses53.json"))
A = {}
allc = [(c, None) for c in c53["courses"]]
A["hud"] = b64(f"{R}/out/sprites/sprites_sheet.png")      # redesign HUD icons
A["fx"] = b64(f"{O2}/fx/fx_sheet.png")                    # redesign effects (stars, hearts, puffs, confetti...)
A["pad"] = b64(f"{O3}/obstacles/boost_pad_4dir_2f.png")    # redesign boost pad (textures the 3D pad)
DATA = dict(courses=[c for c, _ in allc], worlds=c53["worlds"], decor=json.load(open(f"{O4}/courses/decor.json")), fx=json.load(open(f"{O2}/fx/fx_atlas.json")), hud=json.load(open(f"{R}/out/sprites/atlas.json")))
code = "\n".join(open(f"{R}/game/src/{f}.js").read() for f in ("core", "sound", "world", "fx", "flow", "screens", "map", "dial", "gift", "g3_core", "g3_course", "g3_char", "g3_actors", "g3_scene", "ui3", "main"))
t = open(f"{R}/game/template.html").read()
html = t.replace("/*ASSETS*/", json.dumps(A)).replace("/*DATA*/", json.dumps(DATA)).replace("/*CODE*/", code)
html = html.replace("<script>/*THREE*/</script>", "<script>" + open(f"{R}/game/vendor/three.min.js").read() + "</script>", 1)
os.makedirs(f"{R}/game/dist", exist_ok=True)
open(f"{R}/game/dist/goofy_golf.html", "w").write(html)
print("built", len(html) // 1024, "KB")
