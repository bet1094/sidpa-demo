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
    expect([c[1].valor, c[1].etiqueta, c[1].detalle]).toEqual(["1 de cada 15", "salió defectuosa", "104 unidades (6,6 %)"]);
  });
});
