# SIDPA: demo interactiva

🏭 🔬 🤖 **Sistema Inteligente de Detección y Priorización de Anomalías en procesos industriales.**
Aplicación Streamlit que reproduce y permite explorar el sistema desarrollado en el Trabajo Fin de
Máster (Máster en Data Analytics, Universidad Internacional de Valencia) a partir del notebook
`SIDPA.ipynb`.

> Demo académica. Todos los resultados proceden del conjunto público **SECOM** (UCI Machine Learning
> Repository, 2008). La aplicación no está conectada a ninguna planta, no recibe datos en tiempo real
> y no genera predicciones sobre producción nueva.

## 🌐 Web de portafolio

**<https://bet1094.github.io/sidpa-demo/>** · versión estática de la demo, sin servidor: portada con
la imagen de la fábrica, animada y pulsable, y nueve secciones (las 8 etapas de SIDPA y Método) con las mismas cifras que la
aplicación Streamlit. Funciona en el móvil (imagen con números y lista de etapas).

| Carpeta | Qué hay |
|---|---|
| `web/` | La web: Vite + TypeScript, Three.js, GSAP y Observable Plot. Sin framework. |
| `web/public/data/` | Las cifras, en JSON, exportadas de `models/` por `scripts/export_web.py`. Ninguna se escribe a mano. |
| `web/public/media/` | Portada, fondos y vista previa, generados por `web/scripts/optimizar-imagenes.mjs`. |
| `.github/workflows/pages.yml` | Pruebas, compilación y despliegue en GitHub Pages al subir a `main`. |

```bash
# Regenerar los datos de la web tras cambiar los artefactos de models/
python scripts/export_web.py

# Regenerar las imágenes (lee docs/media_fuente/)
cd web && node scripts/optimizar-imagenes.mjs

# Desarrollo local: http://localhost:5173/sidpa-demo/
cd web && npm ci && npm run dev

# Pruebas y compilación
cd web && npx vitest run && npm run build
```

**Desplegar.** Cada `git push` a `main` que toque `web/` ejecuta el flujo de GitHub Actions. La
primera vez hay que activar Pages en el repositorio: *Settings → Pages → Source: GitHub Actions*.

## 📊 Aplicación Streamlit: qué contiene

| Página | Contenido |
|---|---|
| Inicio | Las 1.567 unidades de SECOM recorren una cinta 3D por las 8 etapas; cada una toma el color de su nivel de prioridad |
| Visión general | Unidades, sensores 590 → 265, prevalencia, PR-AUC y ROC-AUC, cola de inspección, curva de ganancia, distribución de prioridades |
| Calidad de datos | Valores ausentes, sensores constantes, redundancia, embudo de reducción, estado de cada sensor con filtros; pestaña Exploración (PCA, DBSCAN, Fuzzy C-Means) |
| Detección | Comparativa de los 4 detectores |
| Puntuación | Puntuaciones del detector elegido, ranking filtrable, consulta individual |
| Explicabilidad | SHAP global, SHAP local de cualquier unidad, caso de la unidad 634, informe de inspección |
| Priorización | Niveles Crítico, Alto, Vigilancia y Normal; anomalías por nivel; descarga de listas |
| Simulador | % de unidades a inspeccionar, anomalías recuperadas, comparación con 1.000 selecciones aleatorias, análisis de coste |
| Método y trazabilidad | Procedencia de cada cifra y contraste automático de 63 indicadores con el notebook |

Cada bloque lleva un sello de procedencia:

* **Recalculado sobre SECOM**: lo calcula la demo con el mismo código y la semilla 42 del notebook.
* **Histórico TFM**: valor leído de las salidas guardadas del notebook. Solo para el autoencoder (requiere TensorFlow).
* **Simulación sobre SECOM**: escenario interactivo sobre los datos históricos.

## 💻 Ejecución local

Requisitos: Python 3.13 (las versiones de `requirements.txt` están fijadas para que los modelos `.joblib` carguen igual en cualquier equipo).

```bash
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
streamlit run app.py
```

