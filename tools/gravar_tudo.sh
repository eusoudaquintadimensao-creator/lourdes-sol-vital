#!/bin/bash
# Grava todas as falas pendentes (pula MP3 já prontos). Log: audio/gravacao.log
cd "$(dirname "$0")/.." && mkdir -p audio
P=()
while read -r j; do o=$(python3 -c "import json,sys;print(json.load(open('$j'))['saida'])"); [ -f "$o" ] || P+=("$j"); done < audio-roteiros/fila.txt
[ ${#P[@]} -eq 0 ] && { echo nada; exit 0; }
THREADS=${THREADS:-6} TAKES=${TAKES:-2} /workspace/podcast/venv-voz/bin/python tools/gravar_cartas.py "${P[@]}"
