import { cargar } from "../datos";
import { dec, entero, pct } from "../formato";
import { grafGanancia, grafNiveles, h, ilustracion, lectura, leyendaNiveles, matrizUnidades, nota, rejilla, tarjeta } from "../graficos/comunes";
import { NIVELES } from "../graficos/tema";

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
      { valor: `${entero(emb.iniciales)} → ${entero(emb.finales)}`, texto: "sensores por unidad, antes y después de depurar", icono: "sensor" },
      { valor: pct(rt.ausencia_global, 1), texto: "de lecturas ausentes en el conjunto", icono: "datos" },
      { valor: motor.modelo, texto: "motor de detección (300 árboles, semilla 42)", icono: "ia" },
      { valor: "5 × 3", texto: "validación cruzada estratificada a prevalencia real", icono: "comparacion" },
    ]),
  );

  const medidor = h("div", { class: "medidor", style: `--v:${d20}` },
    h("strong", {}, pct(d20, 0)), h("span", {}, "de las anomalías, inspeccionando el 20 % (azar: 20 %)"));
  const filas: [string, string][] = [
    ["PR-AUC del motor", dec(motor.pr_m, 3)],
    ["PR-AUC al azar", dec(det.datos.linea_base_pr_auc, 3)],
    ["ROC-AUC del motor", dec(motor.roc_m, 3)],
    ["Tasa en nivel Crítico", `${dec(crit.lift, 1)} × la base`],
    ["Anomalías reales", `${entero(rt.anomalias)} de ${entero(rt.unidades)}`],
  ];
  const lista = h("dl", { class: "pares" }, ...filas.flatMap(([a, b]) => [h("dt", {}, a), h("dd", {}, b)]));

  const cola = tarjeta("Cola de inspección", { sello: "recalculado", ancho: "dos-tercios", icono: "lupa",
    sub: `Las ${entero(rt.unidades)} unidades ordenadas por puntuación, fila a fila (arriba a la izquierda, la más sospechosa).` },
  matrizUnidades(u), leyendaNiveles());
  const rendimiento = tarjeta("Rendimiento de la priorización", { ancho: "tercio", icono: "diana" }, medidor, lista);

  const ganancia = tarjeta("Curva de ganancia", { sello: "recalculado", ancho: "dos-tercios",
    sub: `Con el 20 % inspeccionado se detecta el ${pct(d20, 0)} de las anomalías; una selección aleatoria detectaría el 20 %.` });
  const niveles = tarjeta("Distribución de prioridades", { sello: "recalculado", ancho: "tercio", icono: "priorizacion",
    sub: `En el nivel Crítico (${dec(crit.pct_total, 1)} % de las unidades) el ${pct(crit.tasa_anomalia, 1)} son anómalas.` });
  const top = u.orden.slice(0, 4).map((i: number) => h("li", { class: `alerta-unidad n${u.nivel[i]}` },
    h("span", {}, `Unidad ${u.id[i]}`), h("small", {}, `${NIVELES[u.nivel[i] - 1].nombre} · ${u.anomalia[i] ? "Fail confirmado en SECOM" : "Pass en SECOM"}`),
    h("b", {}, dec(u.score[i], 3))));
  niveles.append(h("h4", { class: "mini" }, "Primeras unidades de la cola"), h("ol", { class: "alertas" }, ...top));

  const ultimo = `sensor_${String(emb.iniciales - 1).padStart(3, "0")}`;
  const sensores = tarjeta("Un sensor industrial por dentro", { icono: "sensor" },
    h("div", { class: "ilustracion-fila" },
      ilustracion("ilustracion-camara.webp", "Despiece de una cámara de visión artificial: ventana, anillo de luz LED, óptica, chip de imagen, placas de proceso y tapa con conectores estancos.",
        "Ilustración genérica: despiece de una cámara de visión artificial, un sensor habitual en las líneas de semiconductores."),
      h("div", { class: "ilustracion-texto" },
        h("p", {}, `Cada unidad de SECOM pasa por ${entero(emb.iniciales)} sensores, del sensor_000 al ${ultimo}. Miden el proceso de fabricación en distintos puntos de la línea.`),
        h("p", {}, "El conjunto está anonimizado: no dice qué mide cada sensor ni de qué tipo es. Por eso SIDPA trabaja con sus lecturas sin atribuirles significado físico, y el dibujo solo ilustra cómo es un sensor industrial por dentro."),
        h("ol", { class: "partes" },
          h("li", {}, "Ventana y anillo de luz LED"), h("li", {}, "Óptica"), h("li", {}, "Chip de imagen"),
          h("li", {}, "Electrónica de proceso"), h("li", {}, "Tapa con conectores estancos")))));

  el.append(rejilla(cola, rendimiento), rejilla(ganancia, niveles), sensores,
    nota("El sistema no rechaza unidades: prioriza la inspección humana. Dos tercios de las anomalías siguen en el nivel Normal, por eso SIDPA es un priorizador, no una garantía. La página <b>Método</b> contrasta cada cifra con el notebook original."));

  // Los gráficos se dibujan cuando la tarjeta ya tiene ancho.
  ganancia.append(grafGanancia(p.datos.curva, { corte: 0.2, contenedor: ganancia }));
  niveles.insertBefore(grafNiveles(p.datos.niveles, niveles), niveles.querySelector("h4"));
}
