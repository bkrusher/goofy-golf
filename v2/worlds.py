"""50 new holes in 10 themed worlds. Run directly to validate; imported by render_worlds.py"""
import random, math, json, sys
from collections import deque

# ------------------------------------------------------------------ palettes
def P(**k): return k
PAL = {
 "shore": P(grassA=(140,222,120), grassB=(124,206,110), rough=(96,184,100), sand=(255,226,150), sandB=(246,212,130), waterA=(70,200,235), waterB=(50,180,225),
            wood=(222,170,100), woodB=(200,148,84), wallpink=(255,150,118), wallcream=(255,244,214), walltop=(255,252,236), dirt=(205,160,100), tee=(120,230,210), flag=(255,100,90),
            bump=(255,150,90), stem=(255,240,210)),
 "frost": P(grassA=(226,244,252), grassB=(208,232,246), rough=(180,210,234), sand=(228,226,214), sandB=(214,212,200), waterA=(60,120,204), waterB=(46,100,186), iceA=(176,230,250), iceB=(152,214,244),
            wood=(196,170,140), woodB=(176,150,122), wallpink=(120,166,232), wallcream=(232,244,255), walltop=(250,254,255), dirt=(118,148,190), tee=(255,220,120), flag=(255,90,110),
            bump=(130,200,255), stem=(240,250,255)),
 "spook": P(grassA=(128,102,172), grassB=(112,88,156), rough=(88,72,128), sand=(196,164,112), sandB=(180,148,100), waterA=(110,232,160), waterB=(88,210,140), mudA=(98,70,100), mudB=(84,58,88),
            wallpink=(255,138,60), wallcream=(70,56,104), walltop=(130,110,170), dirt=(66,50,98), hole=(18,14,36), holerim=(230,220,250), tee=(255,190,80), flag=(255,150,40),
            bump=(255,140,40), stem=(255,226,160), crystal=(110,255,150), crystal2=(255,150,60), stone=(150,150,180)),
 "sugar": P(grassA=(255,200,226), grassB=(255,184,214), rough=(196,240,218), sand=(255,238,176), sandB=(246,224,156), waterA=(120,74,56), waterB=(104,62,48), mudA=(146,96,70), mudB=(128,82,60),
            beltA=(255,150,190), beltB=(255,170,205), wallpink=(255,110,170), wallcream=(255,255,255), walltop=(255,255,255), dirt=(250,170,200), tee=(160,240,255), flag=(120,90,255),
            bump=(120,220,200), stem=(255,255,255), cand1=(255,90,150), cand2=(255,255,255), shroom=(255,120,170)),
 "magma": P(grassA=(122,98,104), grassB=(108,86,94), rough=(88,68,80), sand=(206,156,104), sandB=(190,140,92), lavaA=(255,116,36), lavaB=(255,172,60), mudA=(80,60,70), mudB=(70,52,62),
            beltA=(60,50,66), beltB=(78,66,86), wallpink=(214,84,64), wallcream=(255,214,170), walltop=(255,238,208), dirt=(70,50,60), tee=(255,230,120), flag=(255,200,60),
            bump=(255,130,60), stem=(255,226,170), rock=(120,100,110), crystal=(255,160,60), crystal2=(255,90,60), hole=(20,14,24)),
 "clock": P(grassA=(150,172,194), grassB=(136,158,182), rough=(112,130,154), sand=(214,194,144), sandB=(198,178,128), waterA=(104,72,152), waterB=(88,58,136),
            beltA=(70,76,100), beltB=(90,96,124), wallpink=(255,196,64), wallcream=(92,98,124), walltop=(204,212,228), dirt=(80,86,112), tee=(120,230,210), flag=(255,90,110),
            bump=(255,150,60), stem=(220,226,240), metal=(160,168,186), wood=(204,160,104), woodB=(180,138,86)),
 "space": P(grassA=(76,88,164), grassB=(64,76,150), rough=(50,60,122), sand=(150,128,204), sandB=(136,114,190), waterA=(24,16,68), waterB=(16,10,54), mudA=(90,60,120), mudB=(76,48,104),
            wallpink=(0,214,196), wallcream=(250,90,200), walltop=(236,236,255), dirt=(40,32,90), hole=(8,6,22), holerim=(220,230,255), tee=(255,224,100), flag=(255,100,220),
            bump=(250,90,200), stem=(220,220,255), crystal=(90,240,255), crystal2=(255,110,230), rock=(122,118,160)),
 "dune": P(grassA=(228,178,112), grassB=(216,166,100), rough=(182,132,88), sand=(255,238,178), sandB=(246,224,158), waterA=(70,196,204), waterB=(52,176,196), mudA=(152,100,72), mudB=(134,86,62),
            wallpink=(212,108,70), wallcream=(250,226,184), walltop=(255,244,220), dirt=(170,110,76), tee=(120,230,210), flag=(240,70,90),
            bump=(250,120,80), stem=(255,236,200), leaf=(104,168,86), leaf2=(124,184,98), rock=(190,150,120)),
 "jungle": P(grassA=(72,172,82), grassB=(58,156,74), rough=(40,126,66), sand=(232,208,132), sandB=(218,194,118), waterA=(58,172,172), waterB=(46,152,162), mudA=(112,86,54), mudB=(98,74,46),
            wallpink=(150,214,96), wallcream=(236,250,196), walltop=(250,255,228), dirt=(108,80,50), tee=(255,226,120), flag=(255,100,100),
            bump=(255,200,60), stem=(255,246,210), shroom=(236,80,96), leaf=(40,150,70), leaf2=(66,176,86)),
 "cloud": P(grassA=(252,246,255), grassB=(238,230,252), rough=(216,208,242), sand=(255,238,196), sandB=(246,224,176), waterA=(150,172,244), waterB=(132,156,236), mudA=(196,176,226), mudB=(180,160,212),
            beltA=(184,206,255), beltB=(204,222,255), wallpink=(255,170,214), wallcream=(255,255,255), walltop=(255,255,255), dirt=(200,190,232), tee=(255,214,120), flag=(120,140,255),
            bump=(255,160,210), stem=(255,255,255), crystal=(130,220,255), crystal2=(255,150,220)),
}

