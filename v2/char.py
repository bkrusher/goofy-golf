"""Goofy golfer rig + poses -> pixel sprites. Frame 80x80, anchor (feet) at (40,56)."""
import math, os, json, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pix, bpy
from pix import Vector, Euler, Quaternion
from PIL import Image

FRAME, ANCHOR = 80, (40, 56)
TZ = (ANCHOR[1] - FRAME / 2) / (math.cos(math.radians(pix.ELEV)) * pix.PXU)   # target z so the origin lands on row 56
HEAD_UP = -30
PXU_C = pix.PXU   # tilt faces up toward the 50deg camera
HIP_Z = 0.66
L1, L2 = 0.42, 0.40       # arm bones
T1, T2 = 0.27, 0.25       # leg bones
SH = 0.62                 # shoulder height in torso space
INK = (43, 45, 66); PINK = (255, 125, 150); SKY = (130, 205, 255); RED = (255, 70, 90)

CHARS = {
    "mochi":  dict(body=(255, 143, 177), shorts=(86, 96, 190),  acc="bear",   accc=(255, 143, 177), accc2=(255, 205, 220)),
    "waffle": dict(body=(255, 196, 77),  shorts=(214, 84, 90),  acc="beanie", accc=(66, 190, 190),  accc2=(255, 125, 160)),
    "pickle": dict(body=(120, 208, 112), shorts=(255, 226, 120), acc="sprout", accc=(60, 160, 80),   accc2=(60, 160, 80)),
    "bao":    dict(body=(112, 190, 255), shorts=(255, 130, 150), acc="cap",    accc=(240, 80, 90),   accc2=(240, 80, 90)),
}

def mix(c, w, t):  # blend toward colour w by t
    return tuple(int(c[i] * (1 - t) + w[i] * t) for i in range(3))

