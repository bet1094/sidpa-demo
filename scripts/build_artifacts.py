"""Reconstruye todos los artefactos de la demo ejecutando la lógica del notebook SIDPA.

    python scripts/build_artifacts.py                 # IF, Mahalanobis y Error PCA
    python scripts/build_artifacts.py --autoencoder   # además el autoencoder (requiere TensorFlow)

Salidas en models/. La app solo lee estos ficheros; no entrena nada al arrancar.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import platform
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import sklearn

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from src import config  # noqa: E402
from src import anomaly_detection as ad  # noqa: E402
from src import data_processing as dp  # noqa: E402
from src import explainability as xai  # noqa: E402
from src import prioritization as pr  # noqa: E402
sys.path.insert(0, str(ROOT / "scripts"))
import build_exploracion  # noqa: E402

M = config.MODELS_DIR


def log(msg):
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


def main(con_autoencoder: bool):
    np.random.seed(config.RANDOM_STATE)
    M.mkdir(exist_ok=True)
    t0 = time.time()

    log("Cargando SECOM")
    X, y, t = dp.cargar_secom()

    # ---------------- Auditoría ----------------
    log("Auditoría de calidad")
    retrato = dp.retrato_inicial(X, y, t)
    falt, aus = dp.auditoria_ausencias(X)
    var = dp.auditoria_variabilidad(X)
    corr_pares, red = dp.auditoria_redundancia(X)
    conteos, bordes = np.histogram(corr_pares, bins=60)

    X_ref = X[y == 0]
    pipe, cols = dp.ajustar_pipeline(X_ref)
    emb = dp.embudo_depuracion(X, X_ref, cols)
    sensores = dp.clasificar_sensores(X_ref, cols)
    sensores.to_csv(M / "sensores.csv", index=False)
    falt.rename("ausencias").rename_axis("sensor").reset_index().to_csv(
        M / "ausencias_por_sensor.csv", index=False)

    auditoria = {
        "retrato": retrato,
        "ausencias": aus,
        "variabilidad": {k: v for k, v in var.items() if k != "desviacion"},
        "redundancia": red,
        "histograma_correlacion": {"conteos": conteos.tolist(), "bordes": bordes.tolist()},
        "embudo": {"iniciales": emb.iniciales, "fiables": emb.fiables,
                   "con_variabilidad": emb.con_variabilidad, "finales": emb.finales},
    }
    (M / "auditoria.json").write_text(json.dumps(auditoria, ensure_ascii=False, indent=2),
                                      encoding="utf-8")

    # ---------------- Evaluación (Cap. 7.1) ----------------
    detectores = ["Isolation Forest", "Mahalanobis", "Error PCA"]
    if con_autoencoder:
        detectores.append("Autoencoder")
    partes = []
    for nombre in detectores:
        log(f"Validación cruzada 5x3: {nombre}")
        partes.append(ad.evaluar_detector(ad.DETECTORES[nombre], nombre, X, y))
    evaluacion = pd.concat(partes, ignore_index=True)
    evaluacion.to_csv(M / "evaluacion_detectores.csv", index=False)

    # ---------------- Motor definitivo (Cap. 7.3) ----------------
    log("Puntuación out-of-fold con Isolation Forest")
    score_oof = ad.puntuaciones_oof(ad.score_iforest, X, y)

    X_ref_prep = dp.aplicar_pipeline(pipe, cols, X_ref)
    X_all_prep = dp.aplicar_pipeline(pipe, cols, X)
    log("Isolation Forest final (todas las normales)")
    iso_final = ad.ajustar_modelo_final(X_ref_prep)
    score_ilustra = -iso_final.score_samples(X_all_prep)   # celda 6.2

    sistema = pr.construir_sistema(score_oof, y)
    unidades = pd.DataFrame({
        "unidad": np.arange(len(X)),
        "timestamp": t.dt.strftime("%Y-%m-%d %H:%M:%S"),
        "anomalia": y.values,
        "score": score_oof,
        "percentil": sistema["percentil"].values,
        "nivel": sistema["nivel"].values,
        "score_modelo_final": score_ilustra,
        "ausencias_%": (100 * X.isna().mean(axis=1)).round(2).values,
    })
    unidades.to_csv(M / "unidades.csv", index=False)

    log("Exploración estructural (PCA 2D/3D y DBSCAN)")
    build_exploracion.construir(X, y, pipe, cols)

    joblib.dump({"pipeline": pipe, "columnas": list(cols)}, M / "pipeline.joblib", compress=3)
    joblib.dump(iso_final, M / "isolation_forest.joblib", compress=3)
    np.savez_compressed(M / "X_preparado.npz", X=X_all_prep.astype(np.float32),
                        columnas=np.array(list(cols)))

    # ---------------- Explicabilidad (Cap. 8) ----------------
    log("SHAP TreeExplainer sobre las 1.567 unidades")
    X_all_prep_df = pd.DataFrame(X_all_prep, columns=cols, index=X.index)
    sv, base = xai.calcular_shap(iso_final, X_all_prep_df)
    idx_muestra = xai.muestra_shap(y)
    imp = xai.importancia_global(sv[idx_muestra], cols)
    imp.to_csv(M / "importancia_shap.csv", index=False)
    caso = xai.unidad_caso_notebook(y, idx_muestra, score_oof)
    np.savez_compressed(M / "shap.npz", valores=sv.astype(np.float32), base=base,
                        idx_muestra=idx_muestra, caso=caso)

    # ---------------- Metadatos ----------------
    datos_hash = hashlib.sha256((config.DATA_DIR / "secom.data").read_bytes()).hexdigest()
    meta = {
        "generado": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "duracion_s": round(time.time() - t0, 1),
        "python": platform.python_version(),
        "numpy": np.__version__, "pandas": pd.__version__, "scikit-learn": sklearn.__version__,
        "shap": __import__("shap").__version__,
        "sha256_secom_data": datos_hash,
        "detectores_recalculados": detectores,
        "autoencoder_recalculado": con_autoencoder,
        "caso_unidad": caso,
    }
    (M / "build_metadata.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")

    log(f"Listo en {meta['duracion_s']} s")
    r = ad.resumen_evaluacion(evaluacion)
    print(r.round(4).to_string(index=False))
    print("Embudo:", auditoria["embudo"])
    print("Caso unidad:", caso, "score", round(score_oof[caso], 4))
    print("Detectadas al 20 % (criterio notebook):",
          round(100 * pr.detectadas_notebook(score_oof, y, 0.20), 2))
    print(pr.tabla_niveles(sistema).round(3).to_string())
    print(imp.head(12).round(4).to_string(index=False))


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--autoencoder", action="store_true",
                    help="Recalcular también el autoencoder (requiere TensorFlow).")
    main(ap.parse_args().autoencoder)
