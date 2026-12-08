"""Cut Adam's whole arm (upper arm to fingertip) from the full fresco, upscale 2x, and report the fingertip point.

usage: python3 -I cut_long_arm.py <creation-of-adam-cropped.jpg> <out_dir>
"""
import sys, os
import cv2
import numpy as np

src, out = sys.argv[1], sys.argv[2]
img = cv2.imread(src)
X0, Y0 = 450, 500                       # the arm region inside the full fresco
crop = img[Y0:Y0 + 500, X0:X0 + 950].copy()
h, w = crop.shape[:2]

# A polygon hugging the arm: the probable foreground. The knee and body sit outside it.
arm = np.array([
    (120, 228), (330, 230), (420, 212), (560, 186), (650, 146), (700, 136), (770, 148), (850, 186),
    (888, 232), (872, 268), (836, 272), (800, 272), (770, 236), (705, 232), (630, 246), (530, 300),
    (440, 326), (300, 344), (150, 336), (120, 322)], np.int32)
mask = np.full((h, w), cv2.GC_BGD, np.uint8)
poly = np.zeros((h, w), np.uint8)
cv2.fillPoly(poly, [arm], 255)
grow = cv2.dilate(poly, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25)))
core = cv2.erode(poly, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (21, 21)))
mask[grow > 0] = cv2.GC_PR_BGD
mask[poly > 0] = cv2.GC_PR_FGD
mask[core > 0] = cv2.GC_FGD
bgd = np.zeros((1, 65), np.float64); fgd = np.zeros((1, 65), np.float64)
cv2.grabCut(crop, mask, None, bgd, fgd, 10, cv2.GC_INIT_WITH_MASK)
fg = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)

# Plaster seen between the fingers is pale and unsaturated.
hsv = cv2.cvtColor(crop, cv2.COLOR_BGR2HSV)
lab = cv2.cvtColor(crop, cv2.COLOR_BGR2LAB)
s = hsv[..., 1].astype(np.float32); L = lab[..., 0].astype(np.float32)
H = hsv[..., 0].astype(np.float32)
A = lab[..., 1].astype(np.float32); B = lab[..., 2].astype(np.float32)
plaster = ((B < 145) & (A < 131.5)).astype(np.uint8) * 255   # plaster is cool grey; flesh has b >= 147
plaster = cv2.morphologyEx(plaster, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))
fg[plaster > 0] = 0
fg[((H > 35) & (H < 135)) & (s > 30)] = 0             # sky and rock: green to blue hues; flesh is 0-30
n, cc, st, _ = cv2.connectedComponentsWithStats(fg, 8)
fg = np.where(cc == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA]), 255, 0).astype(np.uint8)
fg = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))

# Upscale 2x, then soften the edge and pull flesh colour into it.
S = 2
big = cv2.resize(crop, (w * S, h * S), interpolation=cv2.INTER_LANCZOS4)
fgb = cv2.resize(fg, (w * S, h * S), interpolation=cv2.INTER_LINEAR)
fgb = np.where(fgb > 127, 255, 0).astype(np.uint8)
core_b = cv2.erode(fgb, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))
alpha = cv2.GaussianBlur(core_b, (0, 0), 1.0)
inner = cv2.erode(fgb, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
filled = cv2.inpaint(big, cv2.bitwise_not(inner), 5, cv2.INPAINT_TELEA)
edge = (alpha > 0) & (inner == 0)
big[edge] = filled[edge]
rgba = cv2.cvtColor(big, cv2.COLOR_BGR2BGRA); rgba[..., 3] = alpha
ys, xs = np.where(alpha > 8)
x0, x1, y0, y1 = xs.min(), xs.max() + 1, max(ys.min() - 6, 0), min(ys.max() + 7, rgba.shape[0])
rgba = rgba[y0:y1, x0:x1]
os.makedirs(out, exist_ok=True)
cv2.imwrite(os.path.join(out, 'adam-arm.png'), rgba)

# Fingertip: the rightmost opaque pixel of the index finger.
a = rgba[..., 3]
cols = np.where(a.max(axis=0) > 128)[0]
tx = cols.max(); ty = int(np.where(a[:, tx] > 128)[0].mean())
print('size', rgba.shape[1], rgba.shape[0], 'tip %.4f %.4f' % (tx / rgba.shape[1], ty / rgba.shape[0]))

def over(colour):
    bgimg = np.zeros(rgba.shape[:2] + (3,), np.float32); bgimg[:] = colour
    al = rgba[..., 3:4].astype(np.float32) / 255
    return (rgba[..., :3] * al + bgimg * (1 - al)).astype(np.uint8)
cv2.imwrite(os.path.join(out, 'arm-on-paper.png'), over((0xEE, 0xF2, 0xF3)))
cv2.imwrite(os.path.join(out, 'arm-on-red.png'), over((30, 40, 220)))
