#!/usr/bin/env python3
"""Dependency-free GLB inspector for HUMANITY 2046 assets.

    python3 app/blender/scripts/validate_glb.py <file.glb> [--json out.json] [--anchors]

Reports structural facts read from the file itself (not from the authoring script):
bytes, sha256, triangles and vertices per mesh, world bounds (runtime Y-up metres),
materials, embedded image formats and pixel sizes, and named nodes (anchors) with their
runtime translations. Fails (exit 1) on structural errors: bad magic/version, accessor
ranges outside buffers, index values out of range, non-finite positions, missing images.
"""
import hashlib
import json
import math
import struct
import sys

COMPONENT = {5120: ("b", 1), 5121: ("B", 1), 5122: ("h", 2), 5123: ("H", 2), 5125: ("I", 4), 5126: ("f", 4)}
NCOMP = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


def read_glb(path):
    data = open(path, "rb").read()
    magic, version, length = struct.unpack_from("<4sII", data, 0)
    if magic != b"glTF" or version != 2 or length != len(data):
        raise ValueError(f"bad GLB header magic={magic} version={version} length={length}/{len(data)}")
    off, doc, binc = 12, None, b""
    while off < len(data):
        clen, ctype = struct.unpack_from("<I4s", data, off)
        chunk = data[off + 8: off + 8 + clen]
        if ctype == b"JSON":
            doc = json.loads(chunk.decode("utf-8"))
        elif ctype == b"BIN\x00":
            binc = chunk
        off += 8 + clen
    return data, doc, binc


def accessor(doc, binc, idx):
    a = doc["accessors"][idx]
    bv = doc["bufferViews"][a["bufferView"]]
    fmt, size = COMPONENT[a["componentType"]]
    n = NCOMP[a["type"]]
    stride = bv.get("byteStride", size * n)
    start = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
    end = start + stride * (a["count"] - 1) + size * n
    if end > bv.get("byteOffset", 0) + bv["byteLength"] or end > len(binc):
        raise ValueError(f"accessor {idx} exceeds its bufferView/buffer")
    out = []
    for i in range(a["count"]):
        out.append(struct.unpack_from("<" + fmt * n, binc, start + i * stride))
    return a, out


def jpeg_size(b):
    i = 2
    while i < len(b):
        if b[i] != 0xFF:
            i += 1
            continue
        marker = b[i + 1]
        if marker in (0xC0, 0xC1, 0xC2):
            h, w = struct.unpack(">HH", b[i + 5:i + 9])
            return w, h
        i += 2 + struct.unpack(">H", b[i + 2:i + 4])[0]
    return None


def png_size(b):
    return struct.unpack(">II", b[16:24]) if b[:8] == b"\x89PNG\r\n\x1a\n" else None


def quat_rotate(q, v):
    x, y, z, w = q
    vx, vy, vz = v
    tx, ty, tz = 2 * (y * vz - z * vy), 2 * (z * vx - x * vz), 2 * (x * vy - y * vx)
    return (vx + w * tx + y * tz - z * ty, vy + w * ty + z * tx - x * tz, vz + w * tz + x * ty - y * tx)


