import { describe, expect, it } from "vitest";
import { ETAPAS } from "../etapas";

const montar = async (i: number) => {
  const { montarSeccion } = await import("./seccion");
  const raiz = document.createElement("div");
  await montarSeccion(raiz, { ...ETAPAS[i], cifras: async () => [], render: async () => {} });
  return raiz;
};

describe("título de etapa con detalle", () => {
  it("lleva el número de la etapa como marca de agua", async () => {
    const raiz = await montar(4); // etapa 5
    expect(raiz.querySelector(".cabecera-texto")!.getAttribute("data-num")).toBe("05");
  });
  it("dibuja bajo el título la línea de 8 estaciones con la actual encendida (decorativa)", async () => {
    const raiz = await montar(4);
    const traza = raiz.querySelector(".titulo-traza")!;
    expect(traza.getAttribute("aria-hidden")).toBe("true");
    const est = [...traza.querySelectorAll(".traza-estacion")];
    expect(est).toHaveLength(8);
    expect(est.map((e) => e.classList.contains("actual"))).toEqual([false, false, false, false, true, false, false, false]);
    expect(est.slice(0, 4).every((e) => e.classList.contains("hecha"))).toBe(true);
  });
  it("en Método no hay número ni línea de estaciones", async () => {
    const raiz = await montar(ETAPAS.findIndex((e) => e.n === 9));
    expect(raiz.querySelector(".cabecera-texto")!.hasAttribute("data-num")).toBe(false);
    expect(raiz.querySelector(".titulo-traza")).toBeNull();
  });
});
