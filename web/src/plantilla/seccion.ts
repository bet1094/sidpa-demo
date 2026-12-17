import { ErrorDatos } from "../datos";
import { ETAPAS, type Etapa } from "../etapas";
import { SELLOS, textos } from "../textos";
import { enTitulo } from "../formato";
import { icono } from "../iconos";
import { pintarKpi } from "../kpi";

const media = (nombre: string) => `${import.meta.env.BASE_URL}media/${nombre}.webp`;
const num = (n: number) => (n === 9 ? "M" : String(n).padStart(2, "0"));
const hrefDe = (e: Etapa) => (e.n === 9 ? "#/metodo" : `#/etapa/${e.n}`);

function el<K extends keyof HTMLElementTagNameMap>(tag: K, clase?: string, texto?: string) {
  const x = document.createElement(tag);
  if (clase) x.className = clase;
  if (texto !== undefined) x.textContent = texto;
  return x;
}

/** h1 de cada vista: enfocable por programa para anunciar la sección al navegar. */
export function titulo1(texto: string) {
  const t = el("h1", "titulo", enTitulo(texto));
  t.tabIndex = -1;
  return t;
}

export function aviso(destino: HTMLElement, e: unknown) {
  console.error(e);
  const a = el("p", "aviso", textos.errorDatos);
  a.setAttribute("role", "alert");
  destino.append(a);
}

function enlacePie(e: Etapa, dir: "anterior" | "siguiente") {
  const a = el("a", `pie-enlace ${dir}`);
  a.href = hrefDe(e);
  a.style.setProperty("--fondo-mini", `url("${media(e.fondo)}")`);
  a.append(el("span", "mono", dir === "anterior" ? `← ${textos.anterior}` : `${textos.siguiente} →`),
    el("strong", undefined, e.titulo));
  return a;
}

/** Línea de circuito bajo el título: las 8 estaciones de la línea, con la actual encendida. Decorativa. */
function traza(n: number): HTMLElement {
  const d = el("div", "titulo-traza");
  d.setAttribute("aria-hidden", "true");
  for (let i = 1; i <= 8; i++) {
    const s = el("span", `traza-estacion${i < n ? " hecha" : ""}${i === n ? " actual" : ""}`);
    s.style.setProperty("--i", String(i));
    d.append(s);
  }
  return d;
}

export async function montarSeccion(raiz: HTMLElement, e: Etapa): Promise<void> {
  raiz.replaceChildren();
  const sec = el("article", "seccion");
  sec.dataset.etapa = String(e.n);

  const cab = el("header", "cabecera");
  cab.style.setProperty("--fondo-img", `url("${media(e.fondo)}")`);
  const capa = el("div", "cabecera-texto");
  const sellos = el("div", "sellos");
  e.procedencias.forEach((p) => {
    const s = el("span", "sello", SELLOS[p]);
    s.dataset.p = p;
    sellos.append(s);
  });
  const numero = el("p", "num-etapa mono", e.n === 9 ? textos.metodo : `${textos.etapa} ${num(e.n)} / 08`);
  numero.prepend(icono(e.icono));
  capa.append(numero, titulo1(e.titulo));
  if (e.n <= 8) { capa.dataset.num = num(e.n); capa.append(traza(e.n)); }
  capa.append(el("p", "conclusion", e.conclusion), sellos);
  cab.append(capa);

  const cifras = el("section", "cifras");
  cifras.setAttribute("aria-label", textos.cifrasClave);
  const cuerpo = el("section", "cuerpo");
  sec.append(cab, cifras, cuerpo);

  const pie = el("nav", "pie");
  pie.setAttribute("aria-label", textos.etapasVecinas);
  const i = ETAPAS.findIndex((x) => x.n === e.n);
  if (i > 0) pie.append(enlacePie(ETAPAS[i - 1], "anterior"));
  if (i >= 0 && i < ETAPAS.length - 1) pie.append(enlacePie(ETAPAS[i + 1], "siguiente"));
  sec.append(pie);
  raiz.append(sec);

  try {
    for (const c of await e.cifras()) {
      cifras.append(pintarKpi(c, "cifra"));
    }
    await e.render(cuerpo);
  } catch (err) {
    if (err instanceof ErrorDatos || err instanceof Error) aviso(cifras.childElementCount ? cuerpo : cifras, err);
    else throw err;
  }
}

export { el };
