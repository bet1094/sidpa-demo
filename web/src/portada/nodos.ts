// Disposición de la línea de la portada (unidades de escena): ocho estaciones a lo largo de la cinta y la pantalla de Método.
import * as THREE from "three";

export interface DefNodo { n: number; pos: THREE.Vector3 }

/** Separación entre estaciones y extremos de la cinta. */
export const PASO = 2.75;
export const CINTA = { desde: -13.5, hasta: 13.5, z: 1.45, alto: 0.62, ancho: 0.95 };

export const NODOS: DefNodo[] = [
  ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ n, pos: new THREE.Vector3((n - 4.5) * PASO, 0, 0) })),
  { n: 9, pos: new THREE.Vector3(7.2, 4.6, -4.2) }, // Método: pantalla de control, al fondo y por encima
];
export const posDe = (n: number) => NODOS.find((d) => d.n === n)!.pos;

/** Altura sobre la base del nodo donde se ancla su etiqueta. */
export const ALTURA_ETIQUETA: Record<number, number> = { 9: 1.35 };
export const alturaEtiqueta = (n: number) => ALTURA_ETIQUETA[n] ?? 2.55;
