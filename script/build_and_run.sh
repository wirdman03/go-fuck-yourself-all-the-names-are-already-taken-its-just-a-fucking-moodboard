#!/usr/bin/env bash
set -euo pipefail
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"
MODE="${1:-run}"
TARGET="${MOODBOARD_MAC_ARCH:-universal}"
case "$TARGET" in universal|arm64|x64) ;; *) echo 'Architecture Mac invalide.' >&2; exit 2 ;; esac
APP="$ROOT_DIR/desktop-release/mac-$TARGET/Moodboard.app"
if [[ "$TARGET" == x64 ]]; then APP="$ROOT_DIR/desktop-release/mac/Moodboard.app"; fi
# Only stop this checkout's own qualification instance before rebuilding.
python3 - "$APP" <<'PY'
import os,signal,subprocess,sys
executable=sys.argv[1]+'/Contents/MacOS/Moodboard'
for line in subprocess.check_output(['ps','-axo','pid,command'],text=True).splitlines():
    parts=line.strip().split(None,1)
    if len(parts)==2 and parts[1].startswith(executable+' --qa-profile='):
        os.kill(int(parts[0]),signal.SIGTERM)
PY
if [[ ! -d node_modules/electron-builder ]]; then npm ci; fi
python3 scripts/build.py
npm exec electron-builder -- --mac --dir --"$TARGET" --publish never
case "$MODE" in
 run) /usr/bin/open -n "$APP" ;;
 --verify|--verify-intel)
   QA_DIR="${MOODBOARD_QA_PROFILE:-}"
   if [[ -z "$QA_DIR" ]]; then QA_DIR="$(mktemp -d -t moodboard-native-qa)"; fi
   if [[ "$QA_DIR" != *moodboard-native-qa* ]]; then echo "Profil de qualification dédié requis." >&2; exit 2; fi
   mkdir -p "$QA_DIR"
   if [[ "$MODE" == --verify-intel ]]; then
     /usr/bin/open -n --arch x86_64 "$APP" --args "--qa-profile=$QA_DIR" --remote-debugging-port=18935
   else
     /usr/bin/open -n "$APP" --args "--qa-profile=$QA_DIR" --remote-debugging-port=18935
   fi
   echo "Profil de qualification : $QA_DIR"
   ;;
 --logs|--telemetry)
   /usr/bin/open -n "$APP"
   /usr/bin/log stream --info --style compact --predicate 'process == "Moodboard"'
   ;;
 --debug) /usr/bin/lldb -- "$APP/Contents/MacOS/Moodboard" ;;
 *) echo 'Usage: script/build_and_run.sh [run|--verify|--verify-intel|--logs|--telemetry|--debug]' >&2; exit 2 ;;
esac
