import * as Plot from "@observablehq/plot";
import { cargar, type Simulador, type Unidades } from "../datos";
import { dec, entero, pct } from "../formato";
import { grafGanancia, h, lectura, matrizUnidades, nota, rejilla, tablaSobria, tarjeta } from "../graficos/comunes";
import { basePlot, C } from "../graficos/tema";
import { curvaCoste, politicaOptima, puntoOptimo, etiquetaOptimo, resultadoInspeccion, sensibilidad } from "../simulador";

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function render(el: HTMLElement): Promise<void> {
  const [u, s, p] = await Promise.all([cargar<Unidades>("unidades"), cargar<Simulador>("simulador"), cargar<any>("priorizacion")]);
  const orden = u.orden, y = u.anomalia, n = orden.length;
  const ratios = s.ratios_slider;

  el.append(nota("Escenario sobre los datos históricos de SECOM: el ranking es el del TFM (puntuación out-of-fold) y las anomalías son las etiquetas reales del conjunto. No es una predicción sobre producción nueva."));

  // Control de porcentaje
  const rango = h("input", { type: "range", name: "porcentaje", min: "1", max: "100", step: "0.5", value: "20", "aria-label": "Porcentaje de unidades a inspeccionar" });
  const etiqueta = h("output", { class: "control-valor" });
  const control = h("div", { class: "control" }, h("label", {}, "Porcentaje de unidades a inspeccionar"), h("div", { class: "control-fila" }, rango, etiqueta));
  const zonaLectura = h("div");
  const matriz = matrizUnidades(u, { columnas: 48, corte: 0.2 });
  const rects = [...matriz.querySelectorAll("rect")];
  const cMatriz = tarjeta("Unidades inspeccionadas", { sello: "simulacion", ancho: "dos-tercios" }, matriz);
  const subMatriz = cMatriz.querySelector(".tarjeta-sub") ?? h("p", { class: "tarjeta-sub" });
  cMatriz.querySelector(".tarjeta-cab")!.after(subMatriz);
  const cCurva = tarjeta("Curva de ganancia", { sello: "simulacion", ancho: "tercio" });
  const zonaCurva = h("div"), textoBanda = h("p", { class: "tarjeta-sub" });
  cCurva.append(zonaCurva, textoBanda);
  let frameCurva = 0, corteCurva = 0.2;
  const pintar = () => {
    const f = Number(rango.value) / 100;
    const r = resultadoInspeccion(orden, y, f);
    etiqueta.textContent = `${dec(100 * f, 1)} %`;
    const k = r.k;
    const lo = s.banda_azar.q_inf[k - 1] * r.total_anomalias, hi = s.banda_azar.q_sup[k - 1] * r.total_anomalias;
    const extra = r.detectadas - r.azar_esperado;
    zonaLectura.replaceChildren(lectura([
      { valor: entero(k), texto: `unidades inspeccionadas de ${entero(r.n)}` },
      { valor: entero(r.detectadas), texto: `anomalías recuperadas con SIDPA (${pct(r.recall, 1)})` },
      { valor: dec(r.azar_esperado, 1), texto: `esperadas con selección aleatoria (${pct(r.azar_recall, 1)})` },
      { valor: `${extra >= 0 ? "+" : "−"}${dec(Math.abs(extra), 1)}`, texto: "anomalías adicionales frente al azar" },
      { valor: `${dec(r.lift, 2)} ×`, texto: "rendimiento frente al azar (lift)" },
      { valor: pct(r.precision, 1), texto: "inspeccionadas que resultan anómalas" },
    ]));
    zonaLectura.querySelector(".lectura > *")?.classList.add("k-inspeccionadas");
    rects.forEach((rc, i) => (i < k ? rc.removeAttribute("opacity") : rc.setAttribute("opacity", "0.18")));
    subMatriz.textContent = `Las ${entero(k)} primeras de la cola, en color; el resto, atenuadas. Los anillos son anomalías reales.`;
    // La curva es el redibujado caro: se agrupa en un frame para no bloquear el arrastre del control.
    corteCurva = k / n;
    if (!frameCurva) frameCurva = requestAnimationFrame(() => {
      frameCurva = 0;
      zonaCurva.replaceChildren(grafGanancia(p.datos.curva, { corte: corteCurva, banda: s.banda_azar, alto: 340, contenedor: zonaCurva }));
    });
    const encima = r.detectadas > hi;
    textoBanda.textContent = `La franja gris recoge el 90 % central de ${entero(s.n_simulaciones)} selecciones aleatorias simuladas sobre SECOM (semilla ${s.semilla}). Para el ${dec(100 * f, 1)} % inspeccionado, el azar recupera entre ${entero(Math.round(lo))} y ${entero(Math.round(hi))} anomalías; SIDPA recupera ${entero(r.detectadas)}, ${encima ? "por encima de esa franja" : "dentro de esa franja"}.`;
  };
  rango.addEventListener("input", pintar);
  rango.addEventListener("change", pintar);

  // Política según el coste
  const ratio = h("input", { type: "range", name: "ratio", min: "0", max: String(ratios.length - 1), step: "1", value: String(ratios.indexOf(s.coste_escape)), "aria-label": "Coste de un escape frente a una inspección" });
  const etRatio = h("output", { class: "control-valor" });
  const politica = h("div", { class: "politica" });
  const zonaCoste = h("div");
  const pintarCoste = () => {
    const rt = ratios[Number(ratio.value)];
    etRatio.textContent = `${entero(rt)} : 1`;
    const po = politicaOptima(orden, y, s.coste_inspeccion, rt);
    const alternativa = Math.min(po.coste_sin_sistema, po.coste_inspeccionar_todo);
    politica.replaceChildren(
      h("p", { class: "politica-titulo" }, `Política óptima con un ratio ${entero(rt)} : 1`),
      h("p", { class: "politica-cifra" }, `${pct(po.frac_opt, 1)} inspeccionado`),
      h("p", {}, `${entero(po.detectadas)} de ${entero(po.total)} anomalías detectadas. Coste ${entero(po.coste_opt)} frente a ${entero(alternativa)} de la mejor alternativa sin priorizar (ahorro ${dec(po.ahorro_pct, 1)} %).`));
    if (frameCoste) cancelAnimationFrame(frameCoste);
    frameCoste = requestAnimationFrame(() => { frameCoste = 0; dibujarCoste(rt, po.k_opt); });
  };
  let frameCoste = 0;
  const dibujarCoste = (rt: number, kOpt: number) => {
    const curva = curvaCoste(orden, y, s.coste_inspeccion, rt);
    const optimo = puntoOptimo(curva, kOpt);
    zonaCoste.replaceChildren(Plot.plot({
      ...basePlot, width: Math.max(300, zonaCoste.clientWidth - 8 || 600), height: 310, marginTop: 40,
      x: { ...basePlot.x, label: "Unidades inspeccionadas", tickFormat: (v: number) => pct(v, 0), domain: [0, 1] },
      y: { ...basePlot.y, label: "Coste total (unidades de coste)" },
      marks: [
        Plot.line(curva, { x: "frac", y: "coste", stroke: C.serie, strokeWidth: 2 }),
        Plot.ruleX([optimo.frac], { stroke: "#5FD0FF", strokeOpacity: 0.55, strokeDasharray: "4 3" }),
        Plot.dot([optimo], { x: "frac", y: "coste", r: 6, fill: "#5FD0FF", stroke: C.superficie, strokeWidth: 2 }),
        // Arriba del todo, junto a la línea vertical: nunca encima de la curva.
        Plot.text([optimo], { x: "frac", frameAnchor: "top", text: () => `Óptimo: ${pct(optimo.frac, 1)}`, ...etiquetaOptimo(optimo.frac),
          dy: 6, fill: "#5FD0FF", stroke: C.superficie, strokeWidth: 5, paintOrder: "stroke", fontSize: 14, fontWeight: 600 }),
        Plot.tip(curva, Plot.pointerX({ x: "frac", y: "coste", title: (d: any) => `Inspeccionado ${pct(d.frac, 1)}\nCoste ${entero(d.coste)}\nDetectadas ${entero(d.detectadas)}` })),
      ],
    }));
  };
  ratio.addEventListener("input", pintarCoste);
  ratio.addEventListener("change", pintarCoste);

  const sens = sensibilidad(orden, y, s.ratios_sensibilidad);
  const cCoste = tarjeta("Política de inspección según el coste", { sello: "simulacion",
    sub: "Análisis del capítulo 9.2 del TFM. Coste total = coste de inspeccionar las k primeras unidades + coste de las anomalías que escapan. Los costes son supuestos ilustrativos, no medidos en planta." },
  h("div", { class: "coste-cuerpo" },
    h("div", {}, h("div", { class: "control" }, h("label", {}, "Coste de un escape frente a una inspección"), h("div", { class: "control-fila" }, ratio, etRatio)), politica),
    zonaCoste),
  tablaSobria(["Ratio escape : inspección", "% inspeccionado óptimo", "Anomalías detectadas", "Total", "% detectadas"],
    sens.map((f) => [`${entero(f.ratio)} : 1`, `${dec(f.pct_inspeccionado, 1)} %`, entero(f.detectadas), entero(f.total), `${dec(f.pct_detectadas, 0)} %`]), { numericas: [1, 2, 3, 4] }));

  el.append(control, zonaLectura, rejilla(cMatriz, cCurva), cCoste,
    nota("Con asimetrías moderadas el sistema actúa como filtro selectivo; con asimetrías extremas la política óptima converge hacia inspeccionarlo casi todo."));
  pintar();
  pintarCoste();
}
