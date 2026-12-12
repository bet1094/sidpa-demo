"""Priorización: niveles Crítico, Alto, Vigilancia y Normal."""
import pandas as pd
import streamlit as st

from src import config
from src import ui
from src import visualizations as viz

A = ui.datos()
ui.estacion(7)
U = A.unidades
tn = A.tabla_niveles

ui.banner(
    "sensor.jpg", "Priorización",
    "La puntuación se traduce en cuatro niveles de inspección según su percentil. El sistema no rechaza "
    "unidades automáticamente: ordena el trabajo de inspección humana.",
    ["recalculado"], posicion="center 55%")

umbrales = {"1 - Crítico": "Percentil ≥ 98", "2 - Alto": "Percentil 90 a 98",
            "3 - Vigilancia": "Percentil 75 a 90", "4 - Normal": "Percentil < 75"}
celdas = []
for cod, nombre, _, accion in config.NIVELES:
    t = tn.loc[cod]
    celdas.append(
        f'<div><div>{ui.etiqueta_nivel(cod)}</div>'
        f'<div class="v" style="margin-top:.55rem">{int(t["unidades"])}<small>uds</small></div>'
        f'<div class="l">{umbrales[cod]}<br>{accion}<br>'
        f'<b style="color:#0E2238">{int(t["anomalias"])} anomalías</b> '
        f'({ui.fmt_dec(100 * t["tasa_anomalia"], 1)} % del nivel)</div></div>')
st.markdown(f'<div class="sd-readout">{"".join(celdas)}</div>', unsafe_allow_html=True)

c1, c2 = st.columns(2, gap="medium")
with c1, ui.tarjeta("Tasa de anomalía por nivel", sub="Proporción de unidades anómalas dentro de cada nivel."):
    ui.plot(viz.fig_tasa_niveles(tn, A.prevalencia))
with c2, ui.tarjeta("Reparto de las 104 anomalías", sub="En qué nivel queda cada anomalía real."):
    capt = tn.reindex(viz.ORDEN_NIVELES)
    import plotly.graph_objects as go
    from src import theme as T
    fig = go.Figure(go.Bar(
        x=[c.split(" - ")[1] for c in capt.index], y=capt["pct_capturadas"],
        marker_color=[T.NIVEL_COLOR[c] for c in capt.index],
        text=[f"{int(a)} ({ui.fmt_dec(p, 1)} %)" for a, p in zip(capt["anomalias"], capt["pct_capturadas"])],
        textposition="outside", cliponaxis=False,
        hovertemplate="%{x}: %{y:.1f} % de las anomalías<extra></extra>"))
    fig.update_layout(height=300, showlegend=False, margin=dict(t=26))
    fig.update_yaxes(ticksuffix=" %", title_text="Anomalías del conjunto", range=[0, 80])
    ui.plot(fig)

tabla = tn.reindex(viz.ORDEN_NIVELES).reset_index()
with ui.tarjeta("Tabla de niveles", "recalculado"):
  st.dataframe(tabla, hide_index=True, width="stretch", column_config={
    "nivel": "Nivel", "unidades": "Unidades", "anomalias": "Anomalías",
    "pct_total": st.column_config.NumberColumn("% del total", format="%.2f %%"),
    "tasa_anomalia": st.column_config.NumberColumn("Tasa de anomalía", format="%.3f"),
    "pct_capturadas": st.column_config.NumberColumn("% de anomalías capturadas", format="%.2f %%"),
    "lift": st.column_config.NumberColumn("Veces la tasa base", format="%.2f")})
ui.nota(f"Dos tercios de las anomalías quedan en el nivel Normal. Con un motor de rendimiento moderado "
        f"(ROC-AUC ≈ 0,58), SIDPA aumenta la eficiencia de la inspección, pero no sustituye al control "
        f"de calidad. Esta es la conclusión del TFM.")

with ui.tarjeta("Unidades de un nivel", sub="Lista descargable para el equipo de inspección."):
  nivel = st.selectbox("Nivel", viz.ORDEN_NIVELES, format_func=lambda c: c.split(" - ")[1])
  lista = U[U["nivel"] == nivel].sort_values("score", ascending=False)
  st.dataframe(lista[["unidad", "score", "percentil", "anomalia", "timestamp"]], hide_index=True,
             height=300, width="stretch", column_config={
                 "unidad": st.column_config.NumberColumn("Unidad", format="%d"),
                 "score": st.column_config.NumberColumn("Puntuación", format="%.4f"),
                 "percentil": st.column_config.NumberColumn("Percentil", format="%.3f"),
                 "anomalia": st.column_config.CheckboxColumn("Fail real"),
                 "timestamp": "Fecha de fabricación"})
  st.download_button("Descargar la lista en CSV", lista.to_csv(index=False).encode("utf-8"),
                   file_name=f"sidpa_{nivel.split(' - ')[1].lower()}.csv", mime="text/csv")
ui.pie()