def build(p):
    pix.reset(FRAME, FRAME)
    B = {}
    body, shorts = p["body"], p["shorts"]
    belly = mix(body, (255, 255, 255), 0.5)
    B["root"] = root = pix.empty("root")
    B["hips"] = hips = pix.empty("hips", (0, 0, HIP_Z), root)
    B["torso"] = torso = pix.empty("torso", (0, 0, 0), hips)
    pix.sphere("body", body, 1.0, (0, 0, 0.36), (0.50, 0.42, 0.46), torso, 3, 18, 12)
    pix.sphere("belly", belly, 1.0, (0, -0.17, 0.30), (0.32, 0.2, 0.3), torso, 3, 14, 8)
    pix.sphere("shorts", shorts, 1.0, (0, 0, 0.07), (0.53, 0.45, 0.27), hips, 2, 18, 10); B["shorts"] = bpy.data.objects["shorts"]
    bum = (255, 205, 185)
    for s in (-1, 1):
        pix.sphere("bum%d" % s, bum, 0.28, (s * 0.2, 0.12, 0.0), (1, 1, 1), hips, 2, 14, 8)
    # head
    B["head"] = head = pix.empty("head", (0, 0, 0.80), torso)
    pix.sphere("headmesh", body, 1.0, (0, 0, 0.5), (0.68, 0.62, 0.60), head, 4, 20, 14)
    # arms / legs
    for k, s in (("A", -1), ("B", 1)):
        sh = pix.empty("sh" + k, (s * 0.5, 0, SH), torso, quat=True); B["sh" + k] = sh
        pix.sphere("shs" + k, body, 0.13, (0, 0, 0), parent=sh, pid=6)
        pix.cyl("up" + k, body, 0.11, L1, (0, 0, -L1 / 2), parent=sh, pid=6, verts=12)
        el = pix.empty("el" + k, (0, 0, -L1), sh, quat=True); B["el" + k] = el
        pix.cyl("fo" + k, body, 0.10, L2, (0, 0, -L2 / 2), parent=el, pid=6, verts=12)
        hand = pix.sphere("hand" + k, (255, 252, 240), 0.17, (0, 0, -L2 - 0.04), parent=el, pid=7, seg=14, ring=9)
        B["hand" + k] = hand
        hp = pix.empty("hip" + k, (s * 0.22, 0, 0), hips, quat=True); B["hip" + k] = hp
        pix.cyl("th" + k, body, 0.14, T1, (0, 0, -T1 / 2), parent=hp, pid=1, verts=12)
        kn = pix.empty("kn" + k, (0, 0, -T1), hp, quat=True); B["kn" + k] = kn
        pix.cyl("sn" + k, body, 0.13, T2, (0, 0, -T2 / 2), parent=kn, pid=1, verts=12)
        an = pix.empty("an" + k, (0, 0, -T2), kn, quat=True); B["an" + k] = an
        pix.sphere("foot" + k, (255, 248, 235), 1.0, (0, -0.07, -0.06), (0.17, 0.27, 0.12), an, 1, 14, 8)
    # finger for the flip-off (extends along forearm axis of arm B)
    B["finger"] = pix.cyl("finger", (255, 252, 240), 0.085, 0.38, (0, 0, 0), parent=B["root"], pid=9, verts=10)
    # club (hangs along local -z from the grip)
    B["club"] = club = pix.empty("club", (0, 0, 0), root, quat=True)
    LEN = 1.15
    pix.cyl("shaft", (190, 198, 214), 0.04, LEN, (0, 0, -LEN / 2), parent=club, pid=8, verts=8)
    pix.cyl("grip", (255, 140, 50), 0.065, 0.36, (0, 0, -0.18), parent=club, pid=8, verts=10)
    pix.box("chead", (190, 198, 214), (0.34, 0.14, 0.11), (0, -0.03, -LEN - 0.02), parent=club, pid=8)
    # face parts
    F = {}
    def add(group, polys, col=INK, y=-0.50, thick=0.10):
        F.setdefault(group, [])
        for i, poly in enumerate(polys):
            F[group].append(pix.prism(f"{group}{i}", col, poly, thick, (0, y, 0), head, 4))
    EX, EZ = 0.24, 0.60
    both = lambda f: [f(-EX), f(EX)]
    add("eyes_open", both(lambda x: [(x + (px - x) * 0.95, EZ + (pz - EZ) * 1.35) for px, pz in pix.circle(x, EZ, .10)]))
    add("eyes_wide", both(lambda x: [(x + (px - x), EZ + (pz - EZ) * 1.3) for px, pz in pix.circle(x, EZ, .13)]))
    add("eyes_happy", both(lambda x: pix.stroke([(x - .10, EZ - .03), (x - .05, EZ + .04), (x, EZ + .06), (x + .05, EZ + .04), (x + .10, EZ - .03)], .07)))
    add("eyes_closed", both(lambda x: pix.stroke([(x - .10, EZ + .02), (x - .05, EZ - .03), (x, EZ - .045), (x + .05, EZ - .03), (x + .10, EZ + .02)], .065)))
    add("eyes_angry", both(lambda x: [(x + (px - x), EZ - .02 + (pz - EZ + .02) * 1.3) for px, pz in pix.circle(x, EZ - .02, .09)]))
    add("eyes_squint", [pix.stroke([(-EX - .07, EZ + .08), (-EX + .05, EZ), (-EX - .07, EZ - .08)], .055),
                        pix.stroke([(EX + .07, EZ + .08), (EX - .05, EZ), (EX + .07, EZ - .08)], .055)])
    add("brows_angry", [pix.stroke([(-EX - .14, EZ + .19), (-EX + .10, EZ + .09)], .055), pix.stroke([(EX + .14, EZ + .19), (EX - .10, EZ + .09)], .055)])
    add("brows_sad", [pix.stroke([(-EX - .12, EZ + .10), (-EX + .10, EZ + .19)], .05), pix.stroke([(EX + .12, EZ + .10), (EX - .10, EZ + .19)], .05)])
    add("mouth_smile", [pix.stroke([(-.16, .30), (-.08, .22), (0, .19), (.08, .22), (.16, .30)], .07)])
    add("mouth_frown", [pix.stroke([(-.14, .18), (-.07, .26), (0, .28), (.07, .26), (.14, .18)], .07)])
    add("mouth_flat", [pix.rect(0, .24, .26, .06)])
    add("mouth_o", [pix.circle(0, .22, .075)])
    D = lambda w, top, depth: [(w * math.cos(math.pi * t / 12), top - depth * math.sin(math.pi * t / 12)) for t in range(0, 13)]
    add("mouth_grin", [D(.15, .31, .17)])
    add("mouth_shout", [D(.20, .35, .26)])
    add("tongue", [[(0.02 + 0.075 * math.cos(2 * math.pi * i / 10), .16 + .06 * math.sin(2 * math.pi * i / 10)) for i in range(10)]], PINK, y=-0.51, thick=0.10)
    add("cheeks", [pix.circle(-.42, .34, .075), pix.circle(.42, .34, .075)], mix(body, (255, 90, 130), 0.55), y=-0.40, thick=0.10)
    add("sweat", [[(.58, 1.00), (.66, .86), (.62, .78), (.54, .78), (.50, .86)]], SKY, y=-0.30, thick=0.10)
    add("vein", [pix.stroke([(-.45, .98), (-.33, .98)], .05), pix.stroke([(-.39, .92), (-.39, 1.04)], .05),
                 pix.stroke([(-.45, 1.04), (-.33, 0.92)], .0001)], RED, y=-0.30, thick=0.10)
    B["face"] = F

    # ---------------- polish pass: details that make the 3/4 sprite read as a designed character ----------------
    accent = p["shorts"]; lite = mix(accent, (255, 255, 255), 0.45); dark = mix(accent, (20, 10, 50), 0.45)
    # sneakers: white body (existing foot), coloured toe cap, heel tab, dark sole, white sock cuff
    for k in "AB":
        an = B["an" + k]
        pix.sphere("toe" + k, accent, 1.0, (0, -0.15, -0.055), (0.14, 0.14, 0.085), an, 1, 12, 8)
        pix.sphere("heel" + k, accent, 1.0, (0, 0.12, -0.04), (0.11, 0.08, 0.09), an, 1, 10, 6)
        pix.sphere("sole" + k, (60, 62, 92), 1.0, (0, -0.07, -0.135), (0.175, 0.285, 0.035), an, 1, 12, 6)
        pix.cyl("sock" + k, (255, 252, 244), 0.145, 0.07, (0, 0, 0.02), parent=an, pid=1, verts=12)
    # waistband + buckle on the shorts
    pix.cyl("belt", lite, 1.0, 0.075, (0, 0, 0.20), parent=hips, pid=2, verts=22, scale=(0.50, 0.425, 1))
    pix.box("buckle", (255, 232, 150), (0.12, 0.04, 0.09), (0, -0.425, 0.20), parent=hips, pid=2)
    # sweatbands on both wrists
    for k in "AB":
        pix.cyl("band" + k, lite, 0.125, 0.085, (0, 0, -L2 + 0.04), parent=B["el" + k], pid=7, verts=12)
    # eye highlights ride along with each eye shape so they toggle with it
    for grp, r, dx, dz in (("eyes_open", .10, -.035, .07), ("eyes_wide", .13, -.045, .08), ("eyes_angry", .09, -.03, .05)):
        for i, ex in enumerate((-EX, EX)):
            F[grp].append(pix.prism(f"{grp}hl{i}", (255, 255, 255), pix.circle(ex + dx, EZ + dz, 0.038, 8), 0.10, (0, -0.545, 0), head, 4))
    # accessories
    A = []
    acc, c1, c2 = p["acc"], p["accc"], p["accc2"]
    if acc == "bear":
        for s in (-1, 1):
            A.append(pix.sphere("ear%d" % s, c1, 0.21, (s * 0.46, 0.02, 1.00), (1, 0.6, 1), head, 5, 12, 8))
            A.append(pix.sphere("earin%d" % s, c2, 0.11, (s * 0.46, -0.07, 1.00), (1, 0.5, 1), head, 5, 10, 6))
    elif acc == "beanie":
        A.append(pix.sphere("beanie", c1, 1.0, (0, 0, 0.80), (0.71, 0.65, 0.50), head, 5, 18, 10))
        A.append(pix.cyl("brim", mix(c1, (255, 255, 255), 0.35), 0.70, 0.13, (0, 0, 0.74), parent=head, pid=5, verts=20, scale=(1, 0.93, 1)))
        A.append(pix.sphere("pom", c2, 0.2, (0, 0, 1.32), parent=head, pid=5, seg=12, ring=8))
    elif acc == "sprout":
        A.append(pix.cyl("stem", c1, 0.05, 0.30, (0, 0, 1.22), parent=head, pid=5, verts=8))
        for s in (-1, 1):
            A.append(pix.sphere("leaf%d" % s, (96, 200, 100), 0.17, (s * 0.15, 0, 1.40), (1.5, 0.5, 0.8), head, 5, 10, 6, rot=(0, -s * 25, 0)))
    elif acc == "cap":
        A.append(pix.sphere("capdome", c1, 1.0, (0, 0, 0.90), (0.70, 0.64, 0.40), head, 5, 18, 10))
        A.append(pix.sphere("capbtn", c1, 0.08, (0, 0, 1.24), parent=head, pid=5, seg=10, ring=6))
        A.append(pix.box("visor", mix(c1, (0, 0, 0), 0.2), (0.56, 0.26, 0.05), (0, -0.56, 0.86), (-8, 0, 0), head, 5))
    B["acc"] = A
    return B

