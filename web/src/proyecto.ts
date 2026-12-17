// «Sobre el proyecto». PDF, LinkedIn y correo se añaden en «Enlaces» cuando la autora los facilite.
import { cargar } from "./datos";
import { entero, enTitulo } from "./formato";
import { h } from "./graficos/comunes";
import { ETAPAS } from "./etapas";
import { hashDe, type NumEtapa } from "./rutas";
import { aviso, titulo1 } from "./plantilla/seccion";
import { icono, type NombreIcono } from "./iconos";
import { tfm } from "./textos";

/** `vigente` dice si esta vista sigue siendo la actual cuando llegan los datos (navegación rápida). */
export async function montarProyecto(raiz: HTMLElement, vigente: () => boolean = () => true): Promise<void> {
  raiz.replaceChildren();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let rt: any;
  try {
    rt = (await cargar<any>("resumen")).datos.retrato;
  } catch (err) {
    if (vigente()) aviso(raiz, err);
    return;
  }
  if (!vigente()) return;
  const ultimo = `sensor_${String(rt.sensores - 1).padStart(3, "0")}`;
  const cab = h("header", { class: "cabecera", style: `--fondo-img:url("${import.meta.env.BASE_URL}media/fondo-proyecto.webp")` },
    h("div", { class: "cabecera-texto" },
      h("p", { class: "num-etapa mono" }, "Trabajo Fin de Máster"),
      titulo1("Sobre el Proyecto"),
      h("p", { class: "conclusion" }, "SIDPA es un sistema que detecta unidades anómalas en la fabricación de semiconductores, explica qué sensores las delatan y ordena el trabajo de inspección."),
      h("div", { class: "botones-perfil" },
        h("a", { class: "boton-perfil secundario", href: tfm.github, target: "_blank", rel: "noopener noreferrer" }, "GitHub"),
        h("a", { class: "boton-perfil", href: tfm.linkedin, target: "_blank", rel: "noopener noreferrer" }, "LinkedIn"))));
  const bloque = (ic: NombreIcono, titulo: string, ...hijos: (Node | string)[]) => h("section", { class: "tarjeta proyecto-bloque" }, h("h2", {}, icono(ic), enTitulo(titulo)), ...hijos);
  const cuerpo = h("div", { class: "cuerpo proyecto" },
    bloque("fabrica", "El problema",
      h("p", {}, "En una fábrica de obleas, cada unidad pasa por cientos de sensores y solo una pequeña parte resulta defectuosa. Inspeccionarlo todo es caro; inspeccionar al azar deja escapar defectos. SIDPA propone otra cosa: puntuar cada unidad por lo que se aparta del comportamiento normal y revisar primero las más sospechosas.")),
    bloque("sensor", "Los datos",
      h("p", {}, `SECOM (McCann y Johnston, 2008), del UCI Machine Learning Repository: ${entero(rt.unidades)} unidades con ${entero(rt.sensores)} sensores anonimizados (sensor_000 a ${ultimo}) y la etiqueta de control de calidad. Al estar anonimizados, el sistema no atribuye significado físico a ningún sensor.`)),
    bloque("ia", "Qué hace SIDPA",
      h("ol", { class: "cadena" }, ...ETAPAS.filter((e) => e.n <= 8).map((e) => h("li", {}, h("a", { href: hashDe({ tipo: "etapa", n: e.n as NumEtapa }) }, e.titulo), ". ", e.conclusion)))),
    bloque("persona", "Autoría",
      h("dl", { class: "pares" },
        h("dt", {}, "Autora"), h("dd", {}, tfm.autora),
        h("dt", {}, "Tutor"), h("dd", {}, tfm.tutor),
        h("dt", {}, "Trabajo"), h("dd", {}, `${tfm.tipo} · ${tfm.convocatoria}`),
        h("dt", {}, "Máster"), h("dd", {}, `${tfm.master}, ${tfm.universidad}`))),
    bloque("codigo", "Tecnologías",
      h("p", {}, "Análisis en Python (pandas, scikit-learn, SHAP), con validación cruzada estratificada 5 × 3 y semilla fija. Esta web es estática: TypeScript, Three.js para la escena 3D y Observable Plot para los gráficos, con cifras exportadas de los artefactos del análisis.")),
    bloque("enlace", "Enlaces",
      h("ul", { class: "enlaces" },
        h("li", {}, h("a", { href: "https://github.com/bet1094/sidpa-demo", rel: "noopener" }, "Código en GitHub")))));
  raiz.append(h("article", { class: "seccion" }, cab, cuerpo));
}
