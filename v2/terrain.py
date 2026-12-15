"""Terrain generator.
Takes a 9x15 template hole (worlds.Hole or a classic course) and builds a big organic course:
  * hole length scaled by par (par 4/5 can't be reached in one shot), curvy outline, bulging pockets
  * fine 0.5-unit grid: fairway '.', rough 'r', green 'g', sand 's', water '~' ... (+ the template's own ice/mud/lava/belts)
  * height features (hills, berms, plateaus) shared with the game (same formulas in world.js)
  * decor placed away from the ball's path, tee and hole
"""
import math, random
import numpy as np
from scipy import ndimage as ndi
from collections import deque
from PIL import Image

CS = 0.5
SX = 2.0
PADX = 3.0
PADY = 2.6
NXU = 24.0                      # map width in world units (all maps)
NX = int(NXU / CS)
GROUND = set(".rsimbg^v<>")
HAZ = set("~l")
YPU = 14.0                      # yards per world unit (same as the game)
YARDS = {3: (120, 215), 4: (360, 460), 5: (490, 590)}     # real-life hole lengths by par
TD = {3: 12.0, 4: 28.0, 5: 38.0}  # fallback
def hole_target(hid, par):
    """each hole gets its own length: two hashed uniforms averaged, so most holes sit near the middle like real courses"""
    import zlib
    a = (zlib.crc32((hid + "a").encode()) % 10007) / 10007.0; b = (zlib.crc32((hid + "b").encode()) % 10007) / 10007.0
    lo, hi = YARDS[par]; return (lo + (hi - lo) * (a + b) / 2) / YPU
SMOOTH_T = "~lsmir"

# ------------------------------------------------------------------ height field (mirrors world.js groundH)
def hfun(feats, X, Y):
    Z = np.zeros_like(X, dtype=np.float64)
    for f in feats:
        k = f["k"]
        if k == "h":
            c, s = math.cos(f["a"]), math.sin(f["a"]); dx, dy = X - f["x"], Y - f["y"]
            u0, u1 = dx * c + dy * s, -dx * s + dy * c
            d2 = (u0 / f["rx"]) ** 2 + (u1 / f["ry"]) ** 2
            Z += np.where(d2 < 1, f["h"] * (1 - d2) ** 2, 0.0)
        elif k == "b":
            x0, y0, x1, y1 = f["x0"], f["y0"], f["x1"], f["y1"]; vx, vy = x1 - x0, y1 - y0; L2 = vx * vx + vy * vy or 1e-9
            t = np.clip(((X - x0) * vx + (Y - y0) * vy) / L2, 0, 1)
            d = np.hypot(X - (x0 + t * vx), Y - (y0 + t * vy))
            Z += np.where(d < f["w"], f["h"] * (1 - (d / f["w"]) ** 2) ** 2, 0.0)
        elif k == "p":
            d = np.hypot((X - f["x"]) / f["rx"], (Y - f["y"]) / f["ry"])
            t = np.clip((1 - d) / f["e"], 0, 1)
            Z += np.where(d < 1, f["h"] * t * t * (3 - 2 * t), 0.0)
    return Z

# ------------------------------------------------------------------ noise helpers
def lownoise(shape, period, nrng):
    ny, nx = shape
    gy, gx = max(2, int(ny / period) + 3), max(2, int(nx / period) + 3)
    a = nrng.uniform(-1, 1, (gy, gx)).astype(np.float32)
    im = Image.fromarray(a, "F").resize((nx, ny), Image.BICUBIC)
    return np.array(im, dtype=np.float64)

def ell(X, Y, cx, cy, rx, ry, ang=0.0):
    c, s = math.cos(ang), math.sin(ang); dx, dy = X - cx, Y - cy
    return np.hypot((dx * c + dy * s) / rx, (-dx * s + dy * c) / ry)

# ------------------------------------------------------------------ main
class Course:
    pass

