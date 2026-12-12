// Tema común de los gráficos (Observable Plot) sobre fondo oscuro.
export const C = {
  texto: "#E8EEF6", suave: "#9FB0C6", rejilla: "rgba(159,176,198,.14)", eje: "rgba(159,176,198,.35)",
  serie: "#7FD8FF", blanco: "#F4F8FC", azar: "#7D8A9B", superficie: "#070F1A",
  anomalia: "#F4F8FC",
};
// Escala ordinal de prioridad, validada sobre #070F1A (CVD ΔE 11,3; visión normal ΔE 15,5).
// Siempre va acompañada del nombre del nivel (codificación secundaria).
export const NIVELES = [
  { n: 1, nombre: "Crítico", color: "#F2551A" },
  { n: 2, nombre: "Alto", color: "#F2A14C" },
  { n: 3, nombre: "Vigilancia", color: "#9C8A7A" },
  { n: 4, nombre: "Normal", color: "#44709E" },
] as const;
export const colorNivel = (n: number) => NIVELES[n - 1]?.color ?? C.azar;

export const basePlot = {
  style: { background: "transparent", color: C.suave, fontFamily: "Manrope, system-ui, sans-serif", fontSize: "12px" },
  marginLeft: 48, marginBottom: 40, marginTop: 16, marginRight: 16,
  x: { grid: false, tickSize: 0, labelArrow: "none" as const },
  y: { grid: true, tickSize: 0, labelArrow: "none" as const },
};
