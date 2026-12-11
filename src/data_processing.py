"""Adquisición, auditoría de calidad y pipeline de depuración (Capítulos 1, 3 y 4 del TFM).

Las funciones reproducen literalmente la lógica del notebook SIDPA.ipynb.
"""
from __future__ import annotations

import urllib.request
from dataclasses import dataclass
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.feature_selection import VarianceThreshold
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from . import config


# ------------------------------------------------------------------
# 1.1 Adquisición
# ------------------------------------------------------------------
def descargar_secom(data_dir: Path = config.DATA_DIR) -> None:
    """Descarga SECOM desde UCI si no está en disco (igual que el notebook)."""
    data_dir.mkdir(parents=True, exist_ok=True)
    for f in ("secom.data", "secom_labels.data"):
        destino = data_dir / f
        if not destino.exists():
            urllib.request.urlretrieve(config.SECOM_URL + f, destino)


def cargar_secom(data_dir: Path = config.DATA_DIR):
    """Devuelve (X, y, t): lecturas de sensores, etiqueta (1 = anomalía) y marca temporal."""
    if not (data_dir / "secom.data").exists():
        descargar_secom(data_dir)
    X = pd.read_csv(data_dir / "secom.data", sep=r"\s+", header=None, na_values="NaN")
    X.columns = [f"sensor_{i:03d}" for i in range(X.shape[1])]

    lineas = (data_dir / "secom_labels.data").read_text(encoding="utf-8").strip().splitlines()
    clases, marcas = [], []
    for ln in lineas:
        p = ln.strip().split(maxsplit=1)
        clases.append(int(float(p[0])))
        marcas.append(p[1].strip().strip('"') if len(p) > 1 else None)

    # Convención del sistema: 1 = anomalía (Fail), 0 = normal (Pass)
    y = pd.Series([1 if c == 1 else 0 for c in clases], name="anomalia")
    t = pd.to_datetime(pd.Series(marcas), format="%d/%m/%Y %H:%M:%S",
                       errors="coerce").rename("timestamp")
    return X, y, t


# ------------------------------------------------------------------
# 2.2 y 3. Auditoría de calidad
# ------------------------------------------------------------------
def retrato_inicial(X: pd.DataFrame, y: pd.Series, t: pd.Series) -> dict:
    tasa = float(y.mean())
    return {
        "unidades": int(X.shape[0]),
        "sensores": int(X.shape[1]),
        "anomalias": int(y.sum()),
        "normales": int((y == 0).sum()),
        "prevalencia": tasa,
        "desbalance": (1 - tasa) / tasa,
        "ausencia_global": float(X.isna().mean().mean()),
        "fecha_inicio": t.min().strftime("%d/%m/%Y"),
        "fecha_fin": t.max().strftime("%d/%m/%Y"),
    }


def auditoria_ausencias(X: pd.DataFrame, umbral: float = config.UMBRAL_FALTANTES):
    """Celda 3.1. Devuelve (proporción de huecos por sensor ordenada, resumen)."""
    faltantes = X.isna().mean().sort_values(ascending=False)
    resumen = {
        "sensores_con_huecos": int((faltantes > 0).sum()),
        "sensores_criticos": int((faltantes > umbral).sum()),
        "ausencia_global": float(X.isna().mean().mean()),
        "umbral": umbral,
    }
    return faltantes, resumen


def auditoria_variabilidad(X: pd.DataFrame) -> dict:
    """Celda 3.2 (primera parte): sensores constantes y casi constantes."""
    desv = X.std()
    return {
        "constantes": int((desv == 0).sum()),
        "casi_constantes": int(((desv > 0) & (desv < 1e-3)).sum()),
        "desviacion": desv,
    }


