# The brand mark: two fingertips meeting across the tile's diagonal, as in the fresco. Adam's enters from the
# lower left, rising, the machine's from the upper right, descending, with the red point in the gap.
# Writes public/favicon.svg (the met version), public/favicon-gap.svg (no point yet), public/mask-icon.svg and
# public/mark.svg (the large mark for 180 px and up: the human fingertip engraved in hatch lines, the machine
# finger as three outlined phalanges with pins in the joints).
# Run: python3 scripts/mark-art.py
import math, pathlib

INK, PAPER, GREY, RED = "#121417", "#F3F2EE", "#A3A7AD", "#D2381A"
R2 = math.sqrt(0.5)
# Directions on the 32 grid (y down): from the centre toward each finger's root, and a normal.
HUMAN = ((-R2, R2), (R2, R2))  # toward the lower left; the normal points lower right (the shadow side)
MACHINE = ((R2, -R2), (R2, R2))  # toward the upper right
C = 16.0
POINT_R = 3.3  # the red point: 6.6 units, 3.3 px across at 16
GAP = 2.0  # clear paper either side of the point: 1 px at 16


def at(finger, u, v, s=1.0):
    (dx, dy), (nx, ny) = finger
    return ((C + dx * u + nx * v) * s, (C + dy * u + ny * v) * s)


def path(pts):
    return "M" + "L".join(f"{x:.2f} {y:.2f}" for x, y in pts) + "Z"


U0 = POINT_R + GAP  # where both tips start, from the centre


def human_outline(s=1.0, end=30.0):
    """A tapered finger with a round pad, drooping a little toward the shadow side at the tip."""
    wt, wr = 4.0, 5.3

    def w(u):
        return wt + (wr - wt) * min(1, max(0, u - U0 - wt) / 14)

    def droop(u):
        return 1.1 * max(0, 1 - (u - U0) / 16) ** 2

    uc = U0 + wt
    pts = []
    for i in range(25):  # the pad, round
        p = math.pi * (-0.5 + i / 24)
        pts.append(at(HUMAN, uc - wt * math.cos(p), droop(uc) + wt * math.sin(p), s))
    us = [uc + (end - uc) * i / 20 for i in range(21)]
    pts += [at(HUMAN, u, droop(u) + w(u), s) for u in us]
    pts += [at(HUMAN, u, droop(u) - w(u), s) for u in reversed(us)]
    return pts, droop, w, uc


def phalanx(u0, u1, w0, w1, s=1.0, tip=False):
    """A phalanx: a tapered block, rounded at the tip end if it is the distal one."""
    pts = []
    if tip:
        r = w0
        for i in range(17):  # a turned tip: rounder than a box, squarer than the human pad (superellipse)
            p = math.pi * (-0.5 + i / 16)
            cx, sy = math.cos(p), math.sin(p)
            e = 2 / 2.8
            pts.append(at(MACHINE, u0 + r - r * abs(cx) ** e, r * math.copysign(abs(sy) ** e, sy), s))
    else:
        pts += [at(MACHINE, u0, -w0, s), at(MACHINE, u0, w0, s)]
    pts += [at(MACHINE, u1, w1, s), at(MACHINE, u1, -w1, s)]
    return pts


# The machine finger's three phalanges (u from the centre) and their half widths
PH = [(U0, U0 + 6.0, 3.5, 3.75, True), (U0 + 7.8, U0 + 13.4, 3.9, 4.2, False), (U0 + 15.2, 40, 4.4, 4.9, False)]


