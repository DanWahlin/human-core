#!/bin/zsh
# Uploads the songs, demos, and interviews in recordings/ to Cloudflare R2, which serves them at media.humancore.band.
# Only files that are new or different are sent. Sign in first with `npx wrangler login`. Usage: zsh upload-recordings.sh
set -euo pipefail
zmodload zsh/datetime # for EPOCHSECONDS

BUCKET=human-core-media
HOST=https://media.humancore.band
# Cloudflare raises this to 4 hours, so a changed song can take that long to reach people who played the old one.
CACHE="public, max-age=3600"
export CLOUDFLARE_ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:-0e36a197388b324163077c064d6a53ba}"

cd "${0:A:h}/recordings"
sent=0
for f in audio/*.mp3 demos/*.mp3; do
  # R2's ETag is the MD5 of the file. The query skips any cached copy.
  live="$(curl -sI -m 30 "$HOST/$f?check=$EPOCHSECONDS" | tr -d '\r"' | awk 'tolower($1) == "etag:" {sub("W/", "", $2); print $2}')" || live=""
  [[ "$live" == "$(md5 -q "$f")" ]] && continue
  npx --yes wrangler r2 object put "$BUCKET/$f" --file "$f" --content-type audio/mpeg --cache-control "$CACHE" --remote >/dev/null
  echo "sent $f"
  sent=$((sent + 1))
done
echo "$sent sent"
