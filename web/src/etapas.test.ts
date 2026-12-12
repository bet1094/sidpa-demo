import { describe, expect, it, vi } from "vitest";
import resumen from "../public/data/resumen.json";

vi.mock("./datos", async (orig) => ({
  ...(await orig<typeof import("./datos")>()),
  cargar: async (n: string) => (n === "resumen" ? resumen : {}),
}));

describe("cifras de la etapa 1", () => {
  it("muestra la prevalencia real (6,6 %)", async () => {
    const { ETAPAS } = await import("./etapas");
    const c = await ETAPAS[0].cifras();
    expect(c[1].etiqueta).toBe("anomalías reales (6,6 %)");
  });
});
