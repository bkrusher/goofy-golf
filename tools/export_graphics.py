"""Export every graphic in Goofy Golf into an outsourcing pack.
  python3 tools/export_graphics.py <out_dir>
Each section gets original/ (exact drop-in files) and send_to_chatgpt/ (clean 4x upscales + labelled guides).
Courses also get layout guides: colour-coded maps of every tile, hazard, tee, cup, bumper and obstacle,
projected exactly like the game camera, so a repaint keeps everything where the physics expects it."""
import json, math, os, shutil, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(R, "v2"))
from terrain import hfun

OUT = sys.argv[1]
BG = (255, 244, 224)
NAVY = (43, 45, 66)
try:
    FB = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", s)
    FR = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", s)
    FB(10)
except Exception:
    FB = FR = lambda s: ImageFont.load_default()

def mk(*p):
    d = os.path.join(OUT, *p); os.makedirs(d, exist_ok=True); return d

def up(im, k):
    return im.resize((im.width * k, im.height * k), Image.NEAREST)

def on_bg(im, col=BG):
    b = Image.new("RGBA", im.size, col + (255,)); b.alpha_composite(im.convert("RGBA")); return b.convert("RGB")

def guide(sheet, fw, fh, k, row_labels=None, col_labels=None, title="", anchor=None):
    """k-times upscale with frame grid, row/col labels and an anchor dot in each frame."""
    sh = up(sheet.convert("RGBA"), k)
    cols, rows = sheet.width // fw, sheet.height // fh
    L, T = (150 if row_labels else 10), 60
    im = Image.new("RGB", (L + sh.width + 10, T + sh.height + 10), (250, 246, 236))
    d = ImageDraw.Draw(im)
    d.text((10, 12), title, font=FB(20), fill=NAVY)
    for r in range(rows):
        for c in range(cols):
            x0, y0 = L + c * fw * k, T + r * fh * k
            d.rectangle((x0, y0, x0 + fw * k - 1, y0 + fh * k - 1), fill=(236, 228, 212) if (r + c) % 2 else (244, 238, 224))
    im.paste(sh, (L, T), sh)
    for r in range(rows + 1):
        d.line((L, T + r * fh * k, L + cols * fw * k, T + r * fh * k), fill=(200, 120, 160), width=1)
    for c in range(cols + 1):
        d.line((L + c * fw * k, T, L + c * fw * k, T + rows * fh * k), fill=(200, 120, 160), width=1)
    if row_labels:
        for r, lab in enumerate(row_labels):
            d.text((10, T + r * fh * k + fh * k // 2 - 10), lab, font=FB(15), fill=(200, 80, 120))
    if col_labels:
        for c, lab in enumerate(col_labels):
            d.text((L + c * fw * k + 4, T - 20), lab, font=FR(12), fill=(110, 100, 130))
    if anchor:
        for r in range(rows):
            for c in range(cols):
                ax, ay = L + c * fw * k + anchor[0] * k, T + r * fh * k + anchor[1] * k
                d.ellipse((ax - 3, ay - 3, ax + 3, ay + 3), outline=(255, 60, 120), width=2)
    return im

SPECS = {"characters": {}, "obstacles": {}, "effects": {}, "hud": {}, "courses": {}}

# ================================================================== 1. characters
ca = json.load(open(f"{R}/out2/characters/characters_atlas.json"))
cm = json.load(open(f"{R}/out2/characters_mini/characters_mini_atlas.json"))
o1, o2 = mk("01_characters", "original", "big_80px"), mk("01_characters", "original", "mini_56px")
g1 = mk("01_characters", "send_to_chatgpt")
rows = list(next(iter(ca["characters"].values()))["animations"].keys())
for name, info in ca["characters"].items():
    sh = Image.open(f"{R}/out2/characters/{info['sheet']}")
    sh.save(f"{o1}/{name}_sheet.png")
    mn = Image.open(f"{R}/out2/characters_mini/{cm['characters'][name]['sheet']}")
    mn.save(f"{o2}/{name}_mini_sheet.png")
    labs = [f"{a} ({v['frames']}f)" for a, v in info["animations"].items()]
    guide(sh, 80, 80, 4, labs, [f"frame {i}" for i in range(8)],
          f"{name.upper()}  -  8 cols x 6 rows of 80x80 px frames  -  pink circle = feet anchor (40,56)", (40, 56)).save(f"{g1}/{name}_guide_4x.png")
    up(sh, 4).save(f"{g1}/{name}_sheet_clean_4x.png")
    # one hero frame per character, big, for style briefs
    up(sh.crop((0, 0, 80, 80)), 8).save(f"{g1}/{name}_idle_8x.png")
    SPECS["characters"][name] = dict(big=dict(file=f"original/big_80px/{name}_sheet.png", frame=[80, 80], cols=8, rows=6, anchor_feet=[40, 56], animations=info["animations"]),
                                     mini=dict(file=f"original/mini_56px/{name}_mini_sheet.png", frame=[56, 56], cols=8, rows=6, anchor_feet=[28, 40]))
cast = Image.new("RGB", (4 * 320, 320), BG)
for i, name in enumerate(ca["characters"]):
    fr = up(Image.open(f"{R}/out2/characters/{ca['characters'][name]['sheet']}").crop((0, 0, 80, 80)), 4)
    cast.paste(fr, (i * 320, 0), fr)
cast.save(f"{g1}/cast_lineup_4x.png")

# ================================================================== 2. obstacles
OB = [  # key, file, folder, frames, cols, layout note
    ("spinner", "spinner_16f", "out2", 16, 8, "16 frames = one full turn, 22.5 deg per frame, counter-clockwise seen from above. Arm radius 1.55 world units (31 px)."),
    ("pinwheel", "pinwheel_16f", "out3", 16, 8, "16 frames = one full turn (4 arms)."),
    ("hammer", "hammer_16f", "out3", 16, 8, "16 frames = hammer angle around its pivot (pivot at the anchor)."),
    ("fan", "fan_4dir_4f", "out2", 16, 4, "rows = blowing down (toward camera), right, up (away), left. cols = 4 blade frames."),
    ("bird_blue", "bird_blue_4dir_4f", "out2", 16, 4, "rows = facing down, right, up, left. cols = 4 wing flaps. Flies 1.35 units (about 17 px) above its ground point."),
    ("bird_red", "bird_red_4dir_4f", "out2", 16, 4, "same layout as bird_blue."),
    ("bird_bat", "bird_bat_4dir_4f", "out3", 16, 4, "same layout as bird_blue (Spooky Hollow)."),
    ("bird_ufo", "bird_ufo_4dir_4f", "out3", 16, 4, "same layout as bird_blue (Star Scraps)."),
    ("crab", "crab_2x4", "out3", 8, 4, "rows = 2 walk frames, cols = facing down, right, up, left (Sunny Shores walker)."),
    ("penguin", "penguin_2x4", "out3", 8, 4, "same layout as crab (Frosty Fjord walker)."),
    ("mole", "mole_5f", "out3", 5, 5, "frames 0-4: empty hole -> peeking -> fully up (gopher in Dune Derby too)."),
    ("geyser", "geyser_6f", "out3", 6, 6, "frames 0-5: calm vent -> full water spout."),
    ("geyser_lava", "geyser_lava_6f", "out3", 6, 6, "same as geyser, lava version (Magma Mayhem)."),
    ("portal", "portal_8f", "out3", 8, 4, "8 frames of swirl, loops. Two portals per hole are linked."),
    ("vortex", "vortex_8f", "out3", 8, 8, "8 frames of swirl, loops. Pulls the ball in."),
    ("gates", "gates_2f", "out3", 2, 2, "frame 0 = horizontal gate, frame 1 = vertical gate. Slides back and forth."),
]
oo, og = mk("02_obstacles", "original"), mk("02_obstacles", "send_to_chatgpt")
for key, f, folder, n, cols, note in OB:
    im = Image.open(f"{R}/{folder}/obstacles/{f}.png")
    im.save(f"{oo}/{f}.png")
    up(im, 4).save(f"{og}/{f}_clean_4x.png")
    guide(im, 80, 80, 3, None, [str(i) for i in range(cols)], f"{key}  -  {n} frames, {cols} per row, 80x80 each", (40, 56)).save(f"{og}/{f}_guide_3x.png")
    SPECS["obstacles"][key] = dict(file=f"original/{f}.png", frame=[80, 80], frames=n, cols=cols, anchor_ground=[40, 56], size=list(im.size), note=note)
for f, note in (("ball_24", "the golf ball, 24x24, centre = ball centre"), ("shadow_s", "blob shadow 8x4"), ("shadow_m", "blob shadow 14x7"), ("shadow_l", "blob shadow 22x10")):
    im = Image.open(f"{R}/out2/obstacles/{f}.png"); im.save(f"{oo}/{f}.png"); up(im, 8).save(f"{og}/{f}_8x.png")
    SPECS["obstacles"][f] = dict(file=f"original/{f}.png", size=list(im.size), note=note + " (semi-transparent navy, drawn under things)" if "shadow" in f else note)

# ================================================================== 3. effects
fa = json.load(open(f"{R}/out2/fx/fx_atlas.json"))
eo, eg = mk("03_effects", "original"), mk("03_effects", "send_to_chatgpt")
fs = Image.open(f"{R}/out2/fx/fx_sheet.png"); fs.save(f"{eo}/fx_sheet.png"); shutil.copy(f"{R}/out2/fx/fx_atlas.json", f"{eo}/fx_atlas.json")
os.makedirs(f"{eo}/individual", exist_ok=True)
for k, r in fa["frames"].items():
    fs.crop((r["x"], r["y"], r["x"] + r["w"], r["y"] + r["h"])).save(f"{eo}/individual/{k}.png")
g = guide(fs, 24, 24, 8, None, None, "effects sheet - 24 px cells; exact rectangles are in fx_atlas.json")
g.save(f"{eg}/fx_sheet_guide_8x.png"); up(fs, 8).save(f"{eg}/fx_sheet_clean_8x.png")
SPECS["effects"] = dict(file="original/fx_sheet.png", atlas="original/fx_atlas.json", frames={k: [v["w"], v["h"]] for k, v in fa["frames"].items()})

# ================================================================== 4. HUD
ha = json.load(open(f"{R}/out/sprites/atlas.json"))
ho, hg = mk("04_hud_icons", "original"), mk("04_hud_icons", "send_to_chatgpt")
hs = Image.open(f"{R}/out/sprites/sprites_sheet.png"); hs.save(f"{ho}/sprites_sheet.png"); shutil.copy(f"{R}/out/sprites/atlas.json", f"{ho}/atlas.json")
os.makedirs(f"{ho}/individual", exist_ok=True)
for k, r in ha["frames"].items():
    hs.crop((r["x"], r["y"], r["x"] + r["w"], r["y"] + r["h"])).save(f"{ho}/individual/{k}.png")
guide(hs, 16, 16, 10, None, None, "HUD sheet - 16 px cells; small icons sit centred in their cell (see atlas.json)").save(f"{hg}/hud_guide_10x.png")
up(hs, 10).save(f"{hg}/hud_clean_10x.png")
SPECS["hud"] = dict(file="original/sprites_sheet.png", atlas="original/atlas.json", frames={k: [v["w"], v["h"]] for k, v in ha["frames"].items()})

# ================================================================== 5. courses
c53 = json.load(open(f"{R}/out4/courses/courses53.json"))
worlds = c53["worlds"]
co_bg, co_lay, co_ann, co_ws = mk("05_courses", "original", "backgrounds"), mk("05_courses", "original", "layout_masks"), mk("05_courses", "send_to_chatgpt", "per_hole"), mk("05_courses", "send_to_chatgpt", "per_world")
shutil.copy(f"{R}/out4/courses/courses53.json", os.path.join(OUT, "05_courses", "original", "courses.json"))
SIN, COS = math.sin(math.radians(50)), math.cos(math.radians(50))
TILE = {".": ((118, 214, 104), "fairway"), "r": ((52, 140, 72), "rough"), "g": ((176, 255, 178), "green (putting)"),
        "s": ((255, 222, 140), "sand bunker"), "~": ((60, 140, 240), "water (penalty)"), "l": ((255, 92, 40), "lava (penalty)"),
        "m": ((140, 96, 64), "mud"), "i": ((190, 240, 255), "ice (slippery)"), "b": ((196, 140, 80), "wooden bridge"),
        "^": ((170, 120, 230), "conveyor belt"), "v": ((170, 120, 230), "conveyor belt"), "<": ((170, 120, 230), "conveyor belt"), ">": ((170, 120, 230), "conveyor belt")}
BASEZ = {"s": -0.10, "~": -0.34, "m": -0.06, "l": -0.30}
OBCOL = (255, 40, 200)

def course_layout(c, k=1, labels=False):
    W, H = c["img"]["w"] * k, c["img"]["h"] * k
    cx, ty = c["img"]["cx"], c["img"]["ty"]
    feats = c.get("terrain") or []
    def zf(x, y, ch="."):
        return float(hfun(feats, np.array([[x]]), np.array([[y]]))[0, 0]) + BASEZ.get(ch, 0.0)
    def P(x, y, z=0.0):
        return (W / 2 + (x - cx) * 20 * k, H / 2 - ((y - ty) * SIN + z * COS) * 20 * k)
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    cs, gw, gh, rows = c["cs"], c["gw"], c["gh"], c["ascii_rows_top_to_bottom"]
    # far rows first (painter's order: top of the image first)
    for r in range(gh):
        j = gh - 1 - r
        for i in range(gw):
            ch = rows[r][i]
            if ch == "#": continue
            col = TILE.get(ch, ((255, 0, 255), "?"))[0]
            x0, x1, y0, y1 = i * cs, (i + 1) * cs, j * cs, (j + 1) * cs
            zc = zf((x0 + x1) / 2, (y0 + y1) / 2, ch)
            shade = max(0.9, min(1.1, 1 + zc * 0.3))
            cc = tuple(int(min(255, v * shade)) for v in col)
            quad = [P(x0, y0, zf(x0, y0, ch)), P(x1, y0, zf(x1, y0, ch)), P(x1, y1, zf(x1, y1, ch)), P(x0, y1, zf(x0, y1, ch))]
            d.polygon(quad, fill=cc + (255,))
    # belts: arrows
    BEL = {"^": (0, 1), "v": (0, -1), "<": (-1, 0), ">": (1, 0)}
    for r in range(gh):
        j = gh - 1 - r
        for i in range(gw):
            ch = rows[r][i]
            if ch in BEL and (i + j) % 2 == 0:
                x, y = (i + .5) * cs, (j + .5) * cs; z = zf(x, y)
                a, b = P(x - BEL[ch][0] * .18, y - BEL[ch][1] * .18, z), P(x + BEL[ch][0] * .18, y + BEL[ch][1] * .18, z)
                d.line((a, b), fill=(255, 255, 255, 255), width=max(1, k)); d.ellipse((b[0] - k, b[1] - k, b[0] + k, b[1] + k), fill=(255, 255, 255, 255))
    lw = max(1, k)
    # wind zones
    for wz in c.get("wind_zones", []):
        x0, y0, x1, y1 = wz["rect"]
        pts = [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)]
        d.line(pts + [pts[0]], fill=(80, 230, 255, 255), width=lw)
        m = P((x0 + x1) / 2, (y0 + y1) / 2); e = P((x0 + x1) / 2 + wz["dir"][0], (y0 + y1) / 2 + wz["dir"][1])
        d.line((m, e), fill=(80, 230, 255, 255), width=lw * 2)
        if labels: d.text((m[0] + 4, m[1] - 14), "WIND", font=FB(11 * k // 2 + 4), fill=(20, 120, 160, 255))
    # bumpers
    for b in c.get("bumpers", []):
        x, y = P(b["x"], b["y"], zf(b["x"], b["y"])); rr = b["radius"] * 20 * k
        d.ellipse((x - rr, y - rr * SIN, x + rr, y + rr * SIN), outline=(255, 70, 70, 255), width=lw * 2)
        if labels: d.text((x - 20, y - rr * SIN - 16), "BUMPER", font=FB(11), fill=(200, 30, 30, 255))
    # obstacles
    def dot(x, y, txt):
        sx, sy = P(x, y, zf(x, y)); rr = 4 * k
        d.ellipse((sx - rr, sy - rr, sx + rr, sy + rr), fill=OBCOL + (255,), outline=(255, 255, 255, 255), width=1)
        if labels: d.text((sx + rr + 2, sy - 7), txt.upper(), font=FB(12), fill=(160, 0, 130, 255))
    for o in c.get("obstacles", []):
        t = o.get("type", "?")
        lab = {"walker": o.get("skin", "walker"), "bird": "bird path", "geyser": "geyser" if o.get("skin") != "lava" else "lava geyser"}.get(t, t)
        if "path" in o:
            pts = [P(px, py, zf(px, py)) for px, py in o["path"]]
            d.line(pts, fill=OBCOL + (255,), width=lw)
            dot(*o["path"][0], lab)
        elif "a" in o and "b" in o:
            dot(*o["a"], "portal A"); dot(*o["b"], "portal B")
        elif "x" in o:
            dot(o["x"], o["y"], lab)
    # tee + cup
    tx, tyy = c["tee"]; sx, sy = P(tx, tyy, zf(tx, tyy))
    d.rectangle((sx - 5 * k, sy - 3 * k, sx + 5 * k, sy + 3 * k), fill=(255, 255, 255, 255), outline=NAVY + (255,), width=lw)
    if labels: d.text((sx + 8 * k, sy - 8), "TEE", font=FB(14), fill=NAVY + (255,))
    hx, hy = c["hole"]; sx, sy = P(hx, hy, zf(hx, hy, "g"))
    rr = c.get("hole_radius", 0.3) * 20 * k
    d.ellipse((sx - rr, sy - rr * SIN, sx + rr, sy + rr * SIN), fill=(20, 16, 30, 255), outline=(255, 255, 255, 255), width=lw)
    d.line((sx, sy, sx, sy - 22 * k), fill=(255, 255, 255, 255), width=lw)
    d.polygon([(sx, sy - 22 * k), (sx + 10 * k, sy - 18 * k), (sx, sy - 14 * k)], fill=(255, 60, 90, 255))
    if labels: d.text((sx + 12 * k, sy - 24 * k), "CUP + FLAG", font=FB(14), fill=NAVY + (255,))
    return im

def legend():
    seen = {}
    for ch, (col, name) in TILE.items(): seen.setdefault(name, col)
    items = list(seen.items()) + [("tee (white box)", (255, 255, 255)), ("cup + flag", (20, 16, 30)), ("bumper (red ring)", (255, 70, 70)),
                                  ("moving obstacle / path (pink)", OBCOL), ("wind zone (cyan box + arrow)", (80, 230, 255)), ("off-course / cliff (transparent)", (230, 230, 230))]
    im = Image.new("RGB", (520, 40 + 30 * len(items)), (250, 246, 236)); d = ImageDraw.Draw(im)
    d.text((14, 10), "LAYOUT GUIDE COLOURS", font=FB(16), fill=NAVY)
    for n, (name, col) in enumerate(items):
        y = 40 + n * 30
        d.rectangle((14, y, 48, y + 20), fill=col, outline=NAVY); d.text((60, y + 1), name, font=FR(15), fill=NAVY)
    return im

legend().save(os.path.join(OUT, "05_courses", "layout_colour_legend.png"))
for n, c in enumerate(c53["courses"]):
    wname = worlds[c["world"]]["name"] if c["world"] >= 0 else "CLASSIC"
    stem = c["id"]
    bg = Image.open(f"{R}/out4/courses/{c['background']}").convert("RGBA")
    bg.save(f"{co_bg}/{c['background']}")
    lay1 = course_layout(c, 1); lay1.save(f"{co_lay}/{stem}_layout.png")
    # annotated 2x: [current art | layout guide over a dimmed copy]
    lay2 = course_layout(c, 2, labels=True)
    b2 = up(bg, 2)
    dim = Image.new("RGBA", b2.size, (250, 246, 236, 255)); dim.alpha_composite(Image.blend(Image.new("RGBA", b2.size, (0, 0, 0, 0)), b2, 0.35))
    ov = dim.copy(); ov.alpha_composite(lay2)
    pad = 70
    A = Image.new("RGB", (b2.width * 2 + 30, b2.height + pad + 10), (250, 246, 236)); d = ImageDraw.Draw(A)
    A.paste(on_bg(b2, (196, 226, 255)), (10, pad)); A.paste(ov.convert("RGB"), (b2.width + 20, pad))
    d.text((10, 10), f"{wname}  -  {c['name']}  ({stem})  -  par {c['par']}", font=FB(22), fill=NAVY)
    d.text((10, 40), f"Left: current art ({c['img']['w']}x{c['img']['h']} px, shown 2x).  Right: layout that must stay in place.", font=FR(15), fill=(110, 100, 130))
    A.save(f"{co_ann}/{stem}_brief.png")
    SPECS["courses"][stem] = dict(world=wname, name=c["name"], par=c["par"], background=f"original/backgrounds/{c['background']}",
                                  layout_mask=f"original/layout_masks/{stem}_layout.png", size=[c["img"]["w"], c["img"]["h"]])
# per world contact sheets (current art)
groups = {}
for c in c53["courses"]:
    groups.setdefault(c["world"], []).append(c)
for w, cs in groups.items():
    wname = worlds[w]["name"] if w >= 0 else "CLASSIC"
    ims = [Image.open(f"{R}/out4/courses/{c['background']}").convert("RGBA") for c in cs]
    th = 520; sc = [th / im.height for im in ims]
    tw = [int(im.width * s) for im, s in zip(ims, sc)]
    S = Image.new("RGB", (sum(tw) + 20 * (len(ims) + 1), th + 90), (250, 246, 236)); d = ImageDraw.Draw(S)
    d.text((20, 12), f"{wname}  -  {worlds[w]['blurb'] if w >= 0 else 'the 3 starter holes'}", font=FB(24), fill=NAVY)
    x = 20
    for im, c, wd in zip(ims, cs, tw):
        r = im.resize((wd, th), Image.NEAREST); S.paste(on_bg(r, (196, 226, 255)), (x, 50))
        d.text((x, th + 58), f"{c['short']} par {c['par']}", font=FR(14), fill=NAVY); x += wd + 20
    fn = (worlds[w]["id"] if w >= 0 else "classic")
    S.save(f"{co_ws}/{(w + 1):02d}_{fn}_world.png" if w >= 0 else f"{co_ws}/00_classic_world.png")

json.dump(SPECS, open(os.path.join(OUT, "specs.json"), "w"), indent=1)
print("courses", len(c53["courses"]), "worlds", len(groups))
