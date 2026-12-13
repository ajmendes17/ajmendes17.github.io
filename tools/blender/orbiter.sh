#!/bin/sh
# Build in a fresh folder. Review the loop and poster before copying to assets/.
set -eu
here=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
blender=${BLENDER_BIN:-/Applications/Blender.app/Contents/MacOS/Blender}
run=$(mktemp -d "${TMPDIR:-/tmp}/orbiter.XXXXXXXX")
echo "Run directory: $run"
export ORBITER_OUT="$run/model"
"$blender" -b --factory-startup --disable-autoexec --python-exit-code 1 \
  --python "$here/orbiter.py"
"$blender" -b --factory-startup --disable-autoexec "$ORBITER_OUT/orbiter-final.blend" \
  --python-exit-code 1 --python "$here/orbit_motion.py" -- "$run/shot"
cwebp -quiet -q 92 -sharp_yuv "$run/shot/orbit-0001.png" -o "$run/orbiter.webp"
# Composite over black for screen blending in the browser.
ffmpeg -loglevel error -framerate 24 -start_number 1 -i "$run/shot/orbit-%04d.png" \
  -vf 'format=gbrap,premultiply=inplace=1,scale=800:520:flags=lanczos,format=yuv420p,hqdn3d=7:5:7:5' \
  -an -c:v libx264 -crf 22 -preset slow -movflags +faststart "$run/orbiter.mp4"
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,nb_frames,duration "$run/orbiter.mp4"
