// Tema común de los gráficos (Observable Plot) sobre el azul noche del perfil de marca.
import { tr } from "../idioma";
export const C = {
  texto: "#EAF4FB", suave: "#A9C1D2", rejilla: "rgba(169,193,210,.14)", eje: "rgba(169,193,210,.35)",
  serie: "#5FD0FF", secundario: "#2C587A", blanco: "#F4F8FC", azar: "#7D8A9B", superficie: "#071626",
  anomalia: "#F4F8FC",
};
// Escala de prioridad en un solo tono (perfil de marca: lo crítico en celeste, nunca rojo ni naranja),
// de claro a oscuro. Siempre va acompañada del nombre del nivel (codificación secundaria).
export const NIVELES = [
  { n: 1, nombre: tr("Crítico", "Critical"), color: "#5FD0FF" },
  { n: 2, nombre: tr("Alto", "High"), color: "#3F9AC9" },
  { n: 3, nombre: tr("Vigilancia", "Watch"), color: "#2E6890" },
  { n: 4, nombre: "Normal", color: "#2A4560" },
];
/** Acción de cada nivel: los datos la traen en español. */
const ACCIONES_EN: Record<string, string> = {
  "1": "Immediate priority inspection", "2": "Send to inspection", "3": "Monitor; inspect if there is capacity", "4": "Standard production flow",
};
export const accionNivel = (n: number | string, es: string) => tr(es, ACCIONES_EN[String(n)] ?? es);
export const colorNivel = (n: number) => NIVELES[n - 1]?.color ?? C.azar;

export const basePlot = {
  style: { background: "transparent", color: C.suave, fontFamily: "Figtree, system-ui, sans-serif", fontSize: "12px" },
  marginLeft: 48, marginBottom: 40, marginTop: 16, marginRight: 16,
  x: { grid: false, tickSize: 0, labelArrow: "none" as const },
  y: { grid: true, tickSize: 0, labelArrow: "none" as const },
};
