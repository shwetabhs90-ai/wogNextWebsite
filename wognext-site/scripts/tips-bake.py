"""Bake the close-up of the two fingertips for "Close the gap" (DIRECTION.md, Close the gap).

usage: python3 -I scripts/tips-bake.py
Writes to public/media/:
  tips-adam.webp, tips-adam-sm.webp   Adam's hand engraved, cropped round his index tip, drawn by
                                      scripts/engrave-bake.py for the close-up's own size (lines stay
                                      3 CSS px apart, as in the hero), at 2x for the wide and the phone band
  tips-xray.webp, tips-xray-sm.webp   the X-ray poster (src/assets/film/hero-wide.png), cropped round its
                                      index tip; the page multiplies it onto the paper
and prints the numbers src/styles/close.css uses (shares of each crop, and widths in cqw of the figure).

The two hands keep the hero's relative scale (both hands as long, Adam at 0.8; see hero.css).
"""
import os
import subprocess
import sys
import tempfile
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
MEDIA = os.path.join(SITE, "public", "media")

ADAM = os.path.join(MEDIA, "adam-arm.png")  # 1544 x 446, the cut-out the hero bakes from
XRAY = os.path.join(SITE, "src", "assets", "film", "hero-wide.png")  # 2160 x 864, frame 0
ADAM_TIP = (0.9981 * 1544, 0.4428 * 446)  # hero.css --hand-tip-x / -y
XRAY_TIP = (0.0315 * 2160, 0.4878 * 864)  # hero.css --robot-tip-x / -y (at rest)
# In the hero both hands are --hand-len long, Adam at --adam-scale 0.8 over a hand of 0.2524 of his
# picture, the robot over 0.416 of the film's: CSS px per source px, Adam's over the robot's.
RATIO = (0.8 / (0.2524 * 1544)) / (1 / (0.416 * 2160))

# The figure F wide shows WINDOW px of Adam's source between his tip and the figure's left edge.
WINDOW = 290
# The crops, in source px around each tip (left, top, right, bottom of the tip)
ADAM_BOX = (340, 176, 3, 121)
# The X-ray mirrors it: from its tip to the right, in its own source px (to the film's left edge on the left)
XRAY_BOX = (round(XRAY_TIP[0]), round(176 * RATIO), round(340 * RATIO), round(121 * RATIO))
SIZES = {"": 868, "-sm": 350}  # the figure's width in CSS px: 70 % of the container at 1440, a phone


def crop(box, tip, w, h):
    l, t, r, b = box
    x0, y0 = max(0, round(tip[0] - l)), max(0, round(tip[1] - t))
    x1, y1 = min(w, round(tip[0] + r)), min(h, round(tip[1] + b))
    return x0, y0, x1, y1


def main():
    a_box = crop(ADAM_BOX, ADAM_TIP, 1544, 446)
    x_box = crop(XRAY_BOX, XRAY_TIP, 2160, 864)
    k = 1 / (2 * WINDOW)  # Adam: figure widths per source px
    for suffix, F in SIZES.items():
        disp = round(1544 * k * F)  # Adam's whole arm at this size, CSS px
        with tempfile.TemporaryDirectory() as tmp:
            src = os.path.join(tmp, "arm.png")
            Image.open(ADAM).resize((disp, round(446 * disp / 1544)), Image.LANCZOS).save(src)
            pre = os.path.join(tmp, "arm")
            subprocess.run([sys.executable, "-I", os.path.join(HERE, "engrave-bake.py"), src, pre, str(disp), "0.746"], check=True)
            eng = Image.open(pre + "-engrave.webp")
            s = eng.width / 1544
            eng.crop(tuple(round(v * s) for v in a_box)).save(os.path.join(MEDIA, f"tips-adam{suffix}.webp"), "WEBP", lossless=True, method=6)
        xs = 2 * F * k / RATIO  # X-ray: device px per source px at 2x
        xr = Image.open(XRAY).convert("L").crop(x_box)
        xr = xr.resize((round(xr.width * min(xs, 1.6)), round(xr.height * min(xs, 1.6))), Image.LANCZOS)
        xr = xr.filter(ImageFilter.UnsharpMask(radius=1.2 * xs, percent=45, threshold=2))  # the upscale's softness, not the film's
        xr.save(os.path.join(MEDIA, f"tips-xray{suffix}.webp"), "WEBP", quality=86, method=6)

    aw, ah = a_box[2] - a_box[0], a_box[3] - a_box[1]
    xw, xh = x_box[2] - x_box[0], x_box[3] - x_box[1]
    print(f"--adam-w: {100 * aw * k:.3f}cqw; --adam-ratio: {ah / aw:.4f};")
    print(f"--adam-tip-x: {(ADAM_TIP[0] - a_box[0]) / aw:.4f}; --adam-tip-y: {(ADAM_TIP[1] - a_box[1]) / ah:.4f};")
    print(f"--xray-w: {100 * xw * k / RATIO:.3f}cqw; --xray-ratio: {xh / xw:.4f};")
    print(f"--xray-tip-x: {(XRAY_TIP[0] - x_box[0]) / xw:.4f}; --xray-tip-y: {(XRAY_TIP[1] - x_box[1]) / xh:.4f};")


main()