# ---------- IK ----------
def ik2(s, t, l1, l2, pole):
    d = t - s; dist = d.length
    dist = max(min(dist, (l1 + l2) * 0.995), abs(l1 - l2) + 1e-3)
    dirn = d.normalized()
    cosA = (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist)
    A = math.acos(max(-1, min(1, cosA)))
    pp = pole - dirn * pole.dot(dirn)
    if pp.length < 1e-4: pp = Vector((0, 0, 1)).cross(dirn)
    pp.normalize()
    u = dirn * math.cos(A) + pp * math.sin(A)
    elbow = s + u * l1
    f = (s + dirn * dist - elbow).normalized()
    return u.normalized(), f

DOWN = Vector((0, 0, -1))
def set_chain(j1, j2, u, f):
    q1 = DOWN.rotation_difference(u)
    j1.rotation_mode = 'QUATERNION'; j1.rotation_quaternion = q1
    j2.rotation_mode = 'QUATERNION'; j2.rotation_quaternion = DOWN.rotation_difference(q1.inverted() @ f)

def upd(): bpy.context.view_layer.update()

# ---------- poses ----------
DEF = dict(yaw=0, dz=0, lean=0, sway=0, twist=0, head=(0, 0, 0), shorts=0.0,
           hA=(-0.64, -0.06, 0.50), hB=(0.64, -0.06, 0.50), pA=(-0.6, 0.6, -0.3), pB=(0.6, 0.6, -0.3),
           fA=(-0.22, 0, 0.14), fB=(0.22, 0, 0.14),
           eyes="eyes_open", mouth="mouth_smile", brows=None, extra=(), club=None, headhand=None, tilt=0)

