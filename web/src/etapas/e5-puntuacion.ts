import * as Plot from "@observablehq/plot";
import { cargar, type Unidades } from "../datos";
import { dec, entero, pct } from "../formato";
import { h, lectura, rejilla, tablaSobria, tarjeta } from "../graficos/comunes";
import { accionNivel, basePlot, C, colorNivel, NIVELES } from "../graficos/tema";
import { tr } from "../idioma";

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface FichaUnidad {
  id: number; posicion: number; total: number; score: number; percentil: number; nivel: number;
  nombreNivel: string; accion: string; anomalia: boolean; fecha: string; ausencias: number;
}

let posiciones: Int32Array | null = null;
export async function consultaUnidad(id: number): Promise<FichaUnidad> {
  const [u, p] = await Promise.all([cargar<Unidades>("unidades"), cargar<any>("priorizacion")]);
  if (!Number.isInteger(id) || id < 0 || id >= u.id.length) throw new RangeError(tr(`Unidad fuera de rango: ${id}`, `Unit out of range: ${id}`));
  if (!posiciones || posiciones.length !== u.orden.length) {
    posiciones = new Int32Array(u.orden.length);
    u.orden.forEach((idx, i) => { posiciones![idx] = i + 1; });
  }
  const n = u.nivel[id];
  return {
    id: u.id[id], posicion: posiciones[id], total: u.id.length, score: u.score[id], percentil: u.percentil[id],
    nivel: n, nombreNivel: NIVELES[n - 1].nombre, accion: accionNivel(n, p.datos.acciones[String(n)]), anomalia: !!u.anomalia[id],
    fecha: u.fecha[id], ausencias: u.ausencias[id],
  };
}

export function fichaHTML(f: FichaUnidad) {
  const filas: [string, string | Node][] = [
    [tr("Nota de rareza", "Unusualness score"), dec(f.score, 4)],
    [tr("Puesto en la lista", "Place on the list"), tr(`${entero(f.posicion)} de ${entero(f.total)}`, `${entero(f.posicion)} of ${entero(f.total)}`)],
    [tr("Percentil", "Percentile"), dec(100 * f.percentil, 1)],
    [tr("Nivel de prioridad", "Priority level"), h("span", { class: `etiqueta-nivel n${f.nivel}` }, f.nombreNivel)],
    [tr("Qué hacer", "What to do"), f.accion],
    [tr("¿Era defectuosa?", "Was it defective?"), f.anomalia ? tr("Sí (Fail en SECOM)", "Yes (Fail in SECOM)") : tr("No (Pass en SECOM)", "No (Pass in SECOM)")],
    [tr("Fecha de fabricación", "Manufacturing date"), f.fecha],
    [tr("Lecturas vacías", "Empty readings"), `${dec(f.ausencias, 1)}${tr(" %", "%")}`],
  ];
  return h("div", { class: `ficha n${f.nivel}` }, h("h4", {}, `${tr("Unidad", "Unit")} ${f.id}`),
    h("dl", { class: "pares" }, ...filas.flatMap(([a, b]) => [h("dt", {}, a), h("dd", {}, b)])));
}

function distribucion(u: Unidades, el: HTMLElement) {
  const DEF = tr("Defectuosa", "Defective"), OK = tr("Correcta", "Good");
  const datos = u.score.map((s, i) => ({ s, a: u.anomalia[i] ? DEF : OK }));
  return Plot.plot({
    ...basePlot, width: Math.max(320, el.clientWidth - 8 || 640), height: 260,
    x: { ...basePlot.x, label: tr("Nota de rareza →  más rara", "Unusualness score →  more unusual") },
    y: { ...basePlot.y, label: tr("Unidades", "Units") },
    color: { domain: [OK, DEF], range: [C.secundario, C.blanco] },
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
    x: { ...basePlot.x, label: tr("Puesto en la lista", "Place on the list") },
    y: { ...basePlot.y, label: tr("Nota de rareza", "Unusualness score") },
    marks: [
      Plot.dot(datos, { x: "pos", y: "s", r: 1.6, fill: (d: any) => colorNivel(d.n), fillOpacity: 0.8 }),
      Plot.ruleX([r.pos], { stroke: C.serie, strokeOpacity: 0.6 }),
      Plot.dot([r], { x: "pos", y: "s", r: 7, fill: C.serie, stroke: C.superficie, strokeWidth: 2 }),
      Plot.text([r], { x: "pos", y: "s", text: () => `${tr("Unidad", "Unit")} ${r.id}`, dx: 12, textAnchor: "start", fill: C.texto, fontWeight: 600 }),
    ],
  });
}

