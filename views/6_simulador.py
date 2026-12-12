"""Simulador de inspección sobre SECOM."""
import numpy as np
import streamlit as st

from src import config
from src import prioritization as pr
from src import ui
from src import visualizations as viz

A = ui.datos()
ui.estacion(8)
U = A.unidades

ui.banner(
    "planta.jpg", "Simulador de inspección",
    "Elige qué parte de la producción puede inspeccionar el equipo de calidad y compara lo que se "
    "recupera siguiendo el ranking de SIDPA frente a una selección aleatoria.",
    ["simulacion"], seccion="Escenarios", posicion="right 35%")
ui.nota("Escenario sobre los datos históricos de SECOM: el ranking es el del TFM (puntuación "
        "out-of-fold) y las anomalías son las etiquetas reales del conjunto. No es una predicción "
        "sobre producción nueva.")

pct = st.slider("Porcentaje de unidades a inspeccionar", min_value=1.0, max_value=100.0, value=20.0,
                step=0.5, format="%.1f %%")
res = pr.resultado_inspeccion(A.score, A.y, pct / 100)
banda = A.banda_azar
k = res["k"]
q_inf, q_sup = banda["q_inf"].iloc[k - 1], banda["q_sup"].iloc[k - 1]

ui.lectura([
    (ui.fmt_int(k), None, f"Unidades inspeccionadas de {ui.fmt_int(res['n'])}"),
    (res["detectadas"], None, f"Anomalías recuperadas con SIDPA ({ui.fmt_pct(res['recall'], 1)})", "ok"),
    (ui.fmt_dec(res["azar_esperado"], 1), None,
     f"Esperadas con selección aleatoria ({ui.fmt_pct(res['azar_recall'], 1)})"),
    (f"{res['detectadas'] - res['azar_esperado']:+.1f}".replace(".", ","), None, "Anomalías adicionales frente al azar"),
    (ui.fmt_dec(res["lift"], 2), "×", "Rendimiento frente al azar (lift)"),
    (ui.fmt_pct(res["precision"], 1), None, "Unidades inspeccionadas que resultan anómalas"),
])

m1, m2 = st.columns([1, 1.25], gap="medium")
with m1, ui.tarjeta("Unidades inspeccionadas", "simulacion",
                    sub=f"Las {ui.fmt_int(k)} primeras de la cola, en color; el resto, atenuadas. "
                        f"Los anillos son anomalías reales."):
    ui.html_block(viz.matriz_unidades_svg(U, corte=pct / 100, columnas=48))
with m2, ui.tarjeta("Curva de ganancia", "simulacion"):
    ui.plot(viz.fig_ganancia(A.curva, banda=banda, corte=pct / 100, alto=470))
fuera = not (q_inf * res["total_anomalias"] <= res["detectadas"] <= q_sup * res["total_anomalias"])
st.markdown(
    f'<p class="sd-caption">La franja gris recoge el 90 % central de 1.000 selecciones aleatorias '
    f'simuladas sobre SECOM (semilla 42). Para el {ui.fmt_dec(pct, 1)} % inspeccionado, el azar recupera '
    f'entre {q_inf * res["total_anomalias"]:.0f} y {q_sup * res["total_anomalias"]:.0f} anomalías; SIDPA '
    f'recupera {res["detectadas"]}, '
    f'{"por encima de esa franja" if fuera and res["detectadas"] > q_sup * res["total_anomalias"] else "dentro de esa franja"}.</p>',
    unsafe_allow_html=True)

# ------------------------------------------------------------------
ui.subtitulo("Política de inspección según el coste", "simulacion")
ui.caption("Análisis del capítulo 9.2 del TFM. Coste total = coste de inspeccionar las k primeras unidades "
           "+ coste de las anomalías que escapan. Los costes son supuestos ilustrativos, no medidos en planta.")
c1, c2 = st.columns([1, 2.2], gap="medium")
with c1:
    ratio = st.select_slider("Coste de un escape frente a una inspección",
                             options=[2, 5, 10, 15, 20, 30, 50, 75, 100], value=config.COSTE_ESCAPE,
                             format_func=lambda r: f"{r} : 1")
    p = pr.politica_optima(A.score, A.y, config.COSTE_INSPECCION, ratio)
    st.markdown(
        f'<div class="sd-panel"><p style="margin:0">Política óptima con un ratio {ratio}:1</p>'
        f'<p style="font-size:2rem;font-weight:500;letter-spacing:-.015em;margin:.2rem 0;'
        f'color:#0E2238">{ui.fmt_dec(100 * p["frac_opt"], 1)} % inspeccionado</p>'
        f'<p style="margin:0">{p["detectadas"]} de {p["total"]} anomalías detectadas. Coste {p["coste_opt"]} '
        f'frente a {min(p["coste_sin_sistema"], p["coste_inspeccionar_todo"])} de la mejor alternativa '
        f'sin priorizar (ahorro {ui.fmt_dec(p["ahorro_pct"], 1)} %).</p></div>', unsafe_allow_html=True)
with c2, ui.tarjeta():
    ui.plot(viz.fig_coste(pr.curva_coste(A.score, A.y, 1, ratio), p["k_opt"], alto=320))

sens = pr.sensibilidad_costes(A.score, A.y)
st.dataframe(sens, hide_index=True, width="stretch", column_config={
    "ratio": st.column_config.NumberColumn("Ratio escape : inspección", format="%d : 1"),
    "pct_inspeccionado": st.column_config.NumberColumn("% inspeccionado óptimo", format="%.1f %%"),
    "detectadas": "Anomalías detectadas", "total": "Total",
    "pct_detectadas": st.column_config.NumberColumn("% detectadas", format="%.0f %%")})
ui.nota("Con asimetrías moderadas el sistema actúa como filtro selectivo; con asimetrías extremas la "
        "política óptima converge hacia inspeccionarlo casi todo.")
ui.pie()
