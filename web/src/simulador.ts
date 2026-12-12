// Réplica en TypeScript de src/prioritization.py (curva de ganancia, inspección, coste).
// Trabaja sobre `orden` (índices de mayor a menor puntuación, calculados en Python para
// reproducir sus empates) y `y` (1 = anomalía real).

export interface ResultadoInspeccion {
  k: number; n: number; total_anomalias: number; detectadas: number; recall: number;
  precision: number; azar_esperado: number; azar_recall: number; lift: number;
}
export interface PuntoCoste { k: number; frac: number; detectadas: number; coste: number }
export interface PoliticaOptima {
  k_opt: number; frac_opt: number; detectadas: number; total: number; coste_opt: number;
  coste_sin_sistema: number; coste_inspeccionar_todo: number; ahorro: number; ahorro_pct: number;
}
export interface FilaSensibilidad {
  ratio: number; pct_inspeccionado: number; detectadas: number; total: number; pct_detectadas: number;
}

/** round() de Python: redondeo al par en los empates exactos. */
export function redondeoPar(x: number): number {
  const f = Math.floor(x);
  const d = x - f;
  if (d > 0.5) return f + 1;
  if (d < 0.5) return f;
  return f % 2 === 0 ? f : f + 1;
}

const cache = new WeakMap<number[], Int32Array>();
/** Anomalías acumuladas siguiendo el orden de inspección: acum[i] = detectadas en las i+1 primeras. */
export function acumuladas(orden: number[], y: number[]): Int32Array {
  const hit = cache.get(orden);
  if (hit && hit.length === orden.length) return hit;
  const acum = new Int32Array(orden.length);
  let s = 0;
  orden.forEach((idx, i) => { s += y[idx]; acum[i] = s; });
  cache.set(orden, acum);
  return acum;
}

const total = (y: number[]) => y.reduce((a, b) => a + b, 0);

export function resultadoInspeccion(orden: number[], y: number[], fraccion: number): ResultadoInspeccion {
  const n = y.length;
  const k = Math.max(0, Math.min(redondeoPar(fraccion * n), n));
  const t = total(y);
  const det = k > 0 ? acumuladas(orden, y)[k - 1] : 0;
  const azar = (t * k) / n;
  return {
    k, n, total_anomalias: t, detectadas: det,
    recall: t ? det / t : 0, precision: k ? det / k : 0,
    azar_esperado: azar, azar_recall: t ? azar / t : 0,
    lift: azar ? det / azar : NaN,
  };
}

export function detectadasNotebook(orden: number[], y: number[], fraccion: number): number {
  const n = y.length;
  const i = Math.min(Math.trunc(fraccion * n), n - 1);
  return acumuladas(orden, y)[i] / total(y);
}

export function curvaCoste(orden: number[], y: number[], ci: number, ce: number): PuntoCoste[] {
  const n = y.length;
  const t = total(y);
  const acum = acumuladas(orden, y);
  return Array.from(acum, (a, i) => ({
    k: i + 1, frac: (i + 1) / n, detectadas: a, coste: ci * (i + 1) + ce * (t - a),
  }));
}

/** Punto de la curva de coste para un k_opt (1-based, como lo da politicaOptima). */
export function puntoOptimo(curva: PuntoCoste[], kOpt: number): PuntoCoste {
  return curva[Math.min(Math.max(kOpt, 1), curva.length) - 1];
}

export function politicaOptima(orden: number[], y: number[], ci: number, ce: number): PoliticaOptima {
  const c = curvaCoste(orden, y, ci, ce);
  const n = c.length;
  const t = total(y);
  let i = 0;
  for (let j = 1; j < n; j++) if (c[j].coste < c[i].coste) i = j; // primer mínimo, como argmin
  const sin = ce * t;
  const todo = ci * n;
  const mejor = Math.min(sin, todo);
  const opt = c[i].coste;
  return {
    k_opt: i + 1, frac_opt: (i + 1) / n, detectadas: c[i].detectadas, total: t,
    coste_opt: opt, coste_sin_sistema: sin, coste_inspeccionar_todo: todo,
    ahorro: mejor - opt, ahorro_pct: (100 * (mejor - opt)) / mejor,
  };
}

export function sensibilidad(orden: number[], y: number[], ratios: number[]): FilaSensibilidad[] {
  return ratios.map((r) => {
    const p = politicaOptima(orden, y, 1, r);
    return {
      ratio: r, pct_inspeccionado: 100 * p.frac_opt, detectadas: p.detectadas, total: p.total,
      pct_detectadas: (100 * p.detectadas) / p.total,
    };
  });
}

/** Lado de la etiqueta del óptimo: a la derecha del punto, salvo cerca del borde derecho del gráfico. */
export function etiquetaOptimo(frac: number): { textAnchor: "start" | "end"; dx: number } {
  return frac > 0.6 ? { textAnchor: "end", dx: -12 } : { textAnchor: "start", dx: 12 };
}
