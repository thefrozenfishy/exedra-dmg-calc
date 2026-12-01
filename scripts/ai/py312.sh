#!/usr/bin/env bash
# Python 3.12 for the ma-ex-data wiki code (wikicheck, generator scratch scripts) in the Cowork VM.
#   bash $HOME/mnt/exedra-dmg-calc/scripts/ai/py312.sh <script.py> [args...]   (installs on first use, then execs)
# Everything lives in /tmp, not $HOME: the VM's /sessions disk (every session's home) is a fixed ~10 GB shared by all
# past sessions and fills up; / has space and /tmp is wiped when the VM restarts, so nothing piles up (2026-12-01).
set -euo pipefail
export TMPDIR=/tmp PIP_CACHE_DIR=/tmp/pipc UV_CACHE_DIR=/tmp/uvc UV_PYTHON_INSTALL_DIR=/tmp/uvpy
PY=/tmp/uvpy/cpython-3.12-linux-x86_64-gnu/bin/python3.12
if [ ! -x "$PY" ]; then
  [ -x /tmp/uvpkg/bin/uv ] || pip install uv -q --target /tmp/uvpkg >&2
  /tmp/uvpkg/bin/uv python install 3.12 >&2
fi
exec "$PY" "$@"