WORLDS = [
 dict(id="shore",  name="SUNNY SHORES",  col="#ffd27a", blurb="CRABS AND GULLS",   pal="shore",  tall=["palm"], short=["shell","barrel","rock","bush"], fl=[(255,140,170),(255,226,110)]),
 dict(id="frost",  name="FROSTY FJORD",  col="#a8d8ff", blurb="ICE AND PENGUINS",  pal="frost",  tall=["pine","snowman"], short=["iceblock","rock"], fl=[(255,255,255),(150,200,255)]),
 dict(id="spook",  name="SPOOKY HOLLOW", col="#b79bff", blurb="BATS AND PORTALS",  pal="spook",  tall=["lantern","crystal"], short=["pumpkin","grave","boulder"], fl=[(255,160,60),(200,150,255)]),
 dict(id="sugar",  name="SUGAR RUSH",    col="#ff9ccc", blurb="CANDY CHAOS",       pal="sugar",  tall=["lolli","cane"], short=["shroom","bush"], fl=[(255,255,255),(120,220,200)]),
 dict(id="magma",  name="MAGMA MAYHEM",  col="#ff8a5c", blurb="LAVA AND HAMMERS",  pal="magma",  tall=["crystal"], short=["boulder","rock"], fl=[(255,200,80),(255,120,60)]),
 dict(id="clock",  name="CLOCKWORK CAMP",col="#b8c4d8", blurb="BELTS AND GEARS",   pal="clock",  tall=["lantern"], short=["gear","crate","barrel"], fl=[(255,214,90),(255,120,120)]),
 dict(id="space",  name="STAR SCRAPS",   col="#6a7cff", blurb="PORTALS AND UFOS",  pal="space",  tall=["crystal"], short=["boulder","rock"], fl=[(255,220,120),(120,240,255)]),
 dict(id="dune",   name="DUNE DERBY",    col="#f2c27a", blurb="SAND AND GOPHERS",  pal="dune",   tall=["cactus","palm"], short=["boulder","rock","bush"], fl=[(255,120,160),(255,226,110)]),
 dict(id="jungle", name="JUNGLE JIGGLE", col="#7ed86e", blurb="MUD AND MONKEYS",   pal="jungle", tall=["palm","tree"], short=["shroom","bush","flower"], fl=[(255,120,160),(255,226,110),(160,140,255)]),
 dict(id="cloud",  name="CLOUD NINE",    col="#ffc2ea", blurb="WINDY MADNESS",     pal="cloud",  tall=["crystal"], short=["puff","flower"], fl=[(255,170,214),(150,200,255)]),
]

PASS_BAD = set("#~l")
GROUND = set(".rsimb^v<>")

class Hole:
    def __init__(s, wi, n, name, short, par, base="wide", tee=(4.5, 1.5), hole=(4.5, 12.5)):
        s.wi, s.n, s.name, s.short, s.par, s.tee, s.hole = wi, n, name, short, par, tee, hole
        s.id = f"w{wi+1}h{n}"
        s.g = [["#"] * 9 for _ in range(15)]
        s.obs, s.bump, s.wind, s.decor = [], [], [], []
        getattr(s, "t_" + base)()
    # ---- terrain
    def fill(s, x0, y0, x1, y1, ch="."):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1): s.g[y][x] = ch
    def put(s, cells, ch):
        for x, y in cells: s.g[y][x] = ch
    def t_wide(s):
        s.fill(3,0,5,0); s.fill(2,1,6,1); s.fill(1,2,7,12); s.fill(2,13,6,13); s.fill(3,14,5,14)
    def t_mid(s):
        s.fill(3,0,5,0); s.fill(2,1,6,13); s.fill(3,14,5,14)
    def t_bulbs(s):
        s.fill(3,0,5,0); s.fill(2,1,6,1); s.fill(1,2,7,5); s.fill(3,6,5,8); s.fill(1,9,7,12); s.fill(2,13,6,13); s.fill(3,14,5,14)
    def t_dogR(s):
        s.fill(2,0,4,0); s.fill(1,1,5,8); s.fill(3,6,7,12); s.fill(4,13,6,13); s.fill(4,14,6,14)
    def t_dogL(s):
        s.fill(4,0,6,0); s.fill(3,1,7,8); s.fill(1,6,5,12); s.fill(2,13,4,13); s.fill(2,14,4,14)
    def t_zig(s):
        s.fill(2,0,4,0); s.fill(1,1,5,5); s.fill(1,5,7,9); s.fill(3,9,7,12); s.fill(4,13,6,13); s.fill(4,14,6,14)
    # ---- obstacles
    def spin(s, x, y, sp): s.obs.append(dict(type="spinner", x=x, y=y, speed_deg_s=sp))
    def pinw(s, x, y, sp): s.obs.append(dict(type="pinwheel", x=x, y=y, speed_deg_s=sp))
    def ham(s, x, y, a0, amp=75, per=2.4, ph=0.0): s.obs.append(dict(type="hammer", x=x, y=y, a0=a0, amp=amp, period=per, phase=ph))
    def fan(s, x, y, facing, ln=4.5, wd=3.4, st=0.9):
        d = {"right": (1, 0), "left": (-1, 0), "up": (0, 1), "down": (0, -1)}[facing]
        s.obs.append(dict(type="fan", x=x, y=y, facing=facing, blows=list(d)))
        if d[0]: r = [x + 0.5 if d[0] > 0 else x - 0.5 - ln, y - wd / 2, x + 0.5 + ln if d[0] > 0 else x - 0.5, y + wd / 2]
        else: r = [x - wd / 2, y + 0.5 if d[1] > 0 else y - 0.5 - ln, x + wd / 2, y + 0.5 + ln if d[1] > 0 else y - 0.5]
        s.wind.append(dict(rect=[round(v, 2) for v in r], dir=list(d), strength=st))
    def wz(s, rect, d, st=0.8): s.wind.append(dict(rect=list(rect), dir=list(d), strength=st))
    def bird(s, col, a, b, sp=1.3, beh="bonk"): s.obs.append(dict(type="bird", color=col, path=[list(a), list(b)], speed=sp, behavior=beh))
    def bmp(s, x, y): s.bump.append(("bumper", x, y))
    def portal(s, a, b): s.obs.append(dict(type="portal", a=list(a), b=list(b)))
    def vortex(s, x, y, r=1.8): s.obs.append(dict(type="vortex", x=x, y=y, radius=r))
    def geyser(s, x, y, per=3.6, ph=0.0, skin="water"): s.obs.append(dict(type="geyser", x=x, y=y, period=per, phase=ph, skin=skin))
    def mole(s, x, y, per=4.0, ph=0.0): s.obs.append(dict(type="mole", x=x, y=y, period=per, phase=ph))
    def gate(s, x, y, orient="h", ax="x", travel=1.2, per=3.6, ph=0.0): s.obs.append(dict(type="gate", x=x, y=y, orient=orient, ax=ax, travel=travel, period=per, phase=ph))
    def walk(s, skin, a, b, sp=1.2): s.obs.append(dict(type="walker", skin=skin, path=[list(a), list(b)], speed=sp))
    def pad(s, x, y, d, power=9.0):
        n = math.hypot(*d); s.obs.append(dict(type="pad", x=x, y=y, dir=[round(d[0] / n, 3), round(d[1] / n, 3)], power=power))
    # ---- export
    def rows(s): return ["".join(s.g[y]) for y in range(14, -1, -1)]
    def cell(s, x, y):
        cx, cy = int(math.floor(x)), int(math.floor(y))
        return s.g[cy][cx] if 0 <= cx < 9 and 0 <= cy < 15 else "#"

