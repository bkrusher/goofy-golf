"""Shared 3D->pixel-art renderer (Blender Workbench). Camera: orthographic, azimuth 0, elevation 50deg, 20 px/unit.
3 passes per frame: flat colour, studio-shaded, object-id. Shading is posterized to 3 tones, palette quantized to 5 bits/channel,
silhouette outline (navy) + inner outlines (dark tint) where object ids change."""
import bpy, bmesh, math, os
import numpy as np
from PIL import Image
from mathutils import Vector, Euler, Quaternion

PXU, ELEV = 20.0, 50.0
NAVY = np.array([43, 45, 66], np.float32)
TMP = "/tmp/pix_r"; os.makedirs(TMP, exist_ok=True)
THR = (0.46, 0.77, 0.985)
_mats = {}

def s2l(c):
    c = c / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def mat(rgb):
    rgb = tuple(int(v) for v in rgb)
    if rgb not in _mats:
        m = bpy.data.materials.new("m%02x%02x%02x" % rgb)
        m.diffuse_color = (s2l(rgb[0]), s2l(rgb[1]), s2l(rgb[2]), 1.0)
        _mats[rgb] = m
    return _mats[rgb]

def reset(W, H):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _mats.clear()
    if not any(x.name == 'pixlight.png' for x in bpy.context.preferences.studio_lights):
        bpy.context.preferences.studio_lights.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pixlight.png'), 'MATCAP')
    sc = bpy.context.scene
    r = sc.render
    r.engine = 'BLENDER_WORKBENCH'; r.resolution_x, r.resolution_y, r.resolution_percentage = W, H, 100
    r.film_transparent = True; r.dither_intensity = 0.0
    r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'
    sc.view_settings.look = 'None'
    sc.display.render_aa = 'OFF'
    sh = sc.display.shading
    sh.show_object_outline = False; sh.show_cavity = False
    sh.show_specular_highlight = False; sh.use_world_space_lighting = True
    return sc

def camera(target, W, H, az=0.0, elev=ELEV, pxu=PXU):
    cd = bpy.data.cameras.new("c"); cd.type = 'ORTHO'
    cd.ortho_scale = max(W, H) / pxu; cd.clip_start, cd.clip_end = 0.1, 300
    cam = bpy.data.objects.new("c", cd); bpy.context.collection.objects.link(cam)
    a, e = math.radians(az), math.radians(elev)
    d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    cam.location = Vector(target) + d * 80
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = cam

# ---------------- object builders ----------------
def _smooth(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    bpy.context.view_layer.objects.active = o
    try: bpy.ops.object.shade_auto_smooth(angle=math.radians(40))
    except Exception:
        try: bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
        except Exception: pass

def _place(o, name, col, parent, loc, rot, scale, pid, smooth=True):
    o.name = name
    o.data.materials.append(mat(col))
    if smooth: _smooth(o)
    o.parent = parent
    o.location = loc
    o.rotation_euler = Euler([math.radians(a) for a in rot])
    o.scale = scale
    o["pid"] = pid
    return o

def sphere(name, col, r, loc=(0, 0, 0), scale=(1, 1, 1), parent=None, pid=0, seg=16, ring=10, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=ring, radius=r)
    return _place(bpy.context.active_object, name, col, parent, loc, rot, scale, pid)

def cyl(name, col, r, h, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, pid=0, verts=14, r2=None, scale=(1, 1, 1)):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=h)
    return _place(bpy.context.active_object, name, col, parent, loc, rot, scale, pid)

def box(name, col, size, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, pid=0):
    bpy.ops.mesh.primitive_cube_add(size=1)
    return _place(bpy.context.active_object, name, col, parent, loc, rot, tuple(size), pid, smooth=False)

def empty(name, loc=(0, 0, 0), parent=None, quat=False):
    e = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(e)
    e.parent = parent; e.location = loc
    if quat: e.rotation_mode = 'QUATERNION'
    return e

def mesh_obj(name, verts, faces, fmat, cols, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), pid=0, smooth=False):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    for c in cols: me.materials.append(mat(c))
    for p, m in zip(me.polygons, fmat): p.material_index = m
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    o.parent = parent; o.location = loc; o.rotation_euler = Euler([math.radians(a) for a in rot]); o["pid"] = pid
    if smooth: _smooth(o)
    return o

def _area(poly):
    return 0.5 * sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly)))

def prism(name, col, poly, thick, loc=(0, 0, 0), parent=None, pid=0, rot=(0, 0, 0)):
    """flat shape in the local xz-plane, extruded toward -y (the front)."""
    poly = list(poly)
    if _area(poly) < 0: poly.reverse()
    n = len(poly)
    verts = [(x, -thick, z) for x, z in poly] + [(x, 0, z) for x, z in poly]
    faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, n + i, n + j, j))
    return mesh_obj(name, verts, faces, [0] * len(faces), [col], parent, loc, rot, pid)

