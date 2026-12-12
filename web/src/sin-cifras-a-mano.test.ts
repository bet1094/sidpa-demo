import { describe, expect, it, vi } from "vitest";
import { datosLocales } from "./test-datos";

// Con un retrato alterado, las páginas deben mostrar las cifras alteradas: prueba de que salen de los datos.
const alterado = () => {
  const r = datosLocales("resumen");
  r.datos.retrato = { ...r.datos.retrato, unidades: 9999, sensores: 777, anomalias: 55 };
  return r;
};
vi.mock("./datos", async (orig) => ({
  ...(await orig<typeof import("./datos")>()),
  cargar: async (n: string) => (n === "resumen" ? alterado() : datosLocales(n)),
}));

describe("ninguna cifra escrita a mano", () => {
  it("Método toma unidades, sensores y anomalías del resumen", async () => {
    const el = document.createElement("div");
    await (await import("./etapas/metodo")).render(el);
    const t = el.textContent ?? "";
    expect(t).toContain("9.999");
    expect(t).toContain("777 sensores");
    expect(t).toContain("Solo 55 unidades anómalas");
  });
  it("Sobre el proyecto también", async () => {
    const el = document.createElement("div");
    await (await import("./proyecto")).montarProyecto(el);
    expect(el.textContent).toContain("9.999 unidades con 777 sensores");
  });
  it("las conclusiones de cabecera no llevan cifras", async () => {
    const { ETAPAS } = await import("./etapas");
    for (const e of ETAPAS) expect(e.conclusion, e.titulo).not.toMatch(/\d/);
  });
});
