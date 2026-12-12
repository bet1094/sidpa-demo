// Portada (#/). Entrada ligera: Three.js solo se descarga si hay WebGL y pantalla ancha.
import { h } from "../graficos/comunes";
import { textos, tfm } from "../textos";
import { emblema } from "./emblema";
import { hayWebGL } from "../tres/webgl";
import { pintarRespaldo } from "./respaldo";

function marcaEmblema() {
  const s = h("span", { class: "emblema", "aria-hidden": "true" });
  s.innerHTML = emblema(); // SVG propio, sin datos externos
  return s;
}

export function montarPortada(raiz: HTMLElement): () => void {
  const capa3d = h("div", { class: "portada-3d" });
  raiz.replaceChildren(h("section", { class: "portada" },
    h("div", { class: "portada-fondo", "aria-hidden": "true", style: `--portada-img:url("${import.meta.env.BASE_URL}media/portada.webp")` }),
    h("div", { class: "portada-velo", "aria-hidden": "true" }),
    capa3d,
    h("header", { class: "portada-titular" },
      h("p", { class: "portada-kicker mono" }, `${tfm.tipo} · ${tfm.master}`),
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
        h("p", { class: "creditos-personas" }, "Autora: ", h("strong", {}, tfm.autora), " · Tutor: ", h("strong", {}, tfm.tutor))))));

  let cerrado = false;
  let liberar: () => void = () => {};
  const respaldo = () => { if (!cerrado) { liberar(); liberar = () => {}; capa3d.classList.add("sin-3d"); pintarRespaldo(capa3d); } };

  if (!hayWebGL() || window.innerWidth < 768) {
    respaldo();
  } else {
    import("./escena")
      .then(({ montarEscena }) => {
        if (cerrado) return;
        liberar = montarEscena(capa3d, { alFallar: respaldo });
      })
      .catch((e) => { console.error(e); respaldo(); });
  }
  return () => { cerrado = true; liberar(); };
}
