"""World-pack obstacle sprites: pinwheel, hammer, portal, vortex, geyser, mole, gate, ufo, bat, crab, penguin."""
import sys, os, math, json
sys.path.insert(0, "/home/claude/mini_golf/v2")
import pix, bpy
from pix import Vector, Euler
from PIL import Image
import numpy as np

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
F = 80
ANCHOR = (40, 56)
TZ = (ANCHOR[1] - F / 2) / (math.cos(math.radians(pix.ELEV)) * pix.PXU)
NAVY = (43, 45, 66)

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
    return im

def rz(o, deg): o.rotation_euler = Euler((0, 0, math.radians(deg)))

# ------------------------------------------------------------------ pinwheel (4 arms, 16 frames over 90deg)
def build_pinwheel():
    root = pix.empty("root"); rot = pix.empty("rot", (0, 0, 0), root)
    pix.cyl("pbase", (96, 72, 130), 0.46, 0.2, (0, 0, 0.1), parent=root, pid=1, verts=16)
    pix.cyl("phub", (110, 205, 190), 0.3, 0.5, (0, 0, 0.42), parent=rot, pid=2, verts=14)
    cols = [((255, 143, 177), (255, 214, 90)), ((255, 240, 215), (110, 200, 255))]
    for k in range(2):
        a = pix.empty(f"axis{k}", (0, 0, 0), rot); a.rotation_euler = Euler((0, 0, math.radians(90 * k)))
        pix.box(f"bar{k}", cols[k][0], (3.0, 0.26, 0.24), (0, 0, 0.52), parent=a, pid=3)
        for s in (-1, 1):
            pix.cyl(f"disc{k}{s}", cols[k][1], 0.36, 0.14, (s * 1.34, 0, 0.55), parent=a, pid=4, verts=14)
            pix.cyl(f"dot{k}{s}", (245, 70, 90), 0.13, 0.16, (s * 1.34, 0, 0.62), parent=a, pid=5, verts=8)
    pix.sphere("pcap", (255, 214, 90), 0.2, (0, 0, 0.8), parent=rot, pid=5, seg=12, ring=8)
    return {"rot": rot}
fr = render_set("pinwheel", build_pinwheel, [i * 5.625 for i in range(16)], lambda P, d: rz(P["rot"], d))
strip(fr, f"{OUT}/pinwheel_16f.png", 8)

# ------------------------------------------------------------------ hammer (single arm, 16 frames over 360deg)
def build_hammer():
    root = pix.empty("root"); rot = pix.empty("rot", (0, 0, 0), root)
    pix.cyl("hbase", (96, 72, 130), 0.42, 0.22, (0, 0, 0.11), parent=root, pid=1, verts=16)
    pix.cyl("hhub", (120, 92, 160), 0.24, 0.5, (0, 0, 0.4), parent=rot, pid=2, verts=14)
    pix.box("harm", (216, 162, 98), (1.15, 0.2, 0.2), (0.72, 0, 0.5), parent=rot, pid=3)
    pix.box("hhead", (255, 92, 130), (0.62, 0.78, 0.62), (1.38, 0, 0.5), parent=rot, pid=4)
    pix.box("hband1", (255, 240, 215), (0.12, 0.8, 0.64), (1.2, 0, 0.5), parent=rot, pid=5)
    pix.box("hband2", (255, 240, 215), (0.12, 0.8, 0.64), (1.56, 0, 0.5), parent=rot, pid=5)
    pix.sphere("hcap", (255, 214, 90), 0.17, (0, 0, 0.72), parent=rot, pid=5, seg=10, ring=8)
    return {"rot": rot}
fr = render_set("hammer", build_hammer, [i * 22.5 for i in range(16)], lambda P, d: rz(P["rot"], d))
strip(fr, f"{OUT}/hammer_16f.png", 8)

