// Juego de iconos de línea (24 × 24, trazo de 1,6) en el estilo de la web: heredan el color del texto.
// Se usan en lugar de emojis para que se vean iguales en todos los sistemas y combinen con la tipografía.

export const ICONOS = {
  // Contexto
  fabrica: '<path d="M3 21V10l5 3V10l5 3V6h3l1 4h3v11z"/><path d="M7 17h2M12 17h2M17 17h1"/>',
  sensor: '<rect x="7" y="7" width="10" height="10" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"/>',
  ia: '<circle cx="5" cy="6" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="19" cy="18" r="2"/><path d="M6.7 7.2 10.3 10.8M6.7 16.8l3.6-3.6M13.7 10.8l3.6-3.6M13.7 13.2l3.6 3.6"/>',
  oblea: '<circle cx="12" cy="12" r="9"/><path d="M8 21.1h8"/><path d="M8 8h2v2H8zM11 8h2v2h-2zM14 8h2v2h-2zM8 11h2v2H8zM11 11h2v2h-2zM14 11h2v2h-2zM11 14h2v2h-2z"/>',
  alerta: '<path d="M12 3 2.5 20h19z"/><path d="M12 10v4M12 17v.01"/>',
  lupa: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
  datos: '<ellipse cx="12" cy="5.5" rx="7" ry="2.5"/><path d="M5 5.5v13c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-13"/><path d="M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5"/>',
  codigo: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
  persona: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.2-4 4.2-6 8-6s6.8 2 8 6"/>',
  enlace: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  diana: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
  aviso: '<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16v.01"/>',
  // Cifras clave (KPI): las piezas con clase se animan en CSS
  radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5" opacity=".6"/><g class="ani-barrido"><path d="M12 12 18.4 5.6"/><path d="M12 3a9 9 0 0 1 6.4 2.6L12 12z" fill="currentColor" stroke="none" opacity=".22"/></g><circle class="ani-blip" cx="15.5" cy="14.5" r="1.1" fill="currentColor"/>',
  dado: '<g class="ani-dado"><rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor"/></g>',
  moneda: '<g class="ani-moneda"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="6" opacity=".55"/><path d="M14.3 9.4a3 3 0 1 0 0 5.2M8.2 11.2h4.8M8.2 13h4.8"/></g>',
  check: '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8 7.5 9.5 4.3-1.5 7.5-4.9 7.5-9.5V6z"/><path class="ani-trazo" d="m8.5 12.2 2.4 2.4 4.8-4.8"/>',
  // Etapas (las mismas ideas que los iconos de los cubos 3D)
  vision: '<path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.6"/>',
  calidad: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
  exploracion: '<circle cx="6" cy="16" r="1.4"/><circle cx="10" cy="9" r="1.4"/><circle cx="13" cy="14" r="1.4"/><circle cx="17" cy="7" r="1.4"/><circle cx="18" cy="16" r="1.4"/><circle cx="8" cy="13" r="1.4"/><path d="M3 3v18h18"/>',
  comparacion: '<path d="M4 20V11M10 20V5M16 20v-6M22 20H2"/>',
  puntuacion: '<path d="M4.5 17a8 8 0 1 1 15 0"/><path d="m12 13 4-5"/><circle cx="12" cy="13" r="1.3"/>',
  explicabilidad: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  priorizacion: '<path d="M12 3 21 8l-9 5-9-5z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/>',
  simulador: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  metodo: '<path d="M9 4h6M10 4v5l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V4"/><path d="M7.5 15h9"/>',
} as const;

export type NombreIcono = keyof typeof ICONOS;

/** Icono decorativo (aria-hidden) dentro de un <span class="icono">. */
export function icono(nombre: NombreIcono, clase = ""): HTMLSpanElement {
  const s = document.createElement("span");
  s.className = `icono ${clase}`.trim();
  s.setAttribute("aria-hidden", "true");
  s.innerHTML = `<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICONOS[nombre]}</svg>`;
  return s;
}
