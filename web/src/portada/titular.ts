// Ajusta el tamaño del titular de la portada para que nunca pise los rótulos de las estaciones.
interface Caja { left: number; top: number; right: number; bottom: number }

const pisa = (a: Caja, b: Caja, margen: number) =>
  a.left < b.right + margen && a.right + margen > b.left && a.top < b.bottom + margen && a.bottom + margen > b.top;

/** Mayor escala (1 como máximo) a la que el titular, crecido desde su esquina superior izquierda, no toca ningún rótulo. */
export function escalaQueEncaja(titular: Caja, rotulos: Caja[], minimo = 0.6, margen = 12): number {
  const w = titular.right - titular.left, h = titular.bottom - titular.top;
  for (let k = 1; k > minimo; k = Math.round((k - 0.04) * 100) / 100) {
    const c = { left: titular.left, top: titular.top, right: titular.left + w * k, bottom: titular.top + h * k };
    if (!rotulos.some((r) => pisa(c, r, margen))) return k;
  }
  return minimo;
}

/** Mide en la página y aplica la escala como variable CSS (--k). */
export function encajarTitular(portada: HTMLElement): void {
  const tit = portada.querySelector<HTMLElement>(".portada-titular");
  if (!tit) return;
  tit.style.setProperty("--k", "1");
  if (portada.classList.contains("estrecha")) return;
  const rotulos = [...portada.querySelectorAll<HTMLElement>(".rotulo")].map((r) => r.getBoundingClientRect());
  const k = escalaQueEncaja(tit.getBoundingClientRect(), rotulos);
  tit.style.setProperty("--k", String(k));
}

/** Mayor tamaño de letra (de `max` a `min`, de 1 en 1 px) con el que `anchoDe(px)` cabe en `disponible`. */
export function tamanoQueCabe(anchoDe: (px: number) => number, disponible: number, max = 15, min = 10): number {
  for (let px = max; px > min; px--) if (anchoDe(px) <= disponible) return px;
  return min;
}

/** Rótulos de la fábrica: la palabra más larga de cada título debe caber entera (en inglés son más largas). */
export function encajarRotulos(portada: HTMLElement): void {
  portada.querySelectorAll<HTMLElement>(".rotulo").forEach((r) => {
    const t = r.querySelector<HTMLElement>(".rotulo-titulo");
    if (!t || !r.clientWidth) return;
    t.style.fontSize = "";
    const cs = getComputedStyle(r);
    const disponible = r.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const palabras = (t.textContent ?? "").split(/\s+/);
    const medida = document.createElement("span");
    medida.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap";
    medida.className = "rotulo-titulo";
    r.append(medida);
    const px = tamanoQueCabe((p) => {
      medida.style.fontSize = `${p}px`;
      return Math.max(...palabras.map((w) => { medida.textContent = w; return medida.getBoundingClientRect().width / (r.getBoundingClientRect().width / r.offsetWidth || 1); }));
    }, disponible);
    medida.remove();
    t.style.fontSize = `${px}px`;
  });
}
