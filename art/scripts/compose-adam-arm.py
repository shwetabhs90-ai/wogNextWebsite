"""Compose Adam's arm: the sharp hand (from the fresco detail) on the long arm (from the full fresco).

usage: python3 -I compose_arm.py <adam-arm.png> <adam-hand.png> <out_dir>
Registers the hand onto the arm by silhouette (tips aligned, scale searched), matches tone in the overlap,
blends across the forearm, fills small enclosed holes, and reports the composite's fingertip.
"""
import sys, os
import numpy as np
import cv2

arm_p, hand_p, out = sys.argv[1:4]
arm = cv2.imread(arm_p, cv2.IMREAD_UNCHANGED).astype(np.float32)
hand = cv2.imread(hand_p, cv2.IMREAD_UNCHANGED).astype(np.float32)
AH, AW = arm.shape[:2]

def tip(a):
    cols = np.where(a.max(axis=0) > 128)[0]; tx = cols.max()
    ty = np.where(a[:, tx] > 128)[0].mean(); return tx, ty

atx, aty = tip(arm[..., 3])
best = None
for s in np.arange(0.40, 1.30, 0.01):
    hw, hh = int(hand.shape[1] * s), int(hand.shape[0] * s)
    hs = cv2.resize(hand, (hw, hh), interpolation=cv2.INTER_AREA)
    htx, hty = tip(hs[..., 3])
    ox, oy = int(round(atx - htx)), int(round(aty - hty))
    canvas = np.zeros((AH, AW), np.float32)
    x0, y0 = max(ox, 0), max(oy, 0); x1, y1 = min(ox + hw, AW), min(oy + hh, AH)
    if x1 <= x0 or y1 <= y0: continue
    canvas[y0:y1, x0:x1] = hs[y0 - oy:y1 - oy, x0 - ox:x1 - ox, 3]
    region = canvas > 0
    region_box = np.zeros_like(region); region_box[y0:y1, x0:x1] = True
    a = arm[..., 3] > 128; h = canvas > 128
    inter = (a & h & region_box).sum(); union = ((a & region_box) | h).sum()
    iou = inter / max(union, 1)
    if best is None or iou > best[0]: best = (iou, s, ox, oy, hs)
iou, s, ox, oy, hs = best
print('hand scale %.2f offset %d,%d IoU %.3f' % (s, ox, oy, iou))

# Place the scaled hand on an arm-sized canvas.
H = np.zeros_like(arm)
hh, hw = hs.shape[:2]
x0, y0 = max(ox, 0), max(oy, 0); x1, y1 = min(ox + hw, AW), min(oy + hh, AH)
H[y0:y1, x0:x1] = hs[y0 - oy:y1 - oy, x0 - ox:x1 - ox]

# Blend weight: 0 at the hand image's left edge, 1 after a ramp across the forearm.
ramp = max(int(hw * 0.28), 40)
xx = np.arange(AW, dtype=np.float32)
wx = np.clip((xx - x0) / ramp, 0, 1)
w = (wx[None, :] * (H[..., 3] / 255.0))

# Tone match the hand to the arm where both are opaque, in the blend region.
both = (arm[..., 3] > 200) & (H[..., 3] > 200)
if both.sum() > 500:
    for c in range(3):
        a_m, a_s = arm[..., c][both].mean(), arm[..., c][both].std() + 1e-3
        h_m, h_s = H[..., c][both].mean(), H[..., c][both].std() + 1e-3
        H[..., c] = np.clip((H[..., c] - h_m) * (a_s / h_s) + a_m, 0, 255)

# Inside the hand's box, crossfade silhouettes and colour by wx alone, so no second outline can leak.
inbox = np.zeros((AH, AW), np.float32); inbox[y0:y1, x0:x1] = 1
wb = wx[None, :] * inbox                                    # 0 = arm only, 1 = hand only
alpha = arm[..., 3] * (1 - wb) + H[..., 3] * wb
ha = (H[..., 3] / 255.0)[..., None]; aa = (arm[..., 3] / 255.0)[..., None]
# Colour: weight each source by its own coverage so a transparent pixel never contributes its colour.
num = arm[..., :3] * aa * (1 - wb[..., None]) + H[..., :3] * ha * wb[..., None]
den = aa * (1 - wb[..., None]) + ha * wb[..., None]
rgb = np.where(den > 1e-3, num / np.maximum(den, 1e-3), arm[..., :3])

# Fill small enclosed holes (plaster flecks) but keep real gaps between fingers (large or touching the outside).
solid = (alpha > 128).astype(np.uint8) * 255
inv = cv2.bitwise_not(solid)
n, lab, st, _ = cv2.connectedComponentsWithStats(inv, 8)
for i in range(1, n):
    x, y, ww, hh2, area = st[i]
    if x > 0 and y > 0 and x + ww < AW and y + hh2 < AH and area < 900:
        alpha[lab == i] = 255
        m = lab == i
        rgb[m] = cv2.inpaint(rgb.astype(np.uint8), m.astype(np.uint8) * 255, 3, cv2.INPAINT_TELEA)[m]

# Keep only the one connected arm; drop slivers left where the two silhouettes crossfade.
solid = (alpha > 40).astype(np.uint8)
n, lab, st, _ = cv2.connectedComponentsWithStats(solid, 8)
keep = (lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.float32)
keep = cv2.GaussianBlur(cv2.dilate(keep, np.ones((3, 3), np.uint8)), (0, 0), 0.8)
alpha = alpha * np.clip(keep * 1.5, 0, 1)
outimg = np.dstack([rgb, alpha]).clip(0, 255).astype(np.uint8)
os.makedirs(out, exist_ok=True)
cv2.imwrite(os.path.join(out, 'adam-arm.png'), outimg)
tx, ty = tip(outimg[..., 3].astype(np.float32))
print('size %d %d tip %.4f %.4f' % (AW, AH, tx / AW, ty / AH))
paper = np.zeros((AH, AW, 3), np.float32); paper[:] = (0xEE, 0xF2, 0xF3)
al = outimg[..., 3:4].astype(np.float32) / 255
cv2.imwrite(os.path.join(out, 'compose-on-paper.png'), (outimg[..., :3] * al + paper * (1 - al)).astype(np.uint8))
red = np.zeros_like(paper); red[:] = (30, 40, 220)
cv2.imwrite(os.path.join(out, 'compose-on-red.png'), (outimg[..., :3] * al + red * (1 - al)).astype(np.uint8))
