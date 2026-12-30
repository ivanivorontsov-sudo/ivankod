#!/usr/bin/env bash
# Скачивает встроенный компилятор «Понятный» 3.0.1 в bin/ (в git не хранится) и сверяет SHA256.
# 3.0.1 — официальное исправление Windows: ponyatny.exe больше не теряет кириллицу в командах и путях.
# SDL2.dll, SDL2_image.dll и текст лицензии zlib (нужны окнам на Windows) — из выпуска toolchain ИванКода.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p bin
gh release download v3.0.1 -R ivanivorontsov-sudo/ponyatny --clobber -D bin -p 'ponyatny-linux' -p 'ponyatny.exe' -p SHA256SUMS.txt
(cd bin && sha256sum -c --ignore-missing SHA256SUMS.txt)
gh release download toolchain -R ivanivorontsov-sudo/ivankod --clobber -D bin -p 'SDL2.dll' -p 'SDL2_image.dll' -p 'LICENSE-SDL2.txt'
chmod +x bin/ponyatny-linux 2>/dev/null || true
if [ "$(uname -s)" = Linux ] && [ "$(uname -m)" = x86_64 ]; then bin/ponyatny-linux версия; fi
