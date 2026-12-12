"""Exploración estructural (Capítulo 5 del TFM): PCA, DBSCAN y Fuzzy C-Means.

* PCA 2D: réplica de la celda 5.1 (ajustada con unidades normales, aplicada a todas).
* PCA 3D: añadida en la demo (no figura en el TFM); mismas condiciones que la 2D.
* DBSCAN: réplica de la celda 5.2 (PCA de 10 componentes, eps = percentil 90 de la distancia
  al 10.º vecino, min_samples = 10). Se recalcula sobre SECOM.
* Fuzzy C-Means: no se recalcula (requiere scikit-fuzzy, ausente del entorno de la demo); se
  muestran las cifras impresas en el notebook, con el sello «Histórico TFM».
"""
from __future__ import annotations

import numpy as np
from sklearn.cluster import DBSCAN
from sklearn.decomposition import PCA
from sklearn.neighbors import NearestNeighbors

from . import config

K_DBSCAN = 10          # vecinos y min_samples (celda 5.2)
PERCENTIL_EPS = 90     # rodilla del gráfico de k-distancias (celda 5.2)
COMPONENTES_DBSCAN = 10


def proyeccion(X_ref_prep: np.ndarray, X_all_prep: np.ndarray, n: int):
    pca = PCA(n_components=n, random_state=config.RANDOM_STATE).fit(X_ref_prep)
    return pca.transform(X_all_prep), pca.explained_variance_ratio_


def dbscan(X_ref_prep: np.ndarray, X_all_prep: np.ndarray, y: np.ndarray) -> dict:
    Z, _ = proyeccion(X_ref_prep, X_all_prep, COMPONENTES_DBSCAN)
    d, _ = NearestNeighbors(n_neighbors=K_DBSCAN).fit(Z).kneighbors(Z)
    eps = float(np.percentile(np.sort(d[:, -1]), PERCENTIL_EPS))
    etiquetas = DBSCAN(eps=eps, min_samples=K_DBSCAN).fit(Z).labels_
    ruido = etiquetas == -1
    y = np.asarray(y).astype(bool)
    return {
        "eps": eps,
        "grupos": int(len(set(etiquetas)) - (1 if ruido.any() else 0)),
        "ruido": int(ruido.sum()),
        "tabla": {"grupo": {"anomala": int((~ruido & y).sum()), "normal": int((~ruido & ~y).sum())},
                  "ruido": {"anomala": int((ruido & y).sum()), "normal": int((ruido & ~y).sum())}},
        "recall_ruido": float((ruido & y).sum() / y.sum()),
        "precision_ruido": float((ruido & y).sum() / max(ruido.sum(), 1)),
        "etiquetas": etiquetas,
    }


def explorar(X_ref_prep: np.ndarray, X_all_prep: np.ndarray, y) -> tuple[dict, dict]:
    """Devuelve (resumen JSON-serializable, arrays para exploracion.npz)."""
    p2, v2 = proyeccion(X_ref_prep, X_all_prep, 2)
    p3, v3 = proyeccion(X_ref_prep, X_all_prep, 3)
    db = dbscan(X_ref_prep, X_all_prep, y)
    resumen = {
        "pca2_varianza": [float(v) for v in v2],
        "pca3_varianza": [float(v) for v in v3],
        "dbscan": {k: v for k, v in db.items() if k != "etiquetas"},
    }
    arrays = {"pca2": p2.astype(np.float32), "pca3": p3.astype(np.float32),
              "dbscan": db["etiquetas"].astype(np.int16)}
    return resumen, arrays
