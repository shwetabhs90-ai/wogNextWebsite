"""Style tests for Adam's hand on the page: copperplate engraving (line screen that follows tone), on #F3F2EE.

usage: python3 -I engrave.py <adam-hand.png> <out_prefix>
Writes <out_prefix>-engrave.png and <out_prefix>-sheet.png (original | engraving, at 2x).
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

src, pre = sys.argv[1], sys.argv[2]
PAPER = np.array([0xF3, 0xF2, 0xEE], np.float32) / 255
INK = np.array([0x12, 0x14, 0x17], np.float32) / 255

im = Image.open(src).convert('RGBA')
S = 3                                          # work at 3x so lines can be fine
im = im.resize((im.width * S, im.height * S), Image.LANCZOS)
a = np.asarray(im, np.float32) / 255
rgb, alpha = a[..., :3], a[..., 3]
lum = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]
# Smooth the JPEG grain away before it becomes line noise; keep form.
lumi = Image.fromarray((lum * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5.0))
lum = np.asarray(lumi, np.float32) / 255
# Tone: normalise the hand's own range, so its highlights go to paper and its shadows to dense hatching.
inside = alpha > 0.5
lo, hi = np.percentile(lum[inside], 3), np.percentile(lum[inside], 97)
dark = np.clip((hi - lum) / (hi - lo), 0, 1) ** 1.15

H, W = lum.shape
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
# Contour-ish direction: lines run along the arm (about -12 degrees), bent slightly by the tone gradient.
# Clean parallel lines along the arm; they bend with the form by an offset that follows tone (the engraver's swell).
ang = np.deg2rad(-14)
period = 9.0                                    # px at 3x -> 3 px at 1x
u = (xx * np.cos(ang) + yy * np.sin(ang)) / period + 1.6 * dark
line1 = np.abs((u % 1.0) - 0.5) * 2              # 0 at line centre, 1 between lines
w1 = np.clip(dark * 1.05, 0, 1)                  # line width grows with darkness
ink1 = np.clip((w1 - line1) * 9 + 0.5, 0, 1)
# Cross-hatching in the deepest shadows only.
ang2 = ang + np.deg2rad(58)
u2 = (xx * np.cos(ang2) + yy * np.sin(ang2)) / (period * 1.15) + 1.0 * dark
line2 = np.abs((u2 % 1.0) - 0.5) * 2
w2 = np.clip((dark - 0.55) * 1.8, 0, 1)
ink2 = np.clip((w2 - line2) * 9 + 0.5, 0, 1)
ink = np.maximum(ink1, ink2 * 0.9)
# A fine contour line along the silhouette, as an engraver would cut it.
edge = np.asarray(Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.FIND_EDGES), np.float32) / 255
edge = np.asarray(Image.fromarray((np.clip(edge * 3, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8)), np.float32) / 255
ink = np.maximum(ink, edge * 0.85) * np.clip(alpha * 1.2, 0, 1)
ink = ink * 0.92
out = PAPER[None, None] * (1 - ink[..., None]) + INK[None, None] * ink[..., None]
eng = Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).resize((W // S * 2, H // S * 2), Image.LANCZOS)
eng.save(pre + '-engrave.png')

orig = Image.new('RGB', eng.size, tuple((PAPER * 255).astype(int)))
o = Image.open(src).convert('RGBA').resize(eng.size, Image.LANCZOS)
orig.paste(o, (0, 0), o)
sheet = Image.new('RGB', (eng.width * 2 + 40, eng.height), tuple((PAPER * 255).astype(int)))
sheet.paste(orig, (0, 0)); sheet.paste(eng, (eng.width + 40, 0))
sheet.save(pre + '-sheet.png')
print('ok', eng.size)
