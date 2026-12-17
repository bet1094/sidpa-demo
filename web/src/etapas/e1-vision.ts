import { cargar } from "../datos";
import { dec, entero, pct, pctDirecto } from "../formato";
import { grafGanancia, grafNiveles, h, ilustracion, lectura, leyendaNiveles, matrizUnidades, nota, rejilla, tarjeta } from "../graficos/comunes";
import { NIVELES } from "../graficos/tema";
import { tr } from "../idioma";

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function render(el: HTMLElement): Promise<void> {
  const [r, det, u, p, cal] = await Promise.all([
    cargar<any>("resumen"), cargar<any>("deteccion"), cargar<any>("unidades"), cargar<any>("priorizacion"), cargar<any>("calidad"),
  ]);
  const rt = r.datos.retrato;
  const emb = cal.datos.auditoria.embudo;
  const motor = det.datos.resumen.find((m: any) => m.modelo === det.datos.motor);
  const d20 = r.datos.detectadas_20;
  const crit = p.datos.niveles[0];

  el.append(
    lectura([
      { emoji: "🎛️", valor: `${entero(emb.iniciales)} → ${entero(emb.finales)}`, texto: tr("sensores por unidad, antes y después de limpiar", "sensors per unit, before and after cleaning") },
      { emoji: "📡", valor: pct(rt.ausencia_global, 1), texto: tr("de las lecturas faltan", "of the readings are missing") },
      { emoji: "🌳", valor: motor.modelo, texto: tr("el modelo que busca lo raro (300 árboles, semilla 42)", "the model that looks for the unusual (300 trees, seed 42)") },
      { emoji: "🔁", valor: "5 × 3", texto: tr("pruebas repetidas con la proporción real de defectuosas", "repeated tests with the real share of defective units") },
    ]),
  );

  const medidor = h("div", { class: "medidor", style: `--v:${d20}` },
    h("strong", {}, pct(d20, 0)), h("span", {}, tr("de las defectuosas, revisando el 20 % (al azar: 20 %)", "of defective units, inspecting 20% (at random: 20%)")));
  const filas: [string, string][] = [
    [tr("PR-AUC del modelo", "Model PR-AUC"), dec(motor.pr_m, 3)],
    [tr("PR-AUC al azar", "PR-AUC at random"), dec(det.datos.linea_base_pr_auc, 3)],
    [tr("ROC-AUC del modelo", "Model ROC-AUC"), dec(motor.roc_m, 3)],
    [tr("Defectuosas en Crítico", "Defective in Critical"), tr(`${dec(crit.lift, 1)} × la media`, `${dec(crit.lift, 1)} × the average`)],
    [tr("Defectuosas reales", "Actually defective"), tr(`${entero(rt.anomalias)} de ${entero(rt.unidades)}`, `${entero(rt.anomalias)} of ${entero(rt.unidades)}`)],
  ];
  const lista = h("dl", { class: "pares" }, ...filas.flatMap(([a, b]) => [h("dt", {}, a), h("dd", {}, b)]));

  const cola = tarjeta(tr("Cola de inspección", "Inspection queue"), { sello: "recalculado", ancho: "dos-tercios", emoji: "🚦",
    sub: tr(`Las ${entero(rt.unidades)} unidades ordenadas por su nota, fila a fila (arriba a la izquierda, la más rara).`, `All ${entero(rt.unidades)} units sorted by score, row by row (top left, the most unusual).`) },
  matrizUnidades(u), leyendaNiveles());
  const rendimiento = tarjeta(tr("¿Cuánto ayuda?", "How much does it help?"), { ancho: "tercio", emoji: "🎯" }, medidor, lista);

  const ganancia = tarjeta(tr("Curva de ganancia", "Gain curve"), { sello: "recalculado", ancho: "dos-tercios", emoji: "🎯",
    sub: tr(`Revisando el 20 % se encuentra el ${pct(d20, 0)} de las defectuosas; elegir al azar encontraría el 20 %.`, `Inspecting 20% finds ${pct(d20, 0)} of defective units; picking at random would find 20%.`) });
  const niveles = tarjeta(tr("Reparto por niveles", "Units per level"), { sello: "recalculado", ancho: "tercio", emoji: "🚦",
    sub: tr(`En el nivel Crítico (${pctDirecto(crit.pct_total, 1)} de las unidades) el ${pct(crit.tasa_anomalia, 1)} son defectuosas.`, `In the Critical level (${pctDirecto(crit.pct_total, 1)} of units) ${pct(crit.tasa_anomalia, 1)} are defective.`) });
  const top = u.orden.slice(0, 4).map((i: number) => h("li", { class: `alerta-unidad n${u.nivel[i]}` },
    h("span", {}, `${tr("Unidad", "Unit")} ${u.id[i]}`), h("small", {}, `${NIVELES[u.nivel[i] - 1].nombre} · ${u.anomalia[i] ? tr("defectuosa confirmada en SECOM", "confirmed defective in SECOM") : tr("correcta en SECOM", "good in SECOM")}`),
    h("b", {}, dec(u.score[i], 3))));
  niveles.append(h("h4", { class: "mini" }, tr("Primeras unidades de la cola", "First units in the queue")), h("ol", { class: "alertas" }, ...top));

  const ultimo = `sensor_${String(emb.iniciales - 1).padStart(3, "0")}`;
  const sensores = tarjeta(tr("Un sensor industrial por dentro", "Inside an industrial sensor"), { emoji: "🔧" },
    h("div", { class: "ilustracion-fila" },
      ilustracion("ilustracion-camara.webp", tr("Despiece de una cámara de visión artificial: ventana, anillo de luz LED, óptica, chip de imagen, placas de proceso y tapa con conectores estancos.",
        "Exploded view of a machine-vision camera: window, LED light ring, optics, image chip, processing boards and a cover with sealed connectors."),
        tr("Ilustración genérica: despiece de una cámara de visión artificial, un sensor habitual en las líneas de semiconductores.", "Generic illustration: exploded view of a machine-vision camera, a common sensor on semiconductor lines.")),
      h("div", { class: "ilustracion-texto" },
        h("p", {}, tr(`Cada unidad de SECOM pasa por ${entero(emb.iniciales)} sensores, del sensor_000 al ${ultimo}. Miden el proceso de fabricación en distintos puntos de la línea.`,
          `Each SECOM unit goes through ${entero(emb.iniciales)} sensors, from sensor_000 to ${ultimo}. They measure the manufacturing process at different points of the line.`)),
        h("p", {}, tr("El conjunto está anonimizado: no dice qué mide cada sensor ni de qué tipo es. Por eso SIDPA trabaja con sus lecturas sin atribuirles significado físico, y el dibujo solo ilustra cómo es un sensor industrial por dentro.",
          "The dataset is anonymised: it does not say what each sensor measures or what kind it is. So SIDPA works with its readings without giving them a physical meaning, and the drawing only shows what an industrial sensor looks like inside.")),
        h("ol", { class: "partes" },
          h("li", {}, tr("Ventana y anillo de luz LED", "Window and LED light ring")), h("li", {}, tr("Óptica", "Optics")), h("li", {}, tr("Chip de imagen", "Image chip")),
          h("li", {}, tr("Electrónica de proceso", "Processing electronics")), h("li", {}, tr("Tapa con conectores estancos", "Cover with sealed connectors"))))));

  el.append(rejilla(cola, rendimiento), rejilla(ganancia, niveles), sensores,
    nota(tr("El sistema no rechaza unidades: ordena la inspección humana. Dos tercios de las defectuosas siguen en el nivel Normal, por eso SIDPA prioriza, no garantiza. La página <b>Método</b> contrasta cada cifra con el notebook original.",
      "The system does not reject units: it orders human inspection. Two thirds of defective units remain in the Normal level, so SIDPA prioritises, it does not guarantee. The <b>Method</b> page checks every figure against the original notebook.")));

  // Los gráficos se dibujan cuando la tarjeta ya tiene ancho.
  ganancia.append(grafGanancia(p.datos.curva, { corte: 0.2, contenedor: ganancia }));
  niveles.insertBefore(grafNiveles(p.datos.niveles, niveles), niveles.querySelector("h4"));
}
