"""Detección · comparación (estación 4): cuatro detectores evaluados con validación cruzada 5 × 3."""
import numpy as np
import streamlit as st

from src import prioritization as pr
from src import ui
from src import visualizations as viz

A = ui.datos()
ui.estacion(4)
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

ui.nota("La puntuación que el motor asigna a cada unidad, el ranking y la consulta individual están en "
        "la estación siguiente, <b>Detección · puntuación</b>.")
ui.pie()
