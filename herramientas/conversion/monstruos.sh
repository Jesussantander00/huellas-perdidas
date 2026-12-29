#!/bin/bash
# Pasa los monstruos de Mixamo al juego: Blender (GLB) y después compactar. Uso: monstruos.sh <carpeta temporal con node_modules> [nombre ...]
set -e
cd "$(dirname "$0")/../.."; T="$1"; shift
BL="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"
mkdir -p "$T/glb" "$T/glb2"; cp herramientas/conversion/compactar.mjs "$T/"
"$BL" -b --factory-startup -P mixamo/convertir_blender.py -- mixamo "$T/glb" "$@" 2>&1 | grep -E "LISTO|MAT|FALTA|ANIM|Error|Trace|File" | cut -c1-420
for f in "$T"/glb/*.glb; do node "$T/compactar.mjs" "$f" "$T/glb2/$(basename "$f")"; done
