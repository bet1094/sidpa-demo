// Posiciones de cada estación sobre la imagen de la fábrica (píxeles de la imagen original, 1344 × 756).
// zona: área pulsable de la máquina. rotulo: recuadro que tapa el rótulo pintado en la imagen
// (generado por IA, con erratas) y lo sustituye por texto real y legible.
export const IMAGEN = { ancho: 1344, alto: 756 } as const;

type Caja = [number, number, number, number]; // x0, y0, x1, y1

export interface Estacion { n: number; zona: Caja; rotulo: Caja }

export const ESTACIONES: Estacion[] = [
  { n: 1, zona: [12, 505, 112, 600], rotulo: [6, 612, 136, 664] },      // brazo robótico de entrada
  { n: 2, zona: [62, 432, 252, 622], rotulo: [44, 351, 213, 436] },     // calidad de datos
  { n: 3, zona: [244, 390, 414, 600], rotulo: [226, 307, 386, 400] },   // exploración
  { n: 4, zona: [416, 340, 600, 560], rotulo: [400, 266, 552, 342] },   // comparación de detectores
  { n: 5, zona: [572, 300, 746, 512], rotulo: [576, 232, 696, 309] },   // detección · puntuación
  { n: 6, zona: [750, 290, 890, 470], rotulo: [710, 191, 856, 268] },   // explicabilidad
  { n: 7, zona: [854, 250, 1002, 440], rotulo: [862, 160, 986, 238] },  // priorización
  { n: 8, zona: [1014, 250, 1146, 432], rotulo: [1024, 169, 1135, 260] }, // simulador
  { n: 9, zona: [1126, 290, 1312, 500], rotulo: [1154, 214, 1306, 313] }, // método
];

/** Líneas de luz del suelo, para los pulsos que viajan de una estación a otra. */
export const RUTAS: string[] = [
  "M380 597 L460 651 L781 557 L672 500",
  "M500 570 L590 567 L612 604 L781 557",
  "M810 552 L1061 470 L961 420",
];

/** Puntos que laten (pantallas, núcleo del detector, niveles de prioridad). */
export const LUCES: { x: number; y: number; r: number; color: "cian" | "naranja" | "rojo" }[] = [
  { x: 330, y: 445, r: 60, color: "cian" },
  { x: 652, y: 448, r: 55, color: "naranja" },
  { x: 721, y: 360, r: 18, color: "rojo" },
  { x: 800, y: 335, r: 42, color: "cian" },
  { x: 932, y: 330, r: 58, color: "naranja" },
  { x: 1095, y: 292, r: 40, color: "cian" },
  { x: 1232, y: 345, r: 48, color: "cian" },
  { x: 158, y: 562, r: 26, color: "rojo" },
  { x: 212, y: 560, r: 22, color: "rojo" },
];

export type ModoPortada = "ancha" | "estrecha";

/** Pantallas estrechas o verticales: imagen a lo ancho con números, y la lista debajo. */
export function modoPortada(vw: number, vh: number): ModoPortada {
  return vw >= 900 && vw / vh >= 1.2 ? "ancha" : "estrecha";
}

/** Escala y desplazamiento de la imagen: siempre a todo el ancho; si sobra alto la baja,
 *  si falta, recorta un poco de techo y de suelo: los rótulos no suben hasta el titular. */
export function encuadre(vw: number, vh: number): { escala: number; dx: number; dy: number } {
  const escala = vw / IMAGEN.ancho;
  const alto = IMAGEN.alto * escala;
  const dy = alto <= vh ? (vh - alto) * 0.75 : (vh - alto) * 0.4;
  return { escala, dx: 0, dy };
}
