import * as Plot from "@observablehq/plot";
import { cargar, type Simulador, type Unidades } from "../datos";
import { dec, entero, pct, pctDirecto } from "../formato";
import { grafGanancia, h, lectura, matrizUnidades, nota, rejilla, tablaSobria, tarjeta } from "../graficos/comunes";
import { basePlot, C } from "../graficos/tema";
import { tr } from "../idioma";
import { curvaCoste, politicaOptima, puntoOptimo, etiquetaOptimo, resultadoInspeccion, sensibilidad } from "../simulador";

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function render(el: HTMLElement): Promise<void> {
  const [u, s, p] = await Promise.all([cargar<Unidades>("unidades"), cargar<Simulador>("simulador"), cargar<any>("priorizacion")]);
  const orden = u.orden, y = u.anomalia, n = orden.length;
  const ratios = s.ratios_slider;

  el.append(nota(tr("Escenario sobre los datos históricos de SECOM: la lista es la del TFM y las defectuosas son las etiquetas reales del conjunto. No es una predicción sobre producción nueva.", "A scenario on SECOM’s historical data: the list is the thesis one and the defective units are the dataset’s real labels. It is not a prediction about new production.")));

  // Control de porcentaje
  const rango = h("input", { type: "range", name: "porcentaje", min: "1", max: "100", step: "0.5", value: "20", "aria-label": tr("Porcentaje de unidades a inspeccionar", "Share of units to inspect") });
  const etiqueta = h("output", { class: "control-valor" });
  const control = h("div", { class: "control" }, h("label", {}, tr("🎮 Mueve la barra: ¿qué porcentaje de unidades revisarías?", "🎮 Move the slider: what share of units would you inspect?")), h("div", { class: "control-fila" }, rango, etiqueta));
  const zonaLectura = h("div");
  const matriz = matrizUnidades(u, { columnas: 48, corte: 0.2 });
  const rects = [...matriz.querySelectorAll("rect")];
  const cMatriz = tarjeta(tr("Unidades inspeccionadas", "Units inspected"), { sello: "simulacion", ancho: "dos-tercios", emoji: "🏭" }, matriz);
  const subMatriz = cMatriz.querySelector(".tarjeta-sub") ?? h("p", { class: "tarjeta-sub" });
  cMatriz.querySelector(".tarjeta-cab")!.after(subMatriz);
  const cCurva = tarjeta(tr("Curva de ganancia", "Gain curve"), { sello: "simulacion", ancho: "tercio", emoji: "🎯" });
  const zonaCurva = h("div"), textoBanda = h("p", { class: "tarjeta-sub" });
  cCurva.append(zonaCurva, textoBanda);
  let frameCurva = 0, corteCurva = 0.2;
  const pintar = () => {
    const f = Number(rango.value) / 100;
    const r = resultadoInspeccion(orden, y, f);
    etiqueta.textContent = pctDirecto(100 * f, 1);
    const k = r.k;
    const lo = s.banda_azar.q_inf[k - 1] * r.total_anomalias, hi = s.banda_azar.q_sup[k - 1] * r.total_anomalias;
    const extra = r.detectadas - r.azar_esperado;
    zonaLectura.replaceChildren(lectura([
      { emoji: "🎯", alerta: true, valor: tr(`${entero(r.detectadas)} de ${entero(r.total_anomalias)}`, `${entero(r.detectadas)} of ${entero(r.total_anomalias)}`),
        texto: tr("defectuosas encontradas con SIDPA", "defective units found with SIDPA"), detalle: pct(r.recall, 1) },
      { emoji: "🔍", valor: entero(k), texto: tr(`unidades revisadas de ${entero(r.n)}`, `units inspected out of ${entero(r.n)}`) },
      { emoji: "🎲", valor: dec(r.azar_esperado, 1), texto: tr("defectuosas que encontrarías eligiendo al azar", "defective units you would find picking at random"), detalle: pct(r.azar_recall, 1) },
      { emoji: "➕", valor: `${extra >= 0 ? "+" : "−"}${dec(Math.abs(extra), 1)}`, texto: tr("defectuosas de más gracias a SIDPA", "extra defective units thanks to SIDPA") },
      { emoji: "📈", valor: `${dec(r.lift, 2)} ×`, texto: tr("mejor que el azar", "better than chance"), detalle: "lift" },
      { emoji: "✅", valor: pct(r.precision, 1), texto: tr("de las revisadas eran defectuosas", "of inspected units were defective") },
    ]));
    zonaLectura.querySelectorAll(".lectura > *")[1]?.classList.add("k-inspeccionadas");
    rects.forEach((rc, i) => (i < k ? rc.removeAttribute("opacity") : rc.setAttribute("opacity", "0.18")));
    subMatriz.textContent = tr(`Las ${entero(k)} primeras de la cola, en color; el resto, atenuadas. Los anillos son defectuosas reales.`, `The first ${entero(k)} in the queue, in colour; the rest, faded. Rings are truly defective units.`);
    // La curva es el redibujado caro: se agrupa en un frame para no bloquear el arrastre del control.
    corteCurva = k / n;
    if (!frameCurva) frameCurva = requestAnimationFrame(() => {
      frameCurva = 0;
      zonaCurva.replaceChildren(grafGanancia(p.datos.curva, { corte: corteCurva, banda: s.banda_azar, alto: 340, contenedor: zonaCurva }));
    });
    const encima = r.detectadas > hi;
    textoBanda.textContent = tr(`La franja gris recoge el 90 % central de ${entero(s.n_simulaciones)} selecciones al azar simuladas sobre SECOM (semilla ${s.semilla}). Revisando el ${pctDirecto(100 * f, 1)}, el azar encuentra entre ${entero(Math.round(lo))} y ${entero(Math.round(hi))} defectuosas; SIDPA encuentra ${entero(r.detectadas)}, ${encima ? "por encima de esa franja" : "dentro de esa franja"}.`, `The grey band holds the central 90% of ${entero(s.n_simulaciones)} random picks simulated on SECOM (seed ${s.semilla}). Inspecting ${pctDirecto(100 * f, 1)}, chance finds between ${entero(Math.round(lo))} and ${entero(Math.round(hi))} defective units; SIDPA finds ${entero(r.detectadas)}, ${encima ? "above that band" : "within that band"}.`);
  };
  rango.addEventListener("input", pintar);
  rango.addEventListener("change", pintar);

  // Política según el coste
  const ratio = h("input", { type: "range", name: "ratio", min: "0", max: String(ratios.length - 1), step: "1", value: String(ratios.indexOf(s.coste_escape)), "aria-label": tr("Coste de un escape frente a una inspección", "Cost of an escape versus an inspection") });
  const etRatio = h("output", { class: "control-valor" });
  const politica = h("div", { class: "politica" });
  const zonaCoste = h("div");
  const pintarCoste = () => {
    const rt = ratios[Number(ratio.value)];
    etRatio.textContent = `${entero(rt)} : 1`;
    const po = politicaOptima(orden, y, s.coste_inspeccion, rt);
    const alternativa = Math.min(po.coste_sin_sistema, po.coste_inspeccionar_todo);
    politica.replaceChildren(
      h("p", { class: "politica-titulo" }, tr(`Lo más barato si un escape cuesta ${entero(rt)} veces una inspección`, `Cheapest option if an escape costs ${entero(rt)} times an inspection`)),
      h("p", { class: "politica-cifra" }, tr(`revisar el ${pct(po.frac_opt, 1)}`, `inspect ${pct(po.frac_opt, 1)}`)),
      h("p", {}, tr(`${entero(po.detectadas)} de ${entero(po.total)} defectuosas encontradas. Coste ${entero(po.coste_opt)} frente a ${entero(alternativa)} de la mejor opción sin priorizar (ahorro ${pctDirecto(po.ahorro_pct, 1)}).`,
        `${entero(po.detectadas)} of ${entero(po.total)} defective units found. Cost ${entero(po.coste_opt)} versus ${entero(alternativa)} for the best option without prioritising (saving ${pctDirecto(po.ahorro_pct, 1)}).`)));
    if (frameCoste) cancelAnimationFrame(frameCoste);
    frameCoste = requestAnimationFrame(() => { frameCoste = 0; dibujarCoste(rt, po.k_opt); });
  };
  let frameCoste = 0;
  const dibujarCoste = (rt: number, kOpt: number) => {
    const curva = curvaCoste(orden, y, s.coste_inspeccion, rt);
    const optimo = puntoOptimo(curva, kOpt);
    zonaCoste.replaceChildren(Plot.plot({
      ...basePlot, width: Math.max(300, zonaCoste.clientWidth - 8 || 600), height: 310, marginTop: 40,
      x: { ...basePlot.x, label: tr("Unidades inspeccionadas", "Units inspected"), tickFormat: (v: number) => pct(v, 0), domain: [0, 1] },
      y: { ...basePlot.y, label: tr("Coste total (unidades de coste)", "Total cost (cost units)") },
      marks: [
        Plot.line(curva, { x: "frac", y: "coste", stroke: C.serie, strokeWidth: 2 }),
        Plot.ruleX([optimo.frac], { stroke: "#5FD0FF", strokeOpacity: 0.55, strokeDasharray: "4 3" }),
        Plot.dot([optimo], { x: "frac", y: "coste", r: 6, fill: "#5FD0FF", stroke: C.superficie, strokeWidth: 2 }),
        // Arriba del todo, junto a la línea vertical: nunca encima de la curva.
        Plot.text([optimo], { x: "frac", frameAnchor: "top", text: () => `${tr("Óptimo", "Optimum")}: ${pct(optimo.frac, 1)}`, ...etiquetaOptimo(optimo.frac),
          dy: 6, fill: "#5FD0FF", stroke: C.superficie, strokeWidth: 5, paintOrder: "stroke", fontSize: 14, fontWeight: 600 }),
        Plot.tip(curva, Plot.pointerX({ x: "frac", y: "coste", title: (d: any) => `${tr("Inspeccionado", "Inspected")} ${pct(d.frac, 1)}\n${tr("Coste", "Cost")} ${entero(d.coste)}\n${tr("Encontradas", "Found")} ${entero(d.detectadas)}` })),
      ],
    }));
  };
  ratio.addEventListener("input", pintarCoste);
  ratio.addEventListener("change", pintarCoste);

  const sens = sensibilidad(orden, y, s.ratios_sensibilidad);
  const cCoste = tarjeta(tr("Coste", "Cost"), { emoji: "💰", sello: "simulacion",
    sub: tr("Capítulo 9.2 del TFM. Coste total = revisar las k primeras unidades + las defectuosas que se escapan sin revisar. Los costes son supuestos ilustrativos, no medidos en planta.",
      "Chapter 9.2 of the thesis. Total cost = inspecting the first k units + the defective units that escape uninspected. Costs are illustrative assumptions, not measured on site.") },
  h("div", { class: "coste-cuerpo" },
    h("div", {}, h("div", { class: "control" }, h("label", {}, tr("¿Cuánto más cuesta que se escape una defectuosa que revisar una unidad?", "How much more does an escaped defect cost than inspecting a unit?")), h("div", { class: "control-fila" }, ratio, etRatio)), politica),
    zonaCoste),
  tablaSobria([tr("Escape : inspección", "Escape : inspection"), tr("% a revisar (óptimo)", "% to inspect (optimum)"), tr("Defectuosas encontradas", "Defective found"), "Total", tr("% encontradas", "% found")],
    sens.map((f) => [`${entero(f.ratio)} : 1`, pctDirecto(f.pct_inspeccionado, 1), entero(f.detectadas), entero(f.total), pctDirecto(f.pct_detectadas, 0)]), { numericas: [1, 2, 3, 4] }));

  el.append(control, zonaLectura, rejilla(cMatriz, cCurva), cCoste,
    nota(tr("Si escaparse sale moderadamente caro, conviene revisar solo la parte alta de la lista; si sale carísimo, lo óptimo es revisarlo casi todo.", "If an escape is moderately expensive, inspecting only the top of the list pays off; if it is extremely expensive, the optimum is to inspect almost everything.")));
  pintar();
  pintarCoste();
}
