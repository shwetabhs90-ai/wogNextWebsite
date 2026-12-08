"""Prototype: form-following engraving of Adam's arm.
usage: python3 -I flow.py <adam-arm.png> <out_dir> [period_px]
Primary lines: rings across the form (iso-lines of geodesic distance from the shoulder), so each finger
gets its own curved lines. Secondary: lines parallel to the silhouette in the dark half. Plus the
silhouette and the inner contours (finger gaps, creases) from the tone's edges."""
import sys, os
import numpy as np, cv2
from scipy.ndimage import distance_transform_edt, gaussian_filter
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra

src, out = sys.argv[1], sys.argv[2]
P = float(sys.argv[3]) if len(sys.argv) > 3 else 6.0
os.makedirs(out, exist_ok=True)
im = cv2.imread(src, cv2.IMREAD_UNCHANGED).astype(np.float32) / 255
H, W = im.shape[:2]
alpha = im[..., 3]; rgb = im[..., :3][..., ::-1]
lum = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]
shape = gaussian_filter(alpha, 2) > 0.5

# Tone: edge-aware smoothing, normalised.
x = np.where(shape, lum, lum[shape].mean()).astype(np.float32)
for _ in range(3): x = cv2.bilateralFilter(x, -1, 0.08, 0.006 * W)
x = gaussian_filter(x, 0.003 * W)
lo, hi = np.percentile(x[shape], 3), np.percentile(x[shape], 97)
dark = np.clip((hi - x) / (hi - lo), 0, 1)

# Geodesic distance from the shoulder (left edge), at half resolution.
s = 2
sm = cv2.resize(shape.astype(np.uint8), (W // s, H // s), interpolation=cv2.INTER_NEAREST).astype(bool)
h, w = sm.shape
idx = -np.ones((h, w), np.int64); ys, xs = np.nonzero(sm); idx[ys, xs] = np.arange(len(ys))
rows, cols, vals = [], [], []
for dy, dx, c in [(0, 1, 1), (1, 0, 1), (1, 1, 2 ** .5), (1, -1, 2 ** .5)]:
    a = idx[max(0, -dy):h - max(0, dy), max(0, -dx):w - max(0, dx)]
    b = idx[max(0, dy):h - max(0, -dy) if dy <= 0 else h, max(0, dx):w - max(0, -dx) if dx >= 0 else w]
    b = idx[max(0, dy):h + min(0, dy) if dy < 0 else h, max(0, dx):(w + min(0, dx)) if dx < 0 else w]
    a = idx[0:h - dy, max(0, -dx):w - max(0, dx)]
    b = idx[dy:h, max(0, dx):w - max(0, -dx)]
    m = (a >= 0) & (b >= 0)
    rows += [a[m]]; cols += [b[m]]; vals += [np.full(m.sum(), c)]
r = np.concatenate(rows); c_ = np.concatenate(cols); v = np.concatenate(vals)
G = coo_matrix((v, (r, c_)), shape=(len(ys), len(ys))).tocsr()
src_nodes = idx[sm & (np.arange(w)[None, :] < 3)]
src_nodes = src_nodes[src_nodes >= 0]
d = dijkstra(G, directed=False, indices=src_nodes, min_only=True)
geo = np.zeros((h, w), np.float32); geo[ys, xs] = d
geo = cv2.resize(geo, (W, H), interpolation=cv2.INTER_LINEAR) * s
# Smooth the field inside the shape (normalised) so the rings curve gently.
SG = float(os.environ.get('SG', '14'))
for _ in range(3):
    wsh = gaussian_filter(shape.astype(np.float32), SG / 3)
    geo = np.where(shape, gaussian_filter(geo * shape, SG / 3) / np.maximum(wsh, 1e-4), 0)

inner = distance_transform_edt(shape).astype(np.float32)
inner_s = gaussian_filter(inner, 3)

def lines(u, wid):
    f = np.abs(np.mod(u, 1.0) - 0.5) * 2
    aa = 2.0 / P
    return np.clip((wid - f) / aa + 0.5, 0, 1)

# The arm leads to the hand: lighter towards the shoulder.
fade = np.clip(np.arange(W) / (0.55 * W), 0.55, 1.0)[None, :]
dk = dark * fade
gy, gx = np.gradient(geo); g = np.clip(np.hypot(gx, gy), 0.2, 1.0)   # <1 where the rings spread apart
wid = np.minimum(0.14 + 0.52 * dk, 0.62)
ink1 = lines(geo / P, wid * g)                                       # keep each line's width in px
ink1 = np.maximum(ink1, lines(geo / P + 0.5, wid * g) * np.clip((0.6 - g) / 0.15, 0, 1))  # fill wide gaps                           # rings across the form
ink2 = lines(inner_s / (P * 1.7), np.clip((dk - 0.62) * 1.1, 0, 0.32)) * np.clip((inner - 6) / 6, 0, 1)  # along the silhouette, in shadow
ink = (np.maximum(ink1, ink2) if os.environ.get('X2') else ink1) * shape

# Silhouette line and the inner contours from the tone's edges.
sdf = distance_transform_edt(~shape) - distance_transform_edt(shape)
contour = np.clip(1.4 - np.abs(sdf), 0, 1)
e = cv2.Canny((x * 255).astype(np.uint8), 30, 70)
e = cv2.dilate(e, np.ones((2, 2), np.uint8)).astype(np.float32) / 255
e = gaussian_filter(e, 0.7) * 1.6 * shape * (distance_transform_edt(shape) > 3)
ink = np.clip(np.maximum(ink, np.maximum(contour, np.clip(e, 0, 1) * 0.85)), 0, 1)

paper = np.array([0xEE, 0xF2, 0xF3], np.float32)[None, None, :]   # BGR of #F3F2EE
inkc = np.array([0x17, 0x14, 0x12], np.float32)[None, None, :]
outimg = paper * (1 - ink[..., None]) + inkc * ink[..., None]
cv2.imwrite(os.path.join(out, 'flow-%g.png' % P), outimg.astype(np.uint8))
print('ok', W, H)