La aplicación se abre en <http://localhost:8501>. Los artefactos del modelo ya vienen en `models/`,
así que arranca en segundos sin entrenar nada.

## 🧠 Reproducir los artefactos

```bash
# 1) Cifras de referencia leídas del notebook original (solo lectura).
#    SIDPA.ipynb no está en este repositorio: su extracto ya está en
#    models/referencia_notebook.json (con el SHA-256 del notebook), y es lo que usan las pruebas.
python scripts/extract_notebook_reference.py "ruta/a/SIDPA.ipynb"

# 2) Auditoría, validación cruzada 5x3, puntuación out-of-fold, modelo final y SHAP
python scripts/build_artifacts.py
# opcional: recalcular también el autoencoder (requiere: pip install tensorflow)
python scripts/build_artifacts.py --autoencoder
```

Si `data/` está vacía, el script descarga SECOM de UCI igual que el notebook.

## ✅ Pruebas

```bash
pytest -q
```

* `tests/test_engine.py`: datos, auditoría, pipeline, priorización y SHAP frente a las cifras del notebook.
* `tests/test_fidelity.py`: cifras clave del TFM (1.567 unidades, 590 → 265 sensores, 104 anomalías,
  6,64 %, Isolation Forest, PR-AUC 0,139, ROC-AUC 0,578, 32 % al 20 %, unidad 634) y tabla de fidelidad completa.
* `tests/test_export_web.py`: los JSON que exporta `scripts/export_web.py` para la web: archivos completos, cifras del TFM, procedencia de cada bloque y sin rutas locales.
* `tests/test_app.py`: cada página se ejecuta sin excepciones y los controles (sliders, filtros,
  consulta individual) cambian los resultados.

## 🗂️ Estructura

```
app.py                     navegación y estilo
views/                     una página por módulo (solo presentación)
src/
  config.py                parámetros del notebook
  exploration.py           PCA, DBSCAN y Fuzzy C-Means (capítulo 5 del TFM)
  data_processing.py       carga de SECOM, auditoría y pipeline de depuración
  anomaly_detection.py     detectores, validación cruzada, puntuación out-of-fold
  explainability.py        SHAP global y local, informe de inspección
  prioritization.py        niveles, curva de ganancia, simulación aleatoria, costes
  fidelity.py              contraste con el notebook
  artifacts.py             carga de models/
  visualizations.py        figuras Plotly y matriz de unidades (SVG)
  theme.py                 tokens de color, CSS y plantilla Plotly
  ui.py                    componentes (tarjetas, cabeceras, medidor, sellos)
  vistas/                  pestaña Exploración
  cinta3d/                 cinta 3D de la página Inicio (Three.js)
scripts/                   generación de artefactos y capturas
static/                    imágenes de fondo servidas por Streamlit (sensor, anomalías, planta)
assets/                    logotipo e icono
.streamlit/config.toml     tema y servido de static/
models/                    artefactos generados (CSV, NPZ, joblib, JSON)
data/                      SECOM (UCI)
tests/                     pruebas
docs/                      auditoría del notebook, sistema de diseño y registro de imágenes
web/                       web estática de GitHub Pages (ver arriba)
screenshots/               capturas de la aplicación
```

## 🖼️ Capturas

| | |
|---|---|
| ![Visión general](screenshots/01_vision_general.png) | ![Calidad de datos](screenshots/02_calidad_datos.png) |
| ![Detección](screenshots/03_deteccion.png) | ![Explicabilidad](screenshots/04_explicabilidad.png) |
| ![Priorización](screenshots/05_priorizacion.png) | ![Simulador](screenshots/06_simulador.png) |
| ![Método](screenshots/07_metodo.png) | |

Para regenerarlas con la app en marcha: `bash scripts/capturas.sh`.

## 🏭 Datos y licencia

SECOM: McCann, M. y Johnston, A. (2008). *SECOM* [Dataset]. UCI Machine Learning Repository.
<https://doi.org/10.24432/C54305>. Licencia CC BY 4.0.
