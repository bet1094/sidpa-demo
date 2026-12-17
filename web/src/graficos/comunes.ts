import { icono, type NombreIcono } from "../iconos";
import { pintarKpi } from "../kpi";
import { enTitulo } from "../formato";
// Piezas comunes de las secciones: tarjetas, lectura de cifras, tablas y gráficos.
import * as Plot from "@observablehq/plot";
import type { Procedencia } from "../datos";
import { dec, entero, pct } from "../formato";
import { SELLOS } from "../textos";
import { basePlot, C, colorNivel, NIVELES } from "./tema";
import { tr } from "../idioma";

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, ...hijos: (Node | string | null | undefined)[]) {
  const x = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") x.className = v; else x.setAttribute(k, v);
  }
  hijos.forEach((c) => c != null && x.append(c));
  return x;
}

export function sello(p: Procedencia) {
  return h("span", { class: "sello", "data-p": p }, SELLOS[p]);
}

/** Tarjeta de cristal con título, subtítulo opcional y sello. */
export function tarjeta(titulo: string, opciones: { sub?: string; sello?: Procedencia; ancho?: "completo" | "mitad" | "tercio" | "dos-tercios"; icono?: NombreIcono; emoji?: string } = {}, ...hijos: Node[]) {
  const h3 = h("h3", {}, enTitulo(titulo));
  if (opciones.icono) h3.prepend(icono(opciones.icono));
  if (opciones.emoji) h3.prepend(h("span", { class: "emoji-titulo", "aria-hidden": "true" }, opciones.emoji));
  const cab = h("header", { class: "tarjeta-cab" }, h3, opciones.sello ? sello(opciones.sello) : null);
  return h("section", { class: `tarjeta ${opciones.ancho ?? "completo"}` }, cab,
    opciones.sub ? h("p", { class: "tarjeta-sub" }, opciones.sub) : null, ...hijos);
}

export function rejilla(...hijos: Node[]) { return h("div", { class: "rejilla" }, ...hijos); }

/** Fila de lectura rápida: cifra grande + explicación. `alerta` marca el hallazgo en celeste. */
export function lectura(items: { valor: string; texto: string; alerta?: boolean; icono?: NombreIcono; emoji?: string; detalle?: string }[]) {
  return h("div", { class: "lectura" }, ...items.map((i) => pintarKpi({ ...i, etiqueta: i.texto }, "lectura")));
}

export function nota(html: string) {
  const p = h("p", { class: "nota" });
  p.innerHTML = html;
  return p;
}

export function tablaSobria(cabecera: string[], filas: (string | Node)[][], opciones: { numericas?: number[] } = {}) {
  const num = new Set(opciones.numericas ?? []);
  return h("div", { class: "tabla-envoltura" }, h("table", { class: "tabla" },
    h("thead", {}, h("tr", {}, ...cabecera.map((c, i) => h("th", num.has(i) ? { class: "col-num" } : {}, c)))),
    h("tbody", {}, ...filas.map((f) => h("tr", {}, ...f.map((c, i) => h("td", num.has(i) ? { class: "col-num" } : {}, c)))))));
}

const ancho = (el?: HTMLElement) => Math.max(320, Math.min(920, (el?.clientWidth || 640) - 8));

