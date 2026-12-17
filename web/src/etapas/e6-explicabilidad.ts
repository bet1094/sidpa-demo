import * as Plot from "@observablehq/plot";
import { cargar, type ShapLocal, type Unidades } from "../datos";
import { dec, entero, enTitulo } from "../formato";
import { h, nota, rejilla, tarjeta } from "../graficos/comunes";
import { basePlot, C, NIVELES } from "../graficos/tema";
import { consultaUnidad } from "./e5-puntuacion";
import { tr } from "../idioma";

const SENTIDO_EN: Record<string, string> = { elevado: "high", bajo: "low", reducido: "low", alto: "high" };

/* eslint-disable @typescript-eslint/no-explicit-any */
const ancho = (el: HTMLElement) => Math.max(300, Math.min(920, el.clientWidth - 8 || 560));
const POS = "#5FD0FF", NEG = "#2C587A";

function importancia(imp: any[], top: number, el: HTMLElement) {
  const d = imp.slice(0, top);
  return Plot.plot({
    ...basePlot, marginLeft: 92, marginRight: 56, width: ancho(el), height: 24 * top + 50,
    x: { ...basePlot.x, label: tr("Peso medio en la nota (|SHAP|)", "Average weight in the score (|SHAP|)"), grid: true },
    y: { label: null, tickSize: 0, domain: d.map((x) => x.sensor) },
    marks: [
      Plot.barX(d, { y: "sensor", x: "importancia", fill: C.serie, rx: 3, insetTop: 4, insetBottom: 4, tip: true }),
      Plot.text(d, { y: "sensor", x: "importancia", text: (x: any) => dec(x.importancia, 4), dx: 6, textAnchor: "start", fill: C.texto }),
    ],
  });
}

/** Jitter determinista en [-0,38, 0,38] (sin aleatoriedad: la figura es idéntica en cada visita). */
const jitter = (i: number, j: number) => (((Math.sin(i * 12.9898 + j * 78.233) * 43758.5453) % 1 + 1) % 1 - 0.5) * 0.76;

function beeswarm(b: any, top: number, el: HTMLElement) {
  const sensores: string[] = b.sensores.slice(0, top);
  const puntos: { fila: number; sensor: string; shap: number; z: number }[] = [];
  sensores.forEach((s, j) => b.shap[j].forEach((v: number, i: number) => puntos.push({ fila: j + jitter(i, j), sensor: s, shap: v, z: b.z[j][i] })));
  const figura = Plot.plot({
    ...basePlot, marginLeft: 92, width: ancho(el), height: 24 * top + 50,
    x: { ...basePlot.x, label: tr("Empuje de cada lectura (→ más rara)", "Push of each reading (→ more unusual)"), grid: true },
    y: { label: null, tickSize: 0, domain: [top - 0.5, -0.5], ticks: sensores.map((_, k) => k), tickFormat: (k: number) => sensores[k] ?? "" },
    color: { type: "diverging", domain: [-3, 3], range: [NEG, POS], pivot: 0, clamp: true },
    marks: [
      Plot.ruleX([0], { stroke: C.eje }),
      Plot.dot(puntos, { y: "fila", x: "shap", fill: "z", r: 1.7, fillOpacity: 0.85 }),
    ],
  });
  const leyenda = h("div", { class: "leyenda-rampa" }, h("span", {}, tr("Lectura baja (z −3)", "Low reading (z −3)")),
    h("i", { style: `background:linear-gradient(90deg, ${NEG}, #5a6b7c, ${POS})` }), h("span", {}, tr("Lectura alta (z +3)", "High reading (z +3)")));
  return h("div", {}, figura, leyenda);
}

function cascada(sl: ShapLocal, id: number, n: number, el: HTMLElement) {
  const u = sl.unidades[String(id)];
  const c = u.contrib.slice(0, n);
  const resto = u.salida - sl.base - c.reduce((a, x) => a + x.contribucion, 0);
  let acum = sl.base;
  const filas = [...c, { sensor: tr(`Resto (${sl.n_sensores - n} sensores)`, `Rest (${sl.n_sensores - n} sensors)`), contribucion: resto, valor_z: NaN }].map((x) => {
    const ini = acum; acum += x.contribucion;
    return { etiqueta: x.sensor, ini, fin: acum, v: x.contribucion, z: x.valor_z };
  });
  const dominio = filas.map((f) => f.etiqueta);
  const xs = [sl.base, u.salida, ...filas.flatMap((f) => [f.ini, f.fin])];
  const pad = (Math.max(...xs) - Math.min(...xs)) * 0.18;
  return Plot.plot({
    ...basePlot, marginLeft: 150, width: ancho(el), height: 28 * filas.length + 70,
    x: { ...basePlot.x, label: tr("Salida del modelo (−profundidad media de aislamiento)", "Model output (−mean isolation depth)"), grid: true, domain: [Math.min(...xs) - pad, Math.max(...xs) + pad] },
    y: { label: null, tickSize: 0, domain: dominio },
    marks: [
      Plot.ruleX([sl.base], { stroke: C.azar, strokeDasharray: "4,4" }),
      Plot.ruleX([u.salida], { stroke: C.serie, strokeOpacity: 0.6 }),
      Plot.barX(filas, { y: "etiqueta", x1: "ini", x2: "fin", fill: (f: any) => (f.v >= 0 ? POS : NEG), insetTop: 5, insetBottom: 5, rx: 2,
        tip: true, title: (f: any) => `${f.etiqueta}\n${tr("Contribución", "Contribution")} ${f.v >= 0 ? "+" : ""}${dec(f.v, 3)}${Number.isFinite(f.z) ? `\nz = ${dec(f.z, 1)}` : ""}` }),
      Plot.text(filas, { y: "etiqueta", x: (f: any) => Math.max(f.ini, f.fin), text: (f: any) => `${f.v >= 0 ? "+" : ""}${dec(f.v, 3)}${Number.isFinite(f.z) ? ` · z ${dec(f.z, 1)}` : ""}`, dx: 6, textAnchor: "start", fill: C.texto }),
    ],
  });
}

