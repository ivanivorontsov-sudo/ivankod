#!/usr/bin/env bash
# Скачивает встроенный компилятор «Понятный» 3.0.0 в bin/ (в git не хранится) и сверяет SHA256.
# SDL2.dll, SDL2_image.dll и текст лицензии zlib (нужны окнам на Windows) — из выпуска toolchain ИванКода.
# ponyatny.exe из выпуска «Понятного» 3.0.0 на Windows теряет кириллицу в аргументах и путях
# (аргументы и fopen идут через кодировку ANSI), поэтому для Windows берётся compiler/ponyatny.exe —
# та же версия 3.0.0, собранная из тех же исходников с исправлением UTF-8
# (compiler/ponyatny_host-utf8.patch, scripts/build-ponyatny-windows.sh).
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p bin
gh release download v3.0.0 -R ivanivorontsov-sudo/ponyatny --clobber -D bin -p 'ponyatny-linux' -p 'ponyatny.exe' -p SHA256SUMS.txt
(cd bin && sha256sum -c --ignore-missing SHA256SUMS.txt)
gh release download toolchain -R ivanivorontsov-sudo/ivankod --clobber -D bin -p 'SDL2.dll' -p 'SDL2_image.dll' -p 'LICENSE-SDL2.txt'
cp compiler/ponyatny.exe bin/ponyatny.exe
chmod +x bin/ponyatny-linux 2>/dev/null || true
if [ "$(uname -s)" = Linux ] && [ "$(uname -m)" = x86_64 ]; then bin/ponyatny-linux версия; fi
