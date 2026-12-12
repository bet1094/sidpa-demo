"""Figuras de la demo (Plotly) y la banda 'cola de inspección' (SVG).

Cada función recibe datos ya calculados y devuelve una figura; no hace cálculos de modelo.
"""
from __future__ import annotations

import html

import numpy as np
import pandas as pd
import plotly.graph_objects as go

from . import theme as T

ORDEN_NIVELES = ["1 - Crítico", "2 - Alto", "3 - Vigilancia", "4 - Normal"]


def _pct_axis(fig, axis="x", title=""):
    getattr(fig, f"update_{axis}axes")(ticksuffix=" %", title_text=title)


# ------------------------------------------------------------------
# Cola de inspección (elemento distintivo)
# ------------------------------------------------------------------
def cola_inspeccion_svg(unidades: pd.DataFrame, corte: float | None = None,
                        resaltar: int | None = None, alto: int = 64) -> str:
    """Banda con todas las unidades ordenadas por puntuación (izquierda = más sospechosa).

    Fila superior: nivel de prioridad. Fila inferior: anomalía real confirmada (Fail).
    """
    df = unidades.sort_values("score", ascending=False).reset_index(drop=True)
    n = len(df)
    W = 1000.0
    w = W / n
    h_band = alto * 0.62
    y_fail = h_band + 6
    partes = [f'<svg viewBox="0 0 {W:.0f} {alto + 20}" preserveAspectRatio="none" role="img" '
              f'aria-label="Cola de inspección: {n} unidades ordenadas por puntuación de anomalía">']
    # Tramos contiguos del mismo nivel → un rectángulo por tramo
    niveles = df["nivel"].values
    inicio = 0
    for i in range(1, n + 1):
        if i == n or niveles[i] != niveles[inicio]:
            col = T.NIVEL_COLOR[niveles[inicio]]
            partes.append(f'<rect x="{inicio * w:.3f}" y="0" width="{(i - inicio) * w + .05:.3f}" '
                          f'height="{h_band:.1f}" fill="{col}"/>')
            inicio = i
    # Anomalías reales
    for pos in np.where(df["anomalia"].values == 1)[0]:
        partes.append(f'<rect x="{pos * w:.3f}" y="{y_fail:.1f}" width="{max(w, 1.4):.3f}" '
                      f'height="{alto - y_fail:.1f}" fill="{T.INK}"/>')
    # Ejes
    partes.append(f'<line x1="0" y1="{alto + 1}" x2="{W}" y2="{alto + 1}" stroke="{T.RULE}" stroke-width="1"/>')
    for p in (0, 25, 50, 75, 100):
        x = W * p / 100
        anchor = "start" if p == 0 else ("end" if p == 100 else "middle")
        partes.append(f'<text x="{x:.1f}" y="{alto + 16}" font-size="11" fill="{T.MUTED}" '
                      f'text-anchor="{anchor}" font-family="Manrope, sans-serif">{p} %</text>')
    if corte is not None and 0 < corte < 1:
        x = W * corte
        partes.append(f'<rect x="0" y="0" width="{x:.1f}" height="{alto}" fill="none" '
                      f'stroke="{T.INK}" stroke-width="2.5"/>')
        partes.append(f'<line x1="{x:.1f}" y1="-2" x2="{x:.1f}" y2="{alto + 4}" stroke="{T.INK}" '
                      f'stroke-width="2.5"/>')
    if resaltar is not None:
        pos = int(np.where(df["unidad"].values == resaltar)[0][0])
        x = pos * w
        partes.append(f'<line x1="{x:.1f}" y1="0" x2="{x:.1f}" y2="{alto}" stroke="{T.INK}" '
                      f'stroke-width="2" stroke-dasharray="3 2"/>')
    partes.append("</svg>")
    leyenda = "".join(
        f'<span><i style="background:{T.NIVEL_COLOR[nv]}"></i>{html.escape(nv.split(" - ")[1])}</span>'
        for nv in ORDEN_NIVELES)
    leyenda += f'<span><i style="background:{T.INK}"></i>Anomalía real (Fail)</span>'
    return (f'<div class="sd-strip">{"".join(partes)}'
            f'<div class="sd-legend">{leyenda}</div></div>')


