#!/bin/bash
# Turn a thing's drawn views into an untextured 3D shape with Hunyuan3D-2mv
# (the public tencent/Hunyuan3D-2mv Space; shape only, which needs no account).
# Brought over from evolution's tools/image_to_3d.sh, for views kept in one folder.
#
#   tools/image_to_3d.sh <folder> <out.glb> [seed] [octree resolution] [views]
#   tools/image_to_3d.sh art/reference/car scratch/car/shape_white.glb
#   STEPS=30 tools/image_to_3d.sh ...   more steps than Turbo's 5: slower, finer
#
# Reads  <folder>/front.png, back.png and left.png (the views named, "front back left" unless said)
# Writes <out.glb>
#
# It sends the drawings to Hugging Face and to the Space below. A guest gets about three shapes a day; the limit
# resets 24 hours after the first. A key saved by evolution's tool (~/.config/spire/hf_key) is used if it is there.
# The model's licence does not cover every country: see docs/car.md before a shape made here goes into the game.
set -euo pipefail
KEY_FILE="$HOME/.config/spire/hf_key"
HEADERS="$(mktemp)"
trap 'rm -f "$HEADERS"' EXIT
# (From a file, so that the key is never in a command that other programs can see.)
if [ -s "$KEY_FILE" ]; then
  printf 'Authorization: Bearer %s\nx-hf-authorization: Bearer %s\n' "$(cat "$KEY_FILE")" "$(cat "$KEY_FILE")" > "$HEADERS"
fi
FROM="$1"; OUT="$2"; SEED="${3:-1234}"; OCTREE="${4:-256}"; VIEWS="${5:-front back left}"
HOST="https://tencent-hunyuan3d-2mv.hf.space"

upload() {
  curl -sS -m 120 -H @"$HEADERS" -F "files=@$1" "$HOST/upload" | python3 -c 'import json,sys; print(json.load(sys.stdin)[0])'
}
file_json() {
  if [[ " $VIEWS " == *" $1 "* ]]; then
    printf '{"path":"%s","meta":{"_type":"gradio.FileData"}}' "$(upload "$FROM/$1.png")"
  else
    printf 'null'
  fi
}
FRONT=$(file_json front); BACK=$(file_json back); LEFT=$(file_json left); RIGHT=$(file_json right)
# caption, image, front, back, left, right, steps, guidance, seed, octree, remove background, chunks, random seed
BODY="{\"data\":[null,null,$FRONT,$BACK,$LEFT,$RIGHT,${STEPS:-5},5.0,$SEED,$OCTREE,true,8000,false]}"
EVENT=$(curl -sS -m 60 -H @"$HEADERS" -H 'Content-Type: application/json' -d "$BODY" "$HOST/call/shape_generation" | python3 -c 'import json,sys; print(json.load(sys.stdin)["event_id"])')
echo "queued as $EVENT" >&2
RESULT=$(curl -sS -N -m 600 -H @"$HEADERS" "$HOST/call/shape_generation/$EVENT")
echo "$RESULT" | tail -c 1500 >&2
URL=$(echo "$RESULT" | python3 -c '
import json, sys
lines = sys.stdin.read().splitlines()
for i, line in enumerate(lines):
    if line.startswith("event: complete"):
        data = json.loads(lines[i + 1][len("data: "):])
        f = data[0]
        f = f.get("value", f)
        print(f["path"])
        break
else:
    sys.exit("the service did not finish. With \"event: error\" and no reason, it is most likely the limit of free runs for the day. It resets 24 hours after the first use: wait, do not retry.")
')
mkdir -p "$(dirname "$OUT")"
curl -sS -m 300 -H @"$HEADERS" -o "$OUT" "$HOST/file=$URL"
ls -la "$OUT" >&2
