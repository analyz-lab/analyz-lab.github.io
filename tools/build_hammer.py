"""Builds the claw hammer of the scroll intro and exports assets/hammer.glb.

Run with the `bpy` module (pip install bpy) or inside Blender:
    python3 tools/build_hammer.py assets/hammer.glb [preview.png]
Units: the handle runs along -Z, the head axis along X (face at +X), claw toward -X.
"""
import sys, math
import bpy
import bmesh
from mathutils import Vector, Matrix

OUT = sys.argv[1]
PREVIEW = sys.argv[2] if len(sys.argv) > 2 else None

bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, color, metallic, roughness):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Roughness'].default_value = roughness
    return m


STEEL = material('ForgedSteel', (0.42, 0.43, 0.44), 1.0, 0.46)
FACE = material('PolishedFace', (0.62, 0.62, 0.64), 1.0, 0.22)
CHROME = material('Chrome', (0.93, 0.94, 0.96), 1.0, 0.07)
RUBBER = material('Rubber', (0.03, 0.03, 0.034), 0.0, 0.62)


def finish(obj, mat, smooth_angle=None, name=None):
    if name: obj.name = name
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    if smooth_angle is None:
        bpy.ops.object.shade_smooth()
    else:
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(smooth_angle))
    obj.select_set(False)
    return obj


def apply_modifier(obj, mod):
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)


def bevel(obj, width, segments=3, angle=35):
    m = obj.modifiers.new('Bevel', 'BEVEL')
    m.width = width; m.segments = segments; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(angle)
    apply_modifier(obj, m)


def catmull(points, per=14):
    out = []
    p = [points[0]] + points + [points[-1]]
    for i in range(1, len(p) - 2):
        p0, p1, p2, p3 = p[i - 1], p[i], p[i + 1], p[i + 2]
        for k in range(per):
            t = k / per
            out.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t ** 3) for j in range(2)))
    out.append(points[-1])
    return out


# ---------------------------------------------------------------- forged head body (side profile in XZ, extruded along Y)
outer = catmull([(0.16, 0.165), (0.06, 0.19), (-0.10, 0.20), (-0.25, 0.175), (-0.38, 0.105), (-0.47, -0.01), (-0.51, -0.13), (-0.505, -0.215)])
inner = catmull([(-0.455, -0.215), (-0.43, -0.12), (-0.37, -0.045), (-0.29, -0.015), (-0.21, -0.05), (-0.15, -0.13), (-0.11, -0.19)])
under = catmull([(-0.11, -0.19), (-0.02, -0.215), (0.08, -0.215), (0.16, -0.185)])
profile = outer + [(-0.48, -0.225)] + inner + under[1:]

def half_thickness(x):  # the claw narrows toward its tips
    t = min(1.0, max(0.0, (-x - 0.12) / 0.4))
    return 0.155 * (1 - 0.55 * t * t)

bm = bmesh.new()
front, back = [], []
for x, z in profile:
    h = half_thickness(x)
    front.append(bm.verts.new((x, -h, z)))
    back.append(bm.verts.new((x, h, z)))
n = len(profile)
for i in range(n):
    j = (i + 1) % n
    bm.faces.new((front[i], front[j], back[j], back[i]))
bm.faces.new(front[::-1]); bm.faces.new(back)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
mesh = bpy.data.meshes.new('HeadMesh'); bm.to_mesh(mesh); bm.free()
head = bpy.data.objects.new('Head', mesh); bpy.context.scene.collection.objects.link(head)
sub = head.modifiers.new('Sub', 'SUBSURF'); sub.levels = 1; sub.render_levels = 1; sub.subdivision_type = 'SIMPLE'
apply_modifier(head, sub)
bevel(head, 0.04, 6, 30)

# V slot between the two claw prongs: a wedge cut through the claw along its length.
slot = bpy.data.objects.new('Slot', bpy.data.meshes.new('SlotMesh')); bpy.context.scene.collection.objects.link(slot)
sb = bmesh.new()
pts = [(-0.60, -0.022, -0.5), (-0.60, 0.022, -0.5), (-0.27, 0.0035, -0.5), (-0.27, -0.0035, -0.5)]
bot = [sb.verts.new(p) for p in pts]
top = [sb.verts.new((p[0], p[1], 0.5)) for p in pts]
for i in range(4):
    j = (i + 1) % 4
    sb.faces.new((bot[i], bot[j], top[j], top[i]))
