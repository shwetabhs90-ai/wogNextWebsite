#!/bin/sh
# Encode the hero film for the page at four widths, each as AV1 (most browsers), HEVC (Safari without an
# AV1 decoder) and, at the smallest width only, H.264 for anything older. src/components/Film.tsx picks the
# width that covers the film's box on the visitor's screen (at most 2x), then the first format it can play.
#   usage: sh scripts/film-encode.sh <dir with the developed frames f_0000.png ... f_0359.png> [out dir]
# Paper stays exactly 255 after decoding: near-white luma is lifted to 245 (TV-range white) and near-grey
# chroma snapped to 128. AV1 runs without temporal filtering, which would wipe the film's fine specks.
set -e
FR="$1"; OUT="${2:-$(dirname "$0")/../src/assets/film}"; mkdir -p "$OUT"
LIFT="lutyuv=y='if(gte(val\,230)\,245\,val)':u='if(gte(val\,126)*lte(val\,130)\,128\,val)':v='if(gte(val\,126)*lte(val\,130)\,128\,val)'"
TAGS="-color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709"
IN="-framerate 30 -i $FR/f_%04d.png"
enc() {  # width av1-crf hevc-crf
  W=$1; H=$(($1 * 2 / 5)); N="$OUT/hero-$W"
  VF="scale=$W:$H:flags=lanczos:out_range=tv:out_color_matrix=bt709,format=yuv420p,$LIFT"
  ffmpeg -y -loglevel error $IN -vf "$VF" -c:v libsvtav1 -preset 4 -crf $2 -g 120 -svtav1-params tune=0:enable-tf=0 \
    -an $TAGS -movflags +faststart "$N.av1.mp4" 2>/dev/null
  ffmpeg -y -loglevel error $IN -vf "$VF" -c:v libx265 -preset slow -crf $3 -tag:v hvc1 \
    -x265-params keyint=120:min-keyint=120:scenecut=0:log-level=error -an $TAGS -movflags +faststart "$N.hevc.mp4"
  # the still poster (reduced motion, Save-Data): frame 0, 4:4:4 JPEG
  python3 -c "import cv2,sys; i=cv2.resize(cv2.imread(sys.argv[1]),($W,$H),interpolation=cv2.INTER_LANCZOS4); cv2.imwrite(sys.argv[2],i,[cv2.IMWRITE_JPEG_QUALITY,98,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])" "$FR/f_0000.png" "$N.jpg"
}
enc 640 34 25
enc 800 34 25
enc 1600 32 25
enc 2160 34 26
W=800; ffmpeg -y -loglevel error $IN -vf "scale=800:320:flags=lanczos:out_range=tv:out_color_matrix=bt709,format=yuv420p,$LIFT" \
  -c:v libx264 -preset slow -crf 21 -profile:v high -x264-params keyint=120:min-keyint=120:scenecut=0 -an $TAGS \
  -movflags +faststart "$OUT/hero-800.h264.mp4"
ls -l "$OUT"
