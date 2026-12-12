"""Componentes de interfaz compartidos por todas las páginas (capa de presentación)."""
from __future__ import annotations

import html
import itertools
import math
from contextlib import contextmanager

import streamlit as st

from . import artifacts
from . import theme as T

_ids = itertools.count()


def fmt_int(n) -> str:
    """1567 → '1.567' (convención española)."""
    return f"{int(n):,}".replace(",", ".")


def fmt_dec(x, d=2) -> str:
    return f"{x:.{d}f}".replace(".", ",")


def fmt_pct(x, d=2) -> str:
    """0.0664 → '6,64 %'."""
    return f"{100 * x:.{d}f}".replace(".", ",") + " %"


def aplicar_estilo():
    st.markdown(T.CSS, unsafe_allow_html=True)


@st.cache_resource(show_spinner="Cargando artefactos del modelo…")
def datos() -> artifacts.Artefactos:
    return artifacts.cargar()


def html_block(s: str):
    st.markdown(s, unsafe_allow_html=True)


def sello(tipo: str) -> str:
    nombre, ayuda = T.PROCEDENCIA[tipo]
    return f'<span class="sd-stamp {tipo}" title="{html.escape(ayuda)}">{nombre}</span>'


def _ruta(seccion: str, titulo: str) -> str:
    return f'<div class="sd-crumb">SIDPA / {html.escape(seccion)} / <b>{html.escape(titulo)}</b></div>'


def cabecera(titulo: str, descripcion: str, procedencias: list[str], seccion: str = "Sistema"):
    sellos = "".join(sello(p) for p in procedencias)
    html_block(f'{_ruta(seccion, titulo)}<div class="sd-head"><div><h1>{html.escape(titulo)}</h1>'
               f'<p>{descripcion}</p></div><div class="sd-stamps">{sellos}</div></div>')


def banner(imagen: str, titulo: str, descripcion: str, procedencias: list[str], seccion: str = "Análisis",
           posicion: str = "center"):
    """Cabecera con imagen de fondo (static/<imagen>)."""
    sellos = "".join(sello(p) for p in procedencias)
    html_block(f'<div class="sd-banner" style="--img:url(\'app/static/{imagen}\');'
               f'background-position:{posicion}"><div>'
               f'{_ruta(seccion, titulo)}<h1>{html.escape(titulo)}</h1><p>{descripcion}</p>'
               f'<div class="sd-stamps">{sellos}</div></div></div>')


@contextmanager
def tarjeta(titulo: str | None = None, procedencia: str | None = None, sub: str | None = None):
    """Tarjeta blanca (contenedor de Streamlit con estilo propio)."""
    with st.container(border=False, key=f"card_{next(_ids)}"):
        if titulo:
            s = sello(procedencia) if procedencia else ""
            html_block(f'<div class="sd-card-head"><h2>{html.escape(titulo)}</h2>{s}</div>')
        if sub:
            html_block(f'<div class="sd-card-sub">{sub}</div>')
        yield


def lectura(items: list[tuple]):
    """Fila de cifras: items = (valor, unidad|None, etiqueta, clase|None)."""
    celdas = []
    for it in items:
        valor, unidad, etiqueta = it[0], it[1], it[2]
        clase = it[3] if len(it) > 3 and it[3] else ""
        u = f"<small>{html.escape(unidad)}</small>" if unidad else ""
        celdas.append(f'<div><div class="v {clase}">{valor}{u}</div><div class="l">{etiqueta}</div></div>')
    html_block(f'<div class="sd-readout">{"".join(celdas)}</div>')


def kpi(etiqueta: str, valor: str, unidad: str = "", sub: str = "",
        barra: float | None = None, color: str = T.NAVY, marca: float | None = None) -> str:
    """Tarjeta KPI con barra de progreso opcional (fracción 0-1) y marca de referencia."""
    b = ""
    if barra is not None:
        m = f'<b style="left:{100 * marca:.1f}%"></b>' if marca is not None else ""
        b = (f'<div class="sd-bar"><i style="width:{100 * min(max(barra, 0), 1):.1f}%;'
             f'background:{color}"></i>{m}</div>')
    u = f"<small>{html.escape(unidad)}</small>" if unidad else ""
    return f'<div class="sd-kpi"><div class="l">{etiqueta}</div><div class="v">{valor}{u}</div>{b}<div class="s">{sub}</div></div>'


