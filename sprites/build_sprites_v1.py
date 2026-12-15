"""
Pixel-art HUD sprites for the mini golf game, drawn on exact pixel grids.
Outputs (in the directory given as argv[1]):
  sprites_sheet.png     1x atlas (import into Aseprite / engine)
  sprites_sheet_8x.png  8x preview for viewing
  atlas.json            frame rectangles per sprite name
  individual/*.png      each sprite at 1x
"""
import json, math, os, sys
from PIL import Image

OUT = sys.argv[1] if len(sys.argv) > 1 else "./out"
os.makedirs(os.path.join(OUT, "individual"), exist_ok=True)

PAL = {
    "K": (43, 45, 66),     # outline
    "W": (255, 253, 245),  # white
    "C": (217, 236, 255),  # pale blue (cloud shade)
    "G": (196, 204, 222),  # steel light
    "g": (122, 130, 153),  # steel dark
    "O": (255, 158, 74),   # grip orange
    "o": (201, 106, 43),   # grip shade
    "Y": (255, 209, 102),  # sun yellow
    "y": (224, 165, 38),   # yellow shade
    "R": (255, 92, 122),   # red
    "P": (255, 143, 177),  # pink
    "S": (127, 208, 255),  # sky / water blue
    "s": (74, 150, 214),   # blue shade
    "N": (95, 191, 122),   # green
    "n": (48, 140, 86),    # green shade
    "E": (255, 226, 120),  # meter yellow
}

class Grid:
    def __init__(self, w=16, h=16):
        self.w, self.h = w, h
        self.px = [[None] * w for _ in range(h)]

    def fill_mask(self, mask, color_fn):
        """mask(x,y)->bool. Adds a 1px K outline around the mask; interior via color_fn(x,y)."""
        for y in range(self.h):
            for x in range(self.w):
                if mask(x, y):
                    edge = any(not mask(x + dx, y + dy) for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)))
                    self.px[y][x] = "K" if edge else color_fn(x, y)

    def stamp(self, other):
        for y in range(self.h):
            for x in range(self.w):
                if other.px[y][x] is not None:
                    self.px[y][x] = other.px[y][x]

    def image(self):
        im = Image.new("RGBA", (self.w, self.h), (0, 0, 0, 0))
        for y in range(self.h):
            for x in range(self.w):
                c = self.px[y][x]
                if c is not None:
                    im.putpixel((x, y), PAL[c] + (255,))
        return im

def ellipse(cx, cy, rx, ry):
    return lambda x, y: ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1.0

def rect(x0, y0, x1, y1):
    return lambda x, y: x0 <= x <= x1 and y0 <= y <= y1

def union(*fs):
    return lambda x, y: any(f(x, y) for f in fs)

def in_poly(poly):
    def f(x, y):
        px, py = x + 0.5, y + 0.5
        inside = False
        j = len(poly) - 1
        for i in range(len(poly)):
            xi, yi = poly[i]; xj, yj = poly[j]
            if ((yi > py) != (yj > py)) and (px < (xj - xi) * (py - yi) / (yj - yi + 1e-9) + xi):
                inside = not inside
            j = i
        return inside
    return f

def club(head_mask, head_fn, shaft_col="G", grip_col="O"):
    g = Grid()
    for y in range(3, 11):           # 2px steel shaft, no outline (reads as a thin rod)
        g.px[y][7] = "G"
        g.px[y][8] = "g"
    gr = Grid(); gr.fill_mask(rect(6, 0, 9, 4), lambda x, y: grip_col if x < 8 else "o")
    g.stamp(gr)
    s2 = Grid(); s2.fill_mask(head_mask, head_fn)
    g.stamp(s2)
    return g

