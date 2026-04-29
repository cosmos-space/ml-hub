#!/usr/bin/env bash
set -e

cd "$(dirname "$0")/.."

echo "[ml-hub] Building app..."
npm run build

echo "[ml-hub] Starting app (next start) in background..."
if pgrep -f "next-server" >/dev/null; then
  echo "[ml-hub] Stopping existing next-server..."
  pkill -f "next-server" || true
fi

nohup npm start > .next-server.log 2>&1 &

echo "[ml-hub] Waiting 5s for Next.js to boot..."
sleep 5

echo "[ml-hub] Starting ngrok tunnel on port 3000..."
npm run tunnel:prod
