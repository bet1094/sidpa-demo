"""Sistema visual SIDPA: tokens de diseño, CSS de la interfaz y plantilla Plotly.

Dirección visual: interfaz clara de software industrial (tarjetas blancas sobre gris claro,
navegación superior), con un panel principal oscuro donde el sensor 3D despiezado actúa como
fondo y las cifras del TFM flotan sobre él. Referencia completa en docs/DESIGN_SYSTEM.md.
"""
from __future__ import annotations

import plotly.graph_objects as go
import plotly.io as pio

# ------------------------------------------------------------------
# Tokens
# ------------------------------------------------------------------
INK = "#0E2238"          # azul marino: texto principal, panel del sensor
NAVY = "#1F4068"         # serie principal (SIDPA)
NAVY_DEEP = "#16263A"    # fondo de las imágenes (sensor, nube, planta)
NAVY_SOFT = "#8DA2BE"    # series secundarias
STEEL_BG = "#F1F3F6"     # fondo de la aplicación (gris claro)
PANEL = "#FFFFFF"        # tarjetas
RULE = "#E1E6EC"         # bordes y rejillas
MUTED = "#5F6B7A"        # texto secundario
BASELINE = "#A3ADB9"     # referencia aleatoria

ORANGE = "#E8590C"       # alerta / crítico
ORANGE_MID = "#F59F4A"   # alto
ORANGE_PALE = "#FBD5A8"  # vigilancia
GREEN = "#2B8A5E"        # estado normal
GREEN_PALE = "#E3F2EA"
ORANGE_TINT = "#FFF3EA"

NIVEL_COLOR = {
    "1 - Crítico": ORANGE,
    "2 - Alto": ORANGE_MID,
    "3 - Vigilancia": ORANGE_PALE,
    "4 - Normal": GREEN,
}
NIVEL_TEXTO = {
    "1 - Crítico": "#FFFFFF",
    "2 - Alto": INK,
    "3 - Vigilancia": INK,
    "4 - Normal": "#FFFFFF",
}

FONT_UI = "Manrope"
FONT_STACK = f"{FONT_UI}, 'Segoe UI', system-ui, sans-serif"

# Procedencia de cada resultado (fase 5: fidelidad científica)
PROCEDENCIA = {
    "historico": ("Histórico TFM", "Cifra leída de las salidas guardadas del notebook original."),
    "recalculado": ("Recalculado sobre SECOM",
                    "Calculado por esta demo con el mismo código y semilla del notebook."),
    "simulacion": ("Simulación sobre SECOM",
                   "Escenario interactivo sobre los datos históricos; no es una medición en planta."),
}