def matriz_unidades_svg(unidades: pd.DataFrame, corte: float | None = None,
                        columnas: int = 66) -> str:
    """Matriz de puntos: una por unidad, ordenadas por puntuación (fila a fila, la primera es la
    más sospechosa). Color = nivel; anillo = anomalía real (Fail). Con `corte`, las unidades fuera
    de la inspección se atenúan."""
    df = unidades.sort_values("score", ascending=False).reset_index(drop=True)
    n = len(df)
    filas = int(np.ceil(n / columnas))
    paso, r = 13.0, 4.2
    W, H = columnas * paso, filas * paso
    k = int(round(corte * n)) if corte is not None else n
    partes = [f'<svg viewBox="0 0 {W:.0f} {H:.0f}" role="img" aria-label="Matriz de {n} unidades '
              f'ordenadas por puntuación de anomalía">']
    for i, (nivel, anom) in enumerate(zip(df["nivel"].values, df["anomalia"].values)):
        cx = (i % columnas) * paso + paso / 2
        cy = (i // columnas) * paso + paso / 2
        op = 1.0 if i < k else 0.18
        partes.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r}" fill="{T.NIVEL_COLOR[nivel]}" '
                      f'opacity="{op}"/>')
        if anom:
            partes.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r + 1.6:.1f}" fill="none" '
                          f'stroke="{T.INK}" stroke-width="1.7" opacity="{1.0 if i < k else 0.35}"/>')
    partes.append("</svg>")
    leyenda = "".join(
        f'<span><i style="background:{T.NIVEL_COLOR[nv]}"></i>{html.escape(nv.split(" - ")[1])}</span>'
        for nv in ORDEN_NIVELES)
    leyenda += '<span><i class="ring"></i>Anomalía real (Fail)</span>'
    return f'<div class="sd-matrix">{"".join(partes)}<div class="sd-legend">{leyenda}</div></div>'


# ------------------------------------------------------------------
# Dashboard y simulador
# ------------------------------------------------------------------
def fig_ganancia(curva: pd.DataFrame, banda: pd.DataFrame | None = None,
                 corte: float | None = None, alto: int = 420) -> go.Figure:
    fig = go.Figure()
    x = 100 * curva["frac_inspeccionada"]
    if banda is not None:
        xb = 100 * banda["k"] / len(banda)
        fig.add_trace(go.Scatter(x=xb, y=100 * banda["q_sup"], line=dict(width=0),
                                 hoverinfo="skip", showlegend=False))
        fig.add_trace(go.Scatter(x=xb, y=100 * banda["q_inf"], fill="tonexty", line=dict(width=0),
                                 fillcolor="rgba(154,165,177,.22)", hoverinfo="skip",
                                 name="Azar: 90 % de 1.000 simulaciones"))
    fig.add_trace(go.Scatter(x=[0, 100], y=[0, 100], mode="lines", name="Inspección aleatoria",
                             line=dict(color=T.BASELINE, dash="dash", width=1.4), hoverinfo="skip"))
    fig.add_trace(go.Scatter(
        x=x, y=100 * curva["frac_detectada"], mode="lines", name="SIDPA (Isolation Forest)",
        line=dict(color=T.NAVY, width=2.6),
        customdata=np.c_[curva["k"], curva["anomalias_detectadas"]],
        hovertemplate="Inspeccionadas %{customdata[0]} unidades (%{x:.1f} %)<br>"
                      "Anomalías detectadas %{customdata[1]} (%{y:.1f} %)<extra></extra>"))
    if corte is not None:
        k = max(1, int(round(corte * len(curva))))
        yv = 100 * curva["frac_detectada"].iloc[k - 1]
        fig.add_vline(x=100 * corte, line=dict(color=T.INK, width=1.5))
        fig.add_trace(go.Scatter(x=[100 * corte], y=[yv], mode="markers", showlegend=False,
                                 marker=dict(color=T.ORANGE, size=11, line=dict(color="#fff", width=2)),
                                 hoverinfo="skip"))
        fig.add_annotation(x=100 * corte, y=yv, text=f"<b>{yv:.0f} %</b> de anomalías",
                           showarrow=False, xanchor="left", xshift=10, yshift=-2,
                           font=dict(family=T.FONT_STACK, size=16, color=T.INK))
    fig.update_layout(height=alto, hovermode="closest")
    fig.update_xaxes(range=[0, 100], ticksuffix=" %", title_text="Producción inspeccionada")
    fig.update_yaxes(range=[0, 101], ticksuffix=" %", title_text="Anomalías detectadas")
    return fig


