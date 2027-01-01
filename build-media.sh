#!/bin/zsh
# Builds the artwork and the loudness data in site/media, and the songs and original demos in recordings/.
# Run it again after a master or the artwork changes, then run upload-recordings.sh. Usage: zsh build-media.sh
set -euo pipefail

ART="${ART:-$HOME/Desktop/projects/audio-mastering/images}"
MP3="${MP3:-$HOME/Downloads/New Songs/Mastered/MP3}"
DEMO_URL="${DEMO_URL:-https://blog.codewithdan.com/music}"
DEMO_DIR="${DEMO_DIR:-}" # optional folder with demos that are not on the blog, named as in site/tracks.js
ALBUM_LUFS=-12
ROOT="${0:A:h}"
OUT="$ROOT/site/media"
REC="$ROOT/recordings" # not in Git; upload-recordings.sh sends them to Cloudflare R2
WORK="$ROOT/.build" # pictures that other steps need, but the site does not

mkdir -p "$OUT" "$REC/audio" "$REC/demos" "$WORK"
jpeg() { sips -s format jpeg -s formatOptions "$3" -Z "$2" "$ART/$1" --out "$OUT/$4" >/dev/null; }
sips -s format jpeg -s formatOptions 92 -Z 2400 "$ART/album-cover-art-no-text.png" --out "$WORK/cover-art.jpg" >/dev/null
jpeg a-voice-came-from-yesterday-cover-human-core.jpg 1200 85 cover.jpg
jpeg a-voice-came-from-yesterday-cover-human-core.jpg 600 85 cover-small.jpg
jpeg human-core-artist-image-no-text.png 1024 85 artist.jpg
sips -s format png -Z 256 "$ART/album-cover-art-no-text.png" --out "$OUT/icon.png" >/dev/null
# The site's art has the voice wave at the opening of the mouth. The album cover keeps the original picture.
uv run --quiet --no-project --with opencv-python-headless --with numpy python "$ROOT/tools/move-wave.py" "$WORK/cover-art.jpg"
# The opening animation: the art without the head tape, and when each part of the tape appears.
uv run --quiet --no-project --with opencv-python-headless --with scikit-image --with scipy --with numpy \
  python "$ROOT/tools/tape-intro.py" "$WORK/cover-art.jpg" "$WORK/cover-art-notape.jpg" "$OUT/tape-map.png"
uv run --quiet --no-project --with opencv-python-headless --with numpy \
  python "$ROOT/tools/hero-art.py" "$WORK/cover-art.jpg" "$WORK/cover-art-notape.jpg" "$OUT"
# The wall and the table behind the cover art, continued to the full width of the page.
uv run --quiet --no-project --with opencv-python-headless --with numpy \
  python "$ROOT/tools/wide-scene.py" "$WORK/cover-art-notape.jpg" "$OUT/scene.webp" "$OUT/scene-small.webp"

# The site plays the songs as NN.mp3, in album order.
rm -f "$REC"/audio/*.mp3(N)
count=0
for f in "$MP3"/[0-9][0-9]\ *.mp3; do
  cp -c "$f" "$REC/audio/${${f:t}[1,2]}.mp3"
  count=$((count + 1))
done

# The original demos, from DEMO_DIR or the blog. A demo that is already in recordings stays as it is, so delete it to
# make it again. Loud ones are turned down to the album level; quiet ones stay as they are.
demos=(${(f)"$(grep -o 'media/demos/[a-z0-9-]*\.mp3' "$ROOT/site/tracks.js" | sort -u)"})
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
for d in $demos; do
  name="${d:t}"
  [[ -f "$REC/demos/$name" ]] && continue
  if [[ -n "$DEMO_DIR" && -f "$DEMO_DIR/$name" ]]; then
    cp "$DEMO_DIR/$name" "$tmp/$name"
  else
    curl -sfL -o "$tmp/$name" "$DEMO_URL/$name" || { echo "Demo not found in DEMO_DIR or at $DEMO_URL: $name" >&2; exit 1 }
  fi
  lufs="$(ffmpeg -hide_banner -nostats -i "$tmp/$name" -map 0:a -af ebur128 -f null - 2>&1 | awk '/^ +I:/ {v=$2} END {print v}')"
  gain="$(awk -v a="$ALBUM_LUFS" -v i="$lufs" 'BEGIN {g = a - i; print (g < 0 ? g : 0)}')"
  ffmpeg -v error -y -i "$tmp/$name" -map 0:a -map_metadata -1 -af "volume=${gain}dB" -c:a libmp3lame -b:a 192k "$REC/demos/$name"
done
# The loudness of each recording, for the moving pictures on phones.
uv run --quiet --no-project --with numpy python "$ROOT/tools/levels.py" "$REC" "$OUT"
echo "Built $count songs and ${#demos} demos. To publish them, run: zsh upload-recordings.sh"
