import { cargar, type FilaMetodo } from "../datos";
import { entero } from "../formato";
import { h, lectura, nota, sello, tablaSobria, tarjeta } from "../graficos/comunes";

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function render(el: HTMLElement): Promise<void> {
  const [m, res] = await Promise.all([cargar<any>("metodo"), cargar<any>("resumen")]);
  const rt = res.datos.retrato;
  const filas = m.datos as FilaMetodo[];
  const meta = m.meta, ref = m.referencia;
  const ok = filas.filter((f) => f.coincide).length;

  const queEs = tarjeta("Qué es esta web", { icono: "ia" },
    h("p", {}, "Una presentación navegable del sistema SIDPA desarrollado en el Trabajo Fin de Máster. Reproduce el notebook ", h("code", {}, ref.fuente), ` sobre el conjunto público SECOM (McCann y Johnston, 2008, UCI Machine Learning Repository): ${entero(rt.unidades)} obleas fabricadas entre el ${rt.fecha_inicio} y el ${rt.fecha_fin}, con ${entero(rt.sensores)} sensores anonimizados y la etiqueta de control de calidad.`),
    h("p", {}, h("b", {}, "Qué no es. "), "No está conectada a una planta, no recibe datos en tiempo real y no genera predicciones sobre producción nueva. Las etiquetas «anómala» son las del propio conjunto SECOM."));

  const tipos = tarjeta("Tipos de resultado", { icono: "datos" },
    h("dl", { class: "tipos" },
      h("dt", {}, sello("recalculado")), h("dd", {}, "Se calcula a partir de SECOM con el mismo código, los mismos parámetros y la semilla 42 del notebook. Es el caso de casi todas las cifras."),
      h("dt", {}, sello("historico")), h("dd", {}, "Valor leído de las salidas guardadas del notebook original, sin recalcular: el autoencoder (requiere TensorFlow y no es reproducible bit a bit entre plataformas), Fuzzy C-Means (requiere scikit-fuzzy) y la columna de referencia de la tabla de abajo."),
      h("dt", {}, sello("simulacion")), h("dd", {}, "Escenario interactivo sobre los datos históricos (porcentaje inspeccionado, costes, selecciones aleatorias). No es una medición en planta."),
      h("dt", {}, sello("anadida")), h("dd", {}, "Vista que no figura en el TFM y se incorpora en esta presentación, como la PCA en tres dimensiones.")));

  // Contraste
  const conmutador = h("input", { type: "checkbox", name: "solo-diferencias" });
  const zona = h("div");
  const pintar = () => {
    const vista = conmutador.checked ? filas.filter((f) => !f.coincide) : filas;
    zona.replaceChildren(vista.length ? tablaSobria(["Indicador", "Notebook (histórico)", "Demo (recalculado)", "Tolerancia", "Coincide", "Nota"],
      vista.map((f) => [f.indicador, f.notebook, f.demo, f.tolerancia, f.coincide ? "✓" : "✗", f.nota]), { numericas: [1, 2] })
      : h("p", { class: "tabla-recuento" }, "Ninguna diferencia: todos los indicadores coinciden."));
  };
  conmutador.addEventListener("change", pintar);
  pintar();
  const contraste = tarjeta("Contraste con el notebook", { sello: "recalculado", icono: "diana" },
    lectura([
      { valor: `${entero(ok)} de ${entero(filas.length)}`, texto: "indicadores que coinciden con el notebook", alerta: ok !== filas.length },
      { valor: ref.entorno_original["scikit-learn"], texto: "scikit-learn del notebook" },
      { valor: meta["scikit-learn"], texto: "scikit-learn de esta demo" },
      { valor: meta.shap, texto: "versión de SHAP de esta demo" },
    ]),
    h("label", { class: "conmutador" }, conmutador, h("span", {}, "Mostrar solo diferencias")),
    zona,
    h("p", { class: "tabla-recuento" }, `Notebook de referencia: ${ref.fuente} (SHA-256 ${String(ref.sha256_notebook).slice(0, 16)}…). Artefactos generados el ${String(meta.generado).slice(0, 10)} con Python ${meta.python}.`));

  const cadena = tarjeta("Cadena de procesamiento", { icono: "fabrica" }, h("ol", { class: "cadena" },
    ...[
      ["Adquisición.", "secom.data y secom_labels.data (UCI). Etiqueta 1 = Fail."],
      ["Pipeline.", "Ajustado solo con unidades normales: descarte por ausencias (> 50 %), por variabilidad (σ ≤ 0,001) y por redundancia (|r| > 0,95); imputación por mediana; estandarización."],
      ["Exploración.", "PCA, DBSCAN y Fuzzy C-Means (capítulo 5): las anomalías no forman grupos propios. Es exploratoria y no forma parte del sistema de decisión."],
      ["Evaluación.", "Validación cruzada estratificada repetida 5 × 3 a prevalencia real; pipeline y detector se reajustan en cada pliegue solo con las normales de entrenamiento."],
      ["Motor.", "Isolation Forest (300 árboles, semilla 42), elegido por mayor PR-AUC. Puntuación out-of-fold por unidad (media de sus 3 apariciones en validación)."],
      ["Explicabilidad.", "SHAP TreeExplainer sobre el Isolation Forest ajustado con todas las normales."],
      ["Priorización.", "Niveles por percentil de la puntuación: ≥ 98 Crítico, ≥ 90 Alto, ≥ 75 Vigilancia."],
    ].map(([a, b]) => h("li", {}, h("b", {}, a), " ", b))));

  const limites = tarjeta("Limitaciones (capítulo 10.1 del TFM)", { icono: "aviso" }, h("ul", { class: "limites" },
    ...["Rendimiento moderado del motor: las anomalías de SECOM son patrones sutiles, no valores atípicos.",
      `Solo ${entero(rt.anomalias)} unidades anómalas, lo que limita la potencia estadística.`,
      "Sensores anonimizados: no permiten un diagnóstico físico de la causa raíz.",
      "Los costes del análisis económico son supuestos ilustrativos, no medidos en planta."].map((t) => h("li", {}, t))));

  el.append(queEs, tipos, contraste, cadena, limites,
    nota("Las cifras de esta web se exportan de los mismos artefactos que la demo en Streamlit; ninguna se escribe a mano."));
}
