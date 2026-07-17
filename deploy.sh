#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
HOST="${DEPLOY_HOST:-appuser@186.246.17.72}"
DEST="${DEPLOY_DEST:-/var/www/build-published/night/}"
rsync -avz --delete "$ROOT/public/" "$HOST:$DEST"
echo "OK → https://night.ai-super-app.ru"
