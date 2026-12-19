#!/usr/bin/env sh
# RuzgarMC Launcher 2.0 — Linux / macOS başlatıcı betiği
cd "$(dirname "$0")" || exit 1

if command -v python3 >/dev/null 2>&1; then
  PY=python3
elif command -v python >/dev/null 2>&1; then
  PY=python
else
  echo "RuzgarMC için Python 3 gerekli. https://www.python.org/downloads/ adresinden kurabilirsin."
  exit 1
fi

exec "$PY" ruzgarmc.py "$@"
