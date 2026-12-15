"""Renders the big terrain courses (fine 0.5 grid + height field) to pixel-art backgrounds."""
import sys, os, math
sys.path.insert(0, "/home/claude/mini_golf/v2")
import numpy as np
import pix, courses
from courses import C, C0, MB, decor, wall_box, npid
from PIL import Image
import terrain

CS = terrain.CS
SIN, COS = math.sin(math.radians(50)), math.cos(math.radians(50))
BASE = {".": 0.0, "g": 0.0, "r": 0.0, "s": -0.10, "~": -0.34, "b": 0.0, "i": 0.0, "m": -0.06, "l": -0.30, "^": 0.0, "v": 0.0, "<": 0.0, ">": 0.0}

def shade(c, k): return tuple(int(max(0, min(255, v * k))) for v in c)

def palette_cols():
    gA, gB = C["grassA"], C["grassB"]
    greenA = C.get("greenA") or tuple(min(255, int(v * 0.88 + 36)) for v in gA)
    greenB = C.get("greenB") or tuple(min(255, int(v * 0.88 + 26)) for v in gB)
    roughB = C.get("roughB") or shade(C["rough"], 0.84)
    return [C["grassA"], C["grassB"], C["rough"], C["sand"], C["sandB"], C["waterA"], C["waterB"], C["wood"], C["woodB"], C["dirt"],
            C["iceA"], C["iceB"], C["mudA"], C["mudB"], C["lavaA"], C["lavaB"], C["beltA"], C["beltB"], greenA, greenB, roughB]

