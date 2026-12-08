"""Bake what the engraving shader reads, from a cut-out PNG (DIRECTION.md, Hero: Adam's hand is an engraving).

usage: python3 -I scripts/engrave-bake.py <cut-out.png> <out-prefix> <display-width-css> [wrist-x-share]
Writes:
  <out-prefix>-tone.png      at 1x: R = darkness, G = coverage, B = signed distance to the silhouette.
                             The shader draws from this.
  <out-prefix>-engrave.webp  at 2x, lossless: the engraving at rest (lit from the top-left), for reduced
                             motion and browsers without WebGL, as drawn at <display-width-css> on a 2x screen.

Darkness changes only over form-scale distances (edge-aware smoothing that keeps the finger shadows, normalised to
the hand's own range, then a gentle S-curve), so a line can swell with the form but never fray with
the JPEG grain. The contour comes from the silhouette smoothed and cut at one half, as a distance
field, so the shader draws it as one clean line.
The maths follows art/scripts/engrave-test.py; the shader in src/figures/EngravedHand.tsx matches it.
"""
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter

src, pre, display_w = sys.argv[1], sys.argv[2], float(sys.argv[3])
WRIST = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0  # the wrist's x share: the tone falls off to its left
INK = np.array([0x12, 0x14, 0x17], np.float32) / 255
SDF_RANGE = 24.0  # px at 1x: the distance field covers this far each side of the silhouette (EngravedHand.tsx)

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
    import cv2
    sc, ss, n, post = (float(v) for v in amt.split(","))
    x = np.where(shape, lum, smooth(lum, 0.01 * W)).astype(np.float32)
    for _ in range(int(n)):
        x = cv2.bilateralFilter(x, -1, sc, ss * W)
    lum = smooth(x, post * W)
lo, hi = np.percentile(lum[shape], 3), np.percentile(lum[shape], 97)
dark = np.clip((hi - lum) / (hi - lo), 0, 1) ** 1.1
dark = dark + 0.35 * (dark * dark * (3 - 2 * dark) - dark)  # a gentle S-curve

cover = np.clip(0.5 - sdf, 0, 1)  # one pixel of antialiasing at the silhouette
tone = np.stack([dark, cover, np.clip(0.5 + sdf / (2 * SDF_RANGE), 0, 1)], -1)
Image.fromarray((tone * 255 + 0.5).astype(np.uint8), "RGB").save(pre + "-tone.png")

# The rest state, the same maths as the shader, at 2x for a display width on a 2x screen (3 CSS px lines).
S = 2
up = lambda x: np.asarray(Image.fromarray(x.astype(np.float32), "F").resize((W * S, H * S), Image.BILINEAR))
dark2, sdf2 = up(dark), up(sdf) * S  # sdf in 2x px
Hs, Ws = dark2.shape
px = Ws / display_w  # image px per CSS px
yy, xx = np.mgrid[0:Hs, 0:Ws].astype(np.float32) / px  # CSS px
sdf_css = sdf2 / px
gy, gx = np.gradient(dark2)
n = np.stack([gx * 40 * S, gy * 40 * S, np.ones_like(dark2)], -1)
n /= np.linalg.norm(n, axis=-1, keepdims=True)
L = np.array([-0.55, -0.55, 0.63]); L /= np.linalg.norm(L)
lit = np.clip((n @ L - L[2]) * 2.5, -0.15, 0.15)
d = np.clip(dark2 * (1 - lit), 0, 1)
d = d * (0.7 + 0.3 * np.clip(xx / (WRIST * display_w), 0, 1))  # the arm leads the eye to the hand
period = 3.0
aa1 = 1 / px  # one image pixel, in CSS px


def lines(u, per, width):  # as the shader: a line thinner than a pixel fades with its width
    f = np.abs((u % 1.0) - 0.5) * 2
    aa = 2 * aa1 / per
    return np.clip((width - f) / aa + 0.5, 0, 1) * np.clip(width / aa, 0, 1)


ang = np.deg2rad(-14)
ang2 = ang + np.deg2rad(58)
u1 = (xx * np.cos(ang) + yy * np.sin(ang)) / period + 1.6 * d
u2 = (xx * np.cos(ang2) + yy * np.sin(ang2)) / (period * 1.15) + 1.0 * d
# ink never covers more than about 0.72: dense hatching with paper between the lines, never solid
ink = np.maximum(lines(u1, period, 0.6 * np.clip(d * 1.15, 0, 1)), lines(u2, period * 1.15, 0.3 * np.clip((d - 0.5) * 2.2, 0, 1)))
cover2 = np.clip(0.5 - sdf_css / aa1, 0, 1)
contour = np.clip((0.625 - np.abs(sdf_css)) / aa1 + 0.5, 0, 1)
ink = np.maximum(ink * cover2, contour) * 0.92
out = np.concatenate([np.broadcast_to(INK, ink.shape + (3,)), ink[..., None]], -1)
Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA").save(pre + "-engrave.webp", "WEBP", lossless=True, method=6)
print("ok", Ws, Hs, f"{px:.2f} image px per CSS px")