def medidor(fraccion: float, valor: str, etiqueta: str, n: int = 36, color: str = T.ORANGE) -> str:
    """Medidor semicircular de marcas, como el de la referencia."""
    cx, cy, r1, r2 = 150, 150, 112, 140
    partes = ['<svg viewBox="0 0 300 175" role="img" aria-label="' + html.escape(etiqueta) + '">']
    encendidas = round(fraccion * n)
    for i in range(n):
        a = math.pi * (1 - i / (n - 1))
        x1, y1 = cx + r1 * math.cos(a), cy - r1 * math.sin(a)
        x2, y2 = cx + r2 * math.cos(a), cy - r2 * math.sin(a)
        c = color if i < encendidas else "#E3E8EE"
        partes.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{c}" '
                      f'stroke-width="6" stroke-linecap="round"/>')
    partes.append(f'<text x="150" y="136" text-anchor="middle" font-size="44" font-weight="500" '
                  f'fill="{T.INK}" font-family="Manrope, sans-serif">{html.escape(valor)}</text>')
    partes.append(f'<text x="150" y="164" text-anchor="middle" font-size="13" fill="{T.MUTED}" '
                  f'font-family="Manrope, sans-serif">{html.escape(etiqueta)}</text></svg>')
    return f'<div class="sd-gauge">{"".join(partes)}</div>'


def subtitulo(texto: str, procedencia: str | None = None):
    s = f" {sello(procedencia)}" if procedencia else ""
    html_block(f'<div class="sd-card-head" style="margin:1.4rem 0 .5rem"><h2>{html.escape(texto)}</h2>{s}</div>')


def nota(texto: str):
    html_block(f'<div class="sd-note">{texto}</div>')


def caption(texto: str):
    html_block(f'<p class="sd-caption">{texto}</p>')


def etiqueta_nivel(codigo: str) -> str:
    return (f'<span class="sd-level" style="background:{T.NIVEL_COLOR[codigo]};'
            f'color:{T.NIVEL_TEXTO[codigo]}">{html.escape(codigo.split(" - ")[1])}</span>')


def pie():
    html_block(
        '<div class="sd-footer">Demo académica del TFM SIDPA (Máster en Data Analytics, VIU). '
        'Todos los resultados proceden del conjunto público SECOM (UCI, 2008); la aplicación '
        'no está conectada a ninguna planta ni recibe datos en tiempo real.</div>')


def plot(fig):
    st.plotly_chart(fig, width="stretch", theme=None, config={
        "displaylogo": False, "modeBarButtonsToRemove": ["lasso2d", "select2d", "autoScale2d"]})


# ------------------------------------------------------------------
# Estaciones de la cinta (rediseño 3D)
# ------------------------------------------------------------------
ESTACIONES = [
    # (número(s), nombre, página)
    ((1,), "Visión general", "views/1_dashboard.py"),
    ((2, 3), "Calidad y Exploración", "views/2_calidad_datos.py"),
    ((4,), "Detección · comparación", "views/3_deteccion.py"),
    ((5,), "Detección · puntuación", "views/3b_puntuacion.py"),
    ((6,), "Explicabilidad", "views/4_explicabilidad.py"),
    ((7,), "Priorización", "views/5_priorizacion.py"),
    ((8,), "Simulador", "views/6_simulador.py"),
]


def _enlace(pagina: str, etiqueta: str):
    try:
        st.page_link(pagina, label=etiqueta)
    except Exception:  # fuera de st.navigation (p. ej. en las pruebas) no hay páginas registradas
        html_block(f'<span class="sd-crumb">{html.escape(etiqueta)}</span>')


def estacion(numero: int):
    """Franja superior: posición en la cinta y enlaces a la línea, la anterior y la siguiente."""
    i = next(k for k, (nums, _, _) in enumerate(ESTACIONES) if numero in nums)
    nums, nombre, _ = ESTACIONES[i]
    rango = " y ".join(str(n) for n in nums)
    with st.container(horizontal=True, vertical_alignment="center", gap="medium", key="sd_estacion"):
        _enlace("views/0_inicio.py", "← Línea de análisis")
        html_block(f'<div class="sd-station"><b>Estación {rango}</b> de 8 · {html.escape(nombre)}'
                   f'<span class="sd-station-dots">' +
                   "".join(f'<i class="{"on" if n in nums else ""}"></i>' for n in range(1, 9)) +
                   '</span></div>')
        if i > 0:
            _enlace(ESTACIONES[i - 1][2], f"‹ {ESTACIONES[i - 1][1]}")
        if i < len(ESTACIONES) - 1:
            _enlace(ESTACIONES[i + 1][2], f"{ESTACIONES[i + 1][1]} ›")
