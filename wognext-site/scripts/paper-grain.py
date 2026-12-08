"""
The paper's grain as one small seamless tile (public/media/paper-grain.png), for the whole page.

It is the grain the hero canvas drew, made periodic: one value per 1.25 CSS px cell, and a faint fibre, longer
across than down, in ink at about 3.5 % at most. The tile is 128 px and is laid at
160 CSS px, so one of its pixels is one grain cell.

Stored as how much darker than the paper each pixel is, in 255ths (0 to 8): the page lays it with
`background-blend-mode: difference` on light paper (paper minus the grain) and `screen` on the negative's dark
plate (paper plus the grain). The hero canvas samples the same file and decodes it back to ink coverage, so the
hero and the rest of the page are one sheet.

Usage: python3 -I scripts/paper-grain.py
"""

import os

import numpy as np
from PIL import Image

N = 128  # tile pixels
CELL = 1.25  # CSS px per pixel: the tile is laid at 160 CSS px
STRENGTH = 0.035  # the shader's paper(): ink coverage at most
INK_GAP = 0.88  # the paper's distance to the ink (light theme), so stored values are what the paper loses
rng = np.random.default_rng(20261209)


def value_noise(fx, fy, cells_x, cells_y, seed):
    """Periodic value noise with smoothstep fade, cells_x by cells_y lattice cells across the tile."""
    lattice = np.random.default_rng(seed).random((cells_y, cells_x))
    x, y = fx * cells_x, fy * cells_y
    ix, iy = np.floor(x).astype(int), np.floor(y).astype(int)
    tx, ty = x - ix, y - iy
    tx, ty = tx * tx * (3 - 2 * tx), ty * ty * (3 - 2 * ty)
    ix0, iy0 = ix % cells_x, iy % cells_y
    ix1, iy1 = (ix + 1) % cells_x, (iy + 1) % cells_y
    a = lattice[iy0, ix0] * (1 - tx) + lattice[iy0, ix1] * tx
    b = lattice[iy1, ix0] * (1 - tx) + lattice[iy1, ix1] * tx
    return a * (1 - ty) + b * ty


# pixel centres as a fraction of the tile
f = (np.arange(N) + 0.5) / N
fx, fy = np.meshgrid(f, f)
grain = rng.random((N, N))
# Short fibres, about 12 px long and 4 px apart, crossed with a finer one. The hero's old fibre ran about 80 px,
# which in a 160 px tile repeats twice across and shows as a pattern; nothing here is large enough to show the
# repeat. Whole cells per tile, so the edges meet.
fibre = value_noise(fx, fy, 13, 37, 1) * value_noise(fx, fy, 23, 144, 2)
g = STRENGTH * np.clip(0.55 * grain + 0.9 * fibre - 0.2, 0, 1)
v = np.rint(g * INK_GAP * 255).astype(np.uint8)

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "media", "paper-grain.png")
Image.fromarray(v, "L").save(out, optimize=True)
print(f"{out}: {os.path.getsize(out)} bytes, values {v.min()}..{v.max()}, mean {v.mean():.2f}")
