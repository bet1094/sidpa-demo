"""Visión general (dashboard ejecutivo)."""
import streamlit as st

from src import prioritization as pr
from src import theme as T
from src import ui
from src import visualizations as viz

A = ui.datos()
ui.estacion(1)
au = A.auditoria
rt, emb = au["retrato"], au["embudo"]
r = A.resumen_eval
motor = r.iloc[0]
d20 = pr.detectadas_notebook(A.score, A.y, 0.20)
tn = A.tabla_niveles
critico = tn.loc["1 - Crítico"]
U = A.unidades

ui.html_block(
    f'<div class="sd-crumb">SIDPA / Sistema / <b>Visión general</b></div>'
    f'<div class="sd-head"><div><h1>Visión general del sistema</h1>'
    f'<p>SIDPA asigna a cada unidad una puntuación de anomalía, la traduce en una prioridad de '
    f'inspección y explica qué sensores la motivan.</p></div>'
    f'<div class="sd-stamps">{ui.sello("recalculado")}'
    f'<span class="sd-stamp historico">SECOM, {rt["fecha_inicio"]} a {rt["fecha_fin"]}</span></div></div>')

# ------------------------------------------------------------------
# Fila 1: sensor + rendimiento / alertas
# ------------------------------------------------------------------
c_hero, c_side = st.columns([2.35, 1], gap="medium")

with c_hero:
    def callout(lado, x, y, etiqueta, valor, unidad="", sub="", clase=""):
        pos = f"left:{x}%" if lado == "izq" else f"right:{x}%"
        u = f"<small>{unidad}</small>" if unidad else ""
        s = f'<div class="s">{sub}</div>' if sub else ""
        return (f'<div class="sd-callout" style="{pos};top:{y}px"><div class="l">{etiqueta}</div>'
                f'<div class="v {clase}">{valor}{u}</div>{s}</div>')

    # (x1,y1) borde de la tarjeta → (x2,y2) capa del sensor, en % del panel
    lineas = [(78, 21, 68, 20), (78, 49, 65, 50), (22, 59, 42, 58), (22, 83, 42, 86), (78, 76, 66, 79)]
    svg = ['<svg class="leaders" viewBox="0 0 100 100" preserveAspectRatio="none">']
    for x1, y1, x2, y2 in lineas:
        svg.append(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="rgba(255,255,255,.55)" '
                   f'stroke-width="1" vector-effect="non-scaling-stroke"/>')
    svg.append("</svg>")
    puntos = "".join(
        f'<div class="sd-pin" style="position:absolute;left:calc({x2}% - 5px);top:calc({y2}% - 5px);width:10px;height:10px;'
        f'border-radius:50%;background:#fff;box-shadow:0 0 0 5px rgba(255,255,255,.18);z-index:2"></div>'
        for _, _, x2, y2 in lineas)

    ui.html_block(
        '<div class="sd-hero">'
        '<div class="title"><div class="k">Unidad de proceso instrumentada</div>'
        '<div class="t">De 590 señales de sensor a una cola de inspección priorizada</div>'
        '<div class="d">Cada oblea de SECOM llega con 590 lecturas. SIDPA depura, puntúa y ordena.</div></div>'
        + "".join(svg) + puntos
        + callout("der", 3, 58, "Sensores por unidad", emb["iniciales"], "señales", "registrados en línea")
        + callout("der", 3, 200, "Sensores fiables", emb["finales"], "señales",
                  f"−{emb['iniciales'] - emb['finales']} descartados por calidad")
        + callout("izq", 3, 250, "Unidades analizadas", ui.fmt_int(rt["unidades"]), "obleas",
                  f"{ui.fmt_pct(rt['ausencia_global'])} de lecturas ausentes")
        + callout("izq", 3, 372, "Anomalías reales", rt["anomalias"], "Fail",
                  f"prevalencia {ui.fmt_pct(A.prevalencia)}", "alert")
        + callout("der", 3, 338, "Motor de detección", motor["modelo"], "",
                  "300 árboles, semilla 42", "txt")
        + '</div>')

with c_side:
    with ui.tarjeta("Rendimiento de la priorización", sub="Inspeccionando el 20 % de la producción "
                    "en el orden de SIDPA (azar: 20 %)"):
        ui.html_block(ui.medidor(d20, f"{100 * d20:.0f} %", "de las anomalías capturadas"))
        filas = [
            ("PR-AUC del motor", f'{ui.fmt_dec(motor["pr_m"], 3)}'),
            ("PR-AUC al azar", ui.fmt_dec(A.prevalencia, 3)),
            ("ROC-AUC del motor", ui.fmt_dec(motor["roc_m"], 3)),
            ("Tasa en nivel crítico", f'{ui.fmt_dec(critico["lift"], 1)} × la base'),
            ("Validación", "Estratificada 5 × 3"),
        ]
        ui.html_block('<table style="width:100%;font-size:.86rem;border-collapse:collapse">' + "".join(
            f'<tr><td style="color:{T.MUTED};padding:.42rem 0;border-top:1px solid {T.RULE}">{a}</td>'
            f'<td style="text-align:right;font-weight:600;padding:.42rem 0;border-top:1px solid {T.RULE}">{b}</td></tr>'
            for a, b in filas) + "</table>")


