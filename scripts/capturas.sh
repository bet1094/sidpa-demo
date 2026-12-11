#!/usr/bin/env bash
# Capturas de la app en ejecución (requiere `streamlit run app.py` en el puerto 8501 y Chrome).
CH="${CHROME:-/c/Program Files/Google/Chrome/Application/chrome.exe}"
OUT="$(cd "$(dirname "$0")/.." && pwd)/screenshots"
mkdir -p "$OUT"
while read -r nombre ruta alto; do
  "$CH" --headless=new --disable-gpu --hide-scrollbars --window-size=1440,"$alto" \
        --virtual-time-budget=30000 --screenshot="$OUT/$nombre.png" "http://localhost:8501/$ruta" 2>/dev/null
  echo "$nombre.png"
done <<LISTA
01_vision_general . 2100
02_calidad_datos calidad_datos 2150
03_deteccion deteccion 2700
04_explicabilidad explicabilidad 2050
05_priorizacion priorizacion 1950
06_simulador simulador 2050
07_metodo metodo 2150
LISTA
