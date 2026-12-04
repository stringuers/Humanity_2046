"""HUMANITY 2046 — rigged, animated visitor avatar from CC0 MakeHuman data (no add-on code executed).

    Blender -b --factory-startup --python app/blender/scripts/avatar/build_avatar.py -- \
        --mh-data <dir with data/3dobjs/base.obj ...> --mh-assets <makehuman_system_assets dir> [--out <dir>]

Sources (download once, verify SHA-256, keep OUTSIDE the repository; see blender/README.md):
  * MakeHuman base mesh, macro targets and game-engine skin weights, from the MPFB 2.0.18 package on
    extensions.blender.org. base.obj header: "explicitly released as CC0 in september 2020";
    weights.game_engine.json: "license": "CC0". Only these DATA files are read; MPFB's GPL code and its
    rig definition files are NOT used. The skeleton is derived here from the CC0 base mesh joint groups.
  * makehuman_system_assets_cc0.zip (clothes, hair, eyes, eyebrows, skins): every asset in its manifest is
    "license": "CC0"; each .mhclo/.mhmat header repeats the CC0 release.

The script parses OBJ/target/mhclo/mhmat files itself, fits the proxies (clothes etc.) to the
morphed body exactly as MakeHuman's proxy format specifies, transfers skin weights barycentrically,
builds an Unreal/"game engine" style skeleton, authors Idle and Walk (in place) clips
procedurally, and exports a single skinned GLB.
"""
import gzip
import json
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def arg(name, default=None):
    return ARGS[ARGS.index(name) + 1] if name in ARGS else default


MH_DATA = arg("--mh-data", os.environ.get("HUMANITY_MH_DATA"))
MH_ASSETS = arg("--mh-assets", os.environ.get("HUMANITY_MH_ASSETS"))
OUT = arg("--out", os.path.join(APP, "public", "models", "avatar"))
TEXOUT = os.path.join(APP, "blender", "textures", "avatar") if "--out" not in ARGS else os.path.join(OUT, "tex")
if not (MH_DATA and MH_ASSETS):
    raise SystemExit("--mh-data and --mh-assets are required (see blender/README.md)")

ASSET_ID = "visitor-avatar"
VERSION = "1.0.0"
FPS = 30
SCALE = 0.1        # MakeHuman OBJ units are decimetres

# Character recipe (all CC0 system assets)
RECIPE = dict(
    macro={"universal-male-young-averagemuscle-averageweight": 1.0,
           "african-male-young": 1 / 3, "asian-male-young": 1 / 3, "caucasian-male-young": 1 / 3},
    skin="skins/young_african_male/young_african_male.mhmat",
    proxies=[  # (mhclo, role)
        ("clothes/male_casualsuit05/male_casualsuit05.mhclo", "clothes"),
        ("clothes/shoes02/shoes02.mhclo", "shoes"),
        ("hair/short02/short02.mhclo", "hair"),
        ("eyebrows/eyebrow001/eyebrow001.mhclo", "eyebrows"),
        ("eyes/low-poly/low-poly.mhclo", "eyes"),
    ],
)


# --------------------------------------------------------------------------- parsing

def read_obj(path):
    V, VT, F, FT, G = [], [], [], [], []
    group = None
    with open(path) as f:
        for line in f:
            if line.startswith("v "):
                V.append([float(x) for x in line.split()[1:4]])
            elif line.startswith("vt "):
                VT.append([float(x) for x in line.split()[1:3]])
            elif line.startswith("g "):
                group = line.split(None, 1)[1].strip()
            elif line.startswith("f "):
                vs, ts = [], []
                for tok in line.split()[1:]:
                    p = tok.split("/")
                    vs.append(int(p[0]) - 1)
                    ts.append(int(p[1]) - 1 if len(p) > 1 and p[1] else -1)
                F.append(vs)
                FT.append(ts)
                G.append(group)
    return np.array(V, np.float64), np.array(VT, np.float64), F, FT, G


