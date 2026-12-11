"""Detección: motor Isolation Forest, puntuaciones, ranking y consulta individual."""
import numpy as np
import streamlit as st

from src import prioritization as pr
from src import ui
from src import visualizations as viz

A = ui.datos()
r = A.resumen_eval
motor = r.iloc[0]
U = A.unidades

ui.banner(
    "anomalias.jpg", "Detección",
    "Cuatro detectores ajustados solo con unidades normales y evaluados con validación cruzada "
    "estratificada 5 × 3 a prevalencia real. Isolation Forest obtiene el mayor PR-AUC y es el motor de SIDPA.",
    ["recalculado", "historico"])

ui.lectura([
    (motor["modelo"], None, "Motor seleccionado (mayor PR-AUC)"),
    (ui.fmt_dec(motor["pr_m"], 3), None, f'PR-AUC medio ± {ui.fmt_dec(motor["pr_s"], 3)} (15 pliegues)'),
    (ui.fmt_dec(motor["roc_m"], 3), None, f'ROC-AUC medio ± {ui.fmt_dec(motor["roc_s"], 3)}'),
    (ui.fmt_dec(A.prevalencia, 3), None, "PR-AUC de una ordenación al azar"),
])

c1, c2 = st.columns(2, gap="medium")
with c1:
    with ui.tarjeta("PR-AUC por detector", sub="Métrica prioritaria para un sistema de priorización."):
        ui.plot(viz.fig_comparativa(r, "pr", A.prevalencia))
with c2:
    with ui.tarjeta("ROC-AUC por detector", sub="Independiente de la prevalencia."):
        ui.plot(viz.fig_comparativa(r, "roc", 0.5))

with ui.tarjeta("Comparativa de detectores"):
    tabla = r[["modelo", "pr_m", "pr_s", "roc_m", "roc_s", "origen"]].copy()
    tabla["origen"] = tabla["origen"].map({"recalculado": "Recalculado sobre SECOM",
                                           "historico": "Histórico TFM (no recalculado)"})
    st.dataframe(tabla, hide_index=True, width="stretch", column_config={
        "modelo": "Detector", "pr_m": st.column_config.NumberColumn("PR-AUC media", format="%.4f"),
        "pr_s": st.column_config.NumberColumn("PR-AUC desv.", format="%.4f"),
        "roc_m": st.column_config.NumberColumn("ROC-AUC media", format="%.4f"),
        "roc_s": st.column_config.NumberColumn("ROC-AUC desv.", format="%.4f"),
        "origen": "Procedencia"})
    if (r["origen"] == "historico").any():
        ui.caption("El autoencoder necesita TensorFlow y su entrenamiento no es reproducible bit a bit entre "
                   "plataformas; su fila muestra la media y desviación impresas en el notebook original. Los "
                   "otros tres detectores se recalculan aquí pliegue a pliegue. Las barras de error son "
                   "intervalos de confianza del 95 % y se solapan: ningún detector es estadísticamente "
                   "superior (conclusión del TFM).")

with ui.tarjeta("Puntuaciones de anomalía", "recalculado",
                sub="Puntuación out-of-fold: cada unidad se puntúa con modelos que no la vieron al entrenar "
                    "(media de sus 3 apariciones en validación). Es la puntuación que usa la priorización."):
    ui.plot(viz.fig_distribucion_score(U))

with ui.tarjeta("Ranking de unidades"):
    f1, f2, f3 = st.columns([1.3, 1, 1])
    with f1:
        niveles = st.multiselect("Nivel de prioridad", viz.ORDEN_NIVELES, default=viz.ORDEN_NIVELES,
                                 format_func=lambda c: c.split(" - ")[1])
    with f2:
        clase = st.selectbox("Clase real", ["Todas", "Solo anómalas (Fail)", "Solo normales (Pass)"])
    with f3:
        top_n = st.number_input("Mostrar las primeras", min_value=10, max_value=len(U), value=100, step=10)

    rk = U.sort_values("score", ascending=False).reset_index(drop=True)
    rk.insert(0, "posicion", np.arange(1, len(rk) + 1))
    filtro = rk["nivel"].isin(niveles)
    if clase.startswith("Solo anómalas"):
        filtro &= rk["anomalia"] == 1
    elif clase.startswith("Solo normales"):
        filtro &= rk["anomalia"] == 0
    vista = rk[filtro].head(int(top_n))
    st.caption(f"{int(filtro.sum())} unidades cumplen el filtro; se muestran {len(vista)}.")
    st.dataframe(
        vista[["posicion", "unidad", "score", "percentil", "nivel", "anomalia", "timestamp", "ausencias_%"]],
        hide_index=True, height=360, width="stretch",
        column_config={
            "posicion": st.column_config.NumberColumn("Posición", format="%d"),
            "unidad": st.column_config.NumberColumn("Unidad", format="%d"),
            "score": st.column_config.NumberColumn("Puntuación", format="%.4f"),
            "percentil": st.column_config.NumberColumn("Percentil", format="%.3f"),
            "nivel": "Nivel",
            "anomalia": st.column_config.CheckboxColumn("Fail real"),
            "timestamp": "Fecha de fabricación",
            "ausencias_%": st.column_config.NumberColumn("Lecturas ausentes", format="%.1f %%"),
        })

with ui.tarjeta("Consulta individual", sub="Introduce el número de cualquier unidad de SECOM (0 a 1.566)."):
    unidad = st.number_input("Número de unidad", min_value=0, max_value=len(U) - 1,
                             value=A.caso, step=1, key="unidad_deteccion")
    fila = U.loc[unidad]
    pos = int(rk.index[rk["unidad"] == unidad][0]) + 1
    c1, c2 = st.columns([1, 1.4], gap="medium")
    with c1:
        ui.html_block(
            f'<div class="sd-report {"normal" if fila["nivel"] == "4 - Normal" else ""}">'
            f'<h3 style="margin:0">Unidad {unidad}</h3>'
            f'<table><tr><th>Puntuación de anomalía</th><td>{fila["score"]:.4f}</td></tr>'
            f'<tr><th>Posición en el ranking</th><td>{pos} de {ui.fmt_int(len(U))}</td></tr>'
            f'<tr><th>Percentil</th><td>{ui.fmt_dec(100 * fila["percentil"], 1)}</td></tr>'
            f'<tr><th>Nivel de prioridad</th><td>{ui.etiqueta_nivel(fila["nivel"])}</td></tr>'
            f'<tr><th>Acción operativa</th><td>{pr.accion_nivel(fila["nivel"])}</td></tr>'
            f'<tr><th>Clase real en SECOM</th><td>{"Anómala (Fail)" if fila["anomalia"] else "Normal (Pass)"}</td></tr>'
            f'<tr><th>Fecha de fabricación</th><td>{fila["timestamp"]}</td></tr>'
            f'<tr><th>Lecturas ausentes</th><td>{ui.fmt_dec(fila["ausencias_%"], 1)} %</td></tr></table></div>')
        ui.caption("Qué sensores motivan esta puntuación: página Explicabilidad.")
    with c2:
        ui.plot(viz.fig_ranking(U, resaltar=int(unidad), alto=360))
ui.pie()
