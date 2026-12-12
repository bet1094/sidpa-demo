"""Genera los artefactos de la sección Exploración sin rehacer todo el build.

Uso:
    python scripts/build_exploracion.py

Escribe models/exploracion.json y models/exploracion.npz. scripts/build_artifacts.py llama
también a esta función, así que un build completo los regenera.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from src import config  # noqa: E402
from src import data_processing as dp  # noqa: E402
from src import exploration as ex  # noqa: E402

M = config.MODELS_DIR


def construir(X, y, pipe, cols) -> dict:
    X_ref = X[y == 0]
    X_ref_prep = dp.aplicar_pipeline(pipe, cols, X_ref)
    X_all_prep = dp.aplicar_pipeline(pipe, cols, X)
    resumen, arrays = ex.explorar(X_ref_prep, X_all_prep, y.values)
    (M / "exploracion.json").write_text(json.dumps(resumen, ensure_ascii=False, indent=2),
                                        encoding="utf-8")
    np.savez_compressed(M / "exploracion.npz", **arrays)
    return resumen


def main():
    X, y, _ = dp.cargar_secom()
    pipe, cols = dp.ajustar_pipeline(X[y == 0])
    r = construir(X, y, pipe, cols)
    print(json.dumps(r, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
