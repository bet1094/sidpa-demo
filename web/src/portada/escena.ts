// Escena 3D de la portada: una línea de fábrica. La cinta lleva obleas (cada una, una unidad real de SECOM en orden de fecha)
// por ocho estaciones de inspección; en Priorización un brazo robótico las clasifica y toman el color de su nivel.
// Estaciones y brazo: modelos 3D generados con Higgsfield (docs/media_fuente/modelos); cinta, obleas y pantalla, en código.
import gsap from "gsap";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { cargar, type Unidades } from "../datos";
import { ETAPAS } from "../etapas";
import { colorNivel } from "../graficos/tema";
import { conLimite, movimientoReducido, recordarNodo } from "../plantilla/transiciones";
import { crearEtiquetas } from "./etiquetas";
import { alturaEtiqueta, CINTA, NODOS, posDe } from "./nodos";
import { hrefEtapa } from "./respaldo";

const CIAN = 0x7fd8ff;
const BASE = import.meta.env.BASE_URL;

interface Nodo { n: number; grupo: THREE.Group; baliza: THREE.MeshStandardMaterial; golpe: THREE.Mesh; objetivo: number }

/** Textura de la banda: lamas de goma oscura con juntas finas; se desplaza para que la cinta avance. */
function texturaBanda(): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = 128; c.height = 32;
  const g = c.getContext("2d")!;
  g.fillStyle = "#11161c"; g.fillRect(0, 0, 128, 32);
  g.fillStyle = "#1b232c"; g.fillRect(0, 0, 4, 32);
  g.fillStyle = "#0a0d11"; g.fillRect(4, 0, 2, 32);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.025})`; g.fillRect(Math.random() * 128, Math.random() * 32, 2, 1); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/** Pantalla de Método: rejilla, curvas y marco; sin cifras escritas a mano. */
function texturaPantalla(): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = 512; c.height = 288;
  const g = c.getContext("2d")!;
  const fondo = g.createLinearGradient(0, 0, 0, 288); fondo.addColorStop(0, "#0b2740"); fondo.addColorStop(1, "#06121f");
  g.fillStyle = fondo; g.fillRect(0, 0, 512, 288);
  g.strokeStyle = "rgba(127,216,255,.12)"; g.lineWidth = 1;
  for (let x = 0; x <= 512; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 288); g.stroke(); }
  for (let y = 0; y <= 288; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  const curva = (col: string, f: (x: number) => number) => {
    g.strokeStyle = col; g.lineWidth = 3; g.beginPath();
    for (let x = 30; x <= 482; x += 4) { const y = f((x - 30) / 452); x === 30 ? g.moveTo(x, y) : g.lineTo(x, y); }
    g.stroke();
  };
  curva("#7FD8FF", (t) => 236 - 170 * (1 - Math.exp(-4.5 * t)));
  curva("rgba(159,176,198,.7)", (t) => 236 - 150 * t);
  g.fillStyle = "#7FD8FF"; g.font = "600 30px 'Barlow Semi Condensed', sans-serif"; g.fillText("MÉTODO", 30, 46);
  g.fillStyle = "#F2A14C"; g.font = "500 16px 'IBM Plex Mono', monospace"; g.fillText("VALIDACIÓN CON EL NOTEBOOK DEL TFM", 30, 72);
  g.strokeStyle = "rgba(127,216,255,.7)"; g.lineWidth = 4; g.strokeRect(2, 2, 508, 284);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Ajusta un modelo cargado a una altura dada, con la base en y = 0 y centrado en x/z. */
function normalizar(o: THREE.Object3D, alto: number) {
  const caja = new THREE.Box3().setFromObject(o), tam = caja.getSize(new THREE.Vector3());
  const k = alto / tam.y;
  o.scale.setScalar(k);
  const centro = caja.getCenter(new THREE.Vector3()).multiplyScalar(k);
  o.position.set(-centro.x, -caja.min.y * k, -centro.z);
  o.traverse((m) => { if ((m as THREE.Mesh).isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return { ancho: tam.x * k, fondo: tam.z * k };
}

export function montarEscena(capa: HTMLElement, o: { alFallar: () => void }): () => void {
  const reducido = movimientoReducido();
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(1.75, window.devicePixelRatio));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = "lienzo-portada";
  renderer.domElement.setAttribute("aria-hidden", "true");
  capa.append(renderer.domElement);
  const etiquetasCapa = document.createElement("div");
  etiquetasCapa.className = "etiquetas-nodos";
  capa.append(etiquetasCapa);

  const escena = new THREE.Scene();
  escena.fog = new THREE.Fog(0x070f1a, 22, 60);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const entorno = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environment = entorno;
  escena.environmentIntensity = 0.55;

  const camara = new THREE.PerspectiveCamera(36, 1, 0.1, 200);
  const objetivoCam = new THREE.Vector3(-1.6, 2.3, 0.3);
  let distancia = 17;

  // Fondo: la fábrica de la portada en un plano lejano, oscurecida, con deriva lenta.
  const matFondo = new THREE.MeshBasicMaterial({ color: 0x0a1626, toneMapped: false, fog: false });
  const fondo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), matFondo);
  fondo.position.set(0, 4, -40);
  escena.add(fondo);
  new THREE.TextureLoader().load(`${BASE}media/portada.webp`, (tx) => {
    tx.colorSpace = THREE.SRGBColorSpace;
    matFondo.map = tx; matFondo.color.set(0x6f8198); matFondo.needsUpdate = true;
    ajustar();
  }, undefined, () => {});

  // Luz: cielo frío, luz principal con sombras y un contraluz cian.
  escena.add(new THREE.HemisphereLight(0xbcd6f5, 0x0a121c, 0.55));
  const clave = new THREE.DirectionalLight(0xe8f4ff, 1.6);
  clave.position.set(-6, 11, 9); clave.castShadow = true;
  clave.shadow.mapSize.set(2048, 1024);
  Object.assign(clave.shadow.camera, { left: -15, right: 15, top: 6, bottom: -6, near: 1, far: 40 });
  clave.shadow.bias = -0.0004; clave.shadow.normalBias = 0.02;
  escena.add(clave);
  const contra = new THREE.DirectionalLight(CIAN, 1.1); contra.position.set(4, 5, -10); escena.add(contra);

  // Suelo de nave: pulido, con juntas y una franja de seguridad junto a la cinta.
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(90, 40), new THREE.MeshStandardMaterial({ color: 0x0d1621, metalness: 0.5, roughness: 0.42 }));
  suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; escena.add(suelo);
  const juntas = new THREE.GridHelper(90, 45, 0x1f3348, 0x16263a);
  (juntas.material as THREE.Material).transparent = true; (juntas.material as THREE.Material).opacity = 0.45;
  juntas.position.y = 0.002; escena.add(juntas);
  const franja = new THREE.Mesh(new THREE.PlaneGeometry(CINTA.hasta - CINTA.desde, 0.08), new THREE.MeshBasicMaterial({ color: 0xf2a14c, transparent: true, opacity: 0.55 }));
  franja.rotation.x = -Math.PI / 2; franja.position.set(0, 0.004, CINTA.z + CINTA.ancho / 2 + 0.55); escena.add(franja);

  // Cinta transportadora: bastidor de acero, banda con lamas, rodillos, patas y luz de guía.
  const largo = CINTA.hasta - CINTA.desde, cx = (CINTA.desde + CINTA.hasta) / 2;
  const acero = new THREE.MeshStandardMaterial({ color: 0x9aa7b4, metalness: 0.8, roughness: 0.45 });
  const aceroOscuro = new THREE.MeshStandardMaterial({ color: 0x2b3540, metalness: 0.7, roughness: 0.45 });
  const cinta = new THREE.Group();
  const txBanda = texturaBanda(); txBanda.repeat.set(largo * 3, 1);
  const banda = new THREE.Mesh(new THREE.BoxGeometry(largo, 0.05, CINTA.ancho), [aceroOscuro, aceroOscuro,
    new THREE.MeshStandardMaterial({ map: txBanda, roughness: 0.85, metalness: 0.05 }), aceroOscuro, aceroOscuro, aceroOscuro]);
  banda.position.set(cx, CINTA.alto, CINTA.z); banda.receiveShadow = true; cinta.add(banda);
  for (const lado of [-1, 1]) {
    const riel = new THREE.Mesh(new THREE.BoxGeometry(largo, 0.16, 0.07), acero);
    riel.position.set(cx, CINTA.alto + 0.02, CINTA.z + lado * (CINTA.ancho / 2 + 0.035)); riel.castShadow = true; cinta.add(riel);
  }
  const guia = new THREE.Mesh(new THREE.BoxGeometry(largo, 0.018, 0.012), new THREE.MeshBasicMaterial({ color: 0x3f9fcc }));
  guia.position.set(cx, CINTA.alto + 0.07, CINTA.z + CINTA.ancho / 2 + 0.072); cinta.add(guia);
  const rodillo = new THREE.CylinderGeometry(0.06, 0.06, CINTA.ancho, 16); rodillo.rotateX(Math.PI / 2);
  const rodillos = new THREE.InstancedMesh(rodillo, acero, Math.floor(largo / 0.5));
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < rodillos.count; i++) rodillos.setMatrixAt(i, m4.makeTranslation(CINTA.desde + 0.25 + i * 0.5, CINTA.alto - 0.09, CINTA.z));
  cinta.add(rodillos);
  const pata = new THREE.BoxGeometry(0.08, CINTA.alto - 0.1, 0.08);
  for (let x = CINTA.desde + 0.6; x < CINTA.hasta; x += 2.2) for (const lado of [-1, 1]) {
    const p = new THREE.Mesh(pata, aceroOscuro); p.position.set(x, (CINTA.alto - 0.1) / 2, CINTA.z + lado * (CINTA.ancho / 2 - 0.04)); p.castShadow = true; cinta.add(p);
  }
  escena.add(cinta);

  // Estaciones (1–8) y pantalla de Método (9). Los modelos llegan después; la zona de clic existe desde el principio.
  const nodos: Nodo[] = NODOS.map((d) => {
    const grupo = new THREE.Group(); grupo.position.copy(d.pos);
    const baliza = new THREE.MeshStandardMaterial({ color: 0x0b2236, emissive: d.n === 7 ? 0xf2a14c : CIAN, emissiveIntensity: 1.2 });
    const golpe = new THREE.Mesh(d.n === 9 ? new THREE.BoxGeometry(3.6, 2.2, 0.4) : new THREE.BoxGeometry(2.1, 2.6, 2.6),
      new THREE.MeshBasicMaterial({ visible: false }));
    golpe.position.set(0, d.n === 9 ? 0 : 1.3, d.n === 9 ? 0 : 0.6);
    golpe.userData.n = d.n;
    grupo.add(golpe);
    if (d.n === 9) {
      const pantalla = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.9), new THREE.MeshBasicMaterial({ map: texturaPantalla(), toneMapped: false, transparent: true, opacity: 0.92 }));
      const marco = new THREE.Mesh(new THREE.BoxGeometry(3.55, 2.05, 0.08), aceroOscuro); marco.position.z = -0.05;
      const brillo = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.03, 0.03), baliza); brillo.position.set(0, -1.06, 0.03);
      grupo.add(marco, pantalla, brillo);
      for (const lado of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.4, 8), aceroOscuro); c.position.set(lado * 1.5, 2.6, -0.06); grupo.add(c); }
    } else {
      // Peana con la baliza de estado (se ilumina al pasar el cursor).
      const peana = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.06, 1.55), aceroOscuro); peana.position.y = 0.03; peana.receiveShadow = true;
      const luz = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.035, 0.035), baliza); luz.position.set(0, 0.075, 0.79);
      grupo.add(peana, luz);
    }
    escena.add(grupo);
    return { n: d.n, grupo, baliza, golpe, objetivo: 1 };
  });

  // Modelos 3D (Higgsfield): armario de inspección en 1–6 y 8; brazo robótico en Priorización (7).
  const cargador = new GLTFLoader();
  let brazo: THREE.Object3D | null = null;
  const aparecer = (obj: THREE.Object3D) => { if (reducido) return; obj.scale.multiplyScalar(0.001); const s = obj.scale.x * 1000;
    conLimite(gsap.to(obj.scale, { x: s, y: s, z: s, duration: 0.9, ease: "back.out(1.4)" }), 1500); };
  cargador.load(`${BASE}modelos/estacion.glb`, (g) => {
    if (cerrado) return;
    nodos.filter((d) => d.n <= 8 && d.n !== 7).forEach((d, i) => {
      const m = g.scene.clone(true);
      normalizar(m, 1.95);
      const envoltorio = new THREE.Group(); envoltorio.add(m); envoltorio.position.z = -0.05;
      d.grupo.add(envoltorio);
      setTimeout(() => aparecer(envoltorio), i * 70);
    });
  }, undefined, () => {});
  cargador.load(`${BASE}modelos/brazo.glb`, (g) => {
    if (cerrado) return;
    const d = nodos.find((x) => x.n === 7)!;
    const m = g.scene; normalizar(m, 2.0);
    // El modelo trae la base y el brazo separados: una columna de acero los une.
    const columna = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.55, 24), new THREE.MeshStandardMaterial({ color: 0xdfe5ea, metalness: 0.3, roughness: 0.35 }));
    columna.position.set(0.12, 0.62, 0.05); columna.castShadow = true;
    const giro = new THREE.Group(); giro.add(m, columna); giro.position.set(0, 0, 0.15); giro.rotation.y = -0.6;
    d.grupo.add(giro); brazo = giro;
    aparecer(giro);
  }, undefined, () => {});

  // Obleas sobre la cinta: unidades reales, en orden de fecha; desde Priorización, del color de su nivel.
  const nObleas = 48, sepObleas = largo / nObleas;
  const obleaGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.018, 40);
  const obleaMat = new THREE.MeshPhysicalMaterial({ color: 0xaab6c3, metalness: 0.6, roughness: 0.5, iridescence: 0.4, iridescenceIOR: 1.4, envMapIntensity: 0.5 });
  const obleas = new THREE.InstancedMesh(obleaGeo, obleaMat, nObleas);
  obleas.castShadow = true;
  const plata = new THREE.Color(0xd9e3ee), colores = [1, 2, 3, 4].map((n) => new THREE.Color(colorNivel(n)));
  const xPriorizacion = posDe(7).x - 0.4;
  let unidades: Unidades | null = null, siguiente = 0;
  const unidadDe = new Int32Array(nObleas).fill(-1);
  const xs = new Float32Array(nObleas).map((_, i) => CINTA.desde + i * sepObleas);
  const nueva = (i: number) => { if (unidades) { unidadDe[i] = siguiente; siguiente = (siguiente + 1) % unidades.id.length; } };
  const pintarObleas = () => {
    for (let i = 0; i < nObleas; i++) {
      m4.makeTranslation(xs[i], CINTA.alto + 0.035, CINTA.z);
      obleas.setMatrixAt(i, m4);
      const u = unidadDe[i];
      obleas.setColorAt(i, unidades && u >= 0 && xs[i] >= xPriorizacion ? colores[unidades.nivel[u] - 1] : plata);
    }
    obleas.instanceMatrix.needsUpdate = true;
    if (obleas.instanceColor) obleas.instanceColor.needsUpdate = true;
  };
  pintarObleas();
  escena.add(obleas);
  cargar<Unidades>("unidades").then((u) => {
    if (cerrado) return;
    unidades = u;
    for (let i = nObleas - 1; i >= 0; i--) nueva(i); // la de más a la derecha es la más antigua
    pintarObleas();
  }).catch(() => {});

  // Postproceso: bloom suave para balizas y pantalla.
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(escena, camara));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.28, 0.35, 1.0);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__portada = { escena, bloom, obleas, suelo, banda, renderer };

  // Etiquetas HTML y resaltado
  const etiquetas = crearEtiquetas(etiquetasCapa, ETAPAS);
  let activo: number | null = null, velocidad = 1;
  const marcar = (n: number | null) => {
    activo = n;
    nodos.forEach((d) => { d.objetivo = d.n === n ? 1.06 : 1; d.baliza.emissiveIntensity = d.n === n ? 5 : 1.2; });
    etiquetas.forEach((e) => e.el.classList.toggle("activo", e.n === n));
    velocidad = n !== null ? 0.35 : 1; // la línea se ralentiza mientras miras una estación
    renderer.domElement.style.cursor = n !== null ? "pointer" : "";
  };
  etiquetas.forEach((e) => {
    e.el.addEventListener("mouseenter", () => marcar(e.n));
    e.el.addEventListener("mouseleave", () => marcar(null));
    e.el.addEventListener("focus", () => marcar(e.n));
    e.el.addEventListener("blur", () => marcar(null));
    e.el.addEventListener("click", (ev) => { if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return; ev.preventDefault(); activar(e.n); });
  });

  // Entrada en la estación y navegación
  let saliendo = false;
  const activar = (n: number) => {
    if (saliendo) return;
    saliendo = true;
    const base = posDe(n), destino = base.clone().add(new THREE.Vector3(0, n === 9 ? 0 : 1.2, n === 9 ? 2.6 : 3.4)), mirar = base.clone().add(new THREE.Vector3(0, n === 9 ? 0 : 1, 0));
    const et = etiquetas.find((e) => e.n === n)!.el;
    const ir = () => { recordarNodo(et.getBoundingClientRect()); location.hash = hrefEtapa(n); };
    if (reducido) { ir(); return; }
    const desde = camara.position.clone(), mira = objetivoCam.clone();
    const estado = { t: 0 };
    conLimite(gsap.to(estado, { t: 1, duration: 0.85, ease: "power2.inOut", onUpdate: () => {
      camara.position.lerpVectors(desde, destino, estado.t);
      objetivoCam.lerpVectors(mira, mirar, estado.t);
    } }), 1300).then(ir);
  };

  // Puntero: hover y clic sobre las estaciones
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

  // Tamaño: la línea entera cabe en el ancho
  const ajustar = () => {
    const w = capa.clientWidth || window.innerWidth, h = capa.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloom.resolution.set(w, h);
    camara.aspect = w / h;
    const medio = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2));
    distancia = Math.max(14, 10.4 / (medio * camara.aspect));
    camara.updateProjectionMatrix();
    const altoVisible = 2 * medio * (distancia + 40);
    const img = matFondo.map?.image as { width?: number; height?: number } | undefined;
    const ra = img?.width && img.height ? img.width / img.height : 16 / 9;
    const alto = Math.max(altoVisible, (altoVisible * camara.aspect) / ra) * 1.3;
    fondo.scale.set(alto * ra, alto, 1);
  };
  const ro = new ResizeObserver(ajustar);
  ro.observe(capa);
  ajustar();

  // Introducción: la cámara baja despacio hacia la línea
  // Vista en diagonal: la línea nace cerca, abajo a la izquierda, y se aleja hacia el fondo a la derecha.
  const puestoCam = (px = 0, py = 0, lejos = 0) => new THREE.Vector3(-distancia * 0.62 + px, distancia * 0.3 + py + lejos * 0.6, distancia * 0.78 + lejos);
  camara.position.copy(puestoCam(0, 0, reducido ? 0 : 6));
  let intro = reducido ? 1 : 0;
  if (!reducido) conLimite(gsap.to({ v: 0 }, { v: 1, duration: 2.6, ease: "power3.out", onUpdate() { intro = this.targets()[0].v; } }), 3200);

  // Bucle
  const reloj = new THREE.Timer();
  const proy = new THREE.Vector3(), ancla = new THREE.Vector3();
  let frames = 0, acumulado = 0, degradado = false, cerrado = false, vel = 1;
  const degradar = () => { degradado = true; bloom.enabled = false; renderer.shadowMap.enabled = false; clave.castShadow = false; };
  renderer.setAnimationLoop(() => {
    if (document.hidden) return;
    reloj.update();
    const dt = Math.min(0.05, reloj.getDelta());
    const t = reloj.getElapsed();
    if (!degradado && frames < 150) { frames++; if (frames > 30) acumulado += dt; if (frames === 150 && acumulado / 120 > 1 / 40) degradar(); }
    if (!saliendo) {
      const px = reducido ? 0 : parallax.x * 0.9, py = reducido ? 0 : -parallax.y * 0.4;
      camara.position.lerp(puestoCam(px, py, (1 - intro) * 6), 0.06);
    }
    camara.lookAt(objetivoCam);
    if (!reducido) {
      vel = THREE.MathUtils.lerp(vel, velocidad, 0.05);
      const avance = dt * 0.62 * vel;
      txBanda.offset.x -= (avance / largo) * txBanda.repeat.x;
      for (let i = 0; i < nObleas; i++) { xs[i] += avance; if (xs[i] > CINTA.hasta) { xs[i] -= largo; nueva(i); } }
      pintarObleas();
      if (brazo) brazo.rotation.y = -0.6 + Math.sin(t * 0.9) * 0.55;
      fondo.position.x = Math.sin(t * 0.05) * 1.2;
    }
    nodos.forEach((d) => { const s = THREE.MathUtils.lerp(d.grupo.scale.x, d.objetivo, 0.15); d.grupo.scale.setScalar(s); });
    composer.render();
    // las etiquetas siguen a sus estaciones
    const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight;
    etiquetas.forEach((e) => {
      const nd = nodos.find((d) => d.n === e.n)!;
      ancla.copy(nd.grupo.position); ancla.y += alturaEtiqueta(e.n);
      proy.copy(ancla).project(camara);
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
    escena.traverse((obj) => {
      const m = obj as THREE.Mesh;
      m.geometry?.dispose?.();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      mats.forEach((mt) => {
        for (const k of ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap"] as const) (mt as THREE.MeshStandardMaterial)[k]?.dispose();
        mt.dispose();
      });
    });
    entorno.dispose(); pmrem.dispose(); bloom.dispose(); composer.dispose();
    renderer.dispose();
    renderer.forceContextLoss(); // libera el contexto: el navegador admite pocos a la vez
    renderer.domElement.remove();
    etiquetasCapa.remove();
  };
}
