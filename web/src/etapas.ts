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
    n: 1, slug: "vision", icono: "vision", titulo: "Visión General", fondo: "fondo-1", procedencias: ["recalculado"],
    conclusion: "Una línea de producción, cientos de sensores y pocas anomalías: el reto es encontrarlas sin inspeccionarlo todo.",
    async cifras() {
      const r = await d("resumen");
      const rt = r.datos.retrato;
      return [
        { valor: entero(rt.unidades), etiqueta: "unidades fabricadas" },
        { valor: entero(rt.anomalias), etiqueta: `anomalías reales (${pct(rt.prevalencia, 1)})` },
        { valor: pct(r.datos.detectadas_20, 0), etiqueta: "de las anomalías, inspeccionando el 20 %" },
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
    n: 6, slug: "explicabilidad", icono: "explicabilidad", titulo: "Explicabilidad", fondo: "fondo-6", procedencias: ["recalculado"],
    conclusion: "SHAP explica cada alerta: qué sensores la empujan y cuánto se desvían de lo normal.",
    async cifras() {
      const e = await d("explicabilidad");
      const imp = e.datos.importancia[0];
      return [
        { valor: imp.sensor, etiqueta: "sensor con más influencia media" },
        { valor: entero(e.datos.importancia.length), etiqueta: "sensores explicados" },
        { valor: `Unidad ${e.datos.caso}`, etiqueta: "caso analizado en el TFM" },
      ];
    },
    render: contenido(() => import("./etapas/e6-explicabilidad")),
  },
  {
    n: 7, slug: "priorizacion", icono: "priorizacion", titulo: "Priorización", fondo: "fondo-7", procedencias: ["recalculado"],
    conclusion: "Cuatro niveles de prioridad convierten la puntuación en una cola de inspección.",
    async cifras() {
      const p = await d("priorizacion");
      const c = p.datos.niveles[0];
      return [
        { valor: entero(c.unidades), etiqueta: "unidades en nivel Crítico" },
        { valor: pct(c.tasa_anomalia, 1), etiqueta: "tasa de anomalía en Crítico" },
        { valor: `${dec(c.lift, 1)} ×`, etiqueta: "la tasa media" },
      ];
    },
    render: contenido(() => import("./etapas/e7-priorizacion")),
  },
  {
    n: 8, slug: "simulador", icono: "simulador", titulo: "Simulador", fondo: "fondo-8", procedencias: ["simulacion"],
    conclusion: "Elige cuánto inspeccionar y cuánto cuesta un escape: SIDPA calcula la política óptima.",
    async cifras() {
      const [r, s] = await Promise.all([d("resumen"), d("simulador")]);
      return [
        { valor: pct(r.datos.detectadas_20, 0), etiqueta: "detectadas al 20 % inspeccionado" },
        { valor: `${entero(s.coste_inspeccion)} : ${entero(s.coste_escape)}`, etiqueta: "coste inspección : escape del TFM" },
        { valor: entero(s.n_simulaciones), etiqueta: "selecciones aleatorias de referencia" },
      ];
    },
    render: contenido(() => import("./etapas/e8-simulador")),
  },
  {
    n: 9, slug: "metodo", icono: "metodo", titulo: "Método", fondo: "fondo-metodo", procedencias: ["recalculado"],
    conclusion: "Cada cifra de esta demo se contrasta, una a una, con el notebook original del TFM.",
    async cifras() {
      const m = await d<{ datos: FilaMetodo[] }>("metodo");
      const ok = m.datos.filter((f) => f.coincide).length;
      return [
        { valor: `${ok} de ${m.datos.length}`, etiqueta: "indicadores que coinciden" },
        { valor: "SECOM", etiqueta: "conjunto de datos (UCI)" },
        { valor: "5 × 3", etiqueta: "validación cruzada estratificada" },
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
