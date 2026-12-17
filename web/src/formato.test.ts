import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => { vi.resetModules(); vi.doUnmock("./idioma"); });
const conIdioma = async (l: "es" | "en") => {
  vi.doMock("./idioma", async (o) => ({ ...(await o<typeof import("./idioma")>()), idioma: () => l }));
  return import("./formato");
};

describe("cifras según el idioma", () => {
  it("en español: punto de miles, coma decimal, espacio antes de %", async () => {
    const f = await conIdioma("es");
    expect([f.entero(1567), f.dec(0.1388, 3), f.pct(0.085, 1)]).toEqual(["1.567", "0,139", "8,5 %"]);
  });
  it("en inglés: coma de miles, punto decimal, % pegado", async () => {
    const f = await conIdioma("en");
    expect([f.entero(1567), f.dec(0.1388, 3), f.pct(0.085, 1), f.pctDirecto(20, 0)]).toEqual(["1,567", "0.139", "8.5%", "20%"]);
  });
  it("en inglés no aplica las reglas de mayúsculas del español a los títulos", async () => {
    const f = await conIdioma("en");
    expect(f.enTitulo("How SIDPA ranks units")).toBe("How SIDPA ranks units");
  });
});

describe("títulos con pregunta", () => {
  it("pone mayúscula a la palabra que sigue al ¿, también tras dos puntos", async () => {
    const { enTitulo } = await import("./formato");
    expect(enTitulo("¿cómo se limpia?")).toBe("¿Cómo Se Limpia?");
    expect(enTitulo("Una unidad por dentro: ¿por qué es sospechosa?")).toBe("Una Unidad por Dentro: ¿Por Qué Es Sospechosa?");
    expect(enTitulo("Unidad 634: ¿qué sensores pesaron más?")).toBe("Unidad 634: ¿Qué Sensores Pesaron Más?");
  });
});
