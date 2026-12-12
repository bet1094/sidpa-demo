import * as Plot from "@observablehq/plot";
import { cargar, type Unidades } from "../datos";
import { dec, entero, pct } from "../formato";
import { h, lectura, rejilla, tablaSobria, tarjeta } from "../graficos/comunes";
import { basePlot, C, colorNivel, NIVELES } from "../graficos/tema";

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface FichaUnidad {
  id: number; posicion: number; total: number; score: number; percentil: number; nivel: number;
  nombreNivel: string; accion: string; anomalia: boolean; fecha: string; ausencias: number;
}

let posiciones: Int32Array | null = null;
export async function consultaUnidad(id: number): Promise<FichaUnidad> {
  const [u, p] = await Promise.all([cargar<Unidades>("unidades"), cargar<any>("priorizacion")]);
  if (!Number.isInteger(id) || id < 0 || id >= u.id.length) throw new RangeError(`Unidad fuera de rango: ${id}`);
  if (!posiciones || posiciones.length !== u.orden.length) {
    posiciones = new Int32Array(u.orden.length);
    u.orden.forEach((idx, i) => { posiciones![idx] = i + 1; });
  }
  const n = u.nivel[id];
  return {
    id: u.id[id], posicion: posiciones[id], total: u.id.length, score: u.score[id], percentil: u.percentil[id],
    nivel: n, nombreNivel: NIVELES[n - 1].nombre, accion: p.datos.acciones[String(n)], anomalia: !!u.anomalia[id],
    fecha: u.fecha[id], ausencias: u.ausencias[id],
  };
}

export function fichaHTML(f: FichaUnidad) {
  const filas: [string, string | Node][] = [
    ["Puntuación de anomalía", dec(f.score, 4)],
    ["Posición en el ranking", `${entero(f.posicion)} de ${entero(f.total)}`],
    ["Percentil", dec(100 * f.percentil, 1)],
    ["Nivel de prioridad", h("span", { class: `etiqueta-nivel n${f.nivel}` }, f.nombreNivel)],
    ["Acción operativa", f.accion],
    ["Clase real en SECOM", f.anomalia ? "Anómala (Fail)" : "Normal (Pass)"],
    ["Fecha de fabricación", f.fecha],
    ["Lecturas ausentes", `${dec(f.ausencias, 1)} %`],
  ];
  return h("div", { class: `ficha n${f.nivel}` }, h("h4", {}, `Unidad ${f.id}`),
    h("dl", { class: "pares" }, ...filas.flatMap(([a, b]) => [h("dt", {}, a), h("dd", {}, b)])));
}

function distribucion(u: Unidades, el: HTMLElement) {
  const datos = u.score.map((s, i) => ({ s, a: u.anomalia[i] ? "Anómala (Fail)" : "Normal (Pass)" }));
  return Plot.plot({
    ...basePlot, width: Math.max(320, el.clientWidth - 8 || 640), height: 260,
    x: { ...basePlot.x, label: "Puntuación de anomalía" },
    y: { ...basePlot.y, label: "Unidades" },
    color: { domain: ["Normal (Pass)", "Anómala (Fail)"], range: ["#44709E", C.blanco] },
    marks: [
      Plot.rectY(datos, Plot.binX({ y: "count" }, { x: "s", fill: "a", thresholds: 50, insetLeft: 1, insetRight: 1, tip: true } as any)),
      Plot.ruleY([0], { stroke: C.eje }),
    ],
  });
}

function rankingPlot(u: Unidades, resaltar: number, el: HTMLElement) {
  const datos = u.orden.map((idx, i) => ({ pos: i + 1, s: u.score[idx], n: u.nivel[idx], id: u.id[idx] }));
  const r = datos.find((d) => d.id === resaltar)!;
  return Plot.plot({
    ...basePlot, width: Math.max(300, el.clientWidth - 8 || 520), height: 300,
    x: { ...basePlot.x, label: "Posición en la cola" },
    y: { ...basePlot.y, label: "Puntuación" },
    marks: [
      Plot.dot(datos, { x: "pos", y: "s", r: 1.6, fill: (d: any) => colorNivel(d.n), fillOpacity: 0.8 }),
      Plot.ruleX([r.pos], { stroke: C.serie, strokeOpacity: 0.6 }),
      Plot.dot([r], { x: "pos", y: "s", r: 7, fill: C.serie, stroke: C.superficie, strokeWidth: 2 }),
      Plot.text([r], { x: "pos", y: "s", text: () => `Unidad ${r.id}`, dx: 12, textAnchor: "start", fill: C.texto, fontWeight: 600 }),
    ],
  });
}

