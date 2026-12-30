#!/usr/bin/env bash
# Собирает компилятор «Понятный» 3.0.0 из исходников (C + QuickJS-ng, без Node.js) для Linux arm64 и macOS,
# где готовых сборок в выпуске «Понятного» нет.
# Использование: scripts/build-ponyatny-native.sh <исходники ponyatny v3.0.0> <выходной файл>
set -euo pipefail
SRC="${1:?исходники ponyatny}"
OUT="${2:?выходной файл}"
case "$OUT" in /*) ;; *) OUT="$PWD/$OUT" ;; esac
cd "$SRC"
python3 - <<'PY'
import sys
sys.path.insert(0, "scripts")
import importlib.util
spec = importlib.util.spec_from_file_location("build_all", "scripts/build-all.py")
build_all = importlib.util.module_from_spec(spec)
spec.loader.exec_module(build_all)
build_all.gen_std()
build_all.gen_rt()
build_all.gen_licenzii()
build_all.build_embed_header()
PY
CC="${CC:-cc}"
mkdir -p build/obj-native
QJS=third_party/quickjs-ng
objs=()
for s in quickjs.c dtoa.c libregexp.c libunicode.c; do
  "$CC" -O2 -std=gnu11 -I"$QJS" -c "$QJS/$s" -o "build/obj-native/$s.o"
  objs+=("build/obj-native/$s.o")
done
mkdir -p "$(dirname "$OUT")"
"$CC" -O2 -std=gnu11 -I"$QJS" -Ibuild native-host/ponyatny_host.c "${objs[@]}" -lm -lpthread -o "$OUT"
chmod +x "$OUT"
"$OUT" версия
