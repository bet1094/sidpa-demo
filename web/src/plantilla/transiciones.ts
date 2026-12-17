import { idioma, type Idioma } from "../idioma";
import gsap from "gsap";
import { posicion, type Ruta } from "../rutas";

/** Espera a una animación, pero nunca más de `ms`: si el navegador no pinta (pestaña oculta),
 * la completa de golpe para que la navegación no se quede bloqueada. */
export function conLimite(tween: gsap.core.Tween, ms: number): Promise<void> {
  return new Promise((resolve) => {
    const t = setTimeout(() => { tween.progress(1); resolve(); }, ms);
    tween.then(() => { clearTimeout(t); resolve(); });
  });
}

// Rectángulo en pantalla del nodo pulsado en la portada: origen del destello de la transición.
let nodoPulsado: DOMRect | undefined;
export function recordarNodo(r: DOMRect) { nodoPulsado = r; }
export function tomarNodo(): DOMRect | undefined { const r = nodoPulsado; nodoPulsado = undefined; return r; }

export const movimientoReducido = () =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Salida de la vista actual. `desdeNodo`: rectángulo del nodo 3D pulsado en la portada. */
export async function salir(vista: HTMLElement, de: Ruta, a: Ruta, opciones: { desdeNodo?: DOMRect } = {}) {
  if (!vista.firstElementChild) return;
  if (movimientoReducido()) {
    await conLimite(gsap.to(vista, { opacity: 0, duration: 0.2 }), 400);
    return;
  }
  if (de.tipo === "inicio" && opciones.desdeNodo) {
    const r = opciones.desdeNodo;
    const flash = document.createElement("div");
    flash.className = "destello";
    flash.style.setProperty("--x", `${r.x + r.width / 2}px`);
    flash.style.setProperty("--y", `${r.y + r.height / 2}px`);
    document.body.append(flash);
    await conLimite(gsap.fromTo(flash, { opacity: 0, scale: 0.2 }, { opacity: 1, scale: 4, duration: 0.55, ease: "power3.in" }), 900);
    gsap.to(flash, { opacity: 0, duration: 0.6, delay: 0.15, onComplete: () => flash.remove() });
    setTimeout(() => flash.remove(), 2000);
    return;
  }
  const dir = Math.sign(posicion(a) - posicion(de)) || 1;
  await conLimite(gsap.to(vista, { opacity: 0, x: -40 * dir, duration: 0.35, ease: "power2.in" }), 700);
}

export function entrar(vista: HTMLElement, de: Ruta, a: Ruta) {
  gsap.set(vista, { opacity: 1, x: 0 });
  if (movimientoReducido()) return;
  const dir = Math.sign(posicion(a) - posicion(de)) || 1;
  const cab = vista.querySelector<HTMLElement>(".cabecera");
  if (cab) {
    gsap.fromTo(cab, { "--zoom": 1.12, "--desplaza": `${30 * dir}px` } as gsap.TweenVars,
      { "--zoom": 1.0, "--desplaza": "0px", duration: 2.4, ease: "power2.out" } as gsap.TweenVars);
  }
  const titulo = vista.querySelector<HTMLElement>(".titulo");
  if (titulo && titulo.textContent) {
    // Letras agrupadas por palabra: cada palabra no se corta; el salto de línea solo cae entre palabras.
    const letras: HTMLSpanElement[] = [];
    const trozos = titulo.textContent.split(/(\s+)/).filter(Boolean).map((t) => {
      if (/^\s+$/.test(t)) return document.createTextNode(" ");
      const palabra = document.createElement("span");
      palabra.className = "palabra";
      for (const c of t) {
        const s = document.createElement("span");
        s.className = "letra";
        s.textContent = c;
        letras.push(s);
        palabra.append(s);
      }
      return palabra;
    });
    titulo.setAttribute("aria-label", titulo.textContent);
    titulo.replaceChildren(...trozos);
    gsap.from(letras, { opacity: 0, y: 18, filter: "blur(6px)", duration: 0.6, stagger: 0.025, ease: "power3.out" });
  }
  const apoyos = vista.querySelectorAll(".num-etapa, .conclusion, .sellos, .portada-sub, .portada-pista");
  if (apoyos.length) gsap.from(apoyos, { opacity: 0, y: 12, duration: 0.6, stagger: 0.08, delay: 0.25 });
  vista.querySelectorAll<HTMLElement>(".cifra-valor").forEach((v) => contar(v));
}

/** Lee una cifra mostrada («1.567», «8,5 %» en español; «1,567», «8.5%» en inglés). null si no es una cifra simple. */
export function leerCifra(texto: string, l: Idioma): { pre: string; valor: number; decimales: number; post: string } | null {
  const [mil, decimal] = l === "en" ? [",", "."] : [".", ","];
  const e = (c: string) => `\\${c}`;
  const re = new RegExp(`^()(\\d{1,3}(?:${e(mil)}\\d{3})*|\\d+)(${e(decimal)}\\d+)?(\\s?[%×]?)$`);
  const m = re.exec(texto);
  if (!m) return null;
  const [, pre, ent, dec = "", post] = m;
  return { pre, valor: Number(ent.split(mil).join("") + (dec ? "." + dec.slice(1) : "")), decimales: dec ? dec.length - 1 : 0, post };
}

/** Cuenta desde 0 hasta la cifra mostrada, en el formato del idioma de la página. */
function contar(v: HTMLElement) {
  const texto = v.textContent ?? "";
  const l = idioma();
  const c = leerCifra(texto, l);
  if (!c) return;
  const fmt = new Intl.NumberFormat(l === "en" ? "en-US" : "es-ES", { minimumFractionDigits: c.decimales, maximumFractionDigits: c.decimales });
  const o = { x: 0 };
  gsap.to(o, {
    x: c.valor, duration: 1.2, ease: "power2.out",
    onUpdate: () => {
      let s = fmt.format(o.x);
      if (!c.decimales && o.x >= 1000) s = Math.round(o.x).toString().replace(/\B(?=(\d{3})+(?!\d))/g, l === "en" ? "," : ".");
      v.textContent = c.pre + s + c.post;
    },
    onComplete: () => { v.textContent = texto; },
  });
}
