export type NumEtapa = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type Ruta =
  | { tipo: "inicio" }
  | { tipo: "etapa"; n: NumEtapa }
  | { tipo: "metodo" }
  | { tipo: "proyecto" };

export function leerRuta(hash: string): Ruta {
  const h = hash.replace(/^#/, "");
  if (h === "/metodo") return { tipo: "metodo" };
  if (h === "/proyecto") return { tipo: "proyecto" };
  const m = /^\/etapa\/([1-8])$/.exec(h);
  if (m) return { tipo: "etapa", n: Number(m[1]) as NumEtapa };
  return { tipo: "inicio" };
}

export function hashDe(r: Ruta): string {
  switch (r.tipo) {
    case "etapa": return `#/etapa/${r.n}`;
    case "metodo": return "#/metodo";
    case "proyecto": return "#/proyecto";
    default: return "#/";
  }
}

export function irA(r: Ruta): void {
  const h = hashDe(r);
  if (location.hash !== h) location.hash = h;
}

/** Posición en el recorrido: 1–8 las etapas, 9 Método; 0 portada y proyecto. */
export function posicion(r: Ruta): number {
  return r.tipo === "etapa" ? r.n : r.tipo === "metodo" ? 9 : 0;
}

export function rutaDePosicion(p: number): Ruta {
  if (p >= 1 && p <= 8) return { tipo: "etapa", n: p as NumEtapa };
  if (p === 9) return { tipo: "metodo" };
  return { tipo: "inicio" };
}
