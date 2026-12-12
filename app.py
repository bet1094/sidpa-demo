"""SIDPA: Sistema Inteligente de Detección y Priorización de Anomalías.

Demo interactiva del Trabajo Fin de Máster. Ejecutar con:
    streamlit run app.py
"""
import streamlit as st

st.set_page_config(page_title="SIDPA | Detección y priorización de anomalías",
                   page_icon="assets/logo_icon.png", layout="wide",
                   initial_sidebar_state="collapsed")

from src import ui  # noqa: E402  (después de set_page_config)

ui.aplicar_estilo()
st.logo("assets/logo.png", size="large")

paginas = [
    st.Page("views/0_inicio.py", title="Inicio", default=True),
    st.Page("views/1_dashboard.py", title="Visión general"),
    st.Page("views/2_calidad_datos.py", title="Calidad de datos"),
    st.Page("views/3_deteccion.py", title="Detección"),
    st.Page("views/3b_puntuacion.py", title="Puntuación", url_path="puntuacion"),
    st.Page("views/4_explicabilidad.py", title="Explicabilidad"),
    st.Page("views/5_priorizacion.py", title="Priorización"),
    st.Page("views/6_simulador.py", title="Simulador"),
    st.Page("views/7_metodo.py", title="Método"),
]
nav = st.navigation(paginas, position="top")

try:
    ui.datos()
except FileNotFoundError as e:
    st.error(f"{e}")
    st.stop()

nav.run()
