"""A contact sheet for scripts/micro-shots.mjs: one row per (before|after, size), frames at their own scale.
usage: python3 -I scripts/micro-sheet.py <rows.json> <sheet.png>"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

rows = json.load(open(sys.argv[1]))
font = ImageFont.truetype("/System/Library/Fonts/Menlo.ttc", 22)
H = 520  # each frame is scaled to this height at most (2x px), keeping its ratio
PAD, HEAD = 24, 40
laid = []
for r in rows:
    ims = []
    for f in r["frames"]:
        im = Image.open(f["path"]).convert("RGB")
        k = min(1, H / im.height, 900 / im.width)
        ims.append((im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS), f["label"]))
    laid.append((r["title"], ims))
col = lambda im, label: max(im.width, round(font.getlength(label)))  # a column fits its label too
W = max(sum(col(im, l) + PAD for im, l in ims) + PAD for _, ims in laid)
Ht = sum(HEAD + max(im.height for im, _ in ims) + HEAD + PAD for _, ims in laid)
sheet = Image.new("RGB", (W, Ht), (255, 255, 255))
d = ImageDraw.Draw(sheet)
y = 0
for title, ims in laid:
    d.rectangle([0, y, W, y + HEAD - 6], fill=(20, 20, 20))
    d.text((PAD, y + 8), title, fill=(255, 255, 255), font=font)
    y += HEAD
    x = PAD
    for im, label in ims:
        sheet.paste(im, (x, y))
        d.rectangle([x, y, x + im.width - 1, y + im.height - 1], outline=(200, 200, 200))
        d.text((x, y + im.height + 6), label, fill=(60, 60, 60), font=font)
        x += col(im, label) + PAD
    y += max(im.height for im, _ in ims) + HEAD + PAD
sheet.save(sys.argv[2])
