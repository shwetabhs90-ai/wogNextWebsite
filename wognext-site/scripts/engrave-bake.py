"""Bake what the engraving shader reads, from a cut-out PNG (DIRECTION.md, Hero: Adam's hand is an engraving).

usage: python3 -I scripts/engrave-bake.py <cut-out.png> <out-prefix> <display-width-css>
Writes:
  <out-prefix>-tone.png     at 1x: R = darkness (blurred luminance, normalised to the hand's own range),
                            G = coverage (alpha), B = the silhouette's contour. The shader draws from this.
  <out-prefix>-engrave.webp at 2x, lossless: the engraving at rest (lit from the top-left), for reduced motion and
                            browsers without WebGL. Lines are 3 CSS px apart when shown <display-width-css> wide.
The maths follows art/scripts/engrave-test.py; the shader in src/figures/EngravedHand.tsx matches it.
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

src, pre, display_w = sys.argv[1], sys.argv[2], float(sys.argv[3])
S = 2
PAPER = np.array([0xF3, 0xF2, 0xEE], np.float32) / 255
INK = np.array([0x12, 0x14, 0x17], np.float32) / 255

im = Image.open(src).convert("RGBA")
W0, H0 = im.size
im = im.resize((im.width * S, im.height * S), Image.LANCZOS)
a = np.asarray(im, np.float32) / 255
rgb, alpha = a[..., :3], a[..., 3]
lum = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]
# Where the cut-out is transparent, use the hand's mean tone, so the blur doesn't drag black into the rim.
inside = alpha > 0.5
lum = np.where(alpha > 0.02, lum, lum[inside].mean())
lum = np.asarray(Image.fromarray((lum * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.6 * S)), np.float32) / 255
lo, hi = np.percentile(lum[inside], 3), np.percentile(lum[inside], 97)
dark = np.clip((hi - lum) / (hi - lo), 0, 1) ** 1.15

edge = np.asarray(Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.FIND_EDGES), np.float32) / 255
edge = np.asarray(Image.fromarray((np.clip(edge * 3, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8)), np.float32) / 255

tone = np.stack([dark, alpha, edge], -1)
# The tone is smooth, so it is saved at the cut-out's own size (the shader filters it); only the
# contour needs more, and it survives the downscale.
Image.fromarray((np.clip(tone, 0, 1) * 255 + 0.5).astype(np.uint8), "RGB").resize((W0, H0), Image.LANCZOS).save(pre + "-tone.png")

# The rest state, the same maths as the shader: lines 3 CSS px apart at the display width.
H, W = dark.shape
px = W / display_w  # image pixels per CSS pixel
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32) / px  # CSS px
# Light from the top-left: the soft normal from the tone moves the density by up to 15 %.
gy, gx = np.gradient(dark)
n = np.stack([gx * 40, gy * 40, np.ones_like(dark)], -1)
n /= np.linalg.norm(n, axis=-1, keepdims=True)
L = np.array([-0.55, -0.55, 0.63]); L /= np.linalg.norm(L)
lit = np.clip((n @ L - L[2]) * 2.5, -0.15, 0.15)
d = np.clip(dark * (1 - lit), 0, 1)
ang = np.deg2rad(-14)
period = 3.0
u = (xx * np.cos(ang) + yy * np.sin(ang)) / period + 1.6 * d
f1 = np.abs((u % 1.0) - 0.5) * 2
def lines(f, w, aa):  # as the shader: a line thinner than a pixel fades with its width
    return np.clip((w - f) / aa + 0.5, 0, 1) * np.clip(w / aa, 0, 1)
ink1 = lines(f1, np.clip(d * 1.05, 0, 1), 2 / (period * px))
ang2 = ang + np.deg2rad(58)
u2 = (xx * np.cos(ang2) + yy * np.sin(ang2)) / (period * 1.15) + 1.0 * d
f2 = np.abs((u2 % 1.0) - 0.5) * 2
ink2 = lines(f2, np.clip((d - 0.55) * 1.8, 0, 1), 2 / (period * 1.15 * px))
ink = np.maximum(ink1, ink2 * 0.9)
ink = np.maximum(ink, edge * 0.85) * np.clip(alpha * 1.2, 0, 1) * 0.92
out = np.concatenate([np.broadcast_to(INK, ink.shape + (3,)), ink[..., None]], -1)
Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA").save(pre + "-engrave.webp", "WEBP", lossless=True, method=6)
print("ok", W, H, f"{px:.2f} image px per CSS px")
