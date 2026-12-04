"""Reusable, deterministic geometry + material helpers for HUMANITY 2046 architecture.

Conventions (Contract v1/v2):
  * Blender source is Z-up, metres. glTF export converts (x, y, z) -> runtime (x, z, -y).
  * Every builder writes UVs in world metres divided by the material's tile size, so texel
    density is consistent across meshes and no Mapping node is needed at export time.
  * Faces are wound so normals point toward the viewer side; materials are single-sided.
"""
import math
import os

import bpy
from mathutils import Vector

TAU = math.tau


# ----------------------------------------------------------------------------- scene

def reset_scene():
    """Start from an empty factory file. Never deletes objects from a user-opened scene."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    return scene


def collection(name, parent=None):
    c = bpy.data.collections.new(name)
    (parent or bpy.context.scene.collection).children.link(c)
    return c


def anchor(name, loc, coll, yaw=None, size=0.4):
    o = bpy.data.objects.new(name, None)
    o.empty_display_type = "PLAIN_AXES"
    o.empty_display_size = size
    o.location = loc
    if yaw is not None:
        o.rotation_euler = (0.0, 0.0, yaw)
    coll.objects.link(o)
    return o


# ----------------------------------------------------------------------------- materials

def srgb_to_linear(v):
    return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4


def rgba(hex_value):
    h = hex_value.lstrip("#")
    return tuple(srgb_to_linear(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1.0,)


def _image(path, non_color):
    img = bpy.data.images.load(path, check_existing=True)
    img.colorspace_settings.name = "Non-Color" if non_color else "sRGB"
    return img


def pbr(name, color, roughness=0.5, metallic=0.0, tex_color=None, tex_normal=None,
        normal_strength=1.0, emission=None, emission_strength=0.0, tile=1.0):
    """Principled material that the glTF exporter maps 1:1 onto metallic-roughness PBR."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.use_backface_culling = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    p = nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = rgba(color)
    p.inputs["Roughness"].default_value = roughness
    p.inputs["Metallic"].default_value = metallic
    if tex_color:
        t = nodes.new("ShaderNodeTexImage")
        t.image = _image(tex_color, False)
        t.location = (-500, 250)
        if color.upper() != "#FFFFFF":
            # texture x colour factor; the glTF exporter writes this as baseColorFactor
            mix = nodes.new("ShaderNodeMix")
            mix.data_type = "RGBA"
            mix.blend_type = "MULTIPLY"
            mix.inputs["Factor"].default_value = 1.0
            mix.inputs[7].default_value = rgba(color)
            links.new(t.outputs["Color"], mix.inputs[6])
            links.new(mix.outputs[2], p.inputs["Base Color"])
        else:
            links.new(t.outputs["Color"], p.inputs["Base Color"])
    if tex_normal:
        t = nodes.new("ShaderNodeTexImage")
        t.image = _image(tex_normal, True)
        t.location = (-700, -250)
        nm = nodes.new("ShaderNodeNormalMap")
        nm.inputs["Strength"].default_value = normal_strength
        nm.location = (-300, -250)
        links.new(t.outputs["Color"], nm.inputs["Color"])
        links.new(nm.outputs["Normal"], p.inputs["Normal"])
    if emission:
        p.inputs["Emission Color"].default_value = rgba(emission)
        p.inputs["Emission Strength"].default_value = emission_strength
    m.diffuse_color = rgba(color)
    m["tile_m"] = tile  # metres per texture repeat; read by builders via tile_of()
    return m


def tile_of(mat):
    return float(mat.get("tile_m", 1.0)) if mat else 1.0


# ----------------------------------------------------------------------------- mesh builder

