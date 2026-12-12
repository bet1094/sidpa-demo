"""Carga de los artefactos generados por scripts/build_artifacts.py.

La app no entrena nada: solo lee estos ficheros, de modo que arranca en segundos y
produce siempre las mismas cifras.
"""
from __future__ import annotations

import json
from dataclasses import dataclass, field
from functools import cached_property

import numpy as np
import pandas as pd

from . import config
from . import anomaly_detection as ad
from . import prioritization as pr

M = config.MODELS_DIR

ARCHIVOS_REQUERIDOS = [
    "unidades.csv", "evaluacion_detectores.csv", "auditoria.json", "sensores.csv",
    "ausencias_por_sensor.csv", "importancia_shap.csv", "shap.npz", "X_preparado.npz",
    "referencia_notebook.json", "build_metadata.json", "exploracion.json", "exploracion.npz",
]


def faltantes() -> list[str]:
    return [f for f in ARCHIVOS_REQUERIDOS if not (M / f).exists()]


@dataclass
class Artefactos:
    unidades: pd.DataFrame
    evaluacion: pd.DataFrame
    auditoria: dict
    sensores: pd.DataFrame
    ausencias: pd.DataFrame
    importancia: pd.DataFrame
    shap_valores: np.ndarray
    shap_base: float
    idx_muestra: np.ndarray
    caso: int
    X_prep: np.ndarray
    columnas: list
    referencia: dict
    meta: dict
    exploracion: dict
    proyecciones: dict
    _cache: dict = field(default_factory=dict, repr=False)

    # ---- derivados -------------------------------------------------
    @property
    def score(self) -> np.ndarray:
        return self.unidades["score"].values

    @property
    def y(self) -> pd.Series:
        return self.unidades["anomalia"]

    @cached_property
    def prevalencia(self) -> float:
        return float(self.y.mean())

    @cached_property
    def resumen_eval(self) -> pd.DataFrame:
        """Resumen de los detectores recalculados + autoencoder histórico si no se recalculó."""
        r = ad.resumen_evaluacion(self.evaluacion)
        r["origen"] = "recalculado"
        if "Autoencoder" not in set(r["modelo"]):
            h = self.referencia["evaluacion_detectores"]["Autoencoder"]
            n = config.CV_SPLITS * config.CV_REPEATS
            fila = {"modelo": "Autoencoder", "roc_m": h["roc_mean"], "roc_s": h["roc_std"],
                    "pr_m": h["pr_mean"], "pr_s": h["pr_std"], "n": n,
                    "roc_ic": 1.96 * h["roc_std"] / np.sqrt(n),
                    "pr_ic": 1.96 * h["pr_std"] / np.sqrt(n), "origen": "historico"}
            r = pd.concat([r, pd.DataFrame([fila])], ignore_index=True)
        return r.sort_values("pr_m", ascending=False).reset_index(drop=True)

    @cached_property
    def motor(self) -> str:
        return self.resumen_eval.iloc[0]["modelo"]

    @cached_property
    def tabla_niveles(self) -> pd.DataFrame:
        return pr.tabla_niveles(self.unidades[["score", "anomalia", "percentil", "nivel"]])

    @cached_property
    def curva(self) -> pd.DataFrame:
        return pr.curva_ganancia(self.score, self.y)

    @cached_property
    def banda_azar(self) -> pd.DataFrame:
        return pr.banda_azar(self.y)


def cargar() -> Artefactos:
    falta = faltantes()
    if falta:
        raise FileNotFoundError(
            "Faltan artefactos en models/: " + ", ".join(falta) +
            ". Ejecuta: python scripts/build_artifacts.py")
    shap = np.load(M / "shap.npz")
    xp = np.load(M / "X_preparado.npz", allow_pickle=False)
    return Artefactos(
        unidades=pd.read_csv(M / "unidades.csv"),
        evaluacion=pd.read_csv(M / "evaluacion_detectores.csv"),
        auditoria=json.loads((M / "auditoria.json").read_text(encoding="utf-8")),
        sensores=pd.read_csv(M / "sensores.csv"),
        ausencias=pd.read_csv(M / "ausencias_por_sensor.csv"),
        importancia=pd.read_csv(M / "importancia_shap.csv"),
        shap_valores=shap["valores"],
        shap_base=float(shap["base"]),
        idx_muestra=shap["idx_muestra"],
        caso=int(shap["caso"]),
        X_prep=xp["X"],
        columnas=[str(c) for c in xp["columnas"]],
        referencia=json.loads((M / "referencia_notebook.json").read_text(encoding="utf-8")),
        meta=json.loads((M / "build_metadata.json").read_text(encoding="utf-8")),
        exploracion=json.loads((M / "exploracion.json").read_text(encoding="utf-8")),
        proyecciones=dict(np.load(M / "exploracion.npz", allow_pickle=False)),
    )
