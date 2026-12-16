import { describe, expect, it, vi } from "vitest";
import { datosLocales } from "../test-datos";

vi.mock("../datos", async (orig) => ({
  ...(await orig<typeof import("../datos")>()),
  cargar: async (n: string) => datosLocales(n),
}));

const montar = async (m: { render: (el: HTMLElement) => Promise<void> }) => {
  const el = document.createElement("div");
  document.body.append(el);
  await m.render(el);
  return el;
};
const fijar = (el: HTMLElement, sel: string, v: string) => {
  const i = el.querySelector<HTMLInputElement | HTMLSelectElement>(sel)!;
  i.value = v;
  i.dispatchEvent(new Event("input"));
  i.dispatchEvent(new Event("change"));
};

describe("etapa 7 · priorización", () => {
  it("muestra los cuatro niveles con sus umbrales y 32 unidades críticas", async () => {
    const el = await montar(await import("./e7-priorizacion"));
    const t = el.textContent ?? "";
    for (const u of ["P ≥ 98", "P 90–98", "P 75–90", "P < 75"]) expect(t).toContain(u);
    expect(el.querySelector(".piramide .n1")?.textContent).toContain("32");
  });
  it("lista las unidades del nivel elegido", async () => {
    const el = await montar(await import("./e7-priorizacion"));
    fijar(el, "select[name=nivel-lista]", "2");
    expect(el.querySelector(".lista-nivel .tabla-recuento")?.textContent).toContain("125 unidades");
  });
});

describe("etapa 8 · simulador", () => {
  it("al 20 % inspecciona 313 unidades (round de Python) y al 50 % 784", async () => {
    const el = await montar(await import("./e8-simulador"));
    fijar(el, "input[name=porcentaje]", "20");
    expect(el.querySelector(".k-inspeccionadas")?.textContent).toContain("313");
    fijar(el, "input[name=porcentaje]", "50");
    expect(el.querySelector(".k-inspeccionadas")?.textContent).toContain("784");
  });
  it("con ratio 10 la política óptima inspecciona el 12,7 %", async () => {
    const el = await montar(await import("./e8-simulador"));
    fijar(el, "input[name=ratio]", String([2, 5, 10, 15, 20, 30, 50, 75, 100].indexOf(10)));
    expect(el.querySelector(".politica")?.textContent).toContain("12,7 %");
  });
  it("los extremos 1 % y 100 % no fallan", async () => {
    const el = await montar(await import("./e8-simulador"));
    fijar(el, "input[name=porcentaje]", "1");
    fijar(el, "input[name=porcentaje]", "100");
    expect(el.querySelector(".k-inspeccionadas")?.textContent).toContain("1.567");
  });
});

describe("Método", () => {
  it("muestra 63 de 63 indicadores coincidentes", async () => {
    const el = await montar(await import("./metodo"));
    expect(el.textContent).toContain("63 de 63");
  });
});

describe("Sobre el proyecto", () => {
  it("no enseña huecos pendientes al público", async () => {
    const { montarProyecto } = await import("../proyecto");
    const raiz = document.createElement("div");
    await montarProyecto(raiz);
    expect(raiz.textContent).not.toContain("[[pendiente");
    expect(raiz.textContent).toContain("Código en GitHub");
    expect(raiz.querySelector("h1")?.textContent).toBe("Sobre el Proyecto");
  });
});
