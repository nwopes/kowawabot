#!/bin/sh
# Start Kowawa on macOS or Linux: installs and builds what is missing, starts the server and shows the phone's QR code.
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo "Kowawa needs Node.js 24 or newer. Install it from https://nodejs.org, then run this again."
  exit 1
fi
exec node scripts/kowawa-start.mjs "$@"
