import * as Plot from "@observablehq/plot";
import { cargar } from "../datos";
import { dec } from "../formato";
import { h, lectura, nota, rejilla, sello, tablaSobria, tarjeta } from "../graficos/comunes";
import { basePlot, C } from "../graficos/tema";
import { tr } from "../idioma";

/* eslint-disable @typescript-eslint/no-explicit-any */
function comparativa(r: any[], m: "pr" | "roc", referencia: number, etiquetaRef: string, el: HTMLElement, motor: string) {
  const datos = r.map((d) => ({ modelo: d.modelo, v: d[`${m}_m`], lo: d[`${m}_m`] - d[`${m}_ic`], hi: d[`${m}_m`] + d[`${m}_ic`], historico: d.origen === "historico", motor: d.modelo === motor }));
  const max = Math.max(...datos.map((d) => d.hi)) * 1.15;
  return Plot.plot({
    ...basePlot, marginLeft: 120, width: Math.max(300, el.clientWidth - 8 || 520), height: 230,
    x: { ...basePlot.x, label: m === "pr" ? tr("PR-AUC (media e IC 95 %)", "PR-AUC (mean and 95% CI)") : tr("ROC-AUC (media e IC 95 %)", "ROC-AUC (mean and 95% CI)"), domain: [m === "roc" ? 0.4 : 0, max], grid: true },
    y: { label: null, tickSize: 0, domain: datos.map((d) => d.modelo) },
    marks: [
      Plot.ruleX([referencia], { stroke: C.azar, strokeDasharray: "4,4" }),
      Plot.text([referencia], { x: (d: number) => d, frameAnchor: "top", text: () => etiquetaRef, dy: -4, fill: C.suave, textAnchor: "start", dx: 4 }),
      Plot.ruleY(datos, { y: "modelo", x1: "lo", x2: "hi", stroke: C.suave, strokeWidth: 1.5 }),
      Plot.dot(datos, { y: "modelo", x: "v", r: 6, fill: (d: any) => (d.motor ? C.serie : d.historico ? "#2C587A" : C.blanco), stroke: C.superficie, strokeWidth: 2,
        tip: true, title: (d: any) => `${d.modelo}${d.historico ? tr(" (Histórico TFM)", " (thesis record)") : ""}\n${tr("Media", "Mean")} ${dec(d.v, 3)}\n${tr("IC 95 %", "95% CI")} ${dec(d.lo, 3)} – ${dec(d.hi, 3)}` }),
    ],
  });
}

export async function render(el: HTMLElement): Promise<void> {
  const det = await cargar<any>("deteccion");
  const r = det.datos.resumen as any[];
  const motor = r.find((d) => d.modelo === det.datos.motor);
  const base = det.datos.linea_base_pr_auc;

  const segundo = [...r].sort((a, b) => b.pr_m - a.pr_m)[1];
  el.append(lectura([
    { emoji: "🥇", alerta: true, valor: motor.modelo,
      texto: tr("ganó: puso más defectuosas arriba de la lista", "won: it put more defective units at the top of the list"),
      detalle: tr(`PR-AUC ${dec(motor.pr_m, 3)} ± ${dec(motor.pr_s, 3)} en 15 pruebas`, `PR-AUC ${dec(motor.pr_m, 3)} ± ${dec(motor.pr_s, 3)} over 15 runs`) },
    { emoji: "🎯", valor: `${dec(motor.pr_m / base, 1)} ×`,
      texto: tr("mejor que ordenar las unidades al azar", "better than sorting units at random"),
      detalle: tr(`PR-AUC del azar: ${dec(base, 3)}`, `PR-AUC of chance: ${dec(base, 3)}`) },
    { emoji: "🤝", valor: segundo.modelo,
      texto: tr("quedó cerca: la diferencia entre modelos es pequeña", "came close: the gap between models is small"),
      detalle: tr("los intervalos de confianza se solapan", "the confidence intervals overlap") },
  ]));

  const cpr = tarjeta(tr("Comparación de métodos", "Comparison of methods"), { emoji: "🏁", ancho: "mitad",
    sub: tr("Cuanto más a la derecha, más defectuosas pone arriba de la lista (PR-AUC). Es la medida que importa para priorizar.",
      "The further right, the more defective units it puts at the top (PR-AUC). This is the measure that matters for prioritising.") });
  const croc = tarjeta(tr("La misma comparación, otra medida", "Same comparison, another measure"), { emoji: "⚖️", ancho: "mitad",
    sub: tr("ROC-AUC: no depende de cuántas defectuosas haya. Aquí los cuatro quedan casi empatados.",
      "ROC-AUC: it does not depend on how many defective units there are. Here all four are almost tied.") });
  const leyenda = h("div", { class: "leyenda" },
    h("span", {}, h("i", { style: `background:${C.serie}` }), tr("El que usa SIDPA", "The one SIDPA uses")),
    h("span", {}, h("i", { style: `background:${C.blanco}` }), tr("Recalculado sobre SECOM", "Recomputed on SECOM")),
    h("span", {}, h("i", { style: "background:#2C587A" }), tr("Histórico TFM", "Thesis record")));
  const tabla = tarjeta(tr("Tabla de resultados", "Results table"), { emoji: "📋" },
    tablaSobria([tr("Modelo", "Model"), tr("PR-AUC media", "PR-AUC mean"), tr("PR-AUC desv.", "PR-AUC s.d."), tr("ROC-AUC media", "ROC-AUC mean"), tr("ROC-AUC desv.", "ROC-AUC s.d."), tr("Procedencia", "Source")],
      r.map((d) => [d.modelo, dec(d.pr_m, 4), dec(d.pr_s, 4), dec(d.roc_m, 4), dec(d.roc_s, 4), sello(d.origen)]), { numericas: [1, 2, 3, 4] }),
    nota(tr("El autoencoder necesita TensorFlow y su entrenamiento no es reproducible bit a bit entre plataformas; su fila muestra la media y desviación impresas en el notebook original. Los otros tres modelos se recalculan aquí prueba a prueba. Las barras son intervalos de confianza del 95 % y se solapan: ningún modelo es estadísticamente superior (conclusión del TFM).",
      "The autoencoder needs TensorFlow and its training is not bit-for-bit reproducible across platforms; its row shows the mean and deviation printed in the original notebook. The other three models are recomputed here run by run. Bars are 95% confidence intervals and they overlap: no model is statistically better (thesis conclusion).")));

  el.append(rejilla(cpr, croc), tabla,
    nota(tr("La nota que el modelo da a cada unidad, la lista ordenada y la consulta de una unidad están en la etapa siguiente, <b>Detección · Puntuación</b>.",
      "The score the model gives each unit, the sorted list and the single-unit lookup are in the next stage, <b>Detection · Scoring</b>.")));
  cpr.append(comparativa(r, "pr", base, tr("azar", "chance"), cpr, motor.modelo), leyenda);
  croc.append(comparativa(r, "roc", 0.5, tr("azar", "chance"), croc, motor.modelo), leyenda.cloneNode(true));
}
