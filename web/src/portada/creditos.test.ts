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
  it("lleva un emblema junto al título SIDPA, decorativo para lectores de pantalla", async () => {
    const { montarPortada } = await import("./index");
    const raiz = document.createElement("div");
    montarPortada(raiz);
    const em = raiz.querySelector(".portada-marca .emblema")!;
    expect(em.getAttribute("aria-hidden")).toBe("true");
    expect(em.querySelector("svg")).not.toBeNull();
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