# ------------------------------------------------------------------ portals (blue 4f + orange 4f)
def build_portal(col, glow):
    def b():
        root = pix.empty("root"); sw = pix.empty("sw", (0, 0, 0.18), root)
        pix.cyl("rim", col, 0.70, 0.16, (0, 0, 0.08), parent=root, pid=1, verts=22)
        pix.cyl("rim2", tuple(min(255, int(c * 1.18)) for c in col), 0.58, 0.20, (0, 0, 0.10), parent=root, pid=2, verts=22)
        pix.cyl("deep", (30, 24, 66), 0.47, 0.22, (0, 0, 0.11), parent=root, pid=3, verts=20)
        for k in range(3):
            a = pix.empty(f"arm{k}", (0, 0, 0), sw); a.rotation_euler = Euler((0, 0, math.radians(120 * k)))
            for j in range(4):
                r = 0.12 + 0.085 * j
                pix.sphere(f"sp{k}{j}", glow, 0.075 - 0.01 * j, (r, 0.0, 0.0), parent=a, pid=4, seg=6, ring=5)
                # curl each arm: offset in y by radius
                bpy.context.view_layer.objects.active = None
            for j, o in enumerate([c for c in a.children]):
                o.location = (0.12 + 0.085 * j, 0.05 * j - 0.04, 0.0)
        pix.sphere("core", (255, 255, 255), 0.07, (0, 0, 0.2), parent=root, pid=5, seg=8, ring=6)
        return {"sw": sw}
    return b
def ap_portal(P, d): rz(P["sw"], d)
fb = render_set("portal_blue", build_portal((90, 170, 255), (180, 235, 255)), [0, 30, 60, 90], ap_portal)
fo = render_set("portal_orange", build_portal((255, 150, 60), (255, 230, 150)), [0, 30, 60, 90], ap_portal)
strip(fb + fo, f"{OUT}/portal_8f.png", 4)

# ------------------------------------------------------------------ vortex (black hole, 8 frames over 90deg)
def build_vortex():
    root = pix.empty("root"); sp = pix.empty("sp", (0, 0, 0.06), root)
    pix.cyl("v0", (88, 54, 150), 1.0, 0.05, (0, 0, 0.025), parent=root, pid=1, verts=24)
    pix.cyl("v1", (60, 34, 112), 0.78, 0.07, (0, 0, 0.04), parent=root, pid=2, verts=24)
    pix.cyl("v2", (30, 18, 70), 0.52, 0.09, (0, 0, 0.05), parent=root, pid=3, verts=22)
    pix.cyl("v3", (8, 6, 20), 0.28, 0.11, (0, 0, 0.06), parent=root, pid=4, verts=18)
    for k in range(4):
        a = pix.empty(f"va{k}", (0, 0, 0), sp); a.rotation_euler = Euler((0, 0, math.radians(90 * k)))
        for j in range(7):
            r = 0.34 + 0.095 * j; ang = math.radians(26 * j)
            t = j / 6
            col = (int(255 - 70 * t), int(120 + 110 * t), int(230 + 25 * t))
            pix.sphere(f"vs{k}{j}", col, 0.085 - 0.006 * j, (r * math.cos(ang), r * math.sin(ang), 0.1), parent=a, pid=5, seg=6, ring=5)
    return {"sp": sp}
fr = render_set("vortex", build_vortex, [i * 11.25 for i in range(8)], lambda P, d: rz(P["sp"], d))
strip(fr, f"{OUT}/vortex_8f.png", 8)

# ------------------------------------------------------------------ geyser (6 frames)
def build_geyser(water=(96,180,244), col2=(150,215,255), foam=(240,252,255), rocks=((160,166,184),(190,196,212))):
    root = pix.empty("root")
    for i in range(9):
        a = math.radians(i * 40 + 10)
        pix.sphere(f"gr{i}", rocks[0] if i % 2 else rocks[1], 0.2, (0.62 * math.cos(a), 0.62 * math.sin(a), 0.1), (1.1, 1, 0.75), parent=root, pid=1, seg=8, ring=6)
    pix.cyl("gpool", water, 0.5, 0.08, (0, 0, 0.06), parent=root, pid=2, verts=18)
    dyn = {}
    dyn["bub"] = pix.sphere("bub", (230, 248, 255), 0.09, (0.12, -0.08, 0.14), parent=root, pid=3, seg=8, ring=6)
    dyn["dome"] = pix.sphere("dome", col2, 0.42, (0, 0, 0.08), (1, 1, 0.5), parent=root, pid=3, seg=14, ring=9)
    dyn["col"] = pix.cyl("col", col2, 0.30, 1.0, (0, 0, 0.5), parent=root, pid=4, verts=14, r2=0.2)
    dyn["top"] = pix.sphere("top", foam, 0.36, (0, 0, 1.0), (1, 1, 0.8), parent=root, pid=5, seg=12, ring=8)
    dyn["top2"] = pix.sphere("top2", (255, 255, 255), 0.2, (0.28, 0, 0.9), parent=root, pid=5, seg=8, ring=6)
    return dyn