CSS = f"""
<style>
@import url('https://fonts.googleapis.com/css2?family=Manrope:wght@300;400;500;600;700&display=swap');

:root {{
  --ink: {INK}; --navy: {NAVY}; --steel: {STEEL_BG}; --panel: {PANEL};
  --rule: {RULE}; --muted: {MUTED}; --orange: {ORANGE}; --green: {GREEN};
  --r-hero: 22px; --r-card: 16px; --r-chip: 999px;
  --shadow: 0 1px 2px rgba(14,34,56,.04), 0 6px 22px rgba(14,34,56,.05);
}}
html, body, [class*="css"], .stMarkdown, button, input, select, textarea {{ font-family: {FONT_STACK}; }}
.stApp {{ background: var(--steel); }}
.block-container {{ padding-top: 4.2rem; padding-bottom: 4rem; max-width: 1360px; }}
h1, h2, h3 {{ font-family: {FONT_STACK}; color: var(--ink); }}
h1 {{ font-weight: 300; font-size: 2.3rem; letter-spacing: -.02em; line-height: 1.1; }}
h2 {{ font-weight: 600; font-size: 1.15rem; letter-spacing: -.005em; margin: 0; }}
h3 {{ font-weight: 600; font-size: 1rem; }}
p, li {{ color: #2A3646; line-height: 1.55; }}

/* Barra superior: navegación por pestañas */
header[data-testid="stHeader"] {{ background: rgba(241,243,246,.92); backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--rule); }}
[data-testid="stTopNavLink"] {{ border-radius: var(--r-chip) !important; }}
[data-testid="stTopNavLink"][aria-current="page"], [data-testid="stTopNavLink"][aria-selected="true"] {{
  background: var(--panel) !important; box-shadow: var(--shadow); }}

/* Ruta y cabecera de página */
.sd-crumb {{ font-size: .82rem; color: var(--muted); margin-bottom: .25rem; }}
.sd-station {{ font-size: .84rem; color: var(--muted); display: flex; align-items: center; gap: .7rem; flex-wrap: wrap; }}
.sd-station b {{ color: var(--ink); font-weight: 600; }}
.sd-station-dots {{ display: inline-flex; gap: 4px; }}
.sd-station-dots i {{ width: 18px; height: 5px; border-radius: 3px; background: var(--rule); display: inline-block; }}
.sd-station-dots i.on {{ background: var(--ink); }}
.st-key-sd_estacion {{ margin-bottom: .4rem; }}
.st-key-sd_estacion [data-testid="stPageLink"] a {{ padding: .2rem .7rem; border-radius: 999px;
  border: 1px solid var(--rule); background: var(--panel); }}
.sd-crumb b {{ color: var(--ink); font-weight: 500; }}
.sd-head {{ display:flex; justify-content:space-between; align-items:flex-end; gap:1rem; flex-wrap: wrap;
  margin-bottom: 1.1rem; }}
.sd-head h1 {{ margin: 0; padding: 0; }}
.sd-head p {{ margin: .4rem 0 0; color: var(--muted); max-width: 72ch; }}

/* Banner con imagen (páginas de análisis) */
.sd-banner {{ position: relative; border-radius: var(--r-hero); overflow: hidden; min-height: 210px;
  background: {NAVY_DEEP} var(--img) center/cover no-repeat; margin-bottom: 1.2rem; box-shadow: var(--shadow); }}
.sd-banner::before {{ content:""; position:absolute; inset:0;
  background: linear-gradient(90deg, rgba(14,34,56,.94) 0%, rgba(14,34,56,.78) 38%, rgba(14,34,56,.05) 75%); }}
.sd-banner > div {{ position: relative; padding: 1.9rem 2.1rem; max-width: 620px; }}
.sd-banner .sd-crumb, .sd-banner .sd-crumb b {{ color: #A9B8CB; }}
.sd-banner h1 {{ color: #FFFFFF; margin: .1rem 0 .45rem; padding: 0; }}
.sd-banner p {{ color: #CBD5E1; margin: 0; }}
.sd-banner .sd-stamps {{ margin-top: 1rem; }}

/* Sellos de procedencia */
.sd-stamp {{ display:inline-flex; align-items:center; gap:.4rem; font-size:.74rem; font-weight:600;
  padding: .22rem .65rem; border-radius: var(--r-chip); white-space: nowrap; vertical-align: middle; }}
.sd-stamp::before {{ content:""; width:6px; height:6px; border-radius:50%; background: currentColor; }}
.sd-stamp.historico {{ border: 1px solid #C9D2DD; color: var(--ink); background: var(--panel); }}
.sd-stamp.recalculado {{ background: #E8EEF6; color: var(--navy); }}
.sd-stamp.simulacion {{ background: {ORANGE_TINT}; color: {ORANGE}; border: 1px dashed {ORANGE}; }}
.sd-stamps {{ display:flex; gap:.4rem; flex-wrap:wrap; }}

/* Tarjetas (contenedores con borde de Streamlit) */
div[data-testid="stVerticalBlockBorderWrapper"]:has(> div > div > div[data-testid="stVerticalBlock"]) ,
div[data-testid="stVerticalBlockBorderWrapper"] {{ border-radius: var(--r-card); }}
div[data-testid="stVerticalBlock"]:has(> div > .sd-card-flag) {{ }}
.st-key-card, [class*="st-key-card"] {{ background: var(--panel); border: 1px solid var(--rule) !important;
  border-radius: var(--r-card) !important; box-shadow: var(--shadow); padding: 1.05rem 1.2rem 1rem !important; }}
[data-testid="stMarkdownContainer"] .sd-card-head h2 {{ font-size: 1.06rem !important; font-weight: 600 !important;
  padding: 0 !important; margin: 0 !important; letter-spacing: -.005em; line-height: 1.3; }}
[data-testid="stMarkdownContainer"] .sd-head h1, [data-testid="stMarkdownContainer"] .sd-banner h1 {{
  font-size: 2.35rem !important; font-weight: 300 !important; letter-spacing: -.025em; line-height: 1.1; padding: 0 !important; }}
.sd-card-head {{ display:flex; justify-content:space-between; align-items:center; gap:.6rem; flex-wrap: wrap;
  margin-bottom: .35rem; }}
.sd-card-sub {{ font-size: .84rem; color: var(--muted); margin: -.1rem 0 .4rem; }}

/* Panel del sensor (hero del dashboard) */
.sd-hero {{ position: relative; border-radius: var(--r-hero); overflow: hidden; height: 486px;
  background: {NAVY_DEEP} url('app/static/sensor.jpg') 64% 50%/auto 108% no-repeat; box-shadow: var(--shadow); }}
.sd-hero::after {{ content:""; position:absolute; inset:0; pointer-events:none;
  background: radial-gradient(ellipse at 62% 50%, rgba(22,38,58,0) 40%, rgba(22,38,58,.55) 100%); }}
.sd-hero .title {{ position:absolute; left: 1.6rem; top: 1.4rem; z-index: 2; max-width: 225px; }}
.sd-hero .title .k {{ color:#A9B8CB; font-size:.82rem; }}
.sd-hero .title .t {{ color:#FFFFFF; font-size:1.3rem; font-weight:300; line-height:1.2; margin-top:.2rem; }}
.sd-hero .title .d {{ color:#A9B8CB; font-size:.84rem; margin-top:.5rem; line-height:1.45; }}
.sd-hero svg.leaders {{ position:absolute; inset:0; width:100%; height:100%; z-index:1; pointer-events:none; }}
.sd-callout {{ position:absolute; z-index: 2; background: rgba(255,255,255,.96); border-radius: 14px;
  padding: .7rem .9rem .65rem; min-width: 168px; box-shadow: 0 10px 30px rgba(0,0,0,.28); }}
.sd-callout .l {{ font-size: .76rem; color: var(--muted); line-height: 1.25; }}
.sd-callout .v {{ font-size: 1.75rem; font-weight: 500; color: var(--ink); line-height: 1.1; margin-top: .2rem;
  font-variant-numeric: tabular-nums; letter-spacing: -.01em; }}
.sd-callout .v small {{ font-size: .85rem; color: var(--muted); font-weight: 500; margin-left: .2rem; }}
.sd-callout .v.alert {{ color: {ORANGE}; }}
.sd-callout .v.txt {{ font-size: 1.15rem; font-weight: 600; }}
.sd-callout .s {{ font-size: .74rem; color: var(--muted); margin-top: .15rem; }}


/* KPI */
.sd-kpi .l {{ font-size: .84rem; color: var(--muted); }}
.sd-kpi .v {{ font-size: 2.1rem; font-weight: 500; color: var(--ink); line-height: 1.05; margin: .35rem 0 .2rem;
  font-variant-numeric: tabular-nums; letter-spacing: -.015em; }}
.sd-kpi .v small {{ font-size: .95rem; color: var(--muted); font-weight: 500; margin-left: .15rem; }}
.sd-kpi .s {{ font-size: .78rem; color: var(--muted); }}
.sd-kpi .s b.up {{ color: {GREEN}; }} .sd-kpi .s b.al {{ color: {ORANGE}; }}
.sd-bar {{ height: 7px; background: #EDF0F4; border-radius: 99px; margin: .6rem 0 .35rem; position: relative; overflow: hidden; }}
.sd-bar > i {{ position:absolute; left:0; top:0; bottom:0; border-radius: 99px; }}
.sd-bar > b {{ position:absolute; top:-3px; bottom:-3px; width:2px; background: var(--ink); }}
.sd-readout {{ display:grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: .8rem; margin: .2rem 0 1rem; }}
.sd-readout > div {{ background: var(--panel); border: 1px solid var(--rule); border-radius: var(--r-card);
  box-shadow: var(--shadow); padding: .95rem 1.05rem .9rem; }}
.sd-readout .v {{ font-size: 1.9rem; font-weight: 500; line-height: 1.05; color: var(--ink);
  font-variant-numeric: tabular-nums; letter-spacing: -.015em; }}
.sd-readout .v small {{ font-size: .95rem; font-weight: 500; color: var(--muted); margin-left: .15rem; }}
.sd-readout .l {{ font-size: .82rem; color: var(--muted); margin-top: .4rem; line-height: 1.3; }}
.sd-readout .v.alert {{ color: {ORANGE}; }} .sd-readout .v.ok {{ color: {GREEN}; }}

/* Medidor */
.sd-gauge {{ text-align:center; }}
.sd-gauge svg {{ width: 100%; max-width: 300px; height: auto; }}

/* Alertas */
.sd-alert {{ display:flex; justify-content:space-between; gap:.6rem; padding: .62rem .8rem; border-radius: 12px;
  margin-bottom: .45rem; font-size: .86rem; }}
.sd-alert .a {{ font-weight: 600; color: var(--ink); }}
.sd-alert .b {{ color: var(--muted); font-size: .78rem; margin-top: .1rem; }}
.sd-alert .c {{ color: var(--muted); font-size: .78rem; white-space: nowrap; text-align: right; }}
.sd-alert.crit {{ background: {ORANGE_TINT}; border-left: 3px solid {ORANGE}; }}
.sd-alert.alto {{ background: #FFF8EF; border-left: 3px solid {ORANGE_MID}; }}
.sd-alert.ok {{ background: {GREEN_PALE}; border-left: 3px solid {GREEN}; }}

/* Matriz de unidades */
.sd-matrix svg {{ display:block; width:100%; height:auto; }}
.sd-legend {{ display:flex; gap: 1rem; flex-wrap: wrap; font-size: .78rem; color: var(--muted); margin-top: .5rem; }}
.sd-legend i {{ display:inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: .35rem; vertical-align: 0; }}
.sd-legend i.ring {{ background: transparent; border: 2px solid {INK}; width: 10px; height: 10px; }}

/* Bloques varios */
.sd-panel {{ background: var(--panel); border: 1px solid var(--rule); border-radius: var(--r-card);
  box-shadow: var(--shadow); padding: 1.05rem 1.2rem; margin-bottom: 1rem; }}
.sd-note {{ font-size: .85rem; color: var(--muted); background: #E8ECF1; border-radius: 12px;
  padding: .7rem .95rem; margin: .4rem 0 1rem; }}
.sd-caption {{ font-size: .83rem; color: var(--muted); margin: .2rem 0 0; }}
.sd-level {{ display:inline-block; padding: .14rem .6rem; font-weight: 600; font-size: .78rem; border-radius: var(--r-chip); }}
.sd-report {{ background: var(--panel); border: 1px solid var(--rule); border-radius: var(--r-card);
  border-left: 5px solid {ORANGE}; padding: 1rem 1.2rem; box-shadow: var(--shadow); }}
.sd-report.normal {{ border-left-color: {GREEN}; }}
[data-testid="stMarkdownContainer"] .sd-report h3 {{ font-size: 1.1rem !important; font-weight: 600 !important; padding: 0 0 .3rem !important; }}
.sd-report table {{ width: 100%; border-collapse: collapse; margin-top: .5rem; font-variant-numeric: tabular-nums; }}
.sd-report td, .sd-report th {{ text-align: left; padding: .4rem .4rem; border-bottom: 1px solid var(--rule); font-size: .88rem; }}
.sd-report th {{ color: var(--muted); font-weight: 500; }}
.sd-footer {{ margin-top: 2.5rem; padding-top: .8rem; border-top: 1px solid var(--rule); font-size: .78rem; color: var(--muted); }}

[data-testid="stHorizontalBlock"] {{ margin-bottom: .35rem; }}
div[data-testid="stDataFrame"] {{ border-radius: 12px; overflow: hidden; }}
*:focus-visible {{ outline: 2px solid {ORANGE} !important; outline-offset: 2px; }}

@media (max-width: 900px) {{
  .sd-hero {{ height: auto; padding: 1.4rem 1.2rem 1.2rem; background-size: cover; background-position: center; }}
  .sd-hero .title {{ position: static; max-width: none; margin-bottom: 1rem; }}
  .sd-hero svg.leaders, .sd-hero .sd-pin {{ display:none; }}
  .sd-hero::after {{ background: rgba(22,38,58,.72); }}
  .sd-hero .title, .sd-hero .sd-callout {{ position: relative !important; z-index: 3; top: auto !important; left: auto !important; right: auto !important; }}
  .sd-callout {{ position: static; display:inline-block; margin: 0 .4rem .5rem 0; min-width: 140px; }}
  .sd-banner > div {{ padding: 1.4rem 1.2rem; }}
  h1 {{ font-size: 1.8rem; }}
}}
@media (prefers-reduced-motion: reduce) {{ * {{ transition: none !important; animation: none !important; }} }}
</style>
"""


