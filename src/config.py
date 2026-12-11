"""Parámetros del sistema SIDPA.

Todos los valores proceden literalmente del notebook original del TFM (SIDPA.ipynb).
No se ha ajustado ninguno para la demo.
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
MODELS_DIR = ROOT / "models"
ASSETS_DIR = ROOT / "assets"

# Semilla única del notebook (celda 1)
RANDOM_STATE = 42

# Pipeline de depuración (celda 4.1, ajustar_pipeline)
UMBRAL_FALTANTES = 0.50   # >50 % de huecos: sensor no fiable
UMBRAL_STD = 1e-3         # desviación típica mínima
UMBRAL_CORR = 0.95        # correlación absoluta de redundancia

# Isolation Forest (celda 6.1, score_iforest)
IFOREST_N_ESTIMATORS = 300

# Validación cruzada (celda 7.1)
CV_SPLITS = 5
CV_REPEATS = 3

# Explicabilidad (celda 8.1): todas las anomalías + 400 normales de contraste
SHAP_N_NORMALES = 400

# Niveles de prioridad (celda 9.1, asignar_nivel): umbrales sobre el percentil del score
NIVELES = [
    # (código, nombre, percentil mínimo, acción operativa)
    ("1 - Crítico", "Crítico", 0.98, "Inspección inmediata prioritaria"),
    ("2 - Alto", "Alto", 0.90, "Envío a inspección"),
    ("3 - Vigilancia", "Vigilancia", 0.75, "Monitorización; inspección si hay capacidad"),
    ("4 - Normal", "Normal", 0.0, "Flujo estándar de producción"),
]

# Análisis de coste (celda 9.2): supuestos ilustrativos del propio TFM
COSTE_INSPECCION = 1
COSTE_ESCAPE = 20
RATIOS_SENSIBILIDAD = [2, 5, 10, 20, 50]

# Fuente de los datos
SECOM_URL = "https://archive.ics.uci.edu/ml/machine-learning-databases/secom/"
SECOM_CITA = ("McCann, M. y Johnston, A. (2008). SECOM [Dataset]. "
              "UCI Machine Learning Repository. https://doi.org/10.24432/C54305")
