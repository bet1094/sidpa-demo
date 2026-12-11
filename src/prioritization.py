"""Sistema de decisión y priorización (Capítulo 9 del TFM)."""
from __future__ import annotations

import numpy as np
import pandas as pd

from . import config


def asignar_nivel(p: float) -> str:
    """Réplica de `asignar_nivel` del notebook (umbrales sobre el percentil del score)."""
    if p >= 0.98:
        return "1 - Crítico"
    if p >= 0.90:
        return "2 - Alto"
    if p >= 0.75:
        return "3 - Vigilancia"
    return "4 - Normal"


def nombre_nivel(codigo: str) -> str:
    return codigo.split(" - ", 1)[1]


def accion_nivel(codigo: str) -> str:
    return {c: a for c, _, _, a in config.NIVELES}[codigo]


def construir_sistema(score: np.ndarray, y: pd.Series) -> pd.DataFrame:
    """Celda 9.1: tabla unidad → score, percentil y nivel."""
    sistema = pd.DataFrame({"score": score, "anomalia": y.values})
    sistema["percentil"] = sistema["score"].rank(pct=True)
    sistema["nivel"] = sistema["percentil"].apply(asignar_nivel)
    return sistema


def tabla_niveles(sistema: pd.DataFrame) -> pd.DataFrame:
    total_anom = int(sistema["anomalia"].sum())
    tabla = sistema.groupby("nivel").agg(unidades=("anomalia", "size"),
                                         anomalias=("anomalia", "sum")).sort_index()
    tabla["pct_total"] = 100 * tabla["unidades"] / len(sistema)
    tabla["tasa_anomalia"] = tabla["anomalias"] / tabla["unidades"]
    tabla["pct_capturadas"] = 100 * tabla["anomalias"] / total_anom
    tabla["lift"] = tabla["tasa_anomalia"] / sistema["anomalia"].mean()
    return tabla


# ------------------------------------------------------------------
# Curva de ganancia
# ------------------------------------------------------------------
def curva_ganancia(score: np.ndarray, y) -> pd.DataFrame:
    """Celda 9.1 (figura 8): fracción inspeccionada vs fracción de anomalías detectadas."""
    y = np.asarray(y)
    orden = np.argsort(score)[::-1]
    acum = np.cumsum(y[orden])
    n = len(y)
    return pd.DataFrame({
        "k": np.arange(1, n + 1),
        "frac_inspeccionada": np.arange(1, n + 1) / n,
        "anomalias_detectadas": acum,
        "frac_detectada": acum / int(y.sum()),
    })


def detectadas_notebook(score: np.ndarray, y, fraccion: float) -> float:
    """Indicador de la síntesis del notebook: defectos_acum[int(fraccion * n)]."""
    g = curva_ganancia(score, y)
    i = min(int(fraccion * len(g)), len(g) - 1)
    return float(g["frac_detectada"].iloc[i])


def resultado_inspeccion(score: np.ndarray, y, fraccion: float) -> dict:
    """Inspeccionar las k = round(fraccion·n) unidades mejor puntuadas."""
    y = np.asarray(y)
    n = len(y)
    k = int(round(fraccion * n))
    k = max(0, min(k, n))
    total = int(y.sum())
    g = curva_ganancia(score, y)
    det = int(g["anomalias_detectadas"].iloc[k - 1]) if k > 0 else 0
    esperado_azar = total * k / n
    return {
        "k": k, "n": n, "total_anomalias": total,
        "detectadas": det, "recall": det / total if total else 0.0,
        "precision": det / k if k else 0.0,
        "azar_esperado": esperado_azar,
        "azar_recall": esperado_azar / total if total else 0.0,
        "lift": (det / esperado_azar) if esperado_azar else float("nan"),
    }


def banda_azar(y, n_sim: int = 1000, seed: int = config.RANDOM_STATE,
               cuantiles=(0.05, 0.95)) -> pd.DataFrame:
    """Simulación sobre SECOM: inspección aleatoria repetida n_sim veces.

    Devuelve, para cada k, la media y los cuantiles de la fracción de anomalías detectadas.
    """
    y = np.asarray(y)
    rng = np.random.default_rng(seed)
    total = int(y.sum())
    sims = np.empty((n_sim, len(y)), dtype=np.int32)
    for i in range(n_sim):
        sims[i] = np.cumsum(y[rng.permutation(len(y))])
    frac = sims / total
    return pd.DataFrame({
        "k": np.arange(1, len(y) + 1),
        "media": frac.mean(axis=0),
        "q_inf": np.quantile(frac, cuantiles[0], axis=0),
        "q_sup": np.quantile(frac, cuantiles[1], axis=0),
    })


# ------------------------------------------------------------------
# 9.2 y 9.3 Coste y sensibilidad (supuestos ilustrativos del TFM)
# ------------------------------------------------------------------
def curva_coste(score, y, coste_inspeccion=config.COSTE_INSPECCION,
                coste_escape=config.COSTE_ESCAPE) -> pd.DataFrame:
    y = np.asarray(y)
    orden = np.argsort(score)[::-1]
    n = len(y)
    total = int(y.sum())
    acum = np.cumsum(y[orden])
    k = np.arange(1, n + 1)
    coste = coste_inspeccion * k + coste_escape * (total - acum)
    return pd.DataFrame({"k": k, "frac": k / n, "detectadas": acum, "coste": coste})


def politica_optima(score, y, coste_inspeccion=config.COSTE_INSPECCION,
                    coste_escape=config.COSTE_ESCAPE) -> dict:
    c = curva_coste(score, y, coste_inspeccion, coste_escape)
    n = len(c)
    total = int(np.asarray(y).sum())
    i = int(np.argmin(c["coste"].values))
    k_opt = i + 1
    coste_sin = coste_escape * total
    coste_todo = coste_inspeccion * n
    mejor_ref = min(coste_sin, coste_todo)
    coste_opt = int(c["coste"].iloc[i])
    return {
        "k_opt": k_opt, "frac_opt": k_opt / n,
        "detectadas": int(c["detectadas"].iloc[i]), "total": total,
        "coste_opt": coste_opt, "coste_sin_sistema": coste_sin,
        "coste_inspeccionar_todo": coste_todo,
        "ahorro": mejor_ref - coste_opt,
        "ahorro_pct": 100 * (mejor_ref - coste_opt) / mejor_ref,
    }


def sensibilidad_costes(score, y, ratios=config.RATIOS_SENSIBILIDAD) -> pd.DataFrame:
    filas = []
    for r in ratios:
        p = politica_optima(score, y, 1, r)
        filas.append({"ratio": r, "pct_inspeccionado": 100 * p["frac_opt"],
                      "detectadas": p["detectadas"], "total": p["total"],
                      "pct_detectadas": 100 * p["detectadas"] / p["total"]})
    return pd.DataFrame(filas)
