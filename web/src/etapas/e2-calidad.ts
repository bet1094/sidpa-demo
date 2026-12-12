import { cargar } from "../datos";
import { dec, entero, pct } from "../formato";
import { grafBarrasH, grafEmbudo, grafHistograma, h, lectura, nota, rejilla, tablaSobria, tarjeta } from "../graficos/comunes";

/* eslint-disable @typescript-eslint/no-explicit-any */
const ESTADOS = ["Conservado", "Exceso de ausencias", "Sin variabilidad", "Redundante"] as const;

export async function render(el: HTMLElement): Promise<void> {
  const c = await cargar<any>("calidad");
  const a = c.datos.auditoria;
  const aus = a.ausencias, vr = a.variabilidad, red = a.redundancia, emb = a.embudo;

  el.append(lectura([
    { valor: pct(aus.ausencia_global, 1), texto: "lecturas ausentes en todo el conjunto" },
    { valor: entero(aus.sensores_con_huecos), texto: "sensores con alguna ausencia" },
    { valor: entero(aus.sensores_criticos), texto: "sensores con más del 50 % ausente", alerta: true },
    { valor: entero(vr.constantes), texto: "sensores constantes" },
    { valor: entero(vr.casi_constantes), texto: "sensores casi constantes (σ < 0,001)" },
    { valor: entero(red.pares_altos), texto: `pares redundantes (|r| > 0,95), ${entero(red.sensores_implicados)} sensores` },
  ]));

  const ausentes = tarjeta("Valores ausentes", { ancho: "mitad", sub: "La ausencia se concentra en pocos sensores, que llegan al 91 %: apunta a instrumentación intermitente más que a pérdida aleatoria." });
  const redund = tarjeta("Redundancia", { ancho: "mitad", sub: "Correlaciones próximas a 1 indican señales duplicadas. Se conserva una por grupo para que la importancia no se reparta entre equivalentes." });
  const embudo = tarjeta("Reducción de variables", { ancho: "mitad", sub: `De ${entero(emb.iniciales)} a ${entero(emb.finales)} sensores.` },
    h("p", { class: "cifra-grande" }, `${entero(emb.iniciales)} → ${entero(emb.finales)}`));
  const pasos = tarjeta("Cómo se depura", { ancho: "mitad", sub: "El pipeline se ajusta solo con unidades normales, en este orden:" },
    h("ol", { class: "pasos" },
      h("li", {}, `Descarta sensores con más del ${pct(aus.umbral, 0)} de lecturas ausentes: −${emb.iniciales - emb.fiables}.`),
      h("li", {}, `Descarta sensores con desviación típica ≤ 0,001: −${emb.fiables - emb.con_variabilidad}.`),
      h("li", {}, `Descarta un sensor de cada par con |r| > ${dec(red.umbral, 2)}: −${emb.con_variabilidad - emb.finales}.`),
      h("li", {}, `Imputa por la mediana y estandariza los ${emb.finales} sensores restantes.`)),
    nota("En cada pliegue de la validación cruzada el pipeline se reajusta, así que el número de sensores varía ligeramente entre pliegues."));

  // Tabla de sensores con filtro por estado y búsqueda
  const sel = h("select", { name: "estado", "aria-label": "Mostrar sensores" },
    h("option", { value: "" }, "Todos los estados"), ...ESTADOS.map((e) => h("option", { value: e }, e)));
  const buscar = h("input", { name: "buscar", type: "search", placeholder: "Buscar sensor, p. ej. sensor_199", "aria-label": "Buscar sensor" });
  const recuento = h("p", { class: "tabla-recuento" });
  const zona = h("div");
  const pintar = () => {
    const q = buscar.value.trim().toLowerCase();
    const filas = (c.datos.sensores as any[]).filter((s) => (!sel.value || s.estado === sel.value) && (!q || s.sensor.includes(q)));
    recuento.textContent = `${entero(filas.length)} sensores${sel.value ? ` · ${sel.value}` : ""}`;
    zona.replaceChildren(tablaSobria(["Sensor", "Ausencias", "Desv. típica", "Estado"],
      filas.slice(0, 200).map((s) => [s.sensor, `${dec(s["ausencias_%"], 2)} %`, dec(s.desv_tipica, 3), h("span", { class: `estado e-${ESTADOS.indexOf(s.estado)}` }, s.estado)]),
      { numericas: [1, 2] }));
    if (filas.length > 200) zona.append(nota(`Se muestran los 200 primeros de ${entero(filas.length)}. Usa el filtro o la búsqueda para acotar.`));
  };
  sel.addEventListener("change", pintar);
  buscar.addEventListener("input", pintar);
  pintar();
  const tabla = tarjeta("Estado de cada sensor", { sello: "recalculado", sub: "Calculado sobre las 1.463 unidades normales con las que se ajusta el pipeline; los recuentos de la auditoría usan las 1.567." },
    h("div", { class: "filtros" }, sel, buscar), recuento, zona);

  el.append(rejilla(ausentes, redund), rejilla(embudo, pasos), tabla);

  const top = (c.datos.ausencias as any[]).slice(0, 12).map((s) => ({ etiqueta: s.sensor, valor: s.ausencias, color: s.ausencias > aus.umbral ? "#F2A14C" : "#7FD8FF" }));
  ausentes.append(grafBarrasH(top, { contenedor: ausentes, formato: (v) => pct(v, 0) }));
  const hc = a.histograma_correlacion;
  redund.append(grafHistograma(hc.conteos, hc.bordes, { umbral: red.umbral, etiquetaX: "|r| entre pares de sensores", contenedor: redund, log: true }));
  embudo.append(grafEmbudo([
    { etiqueta: "Iniciales", valor: emb.iniciales }, { etiqueta: "Fiables", valor: emb.fiables },
    { etiqueta: "Con variabilidad", valor: emb.con_variabilidad }, { etiqueta: "Finales", valor: emb.finales },
  ], embudo));
}
