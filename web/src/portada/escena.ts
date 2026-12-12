// Escena 3D de la portada: cubos de cristal por etapa, flujo de unidades reales, esfera de Método y bloom.
import gsap from "gsap";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { cargar, type Unidades } from "../datos";
import { ETAPAS } from "../etapas";
import { colorNivel } from "../graficos/tema";
import { conLimite, movimientoReducido, recordarNodo } from "../plantilla/transiciones";
import { crearEtiquetas } from "./etiquetas";
import { crearFlujo, type Flujo } from "./flujo";
import { curvaPrincipal, curvaRama, fraccionNodo, NODOS, posDe } from "./nodos";
import { hrefEtapa } from "./respaldo";

const CIAN = 0x7fd8ff;

interface Nodo { n: number; grupo: THREE.Group; borde: THREE.LineSegments; icono: THREE.Object3D; golpe: THREE.Mesh; cristal: THREE.Mesh; objetivo: number }

function icono(n: number): THREE.Object3D {
  const luz = new THREE.MeshStandardMaterial({ color: 0x0b2236, emissive: CIAN, emissiveIntensity: 1.4, roughness: 0.4 });
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material = luz, p?: [number, number, number]) => { const m = new THREE.Mesh(geo, mat); if (p) m.position.set(...p); g.add(m); return m; };
  switch (n) {
    case 1: add(new THREE.IcosahedronGeometry(0.24, 0)); break;                         // la línea completa
    case 2: add(new THREE.ConeGeometry(0.26, 0.42, 24, 1, true)).rotation.x = Math.PI; break; // embudo de depuración
    case 3: add(new THREE.OctahedronGeometry(0.25)); break;                              // exploración
    case 4: for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(new THREE.BoxGeometry(0.16, 0.16, 0.16), luz, [x * 0.13, y * 0.13, 0]); break; // cuatro detectores
    case 5: add(new THREE.SphereGeometry(0.24, 32, 16)); break;                          // motor
    case 6: add(new THREE.TorusKnotGeometry(0.15, 0.045, 80, 10)); break;                // explicación
    case 7: [1, 2, 3, 4].forEach((k, i) => add(new THREE.BoxGeometry(0.46 - i * 0.1, 0.09, 0.46 - i * 0.1),
      new THREE.MeshStandardMaterial({ color: 0x0b2236, emissive: colorNivel(5 - k), emissiveIntensity: 1.5 }), [0, -0.17 + i * 0.11, 0])); break; // pirámide de niveles
    case 8: add(new THREE.CylinderGeometry(0.2, 0.2, 0.34, 32, 1, true)); break;         // simulador
  }
  return g;
}