def inspect(path):
    data, doc, binc = read_glb(path)
    errors = []
    report = {"file": path, "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest(),
              "generator": doc.get("asset", {}).get("generator"), "meshes": [], "materials": [],
              "images": [], "nodes": [], "extensionsUsed": doc.get("extensionsUsed", [])}
    bv_sizes = {i: bv["byteLength"] for i, bv in enumerate(doc.get("bufferViews", []))}
    image_bytes = 0
    for i, img in enumerate(doc.get("images", [])):
        if "bufferView" not in img:
            errors.append(f"image {i} is not embedded")
            continue
        bv = doc["bufferViews"][img["bufferView"]]
        raw = binc[bv.get("byteOffset", 0): bv.get("byteOffset", 0) + bv["byteLength"]]
        size = jpeg_size(raw) if img.get("mimeType") == "image/jpeg" else png_size(raw)
        image_bytes += len(raw)
        report["images"].append({"name": img.get("name"), "mime": img.get("mimeType"),
                                 "pixels": list(size) if size else None, "bytes": len(raw)})
    for m in doc.get("materials", []):
        pbr = m.get("pbrMetallicRoughness", {})
        report["materials"].append({
            "name": m.get("name"), "baseColorTexture": "baseColorTexture" in pbr,
            "normalTexture": "normalTexture" in m, "metallic": pbr.get("metallicFactor", 1.0),
            "roughness": pbr.get("roughnessFactor", 1.0), "doubleSided": m.get("doubleSided", False),
            "emissive": m.get("emissiveFactor"), "alphaMode": m.get("alphaMode", "OPAQUE")})
    total_tris = total_verts = 0
    mins, maxs = [math.inf] * 3, [-math.inf] * 3
    for mi, mesh in enumerate(doc.get("meshes", [])):
        tris = verts = geo_bytes = 0
        for prim in mesh["primitives"]:
            pa, pos = accessor(doc, binc, prim["attributes"]["POSITION"])
            verts += pa["count"]
            for v in pos:
                if not all(math.isfinite(c) for c in v):
                    errors.append(f"mesh {mesh.get('name')} has non-finite positions")
                    break
            for k in range(3):
                mins[k] = min(mins[k], pa["min"][k])
                maxs[k] = max(maxs[k], pa["max"][k])
            for acc in prim["attributes"].values():
                geo_bytes += bv_sizes[doc["accessors"][acc]["bufferView"]]
            if "indices" in prim:
                ia, idx = accessor(doc, binc, prim["indices"])
                geo_bytes += bv_sizes[ia["bufferView"]]
                if max(i[0] for i in idx) >= pa["count"]:
                    errors.append(f"mesh {mesh.get('name')} index out of range")
                tris += ia["count"] // 3
            else:
                tris += pa["count"] // 3
            if prim.get("mode", 4) != 4:
                errors.append(f"mesh {mesh.get('name')} uses non-triangle mode {prim.get('mode')}")
        total_tris += tris
        total_verts += verts
        report["meshes"].append({"name": mesh.get("name"), "primitives": len(mesh["primitives"]),
                                 "triangles": tris, "vertices": verts, "geometryBytes": geo_bytes})
    for n in doc.get("nodes", []):
        entry = {"name": n.get("name"), "translation": [round(c, 4) for c in n.get("translation", [0, 0, 0])]}
        if "mesh" in n:
            entry["mesh"] = doc["meshes"][n["mesh"]].get("name")
        if "rotation" in n:
            entry["forward"] = [round(c, 4) for c in quat_rotate(n["rotation"], (0, 0, -1))]
        report["nodes"].append(entry)
    report["triangles"] = total_tris
    report["vertices"] = total_verts
    report["drawPrimitives"] = sum(m["primitives"] for m in report["meshes"])
    report["imageBytes"] = image_bytes
    report["boundsRuntimeYUp"] = {"min": [round(c, 3) for c in mins], "max": [round(c, 3) for c in maxs]}
    report["errors"] = errors
    return report


def main():
    args = sys.argv[1:]
    if not args:
        print(__doc__)
        return 2
    rep = inspect(args[0])
    summary = {k: rep[k] for k in ("bytes", "triangles", "vertices", "drawPrimitives", "imageBytes",
                                    "boundsRuntimeYUp", "errors")}
    print(json.dumps(summary, indent=1))
    for m in sorted(rep["meshes"], key=lambda m: -m["geometryBytes"]):
        print(f"  mesh {m['name']:<32} prims={m['primitives']:<3} tris={m['triangles']:<7} "
              f"verts={m['vertices']:<7} bytes={m['geometryBytes']}")
    for img in rep["images"]:
        print(f"  image {img['name']:<28} {img['mime']} {img['pixels']} {img['bytes']}")
    if "--anchors" in args:
        for n in rep["nodes"]:
            if "mesh" not in n:
                print(f"  anchor {n['name']:<32} {n['translation']}")
    if "--json" in args:
        with open(args[args.index("--json") + 1], "w") as f:
            json.dump(rep, f, indent=1)
    return 1 if rep["errors"] else 0


if __name__ == "__main__":
    sys.exit(main())
