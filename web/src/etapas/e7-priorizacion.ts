import { cargar, type Unidades } from "../datos";
import { dec, entero, pct, pctDirecto } from "../formato";
import { grafBarrasH, h, ilustracion, nota, rejilla, tablaSobria, tarjeta } from "../graficos/comunes";
import { accionNivel, colorNivel, NIVELES } from "../graficos/tema";
import { tr } from "../idioma";

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function render(el: HTMLElement): Promise<void> {
  const [p, u] = await Promise.all([cargar<any>("priorizacion"), cargar<Unidades>("unidades")]);
  const niv = p.datos.niveles as any[];
  const um = p.datos.umbrales;
  const P = (x: number) => entero(Math.round(100 * x));
  const rangos = [`P ≥ ${P(um.critico)}`, `P ${P(um.alto)}–${P(um.critico)}`, `P ${P(um.vigilancia)}–${P(um.alto)}`, `P < ${P(um.vigilancia)}`];
  const totalAnom = niv.reduce((a, n) => a + n.anomalias, 0);
  const prevalencia = totalAnom / niv.reduce((a, n) => a + n.unidades, 0);

  // Pirámide: cada escalón más ancho que el anterior, del nivel más urgente al más común.
  const piramide = h("div", { class: "piramide", role: "list" }, ...niv.map((n, i) =>
    h("div", { class: `escalon n${i + 1}`, role: "listitem", style: `--ancho:${40 + i * 20}%` },
      h("span", { class: "escalon-nombre" }, NIVELES[i].nombre),
      h("span", { class: "escalon-cifra" }, entero(n.unidades), h("small", {}, tr(" uds", " units"))),
      h("span", { class: "escalon-rango mono" }, rangos[i]),
      h("span", { class: "escalon-accion" }, accionNivel(i + 1, p.datos.acciones[String(i + 1)])),
      h("span", { class: "escalon-anom" }, tr(`${entero(n.anomalias)} defectuosas · ${pct(n.tasa_anomalia, 1)} del nivel`, `${entero(n.anomalias)} defective · ${pct(n.tasa_anomalia, 1)} of the level`)))));

  const cTasa = tarjeta(tr("¿Cuántas defectuosas hay en cada nivel?", "How many defective units are in each level?"), { emoji: "🚨", ancho: "mitad",
    sub: tr(`De cada 100 unidades del nivel, cuántas eran defectuosas. En toda la fábrica: ${pct(prevalencia, 1)}.`, `Out of every 100 units in the level, how many were defective. Across the factory: ${pct(prevalencia, 1)}.`) });
  const cReparto = tarjeta(tr(`¿Dónde quedan las ${entero(totalAnom)} defectuosas?`, `Where do the ${entero(totalAnom)} defective units end up?`), { emoji: "🗂️", ancho: "mitad",
    sub: tr("En qué nivel queda cada defectuosa real.", "Which level each truly defective unit lands in.") });
  const tabla = tarjeta(tr("Tabla de niveles", "Levels table"), { sello: "recalculado", emoji: "📋" }, tablaSobria(
    [tr("Nivel", "Level"), tr("Unidades", "Units"), tr("Defectuosas", "Defective"), tr("% del total", "% of total"), tr("Tasa de defectuosas", "Defective rate"), tr("% de defectuosas captadas", "% of defective captured"), tr("Veces la media", "Times the average")],
    niv.map((n, i) => [h("span", { class: `etiqueta-nivel n${i + 1}` }, NIVELES[i].nombre), entero(n.unidades), entero(n.anomalias), pctDirecto(n.pct_total, 2), dec(n.tasa_anomalia, 3), pctDirecto(n.pct_capturadas, 2), dec(n.lift, 2)]),
    { numericas: [1, 2, 3, 4, 5, 6] }));

  // Lista por nivel
  const sel = h("select", { name: "nivel-lista", "aria-label": tr("Nivel", "Level") }, ...NIVELES.map((n) => h("option", { value: String(n.n) }, n.nombre)));
  const recuento = h("p", { class: "tabla-recuento" });
  const zona = h("div");
  const descargar = h("button", { type: "button", class: "boton" }, tr("Descargar la lista en CSV", "Download the list as CSV"));
  let filas: number[] = [];
  const pintar = () => {
    const n = Number(sel.value);
    filas = u.orden.filter((idx) => u.nivel[idx] === n);
    recuento.textContent = tr(`${entero(filas.length)} unidades en el nivel ${NIVELES[n - 1].nombre}${filas.length > 200 ? " · se muestran las 200 primeras" : ""}`, `${entero(filas.length)} units in the ${NIVELES[n - 1].nombre} level${filas.length > 200 ? " · showing the first 200" : ""}`);
    zona.replaceChildren(tablaSobria([tr("Unidad", "Unit"), tr("Nota", "Score"), tr("Percentil", "Percentile"), tr("Defectuosa", "Defective"), tr("Fecha de fabricación", "Manufacturing date")],
      filas.slice(0, 200).map((idx) => [String(u.id[idx]), dec(u.score[idx], 4), dec(u.percentil[idx], 3), u.anomalia[idx] ? tr("Sí", "Yes") : "—", u.fecha[idx]]), { numericas: [0, 1, 2] }));
  };
  descargar.addEventListener("click", () => {
    const n = Number(sel.value);
    const csv = ["unidad,score,percentil,anomalia,fecha", ...filas.map((idx) => `${u.id[idx]},${u.score[idx]},${u.percentil[idx]},${u.anomalia[idx]},${u.fecha[idx]}`)].join("\n");
    const a = h("a", { href: URL.createObjectURL(new Blob([csv], { type: "text/csv" })), download: `sidpa_${NIVELES[n - 1].nombre.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")}.csv` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  sel.addEventListener("change", pintar);
  pintar();
  const lista = tarjeta(tr("Unidades de un nivel", "Units in a level"), { sub: tr("Lista descargable para el equipo de inspección.", "Downloadable list for the inspection team."), emoji: "📥" }, h("div", { class: "filtros" }, sel, descargar), recuento, zona);
  lista.classList.add("lista-nivel");

  const inspeccion = tarjeta(tr("Del aviso a la inspección", "From alert to inspection"), { emoji: "🔬" },
    h("div", { class: "ilustracion-fila invertida" },
      ilustracion("ilustracion-cabezal.webp", tr("Despiece de un cabezal de inspección óptica: carcasa con disipador, prisma divisor de haz y filtros, objetivo, fuente de luz, placa con el chip de imagen y conectores estancos.",
        "Exploded view of an optical inspection head: housing with heat sink, beam-splitter prism and filters, lens, light source, image-chip board and sealed connectors."),
        tr("Ilustración genérica: despiece de un cabezal de inspección óptica con divisor de haz.", "Generic illustration: exploded view of an optical inspection head with a beam splitter.")),
      h("div", { class: "ilustracion-texto" },
        h("p", {}, tr("La prioridad no es un veredicto: indica qué unidades revisar primero. La revisión la hace el equipo de calidad, con instrumentos como este cabezal de inspección óptica, que ilumina la pieza y capta su imagen a través de un prisma.",
          "Priority is not a verdict: it says which units to check first. The check is done by the quality team, with instruments like this optical inspection head, which lights the part and captures its image through a prism.")),
        h("p", {}, tr("SIDPA no sustituye esa inspección: ordena la cola para que las unidades del nivel Crítico lleguen antes. La lista de cada nivel se descarga más abajo.",
          "SIDPA does not replace that inspection: it orders the queue so Critical units arrive first. Each level’s list can be downloaded below.")))));

  el.append(piramide, rejilla(cTasa, cReparto), tabla, inspeccion,
    nota(tr("Dos tercios de las defectuosas quedan en el nivel Normal. Con un modelo de rendimiento moderado, SIDPA hace la inspección más eficiente, pero no sustituye al control de calidad. Esta es la conclusión del TFM.", "Two thirds of defective units remain in the Normal level. With a moderately performing model, SIDPA makes inspection more efficient but does not replace quality control. This is the thesis conclusion.")),
    lista);
  cTasa.append(grafBarrasH(niv.map((n, i) => ({ etiqueta: NIVELES[i].nombre, valor: n.tasa_anomalia, color: colorNivel(i + 1), texto: pct(n.tasa_anomalia, 1) })), { contenedor: cTasa, formato: (v) => pct(v, 0) }));
  cReparto.append(grafBarrasH(niv.map((n, i) => ({ etiqueta: NIVELES[i].nombre, valor: n.pct_capturadas / 100, color: colorNivel(i + 1), texto: `${entero(n.anomalias)} (${pctDirecto(n.pct_capturadas, 1)})` })), { contenedor: cReparto, formato: (v) => pct(v, 0) }));
}
