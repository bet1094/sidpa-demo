import { cargar, type Unidades } from "../datos";
import { dec, entero, pct } from "../formato";
import { grafBarrasH, h, ilustracion, nota, rejilla, tablaSobria, tarjeta } from "../graficos/comunes";
import { colorNivel, NIVELES } from "../graficos/tema";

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
      h("span", { class: "escalon-cifra" }, entero(n.unidades), h("small", {}, " uds")),
      h("span", { class: "escalon-rango mono" }, rangos[i]),
      h("span", { class: "escalon-accion" }, p.datos.acciones[String(i + 1)]),
      h("span", { class: "escalon-anom" }, `${entero(n.anomalias)} anomalías · ${pct(n.tasa_anomalia, 1)} del nivel`))));

  const cTasa = tarjeta("Tasa de anomalía por nivel", { ancho: "mitad", sub: `Proporción de unidades anómalas dentro de cada nivel. Prevalencia global: ${pct(prevalencia, 1)}.` });
  const cReparto = tarjeta(`Reparto de las ${entero(totalAnom)} anomalías`, { ancho: "mitad", sub: "En qué nivel queda cada anomalía real." });
  const tabla = tarjeta("Tabla de niveles", { sello: "recalculado" }, tablaSobria(
    ["Nivel", "Unidades", "Anomalías", "% del total", "Tasa de anomalía", "% de anomalías capturadas", "Veces la tasa base"],
    niv.map((n, i) => [h("span", { class: `etiqueta-nivel n${i + 1}` }, NIVELES[i].nombre), entero(n.unidades), entero(n.anomalias), `${dec(n.pct_total, 2)} %`, dec(n.tasa_anomalia, 3), `${dec(n.pct_capturadas, 2)} %`, dec(n.lift, 2)]),
    { numericas: [1, 2, 3, 4, 5, 6] }));

  // Lista por nivel
  const sel = h("select", { name: "nivel-lista", "aria-label": "Nivel" }, ...NIVELES.map((n) => h("option", { value: String(n.n) }, n.nombre)));
  const recuento = h("p", { class: "tabla-recuento" });
  const zona = h("div");
  const descargar = h("button", { type: "button", class: "boton" }, "Descargar la lista en CSV");
  let filas: number[] = [];
  const pintar = () => {
    const n = Number(sel.value);
    filas = u.orden.filter((idx) => u.nivel[idx] === n);
    recuento.textContent = `${entero(filas.length)} unidades en el nivel ${NIVELES[n - 1].nombre}${filas.length > 200 ? " · se muestran las 200 primeras" : ""}`;
    zona.replaceChildren(tablaSobria(["Unidad", "Puntuación", "Percentil", "Fail real", "Fecha de fabricación"],
      filas.slice(0, 200).map((idx) => [String(u.id[idx]), dec(u.score[idx], 4), dec(u.percentil[idx], 3), u.anomalia[idx] ? "Sí" : "—", u.fecha[idx]]), { numericas: [0, 1, 2] }));
  };
  descargar.addEventListener("click", () => {
    const n = Number(sel.value);
    const csv = ["unidad,score,percentil,anomalia,fecha", ...filas.map((idx) => `${u.id[idx]},${u.score[idx]},${u.percentil[idx]},${u.anomalia[idx]},${u.fecha[idx]}`)].join("\n");
    const a = h("a", { href: URL.createObjectURL(new Blob([csv], { type: "text/csv" })), download: `sidpa_${NIVELES[n - 1].nombre.toLowerCase()}.csv` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  sel.addEventListener("change", pintar);
  pintar();
  const lista = tarjeta("Unidades de un nivel", { sub: "Lista descargable para el equipo de inspección.", icono: "alerta" }, h("div", { class: "filtros" }, sel, descargar), recuento, zona);
  lista.classList.add("lista-nivel");

  const inspeccion = tarjeta("Del aviso a la inspección", { icono: "lupa" },
    h("div", { class: "ilustracion-fila invertida" },
      ilustracion("ilustracion-cabezal.webp", "Despiece de un cabezal de inspección óptica: carcasa con disipador, prisma divisor de haz y filtros, objetivo, fuente de luz, placa con el chip de imagen y conectores estancos.",
        "Ilustración genérica: despiece de un cabezal de inspección óptica con divisor de haz."),
      h("div", { class: "ilustracion-texto" },
        h("p", {}, "La prioridad no es un veredicto: indica qué unidades revisar primero. La revisión la hace el equipo de calidad, con instrumentos como este cabezal de inspección óptica, que ilumina la pieza y capta su imagen a través de un prisma."),
        h("p", {}, "SIDPA no sustituye esa inspección: ordena la cola para que las unidades del nivel Crítico lleguen antes. La lista de cada nivel se descarga más abajo."))));

  el.append(piramide, rejilla(cTasa, cReparto), tabla, inspeccion,
    nota(`Dos tercios de las anomalías quedan en el nivel Normal. Con un motor de rendimiento moderado, SIDPA aumenta la eficiencia de la inspección, pero no sustituye al control de calidad. Esta es la conclusión del TFM.`),
    lista);
  cTasa.append(grafBarrasH(niv.map((n, i) => ({ etiqueta: NIVELES[i].nombre, valor: n.tasa_anomalia, color: colorNivel(i + 1), texto: pct(n.tasa_anomalia, 1) })), { contenedor: cTasa, formato: (v) => pct(v, 0) }));
  cReparto.append(grafBarrasH(niv.map((n, i) => ({ etiqueta: NIVELES[i].nombre, valor: n.pct_capturadas / 100, color: colorNivel(i + 1), texto: `${entero(n.anomalias)} (${dec(n.pct_capturadas, 1)} %)` })), { contenedor: cReparto, formato: (v) => pct(v, 0) }));
}