def auditoria_redundancia(X: pd.DataFrame, umbral: float = config.UMBRAL_CORR):
    """Celda 3.2 (segunda parte). Devuelve (correlaciones de todos los pares, resumen)."""
    desv = X.std()
    variables = X.loc[:, desv > 0]
    corr = variables.corr().abs()
    triangulo = np.triu(np.ones(corr.shape, dtype=bool), k=1)
    sup = corr.where(triangulo)
    altos = sup > umbral
    resumen = {
        "pares_altos": int(altos.sum().sum()),
        "sensores_implicados": int((altos.any(axis=0) | altos.any(axis=1)).sum()),
        "umbral": umbral,
    }
    # pandas 2.x (versión del notebook) descartaba los NaN en stack(); pandas 3 no.
    return sup.stack().dropna().values, resumen


# ------------------------------------------------------------------
# 4.1 Pipeline de monitorización (ajustado SOLO con unidades normales)
# ------------------------------------------------------------------
def ajustar_pipeline(X_ref: pd.DataFrame,
                     umbral_faltantes: float = config.UMBRAL_FALTANTES,
                     umbral_std: float = config.UMBRAL_STD,
                     umbral_corr: float = config.UMBRAL_CORR):
    """Réplica exacta de `ajustar_pipeline` del notebook."""
    cols = X_ref.columns[X_ref.isna().mean() <= umbral_faltantes]       # fiables
    desv = X_ref[cols].std()
    cols = desv[desv > umbral_std].index                               # con variabilidad
    corr = X_ref[cols].corr().abs()                                    # redundancia
    superior = corr.where(np.triu(np.ones(corr.shape, dtype=bool), k=1))
    descartar = [c for c in superior.columns if (superior[c] > umbral_corr).any()]
    cols = cols.drop(descartar)
    pipe = Pipeline([("imputacion", SimpleImputer(strategy="median")),
                     ("varianza", VarianceThreshold(0.0)),
                     ("escalado", StandardScaler())]).fit(X_ref[cols])
    return pipe, cols


def aplicar_pipeline(pipe, cols, X_new: pd.DataFrame):
    """Aplica un pipeline ya ajustado a nuevas unidades."""
    return pipe.transform(X_new[cols])


@dataclass
class Embudo:
    iniciales: int
    fiables: int
    con_variabilidad: int
    finales: int

    @property
    def etapas(self):
        return [
            ("Sensores iniciales", self.iniciales, 0),
            ("Descartados por exceso de ausencias (> 50 %)", self.fiables, self.iniciales - self.fiables),
            ("Descartados por falta de variabilidad", self.con_variabilidad, self.fiables - self.con_variabilidad),
            ("Descartados por redundancia (|r| > 0,95)", self.finales, self.con_variabilidad - self.finales),
        ]


def embudo_depuracion(X: pd.DataFrame, X_ref: pd.DataFrame, cols_finales) -> Embudo:
    """Celda 4.1: recuento de sensores en cada etapa del pipeline."""
    mask = X_ref.isna().mean() <= config.UMBRAL_FALTANTES
    desv = X_ref.loc[:, mask].std()
    return Embudo(
        iniciales=int(X.shape[1]),
        fiables=int(mask.sum()),
        con_variabilidad=int((desv > config.UMBRAL_STD).sum()),
        finales=int(len(cols_finales)),
    )


def clasificar_sensores(X_ref: pd.DataFrame, cols_finales) -> pd.DataFrame:
    """Motivo por el que cada sensor se conserva o se descarta en el pipeline ajustado
    con todas las unidades normales (mismo criterio y orden que ajustar_pipeline)."""
    falt = X_ref.isna().mean()
    motivo = pd.Series("Conservado", index=X_ref.columns)
    no_fiable = falt > config.UMBRAL_FALTANTES
    motivo[no_fiable] = "Exceso de ausencias"
    desv = X_ref.loc[:, ~no_fiable].std()
    sin_var = desv[desv <= config.UMBRAL_STD].index
    motivo[sin_var] = "Sin variabilidad"
    restantes = desv[desv > config.UMBRAL_STD].index
    redund = [c for c in restantes if c not in set(cols_finales)]
    motivo[redund] = "Redundante"
    return pd.DataFrame({
        "sensor": X_ref.columns,
        "ausencias_%": (100 * falt).round(2).values,
        "desv_tipica": X_ref.std().values,
        "estado": motivo.values,
    })