def _plantilla() -> go.layout.Template:
    t = go.layout.Template()
    t.layout = go.Layout(
        font=dict(family=FONT_STACK, size=12.5, color=INK),
        paper_bgcolor="rgba(0,0,0,0)", plot_bgcolor="rgba(0,0,0,0)",
        colorway=[NAVY, ORANGE, GREEN, NAVY_SOFT, ORANGE_MID, BASELINE],
        margin=dict(l=56, r=20, t=30, b=48),
        xaxis=dict(showgrid=False, linecolor="#C9D2DD", linewidth=1, ticks="outside",
                   tickcolor=RULE, zeroline=False, title=dict(font=dict(color=MUTED, size=12))),
        yaxis=dict(gridcolor="#EDF0F4", linecolor="rgba(0,0,0,0)", zeroline=False,
                   title=dict(font=dict(color=MUTED, size=12))),
        legend=dict(orientation="h", yanchor="bottom", y=1.02, xanchor="left", x=0,
                    bgcolor="rgba(0,0,0,0)", font=dict(size=12, color=MUTED)),
        hoverlabel=dict(bgcolor=INK, font=dict(color="#FFFFFF", family=FONT_STACK, size=12),
                        bordercolor=INK),
        title=dict(font=dict(size=15, color=INK), x=0, xanchor="left"),
    )
    return t


pio.templates["sidpa"] = _plantilla()
pio.templates.default = "sidpa"
