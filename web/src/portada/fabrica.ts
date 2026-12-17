// Portada: la imagen de la fábrica, viva y pulsable. Sin WebGL: imagen + capas HTML/SVG,
// así funciona en cualquier navegador y no puede quedarse en negro.
import { ETAPAS } from "../etapas";
import { h } from "../graficos/comunes";
import { ESTACIONES, IMAGEN, LUCES, RUTAS, encuadre, modoPortada, type ModoPortada } from "./estaciones";
import { hrefEtapa, pintarRespaldo } from "./respaldo";
import { encajarRotulos, encajarTitular } from "./titular";

const SVG = "http://www.w3.org/2000/svg";
const BASE = import.meta.env.BASE_URL;
const sinMovimiento = () => window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;

function svg<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string>): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

const px = ([x0, y0, x1, y1]: number[]) => `left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px`;

/** Capa de luz: pulsos que recorren las líneas del suelo. */
function capaPulsos(): SVGSVGElement {
  const s = svg("svg", { class: "fabrica-pulsos", viewBox: `0 0 ${IMAGEN.ancho} ${IMAGEN.alto}`, "aria-hidden": "true" });
  RUTAS.forEach((d, i) => {
    s.append(svg("path", { d, class: "pulso-linea", style: `animation-delay:${i * -1.3}s` }));
    if (sinMovimiento()) return;
    for (let k = 0; k < 2; k++) {
      const c = svg("circle", { r: "4.5", class: "pulso-punto" });
      c.append(svg("animateMotion", { dur: `${4.2 + i * 0.7}s`, repeatCount: "indefinite", path: d, begin: `${k * -2.1 - i * 0.6}s` }));
      s.append(c);
    }
  });
  return s;
}

