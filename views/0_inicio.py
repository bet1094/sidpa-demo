"""Inicio (prototipo): la línea de análisis SIDPA como cinta transportadora 3D.

Las obleas que recorren la cinta son las 1.567 unidades reales de SECOM en orden temporal; al
pasar la estación 7 toman el color de su nivel de prioridad recalculado. Todas las cifras de las
fichas salen de los artefactos de la demo; la estación 3 (Exploración) se anuncia sin cifras
y abre Calidad directamente en la pestaña Exploración.
"""
import streamlit as st

from src import prioritization as pr
from src import theme as T
from src import ui
from src.cinta3d import cinta

A = ui.datos()
au = A.auditoria
rt, emb = au["retrato"], au["embudo"]
motor = A.resumen_eval.iloc[0]
d20 = pr.detectadas_notebook(A.score, A.y, 0.20)
critico = A.tabla_niveles.loc["1 - Crítico"]
imp = A.importancia.sort_values("importancia", ascending=False).head(5)
n_det = len(A.resumen_eval)
db = A.exploracion["dbscan"]
_c = A.curva.iloc[:: max(1, len(A.curva) // 60)]
curva = [[0.0, 0.0]] + [[round(float(x), 3), round(float(y), 3)]
                        for x, y in zip(_c["frac_inspeccionada"], _c["frac_detectada"])] + [[1.0, 1.0]]


def s(tipo: str, texto: str | None = None) -> dict:
    nombre, ayuda = T.PROCEDENCIA[tipo]
    return {"tipo": tipo, "texto": texto or nombre, "ayuda": ayuda}


ANADIDA = {"tipo": "anadida", "texto": "Añadida en la demo",
           "ayuda": "No figura en el TFM; se incorpora en el rediseño."}

estaciones = [
    dict(n=1, tipo="vision", nombre="Visión general", pantalla="Visión general",
         corto=f"{ui.fmt_int(rt['unidades'])} unidades",
         metrica=f"{ui.fmt_int(rt['unidades'])} unidades",
         sub=f"{rt['anomalias']} anomalías reales ({ui.fmt_pct(A.prevalencia)}), "
             f"{rt['fecha_inicio']} a {rt['fecha_fin']}",
         desc="El conjunto SECOM de un vistazo: cuántas obleas, cuántas fallaron en el control de "
              "calidad y qué rendimiento consigue el sistema al ordenar la inspección.",
         sellos=[s("recalculado")]),
    dict(n=2, tipo="calidad", nombre="Calidad", pantalla="Calidad",
         corto=f"{emb['iniciales']} → {emb['finales']} sensores",
         metrica=f"{emb['iniciales']} → {emb['finales']} sensores",
         sub=f"se descartan {emb['iniciales'] - emb['finales']} por ausencias, varianza nula o redundancia",
         desc="Auditoría de los datos de sensor: lecturas ausentes, sensores constantes o casi "
              "constantes y pares redundantes. Lo que sobrevive alimenta al motor.",
         sellos=[s("recalculado")]),
    dict(n=3, tipo="exploracion", nombre="Exploración", pantalla="Exploración", nuevo=True,
         corto="PCA · DBSCAN · FCM",
         metrica=f"{db['tabla']['ruido']['anomala']} de {rt['anomalias']} anomalías aisladas",
         sub="por DBSCAN: las anomalías no forman grupos propios (sección nueva en Calidad)",
         desc="Etapa exploratoria: describe la estructura de los datos depurados. PCA en 2D como en "
              "el TFM y en 3D como añadido; DBSCAN recalculado sobre SECOM; Fuzzy C-Means con las "
              "cifras del notebook.",
         sellos=[s("recalculado", "DBSCAN y PCA recalculados"), s("historico", "FCM: Histórico TFM"),
                 ANADIDA | {"texto": "PCA 3D añadida"}]),
    dict(n=4, tipo="deteccion", nombre="Detección · comparación", pantalla="Detección I",
         corto=f"{n_det} detectores",
         metrica=f"{n_det} detectores comparados",
         sub="Validación cruzada estratificada 5 × 3 a prevalencia real",
         desc="Isolation Forest, Mahalanobis, error de reconstrucción PCA y autoencoder, ajustados "
              "solo con unidades normales. El autoencoder se muestra con las cifras del notebook.",
         sellos=[s("recalculado"), s("historico", "Autoencoder: Histórico TFM")]),
    dict(n=5, tipo="deteccion", nombre="Detección · puntuación", pantalla="Detección II",
         corto=f"PR-AUC {ui.fmt_dec(motor['pr_m'], 3)}",
         metrica=f"PR-AUC {ui.fmt_dec(motor['pr_m'], 3)}",
         sub=f"{motor['modelo']}, {ui.fmt_dec(motor['pr_m'] / A.prevalencia, 1)} × la línea base de azar",
         desc="El motor elegido asigna a cada unidad una puntuación de anomalía; con ella se "
              "construye el ranking que usan las estaciones siguientes.",
         sellos=[s("recalculado")]),
    dict(n=6, tipo="explicabilidad", nombre="Explicabilidad", pantalla="Explicabilidad",
         corto=imp.iloc[0]["sensor"],
         metrica=imp.iloc[0]["sensor"],
         sub="el sensor con mayor influencia media según SHAP",
         desc="Qué sensores empujan la puntuación de cada unidad. Los sensores de SECOM están "
              "anonimizados: se identifican solo por su número.",
         barras=[round(float(v / imp["importancia"].max()), 3) for v in imp["importancia"]],
         sellos=[s("recalculado")]),
    dict(n=7, tipo="priorizacion", nombre="Priorización", pantalla="Priorización",
         corto=f"{100 * d20:.0f} % al 20 %",
         metrica=f"{100 * d20:.0f} % de las anomalías",
         sub=f"inspeccionando el 20 % en el orden de SIDPA; {int(critico['unidades'])} unidades en nivel Crítico",
         desc="El percentil de la puntuación fija cuatro niveles: Crítico (P ≥ 98), Alto (P ≥ 90), "
              "Vigilancia (P ≥ 75) y Normal (P < 75). Las obleas de la cinta toman aquí el color de "
              "su nivel.",
         sellos=[s("recalculado")]),
    dict(n=8, tipo="simulador", nombre="Simulador", pantalla="Simulador",
         corto="escenarios de coste", curva=curva,
         metrica="¿Y si inspecciono más?",
         sub="porcentaje inspeccionado y costes ajustables",
         desc="Escenarios interactivos sobre los datos históricos: cuántas anomalías se capturan y "
              "cuánto cuesta cada política de inspección. No es una medición en planta.",
         sellos=[s("simulacion")]),
]
centro = dict(n=0, nombre="Método", titulo="Método y trazabilidad",
              metrica="De dónde sale cada cifra",
              sub="contraste una a una con el notebook original",
              desc="Procedencia de cada resultado (recalculado, histórico o simulación) y tabla de "
                   "contraste con los valores impresos en SIDPA.ipynb.",
              boton="Abrir Método", sellos=[s("historico"), s("recalculado"), s("simulacion")])

NIVEL = {"1 - Crítico": 1, "2 - Alto": 2, "3 - Vigilancia": 3, "4 - Normal": 4}
U = A.unidades.sort_values("timestamp")
unidades = {
    "id": U["unidad"].astype(int).tolist(),
    "nivel": U["nivel"].map(NIVEL).astype(int).tolist(),
    "fecha": U["timestamp"].astype(str).str.slice(0, 16).tolist(),
}

DESTINO = {
    0: "views/7_metodo.py", 1: "views/1_dashboard.py", 2: "views/2_calidad_datos.py",
    3: "views/2_calidad_datos.py", 4: "views/3_deteccion.py", 5: "views/3b_puntuacion.py",
    6: "views/4_explicabilidad.py", 7: "views/5_priorizacion.py", 8: "views/6_simulador.py",
}

ui.html_block(
    '<div class="sd-crumb">SIDPA / <b>Inicio</b></div>'
    '<div class="sd-head"><div><h1>La línea de análisis</h1>'
    f'<p>Cada oblea de la cinta es una unidad real de SECOM, en el orden en que se fabricó. Recorre '
    f'ocho estaciones, de los datos en bruto a la cola de inspección. Pulsa una estación para ver '
    f'qué hace; el chip central abre el Método.</p></div>'
    f'<div class="sd-stamps">{ui.sello("recalculado")}'
    '<span class="sd-stamp" style="background:#0E2238;color:#fff;border-color:#0E2238">Prototipo</span>'
    '</div></div>')

pedida = cinta(estaciones, centro, unidades, alto=660)
if pedida is not None and pedida in DESTINO:
    if pedida == 3:
        st.session_state["calidad_pestana"] = "Exploración"
    st.switch_page(DESTINO[pedida])

ui.nota("Cada estación abre su página; la 3 abre Calidad directamente en la pestaña Exploración. Las "
        "páginas también son accesibles desde la barra superior.")
ui.pie()