def read_target(path):
    idx, off = [], []
    with gzip.open(path, "rt") as f:
        for line in f:
            p = line.split()
            if len(p) == 4 and not line.startswith("#"):
                idx.append(int(p[0]))
                off.append([float(x) for x in p[1:]])
    return np.array(idx, dtype=np.int64), np.array(off, dtype=np.float64).reshape(-1, 3)


def read_mhclo(path):
    d = dict(refs=[], delete=[], scales={}, material=None, obj=None, z_depth=0)
    section = None
    with open(path) as f:
        for raw in f:
            line = raw.split("#", 1)[0].strip()
            if not line:
                continue
            p = line.split()
            key = p[0]
            if key == "verts":
                section = "verts"
                continue
            if key == "delete_verts":
                section = "delete"
                continue
            if section == "verts" and key[0].isdigit():
                nums = [float(x) for x in p]
                if len(nums) >= 9:
                    d["refs"].append(([int(nums[0]), int(nums[1]), int(nums[2])], nums[3:6], nums[6:9]))
                else:
                    d["refs"].append(([int(nums[0])], [1.0], [0.0, 0.0, 0.0]))
                continue
            if section == "delete" and (key[0].isdigit()):
                toks = line.split()
                i = 0
                while i < len(toks):
                    if i + 2 < len(toks) and toks[i + 1] == "-":
                        d["delete"].extend(range(int(toks[i]), int(toks[i + 2]) + 1))
                        i += 3
                    else:
                        d["delete"].append(int(toks[i]))
                        i += 1
                continue
            if key in ("x_scale", "y_scale", "z_scale"):
                d["scales"][key[0]] = (int(p[1]), int(p[2]), float(p[3]))
            elif key == "material":
                d["material"] = p[1]
            elif key == "obj_file":
                d["obj"] = p[1]
            elif key == "z_depth":
                d["z_depth"] = int(p[1])
    return d


def read_mhmat(path):
    m = {}
    with open(path) as f:
        for line in f:
            p = line.split(None, 1)
            if len(p) == 2 and not line.startswith("#"):
                m[p[0]] = p[1].strip()
    return m


def fit_proxy(clo, V):
    """MakeHuman proxy fitting: barycentric refs on the morphed body + per-axis scaled offsets."""
    s = []
    for ax, k in (("x", 0), ("y", 1), ("z", 2)):
        if ax in clo["scales"]:
            a, b, dist = clo["scales"][ax]
            s.append(abs(V[a][k] - V[b][k]) / dist)
        else:
            s.append(1.0)
    s = np.array(s)
    out = np.zeros((len(clo["refs"]), 3))
    for i, (r, w, o) in enumerate(clo["refs"]):
        out[i] = sum(V[ri] * wi for ri, wi in zip(r, w)) + np.array(o) * s
    return out


# --------------------------------------------------------------------------- body + skeleton

def to_blender(P):
    """MakeHuman OBJ (dm, Y-up, facing +Z) -> Blender (m, Z-up, facing -Y)."""
    P = np.asarray(P) * SCALE
    return np.stack([P[:, 0], -P[:, 2], P[:, 1]], axis=1)


JOINT = lambda name: "joint-" + name  # noqa: E731


