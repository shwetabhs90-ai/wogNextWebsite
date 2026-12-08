"""The X-ray's blurred silhouette and a blurred copy of its structure, for the machine's generation
(src/figures/HandsCanvas.tsx), which denoises coarse to fine through them into the frame itself.

usage: python3 -I scripts/film-mask.py <film-frame-0.jpg> <out.png> <film-display-width-css>
R is the film's ink on its first frame, blurred so it thins to nothing about 80 CSS px beyond the hand
(at that display width): where the grain may be. G is the same ink blurred by 8 CSS px: the hand's
structure as blurred blobs. Saved small: the shader filters it.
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
rg = np.stack([soft, mid, np.zeros_like(soft)], -1)
small = Image.fromarray((rg * 255 + 0.5).astype(np.uint8), "RGB").resize((W // 4, H // 4), Image.LANCZOS)
small.save(out)
print("ok", small.size)