def build():
    H = []
    # ================= W1 SUNNY SHORES =================
    h = Hole(0, 1, "Crab Alley", "CRABS", 3, "mid"); h.fill(2,4,3,6,"s"); h.fill(5,8,6,10,"s"); h.walk("crab",(2.4,7.5),(6.6,7.5),1.3); H.append(h)
    h = Hole(0, 2, "Tide Pool", "POOL", 3, "wide"); h.fill(3,5,5,8,"~"); h.geyser(6.5,4.5,3.6,0); h.geyser(2.5,10.0,3.6,1.8); H.append(h)
    h = Hole(0, 3, "Sandbar Shuffle", "SANDBR", 4, "wide", tee=(2.5,1.5), hole=(2.5,12.5)); h.fill(1,6,7,7,"~"); h.fill(6,6,7,7,"b"); h.fill(5,4,7,5,"s"); h.fill(5,8,7,9,"s")
    h.walk("crab",(1.5,4.4),(5.0,4.4),1.2); h.bird("blue",(1,10.4),(8,10.4),1.4); H.append(h)
    h = Hole(0, 4, "Gull Gang", "GULLS", 4, "wide", hole=(4.5,12.8)); h.fill(1,2,2,3,"~"); h.fill(6,2,7,3,"~"); h.fill(2,5,3,6,"s"); h.fill(5,8,7,9,"s"); h.fill(1,10,2,11,"s")
    h.wz([1,3,8,11],[-1,0],0.7); h.bird("blue",(1,4.5),(8,4.5),1.5); h.bird("red",(8,8.5),(1,8.5),1.3); h.bird("blue",(2,11.2),(7,11.2),1.0,"swoop"); H.append(h)
    h = Hole(0, 5, "Kraken's Kiss", "KRAKEN", 5, "bulbs", hole=(4.5,13.0)); h.fill(2,2,2,4,"~"); h.fill(6,2,6,4,"~"); h.fill(3,6,3,8,"b"); h.fill(4,6,4,8,"b"); h.fill(5,6,5,8,"~")
    h.fill(5,3,6,4,"s"); h.geyser(2.5,10.5,3.6,0); h.geyser(6.5,10.5,3.6,1.8); h.walk("crab",(2.6,11.7),(6.4,11.7),1.0); H.append(h)
    # ================= W2 FROSTY FJORD =================
    h = Hole(1, 1, "Slippery Slope", "SLOPE", 3, "mid"); h.fill(2,3,6,11,"i"); H.append(h)
    h = Hole(1, 2, "Penguin Parade", "PARADE", 3, "wide"); h.fill(1,4,7,10,"i"); h.walk("penguin",(1.5,5.5),(7.5,5.5),1.4); h.walk("penguin",(7.5,8.5),(1.5,8.5),1.2); H.append(h)
    h = Hole(1, 3, "Blizzard Bend", "BLIZZ", 4, "dogR", tee=(2.5,1.5), hole=(5.5,12.5)); h.fill(2,3,4,6,"i"); h.wz([1,6,6,9],[1,0],1.0); h.wz([3,9,8,13],[-1,0],0.9); H.append(h)
    h = Hole(1, 4, "Floe Hopper", "FLOES", 4, "wide", tee=(2.5,1.5), hole=(6.5,12.5)); h.fill(1,5,7,8,"~")
    h.put([(2,5),(2,6),(3,6),(4,6),(4,7),(5,7),(6,7),(6,8)],"i"); h.bird("blue",(1,3.5),(8,3.5),1.4); h.bird("red",(8,10),(1,10),1.1); H.append(h)
    h = Hole(1, 5, "Yeti's Yard", "YETI", 5, "bulbs", hole=(4.5,13.0)); h.fill(1,2,7,5,"i"); h.gate(4.5,7.0,"h","x",1.0,3.4); h.pinw(4.5,10.2,60); h.walk("penguin",(1.5,12.2),(7.5,12.2),1.0); H.append(h)
    # ================= W3 SPOOKY HOLLOW =================
    h = Hole(2, 1, "Graveyard Shift", "GRAVES", 3, "mid"); h.fill(2,7,3,8,"r"); h.mole(3.5,5.5,4.0,0); h.mole(5.5,8.5,4.0,2.0); h.mole(3.5,10.5,4.0,1.0); H.append(h)
    h = Hole(2, 2, "Bat Cave", "BATS", 3, "wide"); h.bat = 1; h.bird("bat",(1,5),(8,5),1.6); h.bird("bat",(8,9),(1,9),1.4); h.fill(1,11,2,12,"r"); H.append(h)
    h = Hole(2, 3, "Haunted Hallway", "HALL", 4, "mid"); h.pinw(4.5,7.5,55); h.portal((2.7,4.0),(6.3,11.0)); H.append(h)
    h = Hole(2, 4, "Pumpkin Patch", "PATCH", 4, "wide"); [h.bmp(*p) for p in ((2.5,5),(6.5,5),(4.5,7.5),(2.5,10),(6.5,10))]; h.bird("bat",(1,3.4),(8,3.4),1.4); H.append(h)
    h = Hole(2, 5, "Ghost Train", "TRAIN", 5, "wide"); h.fill(1,4,7,5,">"); h.fill(1,8,7,9,"<"); h.portal((1.5,6.5),(7.5,11.0)); h.bird("bat",(1,11.5),(8,11.5),1.3); h.fill(1,11,2,12,"~"); H.append(h)
    # ================= W4 SUGAR RUSH =================
    h = Hole(3, 1, "Gumdrop Gulch", "GUMDRP", 3, "wide"); [h.bmp(*p) for p in ((3,5),(6,5),(4.5,7.5),(3,10),(6,10))]; h.fill(1,3,2,4,"m"); h.fill(7,3,7,4,"m"); h.fill(1,11,1,12,"m"); H.append(h)
    h = Hole(3, 2, "Licorice Lanes", "LANES", 3, "mid"); h.fill(2,4,6,5,">"); h.fill(2,8,6,9,"<"); H.append(h)
    h = Hole(3, 3, "Chocolate River", "CHOCO", 4, "wide"); h.fill(1,5,7,8,"~"); h.fill(2,5,3,8,"b"); h.fill(6,5,7,8,"b"); h.gate(4.5,3.6,"h","x",2.2,4.0); h.fill(1,10,2,11,"m"); h.fill(6,10,7,11,"m"); H.append(h)
    h = Hole(3, 4, "Peppermint Twist", "MINT", 4, "wide"); h.pinw(2.8,6.0,50); h.pinw(6.2,9.0,-50); h.bmp(4.5,7.5); h.fill(1,2,2,3,"m"); h.fill(7,11,7,12,"m"); H.append(h)
    h = Hole(3, 5, "Sprinkle Showdown", "SPRNKL", 5, "dogL", tee=(5.5,1.5), hole=(2.8,12.8)); h.gate(5.0,5.0,"h","x",1.4,3.6); h.fill(2,8,5,8,"<"); h.bmp(5.5,10.5); h.bmp(2.5,10.0); h.gate(3.0,6.4,"h","x",1.2,3.0,1.5); H.append(h)
    # ================= W5 MAGMA MAYHEM =================
    h = Hole(4, 1, "Cinder Start", "CINDER", 3, "mid"); h.fill(2,5,3,7,"l"); h.fill(5,8,6,10,"l"); H.append(h)
    h = Hole(4, 2, "Lava Lamp", "LAMP", 3, "wide"); h.fill(3,5,5,9,"l"); h.geyser(1.5,7.0,3.6,0,"lava"); h.geyser(7.5,7.0,3.6,1.8,"lava"); H.append(h)
    h = Hole(4, 3, "Hammer Time", "HAMMER", 4, "mid"); h.ham(2.15,6.0,0,75,2.4,0); h.ham(6.85,9.0,180,75,2.4,1.2); H.append(h)
    h = Hole(4, 4, "Ember Express", "EMBER", 4, "wide"); h.fill(4,2,4,11,"^"); h.fill(3,3,3,10,"l"); h.fill(5,3,5,10,"l"); H.append(h)
    h = Hole(4, 5, "Volcano Top", "VOLCAN", 5, "bulbs", hole=(4.5,13.0)); h.fill(2,2,2,4,"l"); h.fill(6,2,6,4,"l"); h.pad(4.5,6.6,(0,1),9.5); h.pinw(4.5,10.4,70); h.geyser(1.8,11.6,3.6,0,"lava"); h.geyser(7.2,11.6,3.6,1.8,"lava"); H.append(h)
    # ================= W6 CLOCKWORK CAMP =================
    h = Hole(5, 1, "Cog Corner", "COG", 3, "wide"); h.fill(1,6,7,6,">"); h.gate(4.5,9.5,"h","x",1.8,4.0); H.append(h)
    h = Hole(5, 2, "Press Brigade", "PRESS", 3, "mid"); h.ham(2.15,5.0,0,80,2.0,0); h.ham(6.85,8.0,180,80,2.0,1.0); h.ham(2.15,11.0,0,80,2.0,0.5); H.append(h)
    h = Hole(5, 3, "Assembly Line", "LINE", 4, "mid"); h.fill(2,3,6,6,"^"); h.fill(2,9,6,10,"<"); h.gate(4.5,7.6,"h","x",1.5,3.2); H.append(h)
    h = Hole(5, 4, "Gear Grinder", "GRIND", 4, "wide", hole=(4.5,12.8)); h.pinw(2.8,5.0,55); h.pinw(6.2,8.2,-55); h.pinw(2.8,11.0,55); h.fill(1,7,2,7,"v"); H.append(h)
    h = Hole(5, 5, "Master Switch", "SWITCH", 5, "zig", tee=(2.5,1.5), hole=(6.0,12.8)); h.portal((2.5,3.8),(6.0,9.6)); h.gate(4.5,7.0,"h","x",1.6,3.4); h.fill(3,7,5,7,">"); h.pad(5.2,10.5,(0,1),7.5); H.append(h)
    # ================= W7 STAR SCRAPS =================
    h = Hole(6, 1, "Launch Pad", "LAUNCH", 3, "mid"); h.pad(4.5,4.0,(0,1),11.0); h.vortex(2.9,9.0,1.8); H.append(h)
    h = Hole(6, 2, "Moon Walk", "MOON", 3, "wide"); h.fill(2,4,3,5,"s"); h.fill(5,6,6,7,"s"); h.fill(3,9,4,10,"s"); h.vortex(4.5,7.5,1.8); H.append(h)
    h = Hole(6, 3, "Wormhole Warp", "WARP", 4, "bulbs", hole=(4.5,13.0)); h.portal((2.5,3.0),(6.5,10.5)); h.vortex(4.5,7.0,1.8); H.append(h)
    h = Hole(6, 4, "Alien Abduction", "ALIEN", 4, "wide"); h.bird("ufo",(1,5),(8,5),1.2,"swoop"); h.bird("ufo",(8,9),(1,9),1.0,"swoop"); h.pad(4.5,10.5,(0,1),8.0); H.append(h)
    h = Hole(6, 5, "Black Hole Sun", "HOLE", 5, "wide", hole=(6.5,12.5)); h.vortex(4.5,7.5,1.8); h.vortex(2.2,11.0,1.6); h.portal((1.5,3.5),(7.5,10.0)); h.bird("ufo",(1,5.2),(8,5.2),1.1,"swoop"); H.append(h)
    # ================= W8 DUNE DERBY =================
    h = Hole(7, 1, "Cactus Corner", "CACTUS", 3, "mid"); h.fill(2,4,3,5,"s"); h.fill(5,9,6,10,"s"); h.spin(4.5,7.0,60); H.append(h)
    h = Hole(7, 2, "Oasis Dash", "OASIS", 3, "wide"); h.fill(3,5,5,8,"~"); h.mole(1.8,6.5,4.0,0); h.mole(7.2,6.5,4.0,2.0); H.append(h)
    h = Hole(7, 3, "Tumbleweed Trail", "WEEDS", 4, "dogR", tee=(2.5,1.5), hole=(5.5,12.5)); h.wz([1,3,6,8],[1,0],1.0); h.wz([3,9,8,13],[-1,0],0.9); h.spin(3.0,5.5,80); h.spin(5.5,10.5,-80); H.append(h)
    h = Hole(7, 4, "Quicksand Canyon", "QUICK", 4, "mid"); h.fill(2,4,6,10,"m"); h.fill(4,4,4,10,"."); h.fill(2,7,6,7,"."); h.bird("red",(1,11.5),(8,11.5),1.4); h.bird("red",(8,2.8),(1,2.8),1.2); H.append(h)
    h = Hole(7, 5, "Pharaoh's Folly", "PHARAO", 5, "bulbs", hole=(4.5,13.0)); h.fill(2,3,3,4,"s"); h.fill(5,3,6,4,"s"); h.mole(3.5,7.0,4.0,0); h.mole(5.5,7.0,4.0,2.0); h.ham(1.15,11.0,0,70,2.6,0); h.spin(6.0,10.2,70); H.append(h)
    # ================= W9 JUNGLE JIGGLE =================
    h = Hole(8, 1, "Vine Swing", "VINES", 3, "mid"); h.bird("bat",(2,5),(7,5),1.4); h.bird("bat",(7,9),(2,9),1.2); h.fill(2,6,3,7,"m"); h.fill(5,6,6,7,"m"); H.append(h)
    h = Hole(8, 2, "Mud Slide", "SLIDE", 3, "wide"); h.fill(1,3,3,5,"m"); h.fill(3,6,5,8,"m"); h.fill(5,9,7,11,"m"); h.bird("red",(1,7),(8,7),1.1,"swoop"); H.append(h)
    h = Hole(8, 3, "Croc Crossing", "CROC", 4, "wide"); h.fill(1,5,7,8,"~"); h.fill(2,5,3,8,"b"); h.fill(5,5,6,8,"b"); h.walk("crab",(2.5,5.3),(2.5,8.7),0.9); H.append(h)
    h = Hole(8, 4, "Monkey Business", "MONKEY", 4, "dogL", tee=(5.5,1.5), hole=(2.8,12.5)); h.bmp(5.0,4.0); h.bmp(4.0,7.5); h.mole(6.5,6.0,4.0,0); h.mole(2.5,10.0,4.0,2.0); h.bird("bat",(1,10.8),(6,10.8),1.2); H.append(h)
    h = Hole(8, 5, "Temple of Doom", "TEMPLE", 5, "zig", tee=(2.5,1.5), hole=(6.0,12.8)); h.ham(1.15,3.5,0,70,2.4,0); h.pinw(5.0,7.2,50); h.geyser(2.2,7.8,3.6,0); h.mole(5.2,11.5,4.0,1.0); H.append(h)
    # ================= W10 CLOUD NINE =================
    h = Hole(9, 1, "Cumulus Cruise", "CRUISE", 3, "mid"); h.wz([2,4,7,10],[1,0],0.8); h.bird("blue",(2,7),(7,7),1.0); H.append(h)
    h = Hole(9, 2, "Gust Garden", "GUSTS", 3, "wide"); h.fan(1.5,5.5,"right",5.0); h.fan(7.5,9.0,"left",5.0); H.append(h)
    h = Hole(9, 3, "Jet Stream", "JET", 4, "wide"); h.fill(1,2,2,11,"^"); h.fill(6,2,7,11,"v"); H.append(h)
    h = Hole(9, 4, "Thunder Roll", "THUNDR", 4, "wide"); h.vortex(2.5,6.5,1.7); h.vortex(6.5,9.5,1.7); h.pinw(4.5,8.0,45); h.bird("red",(1,11.5),(8,11.5),1.3); H.append(h)
    h = Hole(9, 5, "Pearly Gates", "PEARLY", 5, "bulbs", hole=(4.5,13.0)); h.gate(4.5,6.6,"h","x",1.0,3.0,0); h.gate(4.5,8.2,"h","x",1.0,3.0,1.5); h.portal((1.5,3.0),(7.5,10.5)); h.pad(2.5,11.0,(1,0.4),8.0); H.append(h)
    # ================= holes 6-9 of every world: each world ends up with 3 par 3s, 3 par 4s and 3 par 5s =================
    # W1 SUNNY SHORES
    h = Hole(0, 6, "Treasure Trail", "TREASR", 5, "zig", tee=(2.5,1.5), hole=(6.0,12.8)); h.fill(2,3,3,4,"s"); h.fill(5,6,6,7,"~"); h.fill(4,10,5,11,"s"); h.walk("crab",(1.6,7.5),(4.4,7.5),1.1); h.geyser(6.2,10.5,3.6,0); H.append(h)
    h = Hole(0, 7, "Lighthouse Lob", "LIGHT", 3, "wide"); h.fill(3,6,5,8,"s"); h.geyser(1.8,9.5,3.6,0); h.geyser(7.2,5.0,3.6,1.8); H.append(h)
    h = Hole(0, 8, "Palm Pinch", "PALMS", 4, "mid"); h.bmp(3.0,6.0); h.bmp(6.0,8.5); h.fill(2,10,3,11,"~"); h.fill(5,3,6,4,"s"); h.bird("blue",(1,5.5),(8,5.5),1.3); H.append(h)
    h = Hole(0, 9, "Pirate's Plunder", "PIRATE", 5, "bulbs", hole=(4.5,13.0)); h.fill(1,3,2,4,"~"); h.fill(6,3,7,4,"~"); h.fill(3,6,3,8,"s"); h.walk("crab",(1.5,10.5),(7.5,10.5),1.1); h.geyser(2.5,12.0,3.6,0.9); h.bird("red",(8,5.5),(1,5.5),1.2); H.append(h)
    # W2 FROSTY FJORD
    h = Hole(1, 6, "Avalanche Alley", "AVALAN", 5, "dogL", tee=(5.5,1.5), hole=(2.8,12.5)); h.fill(4,3,6,5,"i"); h.wz([3,3,7,6],[-1,0],0.9); h.walk("penguin",(1.5,9.5),(4.5,9.5),1.1); h.fill(2,11,3,11,"~"); H.append(h)
    h = Hole(1, 7, "Snowball Fight", "SNOWBL", 3, "wide"); h.fill(2,4,6,5,"i"); h.walk("penguin",(1.5,8.0),(7.5,8.0),1.3); h.bmp(4.5,10.5); H.append(h)
    h = Hole(1, 8, "Igloo Gauntlet", "IGLOO", 4, "mid"); h.fill(2,5,6,9,"i"); h.bird("blue",(1,3.5),(8,3.5),1.2); h.wz([2,10,7,12],[1,0],0.8); H.append(h)
    h = Hole(1, 9, "Polar Express", "POLAR", 5, "bulbs", hole=(4.5,13.0)); h.fill(1,2,7,4,"i"); h.fill(1,10,7,11,"i"); h.gate(4.5,7.0,"h","x",1.0,3.2); h.walk("penguin",(1.5,12.2),(7.5,12.2),1.0); H.append(h)
    # W3 SPOOKY HOLLOW
    h = Hole(2, 6, "Crypt Crawl", "CRYPT", 5, "zig", tee=(2.5,1.5), hole=(6.0,12.8)); h.mole(3.5,3.5,4.0,0); h.mole(5.5,7.0,4.0,2.0); h.portal((2.5,4.5),(6.0,10.0)); h.bird("bat",(1,11),(8,11),1.3); H.append(h)
    h = Hole(2, 7, "Cauldron Corner", "CAULD", 3, "wide"); h.pinw(4.5,7.5,60); h.fill(1,10,2,11,"r"); h.mole(2.5,5.0,4.0,0); h.mole(6.5,5.0,4.0,2.0); H.append(h)
    h = Hole(2, 8, "Skeleton Key", "KEY", 4, "mid"); h.portal((2.8,4.0),(6.2,10.5)); h.bird("bat",(1,7),(8,7),1.4); h.bmp(4.5,8.0); H.append(h)
    h = Hole(2, 9, "Dracula's Dinner", "DRACUL", 5, "bulbs", hole=(4.5,13.0)); h.pinw(2.5,4.0,50); h.pinw(6.5,4.0,-50); h.mole(4.5,7.0,4.0,0); h.bird("bat",(1,11),(8,11),1.3); h.portal((1.5,10.0),(7.5,3.0)); H.append(h)
    # W4 SUGAR RUSH
    h = Hole(3, 6, "Taffy Pull", "TAFFY", 5, "dogR", tee=(2.5,1.5), hole=(5.5,12.5)); h.fill(1,3,2,4,"m"); h.fill(2,5,5,5,">"); h.gate(5.0,9.0,"h","x",1.4,3.4); h.bmp(4.5,7.5); h.fill(6,10,7,11,"m"); H.append(h)
    h = Hole(3, 7, "Jawbreaker", "JAWBRK", 3, "mid"); h.bmp(3.2,6.0); h.bmp(5.8,6.0); h.bmp(4.5,9.0); h.fill(2,3,3,3,"m"); H.append(h)
    h = Hole(3, 8, "Rock Candy Rapids", "RAPIDS", 4, "wide"); h.fill(1,5,7,5,">"); h.fill(1,8,7,8,"<"); h.gate(4.5,6.5,"h","x",1.6,3.4); h.fill(1,10,2,11,"m"); H.append(h)
    h = Hole(3, 9, "Cotton Candy Cloud", "COTTON", 5, "bulbs", hole=(4.5,13.0)); h.pinw(2.8,4.0,50); h.pinw(6.2,4.0,-50); h.fill(3,7,5,7,">"); h.gate(4.5,10.5,"h","x",1.6,3.2); h.fill(1,9,2,9,"m"); H.append(h)
    # W5 MAGMA MAYHEM
    h = Hole(4, 6, "Obsidian Ridge", "OBSID", 5, "zig", tee=(2.5,1.5), hole=(6.0,12.8)); h.fill(2,3,3,4,"l"); h.fill(5,6,6,7,"l"); h.ham(1.15,7.0,0,70,2.4,0); h.geyser(5.0,11.0,3.6,0,"lava"); H.append(h)
    h = Hole(4, 7, "Spark Plug", "SPARK", 3, "mid"); h.fill(2,5,3,6,"l"); h.fill(5,8,6,9,"l"); h.ham(2.15,11.0,0,75,2.2,0); H.append(h)
    h = Hole(4, 8, "Molten Mile", "MILE", 4, "wide"); h.fill(1,4,2,5,"l"); h.fill(6,8,7,9,"l"); h.ham(6.85,6.0,180,75,2.4,0); h.geyser(2.0,10.0,3.6,0,"lava"); h.pad(4.5,3.5,(0,1),8.0); H.append(h)
    h = Hole(4, 9, "Dragon's Den", "DRAGON", 5, "bulbs", hole=(4.5,13.0)); h.fill(1,3,2,4,"l"); h.fill(6,3,7,4,"l"); h.fill(3,7,3,8,"l"); h.ham(1.15,11.0,0,70,2.4,0); h.ham(6.85,11.0,180,70,2.4,1.2); H.append(h)
    # W6 CLOCKWORK CAMP
    h = Hole(5, 6, "Mainspring Mile", "SPRING", 5, "dogR", tee=(2.5,1.5), hole=(5.5,12.5)); h.fill(2,3,4,4,"^"); h.gate(3.0,6.2,"h","x",1.4,3.4); h.fill(4,8,6,8,">"); h.pinw(5.5,10.5,55); H.append(h)
    h = Hole(5, 7, "Tick Tock Drop", "TICK", 3, "mid"); h.gate(4.5,5.5,"h","x",1.6,3.0,0); h.gate(4.5,9.0,"h","x",1.6,3.0,1.5); h.fill(2,11,3,11,"<"); H.append(h)
    h = Hole(5, 8, "Flywheel Fury", "FLYWHL", 4, "wide"); h.pinw(4.5,5.5,70); h.pinw(2.5,9.5,-70); h.fill(1,7,7,7,"<"); H.append(h)
    h = Hole(5, 9, "Grand Clocktower", "TOWER", 5, "bulbs", hole=(4.5,13.0)); h.fill(1,3,7,3,">"); h.ham(2.15,10.0,0,80,2.0,0); h.ham(6.85,10.0,180,80,2.0,1.0); h.gate(4.5,7.0,"h","x",1.0,3.0); H.append(h)
    # W7 STAR SCRAPS
    h = Hole(6, 6, "Asteroid Alley", "ASTERD", 5, "zig", tee=(2.5,1.5), hole=(6.0,12.8)); h.vortex(3.0,4.0,1.6); h.bird("ufo",(1,7),(8,7),1.2,"swoop"); h.portal((2.0,8.0),(5.5,11.5)); h.fill(5,10,6,11,"s"); H.append(h)
    h = Hole(6, 7, "Comet Chaser", "COMET", 3, "wide"); h.vortex(2.8,6.0,1.6); h.vortex(6.2,9.0,1.6); h.pad(4.5,3.5,(0,1),9.0); H.append(h)
    h = Hole(6, 8, "Rocket Rally", "ROCKET", 4, "mid"); h.pad(4.5,3.5,(0,1),9.0); h.vortex(4.5,8.0,1.8); h.bird("ufo",(1,10.5),(8,10.5),1.0,"swoop"); H.append(h)
    h = Hole(6, 9, "Galactic Gauntlet", "GALAXY", 5, "bulbs", hole=(4.5,13.0)); h.vortex(4.5,7.0,1.4); h.portal((1.5,3.5),(7.5,11.0)); h.bird("ufo",(1,4.5),(8,4.5),1.2,"swoop"); h.pad(2.5,10.5,(1,0.4),7.0); H.append(h)
    # W8 DUNE DERBY
    h = Hole(7, 6, "Sphinx Stroll", "SPHINX", 5, "dogL", tee=(5.5,1.5), hole=(2.8,12.5)); h.fill(4,3,6,4,"s"); h.spin(5.0,6.0,70); h.fill(2,9,3,10,"m"); h.mole(2.5,8.0,4.0,0); H.append(h)
    h = Hole(7, 7, "Mirage Mile", "MIRAGE", 3, "wide"); h.fill(3,6,5,7,"m"); h.spin(2.5,9.5,70); h.mole(6.5,5.0,4.0,0); H.append(h)
    h = Hole(7, 8, "Scorpion Pass", "SCORPN", 4, "mid"); h.fill(2,5,3,6,"s"); h.fill(5,9,6,10,"s"); h.walk("crab",(2.4,7.5),(6.6,7.5),1.3); h.spin(4.5,11.5,-70); H.append(h)
    h = Hole(7, 9, "Mummy's Maze", "MUMMY", 5, "bulbs", hole=(4.5,13.0)); h.fill(1,3,2,4,"m"); h.fill(6,3,7,4,"m"); h.spin(4.5,7.0,60); h.mole(2.5,10.5,4.0,0); h.mole(6.5,10.5,4.0,2.0); H.append(h)
    # W9 JUNGLE JIGGLE
    h = Hole(8, 6, "Banana Boulevard", "BANANA", 5, "zig", tee=(2.5,1.5), hole=(6.0,12.8)); h.fill(2,3,3,4,"m"); h.bmp(2.5,7.5); h.bmp(4.8,7.5); h.bird("bat",(1,11),(8,11),1.3); h.geyser(5.0,11.0,3.6,0); H.append(h)
    h = Hole(8, 7, "Parrot Perch", "PARROT", 3, "mid"); h.bird("red",(2,5),(7,5),1.4); h.bird("red",(7,9),(2,9),1.2,"swoop"); h.fill(3,7,5,7,"m"); H.append(h)
    h = Hole(8, 8, "Quicksand Quest", "QSAND", 4, "wide"); h.fill(2,4,6,6,"m"); h.fill(4,4,4,6,"."); h.ham(1.15,9.0,0,70,2.4,0); h.mole(6.5,10.0,4.0,1.0); H.append(h)
    h = Hole(8, 9, "Waterfall Wonder", "FALLS", 5, "bulbs", hole=(4.5,13.0)); h.fill(1,3,2,4,"~"); h.fill(6,3,7,4,"~"); h.geyser(3.0,10.5,3.6,0); h.geyser(6.0,10.5,3.6,1.8); h.bmp(4.5,7.0); h.mole(4.5,4.0,4.0,0); H.append(h)
    # W10 CLOUD NINE
    h = Hole(9, 6, "Cirrus Circuit", "CIRRUS", 5, "dogR", tee=(2.5,1.5), hole=(5.5,12.5)); h.wz([1,2,5,5],[1,0],0.9); h.fan(6.5,8.5,"left",4.5); h.bird("blue",(3,11),(8,11),1.2); H.append(h)
    h = Hole(9, 7, "Puff Plunge", "PUFF", 3, "wide"); h.fan(1.5,6.0,"right",5.0); h.wz([2,9,7,11],[-1,0],0.7); H.append(h)
    h = Hole(9, 8, "Stormfront", "STORM", 4, "mid"); h.vortex(3.0,6.0,1.6); h.wz([3,8,7,12],[-1,0],1.0); h.bird("red",(1,4),(8,4),1.3); H.append(h)
    h = Hole(9, 9, "Rainbow Road", "RAINBW", 5, "bulbs", hole=(4.5,13.0)); h.fill(1,3,2,5,"^"); h.fill(6,3,7,5,"v"); h.fan(1.5,10.0,"right",5.0); h.fan(7.5,11.5,"left",5.0); h.gate(4.5,7.0,"h","x",1.0,3.0); H.append(h)
    return H

