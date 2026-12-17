// Idioma de la web: español o inglés. Cada texto lleva su traducción al lado: tr("Calidad", "Quality").
// Cambiar de idioma recarga la página con ?lang=…, así el enlace se puede compartir en cualquiera de los dos.
export type Idioma = "es" | "en";
const CLAVE = "sidpa-idioma";
const valido = (v: string | null): v is Idioma => v === "es" || v === "en";

/** Orden: el enlace (?lang=en), la elección guardada y, la primera vez, el idioma del navegador. */
export function detectarIdioma(search: string, nav: Pick<Navigator, "languages" | "language">): Idioma {
  const enlace = new URLSearchParams(search).get("lang");
  if (valido(enlace)) return enlace;
  let guardado: string | null = null;
  try { guardado = localStorage.getItem(CLAVE); } catch { /* navegación privada */ }
  if (valido(guardado)) return guardado;
  const langs = nav.languages?.length ? nav.languages : [nav.language ?? "es"];
  return langs.some((l) => l?.toLowerCase().startsWith("es")) ? "es" : "en";
}

let actual: Idioma | null = null;
export function idioma(): Idioma {
  if (!actual) actual = typeof window === "undefined" ? "es" : detectarIdioma(location.search, navigator);
  return actual;
}
export const tr = (es: string, en: string): string => (idioma() === "en" ? en : es);

/** La misma página en el otro idioma. */
export function enlaceIdioma(l: Idioma, href: string): string {
  const u = new URL(href);
  u.searchParams.set("lang", l);
  return u.toString();
}

export function cambiarIdioma(l: Idioma): void {
  try { localStorage.setItem(CLAVE, l); } catch { /* sin almacenamiento */ }
  location.href = enlaceIdioma(l, location.href);
}