def build_skeleton_spec(jpos):
    """Unreal-style 'game engine' hierarchy from the CC0 joint helper groups."""
    J = lambda n: jpos[JOINT(n)]  # noqa: E731
    up = np.array([0, 0, 1.0])
    spec = []

    def bone(name, parent, head, tail):
        spec.append((name, parent, np.array(head), np.array(tail)))
    bone("Root", None, [0, 0, 0], [0, 0.25, 0])
    bone("pelvis", "Root", J("pelvis"), J("spine-3"))
    bone("spine_01", "pelvis", J("spine-3"), J("spine-2"))
    bone("spine_02", "spine_01", J("spine-2"), J("spine-1"))
    bone("spine_03", "spine_02", J("spine-1"), J("neck"))
    bone("neck_01", "spine_03", J("neck"), J("head"))
    bone("head", "neck_01", J("head"), J("head") + up * 0.18)
    for s in ("l", "r"):
        bone(f"clavicle_{s}", "spine_03", J(f"{s}-clavicle"), J(f"{s}-shoulder"))
        bone(f"upperarm_{s}", f"clavicle_{s}", J(f"{s}-shoulder"), J(f"{s}-elbow"))
        bone(f"lowerarm_{s}", f"upperarm_{s}", J(f"{s}-elbow"), J(f"{s}-hand"))
        bone(f"hand_{s}", f"lowerarm_{s}", J(f"{s}-hand"), J(f"{s}-finger-3-1"))
        for fname, fi in (("thumb", 1), ("index", 2), ("middle", 3), ("ring", 4), ("pinky", 5)):
            for k in (1, 2, 3):
                bone(f"{fname}_0{k}_{s}", f"hand_{s}" if k == 1 else f"{fname}_0{k - 1}_{s}",
                     J(f"{s}-finger-{fi}-{k}"), J(f"{s}-finger-{fi}-{k + 1}"))
        bone(f"thigh_{s}", "pelvis", J(f"{s}-upper-leg"), J(f"{s}-knee"))
        bone(f"calf_{s}", f"thigh_{s}", J(f"{s}-knee"), J(f"{s}-ankle"))
        bone(f"foot_{s}", f"calf_{s}", J(f"{s}-ankle"), J(f"{s}-foot-1"))
        bone(f"ball_{s}", f"foot_{s}", J(f"{s}-foot-1"), J(f"{s}-foot-2"))
    return spec


# --------------------------------------------------------------------------- materials

def load_scaled(path, size, name, alpha=False):
    img = bpy.data.images.load(path)
    w, h = img.size
    if max(w, h) > size:
        img.scale(size, int(size * h / w))
    os.makedirs(TEXOUT, exist_ok=True)
    ext = "png" if alpha else "jpg"
    dst = os.path.join(TEXOUT, f"{name}.{ext}")
    img.file_format = "PNG" if alpha else "JPEG"
    img.filepath_raw = dst
    img.save(filepath=dst, quality=88) if not alpha else img.save(filepath=dst)
    bpy.data.images.remove(img)
    out = bpy.data.images.load(dst)
    return out


def material(name, mat_path, base_dir, rough=0.6, alpha=False, tex_size=1024):
    mh = read_mhmat(mat_path) if mat_path and os.path.exists(mat_path) else {}
    if mat_path:
        base_dir = os.path.dirname(os.path.abspath(mat_path))     # textures are relative to the .mhmat
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    p.inputs["Roughness"].default_value = rough
    p.inputs["Specular IOR Level"].default_value = 0.35
    tex = mh.get("diffuseTexture")
    if tex:
        img = load_scaled(os.path.join(base_dir, tex), tex_size, f"T_avatar_{name}", alpha)
        img.colorspace_settings.name = "sRGB"
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = img
        nt.links.new(t.outputs["Color"], p.inputs["Base Color"])
        if alpha:
            # alpha clip (glTF alphaMode MASK): stable sorting for hair cards in three.js
            gt = nt.nodes.new("ShaderNodeMath")
            gt.operation = "GREATER_THAN"
            gt.inputs[1].default_value = 0.5
            nt.links.new(t.outputs["Alpha"], gt.inputs[0])
            nt.links.new(gt.outputs[0], p.inputs["Alpha"])
            m.surface_render_method = "DITHERED"
    nrm = mh.get("normalmapTexture")
    if nrm and not alpha and os.path.exists(os.path.join(base_dir, nrm)):
        img = load_scaled(os.path.join(base_dir, nrm), 512, f"T_avatar_{name}_normal")
        img.colorspace_settings.name = "Non-Color"
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = img
        nm = nt.nodes.new("ShaderNodeNormalMap")
        nt.links.new(t.outputs["Color"], nm.inputs["Color"])
        nt.links.new(nm.outputs["Normal"], p.inputs["Normal"])
    return m


# --------------------------------------------------------------------------- animation helpers