class MeshBuilder:
    """Accumulates vertices, faces, per-loop UVs and per-face material slots."""

    def __init__(self):
        self.verts, self.faces, self.uvs, self.mats = [], [], [], []
        self.materials = []

    def slot(self, mat):
        if mat not in self.materials:
            self.materials.append(mat)
        return self.materials.index(mat)

    def v(self, co):
        self.verts.append(tuple(co))
        return len(self.verts) - 1

    def face(self, idx, uv, mat):
        self.faces.append(tuple(idx))
        self.uvs.append([tuple(u) for u in uv])
        self.mats.append(self.slot(mat))

    def planar_face(self, idx, mat, axis="z"):
        t = tile_of(mat)
        uv = []
        for i in idx:
            x, y, z = self.verts[i]
            uv.append({"z": (x / t, y / t), "x": (y / t, z / t), "y": (x / t, z / t)}[axis])
        self.face(idx, uv, mat)

    def build(self, name, coll, smooth_angle=35.0):
        mesh = bpy.data.meshes.new(name + "_Mesh")
        mesh.from_pydata(self.verts, [], self.faces)
        layer = mesh.uv_layers.new(name="UVMap")
        flat = [c for face in self.uvs for uv in face for c in uv]
        layer.data.foreach_set("uv", flat)
        for m in self.materials:
            mesh.materials.append(m)
        mesh.polygons.foreach_set("material_index", self.mats)
        mesh.validate(clean_customdata=False)
        mesh.update()
        if smooth_angle is None:
            mesh.shade_flat()
        else:
            mesh.shade_smooth()
            mesh.set_sharp_from_angle(angle=math.radians(smooth_angle))
        obj = bpy.data.objects.new(name, mesh)
        coll.objects.link(obj)
        return obj


# ----------------------------------------------------------------------------- primitives

def revolve(name, profile, mat, coll, segments=96, t0=0.0, t1=TAU, center=(0.0, 0.0),
            uv="revolve", closed=False, caps=False, smooth_angle=35.0, mats=None):
    """Revolve a profile [(r, z), ...] around a vertical axis.

    Winding rule (verified by cross product): walking along the profile in the (r, z)
    plane (r to the right, z up), the visible side is on the RIGHT.  Closed solid outlines
    are therefore COUNTER-CLOCKWISE; a floor top is drawn with r decreasing.  uv: 'revolve' (arc-length x circumference) or
    'planar' (top-down xy). mats: optional per-profile-edge material list.
    """
    b = MeshBuilder()
    full = abs((t1 - t0) - TAU) < 1e-6
    cols = segments if full else segments + 1
    n = len(profile)
    rings = []
    for j in range(cols):
        th = t0 + (t1 - t0) * j / segments
        c, s = math.cos(th), math.sin(th)
        rings.append([b.v((center[0] + r * c, center[1] + r * s, z)) for r, z in profile])
    lengths = [0.0]
    for k in range(1, n + (1 if closed else 0)):
        a, bb = profile[(k - 1) % n], profile[k % n]
        lengths.append(lengths[-1] + math.dist(a, bb))
    edges = n if closed else n - 1
    for j in range(segments):
        ja, jb = j, (j + 1) % cols if full else j + 1
        tha = t0 + (t1 - t0) * j / segments
        thb = t0 + (t1 - t0) * (j + 1) / segments
        for k in range(edges):
            k2 = (k + 1) % n
            m = mats[k] if mats else mat
            t = tile_of(m)
            idx = [rings[ja][k], rings[jb][k], rings[jb][k2], rings[ja][k2]]
            if uv == "planar":
                b.planar_face(idx, m)
            else:
                r1, r2 = profile[k][0], profile[k2][0]
                v1, v2 = lengths[k] / t, lengths[k + 1] / t
                b.face(idx, [(tha * r1 / t, v1), (thb * r1 / t, v1),
                             (thb * r2 / t, v2), (tha * r2 / t, v2)], m)
    if caps and not full and closed:
        for ring, flip in ((rings[0], False), (rings[-1], True)):  # CCW polygon faces -theta
            idx = list(reversed(ring)) if flip else list(ring)
            m = mat
            t = tile_of(m)
            b.face(idx, [(profile[i % n][0] / t, profile[i % n][1] / t) for i in
                         (reversed(range(n)) if flip else range(n))], m)
    return b.build(name, coll, smooth_angle)


def bezier(p0, p1, p2, p3, steps):
    out = []
    for i in range(steps + 1):
        t = i / steps
        a = (1 - t) ** 3
        bb = 3 * (1 - t) ** 2 * t
        c = 3 * (1 - t) * t * t
        d = t ** 3
        out.append(p0 * a + p1 * bb + p2 * c + p3 * d)
    return out


