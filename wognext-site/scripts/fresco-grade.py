"""Grade the fresco's colour cut-out for the hover reveal (src/figures/HandsCanvas.tsx, the fresco window).

usage: python3 -I scripts/fresco-grade.py <cut-out.png> <out.webp> [preview.png]
The photo's varnish lays a yellow-green cast over everything, so the arm read as an olive stain (the art
director). This white-balances it on the plaster around the arm (pixels outside the cut-out that are light
and not the blue sky), which goes to a warm off-white; then lifts saturation moderately so the flesh sits in
Michelangelo's warm range (cream highlights, peach to terracotta mid-tones, warm umber shadows), and adds a
gentle S-curve so the arm keeps its light and shadow. The alpha is the cut-out's own.
"""
import sys
import numpy as np
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
im = np.asarray(Image.open(src).convert("RGBA"), np.float32) / 255
rgb, a = im[..., :3], im[..., 3]
lum = rgb @ np.array([0.2126, 0.7152, 0.0722])
plaster = (a < 0.05) & (lum > 0.55) & (rgb[..., 2] < rgb[..., 0])  # light, and warmer than the sky
mean = rgb[plaster].mean(0)
target = np.array([0.95, 0.915, 0.86])  # a warm off-white
g = rgb * (target / mean)
# the cast is strongest in the shadows (olive umber): turn each pixel's hue toward the warm side, about 25
# degrees in the deepest shadow down to 3 in the highlights (cream, not pink), then a moderate saturation lift
from matplotlib.colors import hsv_to_rgb, rgb_to_hsv
hsv = rgb_to_hsv(np.clip(g, 0, 1))
gl = np.clip(g @ np.array([0.2126, 0.7152, 0.0722]), 0, 1)
hsv[..., 0] = np.mod(hsv[..., 0] - (0.008 + 0.055 * (1 - gl) ** 1.3), 1.0)
hsv[..., 1] = np.clip(hsv[..., 1] * 1.15, 0, 1)
g = hsv_to_rgb(hsv)
# a gentle S-curve on the light, so the arm stays round
g = np.clip(g, 0, 1)
g = g + 0.18 * (g * g * (3 - 2 * g) - g)
g = np.clip(g, 0, 1)
outim = np.concatenate([g, a[..., None]], -1)
Image.fromarray((outim * 255 + 0.5).astype(np.uint8), "RGBA").save(out, "WEBP", quality=84, method=6, alpha_quality=90)
print("plaster mean", np.round(mean, 3), "gains", np.round(target / mean, 3))
if len(sys.argv) > 3:
    # before and after at the wrist, the forearm and the fingers, on the page's paper
    paper = np.array([0.953, 0.949, 0.933])
    def on_paper(c):
        return c * a[..., None] + paper * (1 - a[..., None])
    H, W = a.shape
    boxes = [(int(W * 0.66), int(H * 0.0), int(W * 0.86), int(H * 0.6)), (int(W * 0.30), int(H * 0.25), int(W * 0.50), int(H * 0.85)), (int(W * 0.83), int(H * 0.2), W, int(H * 0.9))]
    rows = []
    for x0, y0, x1, y1 in boxes:
        before = on_paper(rgb)[y0:y1, x0:x1]
        after = on_paper(g)[y0:y1, x0:x1]
        pad = np.ones((before.shape[0], 12, 3))
        rows.append(np.concatenate([before, pad, after], 1))
    w = max(r.shape[1] for r in rows)
    rows = [np.pad(r, ((0, 12), (0, w - r.shape[1]), (0, 0)), constant_values=1) for r in rows]
    Image.fromarray((np.concatenate(rows, 0) * 255).astype(np.uint8)).save(sys.argv[3])