def top_mat(ch, i, j):
    h = (i * 73856093 ^ j * 19349663) & 0xffff
    if ch == ".": return (i // 4 + j // 4) % 2
    if ch == "g": return 18 + (i + j) % 2
    if ch == "r": return 20 if h % 5 == 0 else 2
    if ch == "s": return 4 if h % 3 == 0 else 3
    if ch == "~": return 5 + (i // 3 + j // 5) % 2
    if ch == "b": return 7 + (j % 2)
    if ch == "i": return 10 + (i // 2 + j // 2) % 2
    if ch == "m": return 13 if h % 3 == 0 else 12
    if ch == "l": return 14 + (i // 2 + j // 2) % 2
    return 16 + (i // 2 + j // 2) % 2

def build_ground2(R):
    rows, feats, NX, NY = R["rows"], R["terrain"], R["NX"], R["NY"]
    grid = [rows[NY - 1 - j] for j in range(NY)]          # grid[j][i], j bottom-first
    xs = np.arange(NX + 1) * CS; ys = np.arange(NY + 1) * CS
    VX, VY = np.meshgrid(xs, ys)
    Zh = terrain.hfun(feats, VX, VY)                       # (NY+1, NX+1)
    mb = MB(palette_cols())
    def cell(i, j):
        if 0 <= i < NX and 0 <= j < NY: return grid[j][i]
        return "#"
    for j in range(NY):
        for i in range(NX):
            ch = grid[j][i]
            if ch == "#": continue
            b = BASE.get(ch, 0.0)
            x0, x1, y0, y1 = i * CS, (i + 1) * CS, j * CS, (j + 1) * CS
            z = [Zh[j, i] + b, Zh[j, i + 1] + b, Zh[j + 1, i + 1] + b, Zh[j + 1, i] + b]
            mb.quad([(x0, y0, z[0]), (x1, y0, z[1]), (x1, y1, z[2]), (x0, y1, z[3])], (0, 0, 1), top_mat(ch, i, j))
            for di, dj in ((0, -1), (0, 1), (-1, 0), (1, 0)):
                n = cell(i + di, j + dj); nb = -0.7 if n == "#" else BASE.get(n, 0.0)
                if nb >= b - 1e-6: continue
                if dj != 0:
                    jv = j if dj < 0 else j + 1; ye = jv * CS
                    za, zb = Zh[jv, i] + b, Zh[jv, i + 1] + b; zc, zd = (Zh[jv, i] + nb, Zh[jv, i + 1] + nb) if n != "#" else (-0.7, -0.7)
                    mb.quad([(x0, ye, zc), (x1, ye, zd), (x1, ye, zb), (x0, ye, za)], (0, dj, 0), 9)
                else:
                    iv = i if di < 0 else i + 1; xe = iv * CS
                    za, zb = Zh[j, iv] + b, Zh[j + 1, iv] + b; zc, zd = (Zh[j, iv] + nb, Zh[j + 1, iv] + nb) if n != "#" else (-0.7, -0.7)
                    mb.quad([(xe, y0, zc), (xe, y1, zd), (xe, y1, zb), (xe, y0, za)], (di, 0, 0), 9)
    mb.obj("ground", 0)
    return grid, Zh

def build_walls2(grid, Zh, NX, NY):
    t = 0.30
    groups = {1: MB([C["walltop"], C["wallpink"]]), 2: MB([C["walltop"], C["wallcream"]])}
    def cell(i, j): return grid[j][i] if (0 <= i < NX and 0 <= j < NY) else "#"
    def box(mb, x0, x1, y0, y1, z0, z1):
        mb.quad([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], (0, 0, 1), 0)
        mb.quad([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], (0, -1, 0), 1)
        mb.quad([(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], (0, 1, 0), 1)
        mb.quad([(x0, y0, z0), (x0, y1, z0), (x0, y1, z1), (x0, y0, z1)], (-1, 0, 0), 1)
        mb.quad([(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)], (1, 0, 0), 1)
    for j in range(NY):
        for i in range(NX):
            ch = grid[j][i]
            if ch == "#": continue
            par = 1 if (i // 2 + j // 2) % 2 == 0 else 2
            hm = max(BASE.get(ch, 0.0), 0.0) + max(Zh[j, i], Zh[j, i + 1], Zh[j + 1, i], Zh[j + 1, i + 1])
            top = max(hm, 0.0) + 0.5
            for di, dj in ((0, -1), (0, 1), (-1, 0), (1, 0)):
                if cell(i + di, j + dj) != "#": continue
                if dj != 0:
                    ye = (j if dj < 0 else j + 1) * CS
                    box(groups[par], i * CS - t / 2, (i + 1) * CS + t / 2, ye - t / 2, ye + t / 2, -0.7, top)
                else:
                    xe = (i if di < 0 else i + 1) * CS
                    box(groups[par], xe - t / 2, xe + t / 2, j * CS + t / 2, (j + 1) * CS - t / 2, -0.7, top)
    for p, mb in groups.items():
        if mb.v: mb.obj(f"walls{p}", p)

def render_big(R, outdir, spec_pal=None):
    C.clear(); C.update(C0); C.update(spec_pal or {})
    W, H, CX, TY = R["W"], R["H"], R["CX"], R["TY"]
    pix.reset(W, H); courses._pid[0] = 10
    grid, Zh = build_ground2(R)
    NX, NY = R["NX"], R["NY"]
    build_walls2(grid, Zh, NX, NY)
    feats = R["terrain"]
    zf = lambda x, y: float(terrain.hfun(feats, np.array([x]), np.array([y]))[0])
    # decor sits on the height field
    courses.z_at = lambda g, x, y: zf(x, y) + BASE.get(grid[min(NY - 1, max(0, int(y / CS)))][min(NX - 1, max(0, int(x / CS)))], 0.0)
    tee, hole = R["tee"], R["hole"]
    zt, zh = zf(*tee), zf(*hole)
    pix.cyl("tee", C["tee"], 0.62, 0.05, (tee[0], tee[1], zt + 0.025), pid=0, verts=20)
    pix.cyl("holerim", C["holerim"], 0.40, 0.04, (hole[0], hole[1], zh + 0.02), pid=0, verts=18)
    pix.cyl("hole", C["hole"], 0.31, 0.06, (hole[0], hole[1], zh + 0.03), pid=0, verts=18)
    pix.cyl("pole", C["pole"], 0.045, 1.9, (hole[0], hole[1] + 0.05, zh + 0.95), pid=3, verts=8)
    pix.prism("flag", C["flag"], [(0.04, 1.86), (0.04, 1.30), (0.78, 1.58)], 0.04, (hole[0], hole[1] + 0.05, zh), None, 4)
    pix.sphere("poletop", (255, 214, 90), 0.07, (hole[0], hole[1] + 0.05, zh + 1.92), pid=3, seg=8, ring=6)
    for d in R["decor"] + R["bumpers"]:
        decor(None, d[0], d[1], d[2], d[3] if len(d) > 3 else None)
    pix.camera((CX, TY, 0), W, H)
    img, ids = pix.render_styled(R["id"], ret_ids=True)
    arr = np.array(img).astype(np.float32)
    ground = (ids == 0) & (arr[..., 3] > 0)
    RX = {"tree": (0.8, 0.45), "bush": (0.6, 0.32), "rock": (0.5, 0.26), "flower": (0.2, 0.1), "bumper": (0.85, 0.45), "cactus": (0.5, 0.26), "palm": (0.7, 0.38), "pine": (0.6, 0.34), "snowman": (0.45, 0.25), "grave": (0.4, 0.2), "pumpkin": (0.4, 0.22), "crystal": (0.45, 0.24), "lolli": (0.3, 0.16), "cane": (0.25, 0.14), "gear": (0.55, 0.3), "crate": (0.45, 0.26), "lantern": (0.25, 0.14), "shroom": (0.5, 0.28), "boulder": (0.65, 0.34), "iceblock": (0.45, 0.25), "puff": (0.6, 0.3), "shell": (0.18, 0.09), "barrel": (0.35, 0.2)}
    yy, xx = np.mgrid[0:H, 0:W]
    for d in R["decor"] + R["bumpers"]:
        rx, ry = RX[d[0]]
        z = courses.z_at(None, d[1], d[2])
        cx = W / 2 + (d[1] + 0.18 - CX) * pix.PXU; cy = H / 2 - ((d[2] - 0.05 - TY) * SIN + z * COS) * pix.PXU
        m = (((xx + .5 - cx) / (rx * pix.PXU)) ** 2 + ((yy + .5 - cy) / (ry * pix.PXU * SIN)) ** 2 <= 1) & ground
        arr[m, :3] = arr[m, :3] * 0.72 + np.array([30, 10, 70]) * 0.28
    arr[..., :3] = np.round(arr[..., :3] / 255 * 31) / 31 * 255
    img = Image.fromarray(arr.clip(0, 255).astype(np.uint8), "RGBA")
    img.save(os.path.join(outdir, f"{R['id']}_bg.png"))
    return img
