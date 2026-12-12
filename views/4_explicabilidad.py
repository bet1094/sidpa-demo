"""Explicabilidad: SHAP global, SHAP local, caso de la unidad 634 e informe de inspección."""
import numpy as np
import streamlit as st

from src import explainability as xai
from src import ui
from src import visualizations as viz

A = ui.datos()
ui.estacion(6)
U = A.unidades
cols = A.columnas
idx_m = A.idx_muestra

ui.banner(
    "anomalias.jpg", "Explicabilidad",
    "SHAP (TreeExplainer) sobre el Isolation Forest final atribuye a cada sensor su contribución a la "
    "puntuación de anomalía. Un valor positivo empuja la unidad hacia «anómala».",
    ["recalculado"], posicion="right 40%")

with ui.tarjeta("SHAP global: qué sensores caracterizan las anomalías", "recalculado",
                sub=f'Muestra del TFM: las {int(U["anomalia"].sum())} anomalías y 400 unidades normales elegidas '
                    f'al azar con semilla 42 ({len(idx_m)} unidades).'):
    top = st.slider("Sensores mostrados", 8, 30, 15, key="top_global")
    c1, c2 = st.columns(2, gap="medium")
    with c1:
        ui.plot(viz.fig_shap_importancia(A.importancia, top=top, alto=120 + 24 * top))
    with c2:
        ui.plot(viz.fig_shap_beeswarm(A.shap_valores[idx_m], A.X_prep[idx_m], cols, A.importancia,
                                      top=top, alto=120 + 24 * top))
ui.nota("La contribución está muy repartida: ningún sensor domina. En unos sensores el riesgo sube con "
        "valores altos y en otros con valores bajos, por lo que un sistema de alarmas por umbral "
        "univariante no captaría estas anomalías.")

# ------------------------------------------------------------------
ui.subtitulo("SHAP local: por qué una unidad concreta es sospechosa", "recalculado")
modo = st.radio("Unidad a explicar", ["Caso del TFM (unidad 634)", "Elegir otra unidad"],
                horizontal=True)
if modo.startswith("Caso"):
    unidad = A.caso
else:
    rk = U.sort_values("score", ascending=False)["unidad"].tolist()
    unidad = st.selectbox(
        "Unidad (ordenadas de mayor a menor puntuación)", rk,
        format_func=lambda u: f"Unidad {u}  |  score {U.loc[u, 'score']:.4f}  |  "
                              f"{U.loc[u, 'nivel'].split(' - ')[1]}"
                              f"{'  |  Fail real' if U.loc[u, 'anomalia'] else ''}")
    if unidad not in set(idx_m):
        ui.nota("Esta unidad no forma parte de la muestra SHAP del notebook. Su explicación se obtiene "
                "con el mismo explicador y el mismo modelo, aplicado a todas las unidades.")

fila = U.loc[unidad]
sv_u = A.shap_valores[unidad]
x_u = A.X_prep[unidad]
n_top = st.slider("Contribuciones mostradas", 6, 20, 12, key="top_local")
contrib = xai.contribuciones(sv_u, x_u, cols, top=n_top)
contrib.attrs["n_resto"] = len(cols) - n_top
salida = A.shap_base + float(sv_u.sum())

c1, c2 = st.columns([1.35, 1], gap="medium")
with c1, ui.tarjeta(f"Descomposición de la unidad {unidad}"):
    ui.plot(viz.fig_waterfall(contrib, A.shap_base, salida, alto=140 + 26 * n_top))
    st.markdown(
        f'<p class="sd-caption">SHAP descompone la profundidad media a la que los árboles aíslan la unidad '
        f'(con signo cambiado: cuanto menos profunda, más anómala). Valor base + contribuciones = '
        f'{salida:.2f}, que equivale a una puntuación del modelo final de '
        f'{xai.salida_a_puntuacion(salida):.4f}. z = desviaciones típicas respecto al comportamiento '
        f'normal.</p>', unsafe_allow_html=True)
with c2:
    inf = xai.informe_inspeccion(unidad, fila["score"], fila["percentil"], sv_u, x_u, cols)
    filas = "".join(
        f'<tr><td>{i}</td><td><b>{d["sensor"]}</b></td><td>valor {d["sentido"]}</td>'
        f'<td>{d["desviaciones"]:+.1f} σ</td><td>+{d["contribucion"]:.3f}</td></tr>'
        for i, d in enumerate(inf["indicios"], 1))
    clase = "Anómala (Fail)" if fila["anomalia"] else "Normal (Pass)"
    st.markdown(
        f'<div class="sd-report {"normal" if inf["nivel"] == "4 - Normal" else ""}">'
        f'<h3 style="margin:0 0 .3rem">Informe de inspección, unidad {unidad}</h3>'
        f'<div>{ui.etiqueta_nivel(inf["nivel"])} &nbsp;Puntuación {inf["score"]:.3f}. '
        f'Clase real en SECOM: {clase}.</div>'
        f'<table><tr><th></th><th>Sensor</th><th>Indicio</th><th>Desviación</th><th>Contribución</th></tr>'
        f'{filas}</table>'
        f'<p style="margin:.7rem 0 0">Iniciar la revisión por los sensores indicados, en el orden señalado.</p>'
        f'</div>', unsafe_allow_html=True)
    with st.expander("Texto del informe (formato del notebook)"):
        st.code(xai.informe_texto(inf), language=None)

if unidad == A.caso:
    ref = A.referencia
    ui.nota(
        f"Caso del TFM: la unidad {A.caso} es la anomalía real con mayor puntuación de la muestra SHAP "
        f"(puntuación {fila['score']:.4f}; el notebook imprimió {ref['caso_score']:.4f}). Sus tres "
        f"indicios principales en el notebook fueron "
        + ", ".join(f"{d['sensor']} ({d['desviaciones']:+.1f} σ)" for d in ref["informe_caso"]) + ".")
ui.pie()