def fig_niveles(tabla: pd.DataFrame, alto: int = 300) -> go.Figure:
    """Unidades y anomalías por nivel de prioridad."""
    tabla = tabla.reindex(ORDEN_NIVELES)
    nombres = [n.split(" - ")[1] for n in tabla.index]
    fig = go.Figure()
    fig.add_trace(go.Bar(
        y=nombres, x=tabla["unidades"], orientation="h", name="Unidades",
        marker_color=[T.NIVEL_COLOR[n] for n in tabla.index],
        text=[f"{u} uds ({p:.1f} %)".replace(".", ",") for u, p in zip(tabla["unidades"], tabla["pct_total"])],
        textposition="outside", cliponaxis=False,
        hovertemplate="%{y}: %{x} unidades<extra></extra>"))
    fig.update_layout(height=alto, showlegend=False, bargap=.35, margin=dict(l=90, r=90, t=10, b=40))
    fig.update_yaxes(autorange="reversed", showgrid=False)
    fig.update_xaxes(title_text="Unidades asignadas", showgrid=True, gridcolor="#E7EBF0")
    return fig


def fig_tasa_niveles(tabla: pd.DataFrame, prevalencia: float, alto: int = 300) -> go.Figure:
    """Tasa de anomalía dentro de cada nivel frente a la tasa base del proceso."""
    tabla = tabla.reindex(ORDEN_NIVELES)
    nombres = [n.split(" - ")[1] for n in tabla.index]
    fig = go.Figure(go.Bar(
        y=nombres, x=100 * tabla["tasa_anomalia"], orientation="h",
        marker_color=[T.NIVEL_COLOR[n] for n in tabla.index],
        text=[f"{100 * t:.1f} %  ({a}/{u})" for t, a, u in
              zip(tabla["tasa_anomalia"], tabla["anomalias"], tabla["unidades"])],
        textposition="outside", cliponaxis=False,
        hovertemplate="%{y}: %{x:.1f} % de unidades anómalas<extra></extra>"))
    fig.add_vline(x=100 * prevalencia, line=dict(color=T.INK, dash="dot", width=1.3),
                  annotation_text=f"Tasa base {100 * prevalencia:.2f} %",
                  annotation_position="top right", annotation_font_color=T.MUTED)
    fig.update_layout(height=alto, showlegend=False, bargap=.35, margin=dict(l=90, r=110, t=26, b=40))
    fig.update_yaxes(autorange="reversed")
    fig.update_xaxes(ticksuffix=" %", title_text="Unidades anómalas dentro del nivel",
                     showgrid=True, gridcolor="#E7EBF0")
    return fig


# ------------------------------------------------------------------
# Calidad de datos
# ------------------------------------------------------------------
def fig_ausencias(aus: pd.DataFrame, umbral: float, alto: int = 340) -> go.Figure:
    v = 100 * aus["ausencias"].values
    fig = go.Figure(go.Scatter(
        x=np.arange(1, len(v) + 1), y=v, mode="lines", line=dict(color=T.NAVY, width=1.4, shape="hv"),
        fill="tozeroy", fillcolor="rgba(31,64,104,.14)", customdata=aus["sensor"],
        hovertemplate="%{customdata}: %{y:.1f} % ausente<extra></extra>", name="Ausencias"))
    fig.add_hline(y=100 * umbral, line=dict(color=T.ORANGE, dash="dash", width=1.4),
                  annotation_text=f"Umbral de descarte {umbral:.0%}".replace("%", " %"),
                  annotation_position="top right", annotation_font_color=T.ORANGE)
    fig.update_layout(height=alto, showlegend=False)
    fig.update_xaxes(title_text="Sensores ordenados por proporción de ausencias")
    fig.update_yaxes(ticksuffix=" %", title_text="Lecturas ausentes", range=[0, 100])
    return fig