def ap_geyser(P, st):
    for o in P.values(): o.hide_render = True; o.hide_viewport = True
    def show(k, loc=None, sc=None):
        o = P[k]; o.hide_render = False; o.hide_viewport = False
        if loc: o.location = loc
        if sc: o.scale = sc
    if st == 1: show("bub")
    elif st == 2: show("dome", (0, 0, 0.08), (0.8, 0.8, 0.4))
    elif st == 3: show("dome", (0, 0, 0.1), (1.0, 1.0, 0.9)); show("bub", (-0.1, 0.1, 0.5))
    elif st == 4:
        show("col", (0, 0, 0.9), (1, 1, 1.8)); show("top", (0, 0, 1.85), (1.05, 1.05, 0.85)); show("top2", (0.3, 0, 1.55))
    elif st == 5:
        show("col", (0, 0, 1.3), (0.9, 0.9, 2.6)); show("top", (0, 0, 2.65), (1.2, 1.2, 0.9)); show("top2", (-0.32, 0, 2.2))
fr = render_set("geyser", build_geyser, [0, 1, 2, 3, 4, 5], ap_geyser)
strip(fr, f"{OUT}/geyser_6f.png", 6)
fr = render_set("geyser_lava", lambda: build_geyser((255, 120, 40), (255, 170, 60), (255, 236, 150), ((84, 64, 76), (110, 86, 98))), [0, 1, 2, 3, 4, 5], ap_geyser)
strip(fr, f"{OUT}/geyser_lava_6f.png", 6)

# ------------------------------------------------------------------ mole (5 frames)
def build_mole():
    root = pix.empty("root")
    pix.cyl("mound", (156, 106, 74), 0.66, 0.14, (0, 0, 0.07), parent=root, pid=1, verts=18)
    pix.cyl("mhole", (35, 33, 55), 0.46, 0.16, (0, 0, 0.08), parent=root, pid=2, verts=16)
    body = pix.empty("body", (0, 0, 0), root); body.scale = (1.3, 1.3, 1.3)
    pix.sphere("mb", (84, 78, 118), 0.42, (0, 0, 0.45), (1, 1, 1.2), body, 3, 14, 10)
    pix.sphere("mbelly", (222, 190, 200), 0.3, (0, -0.2, 0.36), (1, 0.8, 1.0), body, 4, 10, 8)
    pix.sphere("mnose", (255, 130, 160), 0.1, (0, -0.4, 0.62), parent=body, pid=5, seg=8, ring=6)
    for s in (-1, 1):
        pix.sphere(f"me{s}", (255, 255, 255), 0.11, (s * 0.17, -0.34, 0.78), parent=body, pid=5, seg=8, ring=6)
        pix.sphere(f"mp{s}", NAVY, 0.055, (s * 0.17, -0.43, 0.78), parent=body, pid=6, seg=6, ring=5)
    pix.sphere("hat", (255, 214, 90), 0.4, (0, 0, 0.98), (1, 1, 0.55), body, 6, 12, 8)
    pix.cyl("hatb", (255, 190, 60), 0.46, 0.05, (0, 0, 0.9), parent=body, pid=6, verts=14)
    pix.sphere("lamp", (255, 255, 230), 0.07, (0, -0.28, 1.0), parent=body, pid=5, seg=6, ring=5)
    arms = []
    for s in (-1, 1):
        arms.append(pix.sphere(f"cl{s}", (255, 170, 190), 0.12, (s * 0.46, -0.18, 0.2), (1, 1, 0.8), body, 5, 8, 6))
    mouth = pix.sphere("mouth", (60, 20, 40), 0.09, (0, -0.4, 0.5), (1.5, 0.6, 1), body, 6, 8, 6)
    teeth = pix.box("teeth", (255, 255, 255), (0.1, 0.04, 0.07), (0, -0.44, 0.55), parent=body, pid=5)
    return {"body": body, "arms": arms, "mouth": mouth, "teeth": teeth, "hat": bpy.data.objects["hat"], "hatb": bpy.data.objects["hatb"], "lamp": bpy.data.objects["lamp"]}
