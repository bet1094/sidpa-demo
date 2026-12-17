import { cargar } from "../datos";
import { dec, entero, pct } from "../formato";
import { grafBarrasH, grafEmbudo, grafHistograma, h, lectura, nota, rejilla, tablaSobria, tarjeta } from "../graficos/comunes";
import { tr } from "../idioma";

/* eslint-disable @typescript-eslint/no-explicit-any */
// Los estados vienen en español en los datos; se traducen solo al mostrarlos.
const ESTADOS = ["Conservado", "Exceso de ausencias", "Sin variabilidad", "Redundante"] as const;
const ESTADO_EN: Record<string, string> = { "Conservado": "Kept", "Exceso de ausencias": "Too many gaps", "Sin variabilidad": "No variation", "Redundante": "Duplicate" };
const nombreEstado = (e: string) => tr(e, ESTADO_EN[e] ?? e);

export async function render(el: HTMLElement): Promise<void> {
  const c = await cargar<any>("calidad");
  const a = c.datos.auditoria;
  const aus = a.ausencias, vr = a.variabilidad, red = a.redundancia, emb = a.embudo;
  const planos = vr.constantes + vr.casi_constantes;

  el.append(lectura([
    { emoji: "🕳️", alerta: true, valor: pct(aus.ausencia_global, 1),
      texto: tr("de todas las lecturas faltan", "of all readings are missing"),
      detalle: tr("valores ausentes en el conjunto SECOM", "missing values across the SECOM dataset") },
    { emoji: "🧩", valor: entero(aus.sensores_con_huecos),
      texto: tr(`de ${entero(emb.iniciales)} sensores tienen algún hueco`, `of ${entero(emb.iniciales)} sensors have some gap`),
      detalle: tr("casi siempre pequeño: el problema está en unos pocos", "usually small: the problem sits in a few") },
    { emoji: "😴", valor: entero(planos),
      texto: tr("sensores que nunca o casi nunca cambian: no aportan nada", "sensors that never or barely change: they add nothing"),
      detalle: tr(`${entero(vr.constantes)} constantes y ${entero(vr.casi_constantes)} casi constantes (σ < 0,001)`, `${entero(vr.constantes)} constant and ${entero(vr.casi_constantes)} near-constant (σ < 0.001)`) },
    { emoji: "👯", valor: entero(red.sensores_implicados),
      texto: tr("sensores con una pareja que mide casi lo mismo", "sensors with a twin that records almost the same"),
      detalle: tr(`${entero(red.pares_altos)} parejas con |r| > ${dec(red.umbral, 2)}`, `${entero(red.pares_altos)} pairs with |r| > ${dec(red.umbral, 2)}`) },
  ]));

  const ausentes = tarjeta(tr("Datos que faltan", "Missing data"), { emoji: "📡", ancho: "mitad",
    sub: tr("Los huecos se concentran en pocos sensores, algunos vacíos en el 91 %: apunta a sensores que fallan a ratos, no a pérdidas al azar.",
      "Gaps concentrate in a few sensors, some empty 91% of the time: it points to sensors that fail intermittently, not to random loss.") });
  const redund = tarjeta(tr("Sensores repetidos", "Duplicate sensors"), { emoji: "👯", ancho: "mitad",
    sub: tr("Barras cerca de 1 = dos sensores que dicen lo mismo. Se conserva uno de cada pareja para no contar dos veces la misma señal.",
      "Bars near 1 = two sensors saying the same thing. One of each pair is kept so the same signal is not counted twice.") });
  const embudo = tarjeta(tr("Sensores que quedan", "Sensors that remain"), { emoji: "🎛️", ancho: "mitad",
    sub: tr(`De ${entero(emb.iniciales)} a ${entero(emb.finales)} sensores.`, `From ${entero(emb.iniciales)} to ${entero(emb.finales)} sensors.`) },
    h("p", { class: "cifra-grande" }, `${entero(emb.iniciales)} → ${entero(emb.finales)}`));
  const pasos = tarjeta(tr("¿Cómo se limpia?", "How is it cleaned?"), { emoji: "🧹", ancho: "mitad",
    sub: tr("Se aprende solo de unidades correctas, en este orden:", "It is learned from good units only, in this order:") },
    h("ol", { class: "pasos" },
      h("li", {}, tr(`Quita los sensores con más del ${pct(aus.umbral, 0)} de lecturas vacías: −${emb.iniciales - emb.fiables}.`,
        `Remove sensors with over ${pct(aus.umbral, 0)} empty readings: −${emb.iniciales - emb.fiables}.`)),
      h("li", {}, tr(`Quita los que no cambian (desviación típica ≤ 0,001): −${emb.fiables - emb.con_variabilidad}.`,
        `Remove those that do not change (standard deviation ≤ 0.001): −${emb.fiables - emb.con_variabilidad}.`)),
      h("li", {}, tr(`Quita uno de cada pareja repetida (|r| > ${dec(red.umbral, 2)}): −${emb.con_variabilidad - emb.finales}.`,
        `Remove one of each duplicate pair (|r| > ${dec(red.umbral, 2)}): −${emb.con_variabilidad - emb.finales}.`)),
      h("li", {}, tr(`Rellena los huecos con la mediana y pone en la misma escala los ${emb.finales} sensores restantes.`,
        `Fill gaps with the median and put the remaining ${emb.finales} sensors on the same scale.`))),
    nota(tr("En cada prueba de la validación cruzada la limpieza se repite, así que el número de sensores varía ligeramente entre pruebas.",
      "The cleaning is repeated in every cross-validation run, so the number of sensors varies slightly between runs.")));

  // Tabla de sensores con filtro por estado y búsqueda
  const sel = h("select", { name: "estado", "aria-label": tr("Mostrar sensores", "Show sensors") },
    h("option", { value: "" }, tr("Todos los estados", "All statuses")), ...ESTADOS.map((e) => h("option", { value: e }, nombreEstado(e))));
  const buscar = h("input", { name: "buscar", type: "search", placeholder: tr("Buscar sensor, p. ej. sensor_199", "Search sensor, e.g. sensor_199"), "aria-label": tr("Buscar sensor", "Search sensor") });
  const recuento = h("p", { class: "tabla-recuento" });
  const zona = h("div");
  const pintar = () => {
    const q = buscar.value.trim().toLowerCase();
    const filas = (c.datos.sensores as any[]).filter((s) => (!sel.value || s.estado === sel.value) && (!q || s.sensor.includes(q)));
    recuento.textContent = `${entero(filas.length)} ${tr("sensores", "sensors")}${sel.value ? ` · ${nombreEstado(sel.value)}` : ""}`;
    zona.replaceChildren(tablaSobria([tr("Sensor", "Sensor"), tr("Vacíos", "Missing"), tr("Desv. típica", "Std. dev."), tr("Estado", "Status")],
      filas.slice(0, 200).map((s) => [s.sensor, `${dec(s["ausencias_%"], 2)}${tr(" %", "%")}`, dec(s.desv_tipica, 3), h("span", { class: `estado e-${ESTADOS.indexOf(s.estado)}` }, nombreEstado(s.estado))]),
      { numericas: [1, 2] }));
    if (filas.length > 200) zona.append(nota(tr(`Se muestran los 200 primeros de ${entero(filas.length)}. Usa el filtro o la búsqueda para acotar.`,
      `Showing the first 200 of ${entero(filas.length)}. Use the filter or search to narrow down.`)));
  };
  sel.addEventListener("change", pintar);
  buscar.addEventListener("input", pintar);
  pintar();
  const tabla = tarjeta(tr("Estado de cada sensor", "Status of each sensor"), { sello: "recalculado",
    sub: tr("Calculado sobre las 1.463 unidades correctas con las que se aprende la limpieza; los recuentos de arriba usan las 1.567.",
      "Computed on the 1,463 good units the cleaning is learned from; the counts above use all 1,567.") },
    h("div", { class: "filtros" }, sel, buscar), recuento, zona);

  el.append(rejilla(ausentes, redund), rejilla(embudo, pasos), tabla);

  const top = (c.datos.ausencias as any[]).slice(0, 12).map((s) => ({ etiqueta: s.sensor, valor: s.ausencias, color: s.ausencias > aus.umbral ? "#5FD0FF" : "#2C587A" }));
  ausentes.append(grafBarrasH(top, { contenedor: ausentes, formato: (v) => pct(v, 0) }),
    nota(tr(`En celeste, los sensores descartados (más del ${pct(aus.umbral, 0)} vacío).`, `In light blue, the dropped sensors (over ${pct(aus.umbral, 0)} empty).`)));
  const hc = a.histograma_correlacion;
  redund.append(grafHistograma(hc.conteos, hc.bordes, { umbral: red.umbral, etiquetaX: tr("Parecido entre parejas de sensores (|r|)", "Similarity between sensor pairs (|r|)"), contenedor: redund, log: true }));
  embudo.append(grafEmbudo([
    { etiqueta: tr("Iniciales", "Initial"), valor: emb.iniciales }, { etiqueta: tr("Sin tantos huecos", "Few gaps"), valor: emb.fiables },
    { etiqueta: tr("Que cambian", "That vary"), valor: emb.con_variabilidad }, { etiqueta: tr("Finales", "Final"), valor: emb.finales },
  ], embudo));
}
