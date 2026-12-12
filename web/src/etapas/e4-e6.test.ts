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

describe("etapa 4 · comparación", () => {
  it("compara 4 detectores y marca el autoencoder como histórico", async () => {
    const el = await montar(await import("./e4-comparacion"));
    const filas = [...el.querySelectorAll(".tabla tbody tr")];
    expect(filas.length).toBe(4);
    const ae = filas.find((f) => f.textContent?.includes("Autoencoder"))!;
    expect(ae.textContent).toContain("Histórico TFM");
  });
});

describe("etapa 5 · puntuación", () => {
  it("filtra el ranking a las 104 anómalas", async () => {
    const el = await montar(await import("./e5-puntuacion"));
    const sel = el.querySelector<HTMLSelectElement>("select[name=clase]")!;
    sel.value = "anomalas";
    sel.dispatchEvent(new Event("change"));
    expect(el.querySelector(".ranking .tabla-recuento")?.textContent).toContain("104 unidades");
  });
  it("consulta la primera y la última unidad sin error", async () => {
    const { consultaUnidad } = await import("./e5-puntuacion");
    const u0 = await consultaUnidad(0);
    const uN = await consultaUnidad(1566);
    expect(u0.id).toBe(0);
    expect(uN.id).toBe(1566);
    expect(u0.posicion).toBeGreaterThanOrEqual(1);
    expect(uN.posicion).toBeLessThanOrEqual(1567);
    expect(u0.accion.length).toBeGreaterThan(0);
  });
  it("rechaza un número fuera de rango con un aviso", async () => {
    const el = await montar(await import("./e5-puntuacion"));
    const inp = el.querySelector<HTMLInputElement>("input[name=unidad]")!;
    inp.value = "5000";
    inp.dispatchEvent(new Event("change"));
    expect(el.querySelector(".consulta .aviso-campo")?.textContent).toContain("0 a 1.566");
  });
});

describe("etapa 6 · explicabilidad", () => {
  it("explica la unidad 634 por defecto con sensor_199 entre los indicios", async () => {
    const el = await montar(await import("./e6-explicabilidad"));
    const inf = el.querySelector(".informe")!;
    expect(inf.textContent).toContain("Unidad 634");
    expect(inf.textContent).toContain("sensor_199");
  });
});
