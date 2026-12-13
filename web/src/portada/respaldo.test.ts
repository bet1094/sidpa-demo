import { afterEach, describe, expect, it, vi } from "vitest";
import { datosLocales } from "../test-datos";

vi.mock("../datos", async (orig) => ({
  ...(await orig<typeof import("../datos")>()),
  cargar: async (n: string) => datosLocales(n),
}));

const HREFS = ["#/etapa/1", "#/etapa/2", "#/etapa/3", "#/etapa/4", "#/etapa/5", "#/etapa/6", "#/etapa/7", "#/etapa/8", "#/metodo"];
const esperar = () => new Promise((r) => setTimeout(r, 30));
const hrefs = (raiz: HTMLElement, sel: string) => [...raiz.querySelectorAll<HTMLAnchorElement>(sel)].map((a) => a.getAttribute("href"));
const tamano = (w: number, h: number) => {
  Object.defineProperty(window, "innerWidth", { value: w, configurable: true });
  Object.defineProperty(window, "innerHeight", { value: h, configurable: true });
};

afterEach(() => { vi.resetModules(); tamano(1024, 768); });

describe("portada · fábrica pulsable", () => {
  it("en pantalla ancha cada estación es un enlace con el nombre real de su página, y no necesita WebGL", async () => {
    tamano(1280, 800);
    const { montarPortada } = await import("./index");
    const raiz = document.createElement("div");
    expect(() => montarPortada(raiz)).not.toThrow();
    await esperar();
    expect(hrefs(raiz, "a.rotulo")).toEqual(HREFS);
    const textos = [...raiz.querySelectorAll("a.rotulo .rotulo-titulo")].map((t) => t.textContent);
    expect(textos).toEqual(["Visión General", "Calidad", "Exploración", "Detección · Comparación", "Detección · Puntuación",
      "Explicabilidad", "Priorización", "Simulador", "Método"]);
    expect(raiz.querySelector(".portada-respaldo")).toBeNull();
    // la tarjeta lleva solo el título, sin descripción ni número de etapa
    expect(raiz.querySelector("a.rotulo .rotulo-ficha, a.rotulo .rotulo-num")).toBeNull();
    // la línea «Trabajo Fin de Máster · …» va solo en los créditos, no repetida sobre el título
    expect(raiz.querySelector(".portada-kicker")).toBeNull();
    expect(raiz.querySelector("h1")?.textContent).toBe("SIDPA");
    expect(raiz.querySelector("canvas")).toBeNull();
  });

  it("las máquinas también se pulsan, pero no duplican el enlace para el teclado ni los lectores", async () => {
    tamano(1280, 800);
    const { montarPortada } = await import("./index");
    const raiz = document.createElement("div");
    montarPortada(raiz);
    const zonas = [...raiz.querySelectorAll<HTMLAnchorElement>("a.zona")];
    expect(zonas.map((z) => z.getAttribute("href"))).toEqual(HREFS);
    expect(zonas.every((z) => z.getAttribute("tabindex") === "-1" && z.getAttribute("aria-hidden") === "true")).toBe(true);
  });

  it("en móvil muestra la imagen con números y, debajo, la lista de las 9 páginas", async () => {
    tamano(375, 812);
    const { montarPortada } = await import("./index");
    const raiz = document.createElement("div");
    montarPortada(raiz);
    await esperar();
    expect(raiz.querySelector(".portada")?.classList.contains("estrecha")).toBe(true);
    expect(hrefs(raiz, ".portada-respaldo a")).toEqual(HREFS);
    expect(hrefs(raiz, "a.zona")).toEqual(HREFS);
  });

  it("al girar o redimensionar la pantalla cambia de modo sin recargar", async () => {
    tamano(1280, 800);
    const { montarPortada } = await import("./index");
    const raiz = document.createElement("div");
    montarPortada(raiz);
    tamano(375, 812);
    window.dispatchEvent(new Event("resize"));
    await new Promise((r) => setTimeout(r, 250));
    expect(raiz.querySelector(".portada")?.classList.contains("estrecha")).toBe(true);
    expect(hrefs(raiz, ".portada-respaldo a")).toEqual(HREFS);
  });
});
