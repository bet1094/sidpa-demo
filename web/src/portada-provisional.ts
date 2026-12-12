// Sustituida en la tarea 8 por la portada 3D.
import { ETAPAS } from "./etapas";
export function montarPortada(raiz: HTMLElement): () => void {
  raiz.innerHTML = `<section class="portada-lista"><h1 class="titulo">SIDPA</h1><ol>${ETAPAS.map(
    (e) => `<li><a href="${e.n === 9 ? "#/metodo" : `#/etapa/${e.n}`}">${e.titulo}</a></li>`).join("")}</ol></section>`;
  return () => {};
}
