"""Calidad de datos: auditoría, pipeline de depuración y exploración estructural.

Estaciones 2 (Calidad) y 3 (Exploración) de la cinta. La estación 3 abre directamente la pestaña
Exploración a través de ``st.session_state["calidad_pestana"]``.
"""
import streamlit as st

from src import config
from src import ui
from src.vistas import exploracion
from src import visualizations as viz
from src.data_processing import Embudo

A = ui.datos()
ui.estacion(2)
au = A.auditoria
aus, var, red, emb = au["ausencias"], au["variabilidad"], au["redundancia"], au["embudo"]

ui.banner(
    "planta.jpg", "Calidad de datos",
    "Auditoría de los 590 sensores de la línea: lecturas ausentes, canales sin variabilidad y señales "
    "redundantes. Cada descarte del pipeline se apoya en esta evidencia.",
    ["recalculado"])

PESTANAS = ["Auditoría y depuración", "Exploración"]
tab_aud, tab_exp = st.tabs(PESTANAS, default=st.session_state.pop("calidad_pestana", PESTANAS[0]))

with tab_exp:
    exploracion.render(A)

with tab_aud:

    ui.lectura([
        (ui.fmt_pct(aus["ausencia_global"]), None, "Lecturas ausentes en todo el conjunto"),
        (aus["sensores_con_huecos"], None, "Sensores con alguna ausencia"),
        (aus["sensores_criticos"], None, "Sensores con más del 50 % ausente", "alert"),
        (var["constantes"], None, "Sensores constantes"),
        (var["casi_constantes"], None, "Sensores casi constantes (σ < 0,001)"),
        (red["pares_altos"], None, f'Pares redundantes (|r| > 0,95), {red["sensores_implicados"]} sensores'),
    ])

    c1, c2 = st.columns(2, gap="medium")
    with c1:
        with ui.tarjeta("Valores ausentes", sub="La ausencia se concentra en pocos sensores, que llegan al 91 %: "
                        "apunta a instrumentación intermitente más que a pérdida aleatoria."):
            ui.plot(viz.fig_ausencias(A.ausencias, aus["umbral"]))
    with c2:
        with ui.tarjeta("Redundancia", sub="Correlaciones próximas a 1 indican señales duplicadas. Se conserva una "
                        "por grupo para que la importancia no se reparta entre equivalentes."):
            ui.plot(viz.fig_redundancia(au["histograma_correlacion"], red["umbral"]))

    c3, c4 = st.columns([1.2, 1], gap="medium")
    with c3:
        with ui.tarjeta("Reducción de variables", sub=f"De {emb['iniciales']} a {emb['finales']} sensores."):
            ui.plot(viz.fig_embudo(Embudo(**emb).etapas))
    with c4:
        with ui.tarjeta("Cómo se depura", sub="El pipeline se ajusta solo con unidades normales, en este orden:"):
            ui.html_block(f"""
    <ol style="margin:.2rem 0 .6rem 1.1rem;padding:0">
    <li>Descarta sensores con más del {int(100 * config.UMBRAL_FALTANTES)} % de lecturas ausentes: −{emb['iniciales'] - emb['fiables']}.</li>
    <li>Descarta sensores con desviación típica ≤ 0,001: −{emb['fiables'] - emb['con_variabilidad']}.</li>
    <li>Descarta un sensor de cada par con |r| > 0,95: −{emb['con_variabilidad'] - emb['finales']}.</li>
    <li>Imputa por la mediana y estandariza los {emb['finales']} sensores restantes.</li>
    </ol>""")
            ui.caption("En cada pliegue de la validación cruzada el pipeline se reajusta, así que el número de "
                       "sensores varía ligeramente entre pliegues.")

    estados = ["Conservado", "Exceso de ausencias", "Sin variabilidad", "Redundante"]
    with ui.tarjeta("Estado de cada sensor", sub="Calculado sobre las 1.463 unidades normales con las que se ajusta "
                    "el pipeline; los recuentos de la auditoría usan las 1.567."):
        cf1, cf2 = st.columns([1.4, 1])
        with cf1:
            sel = st.multiselect("Mostrar sensores", estados, default=estados)
        with cf2:
            buscar = st.text_input("Buscar sensor", placeholder="Ej.: sensor_199")
        tabla = A.sensores[A.sensores["estado"].isin(sel)]
        if buscar:
            tabla = tabla[tabla["sensor"].str.contains(buscar.strip(), case=False)]
        conteo = A.sensores["estado"].value_counts().reindex(estados).fillna(0).astype(int)
        st.caption("   ".join(f"{k}: {v}" for k, v in conteo.items()) + f"   (mostrando {len(tabla)})")
        st.dataframe(
            tabla, hide_index=True, height=320, width="stretch",
            column_config={
                "sensor": "Sensor",
                "ausencias_%": st.column_config.ProgressColumn("Ausencias (unidades normales)", format="%.1f %%",
                                                               min_value=0, max_value=100),
                "desv_tipica": st.column_config.NumberColumn("Desviación típica", format="%.4g"),
                "estado": "Estado en el pipeline",
            })
ui.pie()