def circle(cx, cz, r, n=10):
    return [(cx + r * math.cos(2 * math.pi * i / n), cz + r * math.sin(2 * math.pi * i / n)) for i in range(n)]

def stroke(pts, w):
    L, R = [], []
    for i, (x, z) in enumerate(pts):
        a = pts[max(i - 1, 0)]; b = pts[min(i + 1, len(pts) - 1)]
        dx, dz = b[0] - a[0], b[1] - a[1]; ln = math.hypot(dx, dz) or 1
        nx, nz = -dz / ln, dx / ln
        L.append((x + nx * w / 2, z + nz * w / 2)); R.append((x - nx * w / 2, z - nz * w / 2))
    return L + R[::-1]

def rect(cx, cz, w, h, rot=0):
    c, s = math.cos(math.radians(rot)), math.sin(math.radians(rot))
    return [(cx + x * c - z * s, cz + x * s + z * c) for x, z in ((-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2))]

# ---------------- rendering ----------------
def _pass(kind, name, shadows=False):
    sc = bpy.context.scene; sh = sc.display.shading
    if kind == 'flat':
        sh.light, sh.color_type, sh.show_shadows = 'FLAT', 'MATERIAL', False; sc.view_settings.view_transform = 'Standard'
    elif kind == 'shaded':
        sh.light, sh.color_type, sh.show_shadows = 'MATCAP', 'MATERIAL', shadows; sc.view_settings.view_transform = 'Standard'
        sh.studio_light = 'pixlight.png'
    else:
        sh.light, sh.color_type, sh.show_shadows = 'FLAT', 'OBJECT', False; sc.view_settings.view_transform = 'Raw'
    path = f"{TMP}/{name}_{kind}.png"
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    return np.array(Image.open(path).convert("RGBA"))

def _set_id_colors():
    for o in bpy.data.objects:
        if o.type in ('MESH',):
            v = o.get("pid", 0) / 255.0
            o.color = (v, v, v, 1.0)

def _shift(arr, dy, dx, fill=0):
    out = np.full_like(arr, fill)
    H, W = arr.shape[:2]
    ys, yd = (slice(0, H - dy), slice(dy, H)) if dy >= 0 else (slice(-dy, H), slice(0, H + dy))
    xs, xd = (slice(0, W - dx), slice(dx, W)) if dx >= 0 else (slice(-dx, W), slice(0, W + dx))
    out[yd, xd] = arr[ys, xs]
    return out

import colorsys
NBAND = 4

def _toward(h, target, amt):
    d = ((target - h + 0.5) % 1.0) - 0.5            # shortest signed hue distance
    return max(-amt, min(amt, d))

def _ramp(rgb):
    """5-colour hue-shifted ramp for one base colour: shadow2, shadow1, base, light, spec.
    Shadows slide toward violet, lights toward warm yellow (classic pixel-art hue shifting)."""
    r, g, b = [v / 255.0 for v in rgb]
    h, s, v = colorsys.rgb_to_hsv(r, g, b)
    def mk(dh, ms, mv):
        hh = (h + dh) % 1.0
        ss = min(1.0, max(0.0, s * ms)); vv = min(1.0, max(0.0, v * mv))
        return np.array(colorsys.hsv_to_rgb(hh, ss, vv)) * 255.0
    sat = min(1.0, s * 2.5)                          # greys barely shift
    d2 = mk(_toward(h, 0.74, 0.07) * sat, 1.12, 0.62)
    d1 = mk(_toward(h, 0.74, 0.035) * sat, 1.05, 0.83)
    bs = np.array([r, g, b]) * 255.0
    lt = mk(_toward(h, 0.14, 0.025) * sat, 0.86, 1.09)
    sp = lt * 0.45 + np.array([255, 250, 240]) * 0.55
    return np.stack([d2, d1, bs, lt, sp]).astype(np.float32)

def _sh(a, dy, dx, fill):
    return _shift(a, dy, dx, fill)