class Poser:
    def __init__(self, rig):
        self.rig = rig
        self.rest = {b.name: b.matrix_local.to_3x3() for b in rig.data.bones}
        self.dirs = {b.name: (b.tail_local - b.head_local).normalized() for b in rig.data.bones}

    def toward(self, bone, direction, deg):
        """Rotation (in the bone's rest frame) that swings its tail toward a world direction."""
        d = self.dirs[bone]
        axis = d.cross(Vector(direction))
        if axis.length < 1e-6:
            return Quaternion()
        axis_local = (self.rest[bone].transposed() @ axis.normalized()).normalized()
        return Quaternion(axis_local, math.radians(deg))

    def about(self, bone, world_axis, deg):
        axis_local = (self.rest[bone].transposed() @ Vector(world_axis).normalized()).normalized()
        return Quaternion(axis_local, math.radians(deg))

    def loc(self, bone, world_offset):
        return self.rest[bone].transposed() @ Vector(world_offset)


def key_pose(rig, frame, pose):
    for name, (q, loc) in pose.items():
        pb = rig.pose.bones[name]
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = q
        pb.keyframe_insert("rotation_quaternion", frame=frame)
        if loc is not None:
            pb.location = loc
            pb.keyframe_insert("location", frame=frame)


def relaxed_arms(P, side, swing=0.0, elbow=12.0):
    """A-pose rest -> arms hanging at the sides (exact alignment), optional forward swing, elbow flex."""
    s = 1 if side == "l" else -1
    ub, lb = f"upperarm_{side}", f"lowerarm_{side}"
    d = P.dirs[ub]
    target = Vector((s * 0.16, 0.03, -1.0)).normalized()
    axis = d.cross(target)
    q_down = Quaternion((P.rest[ub].transposed() @ axis.normalized()).normalized(), d.angle(target))
    q_sw = P.about(ub, (1, 0, 0), -swing)                            # positive swing = forward
    q_u = q_sw @ q_down
    # elbow: bend the forearm toward the front about the hinge as posed by the upper arm
    Ru = P.rest[ub]
    W = Ru @ q_u.to_matrix() @ Ru.transposed()
    fdir = W @ P.dirs[lb]                                            # forearm as carried by the upper arm
    udir = W @ d                                                     # posed upper-arm direction
    fwd = Vector((0, -1, 0))
    bend_axis = udir.cross(fwd).normalized()
    want = Quaternion(bend_axis, math.radians(elbow)) @ udir         # small natural flex toward the front
    axis_w = fdir.cross(want)
    if axis_w.length < 1e-6:
        q_l = Quaternion()
    else:
        axis_rest = W.inverted() @ axis_w.normalized()
        q_l = Quaternion((P.rest[lb].transposed() @ axis_rest).normalized(), fdir.angle(want))
    return {ub: (q_u, None), lb: (q_l, None),
            f"clavicle_{side}": (P.toward(f"clavicle_{side}", (0, 0, -1), 3.0), None)}


def finger_curl(P, side, amount):
    pose = {}
    for f in ("index", "middle", "ring", "pinky"):
        for k in (1, 2, 3):
            b = f"{f}_0{k}_{side}"
            pose[b] = (P.about(b, (0, 1, 0) if side == "l" else (0, -1, 0), amount * (0.6 + 0.2 * k)), None)
    return pose


def make_idle(rig, P, frames=120):
    act = bpy.data.actions.new("Idle")
    rig.animation_data_create()
    rig.animation_data.action = act
    for fr in range(0, frames + 1, 2):
        t = fr / frames * math.tau
        pose = {}
        pose["pelvis"] = (P.about("pelvis", (0, 1, 0), 1.2 * math.sin(t)), P.loc("pelvis", (0.012 * math.sin(t), 0, 0.003 * math.sin(2 * t))))
        pose["spine_01"] = (P.about("spine_01", (0, 1, 0), -0.8 * math.sin(t)), None)
        pose["spine_03"] = (P.about("spine_03", (1, 0, 0), 1.2 * math.sin(2 * t)), None)   # breathing
        pose["neck_01"] = (P.about("neck_01", (0, 0, 1), 3.0 * math.sin(t + 0.6)), None)
        pose["head"] = (P.about("head", (1, 0, 0), -2.0 + 1.0 * math.sin(2 * t + 1.0)), None)
        for s in ("l", "r"):
            pose.update(relaxed_arms(P, s, swing=1.5 * math.sin(t + (0 if s == "l" else 1.2)), elbow=14.0))
            pose.update(finger_curl(P, s, 12.0))
            lean = 1.2 * math.sin(t) * (1 if s == "l" else -1)
            add = 3.0 if s == "l" else -3.0                                 # narrow the A-pose stance
            pose[f"thigh_{s}"] = (P.about(f"thigh_{s}", (0, 1, 0), add - lean), None)
            pose[f"foot_{s}"] = (P.about(f"foot_{s}", (0, 1, 0), lean - add), None)
            pose[f"calf_{s}"] = (P.toward(f"calf_{s}", (0, 1, 0), 2.5 + 1.5 * max(0, -math.sin(t) * (1 if s == "l" else -1))), None)
        key_pose(rig, fr, pose)
    return act


