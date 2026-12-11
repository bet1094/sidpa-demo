# Fase 1: auditoría del notebook SIDPA.ipynb

Notebook analizado: `Desktop/TFM/SIDPA.ipynb` (45 celdas, 891 KB, Julio 2026). Abierto **solo en
lectura**; no se ha modificado. SHA-256 registrado en `models/referencia_notebook.json`.

## 1. Archivos de la carpeta del TFM

| Archivo | Uso en la demo |
|---|---|
| `SIDPA.ipynb` | Fuente única del código y de las cifras de referencia |
| `TFM_SIDPA_FINAL*.docx`, `Defensa_TFM_SIDPA.pdf/pptx`, guiones y chuletas | Documentación; no contienen datos ni modelos |
| `DIAGRAMA_SIDPA_corregido.png`, `_MOCKUP_*.png`, `_PREVIEW_*.png` | Imágenes del documento; no se usan |
| `TESIS DE MI PROFESOR.pdf` | Ajeno al sistema; no se usa |

No hay en la carpeta ningún modelo guardado (`.joblib`, `.pkl`), ni CSV de resultados, ni las
figuras exportadas: el notebook los escribía en Google Drive (`/content/drive/MyDrive/TFM_SIDPA`).

## 2. Datos

* **SECOM** (UCI): `secom.data` (1.567 × 590) y `secom_labels.data` (etiqueta −1/1 y marca temporal).
* El notebook los descarga de `archive.ics.uci.edu`. Existía una copia local en `Downloads/secom.zip`
  (idéntica en las dos versiones descargadas), que es la que se incluye en `data/`.
* Convención: 1 = anomalía (Fail), 0 = normal (Pass). Periodo 19/07/2008 a 17/10/2008.

## 3. Transformaciones, modelos y parámetros

| Capítulo | Contenido | Parámetros |
|---|---|---|
| 1 | Entorno, semilla, carga | `RANDOM_STATE = 42` |
| 2 | Retrato del conjunto | 1.567 unidades, 590 sensores, 104 anomalías (6,64 %), 4,54 % ausente |
| 3 | Auditoría de calidad | Umbral ausencias 50 %; σ = 0 y σ < 1e-3; \|r\| > 0,95 |
| 4 | `ajustar_pipeline` / `aplicar_pipeline` | Ajuste solo con normales; mediana; `VarianceThreshold(0)`; `StandardScaler`. 590 → 562 → 436 → 265 |
| 5 | PCA, DBSCAN, Fuzzy C-Means | Exploratorio (requiere `scikit-fuzzy`). **No incluido en la demo**: no forma parte del sistema de decisión |
| 6 | 4 detectores | Isolation Forest (300 árboles), Mahalanobis (Ledoit-Wolf), error PCA (95 % varianza), autoencoder Keras 64-32-16-32-64, 30 épocas |
| 7 | Evaluación | `RepeatedStratifiedKFold(5, 3)`, ROC-AUC y PR-AUC; puntuación out-of-fold |
| 8 | SHAP | `TreeExplainer` sobre IF final; muestra 104 anomalías + 400 normales (semilla 42); signo invertido |
| 9 | Priorización y coste | Percentil ≥ 0,98 / 0,90 / 0,75; coste inspección 1, escape 20; ratios 2 a 50 |
| 10 | Síntesis y conclusiones | PR-AUC 0,139; ROC-AUC 0,578; 32 % al 20 % |

## 4. Objetos disponibles y objetos a reconstruir

| Objeto | Estado | Decisión |
|---|---|---|
| Datos SECOM | Disponibles (`Downloads/secom.zip`) | Copiados a `data/` |
| Cifras impresas en el notebook | Disponibles en las salidas guardadas | Extraídas a `models/referencia_notebook.json` |
| `evaluacion_detectores.csv` | **No disponible** (caché en Google Drive) | Reconstruido: IF, Mahalanobis y PCA recalculados pliegue a pliegue |
| Autoencoder (evaluación) | No reproducible bit a bit y requiere TensorFlow | Se muestra la fila histórica del notebook, marcada como tal. Recalculable con `--autoencoder` |
| Pipeline, IF final, puntuación out-of-fold, SHAP | No guardados | Reconstruidos con el mismo código y semilla |
| Figuras PNG | No disponibles en local | Rehechas como gráficos interactivos con los mismos datos |

## 5. Dependencias

Notebook original: Python 3.12.13, NumPy 2.0.2, pandas 2.2.2, scikit-learn 1.6.1 (Google Colab), más
`shap`, `tensorflow` y `scikit-fuzzy` instalados con `!pip`. La demo necesita: `streamlit`, `pandas`,
`numpy`, `scikit-learn`, `shap`, `plotly`, `joblib` (y `pytest` para las pruebas). TensorFlow y
scikit-fuzzy no son necesarios.

## 6. ¿Se puede ejecutar el notebook de principio a fin?

No tal cual fuera de Colab: depende de `google.colab.drive` (tiene alternativa local), de descargar
SECOM de UCI, de `!pip install` y, sobre todo, de la caché `resultados/evaluacion_detectores.csv`
que no está en el equipo. Sin esa caché recalcularía la evaluación completa, incluido el autoencoder
con TensorFlow. Por eso la demo reconstruye toda la cadena con `scripts/build_artifacts.py` y
contrasta automáticamente cada resultado con lo impreso en el notebook (`src/fidelity.py`).

## 7. Dependencias de archivos externos

* `https://archive.ics.uci.edu/ml/machine-learning-databases/secom/` (solo si falta `data/`).
* Google Fonts (tipografía Barlow) en la interfaz; si no hay conexión se usa la fuente del sistema.
* Ninguna otra: la app no hace llamadas de red para calcular.
