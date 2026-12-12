import type { Procedencia } from "./datos";

export const SELLOS: Record<Procedencia, string> = {
  recalculado: "Recalculado sobre SECOM",
  historico: "Histórico TFM",
  simulacion: "Simulación sobre SECOM",
  anadida: "Añadida en la demo",
};

export const textos = {
  marca: "SIDPA",
  subtitulo: "Detección y priorización de anomalías en la fabricación de semiconductores",
  explorar: "Explorar",
  sobre: "Sobre el Proyecto",
  volver: "Volver a la línea",
  anterior: "Anterior",
  siguiente: "Siguiente",
  metodologia: "Metodología y notas",
  errorDatos: "No se pudieron cargar los datos de esta sección. Recarga la página para intentarlo de nuevo.",
  cargando: "Cargando…",
  pistaPortada: "Elige una etapa · o recorre la línea con las flechas",
  listaEtapas: "Etapas del recorrido",
  metodo: "Método",
};
