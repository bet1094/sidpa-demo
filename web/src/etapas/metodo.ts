import { cargar, type FilaMetodo } from "../datos";
import { entero } from "../formato";
import { h, lectura, nota, sello, tablaSobria, tarjeta } from "../graficos/comunes";
import { idioma, tr } from "../idioma";
import { textoMetodoEn } from "./metodo-en";

const trad = (s: string) => (idioma() === "en" ? textoMetodoEn(s) : s);

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function render(el: HTMLElement): Promise<void> {
  const [m, res] = await Promise.all([cargar<any>("metodo"), cargar<any>("resumen")]);
  const rt = res.datos.retrato;
  const filas = m.datos as FilaMetodo[];
  const meta = m.meta, ref = m.referencia;
  const ok = filas.filter((f) => f.coincide).length;

  const queEs = tarjeta(tr("¿Qué es esta web?", "What is this site?"), { emoji: "📋" },
    h("p", {}, tr("Una presentación navegable del sistema SIDPA desarrollado en el Trabajo Fin de Máster. Reproduce el notebook ", "A browsable presentation of SIDPA, the system built in the Master’s thesis. It reproduces the notebook "), h("code", {}, ref.fuente),
      tr(` sobre el conjunto público SECOM (McCann y Johnston, 2008, UCI Machine Learning Repository): ${entero(rt.unidades)} obleas fabricadas entre el ${rt.fecha_inicio} y el ${rt.fecha_fin}, con ${entero(rt.sensores)} sensores anonimizados y la etiqueta de control de calidad.`,
        ` on the public SECOM dataset (McCann and Johnston, 2008, UCI Machine Learning Repository): ${entero(rt.unidades)} wafers made between ${rt.fecha_inicio} and ${rt.fecha_fin}, with ${entero(rt.sensores)} anonymised sensors and the quality-control label.`)),
    h("p", {}, h("b", {}, tr("¿Qué no es? ", "What is it not? ")), tr("No está conectada a una planta, no recibe datos en tiempo real y no genera predicciones sobre producción nueva. Las etiquetas «defectuosa» son las del propio conjunto SECOM.",
      "It is not connected to a plant, receives no real-time data and makes no predictions about new production. The “defective” labels are SECOM’s own.")),
    h("p", {}, h("b", {}, tr("Imágenes. ", "Images. ")), tr("La fábrica de la portada y los fondos son ilustraciones hechas con inteligencia artificial; no muestran una planta real.",
      "The factory on the home page and the backgrounds are AI-made illustrations; they do not show a real plant.")));

  const tipos = tarjeta(tr("Tipos de resultado", "Kinds of result"), { emoji: "🏷️" },
    h("dl", { class: "tipos" },
      h("dt", {}, sello("recalculado")), h("dd", {}, tr("Se calcula a partir de SECOM con el mismo código, los mismos parámetros y la semilla 42 del notebook. Es el caso de casi todas las cifras.", "Computed from SECOM with the notebook’s code, parameters and seed 42. This applies to almost every figure.")),
      h("dt", {}, sello("historico")), h("dd", {}, tr("Valor leído de las salidas guardadas del notebook original, sin recalcular: el autoencoder (requiere TensorFlow y no es reproducible bit a bit entre plataformas), Fuzzy C-Means (requiere scikit-fuzzy) y la columna de referencia de la tabla de abajo.", "Value read from the original notebook’s saved outputs, not recomputed: the autoencoder (needs TensorFlow and is not bit-for-bit reproducible across platforms), Fuzzy C-Means (needs scikit-fuzzy) and the reference column of the table below.")),
      h("dt", {}, sello("simulacion")), h("dd", {}, tr("Escenario interactivo sobre los datos históricos (porcentaje inspeccionado, costes, selecciones aleatorias). No es una medición en planta.", "Interactive scenario on the historical data (share inspected, costs, random picks). Not a plant measurement.")),
      h("dt", {}, sello("anadida")), h("dd", {}, tr("Vista que no figura en el TFM y se incorpora en esta presentación, como la PCA en tres dimensiones.", "A view not in the thesis, added in this presentation, such as the 3D PCA."))));

  // Contraste
  const conmutador = h("input", { type: "checkbox", name: "solo-diferencias" });
  const zona = h("div");
  const pintar = () => {
    const vista = conmutador.checked ? filas.filter((f) => !f.coincide) : filas;
    zona.replaceChildren(vista.length ? tablaSobria([tr("Indicador", "Indicator"), tr("Notebook (histórico)", "Notebook (record)"), tr("Demo (recalculado)", "Demo (recomputed)"), tr("Tolerancia", "Tolerance"), tr("Coincide", "Match"), tr("Nota", "Note")],
      vista.map((f) => [trad(f.indicador), f.notebook, f.demo, trad(f.tolerancia), f.coincide ? "✓" : "✗", trad(f.nota)]), { numericas: [1, 2] })
      : h("p", { class: "tabla-recuento" }, tr("Ninguna diferencia: todos los indicadores coinciden.", "No differences: every indicator matches.")));
  };
  conmutador.addEventListener("change", pintar);
  pintar();
  const contraste = tarjeta(tr("Contraste con el notebook", "Check against the notebook"), { sello: "recalculado", emoji: "✅" },
    lectura([
      { emoji: "✅", alerta: true, valor: tr(`${entero(ok)} de ${entero(filas.length)}`, `${entero(ok)} of ${entero(filas.length)}`), texto: tr("cifras que coinciden con el notebook", "figures that match the notebook") },
      { valor: ref.entorno_original["scikit-learn"], texto: tr("scikit-learn del notebook", "notebook scikit-learn") },
      { valor: meta["scikit-learn"], texto: tr("scikit-learn de esta demo", "this demo’s scikit-learn") },
      { valor: meta.shap, texto: tr("versión de SHAP de esta demo", "this demo’s SHAP version") },
    ]),
    h("label", { class: "conmutador" }, conmutador, h("span", {}, tr("Mostrar solo diferencias", "Show differences only"))),
    zona,
    h("p", { class: "tabla-recuento" }, tr(`Notebook de referencia: ${ref.fuente} (SHA-256 ${String(ref.sha256_notebook).slice(0, 16)}…). Artefactos generados el ${String(meta.generado).slice(0, 10)} con Python ${meta.python}.`, `Reference notebook: ${ref.fuente} (SHA-256 ${String(ref.sha256_notebook).slice(0, 16)}…). Artefacts generated on ${String(meta.generado).slice(0, 10)} with Python ${meta.python}.`)));

  const cadena = tarjeta(tr("Cadena de procesamiento", "Processing chain"), { emoji: "🏭" }, h("ol", { class: "cadena" },
    ...[
      [tr("Adquisición.", "Acquisition."), tr("secom.data y secom_labels.data (UCI). Etiqueta 1 = Fail.", "secom.data and secom_labels.data (UCI). Label 1 = Fail.")],
      [tr("Limpieza.", "Cleaning."), tr("Ajustada solo con unidades correctas: descarte por ausencias (> 50 %), por variabilidad (σ ≤ 0,001) y por redundancia (|r| > 0,95); imputación por mediana; estandarización.", "Fitted on good units only: drop by missing values (> 50%), by variability (σ ≤ 0.001) and by redundancy (|r| > 0.95); median imputation; standardisation.")],
      [tr("Exploración.", "Exploration."), tr("PCA, DBSCAN y Fuzzy C-Means (capítulo 5): las defectuosas no forman grupos propios. Es exploratoria y no forma parte del sistema de decisión.", "PCA, DBSCAN and Fuzzy C-Means (chapter 5): defective units form no groups of their own. It is exploratory and not part of the decision system.")],
      [tr("Evaluación.", "Evaluation."), tr("Validación cruzada estratificada repetida 5 × 3 a prevalencia real; limpieza y modelo se reajustan en cada prueba solo con las correctas de entrenamiento.", "Repeated stratified 5 × 3 cross-validation at the real prevalence; cleaning and model are refitted in every run on the training good units only.")],
      [tr("Modelo.", "Model."), tr("Isolation Forest (300 árboles, semilla 42), elegido por mayor PR-AUC. Nota por unidad fuera de muestra (media de sus 3 apariciones en validación).", "Isolation Forest (300 trees, seed 42), chosen for the highest PR-AUC. Out-of-fold score per unit (average of its 3 validation appearances).")],
      [tr("Explicabilidad.", "Explainability."), tr("SHAP TreeExplainer sobre el Isolation Forest ajustado con todas las correctas.", "SHAP TreeExplainer on the Isolation Forest fitted on all good units.")],
      [tr("Priorización.", "Prioritisation."), tr("Niveles por percentil de la nota: ≥ 98 Crítico, ≥ 90 Alto, ≥ 75 Vigilancia.", "Levels by score percentile: ≥ 98 Critical, ≥ 90 High, ≥ 75 Watch.")],
    ].map(([a, b]) => h("li", {}, h("b", {}, a), " ", b))));

  const limites = tarjeta(tr("Limitaciones (capítulo 10.1 del TFM)", "Limitations (thesis chapter 10.1)"), { emoji: "⚠️" }, h("ul", { class: "limites" },
    ...[tr("Rendimiento moderado del modelo: los fallos de SECOM son patrones sutiles, no valores atípicos.", "Moderate model performance: SECOM faults are subtle patterns, not outliers."),
      tr(`Solo ${entero(rt.anomalias)} unidades defectuosas, lo que limita la potencia estadística.`, `Only ${entero(rt.anomalias)} defective units, which limits statistical power.`),
      tr("Sensores anonimizados: no permiten un diagnóstico físico de la causa raíz.", "Anonymised sensors: no physical root-cause diagnosis is possible."),
      tr("Los costes del análisis económico son supuestos ilustrativos, no medidos en planta.", "The economic analysis costs are illustrative assumptions, not measured on site.")].map((t) => h("li", {}, t))));

  el.append(queEs, tipos, contraste, cadena, limites,
    nota(tr("Las cifras de esta web se exportan de los mismos artefactos que la demo en Streamlit; ninguna se escribe a mano.", "Every figure on this site is exported from the same artefacts as the Streamlit demo; none is typed by hand.")));
}