def ap_mole(P, st):
    body = P["body"]; body.location = (0, 0, 0); body.scale = (1.3, 1.3, 1.3)
    for o in body.children: o.hide_render = False
    P["mouth"].hide_render = True; P["teeth"].hide_render = True
    for a in P["arms"]: a.location.z = 0.2
    if st == 0:
        for o in body.children: o.hide_render = True
    elif st in (1, 4):
        for o in body.children: o.hide_render = o.name not in ("hat", "hatb", "lamp")
        body.location = (0, 0, -1.0)
        for k in ("hat", "hatb", "lamp"): P[k].hide_render = False
    elif st == 2: pass
    elif st == 3:
        P["mouth"].hide_render = False; P["teeth"].hide_render = False
        for a in P["arms"]: a.location.z = 0.62
fr = render_set("mole", build_mole, [0, 1, 2, 3, 4], ap_mole)
strip(fr, f"{OUT}/mole_5f.png", 5)

# ------------------------------------------------------------------ gates (horizontal + vertical)
def build_gate(horizontal):
    def b():
        root = pix.empty("root")
        L, T = 1.8, 0.5
        n = 6
        for i in range(n):
            col = (255, 214, 90) if i % 2 == 0 else (96, 72, 130)
            seg = L / n
            if horizontal:
                pix.box(f"gs{i}", col, (seg, T, 0.62), (-L / 2 + seg * (i + 0.5), 0, 0.33), parent=root, pid=1 + i % 2)
            else:
                pix.box(f"gs{i}", col, (T, seg, 0.62), (0, -L / 2 + seg * (i + 0.5), 0.33), parent=root, pid=1 + i % 2)
        for s in (-1, 1):
            loc = (s * (L / 2 - 0.02), 0, 0.72) if horizontal else (0, s * (L / 2 - 0.02), 0.72)
            pix.cyl(f"post{s}", (170, 178, 196), 0.12, 0.2, loc, parent=root, pid=3, verts=10)
            pix.sphere(f"lamp{s}", (255, 80, 110), 0.1, (loc[0], loc[1], 0.88), parent=root, pid=4, seg=8, ring=6)
        return {"root": root}
    return b
fh = render_set("gate_h", build_gate(True), [0], lambda P, p: None)
fv = render_set("gate_v", build_gate(False), [0], lambda P, p: None)
strip(fh + fv, f"{OUT}/gates_2f.png", 2)

# ------------------------------------------------------------------ UFO (4 dirs x 4 frames)
def build_ufo():
    root = pix.empty("root"); fly = pix.empty("fly", (0, 0, 1.35), root)
    pix.sphere("disc", (176, 184, 208), 1.0, (0, 0, 0), (0.72, 0.72, 0.2), fly, 1, 18, 10)
    pix.sphere("disc2", (130, 140, 170), 1.0, (0, 0, -0.08), (0.5, 0.5, 0.14), fly, 2, 14, 8)
    pix.sphere("dome", (140, 236, 255), 0.4, (0, 0, 0.17), (1, 1, 0.9), fly, 3, 14, 10)
    pix.sphere("alien", (110, 230, 120), 0.2, (0, 0, 0.22), (1, 1, 1.1), fly, 4, 10, 8)
    for s in (-1, 1):
        pix.sphere(f"ae{s}", NAVY, 0.055, (s * 0.09, -0.17, 0.28), parent=fly, pid=5, seg=6, ring=5)
    lights = []
    for i in range(8):
        a = math.radians(i * 45)
        lights.append(pix.sphere(f"ul{i}", (255, 90, 120), 0.075, (0.7 * math.cos(a), 0.7 * math.sin(a), 0.0), parent=fly, pid=6, seg=6, ring=5))
    return {"root": root, "fly": fly, "lights": lights}
def ap_ufo(P, p):
    d, f = p
    tilt = {"down": (-14, 0), "right": (0, 14), "up": (14, 0), "left": (0, -14)}[d]
    P["fly"].rotation_euler = Euler((math.radians(tilt[0]), math.radians(tilt[1]), 0))
    for i, l in enumerate(P["lights"]):
        on = (i + f) % 4 == 0
        mat = l.data.materials[0]
        l.hide_render = False
        l.scale = (1.5, 1.5, 1.5) if on else (0.9, 0.9, 0.9)
        # recolor via a fresh material
        l.data.materials.clear(); l.data.materials.append(pix.mat((255, 240, 120) if on else (255, 90, 120)))
dirs = ["down", "right", "up", "left"]
fr = render_set("ufo", build_ufo, [(d, f) for d in dirs for f in range(4)], ap_ufo)
strip(fr, f"{OUT}/bird_ufo_4dir_4f.png", 4)

