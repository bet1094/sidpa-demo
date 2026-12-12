import * as Plot from "@observablehq/plot";
import { cargar, type ShapLocal, type Unidades } from "../datos";
import { dec, entero, enTitulo } from "../formato";
import { h, nota, rejilla, tarjeta } from "../graficos/comunes";
import { basePlot, C, NIVELES } from "../graficos/tema";
import { consultaUnidad } from "./e5-puntuacion";

/* eslint-disable @typescript-eslint/no-explicit-any */
const ancho = (el: HTMLElement) => Math.max(300, Math.min(920, el.clientWidth - 8 || 560));
const POS = "#F2A14C", NEG = "#7FD8FF";

function importancia(imp: any[], top: number, el: HTMLElement) {
  const d = imp.slice(0, top);
  return Plot.plot({
    ...basePlot, marginLeft: 92, marginRight: 56, width: ancho(el), height: 24 * top + 50,
    x: { ...basePlot.x, label: "Importancia media |SHAP|", grid: true },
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
    x: { ...basePlot.x, label: "Contribución SHAP (→ más anómala)", grid: true },
    y: { label: null, tickSize: 0, domain: [top - 0.5, -0.5], ticks: sensores.map((_, k) => k), tickFormat: (k: number) => sensores[k] ?? "" },
    color: { type: "diverging", domain: [-3, 3], range: [NEG, POS], pivot: 0, clamp: true },
    marks: [
      Plot.ruleX([0], { stroke: C.eje }),
      Plot.dot(puntos, { y: "fila", x: "shap", fill: "z", r: 1.7, fillOpacity: 0.85 }),
    ],
  });
  const leyenda = h("div", { class: "leyenda-rampa" }, h("span", {}, "Valor bajo (z −3)"),
    h("i", { style: `background:linear-gradient(90deg, ${NEG}, #5a6b7c, ${POS})` }), h("span", {}, "Valor alto (z +3)"));
  return h("div", {}, figura, leyenda);
}