export function montarFabrica(portada: HTMLElement, escenario: HTMLElement, lista: HTMLElement): () => void {
  const lienzo = h("div", { class: "fabrica-lienzo", style: `width:${IMAGEN.ancho}px;height:${IMAGEN.alto}px` });
  lienzo.append(
    h("img", { class: "fabrica-img", src: `${BASE}media/portada-fabrica.webp`, alt: "", width: String(IMAGEN.ancho), height: String(IMAGEN.alto), decoding: "async" }),
    h("div", { class: "fabrica-barrido", "aria-hidden": "true" }),
    capaPulsos(),
    ...LUCES.map((l, i) => h("span", { class: `fabrica-luz ${l.color}`, "aria-hidden": "true",
      style: `left:${l.x - l.r}px;top:${l.y - l.r}px;width:${l.r * 2}px;height:${l.r * 2}px;animation-delay:${(i * 0.37) % 2.4}s` })));

  const etapa = new Map(ETAPAS.map((e) => [e.n, e]));
  const rotulos: HTMLAnchorElement[] = [];
  for (const est of ESTACIONES) {
    const e = etapa.get(est.n)!;
    const href = hrefEtapa(e.n);
    const zona = h("a", { class: "zona", href, "data-n": String(e.n), tabindex: "-1", "aria-hidden": "true", style: px(est.zona) });
    // Solo el título de la página: la tarjeta tapa el rótulo pintado en la imagen.
    const rotulo = h("a", { class: `rotulo${e.n === 9 ? " metodo" : ""}`, href, "data-n": String(e.n), style: px(est.rotulo) },
      h("span", { class: "rotulo-titulo" }, e.titulo),
      h("span", { class: "rotulo-corto mono", "aria-hidden": "true" }, e.n === 9 ? "M" : String(e.n)));
    lienzo.append(zona, rotulo);
    rotulos.push(rotulo);
  }
  escenario.replaceChildren(lienzo);

  // ── Estado: encuadre, inclinación con el ratón, estación activa, acercamiento al pulsar ──
  let modo: ModoPortada | null = null;
  let f = { escala: 1, dx: 0, dy: 0 };
  let inclX = 0, inclY = 0, objX = 0, objY = 0;
  let zoom = 1, foco = { x: IMAGEN.ancho / 2, y: IMAGEN.alto / 2 };
  let raf = 0, cerrado = false, saliendo = false;

  const pintar = () => {
    const cx = IMAGEN.ancho / 2, cy = IMAGEN.alto / 2;
    lienzo.style.transform =
      `translate(${f.dx}px,${f.dy}px) scale(${f.escala}) ` +
      `translate(${cx}px,${cy}px) rotateX(${inclY}deg) rotateY(${inclX}deg) translate(${-cx}px,${-cy}px) ` +
      `translate(${foco.x}px,${foco.y}px) scale(${zoom}) translate(${-foco.x}px,${-foco.y}px)`;
  };

  const ajustar = () => {
    const nuevo = modoPortada(window.innerWidth, window.innerHeight);
    if (nuevo !== modo) {
      modo = nuevo;
      portada.classList.toggle("estrecha", modo === "estrecha");
      if (modo === "estrecha") pintarRespaldo(lista); else lista.replaceChildren();
    }
    const ancho = escenario.clientWidth || window.innerWidth;
    if (modo === "ancha") f = encuadre(ancho, escenario.clientHeight || window.innerHeight);
    else f = { escala: ancho / IMAGEN.ancho, dx: 0, dy: 0 };
    escenario.style.setProperty("--escala", String(f.escala));
    pintar();
    requestAnimationFrame(() => { encajarRotulos(portada); encajarTitular(portada); });
  };

  const bucle = () => {
    raf = 0;
    if (cerrado) return;
    inclX += (objX - inclX) * 0.08;
    inclY += (objY - inclY) * 0.08;
    pintar();
    if (Math.abs(objX - inclX) > 0.01 || Math.abs(objY - inclY) > 0.01) raf = requestAnimationFrame(bucle);
  };
  const mover = (ev: PointerEvent) => {
    if (modo !== "ancha" || sinMovimiento() || saliendo) return;
    objX = (ev.clientX / window.innerWidth - 0.5) * 3.2;
    objY = -(ev.clientY / window.innerHeight - 0.5) * 2.2;
    if (!raf) raf = requestAnimationFrame(bucle);
  };

  const activar = (n: string | null) => {
    if (saliendo) return;
    if (n) lienzo.dataset.activa = n; else delete lienzo.dataset.activa;
    rotulos.forEach((r) => r.classList.toggle("activo", r.dataset.n === n));
  };
  const sobre = (ev: Event) => {
    const a = (ev.target as Element).closest<HTMLAnchorElement>("a.zona, a.rotulo");
    activar(a?.dataset.n ?? null);
  };

  const pulsar = (ev: MouseEvent) => {
    const a = (ev.target as Element).closest<HTMLAnchorElement>("a.zona, a.rotulo");
    if (!a || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    if (sinMovimiento() || modo !== "ancha") return; // navegación normal del enlace
    ev.preventDefault();
    if (saliendo) return;
    saliendo = true;
    const [x0, y0, x1, y1] = ESTACIONES.find((e) => String(e.n) === a.dataset.n)!.zona;
    foco = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
    portada.classList.add("saliendo");
    const t0 = performance.now();
    const paso = (t: number) => {
      if (cerrado) return;
      const k = Math.min(1, (t - t0) / 700);
      zoom = 1 + 1.1 * (1 - Math.pow(1 - k, 3));
      pintar();
      if (k < 1) requestAnimationFrame(paso); else location.hash = a.getAttribute("href")!;
    };
    requestAnimationFrame(paso);
  };

  let espera = 0;
  const alRedimensionar = () => { clearTimeout(espera); espera = window.setTimeout(ajustar, 120); };

  lienzo.addEventListener("pointerover", sobre);
  lienzo.addEventListener("pointerleave", () => activar(null));
  lienzo.addEventListener("focusin", sobre);
  lienzo.addEventListener("focusout", () => activar(null));
  lienzo.addEventListener("click", pulsar);
  window.addEventListener("pointermove", mover);
  window.addEventListener("resize", alRedimensionar);
  ajustar();
  document.fonts?.ready.then(() => { if (!cerrado) { encajarRotulos(portada); encajarTitular(portada); } });

  return () => {
    cerrado = true;
    cancelAnimationFrame(raf);
    clearTimeout(espera);
    window.removeEventListener("pointermove", mover);
    window.removeEventListener("resize", alRedimensionar);
  };
}
