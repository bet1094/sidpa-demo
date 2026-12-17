// «Sobre el proyecto»: qué es, autoría y botones a GitHub y LinkedIn de la autora.
import { cargar } from "./datos";
import { entero, enTitulo } from "./formato";
import { h } from "./graficos/comunes";
import { ETAPAS } from "./etapas";
import { hashDe, type NumEtapa } from "./rutas";
import { aviso, titulo1 } from "./plantilla/seccion";
import { icono, type NombreIcono } from "./iconos";
import { tfm, textos } from "./textos";
import { tr } from "./idioma";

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
      h("p", { class: "num-etapa mono" }, tfm.tipo),
      titulo1(textos.sobre),
      h("p", { class: "conclusion" }, tr("SIDPA es un sistema que encuentra unidades fuera de lo común en la fabricación de semiconductores, muestra qué sensores pesaron más y ordena el trabajo de inspección.", "SIDPA is a system that finds unusual units in semiconductor manufacturing, shows which sensors weighed most and orders the inspection work.")),
      h("div", { class: "botones-perfil" },
        h("a", { class: "boton-perfil secundario", href: tfm.github, target: "_blank", rel: "noopener noreferrer" }, "GitHub"),
        h("a", { class: "boton-perfil", href: tfm.linkedin, target: "_blank", rel: "noopener noreferrer" }, "LinkedIn"))));
  const bloque = (ic: NombreIcono, titulo: string, ...hijos: (Node | string)[]) => h("section", { class: "tarjeta proyecto-bloque" }, h("h2", {}, icono(ic), enTitulo(titulo)), ...hijos);
  const cuerpo = h("div", { class: "cuerpo proyecto" },
    bloque("fabrica", tr("El problema", "The problem"),
      h("p", {}, tr("En una fábrica de obleas, cada unidad pasa por cientos de sensores y solo una pequeña parte resulta defectuosa. Revisarlo todo es caro; revisar al azar deja escapar defectos. SIDPA propone otra cosa: dar a cada unidad una nota según cuánto se aparta de lo normal y revisar primero las más raras.",
        "In a wafer factory, every unit passes hundreds of sensors and only a small share turns out defective. Inspecting everything is expensive; inspecting at random lets defects slip. SIDPA proposes something else: score each unit by how far it strays from normal and inspect the most unusual first."))),
    bloque("sensor", tr("Los datos", "The data"),
      h("p", {}, tr(`SECOM (McCann y Johnston, 2008), del UCI Machine Learning Repository: ${entero(rt.unidades)} unidades con ${entero(rt.sensores)} sensores anonimizados (sensor_000 a ${ultimo}) y la etiqueta de control de calidad. Al estar anonimizados, el sistema no atribuye significado físico a ningún sensor.`,
        `SECOM (McCann and Johnston, 2008), from the UCI Machine Learning Repository: ${entero(rt.unidades)} units with ${entero(rt.sensores)} anonymised sensors (sensor_000 to ${ultimo}) and the quality-control label. As they are anonymised, the system gives no sensor a physical meaning.`))),
    bloque("ia", tr("¿Qué hace SIDPA?", "What does SIDPA do?"),
      h("ol", { class: "cadena" }, ...ETAPAS.filter((e) => e.n <= 8).map((e) => h("li", {}, h("a", { href: hashDe({ tipo: "etapa", n: e.n as NumEtapa }) }, e.titulo), ". ", e.conclusion)))),
    bloque("persona", tr("Autoría", "Authorship"),
      h("dl", { class: "pares" },
        h("dt", {}, tr("Autora", "Author")), h("dd", {}, tfm.autora),
        h("dt", {}, tr("Tutor", "Supervisor")), h("dd", {}, tfm.tutor),
        h("dt", {}, tr("Trabajo", "Work")), h("dd", {}, `${tfm.tipo} · ${tfm.convocatoria}`),
        h("dt", {}, tr("Máster", "Master’s")), h("dd", {}, `${tfm.master}, ${tfm.universidad}`))),
    bloque("codigo", tr("Tecnologías", "Technologies"),
      h("p", {}, tr("Análisis en Python (pandas, scikit-learn, SHAP), con validación cruzada estratificada 5 × 3 y semilla fija. Esta web es estática: TypeScript, Three.js para la nube 3D y Observable Plot para los gráficos, con cifras exportadas de los artefactos del análisis. La fábrica de la portada es una ilustración hecha con inteligencia artificial.",
        "Analysis in Python (pandas, scikit-learn, SHAP), with stratified 5 × 3 cross-validation and a fixed seed. This site is static: TypeScript, Three.js for the 3D cloud and Observable Plot for the charts, with figures exported from the analysis artefacts. The factory on the home page is an AI-made illustration."))),
    bloque("enlace", tr("Enlaces", "Links"),
      h("ul", { class: "enlaces" },
        h("li", {}, h("a", { href: "https://github.com/bet1094/sidpa-demo", rel: "noopener" }, tr("Código en GitHub", "Code on GitHub"))))));
  raiz.append(h("article", { class: "seccion" }, cab, cuerpo));
}
