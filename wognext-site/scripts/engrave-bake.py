"""Bake what the engraving shader reads, from a cut-out PNG (DIRECTION.md, Hero: Adam's hand is an engraving).

usage: python3 -I scripts/engrave-bake.py <cut-out.png> <out-prefix> <display-width-css> [wrist-x-share]
Writes:
  <out-prefix>-tone.png      at 1x: R = darkness, G = the inner contours (finger gaps, creases), B = signed
                             distance to the silhouette.
  <out-prefix>-flow.png      at 1x: the direction the lines run. R, G = cos and sin of 2 pi d / FLOW_PERIOD, where d is
                             the geodesic distance from the shoulder inside the silhouette, smoothed; B = how far the
                             rings spread apart there (|grad d|, 0.2 to 1). The shader draws a line where the phase
                             crosses zero, so the lines ring the arm and curve into each finger.
                             The shader draws from these two.
  <out-prefix>-engrave.webp  at 2x, lossless: the engraving at rest (lit from the top-left), for reduced
                             motion and browsers without WebGL, as drawn at <display-width-css> on a 2x screen.

Darkness changes only over form-scale distances (edge-aware smoothing that keeps the finger shadows, normalised to
the hand's own range, then a gentle S-curve), so a line can swell with the form but never fray with
the JPEG grain. The contour comes from the silhouette smoothed and cut at one half, as a distance
field, so the shader draws it as one clean line.
The lines follow the form (docs/EDIT-1.md, fix 1; prototype art/scripts/engrave-flow-proto.py): they are
iso-lines of the distance from the shoulder measured inside the arm, so they cross the forearm in rings and
bend into each finger. The phase is stored instead of the distance so it survives 8-bit texels and bilinear
filtering; the shader multiplies it by a whole number of rings, so any line spacing stays continuous.
The shader in src/figures/engrave.ts matches the rest state drawn here.
"""
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter
import cv2
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra

src, pre, display_w = sys.argv[1], sys.argv[2], float(sys.argv[3])
WRIST = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0  # the wrist's x share: the tone falls off to its left
INK = np.array([0x12, 0x14, 0x17], np.float32) / 255
SDF_RANGE = 24.0  # px at 1x: the distance field covers this far each side of the silhouette (engrave.ts)
FLOW_PERIOD = 48.0  # px at 1x: one turn of the stored phase (engrave.ts, FLOW_PERIOD)
SMOOTH = 20.0  # px at 1x: the distance field is smoothed three times inside the shape at a third of this

im = Image.open(src).convert("RGBA")
W, H = im.size
a = np.asarray(im, np.float32) / 255
rgb, alpha = a[..., :3], a[..., 3]
lum = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]

# The silhouette: smoothed, then cut at one half, so its edge is a clean curve.
shape = gaussian_filter(alpha, 0.0015 * W) > 0.5
sdf = distance_transform_edt(~shape) - distance_transform_edt(shape)  # px, positive outside

# Tone at form scale. Blur only what is inside (normalised convolution), so the rim keeps its own tone.
import os
# Default: three edge-aware passes (tone step 0.08, reach 0.6 % of the width), softened by a 0.4 % blur.
# A plain blur of 1.5 % (TONE=gauss:0.015) also removes the grain but melts the fingers into one shadow.
mode = os.environ.get("TONE", "bil:0.08,0.006,3,0.004")
kind, _, amt = mode.partition(":")
def smooth(x, sigma):
    w = gaussian_filter(shape.astype(np.float32), sigma)
    return gaussian_filter(x * shape, sigma) / np.maximum(w, 1e-4)
if kind == "gauss":
    lum = smooth(lum, float(amt) * W)
else:  # edge-aware: bilateral passes remove grain but keep the edges of form (finger shadows)
    sc, ss, n, post = (float(v) for v in amt.split(","))
    x = np.where(shape, lum, smooth(lum, 0.01 * W)).astype(np.float32)
    for _ in range(int(n)):
        x = cv2.bilateralFilter(x, -1, sc, ss * W)
    lum = smooth(x, post * W)
lo, hi = np.percentile(lum[shape], 3), np.percentile(lum[shape], 97)
dark = np.clip((hi - lum) / (hi - lo), 0, 1) ** 1.1
dark = dark + 0.35 * (dark * dark * (3 - 2 * dark) - dark)  # a gentle S-curve

# The inner contours: the tone's own edges (finger gaps, creases), drawn as thin lines inside the arm.
e = cv2.Canny((np.clip(lum, 0, 1) * 255).astype(np.uint8), 30, 70)
e = cv2.dilate(e, np.ones((2, 2), np.uint8)).astype(np.float32) / 255
inner = np.clip(gaussian_filter(e, 0.7) * 1.6 * shape * (distance_transform_edt(shape) > 3), 0, 1)
tone = np.stack([dark, inner, np.clip(0.5 + sdf / (2 * SDF_RANGE), 0, 1)], -1)
Image.fromarray((tone * 255 + 0.5).astype(np.uint8), "RGB").save(pre + "-tone.png")

