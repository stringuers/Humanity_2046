"""Procedural, seamlessly tileable material textures for HUMANITY 2046.

Every texture is generated from fixed seeds with numpy (bundled with Blender),
so the output is reproducible and carries no third-party licence. Periodicity
comes from FFT-filtered noise: noise synthesised in the frequency domain wraps
perfectly at the tile borders.

Run standalone inside Blender:
    Blender -b --factory-startup --python textures.py -- <output_dir>
"""
import os
import sys

import numpy as np


def _freq(n):
    f = np.fft.fftfreq(n) * n
    return np.meshgrid(f, f, indexing="xy")


def periodic_noise(n, beta=2.0, seed=0, stretch=(1.0, 1.0), lowcut=1.0):
    """Fractal noise in [0, 1] that tiles. stretch=(sx, sy): features elongate along x by sx, along y by sy."""
    rng = np.random.default_rng(seed)
    fx, fy = _freq(n)
    f = np.sqrt((fx * stretch[0]) ** 2 + (fy * stretch[1]) ** 2)
    f[0, 0] = 1.0
    amp = 1.0 / np.maximum(f, lowcut) ** (beta / 2.0)
    amp[0, 0] = 0.0
    spec = amp * (rng.normal(size=(n, n)) + 1j * rng.normal(size=(n, n)))
    out = np.real(np.fft.ifft2(spec))
    out -= out.min()
    return out / max(out.max(), 1e-9)


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def hex_rgb(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)])


def mix(a, b, t):
    t = t[..., None]
    return a * (1 - t) + b * t


def normal_from_height(h, strength):
    """Tangent-space (OpenGL/glTF, +Y up) normal map from a periodic height field."""
    dx = (np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1)) * 0.5
    dy = (np.roll(h, -1, axis=0) - np.roll(h, 1, axis=0)) * 0.5
    nx, ny, nz = -dx * strength, dy * strength, np.ones_like(h)
    length = np.sqrt(nx * nx + ny * ny + nz * nz)
    return np.stack([nx / length, ny / length, nz / length], axis=-1) * 0.5 + 0.5


def grid(n):
    v = np.arange(n) / n
    return np.meshgrid(v, v, indexing="xy")


# --------------------------------------------------------------------------- recipes

def travertine(n=1024):
    x, y = grid(n)
    bands = periodic_noise(n, 2.6, 11, stretch=(9.0, 1.0))
    mottling = periodic_noise(n, 2.2, 12)
    pores_field = periodic_noise(n, 1.1, 13, stretch=(5.0, 1.0), lowcut=6)
    pores = smoothstep(0.80, 0.90, pores_field)
    fine = periodic_noise(n, 0.9, 14, lowcut=40)
    base = mix(hex_rgb("#E6DCC8"), hex_rgb("#D3C3A5"), smoothstep(0.25, 0.85, bands))
    base = mix(base, hex_rgb("#EFE8DA"), smoothstep(0.55, 0.95, mottling) * 0.55)
    base = mix(base, hex_rgb("#A89676"), pores * 0.75)
    base *= (0.97 + 0.06 * fine)[..., None]
    # Honed slabs: subtle joint lines every half tile.
    joints = np.maximum(smoothstep(0.996, 1.0, np.abs(np.cos(np.pi * 2 * y))),
                        smoothstep(0.997, 1.0, np.abs(np.cos(np.pi * (x + 0.25 * (y > 0.5))))))
    base = mix(base, hex_rgb("#A99A7E"), joints * 0.32)
    height = 0.6 * bands + 0.25 * fine - 1.4 * pores - 0.5 * joints
    return np.clip(base, 0, 1), normal_from_height(height, 2.2)


def limestone(n=1024):
    soft = periodic_noise(n, 2.4, 21)
    speck = periodic_noise(n, 0.6, 22, lowcut=60)
    fossils = smoothstep(0.86, 0.95, periodic_noise(n, 1.2, 23, lowcut=10))
    base = mix(hex_rgb("#F2ECE0"), hex_rgb("#E2D8C6"), smoothstep(0.3, 0.9, soft))
    base = mix(base, hex_rgb("#CDBFA6"), fossils * 0.45)
    base *= (0.975 + 0.05 * speck)[..., None]
    height = 0.5 * soft + 0.5 * speck - 0.6 * fossils
    return np.clip(base, 0, 1), normal_from_height(height, 1.6)


