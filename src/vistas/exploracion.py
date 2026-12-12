"""Sección Exploración (estación 3): capítulo 5 del TFM, «Descubrimiento de patrones del proceso».

PCA 2D y DBSCAN se recalculan sobre SECOM; la PCA 3D es un añadido de la demo; Fuzzy C-Means se
muestra con las cifras impresas en el notebook (sello «Histórico TFM»).
"""
from __future__ import annotations

import html

import streamlit as st

from src import theme as T
from src import ui
from src import visualizations as viz

SELLO_ANADIDA = ('<span class="sd-stamp" style="background:#0E2238;color:#fff;border-color:#0E2238" '
                 'title="No figura en el TFM; se incorpora en el rediseño de la demo.">Añadida en la demo</span>')


def _cabecera(titulo: str, sellos: str):
    ui.html_block(f'<div class="sd-card-head"><h2>{html.escape(titulo)}</h2>'
                  f'<div class="sd-stamps">{sellos}</div></div>')


def _tabla(filas: list[tuple], cabecera: tuple) -> str:
    th = "".join(f'<th style="text-align:{"left" if i == 0 else "right"};font-weight:600;color:{T.MUTED};'
                 f'padding:.35rem 0">{h}</th>' for i, h in enumerate(cabecera))
    trs = "".join(
        "<tr>" + "".join(f'<td style="text-align:{"left" if i == 0 else "right"};padding:.38rem 0;'
                         f'border-top:1px solid {T.RULE};font-variant-numeric:tabular-nums">{c}</td>'
                         for i, c in enumerate(f)) + "</tr>" for f in filas)
    return f'<table style="width:100%;font-size:.86rem;border-collapse:collapse"><tr>{th}</tr>{trs}</table>'


def render(A):
    ex, P = A.exploracion, A.proyecciones
    ref = A.referencia
    db, fcm = ex["dbscan"], ref["fcm"]
    y = A.y.values
    n_anom = int(y.sum())
    v2 = ex["pca2_varianza"]

    ui.html_block(
        '<div class="sd-panel"><p><b>Etapa exploratoria.</b> Antes de construir el motor, el TFM '
        'comprueba si las unidades se organizan en grupos naturales y si las anómalas se separan solas '
        'de las normales. Si lo hicieran, bastaría con métodos de distancia o densidad; si están '
        'mezcladas, hace falta un motor de detección especializado.</p>'
        f'<p style="margin-bottom:0">Las tres técnicas trabajan con los {A.X_prep.shape[1]} sensores '
        'depurados, con el pipeline ajustado solo con unidades normales.</p></div>')

    ui.lectura([
        (ui.fmt_dec(100 * (v2[0] + v2[1]), 1), "%", "Varianza que explican las dos primeras componentes"),
        (db["grupos"], None, "Grupo denso encontrado por DBSCAN"),
        (f'{db["tabla"]["ruido"]["anomala"]} de {n_anom}', None,
         f'Anomalías aisladas como ruido ({ui.fmt_dec(100 * db["recall_ruido"], 1)} %)'),
        ("FPC = 1/c", None, "Fuzzy C-Means: sin estructura difusa", None),
    ])

    c1, c2 = st.columns(2, gap="medium")
    with c1:
        with st.container(border=False, key="card_exp_pca2"):
            _cabecera("Mapa del proceso (PCA 2D)", ui.sello("recalculado"))
            ui.html_block('<div class="sd-card-sub">Réplica de la figura 3 del TFM. Las anómalas aparecen '
                          'mezcladas con las normales.</div>')
            ui.plot(viz.fig_pca2(P["pca2"], y, v2))
    with c2:
        with st.container(border=False, key="card_exp_pca3"):
            _cabecera("Mapa del proceso (PCA 3D)", ui.sello("recalculado") + SELLO_ANADIDA)
            v3 = ex["pca3_varianza"]
            ui.html_block(f'<div class="sd-card-sub">Añade la tercera componente '
                          f'({ui.fmt_dec(100 * v3[2], 1)} %). Con tres ejes se explica el '
                          f'{ui.fmt_dec(100 * sum(v3), 1)} % de la varianza: la separación no mejora. '
                          'Arrastra para girar.</div>')
            ui.plot(viz.fig_pca3(P["pca3"], y, v3))

    c3, c4 = st.columns(2, gap="medium")
    with c3:
        with st.container(border=False, key="card_exp_dbscan"):
            _cabecera("Agrupamiento por densidad (DBSCAN)", ui.sello("recalculado"))
            ui.html_block(
                f'<div class="sd-card-sub">En 10 componentes principales, eps = '
                f'{ui.fmt_dec(db["eps"], 2)} (percentil 90 de la distancia al 10.º vecino), '
                f'min_samples = 10. Se dibuja sobre el mapa 2D.</div>')
            ui.plot(viz.fig_dbscan(P["pca2"], P["dbscan"], y, v2))
            t = db["tabla"]
            ui.html_block(_tabla([
                ("Grupo denso", t["grupo"]["anomala"], ui.fmt_int(t["grupo"]["normal"])),
                ("Ruido (aislado)", t["ruido"]["anomala"], t["ruido"]["normal"]),
            ], ("DBSCAN", "Anómalas", "Normales")))
            ui.caption(f'Precisión del ruido: {ui.fmt_dec(100 * db["precision_ruido"], 1)} %, cerca de la '
                       f'prevalencia ({ui.fmt_pct(A.prevalencia, 1)}): aislar por densidad no encuentra '
                       'las anomalías.')
    with c4:
        with st.container(border=False, key="card_exp_fcm"):
            _cabecera("Agrupamiento difuso (Fuzzy C-Means)", ui.sello("historico"))
            ui.html_block('<div class="sd-card-sub">Cifras impresas en el notebook (requiere '
                          'scikit-fuzzy, no se recalcula). El coeficiente FPC coincide con su mínimo '
                          'teórico 1/c para todo c: no hay estructura difusa.</div>')
            ui.plot(viz.fig_fpc(fcm["fpc"]))
            filas = []
            for g in fcm["grupos"]:
                tot = g["anomala"] + g["normal"]
                filas.append((f'Grupo {g["grupo"]}', g["anomala"], g["normal"],
                              f'{ui.fmt_dec(100 * g["anomala"] / tot, 1)} %'))
            ui.html_block(_tabla(filas, (f'FCM (c = {fcm["c_opt"]})', "Anómalas", "Normales",
                                         "Tasa")))
            ui.caption("Las anomalías se reparten entre los grupos sin concentrarse en ninguno.")

    ui.nota("<b>Conclusión del capítulo 5.</b> Las anomalías no forman grupos diferenciados del "
            "comportamiento normal. Por eso SIDPA usa un motor que aprende la normalidad y mide la "
            "desviación de cada unidad (estaciones 4 y 5).")
