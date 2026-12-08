# Art sources

`source/` holds the two public-domain images of Michelangelo's Creation of Adam (Sistine Chapel ceiling, about
1512), from Wikimedia Commons. They are not committed; `source/urls.txt` lists each file's URL, size and SHA-1.

- Creation of Adam (Michelangelo) Detail.jpg, 1400 × 1047, public domain.
- Michelangelo - Creation of Adam (cropped).jpg, 3524 × 1599, public domain.

`scripts/cut-adam-hand.py` cuts Adam's forearm and hand out of the detail (GrabCut seeded by saturation: flesh is
48 to 98, plaster 11 to 20), keeps the painted contour, and clears the plaster seen between the fingers. It writes
`adam-hand.png` plus two review images, one on the page's paper colour and one on red so edge halos show.

    python3 -I art/scripts/cut-adam-hand.py art/source/creation-of-adam-detail.jpg <out_dir>

The site uses `wognext-site/public/media/adam-hand.png` and `.webp` (666 × 344).

`scripts/cut-adam-arm.py` cuts Adam's whole arm, from the upper arm to the fingertip, out of the full fresco
(`creation-of-adam-cropped.jpg`). It uses GrabCut seeded by an outline that keeps the knee and body out, and removes
plaster by its cool colour (Lab b below 145, a below 131.5; flesh is b 147 and up) and sky by hue. It upscales 2× and
writes `adam-arm.png` (1544 × 446, fingertip at x 0.9981, y 0.4417). The hero uses it so the arm runs off the left
edge of the screen, and it is the engraving shader's source.

`scripts/compose-adam-arm.py` puts the sharp hand (from the detail, `adam-hand.png`) onto the long arm (from the
full fresco), because the full fresco is too low-resolution for the fingers, and the engraving merged them into one
lump. It registers the hand by silhouette (scale 1.05, IoU 0.896, tips aligned), matches tone in the overlap, and
crossfades silhouette and colour across the forearm. It fills small enclosed flecks, keeps the one connected shape,
and overwrites `adam-arm.png` (fingertip at x 0.9981, y 0.4428; wrist at about x 0.746).

    python3 -I art/scripts/cut-adam-arm.py art/source/creation-of-adam-cropped.jpg <tmp>
    python3 -I art/scripts/compose-adam-arm.py <tmp>/adam-arm.png wognext-site/public/media/adam-hand.png <out>
