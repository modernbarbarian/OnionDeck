#!/usr/bin/env bash
# Build the frontend and produce a Decky-installable zip.
set -euo pipefail

cd "$(dirname "$0")"

echo "==> Building frontend"
npm install
npm run build

NAME="OnionDeck"
OUT="${1:-OnionDeck.zip}"
STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT

mkdir -p "$STAGE/$NAME"
cp plugin.json "$STAGE/$NAME/"
cp main.py "$STAGE/$NAME/"
cp package.json "$STAGE/$NAME/" 2>/dev/null || true
cp LICENSE "$STAGE/$NAME/" 2>/dev/null || true
cp README.md "$STAGE/$NAME/" 2>/dev/null || true
cp -r dist "$STAGE/$NAME/dist"
mkdir -p "$STAGE/$NAME/py_modules"
cp -r py_modules/. "$STAGE/$NAME/py_modules/" 2>/dev/null || true
if [ -d defaults ]; then cp -r defaults "$STAGE/$NAME/defaults"; fi

rm -f "$OUT"
( cd "$STAGE" && zip -r "$OLDPWD/$OUT" "$NAME" )
echo "==> Wrote $OUT"
