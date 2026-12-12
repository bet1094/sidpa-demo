"""Exporta los artefactos de models/ a JSON compactos para la web estática (web/public/data/).

Cada archivo es {"procedencia": ..., "datos": ...}. Cuando un archivo mezcla procedencias,
"procedencia" vale "mixta" y cada bloque interno lleva la suya.
"""
from __future__ import annotations

import inspect
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from src import config  # noqa: E402
from src import explainability as xai  # noqa: E402
from src import prioritization as pr  # noqa: E402
from src.artifacts import cargar  # noqa: E402
from src.fidelity import tabla_fidelidad  # noqa: E402

DESTINO = ROOT / "web" / "public" / "data"
FRACCIONES_FIXTURE = [0.01, 0.2, 0.5, 1.0]
RATIOS_FIXTURE = [2, 10, 20, 100]
RATIOS_SLIDER = [2, 5, 10, 15, 20, 30, 50, 75, 100]


def _r(x, n=6):
    """Redondea floats (también dentro de listas y dicts) y convierte tipos de numpy."""
    if isinstance(x, dict):
        return {str(k): _r(v, n) for k, v in x.items()}
    if isinstance(x, (list, tuple)):
        return [_r(v, n) for v in x]
    if isinstance(x, np.ndarray):
        return _r(x.tolist(), n)
    if isinstance(x, (np.integer,)):
        return int(x)
    if isinstance(x, (float, np.floating)):
        v = float(x)
        return None if np.isnan(v) else round(v, n)
    if isinstance(x, np.bool_):
        return bool(x)
    return x


def _filas(df: pd.DataFrame) -> list[dict]:
    return _r(df.to_dict(orient="records"))


def _nivel_num(nivel: str) -> int:
    return int(str(nivel).split(" - ")[0])


def _beeswarm(A, cols: list, top: int) -> dict:
    """Valores SHAP y z de la muestra del TFM para los `top` sensores más importantes."""
    sensores = A.importancia["sensor"].head(top).tolist()
    j = [cols.index(s) for s in sensores]
    idx = A.idx_muestra
    return {"sensores": sensores,
            "shap": _r(A.shap_valores[np.ix_(idx, j)].T, 4),
            "z": _r(A.X_prep[np.ix_(idx, j)].T, 3)}


