#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
sh scripts/refresh-main.sh
RELEASE_SHA=$(git rev-parse HEAD)
export RELEASE_SHA
docker compose up -d --build --wait
curl -fsS http://127.0.0.1:4174/healthz | grep -F "$RELEASE_SHA"
