"""Método y trazabilidad: procedencia de cada cifra y contraste con el notebook."""
import streamlit as st

from src import fidelity
from src import ui

A = ui.datos()
ref = A.referencia
meta = A.meta

ui.cabecera(
    "Método y trazabilidad",
    "De dónde sale cada cifra de la demo y cómo se comprueba que coincide con el notebook original del TFM.",
    ["historico", "recalculado", "simulacion"], seccion="Sistema")

st.markdown(f"""
<div class="sd-panel">
<p><b>Qué es esta aplicación.</b> Una demo navegable del sistema SIDPA desarrollado en el Trabajo Fin de
Máster. Reproduce el notebook <code>SIDPA.ipynb</code> sobre el conjunto público SECOM (McCann y Johnston,
2008, UCI Machine Learning Repository): 1.567 obleas fabricadas entre julio y octubre de 2008, con 590
sensores anonimizados y la etiqueta de control de calidad.</p>
<p><b>Qué no es.</b> No está conectada a una planta, no recibe datos en tiempo real y no genera
predicciones sobre producción nueva. Las etiquetas «anómala» son las del propio conjunto SECOM.</p>
</div>""", unsafe_allow_html=True)

ui.subtitulo("Tipos de resultado")
st.markdown(f"""
<div class="sd-panel">
<p>{ui.sello('recalculado')} La demo lo calcula a partir de SECOM con el mismo código, los mismos
parámetros y la semilla 42 del notebook. Es el caso de casi todas las cifras.</p>
<p>{ui.sello('historico')} Valor leído de las salidas guardadas del notebook original, sin recalcular.
Solo se usa para el autoencoder, que requiere TensorFlow y no es reproducible bit a bit entre
plataformas, y como referencia de contraste en la tabla de abajo.</p>
<p style="margin-bottom:0">{ui.sello('simulacion')} Escenario interactivo sobre los datos históricos
(porcentaje inspeccionado, costes, selecciones aleatorias). No es una medición en planta.</p>
</div>""", unsafe_allow_html=True)

ui.subtitulo("Contraste con el notebook")
tabla = fidelity.tabla_fidelidad(A)
n_ok = int(tabla["coincide"].sum())
ui.lectura([
    (n_ok, f"/ {len(tabla)}", "Indicadores que coinciden con el notebook", "ok" if n_ok == len(tabla) else "alert"),
    (ref["entorno_original"]["scikit-learn"], None, "scikit-learn del notebook"),
    (meta["scikit-learn"], None, "scikit-learn de esta demo"),
    (meta["shap"], None, "Versión de SHAP de esta demo"),
])
solo_dif = st.toggle("Mostrar solo diferencias", value=False)
vista = tabla[~tabla["coincide"]] if solo_dif else tabla
st.dataframe(vista, hide_index=True, width="stretch", height=480, column_config={
    "indicador": "Indicador", "notebook": "Notebook (histórico)", "demo": "Demo (recalculado)",
    "tolerancia": "Tolerancia", "coincide": st.column_config.CheckboxColumn("Coincide"), "nota": "Nota"})
st.caption(f"Notebook de referencia: {ref['_fuente']} (SHA-256 {ref['_sha256_notebook'][:16]}…). "
           f"Artefactos generados el {meta['generado']} con Python {meta['python']}.")

ui.subtitulo("Cadena de procesamiento")
st.markdown("""
<div class="sd-panel">
<ol>
<li><b>Adquisición.</b> <code>secom.data</code> y <code>secom_labels.data</code> (UCI). Etiqueta 1 = Fail.</li>
<li><b>Pipeline.</b> Ajustado solo con unidades normales: descarte por ausencias (> 50 %), por
variabilidad (σ ≤ 0,001) y por redundancia (|r| > 0,95); imputación por mediana; estandarización.</li>
<li><b>Evaluación.</b> Validación cruzada estratificada repetida 5×3 a prevalencia real; pipeline y
detector se reajustan en cada pliegue solo con las normales de entrenamiento.</li>
<li><b>Motor.</b> Isolation Forest (300 árboles, semilla 42), elegido por mayor PR-AUC. Puntuación
out-of-fold por unidad (media de sus 3 apariciones en validación).</li>
<li><b>Explicabilidad.</b> SHAP TreeExplainer sobre el Isolation Forest ajustado con todas las normales.</li>
<li><b>Priorización.</b> Niveles por percentil de la puntuación: ≥ 98 Crítico, ≥ 90 Alto, ≥ 75 Vigilancia.</li>
</ol>
<p class="sd-caption" style="margin:0">El capítulo 5 del TFM (PCA, DBSCAN y Fuzzy C-Means) es exploratorio y
no forma parte del sistema de decisión, por lo que no se incluye en esta demo.</p>
</div>""", unsafe_allow_html=True)

ui.subtitulo("Limitaciones (capítulo 10.1 del TFM)")
st.markdown("""
<div class="sd-panel"><ul style="margin:0">
<li>Rendimiento moderado del motor: las anomalías de SECOM son patrones sutiles, no valores atípicos.</li>
<li>Solo 104 unidades anómalas, lo que limita la potencia estadística.</li>
<li>Sensores anonimizados: no permiten un diagnóstico físico de la causa raíz.</li>
<li>Los costes del análisis económico son supuestos ilustrativos, no medidos en planta.</li>
</ul></div>""", unsafe_allow_html=True)
ui.pie()
