import { describe, expect, it, vi } from "vitest";
import { datosLocales } from "./test-datos";
vi.mock("./datos", async (o) => ({ ...(await o<typeof import("./datos")>()), cargar: async (n: string) => datosLocales(n) }));

describe("Sobre el Proyecto · botones de la autora", () => {
  it("lleva dos botones, a su GitHub y a su LinkedIn, que abren en otra pestaña", async () => {
    const { montarProyecto } = await import("./proyecto");
    const raiz = document.createElement("div");
    await montarProyecto(raiz);
    const b = [...raiz.querySelectorAll<HTMLAnchorElement>("a.boton-perfil")];
    expect(b.map((a) => [a.textContent?.trim(), a.href])).toEqual([
      ["GitHub", "https://github.com/bet1094"],
      ["LinkedIn", "https://www.linkedin.com/in/betzabeth-querales"],
    ]);
    expect(b.every((a) => a.target === "_blank" && a.rel.includes("noopener"))).toBe(true);
  });
});
