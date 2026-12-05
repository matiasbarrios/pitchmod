#!/bin/sh
# Separa la madera de pitch-bender.png (que viene con la ranura y el fondo rojo)
# y la guarda con transparencia en src/assets/pitch-wood.png. Necesita ImageMagick.
set -e
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
magick pitch-bender.png -alpha off -fx "(p.g/(p.r+0.001) > 0.42 && p.r > 0.2) ? 1 : 0" -channel R -separate "$tmp/mask.png"
magick "$tmp/mask.png" -morphology Close Disk:2 -morphology Open Disk:1 -blur 0x0.6 "$tmp/mask2.png"
magick pitch-bender.png -alpha off "$tmp/mask2.png" -alpha off -compose CopyOpacity -composite -trim +repage src/assets/pitch-wood.png
rm -rf "$tmp"
