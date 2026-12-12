import { describe, expect, it, vi } from "vitest";
import { datosLocales } from "../test-datos";

vi.mock("../datos", async (orig) => ({
  ...(await orig<typeof import("../datos")>()),
  cargar: async (n: string) => datosLocales(n),
}));

describe("etapa 3 · Exploración", () => {
  it("muestra DBSCAN, FCM histórico y la PCA 3D añadida", async () => {
    const el = document.createElement("div");
    document.body.append(el);
    await (await import("./e3-exploracion")).render(el);
    const t = el.textContent ?? "";
    expect(t).toContain("13 de 104");
    expect(t).toContain("Histórico TFM");
    expect(t).toContain("Añadida en la demo");
    expect(t).toContain("8,5 %");
  });

  it("sin WebGL, la PCA 3D cae a un aviso y no rompe la sección", async () => {
    const el = document.createElement("div");
    document.body.append(el);
    await (await import("./e3-exploracion")).render(el);
    expect(el.querySelector(".sin-webgl")).not.toBeNull();
  });

  it("la cifra de cabecera sale de los datos", async () => {
    const x = datosLocales("exploracion");
    x.dbscan.tabla.ruido.anomala = 99;
    vi.doMock("../datos", async (orig) => ({
      ...(await orig<typeof import("../datos")>()),
      cargar: async (n: string) => (n === "exploracion" ? x : datosLocales(n)),
    }));
    vi.resetModules();
    const { ETAPAS } = await import("../etapas");
    const c = await ETAPAS[2].cifras();
    expect(c[2].valor).toBe("99 de 190"); // 99 en ruido + 91 en el grupo
    vi.doUnmock("../datos");
  });
});