def autodecor(h):
    W = WORLDS[h.wi]; rnd = random.Random(h.wi * 100 + h.n)
    cand = []
    for y in range(15):
        for x in range(9):
            if h.g[y][x] not in ".rsi": continue
            for dx, dy in ((0,1),(0,-1),(-1,0),(1,0)):
                nx, ny = x + dx, y + dy
                if not (0 <= nx < 9 and 0 <= ny < 15) or h.g[ny][nx] == "#": cand.append((x, y, dx, dy)); break
    rnd.shuffle(cand)
    pts = []
    def near(px, py, r): return any(math.hypot(px - a, py - b) < r for a, b in pts)
    def obs_near(px, py):
        for o in h.obs:
            for k in (("x","y"),):
                if k[0] in o and math.hypot(px - o[k[0]], py - o[k[1]]) < 1.3: return True
            if o["type"] == "portal" and any(math.hypot(px - q[0], py - q[1]) < 1.1 for q in (o["a"], o["b"])): return True
        return any(math.hypot(px - b[1], py - b[2]) < 1.3 for b in h.bump)
    nt = ns = 0; want_t, want_s = 4, 6
    for x, y, dx, dy in cand:
        px = x + 0.5 + dx * 0.26 + (rnd.uniform(-0.18, 0.18) if dx == 0 else 0); py = y + 0.5 + dy * 0.26 + (rnd.uniform(-0.18, 0.18) if dy == 0 else 0)
        if math.hypot(px - h.tee[0], py - h.tee[1]) < 1.8 or math.hypot(px - h.hole[0], py - h.hole[1]) < 1.8: continue
        if near(px, py, 1.25) or obs_near(px, py): continue
        tall_ok = (h.cell(px, py + 1.0) == "#" and h.cell(px, py + 0.5) in "#.rsi" ) and dy == 1
        if tall_ok and nt < want_t and W["tall"]:
            kind = rnd.choice(W["tall"]); h.decor.append((kind, round(px, 2), round(py, 2))); nt += 1; pts.append((px, py))
        elif ns < want_s:
            kind = rnd.choice(W["short"])
            if kind == "flower": h.decor.append(("flower", round(px, 2), round(py, 2), {"col": rnd.choice(W["fl"])}))
            else: h.decor.append((kind, round(px, 2), round(py, 2)))
            ns += 1; pts.append((px, py))
    # a few flat flowers / shells in open ground add colour (non-colliding)
    for _ in range(3):
        x, y = rnd.uniform(1.3, 7.7), rnd.uniform(1.3, 13.3)
        if h.cell(x, y) in ".r" and not near(x, y, 1.0) and not obs_near(x, y) and math.hypot(x - h.tee[0], y - h.tee[1]) > 1.6 and math.hypot(x - h.hole[0], y - h.hole[1]) > 1.6:
            if rnd.random() < 0.5: h.decor.append(("flower", round(x, 2), round(y, 2), {"col": rnd.choice(W["fl"])})); pts.append((x, y))

