#!/bin/sh
# Encode the hero film for the page at two widths, 1280 (phones) and 2160 (everything else), each as AV1
# (most browsers) and HEVC (Safari without an AV1 decoder), plus one 1280 H.264 for anything older.
# src/components/Film.tsx picks the width.
#   usage: sh scripts/film-encode.sh <dir with the developed frames f_0000.png ... f_0359.png> [out dir]
#
# Why these widths: video keeps colour at half the width, and the red wires are one or two pixels wide, so a
# file has to be about twice as wide as the film shows on screen or the red goes faint and broken (a 640 px
# file on a phone kept 61 % of the wires' red; 1280 keeps 94 %). A larger file at a lower quality also keeps
# more detail than a small file at a high one.
# Paper stays exactly 255 after decoding: near-white luma is lifted to 245 (TV-range white) and near-grey
# chroma snapped to 128. AV1 runs without temporal filtering, which wipes the film's fine specks; the 2160 is
# tuned for fidelity (tune=1), which keeps more of them at the same size.
set -e
FR="$1"; OUT="${2:-$(dirname "$0")/../src/assets/film}"; mkdir -p "$OUT"
LIFT="lutyuv=y='if(gte(val\,230)\,245\,val)':u='if(gte(val\,126)*lte(val\,130)\,128\,val)':v='if(gte(val\,126)*lte(val\,130)\,128\,val)'"
TAGS="-color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709"
IN="-framerate 30 -i $FR/f_%04d.png"
enc() {  # width av1-crf av1-tune hevc-crf
  W=$1; H=$(($1 * 2 / 5)); N="$OUT/hero-$W"
  VF="scale=$W:$H:flags=lanczos:out_range=tv:out_color_matrix=bt709,format=yuv420p,$LIFT"
  ffmpeg -y -loglevel error $IN -vf "$VF" -c:v libsvtav1 -preset 4 -crf $2 -g 120 -svtav1-params tune=$3:enable-tf=0 \
    -an $TAGS -movflags +faststart "$N.av1.mp4" 2>/dev/null
  ffmpeg -y -loglevel error $IN -vf "$VF" -c:v libx265 -preset slow -crf $4 -tag:v hvc1 \
    -x265-params keyint=120:min-keyint=120:scenecut=0:log-level=error -an $TAGS -movflags +faststart "$N.hevc.mp4"
  # the still poster (reduced motion, Save-Data): frame 0, 4:4:4 JPEG at quality 98
  python3 -c "import cv2,sys; i=cv2.resize(cv2.imread(sys.argv[1]),($W,$H),interpolation=cv2.INTER_LANCZOS4); cv2.imwrite(sys.argv[2],i,[cv2.IMWRITE_JPEG_QUALITY,98,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])" "$FR/f_0000.png" "$N.jpg"
}
enc 1280 55 0 30
enc 2160 42 1 28
ffmpeg -y -loglevel error $IN -vf "scale=1280:512:flags=lanczos:out_range=tv:out_color_matrix=bt709,format=yuv420p,$LIFT" \
  -c:v libx264 -preset slow -crf 26 -profile:v high -x264-params keyint=120:min-keyint=120:scenecut=0 -an $TAGS \
  -movflags +faststart "$OUT/hero-1280.h264.mp4"
ls -l "$OUT"
