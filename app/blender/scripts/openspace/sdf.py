"""Implicit-surface (signed distance field) modelling kernel, numpy only.

Used for the organic structural system of the open-space museum: the ceiling membrane,
its irregular skylight apertures and the branching columns are ONE implicit solid,
combined with smooth unions so every junction is a continuous fillet instead of an
intersection seam. The field is polygonised with Surface Nets (a dual method that
produces well-shaped, mostly-quad meshes), then cleaned/decimated in Blender.

Runs inside Blender (bundled numpy) or with plain python3 + numpy for fast iteration.
All randomness is seeded; output is deterministic.
"""
import numpy as np


# --------------------------------------------------------------------------- operators

def smin(a, b, k):
    """Polynomial smooth minimum (C1). k = blend radius in metres."""
    if k <= 0:
        return np.minimum(a, b)
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0.0, 1.0)
    return b * (1 - h) + a * h - k * h * (1 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


# --------------------------------------------------------------------------- primitives

def round_cone(P, a, b, ra, rb):
    """Distance to a capsule whose radius varies linearly from ra (at a) to rb (at b).

    Uses the standard approximation (exact for ra == rb); error is negligible for the
    gentle tapers used here and it stays Lipschitz <= ~1.05, which Surface Nets tolerates.
    """
    a = np.asarray(a, np.float32)
    b = np.asarray(b, np.float32)
    ba = b - a
    L2 = float(ba @ ba)
    pa = P - a
    t = np.clip((pa @ ba) / L2, 0.0, 1.0)
    d = np.linalg.norm(pa - t[..., None] * ba, axis=-1)
    return d - (ra + (rb - ra) * t)


# --------------------------------------------------------------------------- polygoniser

def surface_nets(field, origin, step, relax=2):
    """Polygonise field < 0 (inside). Returns (verts Nx3 float, quads Mx4 int).

    field: (nx, ny, nz) samples at origin + (i, j, k) * step. Quads are wound so their
    normals point OUT of the solid (toward positive field).
    """
    f = field
    nx, ny, nz = f.shape
    inside = f < 0.0
    # 8 corners of every cell
    c = [f[i:nx - 1 + i, j:ny - 1 + j, k:nz - 1 + k] for k in (0, 1) for j in (0, 1) for i in (0, 1)]
    ins = [x < 0 for x in c]
    any_in = np.zeros_like(ins[0])
    all_in = np.ones_like(ins[0])
    for x in ins:
        any_in |= x
        all_in &= x
    active = any_in & ~all_in
    cell_idx = np.full(active.shape, -1, np.int64)
    ci = np.nonzero(active)
    n_cells = len(ci[0])
    cell_idx[ci] = np.arange(n_cells)

    # vertex = mean of the zero crossings on the cell's 12 edges
    offs = np.array([(i, j, k) for k in (0, 1) for j in (0, 1) for i in (0, 1)], np.float32)
    edges = [(0, 1), (2, 3), (4, 5), (6, 7), (0, 2), (1, 3), (4, 6), (5, 7), (0, 4), (1, 5), (2, 6), (3, 7)]
    acc = np.zeros((n_cells, 3), np.float32)
    cnt = np.zeros(n_cells, np.float32)
    vals = [x[ci] for x in c]
    for e0, e1 in edges:
        v0, v1 = vals[e0], vals[e1]
        cross = (v0 < 0) != (v1 < 0)
        t = np.where(cross, v0 / np.where(cross, v0 - v1, 1.0), 0.0)
        p = offs[e0][None, :] + (offs[e1] - offs[e0])[None, :] * t[:, None]
        acc += p * cross[:, None]
        cnt += cross
    local = acc / np.maximum(cnt, 1)[:, None]
    verts = (np.stack(ci, axis=1).astype(np.float32) + local) * step + np.asarray(origin, np.float32)

    # one quad per sign-changing grid edge, joining the 4 cells around it
    quads = []
    # edges along x between (i,j,k) and (i+1,j,k): cells (i, j-1..j, k-1..k)
    for axis in range(3):
        sl0 = [slice(None)] * 3
        sl1 = [slice(None)] * 3
        sl0[axis] = slice(0, -1)
        sl1[axis] = slice(1, None)
        a_in = inside[tuple(sl0)]
        b_in = inside[tuple(sl1)]
        flip = a_in & ~b_in    # inside -> outside along +axis: normal points +axis
        flop = ~a_in & b_in
        u, w = [d for d in range(3) if d != axis]
        for mask, orient in ((flip, 1), (flop, -1)):
            idx = np.nonzero(mask)
            # need the edge not on the boundary in u/w directions (cells u-1 and w-1 exist)
            ok = (idx[u] >= 1) & (idx[w] >= 1) & (idx[u] < f.shape[u] - 1) & (idx[w] < f.shape[w] - 1)
            idx = tuple(x[ok] for x in idx)
            if len(idx[0]) == 0:
                continue

            def cell(du, dw):
                p = list(idx)
                p[u] = p[u] - du
                p[w] = p[w] - dw
                return cell_idx[tuple(p)]
            q = np.stack([cell(1, 1), cell(0, 1), cell(0, 0), cell(1, 0)], axis=1)
            # winding: (u, w, axis) right-handed ordering
            rh = (axis, u, w) in ((0, 1, 2), (1, 2, 0), (2, 0, 1))
            if (orient == 1) != rh:
                q = q[:, ::-1]
            quads.append(q)
    quads = np.concatenate(quads, axis=0) if quads else np.zeros((0, 4), np.int64)
    quads = quads[(quads >= 0).all(axis=1)]

    # light Laplacian relaxation (keeps vertices inside their cells' neighbourhood)
    for _ in range(relax):
        nb = np.zeros_like(verts)
        deg = np.zeros(len(verts), np.float32)
        for a_, b_ in ((0, 1), (1, 2), (2, 3), (3, 0)):
            np.add.at(nb, quads[:, a_], verts[quads[:, b_]])
            np.add.at(nb, quads[:, b_], verts[quads[:, a_]])
            np.add.at(deg, quads[:, a_], 1)
            np.add.at(deg, quads[:, b_], 1)
        avg = nb / np.maximum(deg, 1)[:, None]
        verts = verts * 0.5 + avg * 0.5
    return verts, quads


def sample(fn, lo, hi, step, chunk_z=8):
    """Evaluate fn(P[..., 3]) on a regular grid, in z-chunks to bound memory."""
    lo = np.asarray(lo, np.float32)
    n = np.ceil((np.asarray(hi, np.float32) - lo) / step).astype(int) + 1
    xs = lo[0] + np.arange(n[0], dtype=np.float32) * step
    ys = lo[1] + np.arange(n[1], dtype=np.float32) * step
    zs = lo[2] + np.arange(n[2], dtype=np.float32) * step
    out = np.empty(tuple(n), np.float32)
    X, Y = np.meshgrid(xs, ys, indexing="ij")
    for k0 in range(0, n[2], chunk_z):
        zz = zs[k0:k0 + chunk_z]
        P = np.empty((n[0], n[1], len(zz), 3), np.float32)
        P[..., 0] = X[..., None]
        P[..., 1] = Y[..., None]
        P[..., 2] = zz[None, None, :]
        out[:, :, k0:k0 + len(zz)] = fn(P)
    return out, lo