def validate(h):
    errs = []
    for y in range(15):
        if len(h.g[y]) != 9: errs.append("width")
    tc, hc = h.cell(*h.tee), h.cell(*h.hole)
    if tc in PASS_BAD: errs.append(f"tee on {tc}")
    if hc in PASS_BAD: errs.append(f"hole on {hc}")
    # flood fill
    s = (int(h.tee[0]), int(h.tee[1])); t = (int(h.hole[0]), int(h.hole[1])); seen = {s}; q = deque([s])
    while q:
        x, y = q.popleft()
        for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < 9 and 0 <= ny < 15 and (nx, ny) not in seen and h.g[ny][nx] not in PASS_BAD: seen.add((nx, ny)); q.append((nx, ny))
    if t not in seen: errs.append("hole unreachable on ground")
    for o in h.obs:
        pts = []
        if "x" in o: pts.append((o["x"], o["y"]))
        if o["type"] == "portal": pts += [tuple(o["a"]), tuple(o["b"])]
        for px, py in pts:
            if h.cell(px, py) in "#~l": errs.append(f"{o['type']} at {px},{py} on {h.cell(px,py)}")
    return errs

def export(h):
    return dict(id=h.id, name=h.name, short=h.short, world=h.wi, par=h.par, tee=list(h.tee), hole=list(h.hole), hole_radius=0.31,
                ascii_rows_top_to_bottom=h.rows(), bumpers=[dict(x=b[1], y=b[2], radius=0.72, bounce=1.15) for b in h.bump],
                obstacles=h.obs, wind_zones=h.wind, background=f"{h.id}_bg.png")

if __name__ == "__main__":
    holes = build(); bad = 0
    for h in holes:
        autodecor(h)
        e = validate(h)
        if e: bad += 1; print(h.id, h.name, e)
    print(len(holes), "holes,", bad, "with problems")
    if len(sys.argv) > 1:
        for h in holes[: int(sys.argv[1])]:
            print(h.id, h.name); print("\n".join(h.rows()))
