"""Is Isolation Forest really better than the other detectors, or is it noise?

Paired comparison on the same 15 cross-validation folds (5x3, seed 42), read from
models/evaluacion_detectores.csv. The autoencoder is not included: it has no per-fold results.

Usage (from the repository root):
    python scripts/compare_detectors.py

Note: folds from repeated cross-validation share data, so they are not independent.
The Wilcoxon p-values are therefore optimistic; read them as a guide, not as proof.
"""
from pathlib import Path

import pandas as pd
from scipy.stats import wilcoxon

ROOT = Path(__file__).resolve().parent.parent
d = pd.read_csv(ROOT / "models" / "evaluacion_detectores.csv").pivot(index="pliegue", columns="modelo")

for metric in ["pr_auc", "roc_auc"]:
    for other in ["Mahalanobis", "Error PCA"]:
        a, b = d[(metric, "Isolation Forest")], d[(metric, other)]
        diff = a - b
        p = wilcoxon(a, b).pvalue
        print(f"{metric:<7} Isolation Forest vs {other:<11}: wins {(diff > 0).sum():>2}/{len(diff)} folds, "
              f"median difference {diff.median():+.3f}, Wilcoxon p = {p:.3f}")
