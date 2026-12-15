"""
Mini golf 3D assets (chunky toy style). Run with Blender's Python (or the bpy pip module):
  python build_assets.py -- <out_dir>
Exports one GLB per asset into <out_dir>/glb and a contact sheet PNG into <out_dir>.
"""
import bpy, math, os, sys
from mathutils import Vector

OUT = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else "./out"
GLB_DIR = os.path.join(OUT, "glb")
os.makedirs(GLB_DIR, exist_ok=True)

# Palette (sRGB-ish, used as flat material colours)
PAL = {
    "grass":  (0.47, 0.85, 0.52),
    "tee":    (0.66, 0.91, 0.81),
    "cup":    (0.17, 0.18, 0.26),
    "flag":   (1.00, 0.36, 0.48),
    "white":  (1.00, 0.99, 0.96),
    "cream":  (1.00, 0.93, 0.78),
    "bumper": (1.00, 0.56, 0.69),
    "wall":   (1.00, 0.82, 0.40),
    "cactus": (0.37, 0.75, 0.48),
    "club":   (0.55, 0.60, 0.72),
    "grip":   (0.98, 0.62, 0.30),
    "ball":   (1.00, 0.99, 0.96),
}
_mats = {}

def mat(key):
    if key not in _mats:
        m = bpy.data.materials.new(key)
        m.diffuse_color = (*PAL[key], 1.0)
        _mats[key] = m
    return _mats[key]

def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _mats.clear()

def smooth(obj):
    for p in obj.data.polygons:
        p.use_smooth = True

def bevel(obj, width=0.03, segs=3):
    m = obj.modifiers.new("Bevel", "BEVEL")
    m.width, m.segments, m.limit_method = width, segs, 'ANGLE'
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=m.name)

def finish(obj, color, name, loc=(0, 0, 0)):
    obj.name = name
    obj.data.materials.append(mat(color))
    obj.location = Vector(loc) + obj.location
    return obj

def cyl(name, color, r, h, loc, rot=(0, 0, 0), verts=24):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=loc, rotation=rot)
    o = bpy.context.active_object
    smooth(o)
    return finish(o, color, name)

def sph(name, color, r, loc, scale=(1, 1, 1), segs=24, rings=12):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=r, location=loc)
    o = bpy.context.active_object
    o.scale = scale
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(scale=True)
    smooth(o)
    return finish(o, color, name)

def box(name, color, size, loc, bev=0.05, segs=3):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.active_object
    o.scale = size
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(scale=True)
    bevel(o, bev, segs)
    smooth(o)
    return finish(o, color, name)

# ---------- assets (all built at origin, offset by x_off for the contact sheet) ----------

def asset_ball(x=0):
    return [sph("golf_ball", "ball", 0.12, (x, 0, 0.12))]

def asset_tee_pad(x=0):
    o = cyl("tee_pad", "tee", 0.9, 0.14, (x, 0, 0.07), verts=40)
    bevel(o, 0.04, 3)
    return [o]

def asset_hole(x=0):
    # grass disc with a real cut-out for the cup
    grass = cyl("hole_grass", "grass", 1.2, 0.16, (x, 0, 0.08), verts=48)
    cutter = cyl("cutter", "grass", 0.38, 0.6, (x, 0, 0.08), verts=32)
    mod = grass.modifiers.new("Cut", "BOOLEAN")
    mod.object, mod.operation = cutter, 'DIFFERENCE'
    bpy.context.view_layer.objects.active = grass
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cutter, do_unlink=True)
    bevel(grass, 0.03, 2)
    cup = cyl("hole_cup", "cup", 0.34, 0.3, (x, 0, 0.0), verts=32)
    rim = cyl("hole_rim", "white", 0.4, 0.035, (x, 0, 0.165), verts=32)
    pole = cyl("flag_pole", "white", 0.04, 2.4, (x + 0.35, 0, 1.36), verts=12)
    # pennant: a triangle hanging off the pole (double-sided via a second copy)
    me = bpy.data.meshes.new("flag_mesh")
    verts = [(x + 0.37, 0, 2.3), (x + 0.37, 0, 1.6), (x + 1.0, 0, 1.95)]
    me.from_pydata(verts, [], [(0, 1, 2)])
    me.update()
    flag = bpy.data.objects.new("flag_cloth", me)
    bpy.context.collection.objects.link(flag)
    flag.data.materials.append(mat("flag"))
    return [grass, cup, rim, pole, flag]

def asset_bumper(x=0):
    stem = cyl("bumper_stem", "cream", 0.34, 0.8, (x, 0, 0.4), verts=20)
    cap = sph("bumper_cap", "bumper", 0.72, (x, 0, 0.85), scale=(1, 1, 0.55), segs=28, rings=14)
    bevel(stem, 0.03, 2)
    return [stem, cap]

def asset_cactus(x=0):
    trunk = cyl("cactus_trunk", "cactus", 0.24, 1.5, (x, 0, 0.75), verts=20)
    tip = sph("cactus_tip", "cactus", 0.24, (x, 0, 1.5))
    arm_h = cyl("cactus_arm_h", "cactus", 0.13, 0.5, (x + 0.34, 0, 0.9), rot=(0, math.radians(90), 0), verts=16)
    arm_v = cyl("cactus_arm_v", "cactus", 0.13, 0.6, (x + 0.6, 0, 1.2), verts=16)
    tip2 = sph("cactus_arm_tip", "cactus", 0.13, (x + 0.6, 0, 1.5))
    return [trunk, tip, arm_h, arm_v, tip2]

def asset_wall(x=0):
    return [box("wall_block", "wall", (1.0, 1.0, 0.6), (x, 0, 0.3), bev=0.09, segs=4)]

