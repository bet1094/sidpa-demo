import * as Plot from "@observablehq/plot";
import { cargar } from "../datos";
import { dec, entero, pct } from "../formato";
import { h, lectura, nota, rejilla, sello, tablaSobria, tarjeta } from "../graficos/comunes";
import { basePlot, C } from "../graficos/tema";
import { registrarLimpieza } from "../plantilla/limpieza";
import { montarNubePCA } from "../tres/nube-pca";

/* eslint-disable @typescript-eslint/no-explicit-any */
const ancho = (el: HTMLElement) => Math.max(300, Math.min(900, el.clientWidth - 8 || 560));

/** Encuadre robusto: percentiles 0,5–99,5 con margen, para que unos pocos extremos no aplasten la nube. */
export function encuadre(valores: number[]): [number, number] {
  const v = [...valores].sort((a, b) => a - b);
  const lo = v[Math.floor(v.length * 0.005)], hi = v[Math.ceil(v.length * 0.995) - 1];
  const m = (hi - lo) * 0.08;
  return [lo - m, hi + m];
}

function mapa2D(puntos: number[][], y: number[], v: number[], el: HTMLElement, color?: (i: number) => string) {
  const datos = puntos.map((p, i) => ({ x: p[0], y: p[1], a: y[i], i }));
  const dx = encuadre(puntos.map((p) => p[0])), dy = encuadre(puntos.map((p) => p[1]));
  const fuera = datos.filter((d) => d.x < dx[0] || d.x > dx[1] || d.y < dy[0] || d.y > dy[1]).length;
  const normales = datos.filter((d) => !d.a), anomalas = datos.filter((d) => d.a);
  const figura = Plot.plot({
    ...basePlot, width: ancho(el), height: 360, clip: true,
    x: { ...basePlot.x, label: `CP1 (${pct(v[0], 1)})`, grid: true, domain: dx },
    y: { ...basePlot.y, label: `CP2 (${pct(v[1], 1)})`, domain: dy },
    marks: [
      Plot.dot(normales, { x: "x", y: "y", r: 2.2, fill: color ? (d: any) => color(d.i) : "#5B86B8", fillOpacity: 0.55 }),
      Plot.dot(anomalas, { x: "x", y: "y", r: 4, fill: C.anomalia, stroke: C.superficie, strokeWidth: 1.5 }),
      Plot.tip(datos, Plot.pointer({ x: "x", y: "y", title: (d: any) => `Unidad ${d.i}${d.a ? " · Fail real" : ""}` })),
    ],
  });
  return fuera ? h("div", {}, figura, h("p", { class: "tabla-recuento" }, `${entero(fuera)} unidades extremas quedan fuera del encuadre`)) : figura;
}

function leyenda(items: [string, string, string?][]) {
  return h("div", { class: "leyenda" }, ...items.map(([color, texto, clase]) =>
    h("span", {}, h("i", { style: `background:${color}`, class: clase ?? "" }), texto)));
}

