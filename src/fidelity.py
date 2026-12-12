"""Contraste de las cifras recalculadas con las impresas en el notebook original."""
from __future__ import annotations

import pandas as pd

from . import prioritization as pr


def _fila(indicador, notebook, demo, tolerancia, fmt="{:.4f}", nota=""):
    if isinstance(notebook, str) or isinstance(demo, str):
        ok = str(notebook) == str(demo)
        nb_s, demo_s = str(notebook), str(demo)
    else:
        ok = abs(float(notebook) - float(demo)) <= tolerancia
        nb_s, demo_s = fmt.format(notebook), fmt.format(demo)
    return {"indicador": indicador, "notebook": nb_s, "demo": demo_s,
            "tolerancia": "exacto" if tolerancia == 0 else f"±{tolerancia:g}",
            "coincide": bool(ok), "nota": nota}


def tabla_fidelidad(A) -> pd.DataFrame:
    ref = A.referencia
    au = A.auditoria
    rt = au["retrato"]
    r = A.resumen_eval.set_index("modelo")
    tn = A.tabla_niveles
    entero = "{:.0f}"
    filas = [
        _fila("Unidades", ref["unidades"], rt["unidades"], 0, entero),
        _fila("Sensores iniciales", ref["sensores_iniciales"], rt["sensores"], 0, entero),
        _fila("Anomalías (Fail)", ref["anomalias"], rt["anomalias"], 0, entero),
        _fila("Prevalencia (%)", ref["prevalencia_pct"], 100 * rt["prevalencia"], 0.005, "{:.2f}"),
        _fila("Lecturas ausentes globales (%)", ref["ausencia_global_pct"],
              100 * rt["ausencia_global"], 0.005, "{:.2f}"),
        _fila("Sensores con alguna ausencia", ref["sensores_con_huecos"],
              au["ausencias"]["sensores_con_huecos"], 0, entero),
        _fila("Sensores con > 50 % ausente", ref["sensores_mas_50pct"],
              au["ausencias"]["sensores_criticos"], 0, entero),
        _fila("Sensores constantes", ref["sensores_constantes"], au["variabilidad"]["constantes"], 0, entero),
        _fila("Sensores casi constantes", ref["sensores_casi_constantes"],
              au["variabilidad"]["casi_constantes"], 0, entero),
        _fila("Pares redundantes (|r| > 0,95)", ref["pares_redundantes"],
              au["redundancia"]["pares_altos"], 0, entero),
        _fila("Sensores implicados en redundancia", ref["sensores_redundantes_implicados"],
              au["redundancia"]["sensores_implicados"], 0, entero),
        _fila("Sensores tras descartar no fiables", ref["embudo"]["fiables"], au["embudo"]["fiables"], 0, entero),
        _fila("Sensores tras descartar sin variabilidad", ref["embudo"]["con_variabilidad"],
              au["embudo"]["con_variabilidad"], 0, entero),
        _fila("Sensores finales del motor", ref["embudo"]["finales"], au["embudo"]["finales"], 0, entero),
    ]
    ex = A.exploracion
    db, rdb = ex["dbscan"], ref["dbscan"]
    filas += [
        _fila("PCA: varianza CP1 (%)", ref["pca_varianza_pct"]["cp1"], 100 * ex["pca2_varianza"][0], 0.05, "{:.1f}"),
        _fila("PCA: varianza CP2 (%)", ref["pca_varianza_pct"]["cp2"], 100 * ex["pca2_varianza"][1], 0.05, "{:.1f}"),
        _fila("DBSCAN: eps automático", rdb["eps"], db["eps"], 0.005, "{:.2f}"),
        _fila("DBSCAN: grupos encontrados", rdb["grupos"], db["grupos"], 0, entero),
        _fila("DBSCAN: puntos de ruido", rdb["ruido"], db["ruido"], 0, entero),
        _fila("DBSCAN: anomalías en el ruido", rdb["tabla"]["ruido"]["anomala"],
              db["tabla"]["ruido"]["anomala"], 0, entero),
        _fila("DBSCAN: anomalías capturadas como ruido (%)", rdb["recall_ruido_pct"],
              100 * db["recall_ruido"], 0.05, "{:.1f}"),
    ]
    for modelo, h in ref["evaluacion_detectores"].items():
        if modelo not in r.index:
            continue
        origen = r.loc[modelo, "origen"]
        nota = "" if origen == "recalculado" else "No recalculado: se muestra el valor histórico"
        filas.append(_fila(f"{modelo}: PR-AUC medio", h["pr_mean"], r.loc[modelo, "pr_m"], 0.0005, nota=nota))
        filas.append(_fila(f"{modelo}: ROC-AUC medio", h["roc_mean"], r.loc[modelo, "roc_m"], 0.0005, nota=nota))
    filas += [
        _fila("Motor seleccionado", ref["sintesis"]["motor"], A.motor, 0),
        _fila("ROC-AUC out-of-fold (comprobación)", ref["roc_auc_oof_comprobacion"],
              _roc(A), 0.0005),
        _fila("Unidad del caso individual", ref["caso_unidad"], A.caso, 0, entero),
        _fila("Puntuación de la unidad del caso", ref["caso_score"], float(A.score[A.caso]), 0.00005),
        _fila("Anomalías detectadas al 20 % (%)", ref["sintesis"]["detectadas_20pct"],
              100 * pr.detectadas_notebook(A.score, A.y, 0.20), 0.5, "{:.1f}",
              nota="El notebook lo imprime redondeado a entero"),
    ]
    for cod, h in ref["niveles"].items():
        filas.append(_fila(f"Nivel {cod}: unidades", h["unidades"], tn.loc[cod, "unidades"], 0, entero))
        filas.append(_fila(f"Nivel {cod}: anomalías", h["anomalias"], tn.loc[cod, "anomalias"], 0, entero))
    c = pr.politica_optima(A.score, A.y)
    filas += [
        _fila("Coste: unidades a inspeccionar (óptimo 20:1)", ref["coste"]["k_opt"], c["k_opt"], 0, entero),
        _fila("Coste: anomalías detectadas en el óptimo", ref["coste"]["detectadas"], c["detectadas"], 0, entero),
        _fila("Coste total con SIDPA", ref["coste"]["coste_opt"], c["coste_opt"], 0, entero),
    ]
    imp = A.importancia.set_index("sensor")["importancia"]
    for i, h in enumerate(ref["shap_top12"], 1):
        demo_val = float(imp.get(h["sensor"], float("nan")))
        filas.append(_fila(f"SHAP global #{i}: {h['sensor']}", h["importancia"], demo_val, 0.00005,
                           nota=f"Posición en la demo: {list(imp.index).index(h['sensor']) + 1}"
                           if h["sensor"] in imp.index else "Sensor ausente"))
    from .explainability import informe_inspeccion
    u = A.unidades.loc[A.caso]
    inf = informe_inspeccion(A.caso, u["score"], u["percentil"], A.shap_valores[A.caso],
                             A.X_prep[A.caso], A.columnas)
    for i, (h, d) in enumerate(zip(ref["informe_caso"], inf["indicios"]), 1):
        filas.append(_fila(f"Informe unidad {A.caso}: indicio {i}", h["sensor"], d["sensor"], 0))
        filas.append(_fila(f"Informe unidad {A.caso}: contribución {i}", h["contribucion"],
                           d["contribucion"], 0.0005, "{:.3f}"))
    return pd.DataFrame(filas)


def _roc(A) -> float:
    from sklearn.metrics import roc_auc_score
    return float(roc_auc_score(A.y, A.score))
