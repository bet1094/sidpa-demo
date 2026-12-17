import { describe, expect, it, vi } from "vitest";
import { datosLocales } from "../test-datos";

vi.mock("../datos", async (orig) => ({
  ...(await orig<typeof import("../datos")>()),
  cargar: async (n: string) => datosLocales(n),
}));

describe("portada · créditos del TFM", () => {
  it("dice que es un TFM del Máster en Data Analytics de la VIU, con autora, tutor y convocatoria", async () => {
    const { montarPortada } = await import("./index");
    const raiz = document.createElement("div");
    montarPortada(raiz);
    const c = raiz.querySelector(".portada-creditos")!;
    expect(c).not.toBeNull();
    const t = c.textContent!;
    for (const s of ["Trabajo Fin de Máster", "Máster en Data Analytics", "2025-2026", "Betzabeth Querales", "Gabriel Marín"]) expect(t).toContain(s);
    const logo = c.querySelector("img")!;
    expect(logo.getAttribute("alt")).toBe("Universidad Internacional de Valencia");
    expect(logo.getAttribute("src")).toContain("media/logo-viu-claro.webp");
  });
  it("el título es solo el texto SIDPA (sin símbolo), con su bajada y un único botón al recorrido", async () => {
    const { montarPortada } = await import("./index");
    const raiz = document.createElement("div");
    montarPortada(raiz);
    expect(raiz.querySelector(".portada-titular h1")?.textContent).toBe("SIDPA");
    expect(raiz.querySelector(".emblema")).toBeNull();
    const botones = [...raiz.querySelectorAll<HTMLAnchorElement>(".portada-titular a.boton")];
    expect(botones.map((b) => [b.textContent, b.getAttribute("href")])).toEqual([["Ver el recorrido", "#/etapa/1"]]);
  });
});

describe("Sobre el proyecto · autoría", () => {
  it("muestra autora, tutor y convocatoria en lugar de los huecos pendientes", async () => {
    const el = document.createElement("div");
    await (await import("../proyecto")).montarProyecto(el);
    const t = el.querySelector(".pares")!.textContent!;
    for (const s of ["Betzabeth Querales", "Gabriel Marín", "2025-2026"]) expect(t).toContain(s);
    expect(el.querySelector(".pares .pendiente")).toBeNull();
  });
});
