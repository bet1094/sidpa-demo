import type { NombreIcono } from "./iconos";
// Registro de las 8 etapas y de Método: metadatos, cifras clave de cabecera y contenido.
import { cargar, type FilaMetodo, type Procedencia } from "./datos";
import { dec, entero, pct } from "./formato";
import type { Ruta } from "./rutas";

/** Cifra clave de la cabecera. `icono` fija el icono a mano; si falta, se elige por lo que dice la etiqueta. */
export interface Cifra { valor: string; etiqueta: string; icono?: NombreIcono }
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
    n: 2, slug: "calidad", icono: "calidad", titulo: "Calidad", fondo: "fondo-2", procedencias: ["recalculado"],
    conclusion: "Antes de modelar hay que depurar: solo se quedan los sensores fiables, variables y no redundantes.",
    async cifras() {
      const c = await d("calidad");
      const e = c.datos.auditoria.embudo;
      return [
        { valor: `${entero(e.iniciales)} → ${entero(e.finales)}`, etiqueta: "sensores tras la depuración" },
        { valor: entero(c.datos.auditoria.ausencias.sensores_criticos), etiqueta: "con exceso de ausencias" },
        { valor: entero(c.datos.auditoria.redundancia.pares_altos), etiqueta: "pares de sensores redundantes" },
      ];
    },
    render: contenido(() => import("./etapas/e2-calidad")),
  },
  {
    n: 3, slug: "exploracion", icono: "exploracion", titulo: "Exploración", fondo: "fondo-3",
    procedencias: ["recalculado", "historico", "anadida"],
    conclusion: "Las anomalías no forman grupos propios: se mezclan con las unidades normales.",
    async cifras() {
      const x = await d("exploracion");
      const v = x.pca2.varianza as number[];
      const t = x.dbscan.tabla;
      const totalAnom = t.ruido.anomala + t.grupo.anomala;
      return [
        { valor: pct(v[0] + v[1], 1), etiqueta: "de varianza en dos componentes" },
        { valor: entero(x.dbscan.grupos), etiqueta: "grupo encontrado por DBSCAN" },
        { valor: `${entero(t.ruido.anomala)} de ${entero(totalAnom)}`, etiqueta: "anomalías aisladas como ruido" },
      ];
    },
    render: contenido(() => import("./etapas/e3-exploracion")),
  },
  {
    n: 4, slug: "comparacion", icono: "comparacion", titulo: "Detección · Comparación", fondo: "fondo-4",
    procedencias: ["recalculado", "historico"],
    conclusion: "Cuatro detectores no supervisados compiten en validación cruzada a la prevalencia real.",
    async cifras() {
      const det = await d("deteccion");
      const m = motorDe(det);
      return [
        { valor: entero(det.datos.resumen.length), etiqueta: "detectores comparados" },
        { valor: dec(m.pr_m, 3), etiqueta: `PR-AUC de ${m.modelo}` },
        { valor: `${dec(m.pr_m / det.datos.linea_base_pr_auc, 1)} ×`, etiqueta: "la línea base del azar" },
      ];
    },
    render: contenido(() => import("./etapas/e4-comparacion")),
  },
  {
    n: 5, slug: "puntuacion", icono: "puntuacion", titulo: "Detección · Puntuación", fondo: "fondo-5", procedencias: ["recalculado"],
    conclusion: "El motor asigna a cada unidad una puntuación de anomalía y las ordena de más a menos sospechosa.",
    async cifras() {
      const det = await d("deteccion");
      const u = await d<J>("unidades");
      const top = u.score[u.orden[0]];
      return [
        { valor: det.datos.motor, etiqueta: "motor de puntuación" },
        { valor: entero(u.id.length), etiqueta: "unidades puntuadas" },
        { valor: dec(top, 4), etiqueta: "puntuación más alta" },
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