export async function render(el: HTMLElement): Promise<void> {
  const [u, det, ex] = await Promise.all([cargar<Unidades>("unidades"), cargar<any>("deteccion"), cargar<any>("explicabilidad")]);
  const motor = det.datos.resumen.find((m: any) => m.modelo === det.datos.motor);

  el.append(lectura([
    { valor: motor.modelo, texto: "motor de SIDPA" },
    { valor: dec(motor.pr_m, 3), texto: `PR-AUC (${dec(motor.pr_m / det.datos.linea_base_pr_auc, 1)} × el azar)` },
    { valor: entero(u.id.length), texto: "unidades puntuadas" },
    { valor: dec(u.score[u.orden[0]], 3), texto: "puntuación más alta" },
  ]));

  const dist = tarjeta("Puntuaciones de anomalía", { sello: "recalculado",
    sub: "Puntuación out-of-fold: cada unidad se puntúa con modelos que no la vieron al entrenar (media de sus 3 apariciones en validación). Es la puntuación que usa la priorización." });

  // Ranking con filtros
  const selNivel = h("select", { name: "nivel", "aria-label": "Nivel de prioridad" },
    h("option", { value: "" }, "Todos los niveles"), ...NIVELES.map((n) => h("option", { value: String(n.n) }, n.nombre)));
  const selClase = h("select", { name: "clase", "aria-label": "Clase real" },
    h("option", { value: "" }, "Todas las clases"), h("option", { value: "anomalas" }, "Solo anómalas (Fail)"), h("option", { value: "normales" }, "Solo normales (Pass)"));
  const selTop = h("select", { name: "top", "aria-label": "Mostrar las primeras" },
    ...[50, 100, 250, 500, u.id.length].map((n) => h("option", n === 100 ? { value: String(n), selected: "" } : { value: String(n) }, n === u.id.length ? "Todas" : `Primeras ${n}`)));
  const recuento = h("p", { class: "tabla-recuento" });
  const zona = h("div");
  const pintar = () => {
    const filas = u.orden.map((idx, i) => ({ idx, pos: i + 1 })).filter(({ idx }) =>
      (!selNivel.value || u.nivel[idx] === Number(selNivel.value)) &&
      (selClase.value !== "anomalas" || u.anomalia[idx] === 1) &&
      (selClase.value !== "normales" || u.anomalia[idx] === 0));
    const vista = filas.slice(0, Number(selTop.value));
    recuento.textContent = `${entero(filas.length)} unidades cumplen el filtro · se muestran ${entero(vista.length)}`;
    zona.replaceChildren(tablaSobria(["Posición", "Unidad", "Puntuación", "Percentil", "Nivel", "Fail real", "Fecha", "Ausencias"],
      vista.map(({ idx, pos }) => [entero(pos), String(u.id[idx]), dec(u.score[idx], 4), dec(u.percentil[idx], 3),
        h("span", { class: `etiqueta-nivel n${u.nivel[idx]}` }, NIVELES[u.nivel[idx] - 1].nombre), u.anomalia[idx] ? "Sí" : "—", u.fecha[idx], `${dec(u.ausencias[idx], 1)} %`]),
      { numericas: [0, 1, 2, 3, 7] }));
  };
  [selNivel, selClase, selTop].forEach((s) => s.addEventListener("change", pintar));
  pintar();
  const ranking = tarjeta("Ranking de unidades", {}, h("div", { class: "filtros" }, selNivel, selClase, selTop), recuento, zona);
  ranking.classList.add("ranking");

  // Consulta individual
  const entrada = h("input", { name: "unidad", type: "number", min: "0", max: String(u.id.length - 1), step: "1", value: String(ex.datos.caso), "aria-label": "Número de unidad" });
  const avisoCampo = h("p", { class: "aviso-campo", role: "status" });
  const izq = h("div"), der = h("div");
  const consultar = async () => {
    const v = Number(entrada.value);
    if (!Number.isInteger(v) || v < 0 || v >= u.id.length) {
      avisoCampo.textContent = `Introduce un número entero de 0 a ${entero(u.id.length - 1)}.`;
      return;
    }
    avisoCampo.textContent = "";
    const f = await consultaUnidad(v);
    izq.replaceChildren(fichaHTML(f), h("p", { class: "tabla-recuento" }, "Qué sensores motivan esta puntuación: etapa Explicabilidad."));
    der.replaceChildren(rankingPlot(u, f.id, der));
  };
  entrada.addEventListener("change", consultar);
  const consulta = tarjeta("Consulta individual", { sub: `Introduce el número de cualquier unidad de SECOM (0 a ${entero(u.id.length - 1)}).` },
    h("label", { class: "campo" }, h("span", {}, "Número de unidad"), entrada), avisoCampo, h("div", { class: "consulta-cuerpo" }, izq, der));
  consulta.classList.add("consulta");

  el.append(dist, ranking, rejilla(consulta));
  dist.append(distribucion(u, dist), h("div", { class: "leyenda" },
    h("span", {}, h("i", { style: "background:#44709E" }), "Normal (Pass)"), h("span", {}, h("i", { style: `background:${C.blanco}` }), "Anómala (Fail)")),
  h("p", { class: "tabla-recuento" }, `Prevalencia ${pct(det.datos.linea_base_pr_auc, 1)}: las anómalas se concentran en la cola derecha, pero se solapan con las normales.`));
  await consultar();
}
