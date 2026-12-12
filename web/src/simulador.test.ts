import { describe, expect, it } from "vitest";
import fixtures from "../public/data/fixtures.json";
import unidades from "../public/data/unidades.json";
import {
  detectadasNotebook, politicaOptima, redondeoPar, resultadoInspeccion, sensibilidad,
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
