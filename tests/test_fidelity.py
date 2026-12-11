"""Fidelidad científica: los artefactos de la demo frente al notebook original."""
import numpy as np
import pytest

from src import artifacts
from src import fidelity
from src import prioritization as pr


@pytest.fixture(scope="module")
def A():
    return artifacts.cargar()


def test_artefactos_completos():
    assert artifacts.faltantes() == []


def test_cifras_clave_del_tfm(A):
    """Cifras de referencia indicadas en el enunciado de la demo."""
    rt = A.auditoria["retrato"]
    assert rt["unidades"] == 1567
    assert rt["sensores"] == 590
    assert rt["anomalias"] == 104
    assert round(100 * rt["prevalencia"], 2) == 6.64
    assert A.auditoria["embudo"]["finales"] == 265
    assert A.motor == "Isolation Forest"
    r = A.resumen_eval.set_index("modelo")
    assert round(r.loc["Isolation Forest", "pr_m"], 3) == 0.139
    assert round(r.loc["Isolation Forest", "roc_m"], 3) == 0.578
    assert round(100 * pr.detectadas_notebook(A.score, A.y, 0.20)) == 32


def test_caso_unidad_634(A):
    assert A.caso == 634
    assert round(float(A.score[634]), 4) == 0.5273
    assert A.unidades.loc[634, "nivel"] == "1 - Crítico"
    assert A.unidades.loc[634, "anomalia"] == 1


def test_tabla_fidelidad_todo_coincide(A):
    t = fidelity.tabla_fidelidad(A)
    dif = t[~t["coincide"]]
    assert dif.empty, "\n" + dif.to_string()


def test_niveles_suman_total(A):
    tn = A.tabla_niveles
    assert tn["unidades"].sum() == 1567
    assert tn["anomalias"].sum() == 104
    assert list(tn["unidades"]) == [32, 125, 235, 1175]


def test_shap_aditividad(A):
    """base + suma de contribuciones = −profundidad media de aislamiento, y su transformación
    2^(x / c(256)) reproduce la puntuación del modelo final (−score_samples)."""
    from src.explainability import salida_a_puntuacion
    recon = A.shap_base + A.shap_valores.sum(axis=1).astype(float)
    assert np.allclose(salida_a_puntuacion(recon), A.unidades["score_modelo_final"].values, atol=1e-4)


def test_shap_dimensiones(A):
    assert A.shap_valores.shape == (1567, 265)
    assert A.X_prep.shape == (1567, 265)
    assert len(A.columnas) == 265
    assert len(A.idx_muestra) == 504


def test_score_oof_ordenacion(A):
    """La puntuación media de las anomalías supera la de las normales (motor mejor que azar)."""
    u = A.unidades
    assert u.loc[u.anomalia == 1, "score"].mean() > u.loc[u.anomalia == 0, "score"].mean()
    assert 0 < u["percentil"].min() and u["percentil"].max() == 1.0
