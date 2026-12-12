// Emblema de SIDPA: una oblea con su rejilla de chips y un sensor en el centro, en trazo de plano técnico.
export function emblema(): string {
  const chips: string[] = [];
  for (let x = 14; x <= 50; x += 9) for (let y = 14; y <= 50; y += 9) {
    const cx = x + 3.5, cy = y + 3.5;
    if (Math.hypot(cx - 32, cy - 32) < 21 && !(x >= 23 && x <= 32 && y >= 23 && y <= 32)) chips.push(`<rect x="${x}" y="${y}" width="7" height="7" rx="1"/>`);
  }
  return `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
  <path d="M32 4a28 28 0 1 1-4.2.32M32 4a28 28 0 0 0-4.2.32" opacity=".95"/>
  <path d="M28.6 4.2 32 7.6l3.4-3.4" />
  <g opacity=".55" stroke-width="1">${chips.join("")}</g>
  <rect class="emblema-sensor" x="24.5" y="24.5" width="15" height="15" rx="2.2" stroke-width="1.8"/>
  <circle class="emblema-sensor" cx="32" cy="32" r="3.6" stroke-width="1.6"/>
  <path d="M27.5 24.5v-3M32 24.5v-3M36.5 24.5v-3M27.5 39.5v3M32 39.5v3M36.5 39.5v3M24.5 27.5h-3M24.5 32h-3M24.5 36.5h-3M39.5 27.5h3M39.5 32h3M39.5 36.5h3" stroke-width="1.2"/>
</svg>`;
}
