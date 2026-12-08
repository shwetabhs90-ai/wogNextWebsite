"""The pictures and numbers for "Close the gap" (DIRECTION.md, Close the gap; src/styles/close.css).

usage: python3 -I scripts/tips-bake.py [<xray.png> <x0> <y0> <frame-w> <frame-h>]
  <xray.png>  a full-resolution crop of the X-ray hand from the film's render frame, print look on white,
              with its offset (x0, y0) in a frame-w x frame-h frame. Default: the poster, src/assets/film/hero-wide.png.

Adam is drawn live by the hero's engraving program (src/figures/EngravedTips.tsx), so he needs no picture;
this bakes only his fallback for browsers without WebGL. Writes to public/media/:
  tips-adam.webp, tips-adam-sm.webp   the fallback: scripts/engrave-bake.py at the band's own size, cropped
  tips-xray.webp, tips-xray-sm.webp   the X-ray, cropped, at 2.5x the size it shows (wide band, phone band)
and prints the numbers close.css uses (each window as shares of its picture and as cqw of the figure).

Scale: the hands keep the hero's relative scale (both as long, Adam at 0.8; hero.css), and the figure, F wide,
shows WINDOW px of Adam's 1x picture between his tip and its left edge. At 1440 that draws him about 1.4x
his hero size, and on a phone about 1.5x.
"""
import os
import subprocess
import sys
import tempfile
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
MEDIA = os.path.join(SITE, "public", "media")

ADAM = os.path.join(SITE, "art-in", "adam-arm.png")  # 1544 x 446, the cut-out the hero bakes from (kept out of public/)
AW, AH = 1544, 446
ADAM_TIP = (0.9981, 0.4428)  # hero.css --hand-tip-x / -y
POSTER_TIP = (0.0315, 0.4878)  # hero.css --robot-tip-x / -y: the X-ray's tip at rest, shares of the frame
# Adam's drawn width over the film's drawn width: both hands --hand-len long, Adam at 0.8 over a hand of
# 0.2524 of his width, the robot over 0.416 of the film's width (hero.css)
RATIO_W = (0.8 / 0.2524) / (1 / 0.416)

WINDOW = 470
ADAM_BOX = (1021, 0, AW, AH)  # the window of his picture the band shows (1x px): tip back past the wrist
XRAY_SHARE = (0, 0, 0.52, 1)  # the window of the film frame: tip to past the palm, full height
SIZES = {"": 868, "-sm": 390}  # the figure's CSS width: 70 % of the container at 1440, a phone's width


def main():
    if len(sys.argv) > 1:
        xray, x0, y0, fw, fh = sys.argv[1], *(int(v) for v in sys.argv[2:6])
    else:
        xray, x0, y0, fw, fh = os.path.join(SITE, "src", "assets", "film", "hero-wide.png"), 0, 0, 2160, 864
    src = Image.open(xray).convert("L")
    # The window, in the source crop's px
    xb = [round(XRAY_SHARE[0] * fw) - x0, round(XRAY_SHARE[1] * fh) - y0, round(XRAY_SHARE[2] * fw) - x0, round(XRAY_SHARE[3] * fh) - y0]
    xb = [max(0, xb[0]), max(0, xb[1]), min(src.width, xb[2]), min(src.height, xb[3])]
    win = src.crop(xb)

    k = 1 / (2 * WINDOW)  # figure widths per Adam 1x px
    adam_w = AW * k  # Adam's whole picture, in figure widths
    film_w = adam_w / RATIO_W  # the whole film frame, in figure widths
    for suffix, F in SIZES.items():
        disp = round(AW * k * F)  # Adam's whole arm at this size, CSS px
        with tempfile.TemporaryDirectory() as tmp:
            arm = os.path.join(tmp, "arm.png")
            Image.open(ADAM).resize((disp, round(AH * disp / AW)), Image.LANCZOS).save(arm)
            pre = os.path.join(tmp, "arm")
            subprocess.run([sys.executable, "-I", os.path.join(HERE, "engrave-bake.py"), arm, pre, str(disp), "0.746"], check=True, stdout=subprocess.DEVNULL)
            eng = Image.open(pre + "-engrave.webp")
            s = eng.width / AW
            eng.crop(tuple(round(v * s) for v in ADAM_BOX)).save(os.path.join(MEDIA, f"tips-adam{suffix}.webp"), "WEBP", lossless=True, method=6)
        # The X-ray at 2.5x the CSS px it shows (a 2x screen, with room), never above its own resolution
        css_per_px = film_w * F / fw
        scale = min(1.0, 2.5 * css_per_px)
        out = win.resize((round(win.width * scale), round(win.height * scale)), Image.LANCZOS) if scale < 1 else win
        out.save(os.path.join(MEDIA, f"tips-xray{suffix}.webp"), "WEBP", quality=92, method=6)
        print(f"{suffix or 'wide'}: the X-ray shows at {2 * css_per_px:.2f} device px per source px on a 2x screen; saved {out.width} x {out.height}")

    aw, ah = ADAM_BOX[2] - ADAM_BOX[0], ADAM_BOX[3] - ADAM_BOX[1]
    print(f"--adam-w: {100 * aw * k:.3f}cqw; --adam-ratio: {ah / aw:.4f};")
    print(f"crop for EngravedTips: x {ADAM_BOX[0] / AW:.4f} y {ADAM_BOX[1] / AH:.4f} w {aw / AW:.4f} h {ah / AH:.4f}")
    print(f"--adam-tip-x: {(ADAM_TIP[0] * AW - ADAM_BOX[0]) / aw:.4f}; --adam-tip-y: {(ADAM_TIP[1] * AH - ADAM_BOX[1]) / ah:.4f};")
    full_x0, full_y0 = xb[0] + x0, xb[1] + y0  # the window's offset in the frame
    ww, wh = xb[2] - xb[0], xb[3] - xb[1]
    print(f"--xray-w: {100 * film_w * ww / fw:.3f}cqw; --xray-ratio: {wh / ww:.4f};")
    print(f"--xray-tip-x: {(POSTER_TIP[0] * fw - full_x0) / ww:.4f}; --xray-tip-y: {(POSTER_TIP[1] * fh - full_y0) / wh:.4f};")


main()
