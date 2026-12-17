import type { NombreIcono } from "./iconos";
// Registro de las 8 etapas y de Método: metadatos, cifras clave de cabecera y contenido.
import { cargar, type FilaMetodo, type Procedencia } from "./datos";
import { dec, entero, pct } from "./formato";
import { tr } from "./idioma";
import type { Ruta } from "./rutas";

/** Cifra clave de la cabecera. `icono` fija el icono a mano; si falta, se elige por lo que dice la etiqueta. */
export interface Cifra { valor: string; etiqueta: string; icono?: NombreIcono; emoji?: string; detalle?: string; alerta?: boolean }
export interface Etapa {
  n: number;                    // 1–8; 9 = Método
  slug: string;
  titulo: string;
  conclusion: string;
  fondo: string;                // nombre base en public/media (sin extensión)
  icono: NombreIcono;           // icono de línea de la etapa (iconos.ts)
  procedencias: Procedencia[];
  cifras(): Promise<Cifra[]>;
  render(cuerpo: HTMLElement): Promise<void>;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
type J = any;
const d = <T = J>(n: Parameters<typeof cargar>[0]) => cargar<T>(n);
const motorDe = (det: J) => det.datos.resumen.find((r: J) => r.modelo === det.datos.motor);

// Cada etapa carga su contenido bajo demanda (un módulo por etapa).
const contenido = (cargarModulo: () => Promise<{ render: (el: HTMLElement) => Promise<void> }>) =>
  async (el: HTMLElement) => (await cargarModulo()).render(el);

export const ETAPAS: Etapa[] = [
  {
    n: 1, slug: "vision", icono: "vision", titulo: tr("Visión General", "Overview"), fondo: "fondo-1", procedencias: ["recalculado"],
    conclusion: tr("Una línea de producción, cientos de sensores y pocas unidades defectuosas: el reto es encontrarlas sin revisarlo todo.", "A production line, hundreds of sensors and few defective units: the challenge is to find them without inspecting everything."),
    async cifras() {
      const r = await d("resumen");
      const rt = r.datos.retrato;
      return [
        { emoji: "🏭", valor: entero(rt.unidades), etiqueta: tr("unidades fabricadas", "units manufactured") },
        { emoji: "⚠️", valor: tr(`1 de cada ${Math.round(1 / rt.prevalencia)}`, `1 in ${Math.round(1 / rt.prevalencia)}`),
          etiqueta: tr("salió defectuosa", "came out defective"), detalle: tr(`${entero(rt.anomalias)} unidades (${pct(rt.prevalencia, 1)})`, `${entero(rt.anomalias)} units (${pct(rt.prevalencia, 1)})`) },
        { emoji: "🎯", alerta: true, valor: pct(r.datos.detectadas_20, 0),
          etiqueta: tr("de las defectuosas, revisando solo 1 de cada 5", "of defective units, inspecting only 1 in 5"), detalle: tr("al azar sería el 20 %", "at random it would be 20%") },
      ];
    },
    render: contenido(() => import("./etapas/e1-vision")),
  },
  {
    n: 2, slug: "calidad", icono: "calidad", titulo: tr("Calidad", "Quality"), fondo: "fondo-2", procedencias: ["recalculado"],
    conclusion: tr("Antes de buscar fallos hay que limpiar los datos: solo se quedan los sensores que aportan información.",
      "Before looking for faults, the data must be cleaned: only the sensors that carry useful information stay."),
    async cifras() {
      const c = await d("calidad");
      const a = c.datos.auditoria, e = a.embudo;
      return [
        { emoji: "🎛️", alerta: true, valor: `${entero(e.iniciales)} → ${entero(e.finales)}`,
          etiqueta: tr("sensores que aportan información", "sensors that carry useful information"),
          detalle: tr("el resto estaba vacío, no cambiaba o repetía a otro", "the rest were empty, never changed or duplicated another") },
        { emoji: "📡", valor: entero(a.ausencias.sensores_criticos),
          etiqueta: tr("sensores descartados: les faltaba más de la mitad de los datos", "sensors dropped: over half their readings were missing"),
          detalle: tr(`más del ${pct(a.ausencias.umbral, 0)} de lecturas ausentes`, `over ${pct(a.ausencias.umbral, 0)} missing readings`) },
        { emoji: "👯", valor: entero(a.redundancia.pares_altos),
          etiqueta: tr("parejas de sensores que medían casi lo mismo", "sensor pairs that recorded almost the same thing"),
          detalle: tr(`correlación |r| > ${dec(a.redundancia.umbral, 2)}`, `correlation |r| > ${dec(a.redundancia.umbral, 2)}`) },
      ];
    },
    render: contenido(() => import("./etapas/e2-calidad")),
  },
  {
    n: 3, slug: "exploracion", icono: "exploracion", titulo: tr("Exploración", "Exploration"), fondo: "fondo-3",
    procedencias: ["recalculado", "historico", "anadida"],
    conclusion: tr("Las unidades defectuosas no forman un grupo aparte: se mezclan con las correctas.",
      "Defective units do not form a group of their own: they blend in with the good ones."),
    async cifras() {
      const x = await d("exploracion");
      const v = x.pca2.varianza as number[];
      const t = x.dbscan.tabla;
      const totalAnom = t.ruido.anomala + t.grupo.anomala;
      const grupos = entero(x.dbscan.grupos);
      return [
        { emoji: "🔍", alerta: true, valor: x.dbscan.grupos === 1 ? tr("1 grupo", "1 group") : tr(`${grupos} grupos`, `${grupos} groups`),
          etiqueta: tr("en el mapa: las defectuosas se mezclan con las correctas", "on the map: defective units blend in with good ones"),
          detalle: tr("agrupamiento por densidad (DBSCAN)", "density clustering (DBSCAN)") },
        { emoji: "⚠️", valor: tr(`${entero(t.ruido.anomala)} de ${entero(totalAnom)}`, `${entero(t.ruido.anomala)} of ${entero(totalAnom)}`),
          etiqueta: tr(`defectuosas quedan sueltas; las otras ${entero(t.grupo.anomala)} se esconden entre las correctas`,
            `defective units stand apart; the other ${entero(t.grupo.anomala)} hide among good ones`),
          detalle: tr("aisladas como «ruido» por DBSCAN", "isolated as “noise” by DBSCAN") },
        { emoji: "🗺️", valor: entero(x.anomalia.length),
          etiqueta: tr("unidades dibujadas en un mapa: cada punto es una unidad", "units drawn on a map: each dot is one unit"),
          detalle: tr(`2 ejes (PCA) que resumen el ${pct(v[0] + v[1], 1)} de la variación`, `2 axes (PCA) summarising ${pct(v[0] + v[1], 1)} of the variation`) },
      ];
    },
    render: contenido(() => import("./etapas/e3-exploracion")),
  },
  {
    n: 4, slug: "comparacion", icono: "comparacion", titulo: tr("Detección · Comparación", "Detection · Comparison"), fondo: "fondo-4",
    procedencias: ["recalculado", "historico"],
    conclusion: tr("Se probaron cuatro modelos que buscan lo raro; Isolation Forest fue el que mejor ordenó las defectuosas.",
      "Four models that look for the unusual were tested; Isolation Forest ranked defective units best."),
    async cifras() {
      const det = await d("deteccion");
      const m = motorDe(det);
      return [
        { emoji: "🥇", alerta: true, valor: m.modelo,
          etiqueta: tr("el modelo que mejor ordenó las defectuosas: es el que usa SIDPA", "the model that ranked defective units best: SIDPA uses it"),
          detalle: tr(`PR-AUC ${dec(m.pr_m, 3)}, media de ${m.n} pruebas`, `PR-AUC ${dec(m.pr_m, 3)}, average of ${m.n} runs`) },
        { emoji: "🎯", valor: `${dec(m.pr_m / det.datos.linea_base_pr_auc, 1)} ×`,
          etiqueta: tr("mejor que una lista hecha al azar", "better than a random list"),
          detalle: tr(`PR-AUC frente al ${dec(det.datos.linea_base_pr_auc, 3)} del azar`, `PR-AUC against ${dec(det.datos.linea_base_pr_auc, 3)} for chance`) },
        { emoji: "🏁", valor: entero(det.datos.resumen.length),
          etiqueta: tr("modelos probados para encontrar lo raro", "models tested to find the unusual"),
          detalle: tr("validación cruzada 5 × 3, sin usar las etiquetas", "5 × 3 cross-validation, without using labels") },
      ];
    },
    render: contenido(() => import("./etapas/e4-comparacion")),
  },
  {
    n: 5, slug: "puntuacion", icono: "puntuacion", titulo: tr("Detección · Puntuación", "Detection · Scoring"), fondo: "fondo-5", procedencias: ["recalculado"],
    conclusion: tr("Cada unidad recibe una nota de rareza y la lista se ordena de la más rara a la más normal.",
      "Each unit gets an unusualness score and the list is sorted from most to least unusual."),
    async cifras() {
      const [det, u, p] = await Promise.all([d("deteccion"), d<J>("unidades"), d("priorizacion")]);
      const i = u.orden[0];
      const fallo = u.anomalia[i] === 1;
      return [
        { emoji: "🥇", alerta: true, valor: tr(`Unidad ${u.id[i]}`, `Unit ${u.id[i]}`),
          etiqueta: fallo ? tr("la primera de la lista, y de verdad era defectuosa", "first on the list, and it really was defective")
            : tr("la primera de la lista: la más fuera de lo común", "first on the list: the most unusual"),
          detalle: tr(`nota de rareza ${dec(u.score[i], 3)}, la más alta`, `unusualness score ${dec(u.score[i], 3)}, the highest`) },
        { emoji: "🌡️", valor: entero(u.id.length),
          etiqueta: tr("unidades con su nota de rareza, de la más rara a la más normal", "units with an unusualness score, from most to least unusual"),
          detalle: tr(`calculada por ${det.datos.motor}`, `computed by ${det.datos.motor}`) },
        { emoji: "🚦", valor: tr(`${p.datos.niveles.length} niveles`, `${p.datos.niveles.length} levels`),
          etiqueta: tr("Crítico, Alto, Vigilancia y Normal: por dónde empezar a revisar", "Critical, High, Watch and Normal: where to start inspecting"),
          detalle: tr("se detallan en Priorización", "detailed in Prioritisation") },
      ];
    },
    render: contenido(() => import("./etapas/e5-puntuacion")),
  },
  {
    n: 6, slug: "explicabilidad", icono: "explicabilidad", titulo: tr("Explicabilidad", "Explainability"), fondo: "fondo-6", procedencias: ["recalculado"],
    conclusion: tr("Cada aviso viene con su porqué: qué sensores pesaron más y cuánto se apartaron de lo normal.", "Every alert comes with its why: which sensors weighed most and how far they strayed from normal."),
    async cifras() {
      const e = await d("explicabilidad");
      const imp = e.datos.importancia[0];
      return [
        { emoji: "🎛️", valor: imp.sensor, etiqueta: tr("el sensor que más pesó de media", "the sensor that weighed most on average") },
        { emoji: "🔎", valor: entero(e.datos.importancia.length), etiqueta: tr("sensores con su peso calculado", "sensors with their weight computed"), detalle: "SHAP" },
        { emoji: "🕵️", alerta: true, valor: tr(`Unidad ${e.datos.caso}`, `Unit ${e.datos.caso}`), etiqueta: tr("el caso analizado en el TFM: era defectuosa", "the case analysed in the thesis: it was defective") },
      ];
    },
    render: contenido(() => import("./etapas/e6-explicabilidad")),
  },
  {
    n: 7, slug: "priorizacion", icono: "priorizacion", titulo: tr("Priorización", "Prioritisation"), fondo: "fondo-7", procedencias: ["recalculado"],
    conclusion: tr("Cuatro niveles de prioridad convierten la nota en una cola de inspección.", "Four priority levels turn the score into an inspection queue."),
    async cifras() {
      const p = await d("priorizacion");
      const c = p.datos.niveles[0];
      return [
        { emoji: "🚨", alerta: true, valor: tr(`1 de cada ${Math.round(1 / c.tasa_anomalia)}`, `1 in ${Math.round(1 / c.tasa_anomalia)}`),
          etiqueta: tr("era defectuosa en el nivel Crítico", "was defective in the Critical level"), detalle: pct(c.tasa_anomalia, 1) },
        { emoji: "📈", valor: `${dec(c.lift, 1)} ×`, etiqueta: tr("más que la media de la fábrica", "more than the factory average") },
        { emoji: "🚦", valor: entero(c.unidades), etiqueta: tr("unidades en el nivel Crítico, las primeras a revisar", "units in the Critical level, the first to inspect") },
      ];
    },
    render: contenido(() => import("./etapas/e7-priorizacion")),
  },
  {
    n: 8, slug: "simulador", icono: "simulador", titulo: tr("Simulador", "Simulator"), fondo: "fondo-8", procedencias: ["simulacion"],
    conclusion: tr("Elige cuánto revisar y cuánto cuesta que se escape una defectuosa: SIDPA calcula lo más rentable.", "Choose how much to inspect and what an escaped defect costs: SIDPA works out the best option."),
    async cifras() {
      const [r, s] = await Promise.all([d("resumen"), d("simulador")]);
      return [
        { emoji: "🎯", alerta: true, valor: pct(r.datos.detectadas_20, 0), etiqueta: tr("de las defectuosas, revisando el 20 %", "of defective units, inspecting 20%") },
        { emoji: "💰", valor: `${entero(s.coste_inspeccion)} : ${entero(s.coste_escape)}`, etiqueta: tr("coste de revisar : coste de que se escape (TFM)", "cost to inspect : cost of an escape (thesis)") },
        { emoji: "🎲", valor: entero(s.n_simulaciones), etiqueta: tr("selecciones al azar para comparar", "random picks to compare against") },
      ];
    },
    render: contenido(() => import("./etapas/e8-simulador")),
  },
  {
    n: 9, slug: "metodo", icono: "metodo", titulo: tr("Método", "Method"), fondo: "fondo-metodo", procedencias: ["recalculado"],
    conclusion: tr("Cada cifra de esta demo se contrasta, una a una, con el notebook original del TFM.", "Every figure in this demo is checked, one by one, against the thesis’s original notebook."),
    async cifras() {
      const m = await d<{ datos: FilaMetodo[] }>("metodo");
      const ok = m.datos.filter((f) => f.coincide).length;
      return [
        { emoji: "✅", alerta: true, valor: tr(`${ok} de ${m.datos.length}`, `${ok} of ${m.datos.length}`), etiqueta: tr("cifras que coinciden con el notebook", "figures that match the notebook") },
        { emoji: "🗄️", valor: "SECOM", etiqueta: tr("conjunto de datos público (UCI)", "public dataset (UCI)") },
        { emoji: "🔁", valor: "5 × 3", etiqueta: tr("validación cruzada estratificada", "stratified cross-validation") },
      ];
    },
    render: contenido(() => import("./etapas/metodo")),
  },
];

export function etapaDeRuta(r: Ruta): Etapa | undefined {
  if (r.tipo === "etapa") return ETAPAS[r.n - 1];
  if (r.tipo === "metodo") return ETAPAS[8];
  return undefined;
}
