import { describe, expect, it } from "vitest";
import { conLimite } from "./transiciones";

describe("conLimite", () => {
  it("resuelve aunque la animación nunca termine", async () => {
    let forzada = false;
    const nunca = { then: () => {}, progress: (p: number) => { forzada = p === 1; } };
    const t0 = Date.now();
    await conLimite(nunca as never, 50);
    expect(Date.now() - t0).toBeLessThan(500);
    expect(forzada).toBe(true);
  });
});

describe("título animado por letras", () => {
  it("agrupa las letras por palabras para que no se corten a mitad de palabra", async () => {
    const { entrar } = await import("./transiciones");
    const vista = document.createElement("div");
    vista.innerHTML = '<article><h1 class="titulo">Detección · Puntuación</h1></article>';
    entrar(vista, { tipo: "inicio" }, { tipo: "etapa", n: 5 });
    const palabras = [...vista.querySelectorAll("h1 .palabra")].map((p) => p.textContent);
    expect(palabras).toEqual(["Detección", "·", "Puntuación"]);
    expect(vista.querySelector("h1")?.textContent).toBe("Detección · Puntuación");
  });
});