def tube(name, points, radius_fn, mat, coll, sides=10, caps=True, lobes=None, smooth_angle=60.0,
         builder=None):
    """Sweep a circular (optionally lobed) section along a polyline using parallel transport.

    radius_fn(s, angle) -> radius, with s in [0, 1] along the path. Returns object, or adds
    into `builder` (MeshBuilder) when given and returns None.
    """
    pts = [Vector(p) for p in points]
    own = builder is None
    b = builder or MeshBuilder()
    t = tile_of(mat)
    tangents = []
    for i in range(len(pts)):
        a = pts[max(i - 1, 0)]
        c = pts[min(i + 1, len(pts) - 1)]
        tangents.append((c - a).normalized())
    ref = Vector((0, 0, 1)) if abs(tangents[0].z) < 0.9 else Vector((1, 0, 0))
    normal = tangents[0].cross(ref).normalized()
    frames = []
    for i, tan in enumerate(tangents):
        if i:
            prev = tangents[i - 1]
            axis = prev.cross(tan)
            if axis.length > 1e-8:
                ang = prev.angle(tan)
                from mathutils import Matrix
                normal = (Matrix.Rotation(ang, 3, axis.normalized()) @ normal).normalized()
        frames.append((normal.copy(), tan.cross(normal).normalized()))
    seg = [0.0]
    for i in range(1, len(pts)):
        seg.append(seg[-1] + (pts[i] - pts[i - 1]).length)
    total = seg[-1] or 1.0
    rings = []
    radii_mean = []
    for i, p in enumerate(pts):
        nrm, bin_ = frames[i]
        s = seg[i] / total
        ring = []
        rs = []
        for k in range(sides):
            ang = TAU * k / sides
            r = radius_fn(s, ang)
            rs.append(r)
            ring.append(b.v(p + (nrm * math.cos(ang) + bin_ * math.sin(ang)) * r))
        rings.append(ring)
        radii_mean.append(sum(rs) / sides)
    for i in range(len(pts) - 1):
        circ = TAU * (radii_mean[i] + radii_mean[i + 1]) / 2
        for k in range(sides):
            k2 = (k + 1) % sides
            u1, u2 = circ * k / sides / t, circ * (k + 1) / sides / t
            v1, v2 = seg[i] / t, seg[i + 1] / t
            # Order (k -> k2 -> next ring) gives outward normals: (T x n) x T = n.
            # UV: u around the section, v along the path (wood grain runs with the member).
            b.face([rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]],
                   [(u1, v1), (u2, v1), (u2, v2), (u1, v2)], mat)
    if caps:
        for ring, flip in ((rings[0], True), (rings[-1], False)):
            idx = list(reversed(ring)) if flip else list(ring)
            b.face(idx, [(math.cos(TAU * k / sides) * 0.1, math.sin(TAU * k / sides) * 0.1)
                         for k in range(len(idx))], mat)
    if own:
        return b.build(name, coll, smooth_angle)
    return None


def box(b, center, size, mat, yaw=0.0):
    """Add an axis-aligned (then yawed) box to a MeshBuilder with planar UVs per face."""
    cx, cy, cz = center
    sx, sy, sz = (s / 2 for s in size)
    c, s = math.cos(yaw), math.sin(yaw)

    def P(x, y, z):
        return (cx + x * c - y * s, cy + x * s + y * c, cz + z)
    corners = [P(x, y, z) for z in (-sz, sz) for y in (-sy, sy) for x in (-sx, sx)]
    ids = [b.v(co) for co in corners]
    faces = [((0, 2, 3, 1), "z"), ((4, 5, 7, 6), "z"), ((0, 1, 5, 4), "y"),
             ((2, 6, 7, 3), "y"), ((0, 4, 6, 2), "x"), ((1, 3, 7, 5), "x")]
    for f, axis in faces:
        b.planar_face([ids[i] for i in f], mat, axis)


# ----------------------------------------------------------------------------- export

def join_into(name, objects):
    objects = [o for o in objects if o.type == "MESH"]
    if not objects:
        return None
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    if len(objects) > 1:
        bpy.ops.object.join()
    joined = bpy.context.view_layer.objects.active
    joined.name = name
    joined.data.name = name + "_Mesh"
    return joined


def export_glb(objects, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects:
        o.hide_set(False)
        o.select_set(True)
    bpy.context.view_layer.objects.active = next((o for o in objects if o.type == "MESH"), None)
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", use_selection=True, export_yup=True,
        export_apply=True, export_animations=False, export_cameras=False, export_lights=False,
        export_extras=False, export_image_format="AUTO", export_texcoords=True,
        export_normals=True, export_materials="EXPORT")
    return os.path.getsize(path)
