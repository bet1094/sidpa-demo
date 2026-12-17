// La tabla de contraste de Método viene en español en metodo.json; aquí se traduce cada texto al inglés.
const FRASES: Record<string, string> = {
  "Unidades": "Units", "Sensores iniciales": "Initial sensors", "Anomalías (Fail)": "Defective (Fail)", "Prevalencia (%)": "Prevalence (%)",
  "Lecturas ausentes globales (%)": "Overall missing readings (%)", "Sensores con alguna ausencia": "Sensors with any missing value",
  "Sensores con > 50 % ausente": "Sensors with > 50% missing", "Sensores constantes": "Constant sensors", "Sensores casi constantes": "Near-constant sensors",
  "Sensores implicados en redundancia": "Sensors involved in redundancy", "Sensores tras descartar no fiables": "Sensors after dropping unreliable ones",
  "Sensores tras descartar sin variabilidad": "Sensors after dropping non-varying ones", "Sensores finales del motor": "Final model sensors",
  "DBSCAN: eps automático": "DBSCAN: automatic eps", "DBSCAN: grupos encontrados": "DBSCAN: groups found", "DBSCAN: puntos de ruido": "DBSCAN: noise points",
  "DBSCAN: anomalías en el ruido": "DBSCAN: defective units in noise", "DBSCAN: anomalías capturadas como ruido (%)": "DBSCAN: defective units caught as noise (%)",
  "Motor seleccionado": "Selected model", "ROC-AUC out-of-fold (comprobación)": "Out-of-fold ROC-AUC (check)", "Unidad del caso individual": "Single-case unit",
  "Puntuación de la unidad del caso": "Score of the case unit", "Anomalías detectadas al 20 % (%)": "Defective found at 20% (%)",
  "Coste total con SIDPA": "Total cost with SIDPA", "Coste: anomalías detectadas en el óptimo": "Cost: defective found at the optimum",
  "exacto": "exact", "No recalculado: se muestra el valor histórico": "Not recomputed: the recorded value is shown",
  "El notebook lo imprime redondeado a entero": "The notebook prints it rounded to an integer",
};
const PATRONES: [RegExp, string][] = [
  [/^Nivel (\d) - Crítico/, "Level $1 - Critical"], [/^Nivel (\d) - Alto/, "Level $1 - High"], [/^Nivel (\d) - Vigilancia/, "Level $1 - Watch"], [/^Nivel (\d) - Normal/, "Level $1 - Normal"],
  [/: anomalías$/, ": defective"], [/: unidades$/, ": units"],
  [/^Coste: unidades a inspeccionar \(óptimo ([\d:]+)\)$/, "Cost: units to inspect (optimum $1)"],
  [/^Informe unidad (\d+): contribución (\d+)$/, "Unit $1 report: contribution $2"], [/^Informe unidad (\d+): indicio (\d+)$/, "Unit $1 report: sign $2"],
  [/^SHAP global #/, "Global SHAP #"], [/^Posición en la demo: /, "Position in the demo: "],
  [/: PR-AUC medio$/, ": mean PR-AUC"], [/: ROC-AUC medio$/, ": mean ROC-AUC"],
  [/^PCA: varianza (CP\d) \(%\)$/, "PCA: variance $1 (%)"], [/^Pares redundantes \(\|r\| > 0,95\)$/, "Redundant pairs (|r| > 0.95)"],
];

export function textoMetodoEn(s: string): string {
  if (FRASES[s]) return FRASES[s];
  return PATRONES.reduce((t, [re, en]) => t.replace(re, en), s).replace("CP", "PC");
}
