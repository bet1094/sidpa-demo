import { ETAPAS } from "../etapas";
import { irA, posicion, rutaDePosicion, type Ruta } from "../rutas";
import { textos } from "../textos";

const visitadas = new Set<number>();

export interface Navegacion { actualizar(r: Ruta): void }

export function montarNavegacion(raiz: HTMLElement): Navegacion {
  const barra = document.createElement("div");
  barra.className = "progreso";
  barra.setAttribute("aria-hidden", "true");

  const top = document.createElement("header");
  top.className = "barra-sup";
  top.innerHTML = `<a class="marca" href="#/">${textos.marca}</a>
    <nav class="barra-enlaces"><a href="#/etapa/1">${textos.explorar}</a><a href="#/proyecto">${textos.sobre}</a></nav>`;

  const riel = document.createElement("nav");
  riel.className = "riel";
  riel.setAttribute("aria-label", "Etapas de SIDPA");
  const lista = document.createElement("ol");
  ETAPAS.forEach((e) => {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = e.n === 9 ? "#/metodo" : `#/etapa/${e.n}`;
    a.dataset.pos = String(e.n);
    a.innerHTML = `<span class="punto"></span><span class="riel-nombre">${e.n === 9 ? "M" : e.n} · ${e.titulo}</span>`;
    a.setAttribute("aria-label", e.titulo);
    li.append(a);
    lista.append(li);
  });
  riel.append(lista);
  raiz.append(barra, top, riel);

  window.addEventListener("keydown", (ev) => {
    if (ev.defaultPrevented || ev.altKey || ev.ctrlKey || ev.metaKey) return;
    const t = ev.target as HTMLElement | null;
    if (t && /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) return;
    const p = posicion(actual);
    if (ev.key === "Escape") irA({ tipo: "inicio" });
    else if (ev.key === "ArrowRight" && p >= 1 && p < 9) irA(rutaDePosicion(p + 1));
    else if (ev.key === "ArrowLeft" && p > 1) irA(rutaDePosicion(p - 1));
  });

  let actual: Ruta = { tipo: "inicio" };
  return {
    actualizar(r) {
      actual = r;
      const p = posicion(r);
      if (p) visitadas.add(p);
      document.body.dataset.vista = r.tipo;
      barra.style.setProperty("--avance", String(p / 9));
      riel.querySelectorAll<HTMLAnchorElement>("a").forEach((a) => {
        const n = Number(a.dataset.pos);
        a.classList.toggle("activa", n === p);
        a.classList.toggle("visitada", visitadas.has(n));
        if (n === p) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
      });
    },
  };
}