# ------------------------------------------------------------------
# Fila 2: KPIs + matriz de unidades
# ------------------------------------------------------------------
k1, k2, k3 = st.columns([1, 1, 2.35], gap="medium")
with k1:
    with ui.tarjeta():
        ui.html_block(ui.kpi("Prevalencia de anomalías", ui.fmt_dec(100 * A.prevalencia), "%",
                             f'{rt["anomalias"]} de {ui.fmt_int(rt["unidades"])} unidades',
                             barra=A.prevalencia * 5, color=T.ORANGE))
    with ui.tarjeta():
        ui.html_block(ui.kpi("Reducción de variables", f'{emb["iniciales"]} → {emb["finales"]}', "",
                             f'Se conserva el {ui.fmt_dec(100 * emb["finales"] / emb["iniciales"], 0)} % de los sensores',
                             barra=emb["finales"] / emb["iniciales"], color=T.NAVY))
with k2:
    with ui.tarjeta():
        ui.html_block(ui.kpi("PR-AUC del motor", ui.fmt_dec(motor["pr_m"], 3), "",
                             f'<b class="up">{ui.fmt_dec(motor["pr_m"] / A.prevalencia, 1)} ×</b> la línea base de azar',
                             barra=motor["pr_m"] / 0.25, color=T.NAVY, marca=A.prevalencia / 0.25))
    with ui.tarjeta():
        ui.html_block(ui.kpi("ROC-AUC del motor", ui.fmt_dec(motor["roc_m"], 3), "",
                             "Azar = 0,500; capacidad real pero moderada",
                             barra=(motor["roc_m"] - 0.5) / 0.5, color=T.GREEN))
with k3:
    with ui.tarjeta("Cola de inspección", "recalculado",
                    sub=f"Las {ui.fmt_int(rt['unidades'])} unidades ordenadas por puntuación, fila a fila "
                        f"(arriba a la izquierda, la más sospechosa)."):
        ui.html_block(viz.matriz_unidades_svg(U))

# ------------------------------------------------------------------
# Fila 3: curva de ganancia + distribución de prioridades
# ------------------------------------------------------------------
g1, g2 = st.columns([1.35, 1], gap="medium")
with g1:
    with ui.tarjeta("Curva de ganancia", "recalculado",
                    sub=f"Con el 20 % inspeccionado se detecta el {100 * d20:.0f} % de las anomalías; "
                        f"una selección aleatoria detectaría el 20 %."):
        ui.plot(viz.fig_ganancia(A.curva, corte=0.20, alto=610))
with g2:
    with ui.tarjeta("Distribución de prioridades", "recalculado",
                    sub=f"En el nivel crítico ({ui.fmt_dec(critico['pct_total'], 1)} % de las unidades) el "
                        f"{ui.fmt_dec(100 * critico['tasa_anomalia'], 1)} % son anómalas."):
        ui.plot(viz.fig_niveles(tn, alto=250))
        ui.caption("El sistema no rechaza unidades: prioriza la inspección humana. Dos tercios de las "
                   "anomalías siguen en el nivel Normal, por eso SIDPA es un priorizador, no una garantía.")
    with ui.tarjeta("Primeras unidades de la cola", sub="Las cuatro unidades con mayor puntuación"):
        top = U.sort_values("score", ascending=False).head(4)
        filas = []
        for _, u in top.iterrows():
            clase = "crit" if u["nivel"] == "1 - Crítico" else "alto"
            real = "Fail confirmado en SECOM" if u["anomalia"] else "Pass en SECOM"
            filas.append(f'<div class="sd-alert {clase}"><div><div class="a">Unidad {int(u["unidad"])}</div>'
                         f'<div class="b">{u["nivel"].split(" - ")[1]}, {real}</div></div>'
                         f'<div class="c">score<br><b style="color:{T.INK}">{u["score"]:.3f}</b></div></div>')
        ui.html_block("".join(filas))


ui.nota("Todas las cifras de esta página las recalcula la demo a partir de SECOM con el mismo código y la "
        "misma semilla del notebook. La página <b>Método</b> las contrasta una a una con los valores "
        "impresos en el notebook original.")
ui.pie()
