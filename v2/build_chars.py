import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import char
from PIL import Image
OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
FPS = {"idle": 2, "swing": 6, "facepalm": 5, "flipoff": 6, "moon": 6, "krump": 10}
LOOP = {"idle": True, "swing": False, "facepalm": True, "flipoff": True, "moon": True, "krump": True}
F = char.FRAME
atlas = {"frame_size": [F, F], "anchor_feet": list(char.ANCHOR), "px_per_world_unit": 20, "characters": {}}
allres = {}
for name, p in char.CHARS.items():
    res = char.render_char(name, p)
    allres[name] = res
    d = os.path.join(OUT, name); os.makedirs(d, exist_ok=True)
    rows = list(res.keys())
    sheet = Image.new("RGBA", (8 * F, len(rows) * F), (0, 0, 0, 0))
    meta = {}
    for r, an in enumerate(rows):
        for i, fr in enumerate(res[an]):
            fr.save(os.path.join(d, f"{an}_{i}.png"))
            sheet.paste(fr, (i * F, r * F))
        meta[an] = {"row": r, "frames": len(res[an]), "fps": FPS[an], "loop": LOOP[an]}
    sheet.save(os.path.join(OUT, f"{name}_sheet.png"))
    atlas["characters"][name] = {"sheet": f"{name}_sheet.png", "animations": meta}
    print("done", name)
json.dump(atlas, open(os.path.join(OUT, "characters_atlas.json"), "w"), indent=2)

# previews
S = 3
cast = Image.new("RGBA", (F * S * 4, F * S * 6), (255, 244, 224, 255))
picks = ["idle", "swing", "facepalm", "flipoff", "moon", "krump"]
frame_pick = {"idle": 0, "swing": 3, "facepalm": 1, "flipoff": 2, "moon": 1, "krump": 2}
for c, name in enumerate(char.CHARS):
    for r, an in enumerate(picks):
        cast.alpha_composite(allres[name][an][frame_pick[an]].resize((F * S, F * S), Image.NEAREST), (c * F * S, r * F * S))
cast.convert("RGB").save(os.path.join(OUT, "cast_preview.png"))
# animated GIFs of the emotes for one character (3x)
for name in char.CHARS:
    for an in ("facepalm", "flipoff", "moon", "krump"):
        frames = []
        for fr in allres[name][an]:
            bg = Image.new("RGBA", (F, F), (255, 244, 224, 255)); bg.alpha_composite(fr)
            frames.append(bg.resize((F * 4, F * 4), Image.NEAREST).convert("P", palette=Image.ADAPTIVE))
        os.makedirs(os.path.join(OUT, "gifs"), exist_ok=True)
        frames[0].save(os.path.join(OUT, "gifs", f"{name}_{an}.gif"), save_all=True, append_images=frames[1:], duration=1000 // FPS[an], loop=0, disposal=2)
print("ok")