export async function render(el: HTMLElement): Promise<void> {
  const x = await cargar<any>("exploracion");
  const y: number[] = x.anomalia;
  const v2: number[] = x.pca2.varianza, v3: number[] = x.pca3.varianza;
  const db = x.dbscan, fcm = x.fcm, t = db.tabla;
  const nAnom = t.ruido.anomala + t.grupo.anomala;

  el.append(
    h("div", { class: "panel-intro" }, nota("<b>Etapa exploratoria.</b> Antes de construir el motor, el TFM comprueba si las unidades se organizan en grupos naturales y si las anómalas se separan solas de las normales. Si lo hicieran, bastaría con métodos de distancia o densidad; si están mezcladas, hace falta un motor de detección especializado.")),
    lectura([
      { valor: pct(v2[0] + v2[1], 1), texto: "varianza que explican las dos primeras componentes" },
      { valor: entero(db.grupos), texto: "grupo denso encontrado por DBSCAN" },
      { valor: `${entero(t.ruido.anomala)} de ${entero(nAnom)}`, texto: `anomalías aisladas como ruido (${pct(db.recall_ruido, 1)})` },
      { valor: "FPC = 1/c", texto: "Fuzzy C-Means: sin estructura difusa" },
    ]),
  );

  const c2d = tarjeta("Mapa del proceso (PCA 2D)", { sello: "recalculado", ancho: "mitad", sub: "Réplica de la figura 3 del TFM. Las anómalas aparecen mezcladas con las normales." });
  const c3d = tarjeta("Mapa del proceso (PCA 3D)", { ancho: "mitad",
    sub: `Añade la tercera componente (${pct(v3[2], 1)}). Con tres ejes se explica el ${pct(v3[0] + v3[1] + v3[2], 1)} de la varianza: la separación no mejora. Arrastra para girar.` });
  c3d.querySelector(".tarjeta-cab")!.append(h("span", { class: "sellos-fila" }, sello("recalculado"), sello("anadida")));
  const cdb = tarjeta("Agrupamiento por densidad (DBSCAN)", { sello: "recalculado", ancho: "mitad",
    sub: `En 10 componentes principales, eps = ${dec(db.eps, 2)} (percentil 90 de la distancia al 10.º vecino), min_samples = 10. Se dibuja sobre el mapa 2D.` });
  const cfcm = tarjeta("Agrupamiento difuso (Fuzzy C-Means)", { sello: "historico", ancho: "mitad",
    sub: "Cifras impresas en el notebook (requiere scikit-fuzzy, no se recalcula). El coeficiente FPC coincide con su mínimo teórico 1/c para todo c: no hay estructura difusa." });

  el.append(rejilla(c2d, c3d), rejilla(cdb, cfcm),
    nota("<b>Conclusión del capítulo 5.</b> Las anomalías no forman grupos diferenciados del comportamiento normal. Por eso SIDPA usa un motor que aprende la normalidad y mide la desviación de cada unidad (etapas 4 y 5)."));

  c2d.append(mapa2D(x.pca2.puntos, y, v2, c2d), leyenda([["#5B86B8", "Normal"], ["#F4F8FC", "Anomalía real"]]));
  registrarLimpieza(montarNubePCA(c3d, x.pca3.puntos, y, v3));
  c3d.append(leyenda([["#5B86B8", "Normal"], ["#F4F8FC", "Anomalía real"]]));

  const et: number[] = db.etiquetas;
  cdb.append(mapa2D(x.pca2.puntos, y, v2, cdb, (i) => (et[i] === -1 ? "#F2A14C" : "#5B86B8")),
    leyenda([["#5B86B8", "Grupo denso"], ["#F2A14C", "Ruido (aislado)"], ["#F4F8FC", "Anomalía real"]]),
    tablaSobria(["DBSCAN", "Anómalas", "Normales"], [
      ["Grupo denso", entero(t.grupo.anomala), entero(t.grupo.normal)],
      ["Ruido (aislado)", entero(t.ruido.anomala), entero(t.ruido.normal)],
    ], { numericas: [1, 2] }),
    nota(`Precisión del ruido: ${pct(db.precision_ruido, 1)}, cerca de la prevalencia: aislar por densidad no encuentra las anomalías.`));

  const fpc = fcm.fpc.map((f: any) => ({ c: f.c, fpc: f.fpc, teorico: 1 / f.c }));
  cfcm.append(Plot.plot({
    ...basePlot, width: ancho(cfcm), height: 240,
    x: { ...basePlot.x, label: "Número de grupos (c)", ticks: fpc.map((d: any) => d.c) },
    y: { ...basePlot.y, label: "FPC", domain: [0, 0.55] },
    marks: [
      Plot.line(fpc, { x: "c", y: "teorico", stroke: C.azar, strokeDasharray: "4,4" }),
      Plot.line(fpc, { x: "c", y: "fpc", stroke: C.serie, strokeWidth: 2 }),
      Plot.dot(fpc, { x: "c", y: "fpc", r: 4, fill: C.serie, stroke: C.superficie, strokeWidth: 2, tip: true, title: (d: any) => `c = ${d.c}\nFPC ${dec(d.fpc, 4)} · 1/c ${dec(d.teorico, 4)}` }),
      Plot.text([fpc[fpc.length - 1]], { x: "c", y: "teorico", text: () => "1/c", dy: -12, fill: C.suave }),
    ],
  }), tablaSobria([`FCM (c = ${fcm.c_opt})`, "Anómalas", "Normales", "Tasa"],
    fcm.grupos.map((g: any) => [`Grupo ${g.grupo}`, entero(g.anomala), entero(g.normal), pct(g.anomala / (g.anomala + g.normal), 1)]),
    { numericas: [1, 2, 3] }),
  nota("Las anomalías se reparten entre los grupos sin concentrarse en ninguno."));
}