def verde_marble(n=1024):
    x, y = grid(n)
    turb = periodic_noise(n, 3.6, 31)
    turb2 = periodic_noise(n, 3.4, 32)
    cloud = periodic_noise(n, 2.5, 33)
    # Integer wave vectors keep the veins periodic across tile borders.
    phase1 = 2 * np.pi * (1 * x + 1 * y) + 9.0 * turb
    phase2 = 2 * np.pi * (-1 * x + 2 * y) + 8.0 * turb2
    vein1 = 1 - smoothstep(0.0, 0.16, np.abs(np.sin(phase1)))
    vein2 = 1 - smoothstep(0.0, 0.07, np.abs(np.sin(phase2)))
    base = mix(hex_rgb("#12301F"), hex_rgb("#1E4A37"), smoothstep(0.2, 0.9, cloud))
    base = mix(base, hex_rgb("#3C6F57"), vein1 * 0.7)
    base = mix(base, hex_rgb("#D9D2C2"), vein2 * 0.9)
    base = mix(base, hex_rgb("#C4A46C"), vein1 * smoothstep(0.5, 0.8, turb2) * 0.8)
    return np.clip(base, 0, 1)


def oak(n=1024):
    x, y = grid(n)
    grain = periodic_noise(n, 1.4, 41, stretch=(1.0, 30.0), lowcut=6)
    warp = periodic_noise(n, 2.6, 42, stretch=(1.0, 4.0))
    rings = 0.5 + 0.5 * np.sin(2 * np.pi * (5 * x) + 9.0 * warp)
    rings = smoothstep(0.55, 1.0, rings)  # thin latewood lines, broad earlywood
    flecks = smoothstep(0.84, 0.94, periodic_noise(n, 1.0, 43, stretch=(1.0, 6.0), lowcut=20))
    tone = periodic_noise(n, 2.4, 44)
    base = mix(hex_rgb("#C29A6B"), hex_rgb("#AA8257"), smoothstep(0.2, 0.9, tone))
    base = mix(base, hex_rgb("#8A6441"), rings * 0.45)
    base = mix(base, hex_rgb("#7D5A3A"), smoothstep(0.5, 1.0, grain) * 0.35)
    base = mix(base, hex_rgb("#D4B48C"), flecks * 0.25)
    height = 0.4 * rings + 0.8 * grain
    return np.clip(base, 0, 1), normal_from_height(height, 1.2)


def moss(n=512):
    clumps = periodic_noise(n, 2.2, 51)
    fine = periodic_noise(n, 0.9, 52, lowcut=30)
    blades = periodic_noise(n, 1.2, 53, stretch=(1.0, 3.0), lowcut=20)
    base = mix(hex_rgb("#26402D"), hex_rgb("#4E6E3F"), smoothstep(0.3, 0.85, clumps))
    base = mix(base, hex_rgb("#7C8F52"), smoothstep(0.7, 0.95, fine) * 0.5)
    base *= (0.85 + 0.3 * blades)[..., None]
    height = 1.2 * clumps + 0.6 * fine + 0.4 * blades
    return np.clip(base, 0, 1), normal_from_height(height, 4.0)


def reeded_glass_normal(n=512, reeds=16):
    x, _ = grid(n)
    profile = np.sin(np.pi * ((x * reeds) % 1.0))  # rounded vertical reeds
    return normal_from_height(profile * 3.0, 2.0)


RECIPES = {
    # name: (generator, color size, has normal)
    "travertine": (travertine, 1024),
    "limestone": (limestone, 1024),
    "verde_marble": (verde_marble, 1024),
    "oak": (oak, 512),
    "moss": (moss, 512),
}


def save_png_rgb(path, rgb, quality=None):
    """Write via Blender image API (no PIL needed). JPEG keeps GLBs compact."""
    import bpy
    n_h, n_w = rgb.shape[:2]
    name = os.path.basename(path)
    img = bpy.data.images.new(name, width=n_w, height=n_h, alpha=False)
    rgba = np.concatenate([rgb, np.ones((n_h, n_w, 1))], axis=-1)
    # Blender images are bottom-up; flip so the file matches the array orientation.
    img.pixels.foreach_set(np.ascontiguousarray(rgba[::-1]).astype(np.float32).ravel())
    img.filepath_raw = path
    img.file_format = "JPEG"
    # Image.save writes the stored bytes directly (no view transform applied).
    img.save(filepath=path, quality=quality or 88)
    bpy.data.images.remove(img)


def generate_all(out_dir):
    os.makedirs(out_dir, exist_ok=True)
    written = []
    for name, (fn, size) in RECIPES.items():
        result = fn(size)
        color, normal = (result if isinstance(result, tuple) else (result, None))
        p = os.path.join(out_dir, f"T_{name}_color.jpg")
        save_png_rgb(p, color)
        written.append(p)
        if normal is not None:
            p = os.path.join(out_dir, f"T_{name}_normal.jpg")
            nsize = 256 if name == "moss" else 512
            step = size // nsize
            save_png_rgb(p, normal[::step, ::step], quality=92)
            written.append(p)
    p = os.path.join(out_dir, "T_reeded_glass_normal.jpg")
    save_png_rgb(p, reeded_glass_normal(), quality=92)
    written.append(p)
    return written


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    target = argv[0] if argv else os.path.join(os.path.dirname(__file__), "..", "..", "textures")
    for f in generate_all(os.path.abspath(target)):
        print("TEXTURE", f, os.path.getsize(f))
