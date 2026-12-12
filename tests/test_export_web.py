import json
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

from export_web import exportar  # noqa: E402


@pytest.fixture(scope="module")
def rutas(tmp_path_factory):
    return exportar(tmp_path_factory.mktemp("data"))


def _leer(rutas, nombre):
    return json.loads(rutas[nombre].read_text("utf-8"))


def test_exporta_todos_los_archivos(rutas):
    assert set(rutas) == {"resumen", "calidad", "exploracion", "deteccion", "unidades",
                          "explicabilidad", "shap_local", "priorizacion", "simulador",
                          "metodo", "fixtures"}


def test_unidades_y_orden(rutas):
    u = _leer(rutas, "unidades")
    assert len(u["id"]) == 1567 and sum(u["anomalia"]) == 104
    assert sorted(u["orden"]) == list(range(1567))
    assert u["score"][u["orden"][0]] == max(u["score"])
    assert set(u["nivel"]) == {1, 2, 3, 4}


def test_fixtures_cifras_tfm(rutas):
    f = _leer(rutas, "fixtures")
    sens = {r["ratio"]: r for r in f["sensibilidad"]}
    assert round(sens[10]["pct_inspeccionado"], 1) == 12.7
    assert round(100 * f["detectadas_20"]) == 32


def test_metodo_todo_coincide(rutas):
    m = _leer(rutas, "metodo")
    assert len(m["datos"]) == 63 and all(r["coincide"] for r in m["datos"])


def test_sin_tipos_de_sensor(rutas):
    import re
    texto = " ".join(p.read_text("utf-8") for p in rutas.values())
    # todo nombre de sensor es anónimo: sensor_NNN
    nombres = set(re.findall(r'"sensor":"([^"]+)"', texto))
    assert nombres and all(re.fullmatch(r"sensor_\d{3}", n) for n in nombres)
    # ningún tipo físico de sensor (la acción «Flujo estándar de producción» del TFM no es un sensor)
    limpio = texto.lower().replace("flujo estándar de producción", "")
    for palabra in ("presión", "presion", "temperatura", "flujo", "caudal", "voltaje"):
        assert palabra not in limpio


def test_cada_bloque_tiene_procedencia(rutas):
    validas = {"recalculado", "historico", "simulacion", "anadida", "mixta"}
    for nombre in rutas:
        if nombre == "fixtures":
            continue
        assert _leer(rutas, nombre)["procedencia"] in validas, nombre


def test_shap_local_caso_634(rutas):
    s = _leer(rutas, "shap_local")
    c = s["unidades"]["634"]
    assert len(c["contrib"]) == 12
    assert abs(s["base"] + sum(x["contribucion"] for x in c["contrib"]) + c["resto"] - c["salida"]) < 1e-4


def test_informe_caso_634_coincide_con_notebook(rutas):
    s = _leer(rutas, "shap_local")["unidades"]["634"]
    assert [d["sensor"] for d in s["indicios"]] == ["sensor_199", "sensor_204", "sensor_196"]
    assert 0 < s["puntuacion_final"] < 1


def test_acciones_por_nivel(rutas):
    p = _leer(rutas, "priorizacion")["datos"]
    assert p["acciones"]["1"] == "Inspección inmediata prioritaria"
    assert len(p["acciones"]) == 4


def test_beeswarm_muestra_tfm(rutas):
    b = _leer(rutas, "explicabilidad")["datos"]["beeswarm"]
    assert len(b["sensores"]) == 20
    assert len(b["shap"]) == 20 and len(b["shap"][0]) == 504
    assert len(b["z"][0]) == 504


def test_metodo_referencia_sin_rutas_locales(rutas):
    m = _leer(rutas, "metodo")
    ref = m["referencia"]
    assert ref["fuente"] == "SIDPA.ipynb"
    assert ref["entorno_original"]["scikit-learn"] == "1.6.1"
    texto = rutas["metodo"].read_text("utf-8")
    assert "Usuario" not in texto and ":\\\\" not in texto and "Desktop" not in texto


def test_parametros_de_simulacion_y_sensores(rutas):
    s = _leer(rutas, "simulador")
    assert s["n_simulaciones"] == 1000 and s["semilla"] == 42
    assert _leer(rutas, "shap_local")["n_sensores"] == 265
