"""Cinta transportadora 3D de SIDPA (componente Streamlit v2 con Three.js).

La cinta lleva obleas reales de SECOM, en orden temporal, por ocho estaciones de análisis.
Al pasar la estación de Priorización cada oblea toma el color de su nivel de prioridad
recalculado. Al pulsar una estación la cámara se acerca y una ficha resume sus cifras; el botón
«Abrir estación» devuelve a Python el número de la estación.

Three.js se carga como módulo ES desde jsDelivr (versión fijada). Para uso sin conexión basta
con copiar ``three.module.min.js`` en ``static/vendor/`` y cambiar ``THREE_URL``.
"""
from __future__ import annotations

from pathlib import Path

import streamlit as st

_DIR = Path(__file__).parent
THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js"

_componente = st.components.v2.component(
    "sidpa_cinta3d",
    html=(_DIR / "cinta.html").read_text(encoding="utf-8"),
    css=(_DIR / "cinta.css").read_text(encoding="utf-8"),
    js=(_DIR / "cinta.js").read_text(encoding="utf-8"),
)


def cinta(estaciones: list[dict], centro: dict, unidades: dict, *, alto: int = 660,
          key: str = "cinta3d"):
    """Monta la cinta y devuelve el número de estación pedida (0 = Método) o ``None``."""
    res = _componente(
        data={"estaciones": estaciones, "centro": centro, "unidades": unidades,
              "three": THREE_URL, "alto": alto},
        key=key,
        height=alto,
        on_abrir_change=lambda: None,
    )
    return getattr(res, "abrir", None)
