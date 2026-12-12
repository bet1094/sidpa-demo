import { describe, expect, it, vi } from "vitest";
import { ErrorDatos } from "../datos";
import type { Etapa } from "../etapas";
import { textos } from "../textos";
import { montarSeccion } from "./seccion";

function etapa(parcial: Partial<Etapa>): Etapa {
  return {
    n: 2, slug: "calidad", titulo: "Calidad", conclusion: "Conclusión", fondo: "fondo-2",
    procedencias: ["recalculado"], cifras: async () => [], render: async () => {}, ...parcial,
  };
}

describe("montarSeccion", () => {
  it("pinta cabecera, número y sello", async () => {
    const raiz = document.createElement("div");
    await montarSeccion(raiz, etapa({ cifras: async () => [{ valor: "590 → 265", etiqueta: "sensores" }] }));
    expect(raiz.querySelector("h1")?.textContent).toBe("Calidad");
    expect(raiz.textContent).toContain("02");
    expect(raiz.textContent).toContain("Recalculado sobre SECOM");
    expect(raiz.textContent).toContain("590 → 265");
  });

  it("muestra un aviso legible si los datos no cargan", async () => {
    const raiz = document.createElement("div");
    const espia = vi.spyOn(console, "error").mockImplementation(() => {});
    await montarSeccion(raiz, etapa({ cifras: async () => { throw new ErrorDatos("calidad"); } }));
    expect(raiz.querySelector(".aviso")?.textContent).toBe(textos.errorDatos);
    expect(raiz.querySelector("h1")?.textContent).toBe("Calidad");
    espia.mockRestore();
  });

  it("enlaza la etapa anterior y la siguiente", async () => {
    const raiz = document.createElement("div");
    await montarSeccion(raiz, etapa({ n: 2 }));
    const enlaces = [...raiz.querySelectorAll<HTMLAnchorElement>(".pie a")].map((a) => a.getAttribute("href"));
    expect(enlaces).toEqual(["#/etapa/1", "#/etapa/3"]);
  });
});

describe("foco tras navegar", () => {
  it("el título de la sección puede recibir el foco", async () => {
    const raiz = document.createElement("div");
    await montarSeccion(raiz, etapa({}));
    expect(raiz.querySelector("h1")?.getAttribute("tabindex")).toBe("-1");
  });
});