/** Curva de ganancia: SIDPA frente al azar (diagonal), con corte opcional y banda de azar simulada. */
export function grafGanancia(curva: { frac_inspeccionada: number; frac_detectada: number }[],
  o: { corte?: number; banda?: { media: number[]; q_inf: number[]; q_sup: number[] }; alto?: number; contenedor?: HTMLElement } = {}) {
  const n = curva.length;
  const marcas: Plot.Markish[] = [];
  if (o.banda) {
    const b = o.banda.q_inf.map((q, i) => ({ x: (i + 1) / n, lo: q, hi: o.banda!.q_sup[i] }));
    marcas.push(Plot.areaY(b, { x: "x", y1: "lo", y2: "hi", fill: C.azar, fillOpacity: 0.18 }));
  }
  marcas.push(
    Plot.line([[0, 0], [1, 1]], { stroke: C.azar, strokeDasharray: "4,4", strokeWidth: 1.5 }),
    Plot.line(curva, { x: "frac_inspeccionada", y: "frac_detectada", stroke: C.serie, strokeWidth: 2 }),
    Plot.text([[0.97, 0.9]], { text: ["Azar"], fill: C.suave, textAnchor: "end", dy: 22 }),
  );
  if (o.corte !== undefined) {
    const i = Math.min(n - 1, Math.max(0, Math.round(o.corte * n) - 1));
    const p = curva[i];
    marcas.push(
      Plot.ruleX([o.corte], { stroke: C.suave, strokeOpacity: 0.5 }),
      Plot.dot([p], { x: "frac_inspeccionada", y: "frac_detectada", r: 5, fill: C.serie, stroke: C.superficie, strokeWidth: 2 }),
      Plot.text([p], { x: "frac_inspeccionada", y: "frac_detectada", text: () => `${pct(p.frac_detectada, 0)} detectadas`, dx: 10, textAnchor: "start", fill: C.texto, fontWeight: 600 }),
    );
  }
  marcas.push(Plot.tip(curva, Plot.pointerX({ x: "frac_inspeccionada", y: "frac_detectada",
    title: (d: { frac_inspeccionada: number; frac_detectada: number }) => `${tr("Revisado", "Inspected")} ${pct(d.frac_inspeccionada, 1)}\n${tr("Encontradas", "Found")} ${pct(d.frac_detectada, 1)}` })));
  return Plot.plot({
    ...basePlot, width: ancho(o.contenedor), height: o.alto ?? 380,
    x: { ...basePlot.x, label: tr("Unidades revisadas", "Units inspected"), tickFormat: (v: number) => pct(v, 0), domain: [0, 1] },
    y: { ...basePlot.y, label: tr("Defectuosas encontradas", "Defective found"), tickFormat: (v: number) => pct(v, 0), domain: [0, 1] },
    marks: marcas,
  });
}

/** Barras horizontales con etiqueta de valor al final. */
export function grafBarrasH(filas: { etiqueta: string; valor: number; color?: string; texto?: string }[], o: { alto?: number; contenedor?: HTMLElement; formato?: (v: number) => string } = {}) {
  const f = o.formato ?? ((v: number) => dec(v, 1));
  return Plot.plot({
    ...basePlot, marginLeft: 110, marginRight: 70, width: ancho(o.contenedor), height: o.alto ?? 28 * filas.length + 40,
    x: { axis: null }, y: { label: null, tickSize: 0, domain: filas.map((d) => d.etiqueta) },
    marks: [
      Plot.barX(filas, { y: "etiqueta", x: "valor", fill: (d: { color?: string }) => d.color ?? C.serie, rx: 4, insetTop: 4, insetBottom: 4 }),
      Plot.text(filas, { y: "etiqueta", x: "valor", text: (d: { valor: number; texto?: string }) => d.texto ?? f(d.valor), dx: 8, textAnchor: "start", fill: C.texto }),
    ],
  });
}

/** Embudo de depuración como barras horizontales decrecientes. */
export function grafEmbudo(etapas: { etiqueta: string; valor: number }[], contenedor?: HTMLElement) {
  return grafBarrasH(etapas.map((e, i) => ({ ...e, color: i === etapas.length - 1 ? C.serie : "rgba(127,216,255,.35)" })),
    { contenedor, formato: (v) => entero(v) });
}

