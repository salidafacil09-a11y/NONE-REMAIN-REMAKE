#!/bin/bash
# Vuelve a armar los cuatro enemigos en arte/ (gente_*.webp, gente_*.bin, gente.json). Antes hay que poner acá los modelos originales con
# estos nombres: e1.glb (encapuchado), e2.glb (chaleco), e3.glb (campera), e4.glb (musculosa). Necesita python3 con numpy, scipy, opencv,
# pillow y cairocffi, y gcc. Uso: bash armar.sh [e1 e2 ...]
set -e
cd "$(dirname "$0")"
gcc -O3 -march=native -shared -fPIC ras.c -o ras.so -lm; gcc -O3 -march=native -shared -fPIC orto.c -o libor.so -lm; gcc -O3 -march=native -ffast-math -shared -fPIC ruido.c -o ruido.so -lm
python3 final.py "$@"
