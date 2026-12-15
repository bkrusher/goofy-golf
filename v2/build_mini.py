import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import char, pix
from PIL import Image
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
PX = 13.0; F = 56; AN = (28, 40)
char.FRAME, char.ANCHOR, char.PXU_C = F, AN, PX
char.TZ = (AN[1] - F / 2) / (math.cos(math.radians(pix.ELEV)) * PX)
rows = ["idle", "swing", "facepalm", "flipoff", "moon", "krump"]
atlas = {"frame_size": [F, F], "anchor_feet": list(AN), "px_per_world_unit": PX, "note": "small on-course version of the characters; same animation rows as the big sheets", "characters": {}}
for name, p in char.CHARS.items():
    res = char.render_char(name, p)
    sheet = Image.new("RGBA", (8 * F, len(rows) * F), (0, 0, 0, 0))
    for r, an in enumerate(rows):
        for i, fr in enumerate(res[an]): sheet.paste(fr, (i * F, r * F))
    sheet.save(f"{OUT}/{name}_mini_sheet.png")
    atlas["characters"][name] = {"sheet": f"{name}_mini_sheet.png", "rows": rows}
    print("mini", name)
json.dump(atlas, open(f"{OUT}/characters_mini_atlas.json", "w"), indent=2)
# quick look
im = Image.open(f"{OUT}/mochi_mini_sheet.png"); bg = Image.new("RGBA", im.size, (255, 244, 224, 255)); bg.alpha_composite(im)
bg.resize((im.width * 3, im.height * 3), Image.NEAREST).convert("RGB").save("/tmp/mini_look.png")
