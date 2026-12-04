"""Additional seeded, tileable textures for the open-space museum (no third-party data).

Reuses the FFT-periodic noise from ../hall/textures.py. Outputs JPEG into
app/blender/textures/ alongside the Hall textures.
"""
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "hall"))
from textures import (hex_rgb, mix, normal_from_height, periodic_noise, save_png_rgb,  # noqa: E402
                      smoothstep)


def polished_dark_stone(n=1024):
    """Deep green-black stone (Charcoal #17221D family) with sparse pale veins; satin polish."""
    base = periodic_noise(n, beta=2.6, seed=701, lowcut=2.0)
    fine = periodic_noise(n, beta=1.2, seed=702, lowcut=24.0)
    warp = periodic_noise(n, beta=3.2, seed=703, stretch=(1.0, 2.2), lowcut=1.5)
    vein = np.abs(np.sin((warp * 9.0 + base * 2.0) * np.pi))
    vein = 1.0 - smoothstep(0.0, 0.045, vein)
    vein *= smoothstep(0.45, 0.75, periodic_noise(n, beta=3.0, seed=704, lowcut=1.0))
    c = mix(hex_rgb("#141C18"), hex_rgb("#1F2D26"), base)
    c = mix(c, hex_rgb("#0E1411"), fine * 0.35)
    c = mix(c, hex_rgb("#8E9A8F"), vein * 0.55)
    h = fine * 0.3 + vein * 0.15
    return np.clip(c, 0, 1), normal_from_height(h, 0.8)


def lime_plaster(n=1024):
    """Warm hand-trowelled lime plaster for the membrane and columns (Ivory #F4EFE4 family)."""
    broad = periodic_noise(n, beta=3.0, seed=711, lowcut=1.0)
    trowel = periodic_noise(n, beta=2.2, seed=712, stretch=(1.0, 0.45), lowcut=3.0)
    grain = periodic_noise(n, beta=0.9, seed=713, lowcut=40.0)
    c = mix(hex_rgb("#EDE5D6"), hex_rgb("#F6F1E6"), broad)
    c = mix(c, hex_rgb("#E2D7C3"), smoothstep(0.55, 0.9, trowel) * 0.45)
    c = c * (0.97 + 0.06 * grain[..., None])
    h = trowel * 0.6 + grain * 0.25
    return np.clip(c, 0, 1), normal_from_height(h, 1.6)


def brushed_bronze(n=512):
    """Brushed bronze: long anisotropic streaks along u, subtle colour drift."""
    streak = periodic_noise(n, beta=1.6, seed=721, stretch=(0.04, 1.0), lowcut=8.0)
    drift = periodic_noise(n, beta=3.0, seed=722, lowcut=1.0)
    c = mix(hex_rgb("#7A5A33"), hex_rgb("#9C7A4A"), drift)
    c = c * (0.9 + 0.2 * streak[..., None])
    return np.clip(c, 0, 1), normal_from_height(streak, 1.2)


RECIPES = {
    "polished_dark_stone": (polished_dark_stone, 1024),
    "lime_plaster": (lime_plaster, 1024),
    "brushed_bronze": (brushed_bronze, 512),
}


def generate(out_dir):
    os.makedirs(out_dir, exist_ok=True)
    written = []
    for name, (fn, size) in RECIPES.items():
        color, normal = fn(size)
        p = os.path.join(out_dir, f"T_{name}_color.jpg")
        save_png_rgb(p, color)
        written.append(p)
        p = os.path.join(out_dir, f"T_{name}_normal.jpg")
        step = max(1, size // 512)
        save_png_rgb(p, normal[::step, ::step], quality=92)
        written.append(p)
    return written