def fig_redundancia(hist: dict, umbral: float, alto: int = 340) -> go.Figure:
    bordes = np.array(hist["bordes"])
    centros = (bordes[:-1] + bordes[1:]) / 2
    conteos = np.array(hist["conteos"])
    colores = [T.ORANGE if c > umbral else T.NAVY for c in centros]
    fig = go.Figure(go.Bar(x=centros, y=conteos, marker_color=colores, marker_line_width=0,
                           width=(bordes[1] - bordes[0]) * .92,
                           hovertemplate="|r| ≈ %{x:.2f}: %{y} pares<extra></extra>"))
    fig.add_vline(x=umbral, line=dict(color=T.ORANGE, dash="dash", width=1.4),
                  annotation_text="Umbral 0,95", annotation_position="top left",
                  annotation_font_color=T.ORANGE)
    fig.update_layout(height=alto, showlegend=False)
    fig.update_yaxes(type="log", title_text="Pares de sensores (escala log)")
    fig.update_xaxes(title_text="Correlación absoluta entre pares de sensores", range=[0, 1.01])
    return fig


def fig_embudo(etapas: list[tuple[str, int, int]], alto: int = 300) -> go.Figure:
    """Embudo de depuración 590 → 265."""
    etiquetas = ["Iniciales", "Fiables", "Con variabilidad", "Finales (motor)"]
    valores = [e[1] for e in etapas]
    quitados = [e[2] for e in etapas]
    fig = go.Figure(go.Bar(
        y=etiquetas, x=valores, orientation="h",
        marker_color=[T.NAVY_SOFT, T.NAVY_SOFT, T.NAVY_SOFT, T.INK],
        text=[f"{v}" + (f"   (−{q})" if q else "") for v, q in zip(valores, quitados)],
        textposition="outside", cliponaxis=False,
        hovertemplate="%{y}: %{x} sensores<extra></extra>"))
    fig.update_layout(height=alto, showlegend=False, bargap=.3, margin=dict(l=120, r=90, t=10, b=40))
    fig.update_yaxes(autorange="reversed")
    fig.update_xaxes(title_text="Sensores", range=[0, max(valores) * 1.18])
    return fig


# ------------------------------------------------------------------
# Detección
# ------------------------------------------------------------------
def fig_comparativa(resumen: pd.DataFrame, metrica: str, linea: float, alto: int = 280) -> go.Figure:
    m, ic = (("pr_m", "pr_ic") if metrica == "pr" else ("roc_m", "roc_ic"))
    r = resumen.sort_values(m)
    colores = [T.INK if mod == "Isolation Forest" else T.NAVY_SOFT for mod in r["modelo"]]
    fig = go.Figure(go.Bar(
        y=r["modelo"], x=r[m], orientation="h", marker_color=colores,
        error_x=dict(type="data", array=r[ic], color=T.MUTED, thickness=1.2, width=4),
        text=[f"{v:.3f}" for v in r[m]], textposition="outside", cliponaxis=False,
        hovertemplate="%{y}: %{x:.4f}<extra></extra>"))
    nombre = "Azar (prevalencia)" if metrica == "pr" else "Azar (0,5)"
    fig.add_vline(x=linea, line=dict(color=T.BASELINE, dash="dash", width=1.3),
                  annotation_text=nombre, annotation_position="bottom right",
                  annotation_font_color=T.MUTED)
    rango = [0, max(0.2, (r[m] + r[ic]).max() * 1.2)] if metrica == "pr" else [0.45, 0.66]
    fig.update_layout(height=alto, showlegend=False, bargap=.35, margin=dict(l=120, r=60, t=10, b=40))
    fig.update_xaxes(range=rango, title_text="PR-AUC" if metrica == "pr" else "ROC-AUC")
    return fig


def fig_distribucion_score(unidades: pd.DataFrame, col: str = "score", marca: float | None = None,
                           alto: int = 320) -> go.Figure:
    fig = go.Figure()
    for etiqueta, val, color in (("Normal (Pass)", 0, T.NAVY_SOFT), ("Anómala (Fail)", 1, T.ORANGE)):
        d = unidades.loc[unidades["anomalia"] == val, col]
        fig.add_trace(go.Histogram(x=d, histnorm="probability density", nbinsx=45, name=etiqueta,
                                   marker_color=color, opacity=.62))
    if marca is not None:
        fig.add_vline(x=marca, line=dict(color=T.INK, width=2))
    fig.update_layout(barmode="overlay", height=alto)
    fig.update_xaxes(title_text="Puntuación de anomalía")
    fig.update_yaxes(title_text="Densidad")
    return fig


