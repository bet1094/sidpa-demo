// Disposición de los nodos y las curvas del flujo (unidades de escena).
import * as THREE from "three";

export interface DefNodo { n: number; pos: THREE.Vector3 }

export const NODOS: DefNodo[] = [
  { n: 1, pos: new THREE.Vector3(-8.4, -0.4, 0) },
  { n: 2, pos: new THREE.Vector3(-5.6, -0.4, 0) },
  { n: 3, pos: new THREE.Vector3(-3.4, 2.1, -1.2) },
  { n: 4, pos: new THREE.Vector3(-1.4, -0.4, 0) },
  { n: 5, pos: new THREE.Vector3(1.3, -0.4, 0) },
  { n: 6, pos: new THREE.Vector3(3.9, -0.4, 0) },
  { n: 7, pos: new THREE.Vector3(6.4, -0.4, 0) },
  { n: 8, pos: new THREE.Vector3(9.0, -0.4, 0) },
  { n: 9, pos: new THREE.Vector3(0, 3.3, -3.2) }, // Método: esfera holográfica, centro y por encima
];
export const posDe = (n: number) => NODOS.find((d) => d.n === n)!.pos;

/** Línea principal: entra por la izquierda, recorre 1 → 2 → 4 → 5 → 6 → 7 → 8 y sale por la derecha. */
export function curvaPrincipal(): THREE.CatmullRomCurve3 {
  const ent = new THREE.Vector3(-12.5, -0.4, 0.4), sal = new THREE.Vector3(12.5, -0.4, 0.4);
  return new THREE.CatmullRomCurve3([ent, posDe(1), posDe(2), posDe(4), posDe(5), posDe(6), posDe(7), posDe(8), sal], false, "centripetal");
}

/** Rama exploratoria: sale de 2, sube a 3 y vuelve a la línea antes de 4 (no alimenta al motor). */
export function curvaRama(): THREE.CatmullRomCurve3 {
  const a = posDe(2), b = posDe(3), c = posDe(4);
  return new THREE.CatmullRomCurve3([a, new THREE.Vector3(a.x + 0.9, a.y + 1.4, -0.5), b,
    new THREE.Vector3(c.x - 0.9, c.y + 1.4, -0.5), c], false, "centripetal");
}

/** Fracción de la curva principal a partir de la cual el flujo toma el color de su nivel (nodo 7). */
export function fraccionNodo(curva: THREE.CatmullRomCurve3, n: number, muestras = 400): number {
  const p = posDe(n);
  let mejor = 0, dist = Infinity;
  for (let i = 0; i <= muestras; i++) {
    const d = curva.getPointAt(i / muestras).distanceToSquared(p);
    if (d < dist) { dist = d; mejor = i / muestras; }
  }
  return mejor;
}
