import { tr } from "../idioma";
// Nube de puntos PCA 3D: normales en azul acero, anómalas en blanco con halo. Arrastrar para girar.
import * as THREE from "three";
import { hayWebGL } from "./webgl";

export function montarNubePCA(el: HTMLElement, pca3: number[][], y: number[], _varianza: number[]): () => void {
  if (!hayWebGL()) {
    el.append(Object.assign(document.createElement("p"), {
      className: "sin-webgl nota",
      textContent: tr("Tu navegador no admite gráficos 3D (WebGL). El mapa 2D de la izquierda muestra la misma información.", "Your browser does not support 3D graphics (WebGL). The 2D map on the left shows the same information."),
    }));
    return () => {};
  }
  const ancho = () => Math.max(280, el.clientWidth);
  const alto = 380;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  renderer.setSize(ancho(), alto);
  renderer.domElement.className = "lienzo-3d";
  renderer.domElement.setAttribute("role", "img");
  renderer.domElement.setAttribute("aria-label", tr("Nube de puntos de las tres primeras componentes principales. Arrastra para girar.", "Point cloud of the first three principal components. Drag to rotate."));
  el.append(renderer.domElement);

  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(40, ancho() / alto, 0.1, 100);
  camara.position.set(0, 0, 9);

  // Escala robusta: percentil 98 del valor absoluto por eje → radio 2,6
  const esc = [0, 1, 2].map((j) => {
    const v = pca3.map((p) => Math.abs(p[j])).sort((a, b) => a - b);
    return 2.6 / (v[Math.floor(v.length * 0.98)] || 1);
  });
  const grupo = new THREE.Group();
  const crear = (filtro: (i: number) => boolean, color: string, tam: number, opacidad: number) => {
    const pos: number[] = [];
    pca3.forEach((p, i) => { if (filtro(i)) pos.push(p[0] * esc[0], p[1] * esc[1], p[2] * esc[2]); });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ color, size: tam, sizeAttenuation: true, transparent: true, opacity: opacidad, depthWrite: false });
    grupo.add(new THREE.Points(g, m));
  };
  crear((i) => !y[i], "#5B86B8", 0.07, 0.55);
  crear((i) => !!y[i], "#7FD8FF", 0.24, 0.25);   // halo
  crear((i) => !!y[i], "#F4F8FC", 0.11, 1);
  const ejes = new THREE.AxesHelper(2.9);
  (ejes.material as THREE.LineBasicMaterial).transparent = true;
  (ejes.material as THREE.LineBasicMaterial).opacity = 0.25;
  grupo.add(ejes);
  escena.add(grupo);
  grupo.rotation.set(0.35, -0.6, 0);

  let arrastrando = false, px = 0, py = 0, vel = 0.0025, visible = true, id = 0;
  const lienzo = renderer.domElement;
  const abajo = (e: PointerEvent) => { arrastrando = true; px = e.clientX; py = e.clientY; lienzo.setPointerCapture(e.pointerId); vel = 0; };
  const mover = (e: PointerEvent) => {
    if (!arrastrando) return;
    grupo.rotation.y += (e.clientX - px) * 0.008;
    grupo.rotation.x = Math.max(-1.3, Math.min(1.3, grupo.rotation.x + (e.clientY - py) * 0.008));
    px = e.clientX; py = e.clientY;
  };
  const arriba = () => { arrastrando = false; vel = 0.0012; };
  lienzo.addEventListener("pointerdown", abajo);
  lienzo.addEventListener("pointermove", mover);
  lienzo.addEventListener("pointerup", arriba);
  lienzo.addEventListener("pointercancel", arriba);

  const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
  io.observe(lienzo);
  const ro = new ResizeObserver(() => { renderer.setSize(ancho(), alto); camara.aspect = ancho() / alto; camara.updateProjectionMatrix(); });
  ro.observe(el);
  const bucle = () => {
    id = requestAnimationFrame(bucle);
    if (!visible) return;
    if (!arrastrando && !reducido) grupo.rotation.y += vel;
    renderer.render(escena, camara);
  };
  bucle();

  return () => {
    cancelAnimationFrame(id);
    io.disconnect(); ro.disconnect();
    grupo.traverse((o) => {
      if (o instanceof THREE.Points || o instanceof THREE.LineSegments) {
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      }
    });
    renderer.dispose();
    renderer.forceContextLoss(); // libera el contexto: el navegador admite pocos a la vez
    lienzo.remove();
  };
}
