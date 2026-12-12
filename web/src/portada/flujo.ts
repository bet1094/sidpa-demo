// Partículas del flujo: cada una es una unidad real de SECOM en orden temporal.
// Antes del nodo 7 son luz cian; desde el nodo 7 toman el color de su nivel de prioridad.
import * as THREE from "three";
import type { Unidades } from "../datos";
import { colorNivel } from "../graficos/tema";

const CIAN = new THREE.Color("#7FD8FF");

export interface Flujo { objeto: THREE.Points; actualizar(dt: number): void; liberar(): void; intensificar(v: number): void }

export function crearFlujo(curva: THREE.CatmullRomCurve3, rama: THREE.CatmullRomCurve3, u: Unidades, corteNivel: number, cantidad = 260): Flujo {
  const total = u.id.length; // las unidades ya vienen en orden de fecha
  const pos = new Float32Array(cantidad * 3), col = new Float32Array(cantidad * 3), tam = new Float32Array(cantidad);
  const t = new Float32Array(cantidad), unidad = new Int32Array(cantidad), enRama = new Uint8Array(cantidad);
  const colores = [1, 2, 3, 4].map((n) => new THREE.Color(colorNivel(n)));
  let siguiente = 0;
  const asignar = (i: number, t0: number) => {
    unidad[i] = siguiente; siguiente = (siguiente + 1) % total;
    t[i] = t0; enRama[i] = i % 9 === 0 ? 1 : 0; // una de cada nueve sube por la rama exploratoria
    tam[i] = u.anomalia[unidad[i]] ? 2.2 : 1.4;
  };
  for (let i = 0; i < cantidad; i++) asignar(i, i / cantidad);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("tam", new THREE.BufferAttribute(tam, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uEscala: { value: window.devicePixelRatio * 26 }, uBrillo: { value: 1 } },
    vertexShader: `attribute float tam; varying vec3 vColor; uniform float uEscala;
      void main(){ vColor = color; vec4 mv = modelViewMatrix * vec4(position,1.0);
      gl_PointSize = tam * uEscala / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vColor; uniform float uBrillo;
      void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d);
      gl_FragColor = vec4(vColor * uBrillo, a * a); }`,
    vertexColors: true,
  });
  const puntos = new THREE.Points(geo, mat);
  const tmp = new THREE.Vector3();
  const velocidad = 0.028;
  const colocar = () => {
    for (let i = 0; i < cantidad; i++) {
      const c = enRama[i] ? rama : curva;
      c.getPointAt(Math.min(1, Math.max(0, t[i])), tmp);
      pos.set([tmp.x, tmp.y + Math.sin(i * 7.1) * 0.05, tmp.z + Math.cos(i * 3.3) * 0.08], i * 3);
      const color = !enRama[i] && t[i] >= corteNivel ? colores[u.nivel[unidad[i]] - 1] : CIAN;
      col.set([color.r, color.g, color.b], i * 3);
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
  };
  colocar();
  return {
    objeto: puntos,
    actualizar(dt) {
      for (let i = 0; i < cantidad; i++) {
        t[i] += dt * velocidad * (enRama[i] ? 2.4 : 1);
        if (t[i] > 1) {
          // la rama desemboca de nuevo en la línea principal a la altura del nodo 4
          if (enRama[i]) { enRama[i] = 0; t[i] = 0.36; } else asignar(i, 0);
        }
      }
      colocar();
    },
    intensificar(v) { mat.uniforms.uBrillo.value = v; },
    liberar() { geo.dispose(); mat.dispose(); },
  };
}
