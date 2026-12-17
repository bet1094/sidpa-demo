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
  cargar: async (n: string) => {
    if (n === "resumen") return alterado();
    const d = datosLocales(n);
    if (n === "simulador") Object.assign(d, { coste_escape: 37, n_simulaciones: 777, semilla: 7 });
    if (n === "shap_local") d.n_sensores = 999;
    return d;
  },
}));

describe("ninguna cifra escrita a mano", () => {
  it("Método toma unidades, sensores y anomalías del resumen", async () => {
    const el = document.createElement("div");
    await (await import("./etapas/metodo")).render(el);
    const t = el.textContent ?? "";
    expect(t).toContain("9.999");
    expect(t).toContain("777 sensores");
    expect(t).toContain("Solo 55 unidades defectuosas");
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
  it("el simulador toma costes, simulaciones y semilla de los datos", async () => {
    const { ETAPAS } = await import("./etapas");
    const cab = (await ETAPAS.find((e) => e.n === 8)!.cifras()).map((c) => c.valor + " " + c.etiqueta).join(" | ");
    expect(cab).toContain("1 : 37");
    expect(cab).toContain("777");
    const el = document.createElement("div");
    await (await import("./etapas/e8-simulador")).render(el);
    expect(el.textContent).toContain("777 selecciones");
    expect(el.textContent).toContain("semilla 7");
  });
  it("la cascada cuenta los sensores del modelo", async () => {
    const el = document.createElement("div");
    await (await import("./etapas/e6-explicabilidad")).render(el);
    expect(el.textContent).toMatch(/Resto \(9\d\d sensores\)/);
  });
});
