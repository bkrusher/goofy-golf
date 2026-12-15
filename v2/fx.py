import sys, os, math, json
import numpy as np
from PIL import Image, ImageDraw
OUT = sys.argv[1]; os.makedirs(os.path.join(OUT, "individual"), exist_ok=True)
NAVY = (43, 45, 66)

def shape(w, h, draw_fn, fill, shade=None, pad=1):
    """draw a mask with draw_fn(ImageDraw), then fill + 1px navy outline (+ optional lower shade)."""
    m = Image.new("L", (w, h), 0); draw_fn(ImageDraw.Draw(m)); a = np.array(m) > 0
    out = np.zeros((h, w, 4), np.uint8)
    d = a.copy(); d[1:] |= a[:-1]; d[:-1] |= a[1:]; d[:, 1:] |= a[:, :-1]; d[:, :-1] |= a[:, 1:]
    out[d & ~a] = NAVY + (255,)
    out[a] = fill + (255,)
    if shade:
        ys, xs = np.where(a)
        cut = ys.min() + (ys.max() - ys.min()) * 0.6
        sel = a & (np.arange(h)[:, None] > cut)
        out[sel] = shade + (255,)
    return Image.fromarray(out, "RGBA")

def star(n=5, r=6, ir=2.6, size=15):
    def f(d):
        pts = []
        for i in range(n * 2):
            rr = r if i % 2 == 0 else ir
            a = -math.pi / 2 + i * math.pi / n
            pts.append((size / 2 + rr * math.cos(a), size / 2 + 0.5 + rr * math.sin(a)))
        d.polygon(pts, fill=255)
    return shape(size, size, f, (255, 214, 90), (224, 165, 38))
def heart():
    def f(d):
        d.ellipse([1, 2, 7, 8], fill=255); d.ellipse([6, 2, 12, 8], fill=255); d.polygon([(1, 6), (12, 6), (6.5, 12)], fill=255)
    return shape(14, 14, f, (255, 92, 122), (214, 52, 92))
def sweat():
    def f(d): d.polygon([(4, 0), (8, 6), (8, 9), (4, 12), (0, 9), (0, 6)], fill=255); d.ellipse([0, 5, 8, 12], fill=255)
    return shape(10, 14, f, (130, 205, 255), (74, 150, 214))
def anger():
    img = Image.new("RGBA", (14, 14), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    for (x0, y0, x1, y1) in ((1, 5, 5, 5), (8, 5, 12, 5), (5, 1, 5, 5), (8, 8, 8, 12)):
        d.line([(x0, y0), (x1, y1)], fill=NAVY + (255,), width=3)
    for (x0, y0, x1, y1) in ((1, 5, 5, 5), (8, 5, 12, 5), (5, 1, 5, 5), (8, 8, 8, 12)):
        d.line([(x0, y0), (x1, y1)], fill=(255, 70, 90, 255), width=1)
    return img
def puff(r):
    def f(d):
        d.ellipse([8 - r, 8 - r * 0.7, 8 + r, 8 + r * 0.7], fill=255)
        d.ellipse([8 - r - 3, 9 - r * 0.4, 8 + r - 5, 9 + r * 0.6], fill=255); d.ellipse([8 + 1, 9 - r * 0.4, 8 + r + 3, 9 + r * 0.6], fill=255)
    return shape(24, 14, f, (255, 253, 245), (210, 224, 244))
def splash(k):
    def f(d):
        h = 4 + k * 3
        d.polygon([(11, 15), (11 - 3 - k, 15 - h), (11 + 3 + k, 15 - h)], fill=255)
        for dx in (-7 - k * 2, 7 + k * 2): d.ellipse([11 + dx - 1, 14 - h - 2 + k * 2, 11 + dx + 2, 14 - h + 1 + k * 2], fill=255)
        d.ellipse([3, 12, 19, 17], fill=255)
    return shape(22, 18, f, (160, 215, 255), (74, 150, 214))
def confetti(col):
    img = Image.new("RGBA", (4, 4), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    d.rectangle([0, 0, 2, 3], fill=col + (255,)); return img
def sparkle(k):
    img = Image.new("RGBA", (11, 11), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    L = 2 + k * 1.5
    d.line([(5, 5 - L), (5, 5 + L)], fill=NAVY + (255,), width=3); d.line([(5 - L, 5), (5 + L, 5)], fill=NAVY + (255,), width=3)
    d.line([(5, 5 - L + 1), (5, 5 + L - 1)], fill=(255, 255, 255, 255), width=1); d.line([(5 - L + 1, 5), (5 + L - 1, 5)], fill=(255, 255, 255, 255), width=1)
    return img

sp = {"star": star(), "heart": heart(), "sweat": sweat(), "anger": anger(),
      "puff_0": puff(3), "puff_1": puff(5), "puff_2": puff(7), "splash_0": splash(0), "splash_1": splash(1), "splash_2": splash(2),
      "sparkle_0": sparkle(0), "sparkle_1": sparkle(1), "sparkle_2": sparkle(2),
      "confetti_pink": confetti((255, 120, 160)), "confetti_yellow": confetti((255, 214, 90)), "confetti_blue": confetti((110, 190, 255)), "confetti_green": confetti((120, 208, 112))}
names = list(sp); cell = 24; cols = 8
sheet = Image.new("RGBA", (cols * cell, math.ceil(len(names) / cols) * cell), (0, 0, 0, 0))
atlas = {"image": "fx_sheet.png", "cell": cell, "frames": {}}
for i, n in enumerate(names):
    im = sp[n]; im.save(os.path.join(OUT, "individual", n + ".png"))
    x, y = (i % cols) * cell + (cell - im.width) // 2, (i // cols) * cell + (cell - im.height) // 2
    sheet.paste(im, (x, y), im); atlas["frames"][n] = {"x": x, "y": y, "w": im.width, "h": im.height}
sheet.save(os.path.join(OUT, "fx_sheet.png")); json.dump(atlas, open(os.path.join(OUT, "fx_atlas.json"), "w"), indent=2)
bg = Image.new("RGBA", sheet.size, (255, 244, 224, 255)); bg.alpha_composite(sheet)
bg.resize((sheet.width * 4, sheet.height * 4), Image.NEAREST).convert("RGB").save("/tmp/fx_look.png")
print("fx ok")