def build(h, world, seed, targets=None):
    """h: source hole (g[y][x] bottom-first, obs, bump, wind, tee, hole, par, id, name, short, wi). returns spec dict"""
    rng = random.Random(seed); nrng = np.random.RandomState(seed % (2 ** 31))
    par = h.par
    src = np.array([list(r) for r in h.g])              # 15 x 9, row 0 = bottom
    tx_s, ty_s = h.tee; hx_s, hy_s = h.hole

    # ---- 1. row scale mapping (y)
    special = [any(c in "~lsmib^v<>r" for c in src[r]) for r in range(15)]
    def mark(y0, y1):
        for r in range(max(0, int(math.floor(y0))), min(14, int(math.floor(y1))) + 1): special[r] = True
    for o in h.obs:
        if "x" in o: mark(o["y"] - 0.9, o["y"] + 0.9)
        if o["type"] == "portal":
            for p in (o["a"], o["b"]): mark(p[1] - .5, p[1] + .5)
        if "path" in o: mark(min(a[1] for a in o["path"]) - .4, max(a[1] for a in o["path"]) + .4)
    for b in h.bump: mark(b[2] - .9, b[2] + .9)
    for z in h.wind: mark(z["rect"][1], z["rect"][3])
    rt, rh = int(math.floor(ty_s)), int(math.floor(hy_s))
    wts = [(1.0 if special[r] else 2.2) for r in range(15)]
    cover = sum(wts[r] * max(0.0, min(r + 1, hy_s) - max(r, ty_s)) for r in range(15))
    Dt = hole_target(h.id, par) if targets is None else targets[par]; dxn = (hx_s - tx_s) * SX
    Dy = math.sqrt(max(Dt * Dt - dxn * dxn, (0.55 * Dt) ** 2))
    s = Dy / cover
    if par == 3: s = min(max(s, 0.5), 1.5)
    END = 1.45
    scale = [(s * wts[r] if rt <= r <= rh else END) for r in range(15)]
    B = [PADY]
    for r in range(15): B.append(B[-1] + scale[r])
    NYU = math.ceil((B[15] + PADY) * 2) / 2
    NY = int(NYU / CS)
    F = lambda y: float(np.interp(y, range(16), B))
    amp = {3: rng.uniform(0.3, 1.3), 4: rng.uniform(1.0, 2.2), 5: rng.uniform(1.4, 3.0)}[par]
    lam, ph = rng.uniform(20, 32), rng.uniform(0, 6.28)
    wx = lambda y: amp * np.sin(2 * np.pi * (np.asarray(y) - PADY) / lam + ph)
    mapx = lambda x, yn: PADX + x * SX + float(wx(yn))
    mapp = lambda x, y: (mapx(x, F(y)), F(y))

    xs = (np.arange(NX) + .5) * CS; ys = (np.arange(NY) + .5) * CS
    XX, YY = np.meshgrid(xs, ys)
    # ---- 2. sample template
    v = np.interp(YY, B, range(16), left=-1, right=99)
    u = (XX - PADX - wx(YY)) / SX
    iu, iv = np.floor(u).astype(int), np.floor(v).astype(int)
    inr = (iu >= 0) & (iu < 9) & (iv >= 0) & (iv < 15)
    S = np.full((NY, NX), "#", dtype="<U1")
    S[inr] = src[iv[inr], iu[inr]]
    island0 = S != "#"
    # organic bulges
    N1 = lownoise((NY, NX), 9, nrng); N2 = lownoise((NY, NX), 4, nrng); N3 = lownoise((NY, NX), 6, nrng)
    edge = island0 & ~ndi.binary_erosion(island0, iterations=2)
    ey, ex = np.nonzero(edge)
    bul = np.zeros((NY, NX), bool)
    if len(ey):
        for _ in range({3: 3, 4: 5, 5: 7}[par]):
            k = rng.randrange(len(ey)); cx, cy = xs[ex[k]], ys[ey[k]]
            bul |= ell(XX, YY, cx, cy, rng.uniform(1.4, 3.4), rng.uniform(1.4, 3.4), rng.uniform(0, 3.14)) + 0.15 * N2 < 1
    isl = ndi.gaussian_filter(np.where(island0, 1.0, 0.0), 2.3) + 0.42 * N1 + 0.14 * N2 + 0.5 * bul
    island = isl > 0.5
    island = ndi.binary_opening(island, iterations=1); island = ndi.binary_closing(island, iterations=1)
    # structured + smoothed types
    C = np.full((NY, NX), "#", dtype="<U1")
    C[island] = "."
    Sx = np.where(island & (S == "#"), ".", S)
    for ch in "^v<>b":
        m = island & (Sx == ch); C[m] = ch
    for t in ("m", "s", "i", "r", "~", "l"):
        ind = (Sx == t).astype(float)
        if ind.sum() < 6: continue
        bl = ndi.gaussian_filter(ind, 2.0) + 0.16 * N3 + 0.07 * N2
        C[island & (bl > 0.5) & (C != "b") & ~np.isin(C, list("^v<>"))] = t
    # ---- 3. tee / hole
    tee = mapp(tx_s, ty_s); hole = mapp(hx_s, hy_s)
    dT = np.hypot(XX - tee[0], YY - tee[1]); dH = np.hypot(XX - hole[0], YY - hole[1])
    C[(dT < 2.6) & ~island] = "."; C[(dH < 3.6) & ~island] = "."
    island = C != "#"
    C[(dT < 1.5) & np.isin(C, list("~lsm")) ] = "."; C[(dH < 1.7) & np.isin(C, list("~lsm"))] = "."
    C[(dT < 1.8)] = np.where(C[(dT < 1.8)] == "#", ".", C[(dT < 1.8)])
    # keep only the component that holds the tee
    lab, n = ndi.label(C != "#")
    ti, tj = int(tee[0] / CS), int(tee[1] / CS)
    keep = lab == lab[tj, ti]
    C[~keep] = "#"
    island = C != "#"

    # ---- 4. connectivity (repair by carving a corridor if water/walls cut it)
    def bfs(start, goal, passable):
        prev = {start: None}; q = deque([start])
        while q:
            cur = q.popleft()
            if cur == goal: break
            j, i = cur
            for dj, di in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nj, ni = j + dj, i + di
                if 0 <= nj < NY and 0 <= ni < NX and (nj, ni) not in prev and passable[nj, ni]: prev[(nj, ni)] = cur; q.append((nj, ni))
        if goal not in prev: return None
        path = []; c = goal
        while c is not None: path.append(c); c = prev[c]
        return path[::-1]
    sj, si = int(tee[1] / CS), int(tee[0] / CS); gj, gi = int(hole[1] / CS), int(hole[0] / CS)
    gp = np.isin(C, list(GROUND))
    path = bfs((sj, si), (gj, gi), gp)
    if path is None:                                    # carve through whatever is in the way
        pth = bfs((sj, si), (gj, gi), C != "#") or bfs((sj, si), (gj, gi), np.ones((NY, NX), bool))
        for (j, i) in pth:
            for dj in (-1, 0, 1):
                for di in (-1, 0, 1):
                    jj, ii = j + dj, i + di
                    if 0 <= jj < NY and 0 <= ii < NX and C[jj, ii] in "#~l": C[jj, ii] = "."
        island = C != "#"; gp = np.isin(C, list(GROUND)); path = bfs((sj, si), (gj, gi), gp)
    route = np.array([[(i + .5) * CS, (j + .5) * CS] for j, i in path])
    # smooth route a bit
    if len(route) > 8:
        k = 5; pad = np.pad(route, ((k, k), (0, 0)), mode="edge"); ker = np.ones(2 * k + 1) / (2 * k + 1)
        route = np.stack([np.convolve(pad[:, 0], ker, "valid"), np.convolve(pad[:, 1], ker, "valid")], 1)
    cum = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(route, axis=0).T))]); RL = cum[-1]
    def route_at(f):
        t = f * RL; i = int(np.searchsorted(cum, t)); i = min(max(i, 1), len(route) - 1)
        seg = cum[i] - cum[i - 1] or 1e-9; w = (t - cum[i - 1]) / seg
        p = route[i - 1] * (1 - w) + route[i] * w; d = route[i] - route[i - 1]; n = math.hypot(*d) or 1
        return p, d / n

    # ---- 5. fairway / rough / green / bunkers / ponds
    rm = np.ones((NY, NX), bool); rj = np.clip((route[:, 1] / CS).astype(int), 0, NY - 1); ri = np.clip((route[:, 0] / CS).astype(int), 0, NX - 1)
    rm[rj, ri] = False
    dr = ndi.distance_transform_edt(rm) * CS
    de = ndi.distance_transform_edt(island) * CS
    wf = {3: 2.9, 4: 2.7, 5: 2.6}[par] * rng.uniform(0.9, 1.15)
    dre = dr + 1.1 * N2 + 0.5 * N1
    base = C == "."
    Rg = 3.5 if par == 3 else 3.1
    rough = base & ((dre > wf) | (de < 0.9 + 0.5 * N3 * 0.5)) & (dT > 2.8) & (dH > Rg + 0.9)
    C[rough] = "r"
    C[(C == ".") & (dH < Rg + 0.5 * N2)] = "g"
    C[(C == "r") & (dH < Rg - 0.4)] = "g"
    C[(dH < Rg + 0.5 * N2 + 0.3) & np.isin(C, list("^v<>ib"))] = "g"      # no belts, ice or berms on the green
    green_zone = (dH < Rg + 0.9) & (C != "#")
    placed = {"bunkers": 0, "ponds": 0}
    def paint_blob(mask, ch, allow="r.g"):
        m = mask & np.isin(C, list(allow)) & (dT > 3.0) & (dH > 2.3)
        C[m] = ch; return int(m.sum())
    nb = {3: rng.randint(2, 3), 4: rng.randint(3, 5), 5: rng.randint(4, 6)}[par]
    # approach direction into the hole
    pend, dend = route_at(0.97)
    gside = [rng.choice([-1, 1]), rng.choice([-1, 1])]
    for k in range(min(2, nb)):                          # greenside bunkers
        ang = math.atan2(dend[1], dend[0]) + math.pi + gside[k] * rng.uniform(0.9, 2.0) * (1 if k == 0 else 1)
        r_ = rng.uniform(Rg + 0.9, Rg + 1.9); cx, cy = hole[0] + math.cos(ang) * r_, hole[1] + math.sin(ang) * r_
        placed["bunkers"] += bool(paint_blob(ell(XX, YY, cx, cy, rng.uniform(1.2, 1.9), rng.uniform(1.0, 1.5), rng.uniform(0, 3.14)) + 0.16 * N2 < 1, "s"))
    for k in range(nb - 2):                              # fairway bunkers
        f = rng.uniform(0.28, 0.82); p, d = route_at(f); nrm = np.array([-d[1], d[0]]) * rng.choice([-1, 1])
        off = rng.choice([rng.uniform(wf - 0.3, wf + 1.0), rng.uniform(0.0, 0.8)]) if par > 3 else rng.uniform(wf - 0.3, wf + 1.0)
        c = p + nrm * off
        placed["bunkers"] += bool(paint_blob(ell(XX, YY, c[0], c[1], rng.uniform(1.3, 2.3), rng.uniform(1.0, 1.7), math.atan2(d[1], d[0])) + 0.16 * N2 < 1, "s"))
    if par >= 4 or rng.random() < 0.35:                  # ponds beside / half-across the fairway
        for _ in range(rng.randint(1, 2) if par > 3 else 1):
            f = rng.uniform(0.3, 0.75); p, d = route_at(f); nrm = np.array([-d[1], d[0]]) * rng.choice([-1, 1])
            c = p + nrm * rng.uniform(wf * 0.55, wf * 1.1)
            mk = ell(XX, YY, c[0], c[1], rng.uniform(1.8, 2.8), rng.uniform(1.8, 3.0), math.atan2(d[1], d[0])) + 0.2 * N2 < 1
            trial = C.copy(); m = mk & np.isin(trial, list("r.s")) & (dT > 4) & (dH > 4.5); trial[m] = "~"
            if bfs((sj, si), (gj, gi), np.isin(trial, list(GROUND))) is not None and m.sum() > 6:
                C = trial; placed["ponds"] += 1
    # ---- 5b. missing the green must hurt: extra bunkers, water and mud ringed around the back and sides of the green
    rng2 = random.Random(seed * 31 + 7)
    ang0 = math.atan2(dend[1], dend[0])                  # direction of play at the green
    def ring_pos(rel, r_): return hole[0] + math.cos(ang0 + rel) * r_, hole[1] + math.sin(ang0 + rel) * r_
    rels = [0.0, 0.9, -0.9, 1.7, -1.7]; rng2.shuffle(rels)
    for rel in rels[:rng2.randint(2, 3) if par == 3 else rng2.randint(3, 4)]:
        cx, cy = ring_pos(rel + rng2.uniform(-0.25, 0.25), rng2.uniform(Rg + 0.7, Rg + 1.7))
        placed["bunkers"] += bool(paint_blob(ell(XX, YY, cx, cy, rng2.uniform(1.2, 1.9), rng2.uniform(1.0, 1.5), rng2.uniform(0, 3.14)) + 0.16 * N2 < 1, "s"))
    if rng2.random() < 0.65:                             # a pond hugging the back or one side of the green
        for rel in rng2.sample([0.0, 1.2, -1.2], 3):
            cx, cy = ring_pos(rel, rng2.uniform(Rg + 1.5, Rg + 2.4))
            mk = ell(XX, YY, cx, cy, rng2.uniform(1.5, 2.3), rng2.uniform(1.4, 2.2), rng2.uniform(0, 3.14)) + 0.2 * N2 < 1
            trial = C.copy(); m = mk & np.isin(trial, list("r.s")) & (dT > 4) & (dH > Rg + 0.6); trial[m] = "~"
            if m.sum() > 6 and bfs((sj, si), (gj, gi), np.isin(trial, list(GROUND))) is not None:
                C = trial; placed["ponds"] += 1; break
    if rng2.random() < 0.45:                             # sticky mud just off the green
        cx, cy = ring_pos(rng2.choice([0.0, 1.3, -1.3, 2.2, -2.2]), rng2.uniform(Rg + 1.0, Rg + 2.0))
        mk = ell(XX, YY, cx, cy, rng2.uniform(1.2, 1.8), rng2.uniform(1.0, 1.5), rng2.uniform(0, 3.14)) + 0.16 * N2 < 1
        m = mk & np.isin(C, list("r.")) & (dT > 3.0) & (dH > Rg + 0.6); C[m] = "m"
    C[(dT < 1.4) & ~np.isin(C, list("#"))] = "."
    C[(dH < 0.9) & (C != "#")] = "g"
    island = C != "#"

    # ---- 6. obstacles (map coordinates, nudge to valid ground, clear of tee/hole)
    def okcell(x, y, clear=0.0):
        j, i = int(y / CS), int(x / CS)
        if not (0 <= j < NY and 0 <= i < NX) or C[j, i] not in GROUND: return False
        if clear > 0:
            rr = int(math.ceil(clear / CS))
            for dj in range(-rr, rr + 1):
                for di in range(-rr, rr + 1):
                    if math.hypot(dj, di) * CS > clear: continue
                    jj, ii = j + dj, i + di
                    if not (0 <= jj < NY and 0 <= ii < NX) or C[jj, ii] in "#~l": return False
        return True
    def nudge(x, y, clear=0.8, keepaway=2.0):
        best = None
        for r in np.arange(0, 6.1, 0.5):
            for a in np.arange(0, 6.28, 0.4 if r else 7):
                nx, ny = x + r * math.cos(a), y + r * math.sin(a)
                if math.hypot(nx - tee[0], ny - tee[1]) < keepaway or math.hypot(nx - hole[0], ny - hole[1]) < keepaway: continue
                if okcell(nx, ny, clear): return nx, ny
        return x, y
    problems = []
    obs = []
    flats = [(tee[0], tee[1], 2.6)]
    def mp(x, y): return mapp(x, y)
    for o in h.obs:
        o = dict(o); t = o["type"]
        if "x" in o and t not in ("fan",):
            x, y = mp(o["x"], o["y"]); r_clear = 1.0 if t in ("spinner", "pinwheel", "hammer", "gate", "vortex") else 0.6
            if t == "hammer": r_clear = 1.2
            hk = Rg + 1.0 if t == "pad" else 2.4
            if not okcell(x, y, r_clear) or math.hypot(x - tee[0], y - tee[1]) < 2.4 or math.hypot(x - hole[0], y - hole[1]) < hk: x, y = nudge(x, y, r_clear, max(2.6, hk))
            o["x"], o["y"] = round(x, 2), round(y, 2); flats.append((x, y, 2.1 if t in ("spinner", "pinwheel", "hammer") else 1.5))
            if t == "hammer": pass
        elif t == "fan":
            x, y = mp(o["x"], o["y"])
            if not okcell(x, y, 0.5) or math.hypot(x - hole[0], y - hole[1]) < Rg + 1.0: x, y = nudge(x, y, 0.5, Rg + 1.0)
            o["x"], o["y"] = round(x, 2), round(y, 2); flats.append((x, y, 1.5))
        elif t == "portal":
            pts = []
            for p in (o["a"], o["b"]):
                x, y = mp(*p)
                if not okcell(x, y, 0.8) or math.hypot(x - tee[0], y - tee[1]) < 2.4 or math.hypot(x - hole[0], y - hole[1]) < 2.4: x, y = nudge(x, y, 0.8, 2.6)
                pts.append([round(x, 2), round(y, 2)]); flats.append((x, y, 1.5))
            o["a"], o["b"] = pts
        elif t in ("walker", "bird"):
            a, b = [mp(*p) for p in o["path"]]
            if t == "walker":
                def valid(px, py): return okcell(px, py, 0.5) and math.hypot(px - tee[0], py - tee[1]) > 2.2 and math.hypot(px - hole[0], py - hole[1]) > 2.2
                mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
                if not valid(*mid): mid = nudge(mid[0], mid[1], 0.6, 2.4)
                pa, pb = np.array(a, float), np.array(b, float)
                dvec = pb - pa; L = np.hypot(*dvec) or 1; dvec /= L
                half = L / 2; cen = np.array(mid)
                while half > 0.9 and not (valid(*(cen - dvec * half)) and valid(*(cen + dvec * half))): half -= 0.25
                a2, b2 = cen - dvec * half, cen + dvec * half
                # also check the middle samples
                if not all(valid(*(a2 + (b2 - a2) * k / 8)) for k in range(9)): a2, b2 = cen - dvec * 0.9, cen + dvec * 0.9
                o["path"] = [[round(a2[0], 2), round(a2[1], 2)], [round(b2[0], 2), round(b2[1], 2)]]
                for k in range(9): q = a2 + (b2 - a2) * k / 8; flats.append((q[0], q[1], 1.1))
            else:
                o["path"] = [[round(a[0], 2), round(a[1], 2)], [round(b[0], 2), round(b[1], 2)]]
        obs.append(o)
    bumps = []
    for bm in h.bump:
        x, y = mp(bm[1], bm[2])
        if not okcell(x, y, 0.8) or math.hypot(x - tee[0], y - tee[1]) < 2.4 or math.hypot(x - hole[0], y - hole[1]) < 2.4: x, y = nudge(x, y, 0.8, 2.6)
        bumps.append(["bumper", round(x, 2), round(y, 2)]); flats.append((x, y, 1.6))
    if rng2.random() < (0.35 if par == 3 else 0.55):    # a bumper guarding the green's edge
        for _ in range(10):
            x, y = ring_pos(rng2.uniform(-2.4, 2.4) + (math.pi if rng2.random() < 0.15 else 0.0), rng2.uniform(Rg + 1.4, Rg + 2.4))
            if okcell(x, y, 0.8) and C[int(y / CS), int(x / CS)] in "r.": bumps.append(["bumper", round(x, 2), round(y, 2)]); flats.append((x, y, 1.6)); break
    wind = []
    for z in h.wind:
        r = z["rect"]; (x0, y0), (x1, y1) = mp(r[0], r[1]), mp(r[2], r[3])
        rx0, ry0, rx1, ry1 = min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1); Rz = Rg + 1.0
        if rx0 - Rz < hole[0] < rx1 + Rz and ry0 - Rz < hole[1] < ry1 + Rz:      # wind never blows over the green: cut the zone back
            if (ry0 + ry1) / 2 < hole[1]: ry1 = min(ry1, hole[1] - Rz)
            else: ry0 = max(ry0, hole[1] + Rz)
            if ry1 - ry0 < 1.2: continue
        wind.append(dict(rect=[round(rx0, 2), round(ry0, 2), round(rx1, 2), round(ry1, 2)], dir=z["dir"], strength=z["strength"]))

    # ---- 7. height features
    feats = []
    flat_mask = np.zeros((NY, NX), bool)
    for (fx, fy, fr) in flats: flat_mask |= np.hypot(XX - fx, YY - fy) < fr
    flat_mask |= dT < 2.4
    flat_mask |= dH < 2.1
    flat_mask |= green_zone                             # the whole green is dead flat
    hole_ring = (dH < 4.2)
    def try_add(f, allow_hole=False):
        fld = hfun([f], XX, YY)
        chk = flat_mask & (~hole_ring if allow_hole else True)
        if (np.abs(fld[chk]) > 0.03).any(): return False
        feats.append(f); return True
    nh = {3: rng.randint(1, 2), 4: rng.randint(2, 4), 5: rng.randint(3, 5)}[par]
    for _ in range(nh * 6):
        if sum(1 for f in feats if f["k"] == "h") >= nh: break
        fr_ = rng.uniform(0.12, 0.86); p, d = route_at(fr_); nrm = np.array([-d[1], d[0]])
        side = rng.choice([-1, 1]); off = side * (rng.uniform(wf + 0.2, wf + 2.2) if rng.random() < 0.6 else rng.uniform(0.0, 1.4))
        c = p + nrm * off; rx, ry = rng.uniform(2.0, 3.6), rng.uniform(2.0, 3.6)
        hh = rng.uniform(0.34, 0.72) * (-0.7 if rng.random() < 0.2 else 1)
        try_add(dict(k="h", x=round(c[0], 2), y=round(c[1], 2), rx=round(rx, 2), ry=round(ry, 2), a=round(rng.uniform(0, 3.14), 2), h=round(hh, 2)))
    for _ in range(rng.randint({3: 0, 4: 1, 5: 2}[par], {3: 1, 4: 2, 5: 3}[par]) * 6):
        if sum(1 for f in feats if f["k"] == "b") >= {3: 1, 4: 2, 5: 3}[par]: break
        fr_ = rng.uniform(0.2, 0.8); p, d = route_at(fr_); nrm = np.array([-d[1], d[0]])
        if rng.random() < 0.5:                           # bank along the fairway edge
            side = rng.choice([-1, 1]); c = p + nrm * side * (wf * 0.95); Ln = rng.uniform(2.5, 4.5)
            a_, b_ = c - d * Ln, c + d * Ln; w_ = 1.0
        else:                                           # ridge across the fairway
            Ln = wf + 0.8; a_, b_ = p - nrm * Ln, p + nrm * Ln; w_ = 0.85
        try_add(dict(k="b", x0=round(a_[0], 2), y0=round(a_[1], 2), x1=round(b_[0], 2), y1=round(b_[1], 2), w=w_, h=round(rng.uniform(0.34, 0.5), 2)))
    if rng.random() < (0.5 if par == 3 else 0.62):      # raised green
        try_add(dict(k="p", x=round(hole[0], 2), y=round(hole[1], 2), rx=5.9, ry=5.7, e=0.28, h=round(rng.uniform(0.45, 0.65), 2)), allow_hole=True)
    if par >= 4 and rng.random() < 0.6:                  # long camber across the fairway
        for _ in range(8):
            p, d = route_at(rng.uniform(0.25, 0.7))
            if try_add(dict(k="h", x=round(p[0], 2), y=round(p[1], 2), rx=5.2, ry=2.6, a=round(math.atan2(d[1], d[0]) + rng.uniform(-0.5, 0.5), 2), h=round(rng.uniform(0.35, 0.5), 2))): break

    # ---- 7b. the green gets a gentle tilt (readable break, never a conveyor): a broad low swell just off the green
    flat_other = np.zeros((NY, NX), bool)
    for (fx, fy, fr) in flats: flat_other |= np.hypot(XX - fx, YY - fy) < fr
    flat_other |= dT < 2.4
    tilted = False
    for R, sc, mmin in [(6.6, 1.0, 0.04), (5.8, 0.9, 0.04), (5.0, 0.8, 0.04), (4.4, 0.7, 0.04), (6.6, 1.0, 0.026), (5.0, 0.8, 0.026), (4.4, 0.7, 0.02)]:
        for _ in range(10):
            a_ = rng2.uniform(0, 6.283); off = rng2.uniform(3.0, 4.4)
            f = dict(k="h", x=round(hole[0] + math.cos(a_) * off, 2), y=round(hole[1] + math.sin(a_) * off, 2), rx=round(R * rng2.uniform(0.92, 1.08), 2), ry=round(R * rng2.uniform(0.92, 1.08), 2),
                     a=round(rng2.uniform(0, 3.14), 2), h=round(rng2.choice([1, -1]) * rng2.uniform(0.3, 0.48) * sc, 2))
            if (np.abs(hfun([f], XX, YY)[flat_other]) > 0.03).any(): continue
            tot = hfun(feats + [f], XX, YY); gy_, gx_ = np.gradient(tot, CS); gm = np.hypot(gx_, gy_)[green_zone]
            if gm.max() > 0.092 or gm.mean() < mmin: continue
            feats.append(f); tilted = True; break
        if tilted: break
    if not tilted: problems.append("green not tilted")

    # ---- 8. decor (baked); keep the hole, tee and fairway line un-occluded
    Wd = world
    pts = []
    isl_area = float(island.sum()) * CS * CS
    ntall = int(4 + isl_area / 58); nshort = int(9 + isl_area / 26)      # lusher islands (decor is visual only, kept off the play line)
    keepers = [tee, hole] + [tuple(route[k]) for k in range(0, len(route), 4)]
    def occludes(px, py, hgt):
        for (qx, qy) in keepers:
            if abs(qx - px) < 1.0 + hgt * 0.15 and -0.5 < (qy - py) < 0.9 + hgt * 1.4: return True
        return False
    def decor_ok(px, py, spacing):
        if not okcell(px, py, 0.0): return False
        if C[int(py / CS), int(px / CS)] in "~lsm": return False
        if math.hypot(px - tee[0], py - tee[1]) < 2.6 or math.hypot(px - hole[0], py - hole[1]) < 3.0: return False
        if any(math.hypot(px - a, py - b) < spacing for a, b in pts): return False
        for o in obs:
            for k in (("x", "y"),):
                if k[0] in o and math.hypot(px - o[k[0]], py - o[k[1]]) < 2.0: return False
            if o["type"] == "portal" and any(math.hypot(px - q[0], py - q[1]) < 1.6 for q in (o["a"], o["b"])): return False
            if o["type"] == "walker" and any(math.hypot(px - (o["path"][0][0] + (o["path"][1][0] - o["path"][0][0]) * k / 6), py - (o["path"][0][1] + (o["path"][1][1] - o["path"][0][1]) * k / 6)) < 1.4 for k in range(7)): return False
        if any(math.hypot(px - b[1], py - b[2]) < 1.8 for b in bumps): return False
        return True
    decor = []
    rj_, ri_ = np.nonzero(np.isin(C, list("r.")) & (de < 3.2) | (C == "r"))
    cand = list(zip(ri_, rj_)); rng.shuffle(cand)
    nt = ns = 0
    for (ci, cj) in cand:
        px, py = (ci + rng.random()) * CS, (cj + rng.random()) * CS
        if nt < ntall and Wd["tall"]:
            if decor_ok(px, py, 1.7) and not occludes(px, py, 2.0):
                kind = rng.choice(Wd["tall"]); decor.append([kind, round(px, 2), round(py, 2)]); pts.append((px, py)); nt += 1; continue
        if ns < nshort:
            if decor_ok(px, py, 1.2) and not occludes(px, py, 0.6):
                kind = rng.choice(Wd["short"])
                if kind == "flower": decor.append(["flower", round(px, 2), round(py, 2), {"col": list(rng.choice(Wd["fl"]))}])
                else: decor.append([kind, round(px, 2), round(py, 2)])
                pts.append((px, py)); ns += 1
        if nt >= ntall and ns >= nshort: break
    for _ in range(int(isl_area / 28)):                  # loose flowers on the fairway (flat, harmless)
        px, py = rng.uniform(1, NXU - 1), rng.uniform(1, NYU - 1)
        if okcell(px, py) and C[int(py / CS), int(px / CS)] in ".r" and math.hypot(px - hole[0], py - hole[1]) > 2.2 and math.hypot(px - tee[0], py - tee[1]) > 2.2 and not any(math.hypot(px - a, py - b) < 1.1 for a, b in pts):
            decor.append(["flower", round(px, 2), round(py, 2), {"col": list(rng.choice(Wd["fl"]))}]); pts.append((px, py))

    # ---- 9. validate + export
    if C[int(tee[1] / CS), int(tee[0] / CS)] in "#~l": problems.append("tee blocked")
    if C[int(hole[1] / CS), int(hole[0] / CS)] in "#~l": problems.append("hole blocked")
    if bfs((sj, si), (gj, gi), np.isin(C, list(GROUND))) is None: problems.append("hole unreachable")
    D = math.hypot(tee[0] - hole[0], tee[1] - hole[1])
    rows = ["".join(C[j]) for j in range(NY - 1, -1, -1)]
    HPX = 20.0; SIN = math.sin(math.radians(50))
    jj, ii = np.nonzero(C != "#")
    minx, maxx = ii.min() * CS - 0.7, (ii.max() + 1) * CS + 0.7; miny, maxy = jj.min() * CS - 0.7, (jj.max() + 1) * CS + 0.7
    imgW = int(math.ceil((maxx - minx) * HPX)) + 60
    imgH = int(math.ceil((maxy - miny) * SIN * HPX)) + 110
    cxw = (minx + maxx) / 2
    ty = miny + (imgH / 2 - 26) / (HPX * SIN)
    spec = dict(id=h.id, name=h.name, short=h.short, world=h.wi, par=par, tee=[round(tee[0], 2), round(tee[1], 2)], hole=[round(hole[0], 2), round(hole[1], 2)],
                hole_radius=0.31, cs=CS, gw=NX, gh=NY, ascii_rows_top_to_bottom=rows, bumpers=[dict(x=b[1], y=b[2], radius=0.72, bounce=1.15) for b in bumps],
                obstacles=obs, wind_zones=wind, terrain=feats, img=dict(w=imgW, h=imgH, cx=round(cxw, 3), ty=round(ty, 4)), background=f"{h.id}_bg.png", dist=round(D, 2))
    render = dict(id=h.id, rows=rows, tee=spec["tee"], hole=spec["hole"], decor=decor, bumpers=bumps, terrain=feats, W=imgW, H=imgH, CX=cxw, TY=ty, NX=NX, NY=NY)
    return spec, render, problems, dict(D=D, placed=placed, nfeat=len(feats), ndecor=len(decor), size=(NXU, NYU))
