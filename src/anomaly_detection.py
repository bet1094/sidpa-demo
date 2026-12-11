"""Motor de detección y evaluación a prevalencia real (Capítulos 6 y 7 del TFM).

Réplica de las funciones del notebook. El autoencoder requiere TensorFlow y no es
determinista entre plataformas; por eso es opcional (ver scripts/build_artifacts.py).
"""
from __future__ import annotations

import numpy as np
import pandas as pd
from sklearn.covariance import LedoitWolf
from sklearn.decomposition import PCA
from sklearn.ensemble import IsolationForest
from sklearn.metrics import average_precision_score, roc_auc_score
from sklearn.model_selection import RepeatedStratifiedKFold

from . import config
from .data_processing import ajustar_pipeline, aplicar_pipeline

RS = config.RANDOM_STATE


# ------------------------------------------------------------------
# 6.1 Detectores
# ------------------------------------------------------------------
def score_iforest(Xtr, Xva):
    """Isolation Forest: grado de aislamiento (mayor = más anómala)."""
    m = IsolationForest(n_estimators=config.IFOREST_N_ESTIMATORS,
                        random_state=RS, n_jobs=-1).fit(Xtr)
    return -m.score_samples(Xva)


def score_mahalanobis(Xtr, Xva):
    """Distancia de Mahalanobis al centro del comportamiento normal."""
    return LedoitWolf().fit(Xtr).mahalanobis(Xva)


def score_pca(Xtr, Xva):
    """Error de reconstrucción tras proyección en componentes principales."""
    p = PCA(n_components=0.95, random_state=RS).fit(Xtr)
    recon = p.inverse_transform(p.transform(Xva))
    return ((np.asarray(Xva) - recon) ** 2).mean(axis=1)


def score_autoencoder(Xtr, Xva):  # pragma: no cover - requiere TensorFlow
    """Error de reconstrucción de un autoencoder entrenado con unidades normales."""
    import tensorflow as tf
    from tensorflow.keras import layers, models
    tf.random.set_seed(RS)
    d = Xtr.shape[1]
    ae = models.Sequential([
        layers.Input((d,)),
        layers.Dense(64, activation="relu"),
        layers.Dense(32, activation="relu"),
        layers.Dense(16, activation="relu"),
        layers.Dense(32, activation="relu"),
        layers.Dense(64, activation="relu"),
        layers.Dense(d, activation="linear"),
    ])
    ae.compile(optimizer="adam", loss="mse")
    ae.fit(Xtr, Xtr, epochs=30, batch_size=32, verbose=0)
    recon = ae.predict(Xva, verbose=0)
    return ((np.asarray(Xva) - recon) ** 2).mean(axis=1)


DETECTORES = {
    "Isolation Forest": score_iforest,
    "Mahalanobis": score_mahalanobis,
    "Error PCA": score_pca,
    "Autoencoder": score_autoencoder,
}


def _cv():
    return RepeatedStratifiedKFold(n_splits=config.CV_SPLITS, n_repeats=config.CV_REPEATS,
                                   random_state=RS)


# ------------------------------------------------------------------
# 7.1 Evaluación por validación cruzada (prevalencia real)
# ------------------------------------------------------------------
def evaluar_detector(score_fn, nombre, X: pd.DataFrame, y: pd.Series) -> pd.DataFrame:
    """En cada pliegue: pipeline y detector ajustados SOLO con normales de entrenamiento."""
    filas = []
    for pliegue, (idx_tr, idx_va) in enumerate(_cv().split(X, y)):
        idx_norm = idx_tr[y.iloc[idx_tr].values == 0]
        pipe, cols = ajustar_pipeline(X.iloc[idx_norm])
        Xtr = aplicar_pipeline(pipe, cols, X.iloc[idx_norm])
        Xva = aplicar_pipeline(pipe, cols, X.iloc[idx_va])
        s = score_fn(Xtr, Xva)
        yva = y.iloc[idx_va].values
        filas.append({"modelo": nombre, "pliegue": pliegue, "sensores": len(cols),
                      "roc_auc": roc_auc_score(yva, s),
                      "pr_auc": average_precision_score(yva, s)})
    return pd.DataFrame(filas)


def resumen_evaluacion(evaluacion: pd.DataFrame) -> pd.DataFrame:
    """Media, desviación e IC95 por detector, ordenado por PR-AUC (criterio del TFM)."""
    r = (evaluacion.groupby("modelo")
         .agg(roc_m=("roc_auc", "mean"), roc_s=("roc_auc", "std"),
              pr_m=("pr_auc", "mean"), pr_s=("pr_auc", "std"), n=("roc_auc", "count"))
         .reset_index())
    r["roc_ic"] = 1.96 * r["roc_s"] / np.sqrt(r["n"])
    r["pr_ic"] = 1.96 * r["pr_s"] / np.sqrt(r["n"])
    return r.sort_values("pr_m", ascending=False).reset_index(drop=True)


def seleccionar_motor(evaluacion: pd.DataFrame) -> str:
    """Celda 10: el motor es el detector con mayor PR-AUC medio."""
    return evaluacion.groupby("modelo")["pr_auc"].mean().idxmax()


# ------------------------------------------------------------------
# 7.3 Puntuación honesta por unidad (out-of-fold) y modelo final
# ------------------------------------------------------------------
def puntuaciones_oof(score_fn, X: pd.DataFrame, y: pd.Series) -> np.ndarray:
    """Cada unidad se puntúa sin haber intervenido en su propio entrenamiento."""
    suma, veces = np.zeros(len(X)), np.zeros(len(X))
    for idx_tr, idx_va in _cv().split(X, y):
        idx_norm = idx_tr[y.iloc[idx_tr].values == 0]
        pipe, cols = ajustar_pipeline(X.iloc[idx_norm])
        s = score_fn(aplicar_pipeline(pipe, cols, X.iloc[idx_norm]),
                     aplicar_pipeline(pipe, cols, X.iloc[idx_va]))
        suma[idx_va] += s
        veces[idx_va] += 1
    return suma / veces


def ajustar_modelo_final(X_ref_prep) -> IsolationForest:
    """Modelo ajustado con todas las normales; lo usa la capa de explicabilidad."""
    return IsolationForest(n_estimators=config.IFOREST_N_ESTIMATORS,
                           random_state=RS, n_jobs=-1).fit(X_ref_prep)


def ranking(score: np.ndarray, y: pd.Series) -> pd.DataFrame:
    """Unidades ordenadas de mayor a menor puntuación de anomalía."""
    df = pd.DataFrame({"unidad": np.arange(len(score)), "score": score,
                       "anomalia_real": y.values})
    df["percentil"] = df["score"].rank(pct=True)
    df = df.sort_values("score", ascending=False).reset_index(drop=True)
    df.insert(0, "posicion", np.arange(1, len(df) + 1))
    return df