def club_common(name, head_builder, x):
    tilt = math.radians(14)
    s, c = math.sin(tilt), math.cos(tilt)
    shaft = cyl(f"{name}_shaft", "club", 0.06, 1.5, (x + 0.75 * s, 0, 0.75 * c), verts=12)
    shaft.rotation_euler = (0, tilt, 0)
    grip = cyl(f"{name}_grip", "grip", 0.1, 0.4, (x + 1.7 * s, 0, 1.7 * c), verts=16)
    grip.rotation_euler = (0, tilt, 0)
    head = head_builder(x)
    return [shaft, grip] + head

def asset_club_putter(x=0):
    return club_common("putter", lambda x: [box("putter_head", "club", (0.9, 0.22, 0.12), (x + 0.0, 0, 0.06), bev=0.03)], x)

def asset_club_iron(x=0):
    def head(x):
        h = box("iron_head", "club", (0.42, 0.2, 0.34), (x, 0, 0.2), bev=0.04)
        h.rotation_euler = (0, math.radians(-18), 0)
        return [h]
    return club_common("iron", head, x)

def asset_club_driver(x=0):
    def head(x):
        h = sph("driver_head", "club", 0.3, (x, 0, 0.18), scale=(1.25, 0.8, 0.8), segs=20, rings=10)
        return [h]
    return club_common("driver", head, x)

def asset_club_wedge(x=0):
    def head(x):
        h = box("wedge_head", "club", (0.4, 0.2, 0.3), (x, 0, 0.14), bev=0.03)
        h.rotation_euler = (0, math.radians(-40), 0)
        return [h]
    return club_common("wedge", head, x)

ASSETS = {
    "ball": asset_ball, "tee_pad": asset_tee_pad, "hole": asset_hole,
    "bumper": asset_bumper, "cactus": asset_cactus, "wall": asset_wall,
    "club_driver": asset_club_driver, "club_iron": asset_club_iron,
    "club_wedge": asset_club_wedge, "club_putter": asset_club_putter,
}

# ---------- scene helpers ----------

def world_and_render_settings(res=(1600, 1000)):
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_WORKBENCH'
    scene.render.resolution_x, scene.render.resolution_y = res
    scene.render.film_transparent = False
    sh = scene.display.shading
    sh.light = 'STUDIO'
    sh.color_type = 'MATERIAL'
    sh.show_object_outline = True
    sh.object_outline_color = (0.12, 0.11, 0.18)
    sh.show_cavity = False
    sh.cavity_ridge_factor = 1.0
    sh.cavity_valley_factor = 1.0
    sh.background_type = 'WORLD'
    world = bpy.data.worlds.new("toy_bg")
    world.color = (0.99, 0.95, 0.88)
    scene.world = world
    scene.render.image_settings.file_format = 'PNG'
    return scene

def add_camera(target, dist=10.0, elev_deg=35.0, azim=0.0):
    cam_data = bpy.data.cameras.new("cam")
    cam_data.lens = 85
    cam = bpy.data.objects.new("cam", cam_data)
    bpy.context.collection.objects.link(cam)
    e, a = math.radians(elev_deg), math.radians(azim)
    cam.location = Vector(target) + Vector((math.sin(a) * dist * math.cos(e), -math.cos(a) * dist * math.cos(e), dist * math.sin(e)))
    d = Vector(target) - cam.location
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = cam
    sun = bpy.data.lights.new("sun", 'SUN')
    return cam

# ---------- main ----------

def export_each():
    for key, fn in ASSETS.items():
        reset_scene()
        world_and_render_settings((512, 512))
        objs = fn(0)
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs:
            o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        path = os.path.join(GLB_DIR, f"{key}.glb")
        bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True,
                                  export_apply=True, export_yup=True)
        print("exported", path)

def bbox_center_and_size(objs):
    pts = []
    for o in objs:
        for c in o.bound_box:
            pts.append(o.matrix_world @ Vector(c))
    mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return (mn + mx) / 2, (mx - mn).length

def render_thumb(key, fn, path, px=600):
    reset_scene()
    scene = world_and_render_settings((px, px))
    scene.render.film_transparent = True
    objs = fn(0)
    center, size = bbox_center_and_size(objs)
    add_camera(center, dist=size * 1.7 + 0.8, elev_deg=30, azim=-20)
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)

def contact_sheet():
    from PIL import Image, ImageDraw
    tiles = []
    thumb_dir = os.path.join(OUT, "thumbs")
    os.makedirs(thumb_dir, exist_ok=True)
    for key, fn in ASSETS.items():
        p = os.path.join(thumb_dir, f"{key}.png")
        render_thumb(key, fn, p)
        tiles.append((key, p))
    cols = 5
    cell = 360
    rows = math.ceil(len(tiles) / cols)
    sheet = Image.new("RGB", (cols * cell, rows * (cell + 30)), (255, 244, 224))
    d = ImageDraw.Draw(sheet)
    for i, (key, p) in enumerate(tiles):
        im = Image.open(p).convert("RGBA").resize((cell - 20, cell - 20), Image.LANCZOS)
        cx, cy = (i % cols) * cell, (i // cols) * (cell + 30)
        bg = Image.new("RGBA", im.size, (255, 244, 224, 255))
        bg.alpha_composite(im)
        sheet.paste(bg.convert("RGB"), (cx + 10, cy + 10))
        d.text((cx + 12, cy + cell + 6), key, fill=(60, 50, 70))
    sheet.save(os.path.join(OUT, "contact_sheet.png"))
    print("contact sheet saved")

if __name__ == "__main__":
    export_each()
    contact_sheet()