# ------------------------------------------------------------------ bat (4 dirs x 4 flap frames)
def build_bat():
    root = pix.empty("root"); fly = pix.empty("fly", (0, 0, 1.35), root)
    body = (92, 64, 140)
    pix.sphere("bbody", body, 1.0, (0, 0, 0), (0.36, 0.40, 0.38), fly, 1, 14, 10)
    pix.sphere("bbelly", (150, 120, 190), 1.0, (0, -0.12, -0.08), (0.24, 0.26, 0.24), fly, 1, 10, 8)
    for s in (-1, 1):
        pix.cyl(f"ear{s}", body, 0.1, 0.3, (s * 0.2, -0.04, 0.4), (0, s * 14, 0), parent=fly, pid=2, verts=6, r2=0.0)
        pix.sphere(f"beye{s}", (255, 230, 90), 0.1, (s * 0.16, -0.3, 0.1), parent=fly, pid=3, seg=8, ring=6)
        pix.sphere(f"bpup{s}", NAVY, 0.05, (s * 0.16, -0.39, 0.1), parent=fly, pid=4, seg=6, ring=5)
        pix.cyl(f"fang{s}", (255, 255, 255), 0.04, 0.12, (s * 0.07, -0.36, -0.1), (180, 0, 0), parent=fly, pid=5, verts=5, r2=0.0)
    wings = {}
    for s in (-1, 1):
        w = pix.empty(f"w{s}", (s * 0.32, 0.0, 0.05), fly)
        pix.sphere(f"wing{s}", (66, 44, 110), 1.0, (s * 0.46, 0.04, 0), (0.62, 0.30, 0.05), w, 6, 12, 8)
        pix.sphere(f"wing2{s}", (110, 84, 160), 1.0, (s * 0.78, 0.12, 0), (0.22, 0.18, 0.05), w, 7, 8, 6)
        wings[s] = w
    return {"root": root, "wings": wings}
def ap_bat(P, p):
    yaw, a = p
    P["root"].rotation_euler = Euler((0, 0, math.radians(yaw)))
    P["wings"][1].rotation_euler = Euler((0, math.radians(-a), 0))
    P["wings"][-1].rotation_euler = Euler((0, math.radians(a), 0))
dmap = {"down": 0, "right": 90, "up": 180, "left": 270}
fr = render_set("bat", build_bat, [(dmap[d], a) for d in dirs for a in (60, 20, -30, 20)], ap_bat)
strip(fr, f"{OUT}/bird_bat_4dir_4f.png", 4)

# ------------------------------------------------------------------ crab (2 rows x 4 frames) and penguin
def build_crab():
    root = pix.empty("root"); root.scale = (1.45, 1.45, 1.45); hop = pix.empty("hop", (0, 0, 0), root)
    shell = (255, 112, 104)
    pix.sphere("cb", shell, 1.0, (0, 0, 0.3), (0.5, 0.38, 0.28), hop, 1, 14, 10)
    pix.sphere("cb2", (255, 160, 140), 1.0, (0, -0.18, 0.26), (0.34, 0.2, 0.18), hop, 2, 10, 8)
    for s in (-1, 1):
        pix.cyl(f"stalk{s}", shell, 0.04, 0.2, (s * 0.15, -0.28, 0.58), parent=hop, pid=2, verts=6)
        pix.sphere(f"ceye{s}", (255, 255, 255), 0.09, (s * 0.15, -0.3, 0.7), parent=hop, pid=3, seg=8, ring=6)
        pix.sphere(f"cpup{s}", NAVY, 0.045, (s * 0.15, -0.38, 0.7), parent=hop, pid=4, seg=6, ring=5)
    claws = {}
    for s in (-1, 1):
        a = pix.empty(f"cl{s}", (s * 0.5, -0.1, 0.4), hop)
        pix.cyl(f"carm{s}", shell, 0.06, 0.34, (s * 0.12, -0.1, 0.08), (0, 0, 0), parent=a, pid=2, verts=6)
        pix.sphere(f"claw{s}", (255, 80, 90), 0.2, (s * 0.2, -0.18, 0.28), (1, 0.8, 0.9), a, 5, 10, 8)
        pix.box(f"cn{s}", (255, 240, 220), (0.07, 0.12, 0.1), (s * 0.2, -0.36, 0.28), parent=a, pid=6)
        claws[s] = a
    legs = []
    for s in (-1, 1):
        for k in range(3):
            legs.append(pix.box(f"leg{s}{k}", (230, 80, 80), (0.22, 0.05, 0.05), (s * 0.5, -0.14 + 0.14 * k, 0.1), (0, 0, s * 18), parent=hop, pid=2))
    return {"hop": hop, "claws": claws, "legs": legs}
