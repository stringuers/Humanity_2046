"""The organic structural system as one implicit solid: membrane + apertures + branching columns.

    python3 structure.py out.npz [step]     # polygonise without Blender (inspection / CI)

field(P) < 0 inside the solid. Columns are chains of tapered capsules; branches fuse into
the membrane through a wide smooth union, so the structure reads as a single grown form.
"""
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import layout as L  # noqa: E402
import sdf  # noqa: E402

MEMBRANE_T = 0.34
BIG = 1.0e3


def _bezier(p0, p1, p2, p3, n):
    t = np.linspace(0.0, 1.0, n)[:, None]
    return ((1 - t) ** 3) * p0 + 3 * ((1 - t) ** 2) * t * p1 + 3 * (1 - t) * t * t * p2 + t ** 3 * p3


def column_cones(cx, cy, branches, spread, yaw_deg, seed):
    """Tapered capsule chain for one branching column: foot, trunk, crotch and limbs."""
    rng = np.random.default_rng(seed)
    cones = []          # (group, a, b, ra, rb); group 0 = trunk, n = branch n
    fork = 3.05
    cones.append((0, (cx, cy, -0.05), (cx, cy, 0.5), 0.68, 0.5))        # flared foot
    cones.append((0, (cx, cy, 0.5), (cx, cy, 2.30), 0.5, 0.42))         # trunk, slight entasis
    cones.append((0, (cx, cy, 2.30), (cx, cy, fork), 0.42, 0.48))       # crotch swell
    for b in range(branches):
        a = math.radians(yaw_deg) + b * math.tau / branches + rng.uniform(-0.18, 0.18)
        r = spread * rng.uniform(0.86, 1.08)
        tx, ty = cx + r * math.cos(a), cy + r * math.sin(a)
        top = L.ceiling_height(tx, ty) + MEMBRANE_T * 0.5
        p0 = np.array([cx, cy, fork - 0.25])
        p1 = np.array([cx + 0.25 * r * math.cos(a), cy + 0.25 * r * math.sin(a), fork + 1.3])
        p2 = np.array([cx + 0.75 * r * math.cos(a), cy + 0.75 * r * math.sin(a), top - 1.0])
        p3 = np.array([tx, ty, top])
        pts = _bezier(p0, p1, p2, p3, 16)
        radii = np.linspace(0.34, 0.2, len(pts))
        for i in range(len(pts) - 1):
            cones.append((b + 1, tuple(pts[i]), tuple(pts[i + 1]), float(radii[i]), float(radii[i + 1])))
    return cones


def aperture_sdf(x, y):
    """Signed 2D distance to the union of skylight blobs (negative inside an opening)."""
    d = np.full(x.shape, BIG, np.float32)
    for cx, cy, r, lobes, seed in L.SKYLIGHTS:
        rng = np.random.default_rng(seed)
        blob = np.full(x.shape, BIG, np.float32)
        for i in range(lobes):
            a = rng.uniform(0, math.tau)
            off = r * rng.uniform(0.25, 0.55)
            rr = r * rng.uniform(0.55, 0.8)
            ox, oy = cx + off * math.cos(a), cy + off * math.sin(a) * 0.8
            blob = sdf.smin(blob, np.hypot(x - ox, y - oy) - rr, 0.9)
        d = np.minimum(d, blob)
    return d


def membrane_field(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    h = L.ceiling_height(x, y, np) + MEMBRANE_T * 0.5          # mid-surface
    # gradient-corrected slab distance
    e = 0.05
    gx = (L.ceiling_height(x + e, y, np) - L.ceiling_height(x - e, y, np)) / (2 * e)
    gy = (L.ceiling_height(x, y + e, np) - L.ceiling_height(x, y - e, np)) / (2 * e)
    slab = np.abs(z - h) / np.sqrt(1 + gx * gx + gy * gy) - MEMBRANE_T * 0.5
    hole = aperture_sdf(x, y)
    slab = sdf.smax(slab, -hole, 0.32)                         # rounded aperture lips
    # finish the membrane edge just outside the perimeter walls
    m = 0.9
    edge = np.maximum.reduce([L.SEG_X0 - m - x, x - (L.SEG_X1 + m), L.FRONT_Y - 2.4 - y, y - (L.BACK_Y + m)])
    return sdf.smax(slab, edge, 0.3)


def build_field(step):
    lo = np.array([L.SEG_X0 - 1.6, L.FRONT_Y - 3.2, -0.12], np.float32)
    hi = np.array([L.SEG_X1 + 1.6, L.BACK_Y + 1.6, 9.9], np.float32)
    field, lo = sdf.sample(membrane_field, lo, hi, step)
    n = field.shape
    axes = [lo[i] + np.arange(n[i], dtype=np.float32) * step for i in range(3)]

    cols = np.full(n, BIG, np.float32)
    for ci, (cx, cy, nb, spread, yaw) in enumerate(L.COLUMNS):
        cones = column_cones(cx, cy, nb, spread, yaw, seed=100 + ci)
        # block covering the whole column
        pts = np.array([c[1] for c in cones] + [c[2] for c in cones])
        pad = 1.2
        sl = []
        for i in range(3):
            i0 = int(max(0, math.floor((pts[:, i].min() - pad - lo[i]) / step)))
            i1 = int(min(n[i], math.ceil((pts[:, i].max() + pad - lo[i]) / step) + 1))
            sl.append(slice(i0, i1))
        X, Y, Z = np.meshgrid(axes[0][sl[0]], axes[1][sl[1]], axes[2][sl[2]], indexing="ij")
        P = np.stack([X, Y, Z], axis=-1)
        groups = {}
        for g, a, b, ra, rb in cones:
            d = sdf.round_cone(P, a, b, ra, rb)
            # trunk pieces blend softly; a branch is a dense chain, so a plain union stays smooth
            groups[g] = d if g not in groups else (sdf.smin(groups[g], d, 0.3) if g == 0 else np.minimum(groups[g], d))
        col = groups.pop(0)
        for g in sorted(groups):
            col = sdf.smin(col, groups[g], 0.38)
        cols[tuple(sl)] = sdf.smin(cols[tuple(sl)], col, 0.2)
    field = sdf.smin(field, cols, 0.85)
    # cut flat at floor level (hidden below the floor slab)
    Z = axes[2][None, None, :]
    field = np.maximum(field, -(Z + 0.02))
    return field, lo


def polygonise(step=0.15):
    field, lo = build_field(step)
    verts, quads = sdf.surface_nets(field, lo, step, relax=2)
    return verts, quads


if __name__ == "__main__":
    out = sys.argv[1]
    step = float(sys.argv[2]) if len(sys.argv) > 2 else 0.15
    v, q = polygonise(step)
    np.savez_compressed(out, verts=v, quads=q)
    print("verts", len(v), "quads", len(q))
