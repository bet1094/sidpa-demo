"""Explicabilidad y diagnóstico con SHAP (Capítulo 8 del TFM).

Notebook: TreeExplainer sobre el Isolation Forest final; signo invertido para que un
valor positivo empuje hacia "anómala". La importancia global se calcula sobre la muestra
del notebook (las 104 anomalías + 400 normales, semilla 42).

Extensión de la demo (mismo método, más unidades): los valores SHAP se calculan para
las 1.567 unidades, para poder consultar cualquier unidad individualmente. Los valores
SHAP de una fila no dependen de las demás filas, así que para las unidades de la
muestra coinciden con los del notebook.
"""
from __future__ import annotations

import numpy as np
import pandas as pd

from . import config
from .prioritization import asignar_nivel


def muestra_shap(y: pd.Series, n_normales: int = config.SHAP_N_NORMALES,
                 seed: int = config.RANDOM_STATE) -> np.ndarray:
    """Celda 8.1: índices de todas las anomalías + n_normales normales aleatorias."""
    mask_anom = y.values == 1
    idx_anom = np.where(mask_anom)[0]
    rng = np.random.default_rng(seed)
    idx_norm = rng.choice(np.where(~mask_anom)[0], size=n_normales, replace=False)
    return np.sort(np.concatenate([idx_anom, idx_norm]))


def calcular_shap(modelo, X_prep_df: pd.DataFrame):
    """Devuelve (valores SHAP con signo invertido, valor base con signo invertido)."""
    import shap
    explainer = shap.TreeExplainer(modelo)
    sv = np.array(explainer.shap_values(X_prep_df, check_additivity=False))
    if sv.ndim == 3:
        sv = sv[:, :, 1]
    base = -float(np.ravel(explainer.expected_value)[0])
    return -sv, base


def c_longitud(n: int) -> float:
    """Longitud media de camino de una búsqueda fallida en un BST de n elementos
    (normalizador c(n) de Liu et al., 2008, el que usa scikit-learn)."""
    if n <= 1:
        return 0.0
    if n == 2:
        return 1.0
    return 2.0 * (np.log(n - 1.0) + np.euler_gamma) - 2.0 * (n - 1.0) / n


def salida_a_puntuacion(salida, max_samples: int = 256):
    """La salida que descompone SHAP es −(profundidad media de aislamiento).
    La puntuación de anomalía del Isolation Forest es 2^(salida / c(max_samples))."""
    return np.power(2.0, np.asarray(salida) / c_longitud(max_samples))


def importancia_global(sv_muestra: np.ndarray, columnas) -> pd.DataFrame:
    """Media del |SHAP| por sensor (tabla de la celda 8.1)."""
    return (pd.DataFrame({"sensor": list(columnas),
                          "importancia": np.abs(sv_muestra).mean(axis=0)})
            .sort_values("importancia", ascending=False).reset_index(drop=True))


def unidad_caso_notebook(y: pd.Series, idx_muestra: np.ndarray, score: np.ndarray) -> int:
    """Celda 8.2: la anomalía real de mayor puntuación dentro de la muestra SHAP."""
    y_m = y.values[idx_muestra]
    pos_anom = np.where(y_m == 1)[0]
    pos = pos_anom[np.argmax(score[idx_muestra][pos_anom])]
    return int(idx_muestra[pos])


def contribuciones(sv_unidad: np.ndarray, valores: np.ndarray, columnas, top: int = 12):
    """Tabla de los sensores con mayor contribución (positiva o negativa) para una unidad."""
    df = pd.DataFrame({"sensor": list(columnas), "contribucion": sv_unidad,
                       "valor_z": valores})
    df["abs"] = df["contribucion"].abs()
    return df.sort_values("abs", ascending=False).head(top).drop(columns="abs").reset_index(drop=True)


def informe_inspeccion(unidad: int, score: float, percentil: float,
                       sv_unidad: np.ndarray, valores: np.ndarray, columnas) -> dict:
    """Celda 9.4 (`generar_informe`): los tres indicios con mayor contribución positiva."""
    nombres = list(columnas)
    top = np.argsort(sv_unidad)[::-1][:3]
    indicios = []
    for i in top:
        indicios.append({
            "sensor": nombres[i],
            "sentido": "elevado" if valores[i] > 0 else "reducido",
            "desviaciones": float(valores[i]),
            "contribucion": float(sv_unidad[i]),
        })
    return {"unidad": int(unidad), "score": float(score),
            "nivel": asignar_nivel(percentil), "indicios": indicios}


def informe_texto(inf: dict) -> str:
    """Formato de texto idéntico al informe impreso en el notebook."""
    lineas = [f"INFORME SIDPA — Unidad {inf['unidad']}", "-" * 56,
              f"  Puntuación de anomalía : {inf['score']:.3f}",
              f"  Nivel de prioridad     : {inf['nivel']}", "",
              "  Principales indicios detectados:"]
    for r, d in enumerate(inf["indicios"], 1):
        lineas.append(f"    {r}. {d['sensor']}: valor {d['sentido']} "
                      f"({d['desviaciones']:+.1f} desviaciones típicas) "
                      f"| contribución +{d['contribucion']:.3f}")
    lineas += ["", "  Recomendación: iniciar la revisión por los sensores",
               "  indicados, en el orden señalado."]
    return "\n".join(lineas)