export async function render(el: HTMLElement): Promise<void> {
  const [ex, sl, u] = await Promise.all([cargar<any>("explicabilidad"), cargar<ShapLocal>("shap_local"), cargar<Unidades>("unidades")]);
  const caso: number = ex.datos.caso;
  const muestra = new Set<number>(ex.datos.idx_muestra);
  const nAnom = u.anomalia.reduce((a, b) => a + b, 0);

  // SHAP global
  const selTop = h("select", { name: "top-global", "aria-label": tr("Sensores mostrados", "Sensors shown") }, ...[10, 15, 20].map((n) => h("option", n === 15 ? { value: String(n), selected: "" } : { value: String(n) }, `${n} ${tr("sensores", "sensors")}`)));
  const gImp = h("div"), gBee = h("div");
  const global = tarjeta(tr("Peso de cada sensor", "Weight of each sensor"), { emoji: "🎛️", sello: "recalculado",
    sub: tr(`¿Qué sensores pesaron más en la nota de rareza (SHAP)? Muestra del TFM: las ${entero(nAnom)} defectuosas y ${entero(muestra.size - nAnom)} correctas elegidas al azar con semilla fija (${entero(muestra.size)} unidades).`,
      `Which sensors weighed most in the unusualness score (SHAP). Thesis sample: the ${entero(nAnom)} defective units and ${entero(muestra.size - nAnom)} good ones picked at random with a fixed seed (${entero(muestra.size)} units).`) },
  h("div", { class: "filtros" }, selTop), rejilla(h("div", { class: "tarjeta-col mitad" }, h("h4", { class: "mini" }, tr("Peso medio", "Average weight")), gImp), h("div", { class: "tarjeta-col mitad" }, h("h4", { class: "mini" }, tr("Hacia dónde empuja", "Which way it pushes")), gBee)));
  const pintarGlobal = () => {
    const n = Number(selTop.value);
    gImp.replaceChildren(importancia(ex.datos.importancia, n, gImp));
    gBee.replaceChildren(beeswarm(ex.datos.beeswarm, n, gBee));
  };
  selTop.addEventListener("change", pintarGlobal);

  // SHAP local
  const opciones = u.orden.slice(0, 300).map((idx) => h("option", idx === caso ? { value: String(idx), selected: "" } : { value: String(idx) },
    `${tr("Unidad", "Unit")} ${u.id[idx]} · ${tr("nota", "score")} ${dec(u.score[idx], 4)} · ${NIVELES[u.nivel[idx] - 1].nombre}${u.anomalia[idx] ? tr(" · defectuosa", " · defective") : ""}`));
  const selUnidad = h("select", { name: "unidad-shap", "aria-label": tr("Unidad a explicar", "Unit to explain") }, ...opciones);
  const entrada = h("input", { name: "unidad-libre", type: "number", min: "0", max: String(u.id.length - 1), placeholder: tr(`u otra unidad (0–${entero(u.id.length - 1)})`, `or another unit (0–${entero(u.id.length - 1)})`), "aria-label": tr("Número de otra unidad", "Number of another unit") });
  const selN = h("select", { name: "top-local", "aria-label": tr("Contribuciones mostradas", "Contributions shown") }, ...[6, 8, 10, 12].map((n) => h("option", n === 12 ? { value: String(n), selected: "" } : { value: String(n) }, `${n} ${tr("contribuciones", "contributions")}`)));
  const cCascada = tarjeta(tr("Descomposición de la unidad", "Breakdown of the unit"), { ancho: "dos-tercios", emoji: "🕵️" });
  const cInforme = tarjeta(tr("Informe de inspección", "Inspection report"), { ancho: "tercio" });
  cInforme.classList.add("informe");
  const avisos = h("div");
  let actual = caso;
  const pintarLocal = async () => {
    const id = actual;
    const f = await consultaUnidad(id);
    const d = sl.unidades[String(id)];
    cCascada.querySelector("h3")!.lastChild!.textContent = enTitulo(tr(`Unidad ${id}: ¿qué sensores pesaron más?`, `Unit ${id}: which sensors weighed most?`));
    const n = Number(selN.value);
    [...cCascada.children].slice(1).forEach((c) => c.remove());
    cCascada.append(cascada(sl, id, n, cCascada),
      h("p", { class: "tarjeta-sub" }, tr(`Barras en celeste = empujan la nota hacia «rara»; en azul = hacia «normal». Técnicamente, SHAP descompone la profundidad media a la que los árboles aíslan la unidad (con signo cambiado). Valor base + contribuciones = ${dec(d.salida, 2)}, que equivale a una nota final de ${dec(d.puntuacion_final, 4)}. z = desviaciones típicas respecto a lo normal.`,
        `Light-blue bars push the score towards “unusual”; dark blue towards “normal”. Technically, SHAP breaks down the mean depth at which the trees isolate the unit (sign flipped). Base value + contributions = ${dec(d.salida, 2)}, equal to a final score of ${dec(d.puntuacion_final, 4)}. z = standard deviations from normal.`)));
    cInforme.replaceChildren(
      h("header", { class: "tarjeta-cab" }, h("h3", {}, enTitulo(tr("Informe de inspección", "Inspection report")))),
      h("p", { class: "informe-cab" }, h("strong", {}, `${tr("Unidad", "Unit")} ${id}`), " ", h("span", { class: `etiqueta-nivel n${f.nivel}` }, f.nombreNivel)),
      h("p", { class: "tarjeta-sub" }, tr(`Nota ${dec(f.score, 3)}. En SECOM: ${f.anomalia ? "defectuosa (Fail)" : "correcta (Pass)"}.`, `Score ${dec(f.score, 3)}. In SECOM: ${f.anomalia ? "defective (Fail)" : "good (Pass)"}.`)),
      h("ol", { class: "indicios" }, ...d.indicios.map((x: any) => h("li", {},
        h("b", {}, x.sensor), h("span", {}, `${tr(`valor ${x.sentido}`, `${SENTIDO_EN[x.sentido] ?? x.sentido} value`)} · ${x.desviaciones >= 0 ? "+" : ""}${dec(x.desviaciones, 1)} σ`), h("em", {}, `+${dec(x.contribucion, 3)}`)))),
      h("p", { class: "tarjeta-sub" }, tr("Empezar la revisión por estos sensores, en este orden.", "Start the inspection with these sensors, in this order.")));
    avisos.replaceChildren();
    if (!muestra.has(id)) avisos.append(nota(tr("Esta unidad no forma parte de la muestra SHAP del notebook. Su explicación se obtiene con el mismo explicador y el mismo modelo, aplicado a todas las unidades.", "This unit is not in the notebook’s SHAP sample. Its explanation comes from the same explainer and model, applied to every unit.")));
    if (id === caso) avisos.append(nota(tr(`Caso del TFM: la unidad ${caso} es la defectuosa real con la nota más alta de la muestra SHAP (nota ${dec(f.score, 4)}; el notebook imprimió ${dec(ex.datos.caso_score_notebook, 4)}). Sus tres sensores principales en el notebook fueron `, `Thesis case: unit ${caso} is the truly defective unit with the highest score in the SHAP sample (score ${dec(f.score, 4)}; the notebook printed ${dec(ex.datos.caso_score_notebook, 4)}). Its top three sensors in the notebook were `) + `${ex.datos.informe_caso.map((x: any) => `${x.sensor} (${x.desviaciones >= 0 ? "+" : ""}${dec(x.desviaciones, 1)} σ)`).join(", ")}.`));
  };
  selUnidad.addEventListener("change", () => { actual = Number(selUnidad.value); entrada.value = ""; pintarLocal(); });
  entrada.addEventListener("change", () => {
    const v = Number(entrada.value);
    if (Number.isInteger(v) && v >= 0 && v < u.id.length) { actual = v; pintarLocal(); }
  });
  selN.addEventListener("change", pintarLocal);

  const local = h("section", { class: "bloque" },
    h("h2", { class: "subtitulo" }, enTitulo(tr("Una unidad por dentro: ¿por qué es sospechosa?", "One unit up close: why is it suspicious?"))),
    h("div", { class: "filtros" }, selUnidad, entrada, selN),
    rejilla(cCascada, cInforme), avisos);

  el.append(global,
    nota(tr("El peso está muy repartido: ningún sensor manda solo. En unos sensores el riesgo sube con lecturas altas y en otros con lecturas bajas, así que una alarma por umbral en un solo sensor no captaría estos fallos.",
      "The weight is widely spread: no single sensor rules. In some sensors the risk rises with high readings and in others with low ones, so a single-sensor threshold alarm would not catch these faults.")),
    local);
  pintarGlobal();
  await pintarLocal();
}
