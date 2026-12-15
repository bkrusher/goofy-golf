"""Course generator: ascii layout -> 3D tile island (Blender Workbench) -> 180x320 pixel-art background + JSON."""
import sys, os, math, json, random
sys.path.insert(0, "/home/claude/mini_golf/v2")
import pix, bpy
from pix import Vector, Euler
import numpy as np
from PIL import Image

W, H = 180, 320
E = math.radians(pix.ELEV)
SIN, COS = math.sin(E), math.cos(E)
COLS = 9
ROWS = 15
TY = 8.55           # camera target y so the island sits low enough for a top HUD
CX = COLS / 2

C = dict(
    grassA=(108, 212, 98), grassB=(92, 194, 90), rough=(70, 166, 86), sand=(247, 220, 142), sandB=(238, 206, 124),
    waterA=(96, 180, 244), waterB=(76, 158, 228), wood=(216, 162, 98), woodB=(196, 142, 82), dirt=(156, 106, 74),
    wallpink=(255, 128, 160), wallcream=(255, 236, 206), walltop=(255, 247, 232), hole=(35, 33, 55), holerim=(244, 244, 236),
    tee=(120, 226, 200), flag=(255, 80, 110), pole=(250, 250, 244), bark=(160, 110, 76), leaf=(64, 176, 92), leaf2=(88, 200, 108),
    rock=(160, 166, 184), bump=(255, 92, 150), stem=(255, 236, 206), cactus=(70, 180, 100),
    iceA=(190, 236, 250), iceB=(168, 224, 246), mudA=(150, 100, 70), mudB=(132, 86, 60), lavaA=(255, 120, 40), lavaB=(255, 176, 64),
    beltA=(74, 80, 104), beltB=(90, 96, 120), pine=(52, 140, 100), snow=(250, 252, 255), crystal=(120, 240, 230), crystal2=(255, 120, 220),
    shroom=(236, 80, 96), cand1=(255, 110, 170), cand2=(255, 255, 255), pump=(255, 150, 40), stone=(170, 176, 196), metal=(150, 158, 176), glow=(255, 230, 130),
)
C0 = dict(C)

HEIGHT = {".": 0.0, "T": 0.0, "H": 0.0, "r": 0.0, "s": -0.12, "~": -0.34, "b": 0.0, "i": 0.0, "m": -0.06, "l": -0.30, "^": 0.0, "v": 0.0, "<": 0.0, ">": 0.0}

class MB:
    def __init__(self, cols): self.v, self.f, self.m, self.cols = [], [], [], cols
    def quad(self, p, out, mat):
        a, b, c = [Vector(x) for x in p[:3]]
        n = (b - a).cross(c - a)
        if n.dot(Vector(out)) < 0: p = p[::-1]
        i = len(self.v); self.v += [tuple(x) for x in p]; self.f.append((i, i + 1, i + 2, i + 3)); self.m.append(mat)
    def obj(self, name, pid=0):
        return pix.mesh_obj(name, self.v, self.f, self.m, self.cols, pid=pid)

def parse(rows):
    grid = {}
    for r, line in enumerate(rows):
        y = len(rows) - 1 - r
        for x, ch in enumerate(line): grid[(x, y)] = ch
    return grid

