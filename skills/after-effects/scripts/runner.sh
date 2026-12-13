#!/bin/bash
# Usage: bash runner.sh [--background] script.jsx [args-json]
set -euo pipefail
umask 077
background=false
if [[ ${1:-} == --background ]]; then background=true; shift; fi
if [[ $# -lt 1 || $# -gt 2 || ! -f $1 ]]; then
    echo '{"error":"Expected an existing script.jsx and optional JSON object"}' >&2
    exit 1
fi
here=$(cd -P "$(dirname "$0")" && pwd)
script=$(cd -P "$(dirname "$1")" && pwd)/$(basename "$1")
config="$HOME/.ae-assistant-config"
app=""
if [[ -f $config ]]; then app=$(cat "$config"); fi
if [[ -z $app || ! -d "/Applications/$app/$app.app" ]]; then
    versions=()
    for dir in /Applications/Adobe\ After\ Effects*; do
        name=${dir##*/}
        if [[ -d "$dir/$name.app" ]]; then versions+=("$name"); fi
    done
    case ${#versions[@]} in
        0) echo '{"error":"No After Effects installation in /Applications"}' >&2; exit 1 ;;
        1) app=${versions[0]}; printf '%s\n' "$app" > "$config" ;;
        *) echo 'Choose one version and save its full name in ~/.ae-assistant-config:'
           printf '  %s\n' "${versions[@]}"
           exit 2 ;;
    esac
fi

# A late result from a timed-out run must never satisfy the next request.
work=$(mktemp -d /tmp/ae-assistant.XXXXXXXX)
trap 'rm -rf "$work"' EXIT
printf '%s' "${2:-}" > "$work/args.json"
if [[ $# == 1 ]]; then printf '{}' > "$work/args.json"; fi
# Stop a stuck Apple event without leaving a sleep process or losing wait's status.
status=0
osascript -l JavaScript "$here/lib/bridge.js" "$app" "$background" "$script" "$work" &
pid=$!
(
    sleep 60 &
    timer=$!
    trap 'kill "$timer" 2>/dev/null || :; exit 0' TERM
    wait "$timer" && kill "$pid" 2>/dev/null
) >/dev/null 2>&1 &
watchdog=$!
wait "$pid" 2>/dev/null || status=$?
kill "$watchdog" 2>/dev/null || :
wait "$watchdog" 2>/dev/null || :
if [[ $status == 143 || $status == 137 ]]; then
    echo '{"error":"AE timed out or was interrupted. Inspect project state before retrying."}'
fi
if [[ ! -f "$work/ok" ]]; then status=1; fi
printf '[%s] %s %s exit=%s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$app" "${script##*/}" "$status" >> "$HOME/.ae-assistant-log" || :
exit "$status"
