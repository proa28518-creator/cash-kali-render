#!/usr/bin/env bash
# Cartoon Studio: one-time setup (Mac / Linux). Safe to run again.
cd "$(dirname "$0")" || exit 1
echo; echo "== Cartoon Studio setup =="
command -v node >/dev/null 2>&1 || { echo "Node.js is missing. Install the LTS version from https://nodejs.org, restart the Claude app, then run this again."; exit 1; }
[ "$(node -p 'process.versions.node.split(".")[0]')" -ge 20 ] || { echo "Node.js is too old. Install the LTS version from https://nodejs.org"; exit 1; }
echo; echo "[1/3] The video engine (a few minutes)..."
npm ci --no-audit --no-fund --loglevel=error || { echo "That did not work. Check the internet connection and run setup again."; exit 1; }
echo; echo "[2/3] Word timing (about 150 MB; on a Mac it needs: xcode-select --install)..."
node tools/whisper.mjs
echo; echo "[3/3] A test picture..."
node tools/test-picture.mjs || { echo "The test picture failed. Tell Claude: something's wrong."; exit 1; }
node cartoon.mjs doctor
echo; echo "Ready."
