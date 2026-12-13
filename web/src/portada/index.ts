// Portada (#/): la fábrica viva y pulsable (imagen + capas HTML/SVG, sin WebGL), titular y créditos del TFM.
import { h } from "../graficos/comunes";
import { textos, tfm } from "../textos";
import { emblema } from "./emblema";
import { montarFabrica } from "./fabrica";

function marcaEmblema() {
  const s = h("span", { class: "emblema", "aria-hidden": "true" });
  s.innerHTML = emblema(); // SVG propio, sin datos externos
  return s;
}

export function montarPortada(raiz: HTMLElement): () => void {
  const escenario = h("div", { class: "portada-escenario" });
  const lista = h("div", { class: "portada-lista" });
  raiz.replaceChildren(h("section", { class: "portada" },
    h("div", { class: "portada-fondo", "aria-hidden": "true", style: `--portada-img:url("${import.meta.env.BASE_URL}media/portada-fabrica.webp")` }),
    h("div", { class: "portada-velo", "aria-hidden": "true" }),
    escenario,
    h("header", { class: "portada-titular" },
      h("div", { class: "portada-marca" },
        marcaEmblema(),
        h("h1", { class: "titulo", tabindex: "-1" }, textos.marca)),
      h("p", { class: "portada-sub" }, textos.subtitulo),
      h("p", { class: "portada-pista mono" }, textos.pistaPortada)),
    h("footer", { class: "portada-creditos" },
      h("img", { src: `${import.meta.env.BASE_URL}media/logo-viu-claro.webp`, alt: tfm.universidad, width: "301", height: "120" }),
      h("div", { class: "creditos-texto" },
        h("p", { class: "mono creditos-tipo" }, `${tfm.tipo} · ${tfm.convocatoria}`),
        h("p", { class: "creditos-master" }, tfm.master),
        h("p", { class: "creditos-personas" }, "Autora: ", h("strong", {}, tfm.autora), " · Tutor: ", h("strong", {}, tfm.tutor)))),
    lista));

  return montarFabrica(raiz.querySelector<HTMLElement>(".portada")!, escenario, lista);
}
