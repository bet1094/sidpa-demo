import { describe, expect, it, vi } from "vitest";
import { datosLocales } from "../test-datos";

vi.mock("../datos", async (orig) => ({
  ...(await orig<typeof import("../datos")>()),
  cargar: async (n: string) => datosLocales(n),
}));

const montar = async (modulo: { render: (el: HTMLElement) => Promise<void> }) => {
  const el = document.createElement("div");
  document.body.append(el);
  await modulo.render(el);
  return el;
};

describe("etapa 1 · Visión general", () => {
  it("muestra unidades, anomalías y el 32 %", async () => {
    const el = await montar(await import("./e1-vision"));
    expect(el.textContent).toContain("1.567");
    expect(el.textContent).toContain("104");
    expect(el.textContent).toContain("32 %");
    expect(el.querySelectorAll(".matriz rect").length).toBe(1567);
  });
  it("ilustra un sensor industrial sin atribuir tipos a los de SECOM", async () => {
    const el = await montar(await import("./e1-vision"));
    const fig = el.querySelector("figure.ilustracion");
    expect(fig?.querySelector("img")?.getAttribute("src")).toContain("media/ilustracion-camara.webp");
    expect(fig?.querySelector("img")?.getAttribute("alt")).toBeTruthy();
    expect(el.textContent).toContain("590 sensores");
    expect(el.textContent).toContain("anonimizado");
    expect(el.textContent).toContain("Ilustración genérica");
  });
});

describe("etapa 2 · Calidad", () => {
  it("muestra la reducción 590 → 265", async () => {
    const el = await montar(await import("./e2-calidad"));
    expect(el.textContent).toContain("590 → 265");
  });
  it("filtra la tabla de sensores por estado", async () => {
    const el = await montar(await import("./e2-calidad"));
    const sel = el.querySelector<HTMLSelectElement>("select[name=estado]")!;
    sel.value = "Redundante";
    sel.dispatchEvent(new Event("change"));
    expect(el.querySelector(".tabla-recuento")?.textContent).toContain("171");
  });
  it("busca un sensor por nombre", async () => {
    const el = await montar(await import("./e2-calidad"));
    const q = el.querySelector<HTMLInputElement>("input[name=buscar]")!;
    q.value = "sensor_199";
    q.dispatchEvent(new Event("input"));
    expect(el.querySelector(".tabla-recuento")?.textContent).toContain("1 ");
  });
});
