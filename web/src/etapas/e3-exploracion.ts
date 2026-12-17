import * as Plot from "@observablehq/plot";
import { cargar } from "../datos";
import { dec, entero, pct } from "../formato";
import { h, lectura, nota, rejilla, sello, tablaSobria, tarjeta } from "../graficos/comunes";
import { basePlot, C } from "../graficos/tema";
import { registrarLimpieza } from "../plantilla/limpieza";
import { montarNubePCA } from "../tres/nube-pca";
import { tr } from "../idioma";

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
      Plot.tip(datos, Plot.pointer({ x: "x", y: "y", title: (d: any) => `${tr("Unidad", "Unit")} ${d.i}${d.a ? tr(" · defectuosa", " · defective") : ""}` })),
    ],
  });
  return fuera ? h("div", {}, figura, h("p", { class: "tabla-recuento" }, tr(`${entero(fuera)} unidades extremas quedan fuera del encuadre`, `${entero(fuera)} extreme units fall outside the frame`))) : figura;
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
    h("div", { class: "panel-intro" }, nota(tr("<b>La pregunta.</b> ¿Las unidades defectuosas se separan solas de las correctas? Si lo hicieran, bastaría con dibujarlas y mirar. Si están mezcladas, hace falta un modelo que aprenda cómo es una unidad normal y mida cuánto se aparta cada una.",
      "<b>The question.</b> Do defective units stand apart from good ones on their own? If so, plotting them would be enough. If they are mixed, a model is needed that learns what a normal unit looks like and measures how far each one strays."))),
    lectura([
      { emoji: "🫥", alerta: true, valor: pct(db.recall_ruido, 1),
        texto: tr("de las defectuosas se distinguen al agruparlas: casi todas pasan desapercibidas", "of defective units stand out when grouping: almost all go unnoticed"),
        detalle: tr(`${entero(t.ruido.anomala)} de ${entero(nAnom)}, aisladas como ruido por DBSCAN`, `${entero(t.ruido.anomala)} of ${entero(nAnom)}, isolated as noise by DBSCAN`) },
      { emoji: "🎲", valor: pct(db.precision_ruido, 1),
        texto: tr(`de las unidades sueltas eran defectuosas: las otras ${entero(t.ruido.normal)} estaban bien`, `of the stray units were defective: the other ${entero(t.ruido.normal)} were fine`),
        detalle: tr(`en toda la fábrica es el ${pct(nAnom / y.length, 1)}`, `across the whole factory it is ${pct(nAnom / y.length, 1)}`) },
      { emoji: "🧭", valor: pct(v2[0] + v2[1], 1),
        texto: tr("de la variación cabe en el mapa de 2 ejes: el proceso es muy complejo", "of the variation fits on the 2-axis map: the process is very complex"),
        detalle: tr("dos primeras componentes principales (PCA)", "first two principal components (PCA)") },
      { emoji: "☁️", valor: "FPC = 1/c",
        texto: tr("tampoco aparecen grupos borrosos", "no fuzzy groups appear either"),
        detalle: tr("Fuzzy C-Means en su mínimo teórico", "Fuzzy C-Means at its theoretical minimum") },
    ]),
  );

  const c2d = tarjeta(tr("Mapa de unidades", "Map of units"), { emoji: "🔍", sello: "recalculado", ancho: "mitad",
    sub: tr("Cada punto es una unidad (réplica de la figura 3 del TFM). Las defectuosas, en blanco, aparecen mezcladas con las correctas.",
      "Each dot is a unit (replica of figure 3 of the thesis). Defective units, in white, appear mixed with good ones.") });
  const c3d = tarjeta(tr("Mapa de unidades en 3D", "Map of units in 3D"), { emoji: "🧊", ancho: "mitad",
    sub: tr(`Añade un tercer eje (${pct(v3[2], 1)}). Con tres ejes se recoge el ${pct(v3[0] + v3[1] + v3[2], 1)} de la variación y siguen mezcladas. Arrastra para girar.`,
      `Adds a third axis (${pct(v3[2], 1)}). Three axes capture ${pct(v3[0] + v3[1] + v3[2], 1)} of the variation and they are still mixed. Drag to rotate.`) });
  c3d.querySelector(".tarjeta-cab")!.append(h("span", { class: "sellos-fila" }, sello("recalculado"), sello("anadida")));
  const cdb = tarjeta(tr("Agrupar por cercanía (DBSCAN)", "Grouping by closeness (DBSCAN)"), { emoji: "🫧", sello: "recalculado", ancho: "mitad",
    sub: tr(`Busca zonas densas de puntos. Sale un solo grupo grande y unas pocas unidades sueltas. Detalle: 10 componentes principales, eps = ${dec(db.eps, 2)}, min_samples = 10.`,
      `Looks for dense areas of dots. One big group comes out, plus a few stray units. Detail: 10 principal components, eps = ${dec(db.eps, 2)}, min_samples = 10.`) });
  const cfcm = tarjeta(tr("Grupos borrosos (Fuzzy C-Means)", "Fuzzy groups (Fuzzy C-Means)"), { emoji: "☁️", sello: "historico", ancho: "mitad",
    sub: tr("Cifras impresas en el notebook (requiere scikit-fuzzy, no se recalcula). El coeficiente FPC coincide con su mínimo teórico 1/c para todo c: no hay grupos.",
      "Figures printed in the notebook (needs scikit-fuzzy, not recomputed). The FPC coefficient matches its theoretical minimum 1/c for every c: there are no groups.") });

  el.append(rejilla(c2d, c3d), rejilla(cdb, cfcm),
    nota(tr("<b>Conclusión.</b> Las defectuosas no forman un grupo aparte. Por eso SIDPA usa un modelo que aprende cómo es una unidad normal y mide cuánto se aparta cada una (etapas 4 y 5).",
      "<b>Conclusion.</b> Defective units do not form a separate group. That is why SIDPA uses a model that learns what a normal unit looks like and measures how far each one strays (stages 4 and 5).")));

  c2d.append(mapa2D(x.pca2.puntos, y, v2, c2d), leyenda([["#5B86B8", tr("Correcta", "Good")], ["#F4F8FC", tr("Defectuosa", "Defective")]]));
  registrarLimpieza(montarNubePCA(c3d, x.pca3.puntos, y, v3));
  c3d.append(leyenda([["#5B86B8", tr("Correcta", "Good")], ["#F4F8FC", tr("Defectuosa", "Defective")]]));

  const et: number[] = db.etiquetas;
  cdb.append(mapa2D(x.pca2.puntos, y, v2, cdb, (i) => (et[i] === -1 ? "#5FD0FF" : "#2C587A")),
    leyenda([["#2C587A", tr("Grupo grande", "Big group")], ["#5FD0FF", tr("Sueltas (ruido)", "Stray (noise)")], ["#F4F8FC", tr("Defectuosa", "Defective")]]),
    tablaSobria(["DBSCAN", tr("Defectuosas", "Defective"), tr("Correctas", "Good")], [
      [tr("Grupo grande", "Big group"), entero(t.grupo.anomala), entero(t.grupo.normal)],
      [tr("Sueltas (ruido)", "Stray (noise)"), entero(t.ruido.anomala), entero(t.ruido.normal)],
    ], { numericas: [1, 2] }),
    nota(tr(`Entre las sueltas, solo el ${pct(db.precision_ruido, 1)} son defectuosas: agrupar no sirve para encontrar los fallos.`,
      `Among the stray units, only ${pct(db.precision_ruido, 1)} are defective: grouping does not find the faults.`)));

  const fpc = fcm.fpc.map((f: any) => ({ c: f.c, fpc: f.fpc, teorico: 1 / f.c }));
  cfcm.append(Plot.plot({
    ...basePlot, width: ancho(cfcm), height: 240,
    x: { ...basePlot.x, label: tr("Número de grupos (c)", "Number of groups (c)"), ticks: fpc.map((d: any) => d.c) },
    y: { ...basePlot.y, label: "FPC", domain: [0, 0.55] },
    marks: [
      Plot.line(fpc, { x: "c", y: "teorico", stroke: C.azar, strokeDasharray: "4,4" }),
      Plot.line(fpc, { x: "c", y: "fpc", stroke: C.serie, strokeWidth: 2 }),
      Plot.dot(fpc, { x: "c", y: "fpc", r: 4, fill: C.serie, stroke: C.superficie, strokeWidth: 2, tip: true, title: (d: any) => `c = ${d.c}\nFPC ${dec(d.fpc, 4)} · 1/c ${dec(d.teorico, 4)}` }),
      Plot.text([fpc[fpc.length - 1]], { x: "c", y: "teorico", text: () => "1/c", dy: -12, fill: C.suave }),
    ],
  }), tablaSobria([`FCM (c = ${fcm.c_opt})`, tr("Defectuosas", "Defective"), tr("Correctas", "Good"), tr("Tasa", "Rate")],
    fcm.grupos.map((g: any) => [`${tr("Grupo", "Group")} ${g.grupo}`, entero(g.anomala), entero(g.normal), pct(g.anomala / (g.anomala + g.normal), 1)]),
    { numericas: [1, 2, 3] }),
  nota(tr("Las defectuosas se reparten entre los grupos sin concentrarse en ninguno.", "Defective units spread across the groups without concentrating in any.")));
}
