import sys, os, math, json
sys.path.insert(0, "/home/claude/mini_golf/v2")
import courses, courses_data
from courses import proj, W, H, CX, TY, COLS, ROWS
from PIL import Image, ImageDraw, ImageFont
import numpy as np

OUT = sys.argv[1]          # courses dir (bg pngs live here)
OBS = "/home/claude/mini_golf/out2/obstacles"
CHR = "/home/claude/mini_golf/out2/characters"
HUD = "/home/claude/mini_golf/out/sprites/individual"
NAVY = (43, 45, 66); CREAM = (255, 244, 224)
AN = (40, 56)   # sprite anchor
FONT = ImageFont.load_default()

def load(path): return Image.open(path).convert("RGBA")
def cell(sheet, idx, cols, fw=80, fh=80):
    return sheet.crop(((idx % cols) * fw, (idx // cols) * fh, (idx % cols + 1) * fw, (idx // cols + 1) * fh))
SP = {k: load(f"{OBS}/{k}.png") for k in ("spinner_16f", "bird_blue_4dir_4f", "bird_red_4dir_4f", "fan_4dir_4f", "shadow_s", "shadow_m", "shadow_l", "ball_24")}
CH = {n: load(f"{CHR}/{n}_sheet.png") for n in ("mochi", "waffle", "pickle", "bao")}
MINI = {n: load(f"/home/claude/mini_golf/out2/characters_mini/{n}_mini_sheet.png") for n in ("mochi", "waffle", "pickle", "bao")}
ANIM_ROW = {"idle": 0, "swing": 1, "facepalm": 2, "flipoff": 3, "moon": 4, "krump": 5}
def charframe(name, anim, i):
    return CH[name].crop((i * 80, ANIM_ROW[anim] * 80, i * 80 + 80, ANIM_ROW[anim] * 80 + 80))

def miniframe(name, anim, i):
    return MINI[name].crop((i * 56, ANIM_ROW[anim] * 56, i * 56 + 56, ANIM_ROW[anim] * 56 + 56))
def paste_mini(canvas, spr, wx, wy):
    px, py = proj(wx, wy)
    canvas.alpha_composite(spr, (int(round(px)) - 28, int(round(py)) - 40))

def popup(canvas, name, anim, frame, caption):
    d = ImageDraw.Draw(canvas); d.fontmode = "1"
    x0, y0, x1, y1 = 106, 214, 172, 284
    panel(d, (x0, y0, x1, y1), (255, 250, 238))
    d.rectangle([x0 + 3, y0 + 3, x1 - 3, y0 + 15], fill=(255, 226, 120, 255))
    d.text((x0 + 6, y0 + 4), caption, fill=NAVY, font=FONT)
    n = {"idle": 2, "swing": 4, "facepalm": 4, "flipoff": 4, "moon": 4, "krump": 8}[anim]
    fr = charframe(name, anim, frame % n)
    canvas.alpha_composite(fr, ((x0 + x1) // 2 - 40, y1 - 58 - 6 + 0))
    return canvas

def sky():
    im = Image.new("RGBA", (W, H))
    d = ImageDraw.Draw(im)
    bands = [(0, 108, (126, 196, 255)), (108, 200, (156, 214, 255)), (200, 280, (190, 228, 255)), (280, 320, (224, 240, 255))]
    for y0, y1, c in bands: d.rectangle([0, y0, W, y1], fill=c + (255,))
    for cx, cy, s in ((30, 62, 1.0), (150, 120, 0.8), (22, 252, 0.9), (158, 300, 0.7), (150, 40, 0.6)):
        for dx, dy, r in ((0, 0, 9), (10, 3, 7), (-9, 3, 6), (4, -4, 6)):
            rr = int(r * s); d.ellipse([cx + dx * s - rr, cy + dy * s - rr * .6, cx + dx * s + rr, cy + dy * s + rr * .6], fill=(255, 255, 255, 255))
    return im

def paste(canvas, spr, wx, wy, wz=0.0):
    px, py = proj(wx, wy, wz)
    canvas.alpha_composite(spr, (int(round(px)) - AN[0], int(round(py)) - AN[1]))

def paste_center(canvas, spr, wx, wy, wz=0.0, c=None):
    px, py = proj(wx, wy, wz)
    c = c or (spr.width // 2, spr.height // 2)
    canvas.alpha_composite(spr, (int(round(px)) - c[0], int(round(py)) - c[1]))

def chevrons(canvas, rect, direction, phase):
    x0, y0, x1, y1 = rect
    px0, py1 = proj(x0, y0); px1, py0 = proj(x1, y1)
    px0, px1, py0, py1 = int(px0), int(px1), int(py0), int(py1)
    tile = Image.new("RGBA", (20, 15), (0, 0, 0, 0)); d = ImageDraw.Draw(tile)
    for off in (0, 1):
        d.line([(5, 2 + off), (11, 7 + off), (5, 12 + off)], fill=(255, 255, 255, 130), width=2)
    if direction[0] < 0: tile = tile.transpose(Image.FLIP_LEFT_RIGHT)
    ov = Image.new("RGBA", (px1 - px0, py1 - py0), (0, 0, 0, 0))
    sh = (phase * 5) * (1 if direction[0] > 0 else -1)
    for ty in range(0, py1 - py0, 15):
        for tx in range(-20, px1 - px0 + 20, 20):
            ov.alpha_composite(tile, (tx + sh % 20, ty)) if 0 <= tx + sh % 20 < ov.width - 1 else None
    canvas.alpha_composite(ov, (px0, py0))

def panel(d, box, fill=CREAM):
    x0, y0, x1, y1 = box
    d.rectangle([x0 + 1, y0 + 2, x1 + 1, y1 + 2], fill=(43, 45, 66, 90))
    d.rectangle([x0, y0, x1, y1], fill=fill + (255,), outline=NAVY + (255,))

def hud(canvas, spec, club=1, power=0.62, wind="sunny", wind_dir=1, wind_speed=6):
    d = ImageDraw.Draw(canvas); d.fontmode = "1"
    panel(d, (5, 5, 174, 34))
    d.text((11, 8), f"HOLE {spec['num']}  PAR {spec['par']}", fill=NAVY, font=FONT)
    d.text((11, 21), spec['name'].upper(), fill=(120, 92, 160), font=FONT)
    canvas.alpha_composite(load(f"{HUD}/weather_{wind}.png"), (131, 8))
    arrow = load(f"{HUD}/aim_arrow.png")
    if wind_dir < 0: arrow = arrow.transpose(Image.FLIP_LEFT_RIGHT)
    canvas.alpha_composite(arrow, (150, 12))
    d.text((136, 23), f"{wind_speed} MPH", fill=NAVY, font=FONT)
    panel(d, (5, 291, 174, 316))
    for i, c in enumerate(("driver", "iron", "wedge", "putter")):
        x = 9 + i * 21
        sel = i == club
        d.rectangle([x, 294 - (2 if sel else 0), x + 18, 313], fill=((255, 226, 120) if sel else (240, 228, 205)) + (255,), outline=NAVY + (255,))
        canvas.alpha_composite(load(f"{HUD}/club_{c}.png"), (x + 1, 295 - (2 if sel else 0)))
    bx0, bx1 = 98, 170
    d.rectangle([bx0, 299, bx1, 308], fill=(255, 255, 255, 255), outline=NAVY + (255,))
    fillw = int((bx1 - bx0 - 2) * power)
    for x in range(fillw):
        t = x / (bx1 - bx0 - 2)
        c = (95, 191, 122) if t < 0.5 else ((255, 226, 120) if t < 0.8 else (255, 92, 122))
        d.line([(bx0 + 1 + x, 300), (bx0 + 1 + x, 307)], fill=c + (255,))
    d.text((bx0, 311 - 1), "", fill=NAVY, font=FONT)

def aim(canvas, bx, by, angle_deg, n=7):
    d = ImageDraw.Draw(canvas)
    a = math.radians(angle_deg)
    for i in range(1, n + 1):
        x, y = bx + math.sin(a) * i * 9, by - math.cos(a) * i * 9 * SIN
        d.rectangle([x - 1, y - 1 + 1, x + 1, y + 1 + 1], fill=NAVY + (255,))
        d.rectangle([x - 1, y - 1, x + 1, y + 1], fill=(255, 255, 255, 255))
SIN = math.sin(math.radians(50))

def draw_scene(spec, frame=0, with_hud=True, chars=True, fullanim=False, with_popup=False):
    canvas = sky()
    canvas.alpha_composite(load(f"{OUT}/{spec['id']}_bg.png"))
    for wz in spec["wind"]:
        chevrons(canvas, wz["rect"], wz["dir"], frame % 4)
    items = []   # (y, drawfn) painter's order: far first
    for o in spec["obstacles"]:
        if o["type"] == "spinner":
            ang = (frame * 22.5 if o["speed_deg_s"] > 0 else -frame * 22.5) % 360
            f = cell(SP["spinner_16f"], int(round(ang / 22.5)) % 16, 8)
            items.append((o["y"], lambda c, o=o, f=f: (paste_center(c, SP["shadow_l"], o["x"], o["y"] - 0.05), paste(c, f, o["x"], o["y"]))))
        elif o["type"] == "fan":
            row = {"down": 0, "right": 1, "up": 2, "left": 3}[o["facing"]]
            f = cell(SP["fan_4dir_4f"], row * 4 + frame % 4, 4)
            items.append((o["y"], lambda c, o=o, f=f: (paste_center(c, SP["shadow_m"], o["x"], o["y"] - 0.05), paste(c, f, o["x"], o["y"]))))
        elif o["type"] == "bird":
            (x0, y0), (x1, y1) = o["path"]
            L = math.hypot(x1 - x0, y1 - y0)
            t = (frame * 0.18 * o["speed"]) % (2 * L / 1.0) if fullanim else (0.35 * L)
            u = t / L if t <= L else 2 - t / L
            x, y = x0 + (x1 - x0) * u, y0 + (y1 - y0) * u
            going = 1 if t <= L else -1
            dx, dy = (x1 - x0) * going, (y1 - y0) * going
            facing = ("right" if dx > 0 else "left") if abs(dx) >= abs(dy) else ("up" if dy > 0 else "down")
            row = {"down": 0, "right": 1, "up": 2, "left": 3}[facing]
            f = cell(SP[f"bird_{o['color']}_4dir_4f"], row * 4 + frame % 4, 4)
            items.append((y, lambda c, x=x, y=y, f=f: (paste_center(c, SP["shadow_s"], x, y - 0.05), paste(c, f, x, y))))
    if chars:
        tx, ty = spec["tee"]
        items.append((ty, lambda c: (paste_center(c, SP["shadow_m"], tx - 0.95, ty - 0.05), paste_mini(c, miniframe("mochi", "idle", frame % 2), tx - 0.95, ty))))
        items.append((ty - 0.1, lambda c: (paste_center(c, SP["shadow_s"], tx, ty - 0.12), paste_center(c, SP["ball_24"], tx, ty, 0.21))))
        if fullanim:
            hx, hy = spec["hole"]
            items.append((hy, lambda c: (paste_center(c, SP["shadow_m"], hx + 1.5, hy - 0.4), paste_mini(c, miniframe("waffle", "krump", frame % 8), hx + 1.5, hy - 0.4))))
    for y, fn in sorted(items, key=lambda t: -t[0]): fn(canvas)
    if with_hud:
        aim(canvas, *proj(*spec["tee"], 0.0), angle_deg=3)
        # redraw ball on top of the aim line start
        paste_center(canvas, SP["ball_24"], spec["tee"][0], spec["tee"][1], 0.21)
        hud(canvas, spec, club=1, power=0.62, wind="windy" if spec["wind"] else ("cloudy" if "bird" in spec["id"] else "sunny"), wind_dir=1, wind_speed=(9 if spec["wind"] else 3))
    if with_hud and with_popup and spec.get('popup'):
        n, a, fidx, cap = spec['popup']
        popup(canvas, n, a, fidx + (frame if fullanim else 0), cap)
    return canvas

if __name__ == "__main__":
    meta = {"image_size": [W, H], "px_per_world_unit": 20, "camera": {"type": "orthographic", "elevation_deg": 50, "azimuth_deg": 0,
            "target_world": [CX, TY, 0], "projection": "px = 90 + (x-4.5)*20 ; py = 160 - ((y-8.55)*sin(50deg) + z*cos(50deg))*20"}, "courses": []}
    for i, spec in enumerate(courses_data.COURSES):
        spec["num"] = i + 1
        spec["popup"] = [("pickle", "krump", 2, "WOO!"), ("mochi", "facepalm", 1, "UGH..."), ("bao", "flipoff", 1, "HMPH!")][i]
        static = draw_scene(spec, frame=0)
        static.convert("RGB").save(f"{OUT}/{spec['id']}_preview.png")
        static.convert("RGB").resize((W * 4, H * 4), Image.NEAREST).save(f"{OUT}/{spec['id']}_preview_4x.png")
        draw_scene(spec, frame=0, with_popup=True).convert("RGB").resize((W * 4, H * 4), Image.NEAREST).save(f"{OUT}/{spec['id']}_emote_popup_4x.png")
        frames = [draw_scene(spec, frame=f, fullanim=True).convert("RGB").resize((W * 3, H * 3), Image.NEAREST).convert("P", palette=Image.ADAPTIVE, colors=64) for f in range(24)]
        frames[0].save(f"{OUT}/{spec['id']}_preview.gif", save_all=True, append_images=frames[1:], duration=100, loop=0, disposal=2)
        meta["courses"].append(dict(id=spec["id"], name=spec["name"], par=spec["par"], background=f"{spec['id']}_bg.png",
            ascii_rows_top_to_bottom=spec["rows"], legend={"#": "void/outside", ".": "grass", "s": "sand (heavy roll)", "~": "water (+1 stroke, reset)", "b": "wooden bridge", "r": "rough"},
            tee=list(spec["tee"]), hole=list(spec["hole"]), hole_radius=0.31,
            bumpers=[dict(x=b[1], y=b[2], radius=0.72, bounce=1.15) for b in spec.get("bumpers", [])],
            obstacles=spec["obstacles"], wind_zones=spec["wind"], walls="perimeter of non-# cells (thickness 0.30)"))
        print("composed", spec["id"])
    json.dump(meta, open(f"{OUT}/courses.json", "w"), indent=1)
