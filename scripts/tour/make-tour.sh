#!/usr/bin/env bash
# Renders photo-real room panoramas and records the narration for listings.
# Usage: scripts/tour/make-tour.sh <listings.json | API url> [id,id] [samples=32] [width=3072] [voice=bm_george]
# Needs: python3 with Pillow, ffmpeg, Node 22+. Installs bpy and kokoro-js into $TOUR_WORK (default /tmp/tour).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$HERE/../.."
SRC="$1"; IDS="${2:-}"; SAMPLES="${3:-32}"; WIDTH="${4:-3072}"; VOICE="${5:-bm_george}"
export TOUR_WORK="${TOUR_WORK:-/tmp/tour}" TOUR_ASSETS="${TOUR_WORK}/assets" TOUR_LAYOUTS="${TOUR_WORK}/layouts.json"
mkdir -p "$TOUR_WORK/renders"
[ -x "$TOUR_WORK/bvenv/bin/python" ] || { python3 -m venv "$TOUR_WORK/bvenv"; "$TOUR_WORK/bvenv/bin/pip" install -q bpy; }
[ -d "$TOUR_WORK/tts/node_modules/kokoro-js" ] || npm i -s --no-save --prefix "$TOUR_WORK/tts" kokoro-js
python3 "$HERE/fetch_assets.py"
(cd "$ROOT" && npx -y tsx scripts/tour/layouts.ts "$SRC" "$TOUR_LAYOUTS" "$IDS")
for id in $(python3 -c "import json,os;print(' '.join(json.load(open(os.environ['TOUR_LAYOUTS']))))"); do
  "$TOUR_WORK/bvenv/bin/python" "$HERE/render.py" "$id" "$TOUR_WORK/renders" "" "$SAMPLES" "$WIDTH"
done
cp "$HERE/voice.mjs" "$TOUR_WORK/tts/voice.mjs"
node "$TOUR_WORK/tts/voice.mjs" "$TOUR_LAYOUTS" "$ROOT/public/tour" "$VOICE"
python3 "$HERE/make_manifest.py" "$TOUR_WORK/renders" "$ROOT/public/tour" "$TOUR_LAYOUTS" "$VOICE"