def fig_ranking(unidades: pd.DataFrame, resaltar: int | None = None, alto: int = 330) -> go.Figure:
    df = unidades.sort_values("score", ascending=False).reset_index(drop=True)
    df["pos"] = np.arange(1, len(df) + 1)
    fig = go.Figure()
    for nivel in ORDEN_NIVELES:
        d = df[df["nivel"] == nivel]
        fig.add_trace(go.Scattergl(
            x=d["pos"], y=d["score"], mode="markers", name=nivel.split(" - ")[1],
            marker=dict(color=T.NIVEL_COLOR[nivel], size=4),
            customdata=np.c_[d["unidad"], d["anomalia"]],
            hovertemplate="Unidad %{customdata[0]}<br>Posición %{x}<br>Score %{y:.4f}<extra></extra>"))
    a = df[df["anomalia"] == 1]
    fig.add_trace(go.Scattergl(x=a["pos"], y=a["score"], mode="markers", name="Anomalía real",
                               marker=dict(symbol="line-ns-open", color=T.INK, size=9, line=dict(width=1.4)),
                               hoverinfo="skip"))
    if resaltar is not None:
        r = df[df["unidad"] == resaltar]
        fig.add_trace(go.Scatter(x=r["pos"], y=r["score"], mode="markers", showlegend=False,
                                 marker=dict(size=14, color="rgba(0,0,0,0)", line=dict(color=T.INK, width=2.5)),
                                 hoverinfo="skip"))
    fig.update_layout(height=alto)
    fig.update_xaxes(title_text="Posición en el ranking (1 = más sospechosa)")
    fig.update_yaxes(title_text="Puntuación de anomalía")
    return fig


# ------------------------------------------------------------------
# Explicabilidad
# ------------------------------------------------------------------
def fig_shap_importancia(imp: pd.DataFrame, top: int = 15, alto: int = 470) -> go.Figure:
    d = imp.head(top).iloc[::-1]
    fig = go.Figure(go.Bar(y=d["sensor"], x=d["importancia"], orientation="h", marker_color=T.NAVY,
                           text=[f"{v:.4f}" for v in d["importancia"]], textposition="outside",
                           cliponaxis=False, hovertemplate="%{y}: %{x:.4f}<extra></extra>"))
    fig.update_layout(height=alto, showlegend=False, bargap=.3, margin=dict(l=100, r=60, t=10, b=40))
    fig.update_xaxes(title_text="Contribución media |SHAP| a la puntuación de anomalía")
    return fig


def fig_shap_beeswarm(sv: np.ndarray, Xz: np.ndarray, columnas, imp: pd.DataFrame,
                      top: int = 15, seed: int = 42, alto: int = 470) -> go.Figure:
    """Equivalente a shap.summary_plot: cada punto es una unidad de la muestra."""
    cols = list(columnas)
    rng = np.random.default_rng(seed)
    fig = go.Figure()
    sensores = list(imp["sensor"].head(top))
    for fila, s in enumerate(reversed(sensores)):
        j = cols.index(s)
        z = np.clip(Xz[:, j], -3, 3)
        fig.add_trace(go.Scattergl(
            x=sv[:, j], y=fila + rng.uniform(-.28, .28, len(z)), mode="markers",
            marker=dict(size=4.5, color=z, colorscale=[[0, T.NAVY], [.5, "#D6DCE4"], [1, T.ORANGE]],
                        cmin=-3, cmax=3, showscale=(fila == 0),
                        colorbar=dict(title=dict(text="Valor del sensor (z)", side="right"),
                                      thickness=10, len=.6, tickvals=[-3, 0, 3],
                                      ticktext=["Bajo", "0", "Alto"])),
            showlegend=False, hovertemplate=f"{s}<br>SHAP %{{x:.4f}}<extra></extra>"))
    fig.add_vline(x=0, line=dict(color=T.RULE, width=1))
    fig.update_layout(height=alto, margin=dict(l=100, r=30, t=10, b=44))
    fig.update_yaxes(tickvals=list(range(len(sensores))), ticktext=list(reversed(sensores)),
                     showgrid=False, range=[-.7, len(sensores) - .3])
    fig.update_xaxes(title_text="Valor SHAP (positivo = empuja hacia anómala)")
    return fig


