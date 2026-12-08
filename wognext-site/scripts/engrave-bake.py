"""Bake what the engraving shader reads, from a cut-out PNG (DIRECTION.md, Hero: Adam's hand is an engraving).

usage: python3 -I scripts/engrave-bake.py <cut-out.png> <out-prefix> <display-width-css> [wrist-x-share]
Writes:
  <out-prefix>-tone.png      at 1x: R = darkness, G = geodesic distance from the shoulder (0 to 1, for the
                             hover's paint), B = signed distance to the silhouette.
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
# The tone: R darkness, G the geodesic distance from the shoulder (0 at the shoulder, 1 at the farthest
# fingertip; the hover paints the arm outward from the cursor along it), B the signed distance.
geo_n = np.clip(geo / max(float(geo[shape].max()), 1.0), 0, 1)
tone = np.stack([dark, geo_n, np.clip(0.5 + sdf / (2 * SDF_RANGE), 0, 1)], -1)
Image.fromarray((tone * 255 + 0.5).astype(np.uint8), "RGB").save(pre + "-tone.png")
# what the page loads: the same pixels as lossless WebP, about 40 % smaller (8586b58)
Image.open(pre + "-tone.png").save(pre + "-tone.webp", "WEBP", lossless=True, exact=True, method=6)
Image.fromarray((flow * 255 + 0.5).astype(np.uint8), "RGB").save(pre + "-flow.png")
Image.open(pre + "-flow.png").save(pre + "-flow.webp", "WEBP", lossless=True, exact=True, method=6)
# and at half size for phones (7fd72d5): a phone draws Adam about 850 device px wide, and the fields are the
# same (the shader's scales stay in full-size texels)
for part in ("-tone", "-flow"):
    full = Image.open(pre + part + ".png")
    full.resize((full.width // 2, full.height // 2), Image.BOX).save(pre + part + "-sm.webp", "WEBP", lossless=True, exact=True, method=6)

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


# Stage two of the cut (src/figures/engrave.ts, CUT; the hero's light: ENGRAVE_LIGHT 0.35, gain 6), lit from
# where the light rests (LIGHT_AT_REST: a quarter of his width left of him, 0.35 of his height above)
CUT = dict(hairline=0.07, hairlineBelow=0.14, minWidth=0.2, density=1.15, hatchBelow=0.1, hatchAngle=22.0, sweepBelow=0.35, sweepAngle=40.0)
LIGHT, GAIN = 0.35, 6.0
Wc, Hc = display_w, display_w * H / W  # his size in CSS px
lx, ly = -0.25 * Wc, -0.35 * Hc
k = max(1, round(2.5 * px))  # the shader's taps, 2.5 CSS px


def tap(a, dx, dy):  # a sampled dx, dy image px away (edges held)
    return np.pad(a, k, mode="edge")[k + dy:k + dy + a.shape[0], k + dx:k + dx + a.shape[1]]


sdfn = up(t8[..., 2])
nx, ny = (tap(dark2, k, 0) - tap(dark2, -k, 0)) * 8, (tap(dark2, 0, k) - tap(dark2, 0, -k)) * 8
nn = np.sqrt(nx * nx + ny * ny + 1)
Lx, Ly, Lz = lx - xx, ly - yy, np.full_like(xx, 0.6 * max(Wc, Hc))
Ln = np.sqrt(Lx * Lx + Ly * Ly + Lz * Lz)
ndl = (nx * Lx + ny * Ly + Lz) / (nn * Ln)
lit = np.clip((ndl - Lz / Ln) * GAIN, -LIGHT, LIGHT)
d = np.clip(dark2 * (1 - lit), 0, 1)
d = d * (0.7 + 0.3 * np.clip(xx / (WRIST * display_w), 0, 1))  # the arm leads the eye to the hand
d = np.clip(d * CUT["density"], 0, 1)
smooth = lambda e0, e1, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - e0) / (e1 - e0), 0, 1))
# the contour: heavier on the side away from the light, gone where the edge faces it
ox, oy = tap(sdfn, k, 0) - tap(sdfn, -k, 0), tap(sdfn, 0, k) - tap(sdfn, 0, -k)
on = np.maximum(np.hypot(ox, oy), 1e-5)
Lp = np.maximum(np.hypot(Lx, Ly), 1e-5)
facing = (ox * Lx + oy * Ly) / (on * Lp)
cw = 0.625 * (1 + 0.5 * smooth(0.0, 0.6, -facing)) * (1 - smooth(0.0, 0.25, facing))
contour = np.clip((cw - np.abs(sdf_css)) / aa1 + 0.5, 0, 1) * np.clip(cw * 2 / aa1, 0, 1)
light = 1 - d
# the brightest highlight keeps its lines, thinned smoothly to a hairline: no paper inside the silhouette
full = np.clip(0.10 + 0.5 * d, CUT["minWidth"], 0.55)
wid = CUT["hairline"] + (full - CUT["hairline"]) * smooth(0.0, CUT["hairlineBelow"], d)
ink = lines(u, wid * g2, uw)
ink = np.maximum(ink, lines(u + 0.5, wid * g2, uw) * np.clip((0.6 - g2) / 0.15, 0, 1))
per = FLOW_PERIOD * display_w / W / rings  # CSS px between the lines


def family(deg, period):  # straight lines at an angle, as the shader's lines(dot(css, n) / period)
    a = np.deg2rad(deg)
    v = (xx * -np.sin(a) + yy * np.cos(a)) / period
    return v, fw(v)


v3, w3 = family(CUT["sweepAngle"], per)
sw = 1 - smooth(CUT["sweepBelow"] - 0.1, CUT["sweepBelow"], g2)
ink = ink * (1 - sw) + lines(v3, wid, w3) * sw
v2, w2 = family(CUT["hatchAngle"], per * 1.1)
core = 1 - smooth(CUT["hatchBelow"] - 0.04, CUT["hatchBelow"] + 0.06, light)
ink = np.maximum(ink, lines(v2, 0.32 * core, w2))
cover2 = np.clip(0.5 - sdf_css / aa1, 0, 1)
ink = np.maximum(ink * cover2, contour) * 0.92
out = np.concatenate([np.broadcast_to(INK, ink.shape + (3,)), ink[..., None]], -1)
Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA").save(pre + "-engrave.webp", "WEBP", lossless=True, method=6)
print("ok", Ws, Hs, f"{px:.2f} image px per CSS px, {rings} rings per stored period")

# Last, clear what the shaders never read outside his silhouette (bbe6bf3), so the textures the page loads
# compress smaller; every texel inside and near the arm is kept exactly
import subprocess
subprocess.run([sys.executable, "-I", os.path.join(os.path.dirname(os.path.abspath(__file__)), "engrave-trim.py"), pre], check=True)