function cascada(sl: ShapLocal, id: number, n: number, el: HTMLElement) {
  const u = sl.unidades[String(id)];
  const c = u.contrib.slice(0, n);
  const resto = u.salida - sl.base - c.reduce((a, x) => a + x.contribucion, 0);
  let acum = sl.base;
  const filas = [...c, { sensor: `Resto (${sl.n_sensores - n} sensores)`, contribucion: resto, valor_z: NaN }].map((x) => {
    const ini = acum; acum += x.contribucion;
    return { etiqueta: x.sensor, ini, fin: acum, v: x.contribucion, z: x.valor_z };
  });
  const dominio = filas.map((f) => f.etiqueta);
  const xs = [sl.base, u.salida, ...filas.flatMap((f) => [f.ini, f.fin])];
  const pad = (Math.max(...xs) - Math.min(...xs)) * 0.18;
  return Plot.plot({
    ...basePlot, marginLeft: 150, width: ancho(el), height: 28 * filas.length + 70,
    x: { ...basePlot.x, label: "Salida del modelo (−profundidad media de aislamiento)", grid: true, domain: [Math.min(...xs) - pad, Math.max(...xs) + pad] },
    y: { label: null, tickSize: 0, domain: dominio },
    marks: [
      Plot.ruleX([sl.base], { stroke: C.azar, strokeDasharray: "4,4" }),
      Plot.ruleX([u.salida], { stroke: C.serie, strokeOpacity: 0.6 }),
      Plot.barX(filas, { y: "etiqueta", x1: "ini", x2: "fin", fill: (f: any) => (f.v >= 0 ? POS : NEG), insetTop: 5, insetBottom: 5, rx: 2,
        tip: true, title: (f: any) => `${f.etiqueta}\nContribución ${f.v >= 0 ? "+" : ""}${dec(f.v, 3)}${Number.isFinite(f.z) ? `\nz = ${dec(f.z, 1)}` : ""}` }),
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
  const selTop = h("select", { name: "top-global", "aria-label": "Sensores mostrados" }, ...[10, 15, 20].map((n) => h("option", n === 15 ? { value: String(n), selected: "" } : { value: String(n) }, `${n} sensores`)));
  const gImp = h("div"), gBee = h("div");
  const global = tarjeta("SHAP global: qué sensores caracterizan las anomalías", { sello: "recalculado",
    sub: `Muestra del TFM: las ${entero(nAnom)} anomalías y ${entero(muestra.size - nAnom)} unidades normales elegidas al azar con semilla fija (${entero(muestra.size)} unidades).` },
  h("div", { class: "filtros" }, selTop), rejilla(h("div", { class: "tarjeta-col mitad" }, h("h4", { class: "mini" }, "Importancia media"), gImp), h("div", { class: "tarjeta-col mitad" }, h("h4", { class: "mini" }, "Dirección del efecto"), gBee)));
  const pintarGlobal = () => {
    const n = Number(selTop.value);
    gImp.replaceChildren(importancia(ex.datos.importancia, n, gImp));
    gBee.replaceChildren(beeswarm(ex.datos.beeswarm, n, gBee));
  };
  selTop.addEventListener("change", pintarGlobal);

  // SHAP local
  const opciones = u.orden.slice(0, 300).map((idx) => h("option", idx === caso ? { value: String(idx), selected: "" } : { value: String(idx) },
    `Unidad ${u.id[idx]} · score ${dec(u.score[idx], 4)} · ${NIVELES[u.nivel[idx] - 1].nombre}${u.anomalia[idx] ? " · Fail real" : ""}`));
  const selUnidad = h("select", { name: "unidad-shap", "aria-label": "Unidad a explicar" }, ...opciones);
  const entrada = h("input", { name: "unidad-libre", type: "number", min: "0", max: String(u.id.length - 1), placeholder: `u otra unidad (0–${entero(u.id.length - 1)})`, "aria-label": "Número de otra unidad" });
  const selN = h("select", { name: "top-local", "aria-label": "Contribuciones mostradas" }, ...[6, 8, 10, 12].map((n) => h("option", n === 12 ? { value: String(n), selected: "" } : { value: String(n) }, `${n} contribuciones`)));
  const cCascada = tarjeta("Descomposición de la unidad", { ancho: "dos-tercios" });
  const cInforme = tarjeta("Informe de inspección", { ancho: "tercio" });
  cInforme.classList.add("informe");
  const avisos = h("div");
  let actual = caso;
  const pintarLocal = async () => {
    const id = actual;
    const f = await consultaUnidad(id);
    const d = sl.unidades[String(id)];
    cCascada.querySelector("h3")!.textContent = enTitulo(`Descomposición de la unidad ${id}`);
    const n = Number(selN.value);
    [...cCascada.children].slice(1).forEach((c) => c.remove());
    cCascada.append(cascada(sl, id, n, cCascada),
      h("p", { class: "tarjeta-sub" }, `SHAP descompone la profundidad media a la que los árboles aíslan la unidad (con signo cambiado: cuanto menos profunda, más anómala). Valor base + contribuciones = ${dec(d.salida, 2)}, que equivale a una puntuación del modelo final de ${dec(d.puntuacion_final, 4)}. z = desviaciones típicas respecto al comportamiento normal.`));
    cInforme.replaceChildren(
      h("header", { class: "tarjeta-cab" }, h("h3", {}, "Informe de Inspección")),
      h("p", { class: "informe-cab" }, h("strong", {}, `Unidad ${id}`), " ", h("span", { class: `etiqueta-nivel n${f.nivel}` }, f.nombreNivel)),
      h("p", { class: "tarjeta-sub" }, `Puntuación ${dec(f.score, 3)}. Clase real en SECOM: ${f.anomalia ? "Anómala (Fail)" : "Normal (Pass)"}.`),
      h("ol", { class: "indicios" }, ...d.indicios.map((x: any) => h("li", {},
        h("b", {}, x.sensor), h("span", {}, `valor ${x.sentido} · ${x.desviaciones >= 0 ? "+" : ""}${dec(x.desviaciones, 1)} σ`), h("em", {}, `+${dec(x.contribucion, 3)}`)))),
      h("p", { class: "tarjeta-sub" }, "Iniciar la revisión por los sensores indicados, en el orden señalado."));
    avisos.replaceChildren();
    if (!muestra.has(id)) avisos.append(nota("Esta unidad no forma parte de la muestra SHAP del notebook. Su explicación se obtiene con el mismo explicador y el mismo modelo, aplicado a todas las unidades."));
    if (id === caso) avisos.append(nota(`Caso del TFM: la unidad ${caso} es la anomalía real con mayor puntuación de la muestra SHAP (puntuación ${dec(f.score, 4)}; el notebook imprimió ${dec(ex.datos.caso_score_notebook, 4)}). Sus tres indicios principales en el notebook fueron ${ex.datos.informe_caso.map((x: any) => `${x.sensor} (${x.desviaciones >= 0 ? "+" : ""}${dec(x.desviaciones, 1)} σ)`).join(", ")}.`));
  };
  selUnidad.addEventListener("change", () => { actual = Number(selUnidad.value); entrada.value = ""; pintarLocal(); });
  entrada.addEventListener("change", () => {
    const v = Number(entrada.value);
    if (Number.isInteger(v) && v >= 0 && v < u.id.length) { actual = v; pintarLocal(); }
  });
  selN.addEventListener("change", pintarLocal);

  const local = h("section", { class: "bloque" },
    h("h2", { class: "subtitulo" }, "SHAP Local: Por Qué una Unidad Concreta Es Sospechosa"),
    h("div", { class: "filtros" }, selUnidad, entrada, selN),
    rejilla(cCascada, cInforme), avisos);

  el.append(global,
    nota("La contribución está muy repartida: ningún sensor domina. En unos sensores el riesgo sube con valores altos y en otros con valores bajos, por lo que un sistema de alarmas por umbral univariante no captaría estas anomalías."),
    local);
  pintarGlobal();
  await pintarLocal();
}
