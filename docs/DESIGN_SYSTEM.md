# Sistema visual SIDPA

Herramienta de análisis para el equipo de calidad de una fábrica de semiconductores. Su trabajo
principal es decir **qué inspeccionar primero y por qué**. La referencia es un panel de supervisión
de producción: navegación superior, un objeto 3D central con lecturas flotantes, tarjetas claras con
indicadores y una lista de alertas. El objeto central es un **sensor de proceso en explosión 3D**,
porque el TFM trata de sensores, no de robots.

## Color (`src/theme.py`)

| Token | Hex | Uso |
|---|---|---|
| `INK` | `#0E2238` | Texto principal, serie destacada, anomalías reales |
| `NAVY` | `#1F4068` | Serie principal de datos |
| `NAVY_DEEP` | `#16263A` | Fondos de banner bajo las imágenes |
| `NAVY_SOFT` | `#8DA2BE` | Series secundarias (otros detectores, normales) |
| `STEEL_BG` | `#F1F3F6` | Fondo de la aplicación |
| `PANEL` | `#FFFFFF` | Tarjetas |
| `RULE` | `#E1E6EC` | Bordes y rejillas |
| `MUTED` | `#5F6B7A` | Texto secundario |
| `BASELINE` | `#A3ADB9` | Referencias al azar |
| `ORANGE` | `#E8590C` | Alerta: nivel Crítico, medidor |
| `ORANGE_MID` | `#F59F4A` | Nivel Alto |
| `ORANGE_PALE` | `#FBD5A8` | Nivel Vigilancia |
| `GREEN` | `#2B8A5E` | Estado normal |

El naranja se reserva para prioridad y alerta; nunca decora.

## Tipografía

Manrope en toda la interfaz (configurada en `.streamlit/config.toml`). Cifras grandes en peso 500
con números tabulares; títulos de tarjeta en 1.05 rem, peso 600; sin etiquetas en mayúsculas.

## Composición

* **Navegación superior** (`st.navigation(position="top")`) con el logotipo SIDPA.
* **Visión general**: héroe con la imagen del sensor (`static/sensor.jpg`) y cinco lecturas
  enlazadas con líneas guía (sensores, sensores fiables, unidades, anomalías, motor); a la derecha,
  medidor de marcas con el 32 % capturado al 20 % inspeccionado.
* **Matriz de unidades**: las 1.567 unidades como puntos ordenados por prioridad, con anillo en las
  anomalías reales. Sustituye al panel de "actividad de producción" de la referencia.
* **Banners de sección** con las imágenes de anomalías y de planta y una veladura azul marino para
  que el texto sea legible.
* **Tarjetas** (`ui.tarjeta()`), blancas, radio 14 px, sin sombra pesada.
* **Sellos de procedencia** en cada bloque: Recalculado sobre SECOM, Histórico TFM, Simulación.

## Gráficos

Plantilla Plotly `sidpa` con fondo transparente y `theme=None` para que Streamlit no la sustituya.
La línea al azar siempre aparece en gris `BASELINE` para que la ganancia del modelo se lea por
contraste.

## Calidad mínima

Responsive hasta 375 px (las lecturas del héroe pasan a fluir en columna), foco visible de teclado,
`prefers-reduced-motion` respetado y contraste AA en texto sobre imagen.
