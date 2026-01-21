#!/bin/zsh
set -euo pipefail

CHROME_BIN="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
PROFILE_DIR="Default"
USER_DATA_DIR="$HOME/Library/Application Support/Google/Chrome"
DEBUG_PORT="9222"

"$CHROME_BIN" \
  --remote-debugging-port="$DEBUG_PORT" \
  --user-data-dir="$USER_DATA_DIR" \
  --profile-directory="$PROFILE_DIR"
