import "@fontsource/space-grotesk/300.css";
import "@fontsource/space-grotesk/500.css";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/600.css";
import "@fontsource/jetbrains-mono/400.css";
import "./estilos/tokens.css";
import "./estilos/base.css";
import "./estilos/seccion.css";
import "./estilos/componentes.css";
import { etapaDeRuta } from "./etapas";
import { montarNavegacion } from "./plantilla/navegacion";
import { limpiarSeccion } from "./plantilla/limpieza";
import { montarSeccion } from "./plantilla/seccion";
import { entrar, salir } from "./plantilla/transiciones";
import { montarPortada } from "./portada-provisional";
import { montarProyecto } from "./proyecto";
import { leerRuta, type Ruta } from "./rutas";

const app = document.querySelector<HTMLDivElement>("#app")!;
const nav = montarNavegacion(app);
const vista = document.createElement("main");
vista.className = "vista";
vista.id = "contenido";
app.append(vista);

let actual: Ruta | null = null;
let limpiar: (() => void) | null = null;
let turno = 0;
export let nodoPulsado: DOMRect | undefined;
export function recordarNodo(r: DOMRect) { nodoPulsado = r; }

async function mostrar() {
  const r = leerRuta(location.hash);
  const de = actual ?? { tipo: "inicio" as const };
  const mio = ++turno;
  if (actual) await salir(vista, de, r, { desdeNodo: nodoPulsado });
  nodoPulsado = undefined;
  if (mio !== turno) return;
  limpiar?.();
  limpiar = null;
  limpiarSeccion();
  actual = r;
  nav.actualizar(r);
  window.scrollTo(0, 0);
  const e = etapaDeRuta(r);
  if (e) await montarSeccion(vista, e);
  else if (r.tipo === "proyecto") montarProyecto(vista);
  else limpiar = montarPortada(vista);
  if (mio !== turno) return;
  document.title = e ? `${e.titulo} · SIDPA` : r.tipo === "proyecto" ? "Sobre el proyecto · SIDPA" : "SIDPA · Detección y priorización de anomalías";
  entrar(vista, de, r);
  (vista.querySelector("h1") as HTMLElement | null)?.focus?.({ preventScroll: true });
}

window.addEventListener("hashchange", mostrar);
mostrar();