def P(**kw):
    d = dict(DEF); d.update(kw); return d

def PP(base, **kw):
    d = dict(base); d.update(kw); return P(**d)

def mirror(p):
    q = dict(p)
    f = lambda v: (-v[0], v[1], v[2])
    q["hA"], q["hB"] = f(p["hB"]), f(p["hA"])
    q["pA"], q["pB"] = f(p["pB"]), f(p["pA"])
    q["fA"], q["fB"] = f(p["fB"]), f(p["fA"])
    q["sway"], q["twist"] = -p["sway"], -p["twist"]
    h = p["head"]; q["head"] = (h[0], -h[1], -h[2])
    return q

def anims():
    A = {}
    A["idle"] = [P(), P(dz=-0.04, hA=(-0.66, -0.04, 0.46), hB=(0.66, -0.04, 0.46), head=(0, 0, 4))]
    # swing (facing screen-right). club: grip point, direction from grip toward head (root-local)
    sw = dict(yaw=14, fA=(-0.36, 0.0, 0.14), fB=(0.36, 0.0, 0.14), mouth="mouth_flat", pA=(-1, 0.5, -0.2), pB=(1, 0.5, -0.2))
    A["swing"] = [
        PP(sw, lean=14, club=((-0.08, -0.52, 0.95), (0.55, -0.25, -0.8)), head=(8, 0, -6)),
        PP(sw, lean=4, twist=-26, club=((-0.38, -0.30, 1.35), (-0.50, 0.30, 0.80)), head=(0, 0, 14), mouth="mouth_o", eyes="eyes_wide"),
        PP(sw, lean=16, twist=22, club=((-0.05, -0.58, 0.92), (0.75, -0.25, -0.60)), head=(8, 0, -12), eyes="eyes_squint", mouth="mouth_shout"),
        PP(sw, lean=0, twist=40, club=((0.28, -0.48, 1.30), (0.80, -0.10, 0.60)), head=(-4, 0, -16), eyes="eyes_happy", mouth="mouth_grin"),
    ]
    # --- disappointed ---
    hp = dict(eyes="eyes_closed", brows="brows_sad", pB=(1.0, 0.2, -0.1))
    A["facepalm"] = [
        PP(hp, lean=4, head=(6, 0, 0), mouth="mouth_frown", headhand=(0.05, -0.66, 0.58)),
        PP(hp, lean=8, head=(14, 0, 0), dz=-0.06, mouth="mouth_frown", headhand=(0.05, -0.66, 0.58), extra=("sweat",)),
        PP(hp, lean=9, head=(16, 0, 8), dz=-0.08, mouth="mouth_flat", headhand=(0.05, -0.66, 0.58), extra=("sweat",)),
        PP(hp, lean=8, head=(14, 0, -8), dz=-0.06, mouth="mouth_frown", headhand=(0.05, -0.66, 0.58), extra=("sweat",)),
    ]
    fo = dict(eyes="eyes_angry", brows="brows_angry", hA=(-0.68, -0.05, 0.95), pA=(-1, 0.4, 0), pB=(1.0, 0.1, -0.7), extra=("finger",))
    A["flipoff"] = [
        PP(fo, lean=-2, hB=(0.98, -0.2, 1.55), mouth="mouth_flat"),
        PP(fo, lean=-5, head=(-4, 0, -6), hB=(0.98, -0.2, 1.95), mouth="mouth_frown", extra=("finger", "vein")),
        PP(fo, lean=-7, head=(-6, 0, 6), hB=(0.98, -0.2, 2.05), mouth="mouth_shout"),
        PP(fo, lean=-5, head=(-4, 0, -6), hB=(0.98, -0.2, 1.95), mouth="mouth_frown", extra=("finger", "vein")),
    ]
    # --- overjoyed ---
    mo = dict(yaw=180, shorts=-0.36, lean=26, head=(-6, 0, 168), fA=(-0.26, 0, 0.14), fB=(0.26, 0, 0.14),
              eyes="eyes_happy", mouth="mouth_grin", extra=("tongue",))
    A["moon"] = [
        PP(mo, sway=0, hA=(-0.62, 0.25, 0.98), pA=(-1, 0, 0.3), hB=(0.95, 0.15, 2.0), pB=(1, 0.2, 0.2)),
        PP(mo, sway=-10, twist=-10, hA=(-0.62, 0.25, 0.98), pA=(-1, 0, 0.3), hB=(1.1, 0.1, 2.15), pB=(1, 0.2, 0.2)),
        PP(mo, sway=0, hA=(-0.62, 0.25, 0.98), pA=(-1, 0, 0.3), hB=(0.95, 0.15, 2.0), pB=(1, 0.2, 0.2)),
        PP(mo, sway=10, twist=10, hA=(-0.62, 0.25, 0.98), pA=(-1, 0, 0.3), hB=(1.1, 0.1, 2.15), pB=(1, 0.2, 0.2)),
    ]
    kr = dict(dz=-0.26, fA=(-0.56, -0.05, 0.14), fB=(0.56, -0.05, 0.14), mouth="mouth_shout", eyes="eyes_squint", extra=("cheeks_off",))
    K = [
        PP(kr, lean=4, head=(6, 0, 0), hA=(-1.15, -0.1, 0.95), pA=(-1, 0.4, -0.3), hB=(1.15, -0.1, 0.95), pB=(1, 0.4, -0.3)),
        PP(kr, lean=-6, head=(-4, 0, 8), twist=10, hA=(-1.0, -0.2, 2.45), pA=(-1, 0.2, 0.1), hB=(0.55, -0.15, 1.25), pB=(1, 0.4, -0.3), dz=-0.30),
        PP(kr, lean=2, head=(2, 0, 0), hA=(-1.0, -0.2, 2.45), pA=(-1, 0.2, 0.1), hB=(1.0, -0.2, 2.45), pB=(1, 0.2, 0.1), dz=-0.34),
        PP(kr, lean=-6, head=(-4, 0, -8), twist=-10, hB=(1.0, -0.2, 2.45), pB=(1, 0.2, 0.1), hA=(-0.55, -0.15, 1.25), pA=(-1, 0.4, -0.3), dz=-0.30),
    ]
    A["krump"] = [K[0], K[1], K[2], K[3], K[0], mirror(K[1]), K[2], mirror(K[3])]
    return A

