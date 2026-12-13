#!/bin/bash
# Optional macOS smoke test. Only reads AE state. Configure an AE version first.
set -euo pipefail
cd "$(dirname "$0")/../skills/after-effects/scripts"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
query() { bash runner.sh --background "$@"; }

query active-state.jsx '{"limit":1}' > "$tmp/state" &
a=$!
query project-overview.jsx '{"mode":"search","limit":1}' > "$tmp/search" &
b=$!
wait "$a"
wait "$b"
grep -q '"aeVersion":' "$tmp/state"
grep -q '"mode":"search"' "$tmp/search"
for args in '{"limit":0}' 'invalid' '[]'; do
    if query active-state.jsx "$args" > "$tmp/error"; then exit 1; fi
    grep -q '"error":' "$tmp/error"
done
echo 'AE returned distinct query results and rejected invalid inputs.'
