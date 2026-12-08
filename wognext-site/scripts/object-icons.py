# The object icons (src/components/object-icon-art.tsx): tiny isometric objects on a 24 px grid, seen
# by the camera every figure on the page shares (src/figures/camera.ts: azimuth 55, elevation 30).
# Faces are paper (var(--paper)), edges ink; the one signal part carries class "signal" and turns
# red only in the active state. Run: python3 scripts/object-icons.py
import math, pathlib, re

A, E = math.radians(55), math.radians(30)
SA, CA, SE, CE = math.sin(A), math.cos(A), math.sin(E), math.cos(E)
GRID, PAD = 24, 1.25
EDGE, FINE = 1.0, 0.6  # silhouette and part edges; inner details


def flat(p):
    x, y, z = p
    return (x * SA - y * CA, (x * CA + y * SA) * SE - z * CE)


class Icon:
    """Collects primitives in world units, then fits them to the grid."""

    def __init__(self):
        self.items = []  # (kind, points3, attrs)

    def poly(self, pts, fill=True, w=EDGE, cls=None, close=True):
        self.items.append(("poly", pts, dict(fill=fill, w=w, cls=cls, close=close)))

    def dot(self, p, r, cls=None, fill="ink"):
        self.items.append(("dot", [p], dict(r=r, cls=cls, fill=fill)))

    def box(self, x0, y0, z0, x1, y1, z1, w=EDGE):
        # visible faces for this camera: +y, +x, top
        self.poly([(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], w=w)
        self.poly([(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)], w=w)
        self.poly([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], w=w)

    def disc(self, c, a0, a1, r, axis="z", n=64, teeth=0, depth=0.0, w=EDGE):
        """A cylinder along `axis` (z: lying flat, y: standing), or a gear when teeth > 0: the far cap,
        the side wall where it faces the camera, then the near cap."""
        D = (CA * CE, SA * CE, SE)  # toward the camera

        def at(u, v, h):  # u, v span the cap's plane, h runs along the axis
            return (c[0] + u, c[1] + v, h) if axis == "z" else (c[0] + u, h, c[1] + v)

        def ring(h):
            pts = []
            for i in range(n):
                t = 2 * math.pi * i / n
                rr = r
                if teeth:
                    ph = (t * teeth / (2 * math.pi)) % 1
                    rr = r + (depth if 0.1 < ph < 0.55 else 0)
                pts.append(at(rr * math.cos(t), rr * math.sin(t), h))
            return pts

        lo, hi = ring(a0), ring(a1)
        self.poly(lo, w=0)
        rim = []  # the far cap's edge, only where the wall in front of it faces the camera
        for i in range(n):
            j = (i + 1) % n
            a, b = lo[i], lo[j]
            m = [(a[k] + b[k]) / 2 for k in range(3)]
            cc = at(0, 0, m[2] if axis == "z" else m[1])
            nrm = [m[k] - cc[k] for k in range(3)]
            if sum(nrm[k] * D[k] for k in range(3)) > 0:
                self.poly([a, b, hi[j], hi[i]], w=0)
                rim.append((a, b))
        for a, b in rim:
            self.poly([a, b], fill=False, w=w, close=False)
        self.poly(hi, w=w)

    def svg(self):
        pts = [flat(p) for _, ps, _ in self.items for p in ps]
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        s = (GRID - 2 * PAD) / max(max(xs) - min(xs), max(ys) - min(ys))
        ox = GRID / 2 - (min(xs) + max(xs)) / 2 * s
        oy = GRID / 2 - (min(ys) + max(ys)) / 2 * s
        f = lambda p: (round(flat(p)[0] * s + ox, 2), round(flat(p)[1] * s + oy, 2))
        out = []
        for kind, ps, a in self.items:
            cls = f' class="{a["cls"]}"' if a.get("cls") else ""
            if kind == "dot":
                x, y = f(ps[0])
                fill = "currentColor" if a["fill"] == "ink" else "var(--paper)"
                out.append(f'<circle{cls} cx="{x}" cy="{y}" r="{a["r"]}" fill="{fill}"/>')
                continue
            d = "M" + "L".join(f"{x} {y}" for x, y in map(f, ps)) + ("Z" if a["close"] else "")
            fill = "var(--paper)" if a["fill"] else "none"
            stroke = f' stroke-width="{a["w"]}"' if a["w"] else ' stroke="none"'
            out.append(f'<path{cls} d="{d}" fill="{fill}"{stroke}/>')
        return "".join(out)


def line(ic, a, b, w=FINE, cls=None):
    ic.poly([a, b], fill=False, w=w, cls=cls, close=False)


# ---- the brief's four options: echo the Services figures ------------------------------------------
def typewriter():
    ic = Icon()
    ic.box(-8, -5, 0, 8, 5, 1.2)  # the base plate
    # the carriage block at the back
    ic.box(-7, -5, 1.2, 7, -1.5, 4.6)
    # the paper, standing in the platen and leaning back
    ic.poly([(-4, -3.4, 5.2), (4, -3.4, 5.2), (4, -5.2, 11.5), (-4, -5.2, 11.5)])
    for k, z in enumerate((9.6, 8.4, 7.2)):
        line(ic, (-2.8, -4.8 + (11.5 - z) * 0.28, z), (2.8 - (k == 2) * 2, -4.8 + (11.5 - z) * 0.28, z))
    # the platen: a roller across the carriage, with its knob
    ic.box(-7.6, -3.4, 4.6, 7.6, -1.9, 6.0)
    ic.box(7.6, -3.1, 4.8, 8.8, -2.2, 5.8)
    # the keyboard: a wedge rising toward the carriage, two rows of keys
    ic.poly([(-7, 4.2, 1.2), (7, 4.2, 1.2), (7, 4.2, 2.0), (-7, 4.2, 2.0)])
    ic.poly([(7, -1.5, 1.2), (7, 4.2, 1.2), (7, 4.2, 2.0), (7, -1.5, 3.8)])
    ic.poly([(-7, -1.5, 3.8), (7, -1.5, 3.8), (7, 4.2, 2.0), (-7, 4.2, 2.0)])
    for row, (y, z) in enumerate(((0.6, 3.15), (2.9, 2.45))):
        for i in range(4):
            x = -4.2 + i * 2.9 + row * 0.7
            last = row == 1 and i == 3
            ic.dot((x, y, z), 0.8 if last else 0.6, cls="signal" if last else None)
    return ic


def balance():
    ic = Icon()
    ic.box(-3.6, -3, 0, 3.6, 3, 1)  # a small plate: the pans hang clear of it
    ic.box(-0.8, -0.8, 1, 0.8, 0.8, 11)  # the pillar
    t = math.radians(-8)  # the beam, settled with the left pan down

    def bp(x, z):
        return (x * math.cos(t) - z * math.sin(t), 0, 11.6 + x * math.sin(t) + z * math.cos(t))

    for side in (-1, 1):  # the pans hang from the beam's ends
        ex = bp(side * 8, 0)
        cz = ex[2] - 6.5
        line(ic, ex, (ex[0] - 2.4, 0, cz))
        line(ic, ex, (ex[0] + 2.4, 0, cz))
        n = 32
        rim = [(ex[0] + 2.8 * math.cos(2 * math.pi * i / n), 2.8 * math.sin(2 * math.pi * i / n), cz) for i in range(n)]
        ic.poly(rim)
        bowl = [(ex[0] + 2.8 * math.cos(math.pi * i / 16), 0.0, cz - 1.3 * math.sin(math.pi * i / 16)) for i in range(17)]
        ic.poly(bowl, close=False)
    beam = [bp(-9, -0.5), bp(9, -0.5), bp(9, 0.5), bp(-9, 0.5)]
    ic.poly([(x, 0.5, z) for x, _, z in beam])
    # the pointer, down the pillar's face from the knife edge: the reading
    ic.poly([(0, 0.85, 11.0), (0, 0.85, 5.4)], fill=False, w=1.1, cls="signal", close=False)
    ic.dot((0, 0.6, 11.6), 0.6)
    return ic


def gears():
    ic = Icon()
    ic.box(-9, -3, 0, 9, 3, 1)  # the foot
    ic.box(-8, -1.6, 1, 8, -0.6, 13)  # the back plate the arbors run through
    for sx, sz in ((-6.6, 11.6), (6.6, 11.6), (6.6, 2.4), (-6.6, 2.4)):
        ic.dot((sx, -0.6, sz), 0.4)  # its screws
    ic.disc((-2.6, 7.4), -0.6, 0.8, 4.2, axis="y", n=120, teeth=11, depth=1.1)
    ic.disc((4.6, 4.2), -0.6, 0.8, 2.4, axis="y", n=80, teeth=7, depth=1.0)
    ic.dot((-2.6, 0.8, 7.4), 1.0, cls="signal")  # the driving arbor
    ic.dot((4.6, 0.8, 4.2), 0.6)
    return ic


def question():
    ic = Icon()
    ic.box(-7, -2.2, 0, 7, 2.2, 1)  # the foot
    # the plate stands in the foot, facing the viewer's left (+y)
    ic.box(-6, -0.6, 1, 6, 0.6, 12.5)
    y = 0.6
    # the question mark, engraved on the face: hook, stem and the red point
    q = []
    for i in range(19):
        a = math.radians(160 - i * 13)
        q.append((2.4 * math.cos(a), y, 9.0 + 2.0 * math.sin(a)))
    q += [(0, y, 6.4), (0, y, 5.2)]
    ic.poly(q, fill=False, w=1.1, close=False)
    ic.dot((0, y, 3.4), 1.0, cls="signal")
    for sx in (-4.8, 4.8):  # two screws hold it
        ic.dot((sx, y, 11.4), 0.4)
    return ic


# ---- "What happens next": 01 you send it, 02 we reply, 03 we call -----------------------------------
def envelope():
    ic = Icon()
    ic.box(-7, -0.6, 0, 7, 0.6, 9.2)
    y = 0.6
    ic.poly([(-7, y, 9.2), (0, y, 3.8), (7, y, 9.2)], fill=False, w=FINE, close=False)  # the flap
    ic.poly([(-7, y, 0), (-2.2, y, 5.4)], fill=False, w=FINE, close=False)
    ic.poly([(7, y, 0), (2.2, y, 5.4)], fill=False, w=FINE, close=False)
    return ic


def reply():
    ic = Icon()
    # the reply stands on its edge, its top corner folded over; the lines of the suggested plan
    y = 0.4
    ic.box(-5.6, -0.4, 0, 5.6, 0.4, 13.6)
    ic.poly([(5.6, y + 0.02, 13.6), (2.6, y + 0.02, 13.6), (5.6, y + 0.02, 10.6)], w=0)  # paper over the corner
    ic.poly([(2.6, y, 13.6), (2.6, y, 10.6), (5.6, y, 10.6)], w=FINE)  # the fold
    for k, z in enumerate((11.4, 9.4, 7.4, 5.4, 3.4)):
        x1 = (1.4 if k == 0 else 3.8) - (k == 4) * 3.2
        line(ic, (-3.8, y, z), (x1, y, z))
    return ic


def telephone():
    ic = Icon()
    # a desk telephone: the body with a sloped face and a dial, the handset in its cradle
    ic.poly([(-6, 4.5, 0), (6, 4.5, 0), (6, 4.5, 2.2), (-6, 4.5, 2.2)])
    ic.poly([(6, -4.5, 0), (6, 4.5, 0), (6, 4.5, 2.2), (6, 0.5, 5.2), (6, -4.5, 5.2)])
    ic.poly([(-6, 0.5, 5.2), (6, 0.5, 5.2), (6, 4.5, 2.2), (-6, 4.5, 2.2)])  # the sloped face
    ic.poly([(-6, -4.5, 5.2), (6, -4.5, 5.2), (6, 0.5, 5.2), (-6, 0.5, 5.2)])  # the top
    # the dial, flat on the sloped face: a ring with a centre
    n = 40
    sl = math.atan2(3.0, 4.0)
    ring = lambda r: [(r * math.cos(2 * math.pi * i / n), 2.5 + r * math.sin(2 * math.pi * i / n) * math.cos(sl), 3.7 - r * math.sin(2 * math.pi * i / n) * math.sin(sl) + 0.05) for i in range(n)]
    ic.poly(ring(2.1), w=FINE)
    ic.dot((0, 2.5, 3.75), 0.5)
    # the handset across the top: grip and two cups resting in the cradle
    for x in (-5.2, 5.2):
        ic.box(x - 1.9, -3.2, 5.2, x + 1.9, -0.4, 6.8)
    ic.box(-5.2, -2.4, 6.8, 5.2, -1.2, 8.0)
    return ic


ICONS = {
    "training": typewriter,
    "consulting": balance,
    "transformation": gears,
    "unsure": question,
    "send": envelope,
    "reply": reply,
    "call": telephone,
}

def jsx(svg):
    """The SVG markup as JSX elements."""
    svg = svg.replace(' class="', ' className="')
    svg = re.sub(r' stroke-width="([0-9.]+)"', r" strokeWidth={\1}", svg)
    return svg


if __name__ == "__main__":
    root = pathlib.Path(__file__).resolve().parent.parent
    body = "\n".join(f"  {k}: (\n    <>\n      {jsx(f().svg())}\n    </>\n  )," for k, f in ICONS.items())
    (root / "src/components/object-icon-art.tsx").write_text(
        "// Written by scripts/object-icons.py: do not edit by hand.\n"
        "export const OBJECT_ICONS = {\n" + body + "\n} as const;\n"
    )
    print("wrote", len(ICONS), "icons")
