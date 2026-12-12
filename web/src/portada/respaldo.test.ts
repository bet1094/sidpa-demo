import { afterEach, describe, expect, it, vi } from "vitest";
import { datosLocales } from "../test-datos";

vi.mock("../datos", async (orig) => ({
  ...(await orig<typeof import("../datos")>()),
  cargar: async (n: string) => datosLocales(n),
}));

const HREFS = ["#/etapa/1", "#/etapa/2", "#/etapa/3", "#/etapa/4", "#/etapa/5", "#/etapa/6", "#/etapa/7", "#/etapa/8", "#/metodo"];
const esperar = () => new Promise((r) => setTimeout(r, 30));
const enlaces = (raiz: HTMLElement) => [...raiz.querySelectorAll<HTMLAnchorElement>(".portada-respaldo a")].map((a) => a.getAttribute("href"));

afterEach(() => { vi.resetModules(); vi.doUnmock("../tres/webgl"); vi.doUnmock("./escena"); });

describe("portada · respaldo", () => {
  it("sin WebGL (jsdom) pinta la lista de 9 enlaces y no lanza", async () => {
    const { montarPortada } = await import("./index");
    const raiz = document.createElement("div");
    expect(() => montarPortada(raiz)).not.toThrow();
    await esperar();
    expect(enlaces(raiz)).toEqual(HREFS);
    expect(raiz.querySelector("h1")?.textContent).toBe("SIDPA");
  });

  it("por debajo de 768 px usa la lista aunque haya WebGL", async () => {
    vi.doMock("../tres/webgl", () => ({ hayWebGL: () => true }));
    const escena = vi.fn();
    vi.doMock("./escena", () => ({ montarEscena: escena }));
    Object.defineProperty(window, "innerWidth", { value: 375, configurable: true });
    const { montarPortada } = await import("./index");
    const raiz = document.createElement("div");
    montarPortada(raiz);
    await esperar();
    expect(enlaces(raiz)).toEqual(HREFS);
    expect(escena).not.toHaveBeenCalled();
    Object.defineProperty(window, "innerWidth", { value: 1024, configurable: true });
  });

  it("si la escena 3D falla (sin memoria, contexto perdido) cae a la lista, nunca a una pantalla negra", async () => {
    vi.doMock("../tres/webgl", () => ({ hayWebGL: () => true }));
    vi.doMock("./escena", () => ({ montarEscena: () => { throw new Error("Error creating WebGL context."); } }));
    Object.defineProperty(window, "innerWidth", { value: 1360, configurable: true });
    const { montarPortada } = await import("./index");
    const raiz = document.createElement("div");
    montarPortada(raiz);
    await esperar();
    expect(enlaces(raiz)).toEqual(HREFS);
    Object.defineProperty(window, "innerWidth", { value: 1024, configurable: true });
  });
});