def _bloques(A) -> dict[str, dict]:
    U = A.unidades
    y = A.y.to_numpy()
    score = A.score
    ref = A.referencia
    aud = A.auditoria

    resumen = {
        "procedencia": "recalculado",
        "datos": {
            "retrato": _r(aud["retrato"]),
            "motor": A.motor,
            "niveles": _filas(A.tabla_niveles.reset_index()),
            "detectadas_20": pr.detectadas_notebook(score, y, 0.2),
            "caso": int(A.caso),
            "sintesis": ref.get("sintesis"),
        },
    }

    calidad = {
        "procedencia": "recalculado",
        "datos": {
            "auditoria": _r({k: v for k, v in aud.items() if k != "retrato"}),
            "sensores": _filas(A.sensores),
            "ausencias": _filas(A.ausencias),
        },
    }

    explo = A.exploracion
    exploracion = {
        "procedencia": "mixta",
        "pca2": {"procedencia": "recalculado", "varianza": _r(explo["pca2_varianza"]),
                 "puntos": _r(A.proyecciones["pca2"], 4)},
        "pca3": {"procedencia": "anadida", "varianza": _r(explo["pca3_varianza"]),
                 "puntos": _r(A.proyecciones["pca3"], 4)},
        "dbscan": {"procedencia": "recalculado", **_r(explo["dbscan"]),
                   "etiquetas": _r(A.proyecciones["dbscan"])},
        "fcm": {"procedencia": "historico", **_r(ref["fcm"])},
        "anomalia": _r(y),
    }

    deteccion = {
        "procedencia": "mixta",
        "datos": {
            "resumen": _filas(A.resumen_eval),
            "pliegues": _filas(A.evaluacion),
            "linea_base_pr_auc": A.prevalencia,
            "motor": A.motor,
            "referencia": _r(ref["evaluacion_detectores"]),
        },
    }

    unidades = {
        "procedencia": "recalculado",
        "id": _r(U["unidad"].to_numpy()),
        "fecha": U["timestamp"].astype(str).tolist(),
        "score": [float(s) for s in U["score"]],
        "percentil": _r(U["percentil"].to_numpy()),
        "nivel": [_nivel_num(n) for n in U["nivel"]],
        "anomalia": _r(U["anomalia"].to_numpy()),
        "ausencias": _r(U["ausencias_%"].to_numpy(), 2),
        "orden": _r(np.argsort(score)[::-1]),
    }

    cols = list(A.columnas)
    explicabilidad = {
        "procedencia": "recalculado",
        "datos": {
            "importancia": _filas(A.importancia),
            "caso": int(A.caso),
            "informe_caso": ref.get("informe_caso"),
            "idx_muestra": _r(A.idx_muestra),
            "beeswarm": _beeswarm(A, cols, 20),
            "caso_score_notebook": ref.get("caso_score"),
        },
    }

    locales = {}
    for u in range(len(U)):
        sv = A.shap_valores[u]
        # mismo criterio que xai.contribuciones: las 12 mayores en valor absoluto
        idx = np.argsort(-np.abs(sv), kind="stable")[:12]
        top = [{"sensor": cols[i], "valor_z": round(float(A.X_prep[u][i]), 4),
                "contribucion": round(float(sv[i]), 6)} for i in idx]
        suma_top = sum(t["contribucion"] for t in top)
        salida = float(A.shap_base + sv.sum())
        inf = xai.informe_inspeccion(u, 0.0, 0.0, sv, A.X_prep[u], cols)
        locales[str(u)] = {"contrib": top, "resto": round(salida - A.shap_base - suma_top, 6),
                           "salida": round(salida, 6),
                           "puntuacion_final": round(float(xai.salida_a_puntuacion(salida)), 6),
                           "indicios": [{"sensor": d["sensor"], "sentido": d["sentido"],
                                         "desviaciones": round(d["desviaciones"], 4),
                                         "contribucion": round(d["contribucion"], 6)}
                                        for d in inf["indicios"]]}
    shap_local = {"procedencia": "recalculado", "base": round(float(A.shap_base), 6),
                  "n_sensores": len(cols), "unidades": locales}

    priorizacion = {
        "procedencia": "recalculado",
        "datos": {
            "niveles": _filas(A.tabla_niveles.reset_index()),
            "umbrales": {"critico": 0.98, "alto": 0.90, "vigilancia": 0.75},
            "acciones": {c.split(" - ")[0]: a for c, _, _, a in config.NIVELES},
            "curva": _filas(A.curva),
        },
    }

    banda = A.banda_azar
    simulador = {
        "procedencia": "simulacion",
        "banda_azar": {"media": _r(banda["media"].to_numpy()), "q_inf": _r(banda["q_inf"].to_numpy()),
                       "q_sup": _r(banda["q_sup"].to_numpy())},
        "n_simulaciones": inspect.signature(pr.banda_azar).parameters["n_sim"].default,
        "semilla": config.RANDOM_STATE,
        "coste_inspeccion": config.COSTE_INSPECCION,
        "coste_escape": config.COSTE_ESCAPE,
        "ratios_slider": RATIOS_SLIDER,
        "ratios_sensibilidad": list(config.RATIOS_SENSIBILIDAD),
    }

    metodo = {"procedencia": "recalculado", "datos": _filas(tabla_fidelidad(A)),
              "meta": _r(A.meta),
              # Solo el nombre del archivo: nunca rutas locales de la máquina de la autora.
              "referencia": {"fuente": Path(str(ref.get("_fuente", "SIDPA.ipynb"))).name,
                             "sha256_notebook": ref.get("_sha256_notebook"),
                             "entorno_original": ref.get("entorno_original")}}

    fixtures = {
        "inspeccion": {str(f): _r(pr.resultado_inspeccion(score, y, f), 10) for f in FRACCIONES_FIXTURE},
        "politica": {str(r): _r(pr.politica_optima(score, y, 1, r), 10) for r in RATIOS_FIXTURE},
        "sensibilidad": _r(pr.sensibilidad_costes(score, y).to_dict(orient="records"), 10),
        "detectadas_20": pr.detectadas_notebook(score, y, 0.2),
    }

    return {"resumen": resumen, "calidad": calidad, "exploracion": exploracion,
            "deteccion": deteccion, "unidades": unidades, "explicabilidad": explicabilidad,
            "shap_local": shap_local, "priorizacion": priorizacion, "simulador": simulador,
            "metodo": metodo, "fixtures": fixtures}


def exportar(destino: Path = DESTINO) -> dict[str, Path]:
    destino = Path(destino)
    destino.mkdir(parents=True, exist_ok=True)
    rutas = {}
    for nombre, contenido in _bloques(cargar()).items():
        ruta = destino / f"{nombre}.json"
        ruta.write_text(json.dumps(contenido, ensure_ascii=False, separators=(",", ":")),
                        encoding="utf-8")
        rutas[nombre] = ruta
    return rutas


def main() -> None:
    rutas = exportar()
    total = sum(p.stat().st_size for p in rutas.values())
    for n, p in rutas.items():
        print(f"{n:15s} {p.stat().st_size / 1024:8.1f} KB")
    print(f"{'total':15s} {total / 1024:8.1f} KB")


if __name__ == "__main__":
    main()