/** Histograma a partir de conteos y bordes ya calculados. */
export function grafHistograma(conteos: number[], bordes: number[], o: { umbral?: number; etiquetaX: string; contenedor?: HTMLElement; log?: boolean }) {
  const datos = conteos.map((c, i) => ({ x1: bordes[i], x2: bordes[i + 1], c }));
  const marcas: Plot.Markish[] = [
    Plot.rectY(datos, { x1: "x1", x2: "x2", y: "c", fill: (d: { x1: number }) => (o.umbral !== undefined && d.x1 >= o.umbral ? C.serie : C.secundario), insetLeft: 1, insetRight: 1 }),
    Plot.tip(datos, Plot.pointerX({ x1: "x1", x2: "x2", y: "c", title: (d: { x1: number; x2: number; c: number }) => `${dec(d.x1, 2)} – ${dec(d.x2, 2)}\n${entero(d.c)}` })),
  ];
  if (o.umbral !== undefined) marcas.push(Plot.ruleX([o.umbral], { stroke: "#5FD0FF", strokeDasharray: "3,3" }));
  return Plot.plot({
    ...basePlot, width: ancho(o.contenedor), height: 280,
    x: { ...basePlot.x, label: o.etiquetaX },
    y: { ...basePlot.y, label: null, type: o.log ? "symlog" : "linear" },
    marks: marcas,
  });
}

/** Distribución de niveles: barras con el nombre y el recuento de cada nivel. */
export function grafNiveles(niveles: { nivel: string; unidades: number; tasa_anomalia: number }[], contenedor?: HTMLElement) {
  return grafBarrasH(niveles.map((n, i) => ({
    etiqueta: NIVELES[i].nombre, valor: n.unidades, color: NIVELES[i].color,
    texto: tr(`${entero(n.unidades)} · ${pct(n.tasa_anomalia, 1)} defectuosas`, `${entero(n.unidades)} · ${pct(n.tasa_anomalia, 1)} defective`),
  })), { contenedor, alto: 170 });
}

/**
 * Matriz de unidades en orden de cola: una celda por unidad, color = nivel, anillo = anomalía real.
 * `corte` atenúa las unidades fuera de la inspección.
 */
export function matrizUnidades(u: { orden: number[]; nivel: number[]; anomalia: number[]; id: number[]; score: number[] }, o: { columnas?: number; corte?: number } = {}) {
  const cols = o.columnas ?? 48;
  const lado = 10, gap = 2, paso = lado + gap;
  const filas = Math.ceil(u.orden.length / cols);
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", `0 0 ${cols * paso} ${filas * paso}`);
  svg.setAttribute("class", "matriz");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", tr(`${entero(u.orden.length)} unidades ordenadas por su nota`, `${entero(u.orden.length)} units sorted by score`));
  const k = o.corte !== undefined ? Math.round(o.corte * u.orden.length) : u.orden.length;
  u.orden.forEach((idx, i) => {
    const r = document.createElementNS(ns, "rect");
    r.setAttribute("x", String((i % cols) * paso));
    r.setAttribute("y", String(Math.floor(i / cols) * paso));
    r.setAttribute("width", String(lado));
    r.setAttribute("height", String(lado));
    r.setAttribute("rx", "2");
    r.setAttribute("fill", colorNivel(u.nivel[idx]));
    if (i >= k) r.setAttribute("opacity", "0.18");
    if (u.anomalia[idx]) { r.setAttribute("stroke", C.anomalia); r.setAttribute("stroke-width", "1.6"); }
    const t = document.createElementNS(ns, "title");
    t.textContent = `${tr("Puesto", "Place")} ${i + 1} · ${tr("Unidad", "Unit")} ${u.id[idx]} · ${NIVELES[u.nivel[idx] - 1].nombre} · ${tr("nota", "score")} ${dec(u.score[idx], 4)}${u.anomalia[idx] ? tr(" · defectuosa", " · defective") : ""}`;
    r.append(t);
    svg.append(r);
  });
  return svg;
}

export function leyendaNiveles(conAnomalia = true) {
  return h("div", { class: "leyenda" }, ...NIVELES.map((n) => h("span", {}, h("i", { style: `background:${n.color}` }), n.nombre)),
    conAnomalia ? h("span", {}, h("i", { class: "anillo" }), tr("Defectuosa real", "Truly defective")) : null);
}

/** Ilustración de línea (plano técnico) con pie. `src` es el nombre del archivo en public/media. */
export function ilustracion(archivo: string, alt: string, pie: string) {
  return h("figure", { class: "ilustracion" },
    h("img", { src: `${import.meta.env.BASE_URL}media/${archivo}`, alt, loading: "lazy", decoding: "async" }),
    h("figcaption", {}, pie));
}
