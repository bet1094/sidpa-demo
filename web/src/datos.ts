// Carga de los JSON exportados por scripts/export_web.py, con caché en memoria.

export type Procedencia = "recalculado" | "historico" | "simulacion" | "anadida";
export type NombreDatos =
  | "resumen" | "calidad" | "exploracion" | "deteccion" | "unidades" | "explicabilidad"
  | "shap_local" | "priorizacion" | "simulador" | "metodo";

export interface Unidades {
  procedencia: Procedencia;
  id: number[]; fecha: string[]; score: number[]; percentil: number[];
  nivel: (1 | 2 | 3 | 4)[]; anomalia: number[]; ausencias: number[]; orden: number[];
}
export interface Simulador {
  n_simulaciones: number; semilla: number;
  procedencia: Procedencia;
  banda_azar: { media: number[]; q_inf: number[]; q_sup: number[] };
  coste_inspeccion: number; coste_escape: number;
  ratios_slider: number[]; ratios_sensibilidad: number[];
}
export interface ContribucionShap { sensor: string; valor_z: number; contribucion: number }
export interface Indicio { sensor: string; sentido: "elevado" | "reducido"; desviaciones: number; contribucion: number }

export interface ShapLocal {
  procedencia: Procedencia; base: number; n_sensores: number;
  unidades: Record<string, { contrib: ContribucionShap[]; resto: number; salida: number; puntuacion_final: number; indicios: Indicio[] }>;
}
export interface FilaMetodo {
  indicador: string; notebook: string; demo: string; tolerancia: string; coincide: boolean; nota: string;
}

export class ErrorDatos extends Error {
  constructor(public nombre: NombreDatos, causa?: unknown) {
    super(`No se pudieron cargar los datos «${nombre}»`);
    this.name = "ErrorDatos";
    if (causa) (this as { cause?: unknown }).cause = causa;
  }
}

const cache = new Map<NombreDatos, Promise<unknown>>();

export function cargar<T>(nombre: NombreDatos): Promise<T> {
  let p = cache.get(nombre);
  if (!p) {
    const url = `${import.meta.env.BASE_URL}data/${nombre}.json`;
    p = fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .catch((e) => {
        cache.delete(nombre);
        throw new ErrorDatos(nombre, e);
      });
    cache.set(nombre, p);
  }
  return p as Promise<T>;
}
