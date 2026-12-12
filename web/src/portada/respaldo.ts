import { icono } from "../iconos";
// Portada sin escena 3D: imagen fija + lista vertical de etapas (sin WebGL, móvil o fallo de la escena).
import { ETAPAS } from "../etapas";
import { h } from "../graficos/comunes";
import { hashDe, type NumEtapa } from "../rutas";
import { textos } from "../textos";

export const hrefEtapa = (n: number) => (n === 9 ? hashDe({ tipo: "metodo" }) : hashDe({ tipo: "etapa", n: n as NumEtapa }));

export function pintarRespaldo(capa: HTMLElement): void {
  capa.replaceChildren(h("nav", { class: "portada-respaldo", "aria-label": textos.listaEtapas },
    h("ol", {}, ...ETAPAS.map((e) => h("li", {},
      h("a", { href: hrefEtapa(e.n) },
        h("span", { class: "mono respaldo-num" }, e.n === 9 ? "∞" : String(e.n).padStart(2, "0")),
        h("span", { class: "respaldo-titulo" }, icono(e.icono), e.titulo),
        h("span", { class: "respaldo-conclusion" }, e.conclusion)))))));
}
