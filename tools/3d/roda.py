"""
MISMECDF - "Roda de Terapia Comunitaria" 3D hero illustration.

Builds 10 faceless clay-style figurines holding hands in a circle and renders
a transparent-background PNG (shadow-catcher ground keeps soft shadows in alpha).

Usage (headless):
  blender.exe -b --factory-startup --python tools/3d/roda.py -- OUT.png [elev_deg] [res] [samples]
Defaults: elev 35 deg, 1600 px, 192 samples.
"""
import bpy, bmesh, math, sys, random
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = argv[0] if argv else "roda.png"
ELEV = float(argv[1]) if len(argv) > 1 else 35.0
RES = int(argv[2]) if len(argv) > 2 else 1600
SAMPLES = int(argv[3]) if len(argv) > 3 else 192

N = 10                 # figures
R = 1.8                # ring radius
PALETTE = ["#E2531B", "#D63A6B", "#3B6FD1", "#F2B43A", "#2E9E73", "#7C55B8"]
random.seed(7)

def srgb_to_lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def hex_lin(h):
    h = h.lstrip("#")
    return tuple(srgb_to_lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1.0,)

# ---------------------------------------------------------------- scene reset
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def make_mat(name, hexcol):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = hex_lin(hexcol)
    b.inputs["Roughness"].default_value = 0.6
    for k, v in (("Subsurface Weight", 0.12), ("Specular IOR Level", 0.25)):
        if k in b.inputs:
            b.inputs[k].default_value = v
    if "Subsurface Radius" in b.inputs:
        b.inputs["Subsurface Radius"].default_value = (0.2, 0.1, 0.08)
    if "Subsurface Scale" in b.inputs:
        b.inputs["Subsurface Scale"].default_value = 0.08
    return m

def lathe(name, profile, seg=48):
    """Revolve a (radius, z) profile (bottom->top, first/last r=0) into a smooth mesh."""
    bm = bmesh.new()
    rings = []
    for r, z in profile:
        if r == 0:
            rings.append([bm.verts.new((0, 0, z))])
        else:
            rings.append([bm.verts.new((r * math.cos(2 * math.pi * i / seg),
                                        r * math.sin(2 * math.pi * i / seg), z)) for i in range(seg)])
    for a, b in zip(rings[:-1], rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            if len(a) == 1:
                bm.faces.new((a[0], b[j], b[i]))
            elif len(b) == 1:
                bm.faces.new((a[i], a[j], b[0]))
            else:
                bm.faces.new((a[i], a[j], b[j], b[i]))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    for p in me.polygons:
        p.use_smooth = True
    return ob

def body_profile():
    """Peg-doll body: wider at the bottom, rounded top & bottom edge. Height ~0.95."""
    pts = [(0, 0.0)]
    # rounded bottom edge
    for a in range(0, 91, 15):
        t = math.radians(a)
        pts.append((0.15 + 0.12 * math.sin(t), 0.12 - 0.12 * math.cos(t)))
    # tapered flank
    pts.append((0.27, 0.35))
    pts.append((0.25, 0.60))
    pts.append((0.22, 0.78))
    # rounded shoulders
    for a in range(15, 91, 15):
        t = math.radians(a)
        pts.append((0.22 * math.cos(t) * 0.98, 0.78 + 0.13 * math.sin(t)))
    pts[-1] = (0, pts[-1][1])
    return pts

def add_sphere(name, loc, rad):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=rad, segments=40, ring_count=24, location=loc)
    o = bpy.context.object
    o.name = name
    bpy.ops.object.shade_smooth()
    return o

def add_tube(name, pts, rad):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = rad
    cu.bevel_resolution = 8
    cu.resolution_u = 16
    sp = cu.splines.new("BEZIER")
    sp.bezier_points.add(len(pts) - 1)
    for bp, p in zip(sp.bezier_points, pts):
        bp.co = p
        bp.handle_left_type = bp.handle_right_type = "AUTO"
    ob = bpy.data.objects.new(name, cu)
    scene.collection.objects.link(ob)
    return ob

# ------------------------------------------------------------------- figures
centers, scales = [], []
for i in range(N):
    ang = 2 * math.pi * i / N
    centers.append(Vector((R * math.cos(ang), R * math.sin(ang), 0)))
    scales.append(1.0 + random.uniform(-0.06, 0.06))

mats = [make_mat(f"clay{i}", c) for i, c in enumerate(PALETTE)]
ARM_R = 0.064
HAND_Z = 0.52   # height where hands meet (unscaled)

