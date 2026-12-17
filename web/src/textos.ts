import type { Procedencia } from "./datos";
import { tr } from "./idioma";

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
  pistaPortada: tr("o pulsa una estación de la línea", "or click any station on the line"),
  verRecorrido: tr("Ver el recorrido", "See the walkthrough"),
  listaEtapas: "Etapas del recorrido",
  metodo: "Método",
};

/** Datos del Trabajo Fin de Máster: una sola fuente para la portada y «Sobre el Proyecto». */
export const tfm = {
  tipo: "Trabajo Fin de Máster",
  master: "Máster en Data Analytics",
  universidad: "Universidad Internacional de Valencia",
  convocatoria: "Convocatoria 2025-2026",
  autora: "Betzabeth Querales",
  tutor: "Gabriel Marín",
  github: "https://github.com/bet1094",
  linkedin: "https://www.linkedin.com/in/betzabeth-querales",
};
