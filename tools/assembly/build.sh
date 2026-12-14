#!/bin/sh
# Rebuild the review assets in isolation. Run from the portfolio root.
set -eu
run=$(mktemp -d "${TMPDIR:-/tmp}/assembly.XXXXXXXX")
echo "Review files in $run"
blender=${BLENDER_BIN:-/Applications/Blender.app/Contents/MacOS/Blender}
"$blender" -b --factory-startup --disable-autoexec tools/blender/orbiter.blend \
    --python-exit-code 1 -P tools/blender/cutaway.py -- "$run/model"
cwebp -quiet -q 90 "$run/model/exploded.png" -o "$run/assembly.webp"
cp tools/assembly/three-entry.js "$run/"
cd "$run"
npm install --prefix "$run" --no-fund --no-audit three@0.187.0 esbuild@0.28.2
node_modules/.bin/esbuild three-entry.js --bundle --format=esm --minify --outfile=three-assembly.js
cp node_modules/three/LICENSE three-LICENSE.txt
