import sys, os, math, json
sys.path.insert(0, "/home/claude/mini_golf/v2")
import pix, bpy
from pix import Vector, Euler
from PIL import Image, ImageDraw
import numpy as np

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
F = 80
ANCHOR = (40, 56)
TZ = (ANCHOR[1] - F / 2) / (math.cos(math.radians(pix.ELEV)) * pix.PXU)

def scene():
    pix.reset(F, F)
    pix.camera((0, 0, TZ), F, F)

def render_set(name, build, poses, apply):
    scene()
    parts = build()
    out = []
    for i, p in enumerate(poses):
        apply(parts, p)
        bpy.context.view_layer.update()
        out.append(pix.render_styled(f"{name}_{i}"))
    return out

def strip(frames, path, per_row=None):
    n = len(frames); per_row = per_row or n
    rows = math.ceil(n / per_row)
    im = Image.new("RGBA", (per_row * F, rows * F), (0, 0, 0, 0))
    for i, f in enumerate(frames): im.paste(f, ((i % per_row) * F, (i // per_row) * F))
    im.save(path)

meta = {"frame_size": [F, F], "anchor": list(ANCHOR), "px_per_world_unit": 20, "sprites": {}}

# ---------------- spinner (rotating spiky log) ----------------
def build_spinner():
    root = pix.empty("root"); rot = pix.empty("rot", (0, 0, 0), root)
    pix.cyl("base", (96, 72, 130), 0.42, 0.22, (0, 0, 0.11), parent=root, pid=1, verts=16)
    pix.cyl("hub", (120, 92, 160), 0.26, 0.55, (0, 0, 0.42), parent=rot, pid=2, verts=14)
    for s, col in ((1, (255, 143, 177)), (-1, (255, 240, 215))):
        pix.box(f"arm{s}", col, (1.15, 0.27, 0.27), (s * 0.78, 0, 0.5), parent=rot, pid=3)
        for k, d in enumerate((0.55, 0.98, 1.34)):
            h = 0.46 if k < 2 else 0.36
            pix.cyl(f"sp{s}{k}", (245, 70, 90), 0.13, h, (s * d, 0, 0.5 + 0.135 + h / 2 - 0.02), parent=rot, pid=4, verts=8, r2=0.0)
        pix.cyl(f"tip{s}", (245, 70, 90), 0.14, 0.34, (s * 1.45, 0, 0.5), (0, 90, 0), parent=rot, pid=4, verts=8, r2=0.0)
    pix.sphere("cap", (255, 214, 90), 0.2, (0, 0, 0.76), parent=rot, pid=5, seg=12, ring=8)
    return {"rot": rot}
def apply_spinner(P, deg): P["rot"].rotation_euler = Euler((0, 0, math.radians(deg)))
fr = render_set("spinner", build_spinner, [i * 22.5 for i in range(16)], apply_spinner)
strip(fr, f"{OUT}/spinner_16f.png", 8)
meta["sprites"]["spinner_16f"] = {"file": "spinner_16f.png", "frames": 16, "cols": 8, "note": "frame i = rotation of i*22.5 degrees (counter-clockwise seen from above). Arm radius 1.55 world units. Hit zone: capsule along the arm."}

# ---------------- birds ----------------
def build_bird(body=(110, 170, 255), belly=(235, 245, 255)):
    def b():
        root = pix.empty("root")
        fly = pix.empty("fly", (0, 0, 1.35), root)
        pix.sphere("body", body, 1.0, (0, 0, 0), (0.46, 0.50, 0.42), fly, 1, 16, 10)
        pix.sphere("belly", belly, 1.0, (0, -0.14, -0.10), (0.33, 0.34, 0.28), fly, 1, 12, 8)
        pix.cyl("beak", (255, 150, 40), 0.13, 0.30, (0, -0.58, 0.02), (90, 0, 0), parent=fly, pid=3, verts=8, r2=0.02)
        for s in (-1, 1):
            pix.sphere(f"eye{s}", (255, 255, 255), 0.15, (s * 0.20, -0.40, 0.17), parent=fly, pid=3, seg=10, ring=8)
            pix.sphere(f"pup{s}", (43, 45, 66), 0.075, (s * (0.20 - 0.03 * s), -0.54, 0.15), parent=fly, pid=4, seg=8, ring=6)
        pix.box("tail", body, (0.24, 0.34, 0.07), (0, 0.50, 0.05), (-12, 0, 0), parent=fly, pid=2)
        for k in (-1, 0, 1):
            pix.cyl(f"tuft{k}", (255, 90, 100), 0.05, 0.2, (k * 0.07, -0.05, 0.50), (0, k * 25, 0), parent=fly, pid=3, verts=6, r2=0.0)
        wings = {}
        for s in (-1, 1):
            w = pix.empty(f"w{s}", (s * 0.40, 0.0, 0.05), fly)
            pix.sphere(f"wing{s}", tuple(int(c * 0.82) for c in body), 1.0, (s * 0.34, 0.02, 0), (0.42, 0.20, 0.07), w, 5, 12, 8)
            wings[s] = w
        return {"root": root, "wings": wings}
    return b
def apply_bird(P, p):
    yaw, a = p
    P["root"].rotation_euler = Euler((0, 0, math.radians(yaw)))
    P["wings"][1].rotation_euler = Euler((0, math.radians(-a), 0))
    P["wings"][-1].rotation_euler = Euler((0, math.radians(a), 0))
dirs = {"down": 0, "right": 90, "up": 180, "left": 270}
flap = [55, 20, -30, 20]
for cname, cols in {"blue": ((110, 170, 255), (235, 245, 255)), "red": ((255, 112, 104), (255, 236, 214))}.items():
    poses = [(dirs[d], a) for d in dirs for a in flap]
    fr = render_set(f"bird_{cname}", build_bird(*cols), poses, apply_bird)
    strip(fr, f"{OUT}/bird_{cname}_4dir_4f.png", 4)
    meta["sprites"][f"bird_{cname}_4dir_4f"] = {"file": f"bird_{cname}_4dir_4f.png", "frames": 16, "cols": 4,
        "note": "rows = facing down(toward camera), right, up(away), left; columns = 4 flap frames. Bird flies 1.35 world units above its ground point; draw bird_shadow on the ground."}

# ---------------- fan ----------------
def build_fan():
    root = pix.empty("root")
    pix.cyl("fbase", (120, 128, 150), 0.38, 0.14, (0, 0, 0.07), parent=root, pid=1, verts=14)
    pix.cyl("post", (170, 178, 196), 0.09, 0.95, (0, 0, 0.52), parent=root, pid=1, verts=10)
    head = pix.empty("head", (0, 0, 1.25), root)
    pix.cyl("housing", (90, 190, 200), 0.66, 0.26, (0, 0.0, 0), (90, 0, 0), parent=head, pid=2, verts=20)
    pix.cyl("plate", (40, 70, 90), 0.52, 0.06, (0, -0.15, 0), (90, 0, 0), parent=head, pid=2, verts=20)
    pix.sphere("motor", (255, 214, 90), 0.14, (0, -0.2, 0), parent=head, pid=4, seg=10, ring=8)
    rotor = pix.empty("rotor", (0, -0.20, 0), head)
    for k in range(3):
        pix.box(f"blade{k}", (255, 250, 235), (0.18, 0.04, 0.52), (0, 0, 0.30), parent=rotor, pid=3)
        rotor_blade = bpy.data.objects[f"blade{k}"]
        # rotate each blade around the rotor by pivoting through a child empty
        piv = pix.empty(f"piv{k}", (0, 0, 0), rotor); piv.rotation_euler = Euler((0, math.radians(120 * k), 0))
        rotor_blade.parent = piv
    return {"root": root, "rotor": rotor}
def apply_fan(P, p):
    yaw, a = p
    P["root"].rotation_euler = Euler((0, 0, math.radians(yaw)))
    P["rotor"].rotation_euler = Euler((0, math.radians(a), 0))
fan_dirs = {"down": 0, "right": 62, "up": 180, "left": 298}
poses = [(fan_dirs[d], a) for d in fan_dirs for a in (0, 30, 60, 90)]
fr = render_set("fan", build_fan, poses, apply_fan)
strip(fr, f"{OUT}/fan_4dir_4f.png", 4)
meta["sprites"]["fan_4dir_4f"] = {"file": "fan_4dir_4f.png", "frames": 16, "cols": 4,
    "note": "rows = blowing toward camera(down), right, away(up), left; columns = 4 blade frames (30 deg steps, loop fast)."}

# ---------------- ball + shadows (small) ----------------
S = 24
pix.reset(S, S)
pix.sphere("ball", (255, 253, 245), 0.21, (0, 0, 0.21), parent=None, pid=1, seg=14, ring=10)
pix.camera((0, 0, 0.21), S, S)
ball = pix.render_styled("ball")
ball.save(f"{OUT}/ball_24.png")
meta["sprites"]["ball_24"] = {"file": "ball_24.png", "frame_size": [S, S], "anchor_center": [12, 12], "note": "ball centre = sprite centre"}
def blob(w, h, a=90):
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0)); px = im.load()
    for y in range(h):
        for x in range(w):
            if ((x + .5 - w / 2) / (w / 2)) ** 2 + ((y + .5 - h / 2) / (h / 2)) ** 2 <= 1: px[x, y] = (43, 45, 66, a)
    return im
for n, (w, h) in {"shadow_s": (8, 4), "shadow_m": (14, 7), "shadow_l": (22, 10)}.items():
    blob(w, h).save(f"{OUT}/{n}.png")
meta["sprites"]["shadows"] = {"files": ["shadow_s.png", "shadow_m.png", "shadow_l.png"], "note": "ellipse blob shadows, 35% navy; draw under ball/bird/characters"}

json.dump(meta, open(f"{OUT}/obstacles_atlas.json", "w"), indent=2)

# contact sheet
sheet = Image.new("RGBA", (F * 8 * 2, F * 7), (255, 244, 224, 255))
def put(path, x, y, cols=None):
    im = Image.open(path).convert("RGBA"); sheet.alpha_composite(im, (x, y)); return im.size
put(f"{OUT}/spinner_16f.png", 0, 0)
put(f"{OUT}/bird_blue_4dir_4f.png", 0, F * 2)
put(f"{OUT}/bird_red_4dir_4f.png", F * 4, F * 2)
put(f"{OUT}/fan_4dir_4f.png", 0, F * 6 - F * 0)
sheet.crop((0, 0, F * 8, F * 7)).resize((F * 8 * 2, F * 7 * 2), Image.NEAREST).convert("RGB").save(f"{OUT}/obstacles_preview.png")
print("obstacles ok")