# The flow: geodesic distance from the shoulder (the left edge), inside the silhouette, at half resolution.
s = 2
sm = np.asarray(Image.fromarray(shape.astype(np.uint8)).resize((W // s, H // s), Image.NEAREST)).astype(bool)
h, w = sm.shape
idx = -np.ones((h, w), np.int64)
ys, xs = np.nonzero(sm)
idx[ys, xs] = np.arange(len(ys))
rows, cols, vals = [], [], []
for dy, dx, c in [(0, 1, 1.0), (1, 0, 1.0), (1, 1, 2 ** 0.5), (1, -1, 2 ** 0.5)]:
    a_ = idx[0:h - dy, max(0, -dx):w - max(0, dx)]
    b_ = idx[dy:h, max(0, dx):w - max(0, -dx)]
    m = (a_ >= 0) & (b_ >= 0)
    rows.append(a_[m]); cols.append(b_[m]); vals.append(np.full(m.sum(), c))
G = coo_matrix((np.concatenate(vals), (np.concatenate(rows), np.concatenate(cols))), shape=(len(ys), len(ys))).tocsr()
srcs = idx[sm & (np.arange(w)[None, :] < 3)]
dist = dijkstra(G, directed=False, indices=srcs[srcs >= 0], min_only=True)
dist[~np.isfinite(dist)] = 0
geo = np.zeros((h, w), np.float32)
geo[ys, xs] = dist
_, (hy, hx) = distance_transform_edt(~sm, return_indices=True)
geo = geo[hy, hx]  # outside takes the nearest inside value, so the upsampling never blends in zeros
geo = np.asarray(Image.fromarray(geo, "F").resize((W, H), Image.BILINEAR)) * s
# Smooth three times so the rings curve gently. Each pass first carries the nearest inside value outward:
# the field then keeps rising to the very end of each finger, where a smoothing that only looked inside
# would pull the tip down and leave a bullseye of rings there.
_, (iy, ix) = distance_transform_edt(~shape, return_indices=True)
for _ in range(3):
    geo = gaussian_filter(geo[iy, ix], SMOOTH / 3)
geo = geo[iy, ix]
gy, gx = np.gradient(geo)
spread = np.clip(np.hypot(gx, gy), 0.2, 1.0)[iy, ix]  # < 1 where the rings spread apart
th = 2 * np.pi * geo / FLOW_PERIOD
flow = np.stack([0.5 + 0.5 * np.cos(th), 0.5 + 0.5 * np.sin(th), spread], -1)
Image.fromarray((flow * 255 + 0.5).astype(np.uint8), "RGB").save(pre + "-flow.png")

# The rest state, the same maths as the shader, from the saved 8-bit textures, at 2x for a display width on a
# 2x screen (3 CSS px lines).
S = 2
load = lambda f: np.asarray(Image.open(pre + f).convert("RGB"), np.float32) / 255
up = lambda x: np.asarray(Image.fromarray(x.astype(np.float32), "F").resize((W * S, H * S), Image.BILINEAR))
t8, f8 = load("-tone.png"), load("-flow.png")
dark2, inner2 = up(t8[..., 0]), up(t8[..., 1])
sdf2 = (up(t8[..., 2]) - 0.5) * 2 * SDF_RANGE * S  # 2x px
cx, cy, g2 = up(f8[..., 0]) * 2 - 1, up(f8[..., 1]) * 2 - 1, up(f8[..., 2])
Hs, Ws = dark2.shape
px = Ws / display_w  # image px per CSS px
yy, xx = np.mgrid[0:Hs, 0:Ws].astype(np.float32) / px  # CSS px
sdf_css = sdf2 / px
aa1 = 1 / px  # one image pixel, in CSS px
LINE_PERIOD = 6.0  # texture px (engrave.ts, rings()): at least 3 CSS px on a 2x screen
rings = max(1, round(FLOW_PERIOD / max(LINE_PERIOD, 3.0 * W / display_w)))

fw = lambda v: np.abs(np.gradient(v, axis=1)) + np.abs(np.gradient(v, axis=0))  # fwidth, per image pixel
r2 = np.maximum(cx * cx + cy * cy, 1e-4)
dth = (np.abs(cx * np.gradient(cy, axis=1) - cy * np.gradient(cx, axis=1)) + np.abs(cx * np.gradient(cy, axis=0) - cy * np.gradient(cx, axis=0))) / r2
u = rings * (np.arctan2(cy, cx) / (2 * np.pi) + 0.5)
uw = rings * dth / (2 * np.pi)


def lines(u, width, fwu):  # as the shader: a line thinner than a pixel fades with its width
    f = np.abs((u % 1.0) - 0.5) * 2
    aa = np.maximum(fwu * 2, 1e-4)
    return np.clip((width - f) / aa + 0.5, 0, 1) * np.clip(width / aa, 0, 1)


gyd, gxd = np.gradient(dark2)
n = np.stack([gxd * 40 * S, gyd * 40 * S, np.ones_like(dark2)], -1)
n /= np.linalg.norm(n, axis=-1, keepdims=True)
L = np.array([-0.55, -0.55, 0.63]); L /= np.linalg.norm(L)
lit = np.clip((n @ L - L[2]) * 2.5, -0.15, 0.15)
d = np.clip(dark2 * (1 - lit), 0, 1)
d = d * (0.7 + 0.3 * np.clip(xx / (WRIST * display_w), 0, 1))  # the arm leads the eye to the hand
LW = [float(v) for v in os.environ.get("LW", "0.12,0.5,0.55").split(",")]
wid = np.minimum(LW[0] + LW[1] * d, LW[2]) * g2  # keeps each line's width in px where the rings spread
ink = lines(u, wid, uw)
ink = np.maximum(ink, lines(u + 0.5, wid, uw) * np.clip((0.6 - g2) / 0.15, 0, 1))  # fill the wide gaps
cover2 = np.clip(0.5 - sdf_css / aa1, 0, 1)
contour = np.clip((0.625 - np.abs(sdf_css)) / aa1 + 0.5, 0, 1)
ink = np.maximum(np.maximum(ink, inner2 * 0.85) * cover2, contour) * 0.92
out = np.concatenate([np.broadcast_to(INK, ink.shape + (3,)), ink[..., None]], -1)
Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA").save(pre + "-engrave.webp", "WEBP", lossless=True, method=6)
print("ok", Ws, Hs, f"{px:.2f} image px per CSS px, {rings} rings per stored period")
