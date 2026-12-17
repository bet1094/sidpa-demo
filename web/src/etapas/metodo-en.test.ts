import { describe, expect, it } from "vitest";
import { textoMetodoEn } from "./metodo-en";

describe("tabla de Método en inglés (los datos vienen en español)", () => {
  it.each([
    ["Nivel 1 - Crítico: anomalías", "Level 1 - Critical: defective"],
    ["Coste: unidades a inspeccionar (óptimo 20:1)", "Cost: units to inspect (optimum 20:1)"],
    ["Informe unidad 634: contribución 2", "Unit 634 report: contribution 2"],
    ["SHAP global #3: sensor_171", "Global SHAP #3: sensor_171"],
    ["Posición en la demo: 4", "Position in the demo: 4"],
    ["exacto", "exact"],
    ["Pares redundantes (|r| > 0,95)", "Redundant pairs (|r| > 0.95)"],
  ])("%s → %s", (es, en) => expect(textoMetodoEn(es)).toBe(en));
  it("no deja palabras en español en ninguna fila conocida", () => {
    const filas = ["Anomalías detectadas al 20 % (%)", "DBSCAN: anomalías capturadas como ruido (%)", "Sensores tras descartar sin variabilidad", "Puntuación de la unidad del caso", "ROC-AUC out-of-fold (comprobación)", "No recalculado: se muestra el valor histórico", "El notebook lo imprime redondeado a entero", "Lecturas ausentes globales (%)", "Sensores con > 50 % ausente"];
    for (const f of filas) expect(textoMetodoEn(f)).not.toMatch(/[áéíóúñ]|\b(de|la|el|con|las|los|unidades|anomalías|sensores)\b/i);
  });
});