def apply_pose(B, p):
    root, hips, torso, head = B["root"], B["hips"], B["torso"], B["head"]
    root.rotation_euler = Euler((0, 0, math.radians(p["yaw"])))
    hips.location = (0, 0, HIP_Z + p["dz"])
    torso.rotation_euler = Euler((math.radians(p["lean"]), math.radians(p["sway"]), math.radians(p["twist"])))
    hd = p["head"]
    head.rotation_euler = Euler([math.radians(hd[0] + HEAD_UP), math.radians(hd[1]), math.radians(hd[2])])
    B["shorts"].location = (0, 0, 0.07 + p["shorts"])
    B["shorts"].scale = (0.53, 0.45, 0.27) if p["shorts"] == 0 else (0.56, 0.47, 0.25)
    upd()
    rw = root.matrix_world
    # face
    for g, objs in B["face"].items():
        on = g in (p["eyes"], p["mouth"], p["brows"], "cheeks") and not ("cheeks_off" in p["extra"] and g == "cheeks") or g in p["extra"]
        for o in objs: o.hide_render = not on
    B["finger"].hide_render = "finger" not in p["extra"]
    # club
    club = B["club"]
    hA, hB = Vector(p["hA"]), Vector(p["hB"])
    if p["club"]:
        G, dr = Vector(p["club"][0]), Vector(p["club"][1]).normalized()
        club.location = G; club.rotation_quaternion = DOWN.rotation_difference(dr)
        hA, hB = G + Vector((-0.07, 0, 0)), G + dr * 0.26 + Vector((0.07, 0, 0))
        for o in club.children: o.hide_render = False
    else:
        for o in club.children: o.hide_render = True
    B["handB"].scale = (1.35, 1.35, 1.35) if p["headhand"] else (1, 1, 1)
    if p["headhand"]:
        hB = rw.inverted() @ (head.matrix_world @ Vector(p["headhand"]))
    # arms
    tinv = torso.matrix_world.inverted()
    for k, h, pole in (("A", hA, p["pA"]), ("B", hB, p["pB"])):
        sh = B["sh" + k]
        s = sh.location.copy()
        t = tinv @ (rw @ h)
        pl = tinv.to_3x3() @ (rw.to_3x3() @ Vector(pole))
        u, f = ik2(s, t, L1, L2, pl)
        set_chain(sh, B["el" + k], u, f)
    # legs
    hinv = hips.matrix_world.inverted()
    for k, ft in (("A", p["fA"]), ("B", p["fB"])):
        hp = B["hip" + k]
        s = hp.location.copy()
        t = hinv @ (rw @ Vector(ft))
        u, f = ik2(s, t, T1, T2, Vector((0, -1, 0.25)))
        set_chain(hp, B["kn" + k], u, f)
    upd()
    for k in "AB":
        kw = B["kn" + k].matrix_world.to_quaternion()
        B["an" + k].rotation_mode = 'QUATERNION'
        B["an" + k].rotation_quaternion = kw.inverted() @ root.matrix_world.to_quaternion()
    upd()
    hp_root = root.matrix_world.inverted() @ B["handB"].matrix_world.translation
    B["finger"].location = hp_root + Vector((0, 0, 0.17 + 0.17))
    B["finger"].rotation_euler = Euler((0, 0, 0))
    upd()

def render_char(name, params, only=None, out=None):
    B = build(params)
    pix.camera((0, 0, TZ), FRAME, FRAME, pxu=PXU_C)
    res = {}
    for an, plist in anims().items():
        if only and an not in only: continue
        res[an] = []
        for i, p in enumerate(plist):
            apply_pose(B, p)
            res[an].append(pix.render_styled(f"{name}_{an}_{i}"))
    return res

def sheet(res, scale=3, bg=(255, 244, 224)):
    cols = max(len(v) for v in res.values())
    S = FRAME * scale
    im = Image.new("RGBA", (cols * S, len(res) * S), bg + (255,))
    for r, (an, fr) in enumerate(res.items()):
        for c, f in enumerate(fr):
            im.alpha_composite(f.resize((S, S), Image.NEAREST), (c * S, r * S))
    return im.convert("RGB")

if __name__ == "__main__":
    only = sys.argv[2].split(",") if len(sys.argv) > 2 else None
    res = render_char("mochi", CHARS["mochi"], only)
    sheet(res).save(sys.argv[1])
