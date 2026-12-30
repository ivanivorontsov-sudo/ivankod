#!/usr/bin/env bash
# Пересобирает ponyatny.exe 3.0.0 из исходников с исправлением UTF-8 для Windows (кириллица в аргументах и путях).
# Нужны python3 и x86_64-w64-mingw32-gcc.
# Использование: scripts/build-ponyatny-windows.sh <исходники ponyatny v3.0.0> <выходной файл>
set -euo pipefail
SRC="${1:?исходники ponyatny v3.0.0}"
OUT="${2:?выходной файл}"
case "$OUT" in /*) ;; *) OUT="$PWD/$OUT" ;; esac
HERE="$(cd "$(dirname "$0")/.." && pwd)"
cd "$SRC"
patch -p1 < "$HERE/compiler/ponyatny_host-utf8.patch"
python3 scripts/build-all.py windows
cp dist/ponyatny.exe "$OUT"
sha256sum "$OUT"
