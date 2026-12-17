import type { Procedencia } from "./datos";
import { tr } from "./idioma";

export const SELLOS: Record<Procedencia, string> = {
  recalculado: tr("Recalculado sobre SECOM", "Recomputed on SECOM"),
  historico: tr("Histórico TFM", "Thesis record"),
  simulacion: tr("Simulación sobre SECOM", "Simulation on SECOM"),
  anadida: tr("Añadida en la demo", "Added in the demo"),
};

export const textos = {
  marca: "SIDPA",
  subtitulo: tr("Detección y priorización de anomalías en la fabricación de semiconductores", "Anomaly detection and prioritisation in semiconductor manufacturing"),
  explorar: tr("Explorar", "Explore"),
  sobre: tr("Sobre el Proyecto", "About the Project"),
  volver: tr("Volver a la línea", "Back to the line"),
  anterior: tr("Anterior", "Previous"),
  siguiente: tr("Siguiente", "Next"),
  metodologia: tr("Metodología y notas", "Methodology and notes"),
  errorDatos: tr("No se pudieron cargar los datos de esta sección. Recarga la página para intentarlo de nuevo.", "The data for this section could not be loaded. Reload the page to try again."),
  cargando: tr("Cargando…", "Loading…"),
  pistaPortada: tr("o pulsa una estación de la línea", "or click any station on the line"),
  verRecorrido: tr("Ver el recorrido", "See the walkthrough"),
  listaEtapas: tr("Etapas del recorrido", "Stages of the walkthrough"),
  metodo: tr("Método", "Method"),
  etapa: tr("Etapa", "Stage"),
  cifrasClave: tr("Cifras clave", "Key figures"),
  etapasVecinas: tr("Etapas vecinas", "Neighbouring stages"),
  etapasSidpa: tr("Etapas de SIDPA", "SIDPA stages"),
  autora: tr("Autora", "Author"),
  tutor: tr("Tutor", "Supervisor"),
  cambiarIdioma: tr("Cambiar idioma", "Change language"),
  tituloPagina: tr("SIDPA · Detección y priorización de anomalías", "SIDPA · Anomaly detection and prioritisation"),
};

/** Datos del Trabajo Fin de Máster: una sola fuente para la portada y «Sobre el Proyecto». */
export const tfm = {
  tipo: tr("Trabajo Fin de Máster", "Master’s Thesis"),
  master: tr("Máster en Data Analytics", "Master’s in Data Analytics"),
  universidad: tr("Universidad Internacional de Valencia", "Valencian International University (VIU)"),
  convocatoria: tr("Convocatoria 2025-2026", "2025-2026 cohort"),
  autora: "Betzabeth Querales",
  tutor: "Gabriel Marín",
  github: "https://github.com/bet1094",
  linkedin: "https://www.linkedin.com/in/betzabeth-querales",
};