sb.faces.new(bot[::-1]); sb.faces.new(top)
bmesh.ops.recalc_face_normals(sb, faces=sb.faces[:])
sb.to_mesh(slot.data); sb.free()
cut = head.modifiers.new('Cut', 'BOOLEAN'); cut.object = slot; cut.operation = 'DIFFERENCE'; cut.solver = 'EXACT'
apply_modifier(head, cut)
bpy.data.objects.remove(slot)
finish(head, STEEL, 35)

# Stamped maker's mark on the flat side of the head (raised letters).
bpy.ops.object.text_add(location=(-0.04, -0.158, 0.03), rotation=(math.radians(90), 0, 0))
stamp = bpy.context.active_object
stamp.data.body = 'PRO'; stamp.data.size = 0.055; stamp.data.extrude = 0.004; stamp.data.align_x = 'CENTER'; stamp.data.align_y = 'CENTER'
bpy.ops.object.convert(target='MESH')
stamp = bpy.context.active_object
finish(stamp, STEEL, 30, 'Stamp')

# ---------------------------------------------------------------- faceted neck and round striking face (axis along X)
bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.185, radius2=0.158, depth=0.16, location=(0.23, 0, 0), rotation=(0, math.radians(90), math.radians(22.5)))
neck = bpy.context.active_object; bevel(neck, 0.012, 2, 30); finish(neck, STEEL, 30, 'Neck')

bm = bmesh.new()
prof = [(0.0001, 0.30), (0.115, 0.30), (0.135, 0.306), (0.152, 0.33), (0.155, 0.36), (0.152, 0.40), (0.143, 0.425), (0.12, 0.438), (0.07, 0.4435), (0.0001, 0.445)]
verts = [bm.verts.new((r, 0, x)) for r, x in prof]
for a, b in zip(verts, verts[1:]): bm.edges.new((a, b))
bmesh.ops.spin(bm, geom=bm.verts[:] + bm.edges[:], angle=math.tau, steps=96, axis=(0, 0, 1), cent=(0, 0, 0), use_duplicate=False)
bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.0002)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
m = bpy.data.meshes.new('FaceMesh'); bm.to_mesh(m); bm.free()
face = bpy.data.objects.new('Face', m); bpy.context.scene.collection.objects.link(face)
face.rotation_euler = (0, math.radians(90), 0)  # local +Z -> world +X
bpy.context.view_layer.objects.active = face; face.select_set(True); bpy.ops.object.transform_apply(rotation=True); face.select_set(False)
finish(face, STEEL, None, 'Face')
# the flat end of the face is polished
face.data.materials.append(FACE)
for poly in face.data.polygons:
    if poly.center.x > 0.436 and abs(poly.normal.x) > 0.6: poly.material_index = 1

# ---------------------------------------------------------------- chrome tube, ribbed collar, boss
bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=0.056, depth=0.78, location=(0, 0, -0.57))
tube = bpy.context.active_object; finish(tube, CHROME, 30, 'Tube')
bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=0.088, depth=0.1, location=(0, 0, -0.2))
boss = bpy.context.active_object; bevel(boss, 0.01, 2, 30); finish(boss, STEEL, 30, 'Boss')
bm = bmesh.new()
for z in (-0.275, -0.305, -0.335):  # three machined ribs just below the head
    bmesh.ops.create_cone(bm, cap_ends=True, segments=64, radius1=0.079, radius2=0.079, depth=0.022, matrix=Matrix.Translation((0, 0, z)))
m = bpy.data.meshes.new('CollarMesh'); bm.to_mesh(m); bm.free()
collar = bpy.data.objects.new('Collar', m); bpy.context.scene.collection.objects.link(collar)
bevel(collar, 0.006, 2, 30); finish(collar, CHROME, 30)

