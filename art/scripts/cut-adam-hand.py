"""Cut Adam's hand and forearm out of the fresco detail with GrabCut, seeded by colour.

usage: python3 -I cutout.py <detail.jpg> <out_dir>
"""
import sys, os
import cv2
import numpy as np

src, out = sys.argv[1], sys.argv[2]
img = cv2.imread(src)
H, W = img.shape[:2]

# Adam's arm and hand: the left part of the detail, above his knee.
x0, y0, x1, y1 = 0, 200, 690, 600
crop = img[y0:y1, x0:x1].copy()
h, w = crop.shape[:2]

hsv = cv2.cvtColor(crop, cv2.COLOR_BGR2HSV)
lab = cv2.cvtColor(crop, cv2.COLOR_BGR2LAB)
s = hsv[..., 1].astype(np.float32)
a = lab[..., 1].astype(np.float32)   # green-red: flesh is redder than plaster
b = lab[..., 2].astype(np.float32)   # blue-yellow

# Plaster sample: the top band, away from the arm.
bg = np.concatenate([a[:25, 300:].ravel(), a[-20:, 300:].ravel()])
bg_a = np.median(bg)
warm = (a - bg_a)

mask = np.full((h, w), cv2.GC_PR_BGD, np.uint8)
mask[s > 32] = cv2.GC_PR_FGD
mask[s > 55] = cv2.GC_FGD
mask[s < 22] = cv2.GC_BGD
# The arm leaves through the left edge: keep the left edge rows the arm crosses as probable foreground.
bgd = np.zeros((1, 65), np.float64); fgd = np.zeros((1, 65), np.float64)
cv2.grabCut(crop, mask, None, bgd, fgd, 8, cv2.GC_INIT_WITH_MASK)
fg = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)

# Keep the largest connected piece (the arm), fill holes, smooth the edge.
n, lab_cc, stats, _ = cv2.connectedComponentsWithStats(fg, 8)
keep = 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])
fg = np.where(lab_cc == keep, 255, 0).astype(np.uint8)
inv = cv2.bitwise_not(fg)
n2, lab2, st2, _ = cv2.connectedComponentsWithStats(inv, 8)
for i in range(1, n2):
    x, y, ww, hh, area = st2[i]
    region = lab2 == i
    # Fill small enclosed holes only when they are flesh; plaster seen between fingers stays clear.
    if x > 0 and y > 0 and x + ww < w and y + hh < h and area < 4000 and s[region].mean() > 30:
        fg[region] = 255
fg = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
# Plaster showing through gaps between fingers: pale and unsaturated, which no flesh in this fresco is.
L = lab[..., 0].astype(np.float32)
plaster = ((s < 32) & (L > 150)).astype(np.uint8) * 255
plaster = cv2.morphologyEx(plaster, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))
fg[plaster > 0] = 0
# Pull the edge in by a pixel so the plaster fringe goes, then feather.
core = cv2.erode(fg, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)), iterations=1)
alpha = cv2.GaussianBlur(core, (0, 0), 0.8)
# Edge colour: extend the flesh outward over the background so semi-transparent edge pixels carry flesh, not plaster.
inner = cv2.erode(fg, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)), iterations=1)
filled = cv2.inpaint(crop, cv2.bitwise_not(inner), 4, cv2.INPAINT_TELEA)
edge = (alpha > 0) & (inner == 0)
crop = crop.copy(); crop[edge] = filled[edge]

rgba = cv2.cvtColor(crop, cv2.COLOR_BGR2BGRA)
rgba[..., 3] = alpha
ys, xs = np.where(alpha > 8)
bx0, by0, bx1, by1 = 0, max(ys.min() - 6, 0), min(xs.max() + 6, w), min(ys.max() + 6, h)
rgba = rgba[by0:by1, bx0:bx1]
os.makedirs(out, exist_ok=True)
cv2.imwrite(os.path.join(out, 'adam-hand.png'), rgba)

# Review sheets: on the page's paper colour, and on red so edge halos show.
def over(rgba, colour):
    bgimg = np.zeros(rgba.shape[:2] + (3,), np.float32); bgimg[:] = colour
    al = rgba[..., 3:4].astype(np.float32) / 255
    return (rgba[..., :3] * al + bgimg * (1 - al)).astype(np.uint8)
paper = (0xEE, 0xF2, 0xF3)          # BGR of #F3F2EE
cv2.imwrite(os.path.join(out, 'review-paper.png'), over(rgba, paper))
cv2.imwrite(os.path.join(out, 'review-red.png'), over(rgba, (30, 40, 220)))
print('cut', rgba.shape, 'from crop', (x0, y0, x1, y1))
