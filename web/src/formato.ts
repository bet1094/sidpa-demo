import { idioma } from "./idioma";

const nf = (d: number) => new Intl.NumberFormat(idioma() === "en" ? "en-US" : "es-ES", { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: true });
/** Enteros con separador de miles también para 4 cifras: 1.567 en español, 1,567 en inglés. */
export function entero(x: number): string {
  const s = Math.round(x).toString();
  return s.replace(/\B(?=(\d{3})+(?!\d))/g, idioma() === "en" ? "," : ".");
}
export const dec = (x: number, d = 1) => nf(d).format(x);
const signo = () => (idioma() === "en" ? "%" : " %");
export const pct = (x: number, d = 1) => `${dec(100 * x, d)}${signo()}`;
export const pctDirecto = (x: number, d = 1) => `${dec(x, d)}${signo()}`;

// Palabras que van en minúscula dentro de un título (salvo al inicio o tras «:» o «·»).
const MENORES = new Set(["a", "al", "con", "de", "del", "e", "el", "en", "frente", "la", "las", "lo", "los", "o", "para", "por", "sin", "su", "sus", "u", "un", "una", "y"]);

/** Formato título: mayúscula inicial en cada palabra, salvo artículos, preposiciones y conjunciones.
 *  No toca siglas, identificadores ni cifras (SHAP, sensor_116, 3D). */
export function enTitulo(s: string): string {
  if (idioma() === "en") return s; // los títulos en inglés ya se escriben con sus mayúsculas
  let inicio = true;
  return s.split(/(\s+)/).map((palabra) => {
    if (/^\s+$/.test(palabra) || palabra === "") return palabra;
    if (palabra === "·" || palabra === "—" || palabra === "–") { inicio = true; return palabra; }
    // «¿» o «¡» delante: se aparta, se trata la palabra y se vuelve a poner.
    const signo = /^[¿¡]/.test(palabra) ? palabra[0] : "";
    const p = palabra.slice(signo.length);
    const tras = /[:·]$/.test(p);
    let r = p;
    const intacta = /[A-ZÁÉÍÓÚÑ0-9_]/.test(p.slice(1)) || /^[^a-záéíóúñü]/i.test(p) || /_/.test(p) || /^\p{Ll}/u.test(p) === false;
    if (!intacta) {
      const base = p.toLowerCase().replace(/[:,.;]$/, "");
      if (inicio || !MENORES.has(base)) r = p.charAt(0).toLocaleUpperCase("es") + p.slice(1);
    }
    inicio = tras;
    return signo + r;
  }).join("");
}