export function montarEscena(capa: HTMLElement, o: { alFallar: () => void }): () => void {
  const reducido = movimientoReducido();
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(1.75, window.devicePixelRatio));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.domElement.className = "lienzo-portada";
  renderer.domElement.setAttribute("aria-hidden", "true");
  capa.append(renderer.domElement);
  const etiquetasCapa = document.createElement("div");
  etiquetasCapa.className = "etiquetas-nodos";
  capa.append(etiquetasCapa);

  const escena = new THREE.Scene();
  escena.fog = new THREE.FogExp2(0x070f1a, 0.018);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const entorno = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environment = entorno;

  const camara = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
  const objetivoCam = new THREE.Vector3(0, 0.7, 0);
  let distancia = 16;

  // Fondo: la imagen de portada en un plano lejano, oscurecida; deriva lenta (movimiento hecho en código).
  const matFondo = new THREE.MeshBasicMaterial({ color: 0x0a1626, toneMapped: false, fog: false });
  const fondo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), matFondo);
  fondo.position.set(0, 0.7, -40);
  escena.add(fondo);
  new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}media/portada.webp`, (tx) => {
    tx.colorSpace = THREE.SRGBColorSpace;
    matFondo.map = tx; matFondo.color.set(0x8a9bb0); matFondo.needsUpdate = true;
    ajustar();
  }, undefined, () => {});

  escena.add(new THREE.AmbientLight(0x8da2be, 0.35));
  const clave = new THREE.DirectionalLight(0xbfe9ff, 1.2); clave.position.set(-4, 8, 6); escena.add(clave);

  // Curvas y tubos de luz
  const curva = curvaPrincipal(), rama = curvaRama();
  const tubo = (c: THREE.Curve<THREE.Vector3>, op: number) => new THREE.Mesh(new THREE.TubeGeometry(c, 240, 0.018, 6),
    new THREE.MeshBasicMaterial({ color: CIAN, transparent: true, opacity: op, toneMapped: false }));
  const tuboPrincipal = tubo(curva, 0.5), tuboRama = tubo(rama, 0.3);
  escena.add(tuboPrincipal, tuboRama);
  // Cuatro módulos de la etapa 4 convergen en el motor (5)
  const p4 = posDe(4), p5 = posDe(5);
  [-0.3, -0.1, 0.1, 0.3].forEach((dy) => {
    const c = new THREE.QuadraticBezierCurve3(p4.clone().add(new THREE.Vector3(0.3, dy * 1.6, 0.2)), new THREE.Vector3((p4.x + p5.x) / 2, p4.y + dy * 2.2, 0.3), p5);
    escena.add(tubo(c, 0.22));
  });
  // Esfera de Método conectada a todo
  const pM = posDe(9);
  const lineasMetodo = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(NODOS.filter((d) => d.n !== 9).flatMap((d) => [pM, d.pos])),
    new THREE.LineBasicMaterial({ color: CIAN, transparent: true, opacity: 0.1 }));
  escena.add(lineasMetodo);

  // Nodos
  const nodos: Nodo[] = NODOS.map((d) => {
    const grupo = new THREE.Group(); grupo.position.copy(d.pos);
    let cristal: THREE.Mesh, borde: THREE.LineSegments;
    if (d.n === 9) {
      cristal = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 2), new THREE.MeshPhysicalMaterial({ color: 0x9fdcff, transmission: 1, thickness: 0.6, roughness: 0.12, ior: 1.35, transparent: true, opacity: 0.9 }));
      borde = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.0, 1)), new THREE.LineBasicMaterial({ color: CIAN, transparent: true, opacity: 0.35 }));
    } else {
      cristal = new THREE.Mesh(new RoundedBoxGeometry(1.15, 1.15, 1.15, 4, 0.1), new THREE.MeshPhysicalMaterial({ color: 0xcfeeff, transmission: 1, thickness: 0.8, roughness: 0.08, ior: 1.45, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.1 }));
      borde = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.17, 1.17, 1.17)), new THREE.LineBasicMaterial({ color: CIAN, transparent: true, opacity: 0.5 }));
    }
    const ic = d.n === 9 ? (() => { const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.SphereGeometry(0.34, 32, 16), new THREE.MeshStandardMaterial({ color: 0x0b2236, emissive: CIAN, emissiveIntensity: 1.8 })));
      const anillo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.012, 8, 96), new THREE.MeshBasicMaterial({ color: CIAN, toneMapped: false }));
      anillo.rotation.x = Math.PI / 2.4; g.add(anillo); return g; })() : icono(d.n);
    const golpe = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.9, 1.7), new THREE.MeshBasicMaterial({ visible: false }));
    golpe.userData.n = d.n;
    grupo.add(cristal, borde, ic, golpe);
    grupo.rotation.y = d.n === 9 ? 0 : -0.35;
    escena.add(grupo);
    return { n: d.n, grupo, borde, icono: ic, golpe, cristal, objetivo: 1 };
  });

  // Postproceso: bloom suave
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(escena, camara));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.55, 0.45, 0.62);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // Etiquetas HTML
  const etiquetas = crearEtiquetas(etiquetasCapa, ETAPAS);
  let activo: number | null = null;
  const marcar = (n: number | null) => {
    activo = n;
    nodos.forEach((d) => { d.objetivo = d.n === n ? 1.12 : 1; (d.borde.material as THREE.LineBasicMaterial).opacity = d.n === n ? 1 : d.n === 9 ? 0.35 : 0.5; });
    etiquetas.forEach((e) => e.el.classList.toggle("activo", e.n === n));
    (tuboPrincipal.material as THREE.MeshBasicMaterial).opacity = n !== null && n !== 9 && n !== 3 ? 0.85 : 0.5;
    (tuboRama.material as THREE.MeshBasicMaterial).opacity = n === 3 ? 0.8 : 0.3;
    (lineasMetodo.material as THREE.LineBasicMaterial).opacity = n === 9 ? 0.45 : 0.1;
    flujo?.intensificar(n !== null ? 1.5 : 1);
    renderer.domElement.style.cursor = n !== null ? "pointer" : "";
  };
  etiquetas.forEach((e) => {
    e.el.addEventListener("mouseenter", () => marcar(e.n));
    e.el.addEventListener("mouseleave", () => marcar(null));
    e.el.addEventListener("focus", () => marcar(e.n));
    e.el.addEventListener("blur", () => marcar(null));
    e.el.addEventListener("click", (ev) => { if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return; ev.preventDefault(); activar(e.n); });
  });

  // Entrada en el cubo y navegación
  let saliendo = false;
  const activar = (n: number) => {
    if (saliendo) return;
    saliendo = true;
    const destino = posDe(n);
    const et = etiquetas.find((e) => e.n === n)!.el;
    const ir = () => { recordarNodo(et.getBoundingClientRect()); location.hash = hrefEtapa(n); };
    if (reducido) { ir(); return; }
    const desde = camara.position.clone(), mira = objetivoCam.clone();
    const estado = { t: 0 };
    conLimite(gsap.to(estado, { t: 1, duration: 0.75, ease: "power2.in", onUpdate: () => {
      camara.position.lerpVectors(desde, destino.clone().add(new THREE.Vector3(0, 0, 0.9)), estado.t);
      objetivoCam.lerpVectors(mira, destino, estado.t);
    } }), 1200).then(ir);
  };

  // Puntero: hover y clic sobre los cubos
  const ray = new THREE.Raycaster(), puntero = new THREE.Vector2(), parallax = new THREE.Vector2();
  const golpes = nodos.map((d) => d.golpe);
  const tocar = (ev: PointerEvent): number | null => {
    const r = renderer.domElement.getBoundingClientRect();
    puntero.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(puntero, camara);
    const hit = ray.intersectObjects(golpes, false)[0];
    return hit ? (hit.object.userData.n as number) : null;
  };
  const alMover = (ev: PointerEvent) => {
    parallax.set((ev.clientX / window.innerWidth) * 2 - 1, (ev.clientY / window.innerHeight) * 2 - 1);
    const n = tocar(ev);
    if (n !== activo) marcar(n);
  };
  const alPulsar = (ev: PointerEvent) => { const n = tocar(ev); if (n !== null) activar(n); };
  window.addEventListener("pointermove", alMover);
  renderer.domElement.addEventListener("click", alPulsar as (e: Event) => void);

  // Flujo de unidades reales (se añade al llegar los datos)
  let flujo: Flujo | null = null;
  cargar<Unidades>("unidades").then((u) => {
    if (cerrado) return;
    flujo = crearFlujo(curva, rama, u, fraccionNodo(curva, 7));
    escena.add(flujo.objeto);
  }).catch(() => {});

  // Tamaño
  const ajustar = () => {
    const w = capa.clientWidth || window.innerWidth, h = capa.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloom.resolution.set(w, h);
    camara.aspect = w / h;
    const medio = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2));
    distancia = Math.max(13.5, 10.4 / (medio * camara.aspect));
    camara.updateProjectionMatrix();
    // el plano del fondo cubre siempre el encuadre (como background-size: cover)
    const altoVisible = 2 * medio * (distancia + 40);
    const img = matFondo.map?.image as { width?: number; height?: number } | undefined;
    const ra = img?.width && img.height ? img.width / img.height : 16 / 9;
    const alto = Math.max(altoVisible, (altoVisible * camara.aspect) / ra) * 1.3; // margen para la inclinación y la deriva
    fondo.scale.set(alto * ra, alto, 1);
  };
  const ro = new ResizeObserver(ajustar);
  ro.observe(capa);
  ajustar();

  // Introducción: la cámara se acerca despacio
  camara.position.set(0, 2.2, distancia + (reducido ? 0 : 7));
  let intro = reducido ? 1 : 0;
  if (!reducido) conLimite(gsap.to({ v: 0 }, { v: 1, duration: 2.4, ease: "power3.out", onUpdate() { intro = this.targets()[0].v; } }), 3000);

  // Bucle
  const reloj = new THREE.Timer();
  const proy = new THREE.Vector3();
  let frames = 0, acumulado = 0, degradado = false, cerrado = false;
  const degradar = () => {
    // Plan B si no se alcanza la fluidez: sin transmisión ni bloom.
    degradado = true;
    nodos.forEach((d) => { const m = d.cristal.material as THREE.MeshPhysicalMaterial; m.transmission = 0; m.transparent = true; m.opacity = 0.28; m.needsUpdate = true; });
    bloom.enabled = false;
  };
  renderer.setAnimationLoop(() => {
    if (document.hidden) return;
    reloj.update();
    const dt = Math.min(0.05, reloj.getDelta());
    const t = reloj.getElapsed();
    if (!degradado && frames < 150) { frames++; if (frames > 30) acumulado += dt; if (frames === 150 && acumulado / 120 > 1 / 40) degradar(); }
    if (!saliendo) {
      const px = reducido ? 0 : parallax.x * 0.7, py = reducido ? 0 : -parallax.y * 0.35;
      camara.position.lerp(new THREE.Vector3(px, 2.2 + py, distancia + (1 - intro) * 7), 0.06);
    }
    camara.lookAt(objetivoCam);
    if (!reducido) {
      fondo.position.x = Math.sin(t * 0.05) * 1.2;
      fondo.position.y = 0.7 + Math.cos(t * 0.04) * 0.6;
      flujo?.actualizar(dt);
    }
    nodos.forEach((d, i) => {
      const s = THREE.MathUtils.lerp(d.grupo.scale.x, d.objetivo, 0.15);
      d.grupo.scale.setScalar(s);
      if (!reducido) {
        d.icono.rotation.y += dt * (d.n === 9 ? 0.4 : 0.6);
        d.grupo.position.y = posDe(d.n).y + Math.sin(t * 0.8 + i) * 0.05;
      }
    });
    composer.render();
    // etiquetas siguen a sus nodos
    const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight;
    etiquetas.forEach((e) => {
      const nd = nodos.find((d) => d.n === e.n)!;
      proy.copy(nd.grupo.position).add(new THREE.Vector3(0, e.n === 9 ? 1.35 : 0.98, 0)).project(camara);
      const visible = proy.z < 1;
      e.el.style.transform = `translate(-50%, -100%) translate(${((proy.x + 1) / 2) * w}px, ${((1 - proy.y) / 2) * h}px)`;
      e.el.style.opacity = visible ? String(Math.min(1, intro * 1.4)) : "0";
    });
  });

  const perdida = (ev: Event) => { ev.preventDefault(); o.alFallar(); };
  renderer.domElement.addEventListener("webglcontextlost", perdida);

  return () => {
    cerrado = true;
    renderer.setAnimationLoop(null);
    ro.disconnect();
    window.removeEventListener("pointermove", alMover);
    renderer.domElement.removeEventListener("webglcontextlost", perdida);
    flujo?.liberar();
    escena.traverse((obj) => {
      const m = obj as THREE.Mesh;
      m.geometry?.dispose?.();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      mats.forEach((mt) => { (mt as THREE.MeshBasicMaterial).map?.dispose(); mt.dispose(); });
    });
    entorno.dispose(); pmrem.dispose(); bloom.dispose(); composer.dispose();
    renderer.dispose();
    renderer.forceContextLoss(); // libera el contexto: el navegador admite pocos a la vez
    renderer.domElement.remove();
    etiquetasCapa.remove();
  };
}
