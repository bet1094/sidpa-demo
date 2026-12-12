"""Pruebas de la interfaz con streamlit.testing (AppTest): cada página se ejecuta sin errores
y los controles responden."""
from pathlib import Path

import pytest
from streamlit.testing.v1 import AppTest

ROOT = Path(__file__).resolve().parent.parent
PAGINAS = sorted((ROOT / "views").glob("*.py"))


def _app(pagina: Path) -> AppTest:
    """Ejecuta una página con el estilo cargado, como lo haría app.py."""
    codigo = f"""
import sys; sys.path.insert(0, r"{ROOT}")
import os; os.chdir(r"{ROOT}")
from src import ui
ui.aplicar_estilo()
exec(open(r"{pagina}", encoding="utf-8").read())
"""
    return AppTest.from_string(codigo, default_timeout=120)


@pytest.mark.parametrize("pagina", PAGINAS, ids=lambda p: p.stem)
def test_pagina_sin_excepciones(pagina):
    at = _app(pagina).run()
    assert not at.exception, [e.value for e in at.exception]
    assert at.error == [] or all("Faltan" not in e.value for e in at.error)


def test_app_principal_arranca():
    at = AppTest.from_file(str(ROOT / "app.py"), default_timeout=120).run()
    assert not at.exception, [e.value for e in at.exception]


def test_simulador_slider_cambia_resultado():
    at = _app(ROOT / "views" / "6_simulador.py").run()
    md_20 = " ".join(m.value for m in at.markdown)
    assert "314" in md_20 or "313" in md_20  # 20 % de 1.567 unidades
    at.slider[0].set_value(50.0).run()
    assert not at.exception
    md_50 = " ".join(m.value for m in at.markdown)
    assert "784" in md_50 or "783" in md_50
    assert md_20 != md_50


def test_simulador_ratio_coste():
    at = _app(ROOT / "views" / "6_simulador.py").run()
    at.select_slider[0].set_value(10).run()
    assert not at.exception
    assert any("12,7 %" in m.value for m in at.markdown)  # TFM: ratio 10:1 → 12,7 %


def test_deteccion_consulta_individual():
    at = _app(ROOT / "views" / "3b_puntuacion.py").run()
    at.number_input(key="unidad_deteccion").set_value(10).run()
    assert not at.exception
    assert any("Unidad 10<" in m.value for m in at.markdown)


def test_deteccion_filtro_solo_anomalas():
    at = _app(ROOT / "views" / "3b_puntuacion.py").run()
    at.selectbox[0].set_value("Solo anómalas (Fail)").run()
    assert not at.exception
    assert any("104 unidades cumplen el filtro" in c.value for c in at.caption)


def test_explicabilidad_otra_unidad():
    at = _app(ROOT / "views" / "4_explicabilidad.py").run()
    assert any("Unidad 634" in m.value or "unidad 634" in m.value for m in at.markdown)
    at.radio[0].set_value("Elegir otra unidad").run()
    assert not at.exception


def test_calidad_filtro_estados():
    at = _app(ROOT / "views" / "2_calidad_datos.py").run()
    at.multiselect[0].set_value(["Redundante"]).run()
    assert not at.exception
    assert any("mostrando 171" in c.value for c in at.caption)


def test_calidad_pestana_exploracion():
    at = _app(ROOT / "views" / "2_calidad_datos.py").run()
    assert not at.exception
    md = " ".join(m.value for m in at.markdown)
    assert "13 de 104" in md            # DBSCAN recalculado: anomalías aisladas como ruido
    assert "Histórico TFM" in md        # Fuzzy C-Means con las cifras del notebook
    assert "Añadida en la demo" in md   # PCA 3D marcada como añadida
