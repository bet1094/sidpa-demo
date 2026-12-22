# SIDPA: anomaly detection and prioritisation in manufacturing sensors

*Where data and metrics mislead: here, 590 sensors that are not all usable, and a detector that is only modestly better than chance.*

![SIDPA demo: overview page](screenshots/01_vision_general.png)

**Question.** In semiconductor manufacturing (public SECOM dataset: 1,567 units, 590 sensors,
6.6 % defective), can sensor data tell inspectors which units to check first?

**Result.** Isolation Forest, 5×3 cross-validation. Inspecting the top 20 % of units finds
32 % of the defective ones (a random choice finds about 20 %). PR-AUC 0.139 against a baseline
of 0.066; ROC-AUC 0.578. A modest result, and the README says so.

**Data quality.** Before modelling, 590 sensors are cut to 265 (missing values, constant
sensors, redundancy). The demo re-checks 63 figures against the original notebook: all match.

**How.** Python, scikit-learn, SHAP, Streamlit. Live web: [bet1094.github.io/sidpa-demo](https://bet1094.github.io/sidpa-demo/).

*Master's thesis (VIU). Full version in Spanish below.*

---

# Versión en español

*Dónde engañan los datos y las métricas: aquí, 590 sensores que no son todos útiles y un detector que solo mejora un poco al azar.*

**SIDPA** (Sistema Inteligente de Detección y Priorización de Anomalías) es mi Trabajo Fin de Máster
(Máster en Data Analytics, Universidad Internacional de Valencia). Este repositorio lo reproduce
como aplicación Streamlit y como web estática.

## Pregunta de negocio

En una línea de fabricación de semiconductores no se puede inspeccionar cada unidad a fondo.
Con los datos de los sensores, ¿se puede ordenar la producción para que el equipo de calidad
revise primero las unidades con más probabilidad de ser defectuosas?

## Resultado

- **Inspeccionando el 20 % de las unidades con puntuación más alta se encuentra el 32 % de las defectuosas.**
  Elegir al azar encuentra, de media, el 20 %.
- **PR-AUC 0,139 frente a una línea base de 0,066** (la prevalencia de defectos, 6,64 %): unas dos veces
  mejor que el azar. ROC-AUC 0,578.
- Es un resultado **modesto**. Los cuatro detectores probados quedan cerca unos de otros:

| Detector | PR-AUC (media ± desv.) | ROC-AUC (media ± desv.) |
|---|---:|---:|
| **Isolation Forest** (elegido por PR-AUC) | **0,139 ± 0,061** | 0,578 ± 0,065 |
| Mahalanobis | 0,111 ± 0,038 | 0,584 ± 0,059 |
| Autoencoder | 0,110 ± 0,042 | 0,584 ± 0,058 |
| Error de reconstrucción PCA | 0,104 ± 0,039 | 0,554 ± 0,062 |

- **Priorización:** el nivel Crítico tiene 32 unidades y 7 son defectuosas (21,9 %, frente al 6,6 % general).
- **¿La ventaja de Isolation Forest es real?** Comparando pliegue a pliegue (los mismos 15 para todos los
  detectores, [`scripts/compare_detectors.py`](scripts/compare_detectors.py)):

| Métrica | Frente a | Pliegues que gana IF | Diferencia mediana | Wilcoxon p |
|---|---|---:|---:|---:|
| PR-AUC | Mahalanobis | 11 de 15 | +0,025 | 0,012 |
| PR-AUC | Error PCA | 11 de 15 | +0,029 | 0,005 |
| ROC-AUC | Mahalanobis | 6 de 15 | −0,023 | 0,60 |
| ROC-AUC | Error PCA | 8 de 15 | +0,010 | 0,39 |

  En PR-AUC, la métrica con la que se eligió, la ventaja es consistente. En ROC-AUC no hay diferencia.
  Los pliegues de una validación repetida comparten datos, así que estos valores p son optimistas.
  El autoencoder no entra porque no tiene resultados por pliegue.

## Cómo lo hice

1. **Datos.** SECOM (UCI Machine Learning Repository): 1.567 unidades, 590 sensores, 104 defectuosas,
   producción de julio a octubre de 2008.
2. **Depuración de sensores** (ver la sección siguiente).
3. **Detección.** Cuatro detectores no supervisados, comparados con validación cruzada estratificada 5×3
   y puntuación *out-of-fold*. Semilla 42, la misma que el notebook.
4. **Explicabilidad.** SHAP global y por unidad (por ejemplo, la unidad 634, nivel Crítico).
5. **Priorización.** Cuatro niveles (Crítico, Alto, Vigilancia, Normal), curva de ganancia y simulador
   de inspección.
6. **Demo.** Aplicación Streamlit y web estática con las mismas cifras.

## Calidad del dato: qué se comprobó

**Antes de modelar, los sensores se depuran en tres pasos:**

| Paso | Sensores que quedan | Qué se elimina |
|---|---:|---|
| Inicial | 590 | |
| Sin huecos graves | 562 | 28 sensores con más del 50 % de valores ausentes |
| Con variabilidad | 436 | 126 sensores sin variación (desviación típica < 0,001) |
| Sin redundancia | 265 | 171 sensores con correlación absoluta > 0,95 con otro |

**La demo se comprueba contra el TFM, no se fía de él:**

- **63 indicadores** se recalculan y se comparan automáticamente con las salidas del notebook original.
  Coinciden los 63. Dos de ellos (el autoencoder, que necesita TensorFlow) se muestran con el valor
  histórico, y así se indica.
- **47 pruebas automáticas** (`pytest`) pasan: datos, depuración, detección, SHAP, priorización y la web.
- Cada bloque de la aplicación lleva un **sello de procedencia**:
  *Recalculado sobre SECOM*, *Histórico TFM* o *Simulación sobre SECOM*.

## Limitaciones

- **El detector mejora poco al azar.** ROC-AUC 0,578, y en 3 de los 15 pliegues de validación queda por debajo de 0,5.
- **Datos de 2008, una sola fábrica y sensores anónimos.** No se sabe qué mide cada sensor.
- **Demo académica.** No está conectada a ninguna planta, no recibe datos en tiempo real y no predice
  sobre producción nueva.
- **Los costes del simulador son supuestos ilustrativos**, no medidos en planta.
- SHAP explica la puntuación del modelo, no la causa física del defecto.

## Cómo reproducirlo

### Aplicación Streamlit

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

### Artefactos del modelo

```bash
# 1) Cifras de referencia leídas del notebook original del TFM (solo lectura).
#    Regenera models/referencia_notebook.json, que guarda el SHA-256 del notebook.
python scripts/extract_notebook_reference.py notebooks/SIDPA.ipynb

# 2) Auditoría, validación cruzada 5x3, puntuación out-of-fold, modelo final y SHAP
python scripts/build_artifacts.py
# opcional: recalcular también el autoencoder (requiere: pip install tensorflow)
python scripts/build_artifacts.py --autoencoder
```

Si `data/` está vacía, el script descarga SECOM de UCI igual que el notebook.

Comprobado el 2026-12-19: `extract_notebook_reference.py` sobre `notebooks/SIDPA.ipynb` regenera
`models/referencia_notebook.json` sin ninguna diferencia en las cifras.

### Pruebas

```bash
pytest -q
```

* `tests/test_engine.py`: datos, auditoría, pipeline, priorización y SHAP frente a las cifras del notebook.
* `tests/test_fidelity.py`: cifras clave del TFM (1.567 unidades, 590 → 265 sensores, 104 anomalías,
  6,64 %, Isolation Forest, PR-AUC 0,139, ROC-AUC 0,578, 32 % al 20 %, unidad 634) y tabla de fidelidad completa.
* `tests/test_export_web.py`: los JSON que exporta `scripts/export_web.py` para la web: archivos completos, cifras del TFM, procedencia de cada bloque y sin rutas locales.
* `tests/test_app.py`: cada página se ejecuta sin excepciones y los controles (sliders, filtros,
  consulta individual) cambian los resultados.

### Web estática

[bet1094.github.io/sidpa-demo](https://bet1094.github.io/sidpa-demo/): versión estática de la demo, sin servidor: portada con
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

## Archivos

```
notebooks/SIDPA.ipynb      notebook original del TFM (Google Colab), fuente de todas las cifras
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
scripts/                   generación de artefactos, capturas y comparación de detectores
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

### Páginas de la aplicación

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

### Capturas

| | |
|---|---|
| ![Visión general](screenshots/01_vision_general.png) | ![Calidad de datos](screenshots/02_calidad_datos.png) |
| ![Detección](screenshots/03_deteccion.png) | ![Explicabilidad](screenshots/04_explicabilidad.png) |
| ![Priorización](screenshots/05_priorizacion.png) | ![Simulador](screenshots/06_simulador.png) |
| ![Método](screenshots/07_metodo.png) | |

Para regenerarlas con la app en marcha: `bash scripts/capturas.sh`.

## Datos y licencia

SECOM: McCann, M. y Johnston, A. (2008). *SECOM* [Dataset]. UCI Machine Learning Repository.
<https://doi.org/10.24432/C54305>. Licencia CC BY 4.0.

## Autora

Betzabeth Querales · Data Quality / Validación de datos · Máster en Data Analytics (VIU) · [LinkedIn](https://www.linkedin.com/in/betzabeth-querales)
