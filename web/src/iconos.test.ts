import { describe, expect, it } from "vitest";
import { ICONOS, icono } from "./iconos";
import { ETAPAS } from "./etapas";

describe("iconos", () => {
  it("cada etapa tiene un icono del juego", () => {
    for (const e of ETAPAS) expect(ICONOS[e.icono], e.titulo).toBeDefined();
  });
  it("los iconos son decorativos y heredan el color", () => {
    const i = icono("fabrica");
    expect(i.getAttribute("aria-hidden")).toBe("true");
    expect(i.querySelector("svg")?.getAttribute("stroke")).toBe("currentColor");
  });
  it("la cabecera de la sección lleva el icono de la etapa", async () => {
    const { montarSeccion } = await import("./plantilla/seccion");
    const raiz = document.createElement("div");
    await montarSeccion(raiz, { ...ETAPAS[1], cifras: async () => [], render: async () => {} });
    expect(raiz.querySelector(".num-etapa .icono svg")).not.toBeNull();
  });
});
