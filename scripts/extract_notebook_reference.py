"""Extrae las cifras impresas en las salidas guardadas del notebook original.

El notebook se abre solo en lectura. El resultado (models/referencia_notebook.json) es la
"verdad histórica" del TFM contra la que se contrastan los valores recalculados.

Uso:
    python scripts/extract_notebook_reference.py "C:/ruta/a/SIDPA.ipynb"
"""
from __future__ import annotations

import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SALIDA = ROOT / "models" / "referencia_notebook.json"


def _num(s: str) -> float:
    return float(s.replace(",", ""))


def textos_por_celda(nb: dict) -> dict[int, str]:
    out = {}
    for i, c in enumerate(nb["cells"]):
        partes = []
        for o in c.get("outputs", []):
            if o.get("output_type") == "stream":
                partes.append("".join(o["text"]))
        if partes:
            out[i] = "".join(partes)
    return out


def buscar(patron: str, texto: str, conv=_num):
    m = re.search(patron, texto)
    if not m:
        raise ValueError(f"No encontrado en el notebook: {patron!r}")
    return conv(m.group(1))


def extraer(ruta_nb: Path) -> dict:
    raw = ruta_nb.read_bytes()
    nb = json.loads(raw.decode("utf-8"))
    T = "\n".join(textos_por_celda(nb).values())

    ref: dict = {
        "_fuente": str(ruta_nb.name),
        "_sha256_notebook": hashlib.sha256(raw).hexdigest(),
        "_nota": "Valores leídos de las salidas guardadas del notebook original (solo lectura).",
    }
    m = re.search(r"Python\s+:\s+(\S+).*?NumPy\s+:\s+(\S+).*?pandas\s+:\s+(\S+).*?"
                  r"scikit-learn\s+:\s+(\S+)", T, re.S)
    ref["entorno_original"] = dict(zip(["python", "numpy", "pandas", "scikit-learn"], m.groups()))

    ref["unidades"] = int(buscar(r"Unidades producidas\s+:\s+([\d,]+)", T))
    ref["sensores_iniciales"] = int(buscar(r"Sensores por unidad\s+:\s+(\d+)", T))
    ref["anomalias"] = int(buscar(r"Unidades anómalas \(Fail\)\s+:\s+(\d+)", T))
    ref["prevalencia_pct"] = buscar(r"Unidades anómalas \(Fail\)\s+:\s+\d+ \(([\d.]+)%\)", T)
    ref["ausencia_global_pct"] = buscar(r"Lecturas ausentes \(global\):\s+([\d.]+)%", T)
    ref["periodo"] = re.search(r"Rango temporal\s+:\s+(.+)", T).group(1).strip()

    ref["sensores_con_huecos"] = int(buscar(r"Sensores con alguna ausencia\s+:\s+(\d+)", T))
    ref["sensores_mas_50pct"] = int(buscar(r"Sensores con más del 50 %\s+:\s+(\d+)", T))
    ref["sensores_constantes"] = int(buscar(r"Constantes \(canal inactivo\)\s+:\s+(\d+)", T))
    ref["sensores_casi_constantes"] = int(buscar(r"Casi constantes \(ruido residual\):\s+(\d+)", T))
    ref["pares_redundantes"] = int(buscar(r"Parejas con correlación > 0,95\s+:\s+(\d+)", T))
    ref["sensores_redundantes_implicados"] = int(buscar(r"Sensores implicados\s+:\s+(\d+)", T))

    ref["embudo"] = {
        "iniciales": int(buscar(r"Sensores iniciales\s+:\s+(\d+)", T)),
        "fiables": int(buscar(r"Tras descartar no fiables\s+:\s+(\d+)", T)),
        "con_variabilidad": int(buscar(r"Tras descartar sin variabilidad\s+:\s+(\d+)", T)),
        "finales": int(buscar(r"Tras descartar redundantes\s+:\s+(\d+)", T)),
    }

    ref["pca_varianza_pct"] = {
        "cp1": buscar(r"Varianza explicada CP1:\s+([\d.]+)%", T),
        "cp2": buscar(r"Varianza explicada CP2:\s+([\d.]+)%", T),
    }
    ref["dbscan"] = {
        "eps": buscar(r"eps \(automático\)\s+:\s+([\d.]+)", T),
        "grupos": int(buscar(r"Grupos encontrados\s+:\s+(\d+)", T)),
        "ruido": int(buscar(r"Puntos aislados \(ruido\):\s+(\d+)", T)),
        "recall_ruido_pct": buscar(r"Anomalías capturadas como ruido:\s+([\d.]+)%", T),
    }
    m = re.search(r"\nDBSCAN\s*\ngrupo\s+(\d+)\s+(\d+)\s*\nruido\s+(\d+)\s+(\d+)", T)
    ref["dbscan"]["tabla"] = {"grupo": {"anomala": int(m.group(1)), "normal": int(m.group(2))},
                              "ruido": {"anomala": int(m.group(3)), "normal": int(m.group(4))}}
    ref["fcm"] = {
        "fpc": [{"c": int(c), "fpc": float(v)} for c, v in re.findall(r"c = (\d):\s+FPC = ([\d.]+)", T)],
        "c_opt": int(buscar(r"Distribución de anomalías por grupo \(c = (\d)\)", T)),
        "grupos": [{"grupo": int(g), "anomala": int(a), "normal": int(n)}
                   for g, a, n in re.findall(r"\n(\d)\s+(\d+)\s+(\d+)(?=\s*\n|\s*$)",
                                             T.split("Distribución de anomalías por grupo")[1][:200])],
    }
    ref["iforest_mediana_normal"] = buscar(r"Mediana en unidades normales\s+:\s+([\d.]+)", T)
    ref["iforest_mediana_anomala"] = buscar(r"Mediana en unidades anómalas\s+:\s+([\d.]+)", T)

    ev = {}
    for nombre in ("Isolation Forest", "Mahalanobis", "Autoencoder", "Error PCA"):
        m = re.search(re.escape(nombre) + r"\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)", T)
        ev[nombre] = dict(zip(["roc_mean", "roc_std", "pr_mean", "pr_std"], map(float, m.groups())))
    ref["evaluacion_detectores"] = ev
    ref["linea_base_pr_auc"] = buscar(r"Línea base de azar \(PR-AUC\):\s+([\d.]+)", T)
    ref["roc_auc_oof_comprobacion"] = buscar(r"ROC-AUC \(comprobación\):\s+([\d.]+)", T)
    ref["sensores_motor"] = int(buscar(r"Sensores del motor\s+:\s+(\d+)", T))

    bloque = T.split("SENSORES QUE MÁS CONTRIBUYEN A LAS ANOMALÍAS")[1].split("DIAGNÓSTICO")[0]
    ref["shap_top12"] = [{"sensor": s, "importancia": float(v)}
                         for s, v in re.findall(r"(sensor_\d{3})\s+([\d.]+)", bloque)]

    ref["caso_unidad"] = int(buscar(r"Unidad analizada\s+:\s+(\d+)", T))
    ref["caso_score"] = buscar(r"Puntuación de anomalía:\s+([\d.]+)", T)

    niveles = {}
    for cod, u, a, pt, ta, pc in re.findall(
            r"(\d - [A-Za-zÁÉÍÓÚáéíóú]+)\s+(\d+)\s+(\d+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)", T):
        niveles[cod] = {"unidades": int(u), "anomalias": int(a), "pct_total": float(pt),
                        "tasa_anomalia": float(ta), "pct_capturadas": float(pc)}
    ref["niveles"] = niveles

    ref["coste"] = {
        "k_opt": int(buscar(r"inspeccionar (\d+) unidades", T)),
        "detectadas": int(buscar(r"Anomalías detectadas: (\d+) de", T)),
        "coste_opt": int(buscar(r"Coste con SIDPA\s+:\s+(\d+)", T)),
        "coste_sin_sistema": int(buscar(r"Coste sin sistema:\s+(\d+)", T)),
        "ahorro": int(buscar(r"Ahorro estimado\s+:\s+(\d+)", T)),
    }
    ref["sensibilidad"] = [
        {"ratio": int(r), "pct_inspeccionado": float(p), "detectadas": int(d)}
        for r, p, d in re.findall(r"(\d+):1 \|\s+([\d.]+)% \|\s+(\d+) de", T)]

    inf = T.split("INFORME SIDPA")[1]
    ref["informe_caso"] = [
        {"sensor": s, "desviaciones": float(z), "contribucion": float(c)}
        for s, z, c in re.findall(r"(sensor_\d{3}): valor \w+ \(([+-][\d.]+) desviaciones típicas\) "
                                  r"\| contribución \+([\d.]+)", inf)]

    sint = T.split("SÍNTESIS DEL PROYECTO")[1]
    ref["sintesis"] = {
        "motor": re.search(r"Motor seleccionado\s+(.+)", sint).group(1).strip(),
        "pr_auc": float(re.search(r"PR-AUC del motor\s+([\d.]+)", sint).group(1)),
        "roc_auc": float(re.search(r"ROC-AUC del motor\s+([\d.]+)", sint).group(1)),
        "detectadas_20pct": float(re.search(r"20 % inspeccionado\s+(\d+) %", sint).group(1)),
        "sensores": re.search(r"Sensores \(inicial → motor\)\s+(.+)", sint).group(1).strip(),
    }
    return ref


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    ref = extraer(Path(sys.argv[1]))
    SALIDA.parent.mkdir(parents=True, exist_ok=True)
    SALIDA.write_text(json.dumps(ref, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Referencia guardada en {SALIDA}")
    print(json.dumps(ref, ensure_ascii=False, indent=2)[:3000])