def stylize(flat, shaded, ids, thr, inner=True):
    H, W = flat.shape[:2]
    a = flat[..., 3] > 127
    fl = flat[..., :3].astype(np.int32); sh = shaded[..., :3].astype(np.float32)
    lum = lambda c: c @ np.array([0.299, 0.587, 0.114], np.float32)
    ratio = lum(sh) / np.maximum(lum(fl.astype(np.float32)), 10.0)
    t1, t2, t3 = thr
    band = (ratio >= t1).astype(np.int8) + (ratio >= t2).astype(np.int8)
    band = np.where(a, band, 0).astype(np.int8)
    key = (fl[..., 0] << 16) | (fl[..., 1] << 8) | fl[..., 2]
    # ---- clean-up: no orphan pixels inside a colour region (pixel-perfect shading)
    for _ in range(2):
        cnt = np.zeros((3, H, W), np.int8)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nb = _sh(band, dy, dx, -1); nk = _sh(key, dy, dx, -1)
            same = (nk == key) & a
            for k in range(3): cnt[k] += (same & (nb == k))
        own = np.take_along_axis(cnt, band[None].astype(np.int64).clip(0, 2), 0)[0]
        best = cnt.argmax(0).astype(np.int8); bc = cnt.max(0)
        flip = a & (own == 0) & (bc >= 2)
        band = np.where(flip, best, band)
    # ---- spec pop: only a couple of pixels, only where the light really hits and the colour is glossy-ish
    spec = a & (ratio >= t3) & (band == 2)
    # ---- colour from ramps
    out = np.zeros((H, W, 4), np.float32)
    uk = np.unique(key[a])
    lut = {}
    for k in uk: lut[int(k)] = _ramp(((int(k) >> 16) & 255, (int(k) >> 8) & 255, int(k) & 255))
    # tones: 0 shadow(d1)  1 base  2 light  3 spec ; the deepest ramp step is kept for the bottom form-shadow + outlines
    low = ratio < (t1 - 0.55 * (t2 - t1))
    dn = _sh(a, -1, 0, False)                      # pixel below is empty -> bottom edge
    deep = a & (band == 0) & (low | ~dn)
    lightpx = a & (band == 2) & (ratio >= (t2 + (t3 - t2) * 0.40))
    idx = np.where(band == 0, 0, np.where(band == 1, 1, np.where(lightpx, 3, 2)))
    idx = np.where(deep & (band == 0) & ~low, 0, idx)
    idx = np.where(spec, 4, idx)
    for k, ramp in lut.items():
        m = a & (key == k)
        out[m, :3] = ramp[idx[m]]
    out[a, 3] = 255
    # ---- rim light on the upper-left edge (1 px)
    up = _sh(a, 1, 0, False); lf = _sh(a, 0, 1, False)
    rim = a & ~(up & lf) & (idx >= 2)
    for k, ramp in lut.items():
        m = rim & (key == k)
        out[m, :3] = np.minimum(ramp[3] * 1.04 + 6, 255)
    # ---- inner outlines where object ids change: dark tint of the shaded side
    if inner:
        idp = ids[..., 0].astype(np.int16)
        im = np.zeros((H, W), bool)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nid = _sh(idp, dy, dx, -1); na = _sh(a, dy, dx, False)
            im |= a & na & (nid > idp)
        for k, ramp in lut.items():
            m = im & (key == k)
            out[m, :3] = ramp[0] * 0.55 + NAVY * 0.45
    # ---- selective outer outline: dark tint of the colour it wraps, lighter on the lit (top/left) side
    m = a; d = m.copy()
    d[1:] |= m[:-1]; d[:-1] |= m[1:]; d[:, 1:] |= m[:, :-1]; d[:, :-1] |= m[:, 1:]
    ring = d & ~m
    nearkey = np.full((H, W), -1, np.int64); lit = np.zeros((H, W), bool)
    for dy, dx, isl in ((1, 0, False), (-1, 0, True), (0, 1, False), (0, -1, True)):
        nk = _sh(key, dy, dx, -1); na = _sh(a, dy, dx, False)
        take = ring & na & (nearkey < 0)
        nearkey[take] = nk[take]; lit |= take & isl
    for k, ramp in lut.items():
        mm = ring & (nearkey == k)
        base = ramp[0] * 0.16 + NAVY * 0.84
        out[mm, :3] = base
        ml = mm & lit
        out[ml, :3] = ramp[0] * 0.34 + NAVY * 0.66
    out[ring, 3] = 255
    q = np.round(out[..., :3] / 255 * 63) / 63 * 255
    out[..., :3] = q
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGBA")

def calibrate():
    global THR
    reset(64, 64)
    sphere("cal", (200, 200, 200), 1.0, (0, 0, 0), seg=32, ring=16)
    camera((0, 0, 0), 64, 64, pxu=24)
    f = _pass('flat', 'cal'); s = _pass('shaded', 'cal')
    a = f[..., 3] > 127
    lum = lambda c: c[..., :3].astype(np.float32) @ np.array([0.299, 0.587, 0.114], np.float32)
    r = (lum(s) / np.maximum(lum(f), 10))[a]
    lo, hi = np.percentile(r, 4), np.percentile(r, 96)
    THR = (lo + 0.40 * (hi - lo), lo + 0.72 * (hi - lo), lo + 0.965 * (hi - lo))
    print("thresholds", THR, "range", lo, hi)
    return THR

def render_styled(name, shadows=False, inner=True, ret_ids=False):
    flat = _pass('flat', name)
    shaded = _pass('shaded', name, shadows)
    _set_id_colors()
    ids = _pass('id', name)
    img = stylize(flat, shaded, ids, THR, inner)
    return (img, ids[..., 0]) if ret_ids else img