def favicon(met=True, mask=False):
    ink = "#000" if mask else INK
    out = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">']
    if not mask:
        out.append(f'<rect width="32" height="32" rx="3" fill="{PAPER}"/>')
    hp, *_ = human_outline()
    out.append(f'<path d="{path(hp)}" fill="{ink}"/>')
    # at tab size the machine finger is solid ink with one clear joint: the distal phalanx, then the rest
    d = PH[0]
    out.append(f'<path d="{path(phalanx(d[0], d[1], d[2], d[3], tip=True))}" fill="{ink}"/>')
    out.append(f'<path d="{path(phalanx(PH[1][0], 40, 3.9, 4.9))}" fill="{ink}"/>')
    if met:
        out.append(f'<circle cx="16" cy="16" r="{POINT_R}" fill="{"#000" if mask else RED}"/>')
    out.append("</svg>")
    return "".join(out)


def mark():
    s = 2.0  # the 64 grid
    out = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">', f'<rect width="64" height="64" fill="{PAPER}"/>']
    hp, droop, w, uc = human_outline(s, end=34)
    out.append(f'<defs><clipPath id="h"><path d="{path(hp)}"/></clipPath></defs>')
    out.append(f'<path d="{path(hp)}" fill="{PAPER}"/>')
    # engraved: lines along the finger, light on the lit side (upper left), heavy in the shadow (lower right)
    out.append(f'<g clip-path="url(#h)" fill="none" stroke="{INK}" stroke-linecap="round">')
    n = 12
    for i in range(n):
        t = i / (n - 1)
        v = -5.5 + t * 11.0
        sw = 0.3 + 1.0 * t ** 1.7
        line = [at(HUMAN, u, droop(max(u, U0)) + v * (w(max(u, U0)) / 5.3), s) for u in [U0 - 2 + k * 1.6 for k in range(24)]]
        out.append(f'<path d="M' + "L".join(f"{x:.2f} {y:.2f}" for x, y in line) + f'" stroke-width="{sw:.2f}"/>')
    out.append("</g>")
    out.append(f'<path d="{path(hp)}" fill="none" stroke="{INK}" stroke-width="1.3" stroke-linejoin="round"/>')
    # the machine finger: three outlined phalanges, a bevel hairline on each, a pin in each joint
    for u0, u1, w0, w1, tip in PH:
        out.append(f'<path d="{path(phalanx(u0, u1, w0, w1, s, tip))}" fill="{PAPER}" stroke="{INK}" stroke-width="1.3" stroke-linejoin="round"/>')
        a, b = at(MACHINE, u0 + (w0 if tip else 0.9), -w0 + 1.0, s), at(MACHINE, min(u1, 30) - 0.9, -w1 + 1.0, s)
        out.append(f'<path d="M{a[0]:.2f} {a[1]:.2f}L{b[0]:.2f} {b[1]:.2f}" stroke="{GREY}" stroke-width="0.6"/>')
    for (u0, u1, *_), (n0, *_) in zip(PH, PH[1:]):
        x, y = at(MACHINE, (u1 + n0) / 2, 0, s)
        out.append(f'<path d="M{at(MACHINE, u1, 0, s)[0]:.2f} {at(MACHINE, u1, 0, s)[1]:.2f}L{at(MACHINE, n0, 0, s)[0]:.2f} {at(MACHINE, n0, 0, s)[1]:.2f}" stroke="{INK}" stroke-width="1.3"/>')
        out.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="1.5" fill="{INK}"/><circle cx="{x:.2f}" cy="{y:.2f}" r="0.55" fill="{PAPER}"/>')
    out.append(f'<circle cx="32" cy="32" r="{POINT_R * s * 0.85:.2f}" fill="{RED}"/>')
    out.append("</svg>")
    return "\n".join(out)


if __name__ == "__main__":
    pub = pathlib.Path(__file__).resolve().parent.parent / "public"
    (pub / "favicon.svg").write_text(favicon(met=True))
    (pub / "favicon-gap.svg").write_text(favicon(met=False))
    (pub / "mask-icon.svg").write_text(favicon(met=True, mask=True))
    (pub / "mark.svg").write_text(mark())
    print("wrote favicon.svg, favicon-gap.svg, mask-icon.svg, mark.svg")