# ---------------------------------------------------------------- rubber grip with perforations and an oblong recess
Z0, Z1 = -0.80, -1.44
def radius(z):
    t = (z - Z0) / (Z1 - Z0)
    base = 0.07 + 0.026 * math.sin(min(1, t * 1.15) * math.pi / 2) - 0.004 * t ** 4
    ridge = 0.006 * math.exp(-((t - 0.9) / 0.018) ** 2)  # small ridge near the end
    top = 0.012 * math.exp(-(t / 0.03) ** 2)  # rolled top edge
    return base + ridge + top
N = 260
prof = [(0.054, Z0 - 0.004)] + [(radius(Z0 + (Z1 - Z0) * i / N), Z0 + (Z1 - Z0) * i / N) for i in range(N + 1)]
rend = radius(Z1)
for k in range(1, 11):
    a = k / 10 * math.pi / 2
    prof.append((rend * math.cos(a), Z1 - 0.024 * math.sin(a)))
bm = bmesh.new()
verts = [bm.verts.new((r, 0, z)) for r, z in prof]
for a, b in zip(verts, verts[1:]): bm.edges.new((a, b))
bmesh.ops.spin(bm, geom=bm.verts[:] + bm.edges[:], angle=math.tau, steps=176, axis=(0, 0, 1), cent=(0, 0, 0), use_duplicate=False)
bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.0002)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
# perforations: a staggered grid of round dimples, larger in the middle of the grip; the oblong recess sits near the top
dimples = []
rows = 14
for r in range(rows):
    z = Z0 - 0.07 - r * 0.043
    size = 0.0125 + 0.0065 * math.sin((r + 0.5) / rows * math.pi)
    cols = 13
    for c in range(cols):
        th = (c + (r % 2) * 0.5) / cols * math.tau
        if r < 3 and abs(((th - math.pi * 1.5 + math.pi) % math.tau) - math.pi) < 0.75: continue  # keep clear for the recess
        dimples.append((th, z, size, size, 0.011))
dimples.append((math.pi * 1.5, Z0 - 0.17, 0.07, 0.022, 0.006))  # oblong recess (long in Z)
for v in bm.verts:
    r = math.hypot(v.co.x, v.co.y)
    if r < 0.01: continue
    th = math.atan2(v.co.y, v.co.x) % math.tau
    depth = 0.0
    for tc, zc, rz, rt, dd in dimples:
        dth = abs((th - tc + math.pi) % math.tau - math.pi) * r
        dz = (v.co.z - zc)
        if rt == rz:
            q = (dth * dth + dz * dz) / (rz * rz)
        else:
            q = (dth * dth) / (rt * rt) + (dz * dz) / (rz * rz)
        if q < 1.0:
            depth = max(depth, dd * (1 - q) ** 0.7)
    if depth:
        k = (r - depth) / r
        v.co.x *= k; v.co.y *= k
for v in bm.verts: v.co.y *= 0.9  # slightly oval cross-section
m = bpy.data.meshes.new('GripMesh'); bm.to_mesh(m); bm.free()
grip = bpy.data.objects.new('Grip', m); bpy.context.scene.collection.objects.link(grip)
finish(grip, RUBBER, None)

# ---------------------------------------------------------------- export
for o in bpy.data.objects:
    o.select_set(False)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_apply=True, export_image_format='NONE', export_yup=True,
                          export_cameras=False, export_lights=False, use_selection=False)

if PREVIEW:
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 32; sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = 1400, 900
    w = bpy.data.worlds.new('W'); w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.57, 0.6, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.8
    sc.world = w
    for loc, e in [((-2.5, -3, 3), 500), ((3, -2, 1), 250), ((0, 3, 2), 200)]:
        bpy.ops.object.light_add(type='AREA', location=loc); L = bpy.context.active_object; L.data.energy = e; L.data.size = 2.5
        L.rotation_euler = (Vector((0, 0, -0.5)) - L.location).to_track_quat('-Z', 'Y').to_euler()
    bpy.ops.object.camera_add(location=(-2.6, -3.3, 0.9)); cam = bpy.context.active_object
    cam.rotation_euler = (Vector((-0.02, 0, -0.55)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    cam.data.lens = 50; sc.camera = cam
    sc.render.filepath = PREVIEW; bpy.ops.render.render(write_still=True)