export async function render(el: HTMLElement): Promise<void> {
  const [u, det, ex] = await Promise.all([cargar<Unidades>("unidades"), cargar<any>("deteccion"), cargar<any>("explicabilidad")]);
  const motor = det.datos.resumen.find((m: any) => m.modelo === det.datos.motor);

  const top20 = u.orden.slice(0, Math.round(u.id.length * 0.2));
  const enTop = top20.filter((i) => u.anomalia[i] === 1).length;
  const total = u.anomalia.filter((a) => a === 1).length;
  el.append(lectura([
    { emoji: "🎯", alerta: true, valor: tr(`${entero(enTop)} de ${entero(total)}`, `${entero(enTop)} of ${entero(total)}`),
      texto: tr("defectuosas aparecen en el primer 20 % de la lista", "defective units appear in the top 20% of the list"),
      detalle: tr(`al azar serían unas ${entero(Math.round(total * 0.2))}`, `at random it would be about ${entero(Math.round(total * 0.2))}`) },
    { emoji: "🥇", valor: tr(`Unidad ${u.id[u.orden[0]]}`, `Unit ${u.id[u.orden[0]]}`),
      texto: u.anomalia[u.orden[0]] ? tr("encabeza la lista y era defectuosa", "tops the list and was defective") : tr("encabeza la lista", "tops the list"),
      detalle: tr(`nota de rareza ${dec(u.score[u.orden[0]], 3)}`, `unusualness score ${dec(u.score[u.orden[0]], 3)}`) },
    { emoji: "🌳", valor: motor.modelo,
      texto: tr("el modelo que pone la nota: aísla lo raro con árboles al azar", "the model that gives the score: it isolates the unusual with random trees"),
      detalle: tr(`${dec(motor.pr_m / det.datos.linea_base_pr_auc, 1)} × mejor que el azar (PR-AUC)`, `${dec(motor.pr_m / det.datos.linea_base_pr_auc, 1)} × better than chance (PR-AUC)`) },
  ]));

  const dist = tarjeta(tr("Nota de rareza", "Unusualness score"), { emoji: "🌡️", sello: "recalculado",
    sub: tr("Cada unidad recibe su nota de un modelo que no la vio al aprender (media de sus 3 apariciones en validación). Es la nota que usa la priorización.",
      "Each unit is scored by a model that did not see it while learning (average of its 3 validation appearances). This is the score prioritisation uses.") });

  // Ranking con filtros
  const selNivel = h("select", { name: "nivel", "aria-label": tr("Nivel de prioridad", "Priority level") },
    h("option", { value: "" }, tr("Todos los niveles", "All levels")), ...NIVELES.map((n) => h("option", { value: String(n.n) }, n.nombre)));
  const selClase = h("select", { name: "clase", "aria-label": tr("Clase real", "Actual class") },
    h("option", { value: "" }, tr("Defectuosas y correctas", "Defective and good")), h("option", { value: "anomalas" }, tr("Solo defectuosas (Fail)", "Defective only (Fail)")), h("option", { value: "normales" }, tr("Solo correctas (Pass)", "Good only (Pass)")));
  const selTop = h("select", { name: "top", "aria-label": tr("Mostrar las primeras", "Show the first") },
    ...[50, 100, 250, 500, u.id.length].map((n) => h("option", n === 100 ? { value: String(n), selected: "" } : { value: String(n) }, n === u.id.length ? tr("Todas", "All") : tr(`Primeras ${n}`, `First ${n}`))));
  const recuento = h("p", { class: "tabla-recuento" });
  const zona = h("div");
  const pintar = () => {
    const filas = u.orden.map((idx, i) => ({ idx, pos: i + 1 })).filter(({ idx }) =>
      (!selNivel.value || u.nivel[idx] === Number(selNivel.value)) &&
      (selClase.value !== "anomalas" || u.anomalia[idx] === 1) &&
      (selClase.value !== "normales" || u.anomalia[idx] === 0));
    const vista = filas.slice(0, Number(selTop.value));
    recuento.textContent = tr(`${entero(filas.length)} unidades cumplen el filtro · se muestran ${entero(vista.length)}`, `${entero(filas.length)} units match the filter · showing ${entero(vista.length)}`);
    zona.replaceChildren(tablaSobria([tr("Puesto", "Place"), tr("Unidad", "Unit"), tr("Nota", "Score"), tr("Percentil", "Percentile"), tr("Nivel", "Level"), tr("Defectuosa", "Defective"), tr("Fecha", "Date"), tr("Vacíos", "Missing")],
      vista.map(({ idx, pos }) => [entero(pos), String(u.id[idx]), dec(u.score[idx], 4), dec(u.percentil[idx], 3),
        h("span", { class: `etiqueta-nivel n${u.nivel[idx]}` }, NIVELES[u.nivel[idx] - 1].nombre), u.anomalia[idx] ? tr("Sí", "Yes") : "—", u.fecha[idx], `${dec(u.ausencias[idx], 1)}${tr(" %", "%")}`]),
      { numericas: [0, 1, 2, 3, 7] }));
  };
  [selNivel, selClase, selTop].forEach((s) => s.addEventListener("change", pintar));
  pintar();
  const ranking = tarjeta(tr("Lista ordenada de unidades", "Ranked list of units"), { emoji: "📋" }, h("div", { class: "filtros" }, selNivel, selClase, selTop), recuento, zona);
  ranking.classList.add("ranking");

  // Consulta individual
  const entrada = h("input", { name: "unidad", type: "number", min: "0", max: String(u.id.length - 1), step: "1", value: String(ex.datos.caso), "aria-label": tr("Número de unidad", "Unit number") });
  const avisoCampo = h("p", { class: "aviso-campo", role: "status" });
  const izq = h("div"), der = h("div");
  const consultar = async () => {
    const v = Number(entrada.value);
    if (!Number.isInteger(v) || v < 0 || v >= u.id.length) {
      avisoCampo.textContent = tr(`Introduce un número entero de 0 a ${entero(u.id.length - 1)}.`, `Enter a whole number from 0 to ${entero(u.id.length - 1)}.`);
      return;
    }
    avisoCampo.textContent = "";
    const f = await consultaUnidad(v);
    izq.replaceChildren(fichaHTML(f), h("p", { class: "tabla-recuento" }, tr("Qué sensores pesaron más en esta nota: etapa Explicabilidad.", "Which sensors weighed most in this score: Explainability stage.")));
    der.replaceChildren(rankingPlot(u, f.id, der));
  };
  entrada.addEventListener("change", consultar);
  const consulta = tarjeta(tr("Busca una unidad", "Look up a unit"), { emoji: "🔎", sub: tr(`Escribe el número de cualquier unidad de SECOM (0 a ${entero(u.id.length - 1)}).`, `Type the number of any SECOM unit (0 to ${entero(u.id.length - 1)}).`) },
    h("label", { class: "campo" }, h("span", {}, tr("Número de unidad", "Unit number")), entrada), avisoCampo, h("div", { class: "consulta-cuerpo" }, izq, der));
  consulta.classList.add("consulta");

  el.append(dist, ranking, rejilla(consulta));
  dist.append(distribucion(u, dist), h("div", { class: "leyenda" },
    h("span", {}, h("i", { style: `background:${C.secundario}` }), tr("Correcta (Pass)", "Good (Pass)")), h("span", {}, h("i", { style: `background:${C.blanco}` }), tr("Defectuosa (Fail)", "Defective (Fail)"))),
  h("p", { class: "tabla-recuento" }, tr(`Solo el ${pct(det.datos.linea_base_pr_auc, 1)} son defectuosas: tienden a la derecha (notas más altas), pero se mezclan con las correctas.`,
    `Only ${pct(det.datos.linea_base_pr_auc, 1)} are defective: they lean right (higher scores) but overlap with good ones.`)));
  await consultar();
}
