import { describe, expect, it } from "vitest";
import { enTitulo } from "./formato";

describe("títulos con mayúscula en cada palabra", () => {
  it.each([
    ["Visión general", "Visión General"],
    ["Detección · comparación", "Detección · Comparación"],
    ["Sobre el proyecto", "Sobre el Proyecto"],
    ["Curva de ganancia frente al azar", "Curva de Ganancia frente al Azar"],
    ["SHAP local: por qué una unidad concreta es sospechosa", "SHAP Local: Por Qué una Unidad Concreta Es Sospechosa"],
    ["Descomposición de la unidad 634", "Descomposición de la Unidad 634"],
    ["el sensor_116 y la PCA 3D", "El sensor_116 y la PCA 3D"],
  ])("%s → %s", (de, a) => expect(enTitulo(de)).toBe(a));
});

describe("los títulos de la web van en formato título", () => {
  it("las etapas", async () => {
    const { ETAPAS } = await import("./etapas");
    for (const e of ETAPAS) expect(e.titulo).toBe(enTitulo(e.titulo));
  });
  it("las tarjetas", async () => {
    const { tarjeta } = await import("./graficos/comunes");
    expect(tarjeta("Unidades inspeccionadas").querySelector("h3")?.textContent).toBe("Unidades Inspeccionadas");
  });
});
