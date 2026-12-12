import { describe, expect, it } from "vitest";
import fixtures from "../public/data/fixtures.json";
import unidades from "../public/data/unidades.json";
import {
  curvaCoste, detectadasNotebook, politicaOptima, puntoOptimo, etiquetaOptimo, redondeoPar, resultadoInspeccion, sensibilidad,
} from "./simulador";

const orden = unidades.orden as number[];
const y = unidades.anomalia as number[];
type Fix = Record<string, number>;

function cercano(real: Record<string, number>, esperado: Fix) {
  for (const [k, v] of Object.entries(esperado)) {
    if (v === null) continue;
    expect(real[k], k).toBeCloseTo(v, 8);
  }
}

describe("simulador", () => {
  it("redondea al par como Python", () => {
    expect(redondeoPar(0.5)).toBe(0);
    expect(redondeoPar(1.5)).toBe(2);
    expect(redondeoPar(2.5)).toBe(2);
    expect(redondeoPar(3.7)).toBe(4);
  });

  for (const [f, esperado] of Object.entries(fixtures.inspeccion)) {
    it(`resultadoInspeccion al ${f}`, () => {
      cercano(resultadoInspeccion(orden, y, Number(f)) as unknown as Record<string, number>,
        esperado as Fix);
    });
  }

  for (const [r, esperado] of Object.entries(fixtures.politica)) {
    it(`politicaOptima con ratio ${r}`, () => {
      cercano(politicaOptima(orden, y, 1, Number(r)) as unknown as Record<string, number>,
        esperado as Fix);
    });
  }

  it("sensibilidad coincide con Python", () => {
    const real = sensibilidad(orden, y, [2, 5, 10, 20, 50]);
    expect(real.length).toBe(fixtures.sensibilidad.length);
    real.forEach((fila, i) => cercano(fila as unknown as Record<string, number>,
      fixtures.sensibilidad[i] as Fix));
  });

  it("detectadas al 20 % como el notebook", () => {
    expect(detectadasNotebook(orden, y, 0.2)).toBeCloseTo(fixtures.detectadas_20, 10);
  });
});

describe("punto óptimo de la curva de coste", () => {
  it.each([2, 20, 100])("coincide con la política óptima (ratio %i)", (rt) => {
    const po = politicaOptima(orden, y, 1, rt);
    const p = puntoOptimo(curvaCoste(orden, y, 1, rt), po.k_opt);
    expect(p.k).toBe(po.k_opt);
    expect(p.frac).toBeCloseTo(po.frac_opt, 12);
  });
  it("no se sale de la curva si el óptimo es inspeccionarlo todo", () => {
    const c = curvaCoste([0, 1, 2], [0, 0, 1], 1, 100);
    expect(puntoOptimo(c, 3).k).toBe(3);
  });
});

describe("etiquetaOptimo", () => {
  it("pone el texto a la derecha del punto cuando está en la mitad izquierda", () => {
    expect(etiquetaOptimo(0.001)).toEqual({ textAnchor: "start", dx: 12 });
    expect(etiquetaOptimo(0.4)).toEqual({ textAnchor: "start", dx: 12 });
  });
  it("lo pasa a la izquierda cuando el punto se acerca al borde derecho", () => {
    expect(etiquetaOptimo(0.75)).toEqual({ textAnchor: "end", dx: -12 });
    expect(etiquetaOptimo(1)).toEqual({ textAnchor: "end", dx: -12 });
  });
});
