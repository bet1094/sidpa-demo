"""Pruebas del motor: datos, auditoría, pipeline, priorización y explicabilidad.

Comparan los cálculos con las cifras impresas en el notebook original
(models/referencia_notebook.json).
"""
import json

import numpy as np
import pandas as pd
import pytest

from src import config
from src import data_processing as dp
from src import prioritization as pr
from src import explainability as xai

REF = json.loads((config.MODELS_DIR / "referencia_notebook.json").read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def secom():
    return dp.cargar_secom()


# ---------------- Datos y auditoría ----------------
def test_dimensiones(secom):
    X, y, t = secom
    assert X.shape == (REF["unidades"], REF["sensores_iniciales"]) == (1567, 590)
    assert int(y.sum()) == REF["anomalias"] == 104
    assert round(100 * y.mean(), 2) == REF["prevalencia_pct"] == 6.64
    assert set(y.unique()) == {0, 1}
    assert t.notna().all()


def test_auditoria(secom):
    X, y, t = secom
    _, aus = dp.auditoria_ausencias(X)
    assert aus["sensores_con_huecos"] == REF["sensores_con_huecos"]
    assert aus["sensores_criticos"] == REF["sensores_mas_50pct"]
    assert round(100 * aus["ausencia_global"], 2) == REF["ausencia_global_pct"]
    var = dp.auditoria_variabilidad(X)
    assert var["constantes"] == REF["sensores_constantes"]
    assert var["casi_constantes"] == REF["sensores_casi_constantes"]
    _, red = dp.auditoria_redundancia(X)
    assert red["pares_altos"] == REF["pares_redundantes"]
    assert red["sensores_implicados"] == REF["sensores_redundantes_implicados"]


def test_pipeline_embudo(secom):
    X, y, t = secom
    X_ref = X[y == 0]
    pipe, cols = dp.ajustar_pipeline(X_ref)
    e = dp.embudo_depuracion(X, X_ref, cols)
    assert (e.iniciales, e.fiables, e.con_variabilidad, e.finales) == \
        tuple(REF["embudo"][k] for k in ("iniciales", "fiables", "con_variabilidad", "finales")) == \
        (590, 562, 436, 265)
    Z = dp.aplicar_pipeline(pipe, cols, X)
    assert Z.shape == (1567, 265)
    assert not np.isnan(Z).any()
    # Estandarizado con las normales: media ~0 y desviación ~1 en ellas
    Zr = dp.aplicar_pipeline(pipe, cols, X_ref)
    assert np.allclose(Zr.mean(axis=0), 0, atol=1e-8)


def test_clasificacion_sensores_cuadra(secom):
    X, y, t = secom
    X_ref = X[y == 0]
    _, cols = dp.ajustar_pipeline(X_ref)
    s = dp.clasificar_sensores(X_ref, cols)
    c = s["estado"].value_counts()
    assert c["Conservado"] == 265
    assert c["Exceso de ausencias"] == 28
    assert c["Sin variabilidad"] == 126
    assert c["Redundante"] == 171


# ---------------- Priorización ----------------
def test_asignar_nivel_umbrales():
    assert pr.asignar_nivel(0.99) == "1 - Crítico"
    assert pr.asignar_nivel(0.98) == "1 - Crítico"
    assert pr.asignar_nivel(0.979) == "2 - Alto"
    assert pr.asignar_nivel(0.90) == "2 - Alto"
    assert pr.asignar_nivel(0.75) == "3 - Vigilancia"
    assert pr.asignar_nivel(0.7499) == "4 - Normal"


def test_curva_ganancia_sintetica():
    score = np.array([0.9, 0.8, 0.7, 0.1])
    y = np.array([1, 0, 1, 0])
    g = pr.curva_ganancia(score, y)
    assert list(g["anomalias_detectadas"]) == [1, 1, 2, 2]
    assert g["frac_detectada"].iloc[-1] == 1.0
    r = pr.resultado_inspeccion(score, y, 0.5)
    assert r["k"] == 2 and r["detectadas"] == 1 and r["azar_esperado"] == 1.0


def test_resultado_inspeccion_extremos():
    rng = np.random.default_rng(0)
    y = (rng.random(200) < .1).astype(int)
    s = rng.random(200)
    assert pr.resultado_inspeccion(s, y, 1.0)["recall"] == 1.0
    assert pr.resultado_inspeccion(s, y, 0.0)["detectadas"] == 0


def test_banda_azar_contiene_diagonal():
    y = np.r_[np.ones(10), np.zeros(90)].astype(int)
    b = pr.banda_azar(y, n_sim=300)
    frac = b["k"] / len(y)
    assert ((b["q_inf"] <= frac + 1e-9) & (frac - 1e-9 <= b["q_sup"])).mean() > 0.95
    assert np.allclose(b["media"], frac, atol=0.03)


def test_coste_coincide_formula():
    score = np.array([0.9, 0.8, 0.7, 0.1])
    y = np.array([1, 0, 1, 0])
    c = pr.curva_coste(score, y, 1, 20)
    # k=1: 1 + 20*(2-1) = 21 ; k=3: 3 + 0 = 3
    assert list(c["coste"]) == [21, 22, 3, 4]
    assert pr.politica_optima(score, y, 1, 20)["k_opt"] == 3


def test_muestra_shap_semilla(secom):
    X, y, t = secom
    idx = xai.muestra_shap(y)
    assert len(idx) == 104 + 400
    assert y.values[idx].sum() == 104
    assert np.array_equal(idx, np.sort(idx))
    assert np.array_equal(idx, xai.muestra_shap(y))  # determinista
