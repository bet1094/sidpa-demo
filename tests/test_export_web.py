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
    texto = " ".join(p.read_text("utf-8") for p in rutas.values()).lower()
    for palabra in ("presión", "presion", "temperatura", "flujo"):
        assert palabra not in texto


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
