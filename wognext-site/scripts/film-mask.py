"""The X-ray's blurred silhouette, for the machine's generation (src/figures/HandsCanvas.tsx).

usage: python3 -I scripts/film-mask.py <film-frame-0.jpg> <out.png> <film-display-width-css>
The churn of the mosaic covers only where the hand and arm will be: R is the film's ink on its first
frame, blurred so it thins to nothing about 80 CSS px beyond the hand (at that display width). Saved
small: the shader filters it.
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
small = Image.fromarray((soft * 255 + 0.5).astype(np.uint8), "L").resize((W // 8, H // 8), Image.LANCZOS)
small.save(out)
print("ok", small.size)
