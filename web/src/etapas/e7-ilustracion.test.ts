import { describe, expect, it, vi } from "vitest";
import { datosLocales } from "../test-datos";

vi.mock("../datos", async (orig) => ({
  ...(await orig<typeof import("../datos")>()),
  cargar: async (n: string) => datosLocales(n),
}));

describe("etapa 7 · ilustración de la inspección", () => {
  it("muestra el cabezal de inspección óptica como ilustración genérica", async () => {
    const el = document.createElement("div");
    document.body.append(el);
    await (await import("./e7-priorizacion")).render(el);
    const fig = el.querySelector("figure.ilustracion");
    expect(fig?.querySelector("img")?.getAttribute("src")).toContain("media/ilustracion-cabezal.webp");
    expect(el.textContent).toContain("Ilustración genérica");
  });
});
