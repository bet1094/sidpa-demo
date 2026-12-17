// Tarjetas de cifras clave (KPI): icono animado según lo que mide la cifra, valor, etiqueta y, si es un porcentaje, una barra.
// El icono se deduce del texto para que todas las páginas sigan el mismo criterio; una cifra puede fijarlo a mano.
import { icono, type NombreIcono } from "./iconos";

export type Anim = "radar" | "rebote" | "moneda" | "latido" | "pulso" | "giro" | "trazo" | "flujo";

// El orden importa: lo más específico primero (lo que se mide «frente al azar» antes que el azar mismo).
const REGLAS: [RegExp, NombreIcono, Anim][] = [
  [/versión|scikit/i, "codigo", "pulso"],
  [/resultan an[oó]mal|precisi/i, "diana", "pulso"],
  [/adicionales|detectad|recuperad|capturad|inspeccionando/i, "radar", "radar"],
  [/pr-auc|roc-auc|rendimiento|lift|línea base|tasa media/i, "comparacion", "flujo"],
  [/aleatori|azar/i, "dado", "rebote"],
  [/coste|escape/i, "moneda", "moneda"],
  [/coincid|validaci|indicador/i, "check", "trazo"],
  [/shap|influencia|explica|caso/i, "explicabilidad", "pulso"],
  [/nivel/i, "priorizacion", "flujo"],
  [/redundan|constante|pares/i, "calidad", "pulso"],
  [/ausen|lectura|conjunto de datos/i, "datos", "pulso"],
  [/anomal|crítico|alerta/i, "alerta", "latido"],
  [/sensor/i, "sensor", "pulso"],
  [/unidad|fabricad|inspeccionad/i, "oblea", "giro"],
  [/motor|detector|árbol/i, "ia", "pulso"],
  [/puntuaci/i, "puntuacion", "flujo"],
  [/varianza|componente|grupo|dbscan|fuzzy/i, "exploracion", "flujo"],
  [/tasa/i, "priorizacion", "flujo"],
];

const ANIM_DE: Partial<Record<NombreIcono, Anim>> = Object.fromEntries(REGLAS.map(([, i, a]) => [i, a]));

export function iconoKpi(texto: string, fijo?: NombreIcono): { icono: NombreIcono; anim: Anim } {
  if (fijo) return { icono: fijo, anim: ANIM_DE[fijo] ?? "pulso" };
  const r = REGLAS.find(([re]) => re.test(texto));
  return r ? { icono: r[1], anim: r[2] } : { icono: "diana", anim: "pulso" };
}

/** Fracción (0–1) de la barra si el valor es un porcentaje («32 %», «6,6 %»); null si no lo es. */
export function medidor(valor: string): number | null {
  const m = /^\s*(-?\d+(?:[.,]\d+)?)\s*%\s*$/.exec(valor); // «6,6 %» en español, «6.6%» en inglés
  if (!m) return null;
  return Math.max(0, Math.min(1, parseFloat(m[1].replace(",", ".")) / 100));
}

export interface DatosKpi { valor: string; etiqueta: string; icono?: NombreIcono; alerta?: boolean; emoji?: string; detalle?: string }

/** Monta una tarjeta de KPI. Con `emoji`, el emoji va junto a la cifra (se entiende sin leer) y `detalle` añade el término técnico en gris.
 *  `alerta` marca el hallazgo: celeste, letra más gruesa (perfil de marca: nunca rojo ni naranja). */
export function pintarKpi(c: DatosKpi, tipo: "cifra" | "lectura"): HTMLDivElement {
  const caja = document.createElement("div");
  caja.className = tipo === "cifra" ? "cifra kpi" : "lectura-item kpi";
  if (c.alerta) caja.classList.add("destacada");
  if (c.valor.length > 10) caja.classList.add("kpi-largo"); // nombres de modelo, unidades: letra algo menor para que quepan
  let ic: HTMLElement;
  if (c.emoji) {
    ic = document.createElement("span");
    ic.className = "kpi-emoji";
    ic.setAttribute("aria-hidden", "true");
    ic.textContent = c.emoji;
  } else {
    const { icono: nombre, anim } = iconoKpi(c.etiqueta, c.icono);
    ic = icono(nombre, "kpi-icono");
    ic.dataset.anim = anim;
    ic.dataset.icono = nombre;
  }
  const valor = document.createElement("strong");
  const etiqueta = document.createElement("span");
  if (tipo === "cifra") { valor.className = "cifra-valor"; etiqueta.className = "cifra-etiqueta"; }
  valor.textContent = c.valor;
  etiqueta.textContent = c.etiqueta;
  caja.append(ic, valor, etiqueta);
  if (c.detalle) {
    const d = document.createElement("small");
    d.className = "kpi-detalle";
    d.textContent = c.detalle;
    caja.append(d);
  }
  const f = medidor(c.valor);
  if (f !== null) {
    const barra = document.createElement("span");
    barra.className = "kpi-barra";
    barra.setAttribute("aria-hidden", "true");
    const relleno = document.createElement("i");
    relleno.style.width = `${Math.round(f * 1000) / 10}%`;
    barra.append(relleno);
    caja.append(barra);
  }
  return caja;
}