def make_walk(rig, P, frames=30):
    """In-place walk: one full cycle (two steps) per `frames`; stride and speed in metadata."""
    act = bpy.data.actions.new("Walk")
    rig.animation_data.action = act
    for fr in range(0, frames + 1):
        ph = fr / frames * math.tau
        pose = {}
        bob = 0.022 * math.cos(2 * ph)
        pose["pelvis"] = (P.about("pelvis", (0, 0, 1), 5.0 * math.sin(ph)) @ P.about("pelvis", (0, 1, 0), 3.0 * math.cos(ph)),
                          P.loc("pelvis", (0.014 * math.cos(ph), 0, bob - 0.012)))
        pose["spine_01"] = (P.about("spine_01", (1, 0, 0), -3.0), None)
        pose["spine_02"] = (P.about("spine_02", (0, 0, 1), -4.0 * math.sin(ph)), None)
        pose["spine_03"] = (P.about("spine_03", (0, 0, 1), -4.0 * math.sin(ph)), None)
        pose["neck_01"] = (P.about("neck_01", (0, 0, 1), 4.0 * math.sin(ph)), None)
        pose["head"] = (P.about("head", (1, 0, 0), 2.0), None)
        for s, off in (("l", 0.0), ("r", math.pi)):
            p = ph + off
            swing = 24.0 * math.sin(p)                                  # thigh: + forward
            stance = math.cos(p) < 0.0 and False
            knee = 6.0 + 52.0 * max(0.0, math.sin(p + 0.9)) ** 2 * (1 if math.cos(p + 0.9) > -0.2 else 0.5)
            knee = 5.0 + 55.0 * max(0.0, math.sin(p + 1.15)) ** 3 + 10.0 * max(0.0, math.cos(p)) ** 4
            ankle = -0.55 * swing - 0.6 * knee * 0.35 + 18.0 * max(0.0, -math.sin(p + 0.35)) ** 6
            add = 2.5 if s == "l" else -2.5
            pose[f"thigh_{s}"] = (P.about(f"thigh_{s}", (0, 1, 0), add) @ P.about(f"thigh_{s}", (1, 0, 0), -swing), None)
            pose[f"calf_{s}"] = (P.toward(f"calf_{s}", (0, 1, 0), knee), None)
            pose[f"foot_{s}"] = (P.about(f"foot_{s}", (1, 0, 0), ankle), None)
            pose[f"ball_{s}"] = (P.about(f"ball_{s}", (1, 0, 0), -14.0 * max(0.0, -math.sin(p + 0.2)) ** 4), None)
            del stance
            arm = -18.0 * math.sin(p)                                   # opposite to the same-side leg
            pose.update(relaxed_arms(P, s, swing=arm, elbow=16.0 + 10.0 * max(0.0, math.sin(-p))))
            pose.update(finger_curl(P, s, 14.0))
        key_pose(rig, fr, pose)
    return act