def ap_crab(P, p):
    row, f = p
    P["hop"].location = (0, 0, 0.05 if f % 2 else 0)
    ph = f if row == 0 else (3 - f)
    P["claws"][1].rotation_euler = Euler((0, 0, math.radians(18 if ph % 2 else -10)))
    P["claws"][-1].rotation_euler = Euler((0, 0, math.radians(-10 if ph % 2 else 18)))
    for i, l in enumerate(P["legs"]):
        l.location.z = 0.1 + (0.07 if (i + ph) % 2 else 0)
fr = render_set("crab", build_crab, [(r, f) for r in range(2) for f in range(4)], ap_crab)
strip(fr, f"{OUT}/crab_2x4.png", 4)

def build_penguin():
    root = pix.empty("root"); root.scale = (1.35, 1.35, 1.35); face = pix.empty("face", (0, 0, 0), root); hop = pix.empty("hop", (0, 0, 0), face)
    pix.sphere("pb", (66, 96, 170), 1.0, (0, 0, 0.58), (0.36, 0.3, 0.5), hop, 1, 14, 10)
    pix.sphere("pbelly", (245, 248, 255), 1.0, (0, -0.1, 0.52), (0.25, 0.2, 0.4), hop, 2, 12, 8)
    pix.sphere("ph", (66, 96, 170), 0.27, (0, 0, 1.12), parent=hop, pid=1, seg=12, ring=9)
    pix.sphere("pface", (245, 248, 255), 0.18, (0, -0.1, 1.1), (1, 0.8, 1), hop, 2, 10, 8)
    pix.cyl("beak", (255, 160, 50), 0.07, 0.2, (0, -0.28, 1.08), (90, 0, 0), parent=hop, pid=3, verts=6, r2=0.0)
    for s in (-1, 1):
        pix.sphere(f"pe{s}", (255, 255, 255), 0.07, (s * 0.1, -0.22, 1.2), parent=hop, pid=4, seg=6, ring=5)
        pix.sphere(f"pp{s}", NAVY, 0.035, (s * 0.1, -0.28, 1.2), parent=hop, pid=5, seg=6, ring=5)
    fl = {}
    for s in (-1, 1):
        fl[s] = pix.empty(f"fl{s}", (s * 0.34, 0, 0.8), hop)
        pix.sphere(f"flip{s}", (52, 80, 150), 0.2, (s * 0.08, 0, -0.2), (0.4, 0.8, 1.4), fl[s], 6, 8, 6)
    # little scarf
    pix.cyl("scarf", (255, 92, 130), 0.24, 0.08, (0, 0, 0.92), parent=hop, pid=6, verts=12)
    feet = {}
    for s in (-1, 1):
        feet[s] = pix.sphere(f"foot{s}", (255, 160, 50), 0.13, (s * 0.15, -0.1, 0.05), (1, 1.4, 0.4), face, 3, 8, 6)
    return {"face": face, "hop": hop, "fl": fl, "feet": feet}
def ap_peng(P, p):
    row, f = p
    P["face"].rotation_euler = Euler((0, 0, math.radians(90 if row == 0 else -90)))
    ph = f % 4
    P["hop"].rotation_euler = Euler((0, math.radians((8, 0, -8, 0)[ph]), 0))
    P["hop"].location = (0, 0, 0.05 if ph in (1, 3) else 0)
    P["fl"][1].rotation_euler = Euler((0, math.radians((25, 0, -25, 0)[ph]), 0))
    P["fl"][-1].rotation_euler = Euler((0, math.radians((-25, 0, 25, 0)[ph]), 0))
    P["feet"][1].location.y = -0.1 + (0.1 if ph == 0 else -0.05 if ph == 2 else 0)
    P["feet"][-1].location.y = -0.1 + (-0.05 if ph == 0 else 0.1 if ph == 2 else 0)
fr = render_set("penguin", build_penguin, [(r, f) for r in range(2) for f in range(4)], ap_peng)
strip(fr, f"{OUT}/penguin_2x4.png", 4)
print("sprites done")
