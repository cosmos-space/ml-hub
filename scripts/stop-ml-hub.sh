#!/usr/bin/env bash
echo "[ml-hub] Stopping Next.js server..."
pkill -f "next-server" || echo "No Next.js server found"

echo "[ml-hub] Stopping ngrok..."
pkill -f "ngrok" || echo "No ngrok tunnel found"

echo "[ml-hub] All processes stopped"
