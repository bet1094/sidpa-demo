const nf = (d: number) => new Intl.NumberFormat("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: true });
/** Enteros con punto de miles también para 4 cifras (1.567), como en la demo de Streamlit. */
export function entero(x: number): string {
  const s = Math.round(x).toString();
  return s.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}
export const dec = (x: number, d = 1) => nf(d).format(x);
export const pct = (x: number, d = 1) => `${dec(100 * x, d)} %`;
export const pctDirecto = (x: number, d = 1) => `${dec(x, d)} %`;
