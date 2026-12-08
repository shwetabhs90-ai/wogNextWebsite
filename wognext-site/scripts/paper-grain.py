"""
The paper's grain as one seamless tile (public/media/paper-grain.webp): crisp cotton, the same in every direction.

The sheet is cool and new, never aged (docs/notes/neon-plate.md, 3.1). The tile is an alpha mask, 256 px laid at
256 CSS px: band-limited noise with nothing larger than about 24 px, so no blotches and no visible repeat. The page
lays it as a mask over a layer of ink at --grain-opacity (tokens.css), so the negative's light ink makes it light.
The hero canvas samples the same file at the same opacity, so the hero and the page are one sheet.

Four alpha levels keep it near 10 KB; at 3 % opacity one level is under 1 % of the paper's tone.

Usage: python3 -I scripts/paper-grain.py
"""

import os
import subprocess
import tempfile

import numpy as np
from PIL import Image

N = 256
LEVELS = 4
rng = np.random.default_rng(20261209)
fy = np.fft.fftfreq(N)[:, None]
fx = np.fft.fftfreq(N)[None, :]
r = np.sqrt(fx**2 + fy**2)


def band(blur_px, largest_px):
    """Periodic noise blurred by blur_px, with features larger than about largest_px removed."""
    lowpass = np.exp(-2 * (np.pi * r * blur_px) ** 2)
    highpass = 1 - np.exp(-8 * (r * largest_px) ** 2)
    n = np.real(np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N))) * lowpass * highpass))
    return n / n.std()


n = 0.8 * band(0.55, 12) + 0.35 * band(1.6, 24)  # a fine tooth and a softer one
n = (n - n.mean()) / n.std()
a = np.clip(0.5 + n / 6, 0, 1)  # three deviations each way span the mask
alpha = np.rint(np.rint(a * (LEVELS - 1)) / (LEVELS - 1) * 255).astype(np.uint8)

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "media", "paper-grain.webp")
with tempfile.TemporaryDirectory() as tmp:
    png = os.path.join(tmp, "grain.png")
    Image.fromarray(np.stack([np.zeros_like(alpha), alpha], -1), "LA").save(png)
    subprocess.run(["cwebp", "-quiet", "-lossless", "-z", "9", "-exact", png, "-o", out], check=True)
print(f"{out}: {os.path.getsize(out)} bytes")
