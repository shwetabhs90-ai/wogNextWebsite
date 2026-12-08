"""The X-ray's blurred silhouette and a blurred copy of its structure, for the machine's generation
(src/figures/HandsCanvas.tsx), which denoises coarse to fine through them into the frame itself.

usage: python3 -I scripts/film-mask.py <film-frame-0.jpg> <out.png> <film-display-width-css>
R is the film's ink on its first frame, blurred so it thins to nothing about 80 CSS px beyond the hand
(at that display width). G is the same ink blurred by 8 CSS px: the hand's structure as blurred blobs.
B is the ink blurred by 40 px at the frame's own size (about 15 CSS px): a haze that keeps the hand's
shape, which is where the generation's grain may be from its first frame, so it never fills the film's
rectangle (the owner: "formed from a rectangle instead of mirroring the hand shape"). Saved small: the
shader filters it.
"""
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

src, out, display_w = sys.argv[1], sys.argv[2], float(sys.argv[3])
im = np.asarray(Image.open(src).convert("RGB"), np.float32) / 255
H, W = im.shape[:2]
ink = 1 - im.min(axis=2)                      # ink and red alike, on white
ink = np.clip((ink - 0.04) / 0.2, 0, 1)       # the hand, not the paper's noise
px = W / display_w                            # image px per CSS px
# a 35 CSS px gaussian: dense over the hand, about 0 by 80 px beyond it; the arm keeps its density at
# the right edge (nearest), so nothing ends in a straight line there
soft = gaussian_filter(ink, 35 * px, mode="nearest")
soft = np.clip(soft / max(np.percentile(soft, 99), 1e-6), 0, 1) ** 0.8
mid = gaussian_filter(ink, 8 * px, mode="nearest")
mid = np.clip(mid / max(np.percentile(mid, 99.5), 1e-6), 0, 1)
haze = gaussian_filter(ink, 40, mode="nearest")
haze = np.clip(haze / max(np.percentile(haze, 99), 1e-6), 0, 1) ** 0.9
rg = np.stack([soft, mid, haze], -1)
small = Image.fromarray((rg * 255 + 0.5).astype(np.uint8), "RGB").resize((W // 8, H // 8), Image.LANCZOS)  # 270 x 108 from the 2160 frame: the blurs span many texels
small.save(out)
# what the page loads: the same pixels as lossless WebP (8586b58)
if out.endswith(".png"):
    small.save(out[:-4] + ".webp", "WEBP", lossless=True, exact=True, method=6)
print("ok", small.size)
