import * as Plot from "@observablehq/plot";
import { cargar } from "../datos";
import { dec } from "../formato";
import { h, lectura, nota, rejilla, sello, tablaSobria, tarjeta } from "../graficos/comunes";
import { basePlot, C } from "../graficos/tema";

/* eslint-disable @typescript-eslint/no-explicit-any */
function comparativa(r: any[], m: "pr" | "roc", referencia: number, etiquetaRef: string, el: HTMLElement, motor: string) {
  const datos = r.map((d) => ({ modelo: d.modelo, v: d[`${m}_m`], lo: d[`${m}_m`] - d[`${m}_ic`], hi: d[`${m}_m`] + d[`${m}_ic`], historico: d.origen === "historico", motor: d.modelo === motor }));
  const max = Math.max(...datos.map((d) => d.hi)) * 1.15;
  return Plot.plot({
    ...basePlot, marginLeft: 120, width: Math.max(300, el.clientWidth - 8 || 520), height: 230,
    x: { ...basePlot.x, label: m === "pr" ? "PR-AUC (media e IC 95 %)" : "ROC-AUC (media e IC 95 %)", domain: [m === "roc" ? 0.4 : 0, max], grid: true },
    y: { label: null, tickSize: 0, domain: datos.map((d) => d.modelo) },
    marks: [
      Plot.ruleX([referencia], { stroke: C.azar, strokeDasharray: "4,4" }),
      Plot.text([referencia], { x: (d: number) => d, frameAnchor: "top", text: () => etiquetaRef, dy: -4, fill: C.suave, textAnchor: "start", dx: 4 }),
      Plot.ruleY(datos, { y: "modelo", x1: "lo", x2: "hi", stroke: C.suave, strokeWidth: 1.5 }),
      Plot.dot(datos, { y: "modelo", x: "v", r: 6, fill: (d: any) => (d.motor ? C.serie : d.historico ? "#F2A14C" : C.blanco), stroke: C.superficie, strokeWidth: 2,
        tip: true, title: (d: any) => `${d.modelo}${d.historico ? " (Histórico TFM)" : ""}\nMedia ${dec(d.v, 3)}\nIC 95 % ${dec(d.lo, 3)} – ${dec(d.hi, 3)}` }),
    ],
  });
}

export async function render(el: HTMLElement): Promise<void> {
  const det = await cargar<any>("deteccion");
  const r = det.datos.resumen as any[];
  const motor = r.find((d) => d.modelo === det.datos.motor);
  const base = det.datos.linea_base_pr_auc;

  el.append(lectura([
    { valor: motor.modelo, texto: "motor seleccionado (mayor PR-AUC)" },
    { valor: dec(motor.pr_m, 3), texto: `PR-AUC medio ± ${dec(motor.pr_s, 3)} (15 pliegues)` },
    { valor: dec(motor.roc_m, 3), texto: `ROC-AUC medio ± ${dec(motor.roc_s, 3)}` },
    { valor: dec(base, 3), texto: "PR-AUC de una ordenación al azar" },
  ]));

  const cpr = tarjeta("PR-AUC por detector", { ancho: "mitad", sub: "Métrica prioritaria para un sistema de priorización." });
  const croc = tarjeta("ROC-AUC por detector", { ancho: "mitad", sub: "Independiente de la prevalencia." });
  const leyenda = h("div", { class: "leyenda" },
    h("span", {}, h("i", { style: `background:${C.serie}` }), "Motor de SIDPA"),
    h("span", {}, h("i", { style: `background:${C.blanco}` }), "Recalculado sobre SECOM"),
    h("span", {}, h("i", { style: "background:#F2A14C" }), "Histórico TFM"));
  const tabla = tarjeta("Comparativa de detectores", {},
    tablaSobria(["Detector", "PR-AUC media", "PR-AUC desv.", "ROC-AUC media", "ROC-AUC desv.", "Procedencia"],
      r.map((d) => [d.modelo, dec(d.pr_m, 4), dec(d.pr_s, 4), dec(d.roc_m, 4), dec(d.roc_s, 4), sello(d.origen)]), { numericas: [1, 2, 3, 4] }),
    nota("El autoencoder necesita TensorFlow y su entrenamiento no es reproducible bit a bit entre plataformas; su fila muestra la media y desviación impresas en el notebook original. Los otros tres detectores se recalculan aquí pliegue a pliegue. Las barras son intervalos de confianza del 95 % y se solapan: ningún detector es estadísticamente superior (conclusión del TFM)."));

  el.append(rejilla(cpr, croc), tabla,
    nota("La puntuación que el motor asigna a cada unidad, el ranking y la consulta individual están en la etapa siguiente, <b>Detección · puntuación</b>."));
  cpr.append(comparativa(r, "pr", base, "azar", cpr, motor.modelo), leyenda);
  croc.append(comparativa(r, "roc", 0.5, "azar", croc, motor.modelo), leyenda.cloneNode(true));
}
