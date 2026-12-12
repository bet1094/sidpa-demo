// Etiquetas HTML de los nodos: número, nombre y una cifra clave real. Son enlaces (teclado y lectores de pantalla).
import type { Etapa } from "../etapas";
import { h } from "../graficos/comunes";
import { hrefEtapa } from "./respaldo";

export interface Etiqueta { n: number; el: HTMLAnchorElement }

export function crearEtiquetas(capa: HTMLElement, etapas: Etapa[]): Etiqueta[] {
  return etapas.map((e) => {
    const cifra = h("span", { class: "etq-cifra" });
    const detalle = h("span", { class: "etq-detalle" });
    const el = h("a", { class: `etiqueta-nodo${e.n === 9 ? " metodo" : ""}`, href: hrefEtapa(e.n), "data-n": String(e.n) },
      h("span", { class: "mono etq-num" }, e.n === 9 ? "Núcleo" : `Etapa ${String(e.n).padStart(2, "0")}`),
      h("span", { class: "etq-titulo" }, e.titulo),
      cifra,
      h("span", { class: "etq-ficha" }, detalle, e.conclusion));
    // La cifra clave se ve siempre; su etiqueta, en la ficha al pasar el cursor (evita solapes entre nodos).
    e.cifras().then((c) => { if (c[0]) { cifra.textContent = c[0].valor; detalle.textContent = `${c[0].valor} ${c[0].etiqueta}. `; } }).catch(() => {});
    capa.append(el);
    return { n: e.n, el };
  });
}