def build_ground(grid):
    cols = [C["grassA"], C["grassB"], C["rough"], C["sand"], C["sandB"], C["waterA"], C["waterB"], C["wood"], C["woodB"], C["dirt"],
            C["iceA"], C["iceB"], C["mudA"], C["mudB"], C["lavaA"], C["lavaB"], C["beltA"], C["beltB"]]
    mb = MB(cols)
    def top_mat(ch, x, y):
        k = (x + y) % 2
        return {"r": 2, "s": 3 + k, "~": 5 + k, "b": 7 + k, "i": 10 + k, "m": 12 + k, "l": 14 + k, "^": 16 + k, "v": 16 + k, "<": 16 + k, ">": 16 + k}.get(ch, k)
    for (x, y), ch in grid.items():
        if ch == "#": continue
        h = HEIGHT[ch]
        mb.quad([(x, y, h), (x + 1, y, h), (x + 1, y + 1, h), (x, y + 1, h)], (0, 0, 1), top_mat(ch, x, y))
        for dx, dy in ((0, -1), (0, 1), (-1, 0), (1, 0)):
            n = grid.get((x + dx, y + dy), "#")
            nh = -0.7 if n == "#" else HEIGHT[n]
            if nh < h:
                if dx == 0:
                    ye = y if dy < 0 else y + 1
                    mb.quad([(x, ye, nh), (x + 1, ye, nh), (x + 1, ye, h), (x, ye, h)], (0, dy, 0), 9)
                else:
                    xe = x if dx < 0 else x + 1
                    mb.quad([(xe, y, nh), (xe, y + 1, nh), (xe, y + 1, h), (xe, y, h)], (dx, 0, 0), 9)
    return mb.obj("ground", 0)