for i in range(N):
    s = scales[i]
    mat = mats[i % len(PALETTE)]
    ang = 2 * math.pi * i / N
    c = centers[i]
    inward = Vector((-math.cos(ang), -math.sin(ang), 0))
    tang = Vector((-math.sin(ang), math.cos(ang), 0))  # towards next figure (ccw)

    parts = []
    body = lathe(f"body{i}", body_profile())
    parts.append(body)
    head = add_sphere(f"head{i}", (0, 0, 1.14), 0.175)
    parts.append(head)

    # Arms: shoulder -> elbow -> hand-meeting point shared with neighbour
    for side in (1, -1):
        nb = centers[(i + side) % N]
        mid = (c + nb) / 2
        mid.z = 0
        shoulder = c + tang * side * 0.19 + Vector((0, 0, 0.68 * s))
        hand = mid.copy(); hand.z = HAND_Z * s
        # neighbours differ in height a bit: meet at the average
        hand.z = HAND_Z * (s + scales[(i + side) % N]) / 2
        elbow = shoulder.lerp(hand, 0.5) + Vector((0, 0, -0.07)) + (c.normalized() * 0.03)
        arm = add_tube(f"arm{i}_{side}", [shoulder, elbow, hand], ARM_R)
        parts.append(arm)
        parts.append(add_sphere(f"hand{i}_{side}", hand, ARM_R * 1.25))

    # scale body/head only (arms are placed in world coords with s already used)
    for p in (body, head):
        p.scale = (s, s, s)
    head.location = (0, 0, 1.14 * s)
    # orient body to face centre (lathe is rotationally symmetric; rotation only for realism)
    body.location = c
    head.location = c + Vector((0, 0, 1.14 * s))
    for p in parts:
        p.data.materials.append(mat)
        if p.type == "MESH":
            sub = p.modifiers.new("sub", "SUBSURF")
            sub.levels = 1; sub.render_levels = 2

# ---------------------------------------------------------------- ground/shadow
bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0))
ground = bpy.context.object
ground.name = "ShadowGround"
ground.is_shadow_catcher = True

# --------------------------------------------------------------------- lights
def add_area(name, loc, target, size, energy, color):
    ld = bpy.data.lights.new(name, "AREA")
    ld.shape = "DISK"; ld.size = size; ld.energy = energy; ld.color = color
    lo = bpy.data.objects.new(name, ld)
    scene.collection.objects.link(lo)
    lo.location = loc
    lo.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return lo

add_area("Key", (3.5, -4.0, 6.5), (0, 0, 0.5), 5.0, 650, (1.0, 0.93, 0.84))
add_area("Fill", (-5.0, 3.0, 3.5), (0, 0, 0.5), 6.0, 180, (0.88, 0.93, 1.0))

world = bpy.data.worlds.new("W")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs["Color"].default_value = (0.9, 0.92, 0.95, 1)
bg.inputs["Strength"].default_value = 0.55

# --------------------------------------------------------------------- camera
cam_d = bpy.data.cameras.new("Cam")
cam_d.lens = 60
cam_d.sensor_width = 36
cam = bpy.data.objects.new("Cam", cam_d)
scene.collection.objects.link(cam)
scene.camera = cam
target = Vector((0, 0, 0.45))
# distance tuned so the ring fills ~92% of the frame (circle spans ~2*(R+0.3) wide)
elev = math.radians(ELEV)
dist = 7.9
cam.location = target + Vector((0, -math.cos(elev), math.sin(elev))) * dist
cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()

# --------------------------------------------------------------------- render
scene.render.engine = "CYCLES"
cy = scene.cycles
cy.samples = SAMPLES
cy.use_denoising = True
cy.denoiser = "OPENIMAGEDENOISE"
cy.max_bounces = 8
device_used = "CPU"
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for dt in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = dt
            prefs.get_devices()
            gpus = [d for d in prefs.devices if d.type == dt]
            if gpus:
                for d in prefs.devices:
                    d.use = d.type == dt
                cy.device = "GPU"
                device_used = f"GPU {dt}: {gpus[0].name}"
                break
        except Exception as e:
            print("device try failed", dt, e)
except Exception as e:
    print("GPU setup failed:", e)
print("DEVICE:", device_used, "| Blender", bpy.app.version_string)

scene.render.resolution_x = scene.render.resolution_y = RES
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.image_settings.color_depth = "8"
scene.view_settings.view_transform = "Standard"
scene.render.filepath = OUT
bpy.ops.render.render(write_still=True)

# ---------------------------------------------------------------- post: fade shadow
# The shadow catcher is infinite, so its soft shadow would spread across the whole
# frame. Fade only the semi-transparent (shadow) pixels with an elliptical falloff;
# fully opaque figure pixels are untouched.
import numpy as np
img = bpy.data.images.load(OUT)
img.alpha_mode = "CHANNEL_PACKED"
w, h = img.size
px = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)
yy, xx = np.mgrid[0:h, 0:w]
cx, cy_ = 0.5 * w, (0.5 - 0.02 * math.sin(elev) * 0 + (0.05 if ELEV < 50 else 0)) * h
d = np.sqrt(((xx - cx) / (0.50 * w)) ** 2 + ((yy - (h - cy_)) / (0.44 * w)) ** 2)
t = np.clip((1.0 - d) / 0.35, 0, 1)
mask = t * t * (3 - 2 * t)
a = px[..., 3]
px[..., 3] = np.where(a > 0.985, a, a * mask)
img.pixels[:] = px.ravel()
img.file_format = "PNG"
img.filepath_raw = OUT
img.save()
print("DONE", OUT)
