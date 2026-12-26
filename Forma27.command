#!/bin/bash
set -euo pipefail
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
cd "$(dirname "$0")"
sh scripts/refresh-main.sh
node -e 'if(Number(process.versions.node.split(".")[0])<24)throw Error("Установи Node.js 24")'
npm ci
npm test
npm run build:app
export PORT=4174 LOCAL_HTTP=1
node standalone/server.mjs &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
for n in {1..20}; do
 sleep .4
 kill -0 "$pid"
 if curl -fsS "http://127.0.0.1:$PORT/healthz" | grep -F "$(git rev-parse HEAD)"; then
   open "http://127.0.0.1:$PORT/"
   wait "$pid"
   exit
 fi
done
exit 1