def wall_box(name, x0, x1, y0, y1, z0, z1, side, pid):
    mb = MB([C["walltop"], side])
    mb.quad([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], (0, 0, 1), 0)
    mb.quad([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], (0, -1, 0), 1)
    mb.quad([(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], (0, 1, 0), 1)
    mb.quad([(x0, y0, z0), (x0, y1, z0), (x0, y1, z1), (x0, y0, z1)], (-1, 0, 0), 1)
    mb.quad([(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)], (1, 0, 0), 1)
    return mb.obj(name, pid)

def build_walls(grid):
    t = 0.30
    n = 0
    for (x, y), ch in sorted(grid.items()):
        if ch == "#": continue
        h = HEIGHT[ch]
        side = C["wallpink"] if (x + y) % 2 == 0 else C["wallcream"]
        pid = 1 if (x + y) % 2 == 0 else 2
        for dx, dy in ((0, -1), (0, 1), (-1, 0), (1, 0)):
            if grid.get((x + dx, y + dy), "#") != "#": continue
            
            top = max(h, 0.0) + 0.5
            if dy != 0:
                ye = y if dy < 0 else y + 1
                wall_box(f"w{n}", x - t / 2, x + 1 + t / 2, ye - t / 2, ye + t / 2, -0.7, top, side, pid)
            else:
                xe = x if dx < 0 else x + 1
                wall_box(f"w{n}", xe - t / 2, xe + t / 2, y + t / 2, y + 1 - t / 2, -0.7, top, side, pid)
            n += 1

_pid = [10]
def npid(): _pid[0] += 1; return _pid[0]

def z_at(grid, x, y): return HEIGHT.get(grid.get((int(x), int(y)), "."), 0.0)

def decor(grid, kind, x, y, opt=None):
    z = z_at(grid, x, y); pid = npid(); opt = opt or {}
    if kind == "tree":
        pix.cyl("trunk", C["bark"], 0.17, 0.8, (x, y, z + 0.4), pid=pid, verts=10)
        pix.sphere("c1", C["leaf"], 0.72, (x, y, z + 1.25), (1, 1, 0.95), pid=pid, seg=14, ring=9)
        pix.sphere("c2", C["leaf2"], 0.5, (x - 0.08, y - 0.1, z + 1.85), pid=pid, seg=12, ring=8)
    elif kind == "bush":
        pix.sphere("bush", C["leaf"], 0.5, (x, y, z + 0.22), (1.1, 0.9, 0.75), pid=pid, seg=12, ring=8)
    elif kind == "rock":
        pix.sphere("rock", C["rock"], 0.42, (x, y, z + 0.16), (1.1, 0.9, 0.6), pid=pid, seg=8, ring=6)
    elif kind == "flower":
        col = opt.get("col", (255, 120, 160))
        pix.cyl("stem", C["leaf"], 0.03, 0.32, (x, y, z + 0.16), pid=pid, verts=6)
        pix.sphere("fl", col, 0.13, (x, y, z + 0.36), pid=pid, seg=8, ring=6)
        pix.sphere("fc", (255, 226, 110), 0.06, (x, y - 0.08, z + 0.40), pid=pid, seg=6, ring=4)
    elif kind == "bumper":
        pix.cyl("bstem", C["stem"], 0.30, 0.55, (x, y, z + 0.27), pid=pid, verts=14)
        pix.sphere("bcap", C["bump"], 0.72, (x, y, z + 0.70), (1, 1, 0.58), pid=pid, seg=18, ring=10)
        pix.sphere("bspot", (255, 230, 240), 0.14, (x - 0.22, y - 0.28, z + 1.06), (1, 1, 0.5), pid=pid, seg=8, ring=5)
    elif kind == "cactus":
        pix.cyl("ct", C["cactus"], 0.24, 1.1, (x, y, z + 0.55), pid=pid, verts=12)
        pix.sphere("ctt", C["cactus"], 0.24, (x, y, z + 1.1), pid=pid, seg=10, ring=6)
        pix.cyl("ca", C["cactus"], 0.12, 0.38, (x + 0.3, y, z + 0.6), (0, 90, 0), pid=pid, verts=8)
        pix.cyl("cb", C["cactus"], 0.12, 0.45, (x + 0.5, y, z + 0.82), pid=pid, verts=8)
        pix.sphere("cbt", C["cactus"], 0.12, (x + 0.5, y, z + 1.05), pid=pid, seg=8, ring=5)

    elif kind == "palm":
        pix.cyl("ptrunk", C["bark"], 0.12, 1.5, (x, y, z + 0.75), (0, 7, 0), pid=pid, verts=8, r2=0.09)
        for k in range(6):
            a = k * 60
            e = pix.empty(f"pl{k}", (x + 0.1, y, z + 1.52)); e.rotation_euler = Euler((0, 0, math.radians(a)))
            pix.box(f"leaf{k}", C["leaf"] if k % 2 else C["leaf2"], (0.8, 0.2, 0.06), (0.4, 0, -0.1), (0, 22, 0), parent=e, pid=pid)
        pix.sphere("coco", (130, 84, 56), 0.1, (x + 0.1, y - 0.1, z + 1.42), pid=pid, seg=6, ring=5)
        pix.sphere("coco2", (130, 84, 56), 0.1, (x + 0.2, y + 0.06, z + 1.4), pid=pid, seg=6, ring=5)
    elif kind == "pine":
        pix.cyl("pntrunk", C["bark"], 0.12, 0.4, (x, y, z + 0.2), pid=pid, verts=8)
        for i, (r, zz) in enumerate(((0.72, 0.65), (0.56, 1.1), (0.4, 1.5))):
            pix.cyl(f"pc{i}", C["pine"], r, 0.62, (x, y, z + zz), pid=pid, verts=10, r2=0.05)
        pix.cyl("psnow", C["snow"], 0.2, 0.3, (x, y, z + 1.85), pid=pid, verts=8, r2=0.0)
        pix.sphere("psn2", C["snow"], 0.3, (x - 0.1, y - 0.28, z + 0.95), (1, 0.6, 0.5), pid=pid, seg=8, ring=6)
    elif kind == "snowman":
        pix.sphere("sm1", C["snow"], 0.38, (x, y, z + 0.36), pid=pid, seg=12, ring=8)
        pix.sphere("sm2", C["snow"], 0.28, (x, y, z + 0.9), pid=pid, seg=12, ring=8)
        pix.sphere("sm3", C["snow"], 0.2, (x, y, z + 1.28), pid=pid, seg=10, ring=8)
        pix.cyl("smhat", (43, 45, 66), 0.17, 0.2, (x, y, z + 1.52), pid=pid, verts=8)
        pix.cyl("smhat2", (43, 45, 66), 0.26, 0.04, (x, y, z + 1.42), pid=pid, verts=10)
        pix.cyl("smnose", (255, 150, 50), 0.04, 0.2, (x, y - 0.2, z + 1.28), (90, 0, 0), pid=pid, verts=5, r2=0.0)
        pix.cyl("smscarf", (255, 92, 120), 0.22, 0.07, (x, y, z + 1.1), pid=pid, verts=10)
    elif kind == "grave":
        pix.box("gb", C["stone"], (0.5, 0.14, 0.5), (x, y, z + 0.25), pid=pid)
        pix.sphere("gt", C["stone"], 0.25, (x, y, z + 0.5), (1, 0.28, 0.9), pid=pid, seg=10, ring=6)
        pix.box("gc1", (110, 116, 140), (0.07, 0.04, 0.26), (x, y - 0.08, z + 0.36), pid=pid)
        pix.box("gc2", (110, 116, 140), (0.2, 0.04, 0.07), (x, y - 0.08, z + 0.42), pid=pid)
    elif kind == "pumpkin":
        pix.sphere("pk", C["pump"], 0.34, (x, y, z + 0.26), (1.1, 1, 0.82), pid=pid, seg=12, ring=8)
        pix.cyl("pks", (90, 150, 70), 0.06, 0.16, (x, y, z + 0.55), pid=pid, verts=6)
        pix.sphere("pke1", (255, 230, 120), 0.06, (x - 0.12, y - 0.3, z + 0.3), pid=pid, seg=6, ring=4)
        pix.sphere("pke2", (255, 230, 120), 0.06, (x + 0.12, y - 0.3, z + 0.3), pid=pid, seg=6, ring=4)
    elif kind == "crystal":
        for i, (dx, dy, h, col) in enumerate(((0, 0, 0.95, C["crystal"]), (0.22, -0.1, 0.62, C["crystal2"]), (-0.2, -0.06, 0.5, C["crystal"]))):
            pix.cyl(f"cr{i}", col, 0.14, h, (x + dx, y + dy, z + h / 2), pid=pid, verts=5, r2=0.0)
    elif kind == "lolli":
        pix.cyl("ls", C["cand2"], 0.04, 1.0, (x, y, z + 0.5), pid=pid, verts=6)
        pix.sphere("lo", C["cand1"], 0.4, (x, y - 0.05, z + 1.1), (1, 0.25, 1), pid=pid, seg=14, ring=10)
        pix.sphere("li", C["cand2"], 0.26, (x, y - 0.12, z + 1.1), (1, 0.2, 1), pid=pid, seg=12, ring=8)
        pix.sphere("lc", C["cand1"], 0.12, (x, y - 0.16, z + 1.1), (1, 0.2, 1), pid=pid, seg=8, ring=6)
    elif kind == "cane":
        pix.cyl("cn", C["cand2"], 0.08, 0.9, (x, y, z + 0.45), pid=pid, verts=8)
        pix.cyl("cnh", C["cand2"], 0.08, 0.36, (x + 0.18, y, z + 0.9), (0, 90, 0), pid=pid, verts=8)
        for i, zz in enumerate((0.2, 0.46, 0.72)):
            pix.cyl(f"cb{i}", C["cand1"], 0.09, 0.1, (x, y, z + zz), pid=pid, verts=8)
        pix.cyl("cbh", C["cand1"], 0.09, 0.1, (x + 0.28, y, z + 0.9), (0, 90, 0), pid=pid, verts=8)
    elif kind == "gear":
        pix.cyl("ge", C["metal"], 0.46, 0.14, (x, y, z + 0.07), pid=pid, verts=16)
        for i in range(8):
            a = math.radians(i * 45)
            pix.box(f"gt{i}", C["metal"], (0.2, 0.16, 0.14), (x + 0.5 * math.cos(a), y + 0.5 * math.sin(a), z + 0.07), (0, 0, i * 45), pid=pid)
        pix.cyl("gh", (80, 86, 110), 0.16, 0.18, (x, y, z + 0.09), pid=pid, verts=10)
    elif kind == "crate":
        pix.box("cr", C["wood"], (0.5, 0.5, 0.5), (x, y, z + 0.25), pid=pid)
        pix.box("crb1", C["woodB"], (0.54, 0.08, 0.54), (x, y - 0.2, z + 0.25), pid=pid)
        pix.box("crb2", C["woodB"], (0.54, 0.08, 0.54), (x, y + 0.2, z + 0.25), pid=pid)
    elif kind == "lantern":
        pix.cyl("lp", (60, 62, 90), 0.05, 1.1, (x, y, z + 0.55), pid=pid, verts=6)
        pix.sphere("lb", C["glow"], 0.17, (x, y, z + 1.18), pid=pid, seg=8, ring=6)
        pix.cyl("lcap", (60, 62, 90), 0.2, 0.07, (x, y, z + 1.38), pid=pid, verts=8, r2=0.05)
    elif kind == "shroom":
        pix.cyl("ms", C["stem"], 0.14, 0.45, (x, y, z + 0.22), pid=pid, verts=8)
        pix.sphere("mc", C["shroom"], 0.42, (x, y, z + 0.52), (1, 1, 0.65), pid=pid, seg=12, ring=8)
        pix.sphere("msp1", (255, 245, 235), 0.07, (x - 0.14, y - 0.2, z + 0.78), pid=pid, seg=6, ring=4)
        pix.sphere("msp2", (255, 245, 235), 0.06, (x + 0.16, y - 0.1, z + 0.76), pid=pid, seg=6, ring=4)
    elif kind == "boulder":
        pix.sphere("bo", C["rock"], 0.62, (x, y, z + 0.3), (1.1, 0.95, 0.72), pid=pid, seg=10, ring=7)
        pix.sphere("bo2", tuple(int(c * 0.85) for c in C["rock"]), 0.3, (x + 0.4, y - 0.1, z + 0.14), (1, 1, 0.7), pid=pid, seg=8, ring=6)
    elif kind == "iceblock":
        pix.box("ib", C["iceB"], (0.5, 0.5, 0.58), (x, y, z + 0.29), (0, 0, 12), pid=pid)
        pix.box("ib2", C["iceA"], (0.3, 0.3, 0.34), (x + 0.36, y - 0.12, z + 0.17), (0, 0, -18), pid=pid)
    elif kind == "puff":
        for i, (dx, dy, r) in enumerate(((0, 0, 0.42), (0.34, 0.05, 0.32), (-0.32, 0.02, 0.3), (0.05, -0.2, 0.3))):
            pix.sphere(f"cp{i}", (255, 255, 255), r, (x + dx, y + dy, z + 0.28), (1, 1, 0.8), pid=pid, seg=10, ring=7)
    elif kind == "shell":
        pix.sphere("sh", (255, 196, 210), 0.14, (x, y, z + 0.05), (1, 1, 0.45), pid=pid, seg=8, ring=5)
    elif kind == "barrel":
        pix.cyl("ba", C["woodB"], 0.28, 0.6, (x, y, z + 0.3), pid=pid, verts=10)
        pix.cyl("bb1", (90, 96, 120), 0.3, 0.06, (x, y, z + 0.18), pid=pid, verts=10)
        pix.cyl("bb2", (90, 96, 120), 0.3, 0.06, (x, y, z + 0.44), pid=pid, verts=10)

def tee_and_hole(grid, tee, hole):
    z = 0.0
    pix.cyl("tee", C["tee"], 0.62, 0.05, (tee[0], tee[1], 0.025), pid=0, verts=20)
    pix.cyl("holerim", C["holerim"], 0.40, 0.04, (hole[0], hole[1], 0.02), pid=0, verts=18)
    pix.cyl("hole", C["hole"], 0.31, 0.06, (hole[0], hole[1], 0.03), pid=0, verts=18)
    pix.cyl("pole", C["pole"], 0.045, 1.9, (hole[0] + 0.0, hole[1] + 0.05, 0.95), pid=3, verts=8)
    pix.prism("flag", C["flag"], [(0.04, 1.86), (0.04, 1.30), (0.78, 1.58)], 0.04, (hole[0], hole[1] + 0.05, 0), None, 4)
    pix.sphere("poletop", (255, 214, 90), 0.07, (hole[0], hole[1] + 0.05, 1.92), pid=3, seg=8, ring=6)

def proj(x, y, z=0.0):
    """world -> pixel (float) in the 180x320 course image"""
    px = W / 2 + (x - CX) * pix.PXU
    py = H / 2 - ((y - TY) * SIN + z * COS) * pix.PXU
    return px, py

def render_course(spec, outdir):
    C.clear(); C.update(C0); C.update(spec.get("pal", {}))
    grid = parse(spec["rows"])
    pix.reset(W, H)
    _pid[0] = 10
    build_ground(grid)
    build_walls(grid)
    tee_and_hole(grid, spec["tee"], spec["hole"])
    for d in spec["decor"] + spec.get("bumpers", []):
        decor(grid, d[0], d[1], d[2], d[3] if len(d) > 3 else None)
    pix.camera((CX, TY, 0), W, H)
    img, ids = pix.render_styled(spec["id"], ret_ids=True)
    # soft blob shadows from decor on ground pixels only
    arr = np.array(img).astype(np.float32)
    ground = (ids == 0) & (arr[..., 3] > 0)
    for d in spec["decor"] + spec.get("bumpers", []):
        k = d[0]
        rx, ry = {"tree": (0.8, 0.45), "bush": (0.6, 0.32), "rock": (0.5, 0.26), "flower": (0.2, 0.1), "bumper": (0.85, 0.45), "cactus": (0.5, 0.26), "palm": (0.7, 0.38), "pine": (0.6, 0.34), "snowman": (0.45, 0.25), "grave": (0.4, 0.2), "pumpkin": (0.4, 0.22), "crystal": (0.45, 0.24), "lolli": (0.3, 0.16), "cane": (0.25, 0.14), "gear": (0.55, 0.3), "crate": (0.45, 0.26), "lantern": (0.25, 0.14), "shroom": (0.5, 0.28), "boulder": (0.65, 0.34), "iceblock": (0.45, 0.25), "puff": (0.6, 0.3), "shell": (0.18, 0.09), "barrel": (0.35, 0.2)}[k]
        cx, cy = proj(d[1] + 0.18, d[2] - 0.05)
        yy, xx = np.mgrid[0:H, 0:W]
        m = (((xx + .5 - cx) / (rx * pix.PXU)) ** 2 + ((yy + .5 - cy) / (ry * pix.PXU * SIN)) ** 2 <= 1) & ground
        arr[m, :3] = arr[m, :3] * 0.72 + np.array([30, 10, 70]) * 0.28
    arr[..., :3] = np.round(arr[..., :3] / 255 * 31) / 31 * 255
    img = Image.fromarray(arr.clip(0, 255).astype(np.uint8), "RGBA")
    img.save(os.path.join(outdir, f"{spec['id']}_bg.png"))
    return img

if __name__ == "__main__":
    import courses_data
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for spec in courses_data.COURSES:
        img = render_course(spec, out)
        bg = Image.new("RGBA", img.size, (176, 220, 255, 255)); bg.alpha_composite(img)
        bg.resize((W * 3, H * 3), Image.NEAREST).convert("RGB").save(f"/tmp/{spec['id']}_t.png")
        print("rendered", spec["id"])