def fig_waterfall(contrib: pd.DataFrame, base: float, score_modelo: float,
                  alto: int = 470) -> go.Figure:
    """Descomposición local tipo shap.plots.waterfall (top contribuciones + resto)."""
    resto = score_modelo - base - contrib["contribucion"].sum()
    d = contrib.iloc[::-1]
    etiquetas = [f"Resto ({contrib.attrs.get('n_resto', '')} sensores)".replace(" ( ", " (")] + \
                [f"{s}  (z = {z:+.1f})" for s, z in zip(d["sensor"], d["valor_z"])]
    valores = [resto] + list(d["contribucion"])
    fig = go.Figure(go.Waterfall(
        orientation="h", y=etiquetas, x=valores, base=base,
        measure=["relative"] * len(valores),
        increasing=dict(marker=dict(color=T.ORANGE)), decreasing=dict(marker=dict(color=T.NAVY_SOFT)),
        connector=dict(line=dict(color=T.RULE, width=1)),
        text=[f"{v:+.3f}" for v in valores], textposition="outside", cliponaxis=False,
        hovertemplate="%{y}: %{x:+.4f}<extra></extra>"))
    fig.add_vline(x=base, line=dict(color=T.BASELINE, dash="dot", width=1),
                  annotation_text=f"Valor base {base:.2f}", annotation_position="bottom left",
                  annotation_font_color=T.MUTED)
    fig.add_vline(x=score_modelo, line=dict(color=T.INK, width=1.4),
                  annotation_text=f"Unidad {score_modelo:.2f}", annotation_position="top right",
                  annotation_font_color=T.INK)
    fig.update_layout(height=alto, showlegend=False, margin=dict(l=170, r=60, t=26, b=44))
    fig.update_xaxes(title_text="Salida explicada: −profundidad media de aislamiento (mayor = más anómala)")
    return fig


# ------------------------------------------------------------------
# Coste
# ------------------------------------------------------------------
def fig_coste(curva: pd.DataFrame, k_opt: int, alto: int = 330) -> go.Figure:
    n = len(curva)
    fig = go.Figure(go.Scatter(x=100 * curva["frac"], y=curva["coste"], mode="lines",
                               line=dict(color=T.NAVY, width=2.2), name="Coste total",
                               hovertemplate="%{x:.1f} % inspeccionado<br>Coste %{y}<extra></extra>"))
    fig.add_vline(x=100 * k_opt / n, line=dict(color=T.ORANGE, dash="dash", width=1.5),
                  annotation_text=f"Óptimo {100 * k_opt / n:.1f} %", annotation_position="top",
                  annotation_font_color=T.ORANGE)
    fig.update_layout(height=alto, showlegend=False)
    fig.update_xaxes(ticksuffix=" %", title_text="Producción inspeccionada", range=[0, 100])
    fig.update_yaxes(title_text="Coste total (unidades relativas)")
    return fig


# ------------------------------------------------------------------
# Exploración estructural (Capítulo 5)
# ------------------------------------------------------------------
def _ejes_pca(fig, var):
    fig.update_xaxes(title_text=f"CP1 ({100 * var[0]:.1f} %)".replace(".", ","), zeroline=False)
    fig.update_yaxes(title_text=f"CP2 ({100 * var[1]:.1f} %)".replace(".", ","), zeroline=False)


def fig_pca2(proj: np.ndarray, y, var, alto: int = 420) -> go.Figure:
    """Réplica de la figura 3 del TFM: normales en gris azulado, anómalas en tinta."""
    y = np.asarray(y).astype(bool)
    fig = go.Figure()
    fig.add_scattergl(x=proj[~y, 0], y=proj[~y, 1], mode="markers", name="Unidad normal",
                      marker=dict(size=5, color=T.NAVY_SOFT, opacity=0.45),
                      hovertemplate="CP1 %{x:.2f}<br>CP2 %{y:.2f}<extra>Normal</extra>")
    fig.add_scattergl(x=proj[y, 0], y=proj[y, 1], mode="markers", name="Unidad anómala (Fail)",
                      marker=dict(size=8, color=T.INK, line=dict(color="#FFFFFF", width=0.8)),
                      hovertemplate="CP1 %{x:.2f}<br>CP2 %{y:.2f}<extra>Anómala</extra>")
    _ejes_pca(fig, var)
    fig.update_layout(height=alto, legend=dict(orientation="h", y=1.02, yanchor="bottom", x=0, xanchor="left"))
    return fig


