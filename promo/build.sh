#!/bin/sh
# Statecraft promotional film — one command: events -> Kokoro VO / score / foley / mix -> 1080p render -> mux + web MP4 + poster.
# Usage:
#   sh build.sh            full 1080p film + web-optimized public/videos/statecraft-promo.mp4
#   sh build.sh --preview  fast 960x540 preview check
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$HOME/lemo-opuscar}; export LIB
PY="$LIB/.venv/Scripts/python.exe"
[ -x "$PY" ] || PY="$LIB/.venv/bin/python"

cd "$LIB"
node core/render/events.mjs "$HERE" --out "$HERE/audio/events.json"
"$PY" "$HERE/audio/make_vo.py"
"$PY" "$HERE/audio/compose.py"
"$PY" "$HERE/audio/foley.py"
"$PY" "$HERE/audio/mix.py"

if [ "$1" = "--preview" ]; then
  node core/render/video.mjs "$HERE" --fps 30 --workers 4 --size 960x540 --q "n=2" --out "$HERE/previews/pic-540p.mp4"
  ffmpeg -y -loglevel error -i "$HERE/previews/pic-540p.mp4" -i "$HERE/audio/mix-en.wav" -map 0:v:0 -map 1:a:0 \
    -c:v copy -c:a aac -b:a 160k -ar 48000 -shortest -movflags +faststart "$HERE/previews/statecraft-promo-540p.mp4"
  rm -f "$HERE/previews/pic-540p.mp4"
  echo "preview: $HERE/previews/statecraft-promo-540p.mp4"
  exit 0
fi

node core/render/video.mjs "$HERE" --fps 30 --workers 4 --size 1920x1080 --q "n=3" --out "$HERE/output/pic-1080p.mp4"
ffmpeg -y -loglevel error -i "$HERE/output/pic-1080p.mp4" -i "$HERE/audio/mix-en.wav" -map 0:v:0 -map 1:a:0 \
  -c:v libx264 -profile:v high -level:v 4.1 -pix_fmt yuv420p -crf 23 -preset slow -maxrate 2600k -bufsize 5200k \
  -c:a aac -b:a 160k -ar 48000 -shortest \
  -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1 \
  -movflags +faststart "$HERE/output/statecraft-promo.mp4"
rm -f "$HERE/output/pic-1080p.mp4"

node core/render/still.mjs "$HERE" --out "$HERE/output/poster_tmp" --size 1920x1080 --q "n=3" 15.2
cp "$HERE/output/poster_tmp/t_15.2.jpg" "$HERE/poster.jpg"
rm -rf "$HERE/output/poster_tmp"

mkdir -p "$HERE/../public/videos"
cp "$HERE/output/statecraft-promo.mp4" "$HERE/../public/videos/statecraft-promo.mp4"
cp "$HERE/poster.jpg" "$HERE/../public/videos/statecraft-promo-poster.jpg"
cp "$HERE/output/statecraft-promo.en.vtt" "$HERE/../public/videos/statecraft-promo.en.vtt"
echo "film: $HERE/output/statecraft-promo.mp4"