# --------------------------------------------------------------------------- main

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    base = os.path.join(MH_DATA, "data")
    V, VT, F, FT, G = read_obj(os.path.join(base, "3dobjs", "base.obj"))
    # macro targets
    for tname, w in RECIPE["macro"].items():
        idx, off = read_target(os.path.join(base, "targets", "macrodetails", tname + ".target.gz"))
        V[idx] += off * w
    # joint centres from helper groups (before deletion)
    groups = {}
    for f, g in zip(F, G):
        if g and g.startswith("joint-"):
            groups.setdefault(g, set()).update(f)
    jpos = {g: to_blender(V[sorted(ix)]).mean(axis=0) for g, ix in groups.items()}
    feet = to_blender(V)[[i for f, g in zip(F, G) if g == "body" for i in f]][:, 2].min()
    for k in jpos:
        jpos[k][2] -= feet

    weights = json.load(open(os.path.join(base, "rigs", "standard", "weights.game_engine.json")))["weights"]
    Wbase = {}
    for bname, pairs in weights.items():
        for vi, w in pairs:
            Wbase.setdefault(vi, {})[bname] = w

    # proxies
    deleted = set()
    proxies = []
    for rel, role in RECIPE["proxies"]:
        path = os.path.join(MH_ASSETS, rel)
        clo = read_mhclo(path)
        deleted.update(clo["delete"])
        d = os.path.dirname(path)
        cV, cVT, cF, cFT, _ = read_obj(os.path.join(d, clo["obj"]))
        fitted = fit_proxy(clo, V)
        assert len(fitted) == len(cV), (rel, len(fitted), len(cV))
        cw = []
        for r, w, _o in clo["refs"]:
            acc = {}
            for ri, wi in zip(r, w):
                for bn, bw in Wbase.get(ri, {}).items():
                    acc[bn] = acc.get(bn, 0.0) + bw * wi
            cw.append(acc)
        proxies.append(dict(role=role, V=fitted, VT=cVT, F=cF, FT=cFT, W=cw, mat=os.path.join(d, clo["material"]) if clo["material"] else None, dir=d))

    # body: keep 'body' faces not hidden by clothing
    body_faces = [(f, t) for f, t, g in zip(F, FT, G) if g == "body" and not any(v in deleted for v in f)]
    meshes = [dict(role="body", V=V, VT=VT, F=[f for f, _ in body_faces], FT=[t for _, t in body_faces],
                   W=[Wbase.get(i, {}) for i in range(len(V))],
                   mat=os.path.join(MH_ASSETS, RECIPE["skin"]), dir=os.path.dirname(os.path.join(MH_ASSETS, RECIPE["skin"])))] + proxies

    # armature
    arm_data = bpy.data.armatures.new("VisitorRig")
    rig = bpy.data.objects.new("VisitorRig", arm_data)
    bpy.context.scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode="EDIT")
    spec = build_skeleton_spec(jpos)
    for name, parent, head, tail in spec:
        eb = arm_data.edit_bones.new(name)
        eb.head, eb.tail = Vector(head), Vector(tail)
        if (eb.tail - eb.head).length < 0.005:
            eb.tail = eb.head + Vector((0, 0, 0.02))
        if parent:
            eb.parent = arm_data.edit_bones[parent]
        # consistent rolls: limbs' local Z toward character forward (-Y), spine Z toward forward too
        eb.align_roll(Vector((0, -1, 0)) if abs((eb.tail - eb.head).normalized().y) < 0.9 else Vector((0, 0, 1)))
    bpy.ops.object.mode_set(mode="OBJECT")
    bone_names = {s[0] for s in spec}

    objs = []
    tri_total = 0
    for m in meshes:
        Vb = to_blender(m["V"])
        Vb[:, 2] -= feet
        used = sorted({i for f in m["F"] for i in f})
        remap = {o: n for n, o in enumerate(used)}
        verts = Vb[used]
        faces = [[remap[i] for i in f] for f in m["F"]]
        me = bpy.data.meshes.new(f"Visitor_{m['role']}")
        me.from_pydata(verts.tolist(), [], faces)
        uv = me.uv_layers.new(name="UVMap")
        uvs = [m["VT"][t] if t >= 0 else (0.0, 0.0) for ft in m["FT"] for t in ft]
        uv.data.foreach_set("uv", np.array(uvs, np.float32).ravel())
        me.validate(clean_customdata=False)
        me.shade_smooth()
        ob = bpy.data.objects.new(f"Visitor_{m['role']}", me)
        bpy.context.scene.collection.objects.link(ob)
        role = m["role"]
        alpha = role in ("hair", "eyebrows")
        rough = dict(body=0.55, clothes=0.82, shoes=0.5, hair=0.6, eyebrows=0.7, eyes=0.15).get(role, 0.6)
        me.materials.append(material(f"M_Visitor_{role.capitalize()}", m["mat"], m["dir"], rough=rough, alpha=alpha,
                                     tex_size=1024 if role in ("body", "clothes") else 512))
        # weights (normalised top-4)
        for new_i, old_i in enumerate(used):
            w = {b: x for b, x in m["W"][old_i].items() if b in bone_names}
            top = sorted(w.items(), key=lambda kv: -kv[1])[:4]
            s = sum(x for _, x in top) or 1.0
            for b, x in top:
                vg = ob.vertex_groups.get(b) or ob.vertex_groups.new(name=b)
                vg.add([new_i], x / s, "REPLACE")
        mod = ob.modifiers.new("Armature", "ARMATURE")
        mod.object = rig
        ob.parent = rig
        objs.append(ob)
        tri_total += sum(len(f) - 2 for f in faces)
        print("MESH", role, len(verts), "verts", sum(len(f) - 2 for f in faces), "tris")

    # animation clips -> NLA tracks (exported as separate glTF animations)
    P = Poser(rig)
    bpy.context.scene.render.fps = FPS
    clips = {}
    for maker, frames in ((make_idle, 120), (make_walk, 30)):
        act = maker(rig, P)
        clips[act.name] = frames
        tr = rig.animation_data.nla_tracks.new()
        tr.name = act.name
        st = tr.strips.new(act.name, 0, act)
        st.extrapolation = "HOLD"
        rig.animation_data.action = None

    height = max(o.bound_box[1][2] for o in objs)  # rough
    hz = max((o.matrix_world @ Vector(c)).z for o in objs for c in o.bound_box)
    os.makedirs(OUT, exist_ok=True)
    glb = os.path.join(OUT, f"{ASSET_ID}.glb")
    bpy.ops.object.select_all(action="DESELECT")
    rig.select_set(True)
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=glb, export_format="GLB", use_selection=True, export_yup=True,
                              export_apply=False, export_skins=True, export_animations=True,
                              export_animation_mode="NLA_TRACKS", export_force_sampling=True,
                              export_def_bones=False, export_materials="EXPORT", export_image_format="AUTO")
    del height
    meta = dict(
        id=ASSET_ID, version=VERSION, file="public/models/avatar/visitor-avatar.glb", units="meters",
        heightMeters=round(hz, 3), origin="between the feet on the floor (y=0)", forward="+Z (glTF/runtime)",
        trianglesAuthored=tri_total, skeleton=dict(style="Unreal/game-engine naming", root="Root",
                                                   bones=[s[0] for s in spec]),
        clips={name: dict(frames=f, fps=FPS, seconds=round(f / FPS, 3), loop=True, inPlace=True) for name, f in clips.items()},
        locomotion=dict(walk=dict(cycleSeconds=1.0, strideMeters=1.4, speedMetersPerSecond=1.4,
                                  note="Two steps per cycle. Scale playback rate by actualSpeed/1.4.")),
        recipe=RECIPE,
        licence="CC0 sources (MakeHuman base mesh/targets/weights; MakeHuman system assets). Generated "
                "skeleton and animation are original HUMANITY 2046 work.",
    )
    with open(os.path.join(OUT, f"{ASSET_ID}.meta.json"), "w") as f:
        json.dump(meta, f, indent=1)
    blend = os.path.join(APP, "blender", "scenes", f"{ASSET_ID}.blend") if "--out" not in ARGS else os.path.join(OUT, f"{ASSET_ID}.blend")
    bpy.ops.file.make_paths_relative()
    bpy.ops.wm.save_as_mainfile(filepath=blend, compress=True)
    print("EXPORT", glb, os.path.getsize(glb), "tris", tri_total, "height", hz)


if __name__ == "__main__":
    main()
