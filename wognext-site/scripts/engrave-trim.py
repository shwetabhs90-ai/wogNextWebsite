"""Clear what the engraving shader never reads outside Adam's silhouette, so the textures compress smaller.

usage: python3 -I scripts/engrave-trim.py <prefix>   (e.g. public/media/adam-arm, after scripts/engrave-bake.py)
Rewrites <prefix>-tone.webp, <prefix>-flow.webp, <prefix>-tone-sm.webp and <prefix>-flow-sm.webp, where they exist,
as lossless WebP. Inside the silhouette and a margin around it every texel is kept exactly.

The bake carries each field outward from the arm (nearest inside value), so the paper around him is full of
streaks that cost bytes but are never seen. What the shader reads (src/figures/engrave.ts, HandsCanvas.tsx):
- tone B, the signed distance: everywhere (the contour and the cover); kept whole.
- tone R, the darkness: inside, plus its light normal 2.5 CSS px out; kept to 8 texels at full size.
- tone G, the geodesic distance the hover paints along: wherever the fresco cut-out (adam-arm.webp) has any
  alpha, which reaches at most 11.4 texels past the silhouette; kept to 14.
- flow R, G, B: only under the engraving's lines, which are cut by the cover at the silhouette; kept to 6.
Margins are in texels of each texture. The -sm textures (half size, for phones) keep the same counts, which
is twice the distance on the arm: with half the margin, a few phone pixels at a fingertip changed.
"""
import os
import subprocess
import sys

import cv2
import numpy as np
from scipy.ndimage import distance_transform_edt

prefix = sys.argv[1]
KEEP = {"tone": {0: 8, 1: 14}, "flow": {0: 6, 1: 6, 2: 6}}  # channel (R=0) -> texels kept past the silhouette

def load(path):
    out = path[:-5] + ".trim.png"
    subprocess.run(["dwebp", "-quiet", path, "-o", out], check=True)
    im = cv2.imread(out)[..., ::-1].copy()
    os.remove(out)
    return im

def save(im, path):
    tmp = path[:-5] + ".trim.png"
    cv2.imwrite(tmp, im[..., ::-1])
    subprocess.run(["cwebp", "-quiet", "-lossless", "-z", "9", "-exact", "-metadata", "none", tmp, "-o", path], check=True)
    os.remove(tmp)

for suffix in ("", "-sm"):
    tone_path = f"{prefix}-tone{suffix}.webp"
    if not os.path.exists(tone_path):
        continue
    tone = load(tone_path)
    outside = distance_transform_edt(tone[..., 2] >= 128)  # texels past the silhouette (B >= 0.5 is outside)
    for name in ("tone", "flow"):
        path = f"{prefix}-{name}{suffix}.webp"
        if not os.path.exists(path):
            continue
        im = tone if name == "tone" else load(path)
        before = os.path.getsize(path)
        for ch, keep in KEEP[name].items():
            far = outside > keep
            im[..., ch][far] = 0
        save(im, path)
        print(f"{path}: {before // 1024} KB -> {os.path.getsize(path) // 1024} KB")