def fig_pca3(proj: np.ndarray, y, var, alto: int = 460) -> go.Figure:
    """Proyección 3D (añadida en la demo; el TFM solo muestra la 2D)."""
    y = np.asarray(y).astype(bool)
    pct = [f"{100 * v:.1f} %".replace(".", ",") for v in var]
    fig = go.Figure()
    fig.add_scatter3d(x=proj[~y, 0], y=proj[~y, 1], z=proj[~y, 2], mode="markers", name="Unidad normal",
                      marker=dict(size=2.4, color=T.NAVY_SOFT, opacity=0.5), hoverinfo="skip")
    fig.add_scatter3d(x=proj[y, 0], y=proj[y, 1], z=proj[y, 2], mode="markers",
                      name="Unidad anómala (Fail)", marker=dict(size=4, color=T.INK,
                                                                line=dict(color="#FFFFFF", width=0.8)),
                      hovertemplate="CP1 %{x:.2f}<br>CP2 %{y:.2f}<br>CP3 %{z:.2f}<extra>Anómala</extra>")
    eje = dict(backgroundcolor="rgba(0,0,0,0)", gridcolor=T.RULE, zeroline=False, showspikes=False)
    fig.update_layout(height=alto, margin=dict(l=0, r=0, t=10, b=0),
                      legend=dict(orientation="h", y=-0.02, x=0.5, xanchor="center"),
                      scene=dict(xaxis=dict(title=f"CP1 ({pct[0]})", **eje),
                                 yaxis=dict(title=f"CP2 ({pct[1]})", **eje),
                                 zaxis=dict(title=f"CP3 ({pct[2]})", **eje),
                                 camera=dict(eye=dict(x=1.5, y=1.4, z=0.9))))
    return fig


def fig_dbscan(proj: np.ndarray, etiquetas: np.ndarray, y, var, alto: int = 420) -> go.Figure:
    """Ruido de DBSCAN sobre el mapa PCA 2D, con las anomalías reales marcadas."""
    y = np.asarray(y).astype(bool)
    ruido = np.asarray(etiquetas) == -1
    fig = go.Figure()
    fig.add_scattergl(x=proj[~ruido, 0], y=proj[~ruido, 1], mode="markers", name="Grupo denso",
                      marker=dict(size=5, color=T.NAVY_SOFT, opacity=0.4), hoverinfo="skip")
    fig.add_scattergl(x=proj[ruido, 0], y=proj[ruido, 1], mode="markers", name="Ruido (aislado)",
                      marker=dict(size=8, color="rgba(0,0,0,0)", line=dict(color=T.NAVY, width=1.4)),
                      hoverinfo="skip")
    fig.add_scattergl(x=proj[y, 0], y=proj[y, 1], mode="markers", name="Anómala real (Fail)",
                      marker=dict(size=4, color=T.INK), hoverinfo="skip")
    _ejes_pca(fig, var)
    fig.update_layout(height=alto, legend=dict(orientation="h", y=1.02, yanchor="bottom", x=0, xanchor="left"))
    return fig


def fig_fpc(fpc: list[dict], alto: int = 280) -> go.Figure:
    """FPC del notebook frente a su mínimo teórico 1/c."""
    c = [d["c"] for d in fpc]
    fig = go.Figure()
    fig.add_bar(x=c, y=[d["fpc"] for d in fpc], name="FPC (notebook)", marker_color=T.NAVY,
                hovertemplate="c = %{x}<br>FPC = %{y:.4f}<extra></extra>")
    fig.add_scatter(x=c, y=[1 / k for k in c], mode="lines+markers", name="Mínimo teórico 1/c",
                    line=dict(color=T.BASELINE, dash="dash"), marker=dict(size=7))
    fig.update_xaxes(title_text="Número de grupos (c)", dtick=1)
    fig.update_yaxes(title_text="FPC", range=[0, 0.6])
    fig.update_layout(height=alto, legend=dict(orientation="h", y=1.02, yanchor="bottom", x=0, xanchor="left"))
    return fig