def make_sprites():
    sp = {}

    # ---- club icons (heads sit at the bottom, shaft rises to a grip) ----
    head = ellipse(7.5, 12.5, 5.6, 2.9)
    sp["club_driver"] = club(head, lambda x, y: "Y" if (x < 8 and y < 12) else "y")

    iron_mask = in_poly([(3, 10), (11, 9), (13, 14), (4, 14)])
    sp["club_iron"] = club(iron_mask, lambda x, y: "G" if y < 12 else "g")

    wedge_mask = in_poly([(4, 8), (12, 8), (10, 14), (2, 14)])
    sp["club_wedge"] = club(wedge_mask, lambda x, y: "G" if y < 11 else "g")

    putter_mask = rect(1, 12, 14, 14)
    sp["club_putter"] = club(putter_mask, lambda x, y: "W" if y < 13 else "G")

    # ---- weather icons ----
    sun_disc = ellipse(7.5, 7.5, 4.3, 4.3)
    rays = [(7, 0), (8, 0), (7, 15), (8, 15), (0, 7), (0, 8), (15, 7), (15, 8),
            (2, 2), (13, 2), (2, 13), (13, 13)]
    g = Grid()
    g.fill_mask(sun_disc, lambda x, y: "W" if (x + y) < 13 else ("Y" if (x + y) < 17 else "y"))
    for rx, ry in rays:
        g.px[ry][rx] = "y"
    sp["weather_sunny"] = g

    cloud = union(ellipse(5, 8.5, 3.3, 3.0), ellipse(9.5, 6.5, 4.2, 4.0), ellipse(12.5, 9, 2.8, 2.6),
                  rect(3, 8, 13, 11))
    g = Grid()
    g.fill_mask(cloud, lambda x, y: "W" if y < 9 else "C")
    sp["weather_cloudy"] = g

    g = Grid()
    wind_bars = union(rect(2, 0, 11, 3), rect(5, 5, 14, 8), rect(1, 10, 9, 13))
    g.fill_mask(wind_bars, lambda x, y: "W" if y in (1, 6, 11) else "S")
    sp["weather_windy"] = g

    g = Grid()
    rain_cloud = union(ellipse(4.5, 6, 3.4, 3.0), ellipse(9.5, 4.8, 4.2, 3.8), ellipse(12.5, 7, 2.6, 2.4), rect(3, 6, 13, 8))
    g.fill_mask(rain_cloud, lambda x, y: "W" if y < 6 else "C")
    for dx, dy in ((4, 11), (8, 12), (12, 10), (6, 14), (11, 14)):
        g.px[dy][dx] = "S"; g.px[dy + 1][dx] = "s"
    sp["weather_rainy"] = g

    # ---- ball, aim arrow, power meter ----
    g = Grid(8, 8)
    g.fill_mask(ellipse(3.5, 3.5, 3.4, 3.4), lambda x, y: "W" if (x + y) < 7 else "G")
    g.px[2][2] = "G"  # dimple
    sp["ball"] = g

    g = Grid(8, 8)
    arrow = in_poly([(0, 2), (5, 2), (5, 0), (8, 4), (5, 8), (5, 6), (0, 6)])
    g.fill_mask(arrow, lambda x, y: "P" if y < 4 else "R")
    sp["aim_arrow"] = g

    for name, col in (("meter_green", "N"), ("meter_yellow", "E"), ("meter_red", "R"), ("meter_empty", "W")):
        g = Grid(4, 8)
        g.fill_mask(rect(0, 0, 3, 7), lambda x, y, c=col: c if y > 1 else "W")
        sp[name] = g

    return sp

def main():
    sprites = make_sprites()
    # pack into rows of 8 cells (16px cells; 8px sprites are centred in them)
    names = list(sprites.keys())
    cell = 16
    cols = 8
    rows = math.ceil(len(names) / cols)
    sheet = Image.new("RGBA", (cols * cell, rows * cell), (0, 0, 0, 0))
    atlas = {"image": "sprites_sheet.png", "frames": {}}
    for i, n in enumerate(names):
        im = sprites[n].image()
        im.save(os.path.join(OUT, "individual", f"{n}.png"))
        cx, cy = (i % cols) * cell, (i // cols) * cell
        ox = cx + (cell - im.width) // 2
        oy = cy + (cell - im.height) // 2
        sheet.alpha_composite(im, (ox, oy)) if False else sheet.paste(im, (ox, oy), im)
        atlas["frames"][n] = {"x": ox, "y": oy, "w": im.width, "h": im.height}
    sheet.save(os.path.join(OUT, "sprites_sheet.png"))
    sheet.resize((sheet.width * 8, sheet.height * 8), Image.NEAREST).save(os.path.join(OUT, "sprites_sheet_8x.png"))
    with open(os.path.join(OUT, "atlas.json"), "w") as f:
        json.dump(atlas, f, indent=2)
    print("sprites:", len(names), "->", OUT)

if __name__ == "__main__":
    main()
