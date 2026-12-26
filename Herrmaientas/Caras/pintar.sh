#!/bin/bash
# Pinta de nuevo todos los gestos y los deja en arte/. Con un nombre y personajes hace una hoja para mirarlos:
#   bash pintar.sh            ·   bash pintar.sh hoja.jpg vera eira   ·   bash pintar.sh hoja.jpg saco chaleco
# Necesita python3 con numpy, scipy, opencv, pillow y cairocffi, y gcc
set -e
G="$(cd "$(dirname "$0")/../gente" && pwd)"; C="$(cd "$(dirname "$0")" && pwd)"
[ -f "$G/ras.so" ] || gcc -O3 -march=native -shared -fPIC "$G/ras.c" -o "$G/ras.so" -lm
[ -f "$G/libor.so" ] || gcc -O3 -march=native -shared -fPIC "$G/orto.c" -o "$G/libor.so" -lm
case "$2" in vera|eira|diarco) python3 "$C/pinta_c.py" "$@" ;; *) python3 "$C/pinta_g.py" "$@" ;; esac
