#!/usr/bin/env bash
# Скачивает встроенный компилятор «Понятный» 2.9.0 в bin/ (в git не хранится) и сверяет SHA256.
# Вместе с компилятором: SDL2.dll, SDL2_image.dll и текст лицензии zlib (нужны окнам на Windows).
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p bin
cd bin
gh release download v2.9.0 -R ivanivorontsov-sudo/ponyatny --clobber \
  -p 'ponyatny*' -p 'SDL2.dll' -p 'SDL2_image.dll' -p 'LICENSE-SDL2.txt' -p SHA256SUMS.txt
sha256sum -c --ignore-missing SHA256SUMS.txt
chmod +x ponyatny-linux 2>/dev/null || true
